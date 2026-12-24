const SITE_URL = 'https://cricdate.pages.dev';
const DEFAULT_IMAGE = `${SITE_URL}/og-1200x630.jpg`;
const SITE_NAME = 'CricDate';

function upsertMeta(attrName, attrValue, content) {
  if (!content || typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function upsertCanonical(url) {
  if (!url || typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function upsertJsonLd(data) {
  if (typeof document === 'undefined') return;
  const id = 'cricdate-jsonld';
  let script = document.getElementById(id);
  if (!data) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

/**
 * Build Schema.org NewsArticle JSON-LD for public cricket news & articles.
 */
export function buildNewsArticleJsonLd({
  headline,
  description,
  path = '/',
  image = DEFAULT_IMAGE,
  datePublished,
  dateModified,
  authorName = SITE_NAME,
  isPublic = true,
}) {
  if (!isPublic || !headline) return null;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${SITE_URL}${cleanPath}`;
  const nowIso = new Date().toISOString();

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline,
    description: description || headline,
    image: [image || DEFAULT_IMAGE],
    datePublished: datePublished || nowIso,
    dateModified: dateModified || datePublished || nowIso,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    author: {
      '@type': 'Organization',
      name: authorName,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: DEFAULT_IMAGE,
      },
    },
    isAccessibleForFree: true,
    articleSection: 'Cricket',
  };
}

/**
 * Dynamically update document title, meta description, robots visibility (public vs private),
 * canonical URL, Open Graph / Twitter Card tags, and JSON-LD structured data for SEO.
 */
export function applySeo({
  title,
  description,
  keywords,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  isPublic = true,
  jsonLd = null,
}) {
  if (typeof document === 'undefined') return;

  const fullTitle = title || `${SITE_NAME} | Live Cricket Scores, Calendar & Rankings`;
  const desc =
    description ||
    'Real-time cricket match center with live scores, ball-by-ball commentary, interactive match calendar, series, team stats, and ICC rankings.';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${SITE_URL}${cleanPath}`;
  const ogImage = image || DEFAULT_IMAGE;

  document.title = fullTitle;

  upsertMeta(
    'name',
    'robots',
    isPublic
      ? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
      : 'noindex, nofollow'
  );
  upsertMeta('name', 'description', desc);
  if (keywords) upsertMeta('name', 'keywords', keywords);
  upsertCanonical(canonicalUrl);

  // Open Graph
  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:locale', 'en_US');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', desc);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');

  // Twitter / X
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', desc);
  upsertMeta('name', 'twitter:image', ogImage);

  // Structured Data (JSON-LD) — only emit for public content
  upsertJsonLd(isPublic ? jsonLd : null);
}
