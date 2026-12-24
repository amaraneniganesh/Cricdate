import fs from 'fs';
import path from 'path';

const distDir = path.resolve('dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found; skipping SEO prerender.');
  process.exit(0);
}

const baseHtml = fs.readFileSync(templatePath, 'utf8');

const ROUTES = [
  {
    route: 'series',
    title: 'CricDate | Series — Upcoming & Ongoing Cricket Tournaments',
    description: 'Browse upcoming and ongoing international and domestic cricket series, tours, points tables, and tournament fixtures on CricDate.',
    heading: 'Cricket Series & Tournaments',
    body: 'Explore ongoing and upcoming international tours, ICC events, and domestic T20 leagues with fixtures and standings.',
  },
  {
    route: 'calendar',
    title: 'CricDate | Calendar — Cricket Fixtures & Match Schedule',
    description: 'Explore the complete international and domestic cricket schedule and interactive fixtures calendar on CricDate.',
    heading: 'Cricket Fixtures Calendar',
    body: 'Filter upcoming international and domestic cricket series by month or date.',
  },
  {
    route: 'teams',
    title: 'CricDate | Teams — Cricket Squads, Matches & Records',
    description: 'Explore international and domestic cricket teams, squads, match schedules, and team records on CricDate.',
    heading: 'Cricket Teams Directory',
    body: 'View international and domestic cricket teams, current squads, recent results, and format-wise statistics.',
  },
  {
    route: 'stats',
    title: 'CricDate | Stats — Tournament Archives & Player Records',
    description: 'Explore IPL, T20 World Cup, ODI World Cup, and tournament batting and bowling records on CricDate.',
    heading: 'Cricket Stats & Records',
    body: 'Compare most runs, most sixes, most wickets, and tournament leaderboards across formats and seasons.',
  },
  {
    route: 'rankings',
    title: 'CricDate | Rankings — ICC Men & Women Cricket Leaderboards',
    description: 'Official ICC Men and Women Test, ODI, and T20I rankings for Teams, Batters, Bowlers, and All-Rounders on CricDate.',
    heading: 'ICC Global Cricket Rankings',
    body: 'Track official ICC team and player ratings across T20I, ODI, and Test formats.',
  },
];

for (const r of ROUTES) {
  const canonicalUrl = `https://cricdate.pages.dev/${r.route}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${r.title}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${r.description}" />`
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${r.title}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${r.description}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${r.title}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${r.description}" />`
  );

  const shellContent = `<div id="root"><main style="max-width:960px;margin:40px auto;padding:0 16px;font-family:system-ui,sans-serif"><h1>${r.heading}</h1><p>${r.body}</p><nav aria-label="Main navigation"><a href="/">Matches</a> · <a href="/series">Series</a> · <a href="/calendar">Calendar</a> · <a href="/teams">Teams</a> · <a href="/stats">Stats</a> · <a href="/rankings">Rankings</a></nav></main></div>`;
  html = html.replace(/<div id="root">[\s\S]*?<\/div>\s*<script/, `${shellContent}\n    <script`);

  const outDir = path.join(distDir, r.route);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  console.log(`Prerendered SEO shell: /${r.route}/index.html`);
}
