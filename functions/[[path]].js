/**
 * Cloudflare Pages Catch-All Function:
 * - Serves static assets & prerendered .html files directly
 * - Serves index.html with per-route canonical for dynamic SPA routes (/matches/*, /series/*, /player/*)
 * - Returns genuine HTTP 404 (404.html) for unknown paths to eliminate soft 404s
 */
export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  // 1. Direct file / asset / prerendered clean-URL match
  const assetRes = await env.ASSETS.fetch(request);
  if (assetRes.status !== 404) {
    return assetRes;
  }

  // 2. Dynamic SPA routes (e.g., new live matches or player profiles not prerendered at build time)
  const isDynamicAppRoute =
    /^\/matches\/[^/]+\/?$/.test(pathname) ||
    /^\/series\/[^/]+\/?$/.test(pathname) ||
    /^\/player\/[^/]+\/?$/.test(pathname);

  if (isDynamicAppRoute) {
    const idxReq = new Request(new URL('/index.html', url.origin), request);
    const idxRes = await env.ASSETS.fetch(idxReq);
    const html = await idxRes.text();
    const canonical = `${url.origin}${pathname.replace(/\/+$/, '')}`;
    const patched = html.replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${canonical}" />`
    );
    return new Response(patched, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  // 3. Unknown routes -> genuine HTTP 404 status
  const notFoundReq = new Request(new URL('/404.html', url.origin), request);
  const notFoundRes = await env.ASSETS.fetch(notFoundReq);
  const notFoundBody = await notFoundRes.text();
  return new Response(notFoundBody, {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
