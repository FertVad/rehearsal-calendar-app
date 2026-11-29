import path from 'path';

// Every file of public/ is answered by the function (vercel.json routes all
// paths to server.js), and Vercel's CDN keeps a function's answer only when it
// carries s-maxage. Without it each stylesheet, script and image woke the
// function on every request (T-432; Vercel's texts in audit/evidence/T-432).
//
// max-age=0 is for the browser: file names carry no hash, so a browser that
// kept a script would pair it with the next deploy's page. s-maxage and
// stale-while-revalidate are for the CDN alone - with Cache-Control as the only
// cache header Vercel consumes both and does not send them on. The CDN's key
// includes the deployment, so a deploy starts from an empty cache and the
// lifetimes here only bound how often one deployment's file is read again.
const CDN_ASSET = 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800';

// Pages are never kept: helmet puts a fresh nonce in the CSP of each response,
// and a kept page would hand one nonce to everybody.
const PAGE = 'public, max-age=0, must-revalidate';

const CDN_ASSET_EXTENSIONS = new Set([
  '.css', '.js', '.mjs',
  '.webp', '.png', '.svg', '.ico',
  '.woff', '.woff2', '.ttf', '.otf',
]);

/**
 * express.static's setHeaders for public/. A file of any other kind keeps
 * express's own header, which the CDN does not keep.
 */
export function setStaticCacheHeaders(res, filePath) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === '.html') res.setHeader('Cache-Control', PAGE);
  else if (CDN_ASSET_EXTENSIONS.has(extension)) res.setHeader('Cache-Control', CDN_ASSET);
}
