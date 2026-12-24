import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const SITE_URL = 'https://cricdate.pages.dev';
const distDir = path.resolve('dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found; skipping SEO prerender.');
  process.exit(0);
}

// Load .env if present (local builds) without requiring dotenv dependency
function loadEnvFile() {
  const envPath = path.resolve('.env');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      out[k] = v;
    }
  }
  return out;
}

const fileEnv = loadEnvFile();
const API_BASE = (process.env.VITE_API_BASE || fileEnv.VITE_API_BASE || '').trim().replace(/\/+$/, '');
const CRYPTO_SECRET = (
  process.env.VITE_API_CRYPTO_KEY ||
  fileEnv.VITE_API_CRYPTO_KEY ||
  'cricdate-net-cipher-2026-v1'
).trim();
const AES_KEY = crypto.createHash('sha256').update(CRYPTO_SECRET).digest();

function decryptIfEncrypted(json) {
  if (json && json.enc === 1 && typeof json.d === 'string') {
    const packed = Buffer.from(json.d, 'base64');
    const iv = packed.subarray(0, 12);
    const tag = packed.subarray(packed.length - 16);
    const ciphertext = packed.subarray(12, packed.length - 16);
    const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return JSON.parse(plain);
  }
  return json;
}

async function fetchJson(endpoint) {
  if (!API_BASE) return null;
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { Origin: SITE_URL, 'User-Agent': 'CricDate-Prerender/1.0' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const raw = await res.json();
    return decryptIfEncrypted(raw);
  } catch (e) {
    console.warn(`Prerender fetch skipped for ${endpoint}:`, e.message);
    return null;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const baseHtml = fs.readFileSync(templatePath, 'utf8');

function renderPage({ routePath, title, description, ogType = 'website', robots = null, jsonLd = null, heading, body, extraLinks = '' }) {
  const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
  const canonicalUrl = `${SITE_URL}${cleanPath}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  if (robots) {
    html = html.replace(
      /<meta name="robots" content="[^"]*"\s*\/?>/,
      `<meta name="robots" content="${escapeHtml(robots)}" />`
    );
  }
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta property="og:type" content="[^"]*"\s*\/?>/,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );

  if (jsonLd) {
    html = html.replace(
      /<script id="cricdate-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="cricdate-jsonld" type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    );
  }

  const shellContent = `<div id="root"><main style="max-width:960px;margin:40px auto;padding:0 16px;font-family:system-ui,sans-serif"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(body)}</p>${extraLinks}<nav aria-label="Main navigation"><a href="/">Matches</a> · <a href="/series">Series</a> · <a href="/calendar">Calendar</a> · <a href="/teams">Teams</a> · <a href="/stats">Stats</a> · <a href="/rankings">Rankings</a></nav></main></div>`;
  html = html.replace(/<div id="root">[\s\S]*?<\/div>\s*<script/, `${shellContent}\n    <script`);

  return html;
}

// 1. Static primary routes (written as <route>.html so Clean URLs serves /<route> with 200 OK & no 308 redirect)
const STATIC_ROUTES = [
  {
    route: 'series',
    title: 'CricDate | Series — Upcoming & Ongoing Cricket Tournaments',
    description: 'Browse upcoming and ongoing international and domestic cricket series, tours, points tables, and tournament fixtures on CricDate.',
    heading: 'Cricket Series & Tournaments',
    body: 'Explore ongoing and upcoming international tours, ICC events, and domestic T20 leagues with fixtures and standings.',
    changefreq: 'daily',
    priority: '0.8',
  },
  {
    route: 'calendar',
    title: 'CricDate | Calendar — Cricket Fixtures & Match Schedule',
    description: 'Explore the complete international and domestic cricket schedule and interactive fixtures calendar on CricDate.',
    heading: 'Cricket Fixtures Calendar',
    body: 'Filter upcoming international and domestic cricket series by month or date.',
    changefreq: 'daily',
    priority: '0.9',
  },
  {
    route: 'teams',
    title: 'CricDate | Teams — Cricket Squads, Matches & Records',
    description: 'Explore international and domestic cricket teams, squads, match schedules, and team records on CricDate.',
    heading: 'Cricket Teams Directory',
    body: 'View international and domestic cricket teams, current squads, recent results, and format-wise statistics.',
    changefreq: 'weekly',
    priority: '0.8',
  },
  {
    route: 'stats',
    title: 'CricDate | Stats — Tournament Archives & Player Records',
    description: 'Explore IPL, T20 World Cup, ODI World Cup, and tournament batting and bowling records on CricDate.',
    heading: 'Cricket Stats & Records',
    body: 'Compare most runs, most sixes, most wickets, and tournament leaderboards across formats and seasons.',
    changefreq: 'weekly',
    priority: '0.7',
  },
  {
    route: 'rankings',
    title: 'CricDate | Rankings — ICC Men & Women Cricket Leaderboards',
    description: 'Official ICC Men and Women Test, ODI, and T20I rankings for Teams, Batters, Bowlers, and All-Rounders on CricDate.',
    heading: 'ICC Global Cricket Rankings',
    body: 'Track official ICC team and player ratings across T20I, ODI, and Test formats.',
    changefreq: 'daily',
    priority: '0.8',
  },
];

const sitemapUrls = [
  { loc: `${SITE_URL}/`, changefreq: 'hourly', priority: '1.0' },
];

for (const r of STATIC_ROUTES) {
  const html = renderPage({
    routePath: `/${r.route}`,
    title: r.title,
    description: r.description,
    heading: r.heading,
    body: r.body,
  });
  fs.writeFileSync(path.join(distDir, `${r.route}.html`), html, 'utf8');
  sitemapUrls.push({ loc: `${SITE_URL}/${r.route}`, changefreq: r.changefreq, priority: r.priority });
}

// 2. Real 404.html with noindex
const notFoundHtml = renderPage({
  routePath: '/404',
  title: 'CricDate | Page Not Found',
  description: 'The requested cricket page could not be found on CricDate.',
  robots: 'noindex, nofollow',
  heading: '404 – Page Not Found',
  body: 'The match, series, or page you requested does not exist or has moved.',
});
fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

// 3. Per-match & per-series prerendering + consolidated sitemap.xml
const [fixturesData, seriesData] = await Promise.all([
  fetchJson('/api/fixtures/live'),
  fetchJson('/api/series/upcoming'),
]);

const fixtures = Array.isArray(fixturesData?.fixtures) ? fixturesData.fixtures : [];
const seriesList = Array.isArray(seriesData?.series) ? seriesData.series : [];

if (fixtures.length > 0) {
  const matchesDir = path.join(distDir, 'matches');
  fs.mkdirSync(matchesDir, { recursive: true });

  const homepageMatchLinks = [];

  for (const m of fixtures) {
    if (!m?.key || m?.hidden) continue;
    const matchPath = `/matches/${encodeURIComponent(m.key)}`;
    const matchTitlePart = m.matchNo ? `, ${m.matchNo}` : '';
    const title = `${m.team1} vs ${m.team2}${matchTitlePart} – Live Score & Scorecard | CricDate`;
    const scorePart =
      m.score1 || m.score2
        ? `${m.team1Short || m.team1} ${m.score1 || ''} vs ${m.team2Short || m.team2} ${m.score2 || ''}`.trim()
        : `${m.team1} vs ${m.team2}`;
    const desc = `${scorePart}${m.seriesName ? ` · ${m.seriesName}` : ''}${m.venue ? ` at ${m.venue}` : ''}. Live cricket score, ball-by-ball commentary, and full scorecard on CricDate.`;

    const startMs = Number(m.startTime);
    const startDateIso =
      Number.isFinite(startMs) && startMs > 0
        ? new Date(startMs < 1e12 ? startMs * 1000 : startMs).toISOString()
        : new Date().toISOString();

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: `${m.team1} vs ${m.team2}${matchTitlePart}${m.seriesName ? ` - ${m.seriesName}` : ''}`,
      startDate: startDateIso,
      eventStatus: 'https://schema.org/EventScheduled',
      sport: 'Cricket',
      location: m.venue ? { '@type': 'Place', name: m.venue } : undefined,
      competitor: [
        { '@type': 'SportsTeam', name: m.team1 },
        { '@type': 'SportsTeam', name: m.team2 },
      ],
      url: `${SITE_URL}${matchPath}`,
    };

    const html = renderPage({
      routePath: matchPath,
      title,
      description: desc,
      ogType: 'article',
      jsonLd,
      heading: `${m.team1} vs ${m.team2}${matchTitlePart}`,
      body: desc,
    });

    fs.writeFileSync(path.join(matchesDir, `${m.key}.html`), html, 'utf8');
    sitemapUrls.push({
      loc: `${SITE_URL}${matchPath}`,
      changefreq: m.status === 'live' ? 'hourly' : 'daily',
      priority: m.status === 'live' ? '0.95' : '0.85',
    });

    if (homepageMatchLinks.length < 20) {
      homepageMatchLinks.push(`<a href="${matchPath}">${escapeHtml(m.team1)} vs ${escapeHtml(m.team2)}</a>`);
    }
  }

  // Enrich dist/index.html static shell with real <a href> match links for crawlers
  if (homepageMatchLinks.length > 0) {
    const idxHtml = fs.readFileSync(templatePath, 'utf8');
    const updatedIdx = idxHtml.replace(
      '</nav>',
      `</nav><section aria-label="Featured Cricket Matches" style="margin-top:16px"><h2>Today's Cricket Matches</h2><p>${homepageMatchLinks.join(' · ')}</p></section>`
    );
    fs.writeFileSync(templatePath, updatedIdx, 'utf8');
  }
}

if (seriesList.length > 0) {
  const seriesDir = path.join(distDir, 'series');
  fs.mkdirSync(seriesDir, { recursive: true });

  for (const s of seriesList) {
    if (!s?.sf) continue;
    const seriesPath = `/series/${encodeURIComponent(s.sf)}`;
    const title = `${s.title} – Fixtures, Points Table & Results | CricDate`;
    const desc = `View ${s.title} schedule, standings, net run rate, and match results on CricDate.`;
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: s.title,
      sport: 'Cricket',
      startDate: s.startDate || undefined,
      endDate: s.endDate || undefined,
      url: `${SITE_URL}${seriesPath}`,
    };

    const html = renderPage({
      routePath: seriesPath,
      title,
      description: desc,
      jsonLd,
      heading: s.title,
      body: desc,
    });
    fs.writeFileSync(path.join(seriesDir, `${s.sf}.html`), html, 'utf8');
    sitemapUrls.push({
      loc: `${SITE_URL}${seriesPath}`,
      changefreq: 'daily',
      priority: '0.75',
    });
  }
}

// 4. Write single consolidated dist/sitemap.xml
const todayIso = new Date().toISOString().slice(0, 10);
const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls.map(
    (u) =>
      `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${todayIso}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  ),
  '</urlset>',
].join('\n');

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(
  `SEO Prerender complete: ${STATIC_ROUTES.length} static routes, ${fixtures.length} matches, ${seriesList.length} series, ${sitemapUrls.length} sitemap URLs.`
);
