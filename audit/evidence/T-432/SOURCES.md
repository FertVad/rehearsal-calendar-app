# Vercel documentation read for T-432

Read on 29.11.2026. Only quotes are kept here: the pages are Vercel's text and
are not stored in this repository. Each page has a markdown rendition at
`<page>.md`; the line numbers below are those of that rendition as served on
29.11.2026 and will drift as Vercel edits the pages - find a quote by its
words. `node audit/evidence/T-432/fetch-docs.mjs` fetches the four renditions
into a new temporary directory, outside the repository, and prints where.

| Short name below | Page | `last_updated` of the rendition |
|---|---|---|
| cdn-cache | https://vercel.com/docs/caching/cdn-cache | 2026-09-14 |
| cache-control-headers | https://vercel.com/docs/caching/cache-control-headers | 2026-09-14 |
| purge | https://vercel.com/docs/caching/cdn-cache/purge | 2026-09-03 |
| vercel-json | https://vercel.com/docs/project-configuration/vercel-json | 2026-08-14 |

## Question 1. Does the CDN keep a function's response by `s-maxage` when vercel.json uses `builds` and `routes`?

Yes for a function's response; the pages name no exception for `builds`/`routes`.

- cdn-cache, line 60: "To cache the response of Functions on Vercel's CDN, you
  must include `Cache-Control` headers with **any** of the following
  directives: `s-maxage=N`; `s-maxage=N, stale-while-revalidate=Z`;
  `s-maxage=N, stale-while-revalidate=Z, stale-if-error=Z`".
- cdn-cache, lines 51-56: "You can cache responses on Vercel with
  `Cache-Control` headers defined in: 1. Responses from Vercel Functions
  2. Route definitions in `vercel.json` or `next.config.js` ... if you return
  `Cache-Control` headers in a Vercel Function, it will override the headers
  defined for the same route in `vercel.json`".
- cdn-cache, line 21: "CDN caching is available for all deployments and domains
  on your account, regardless of the pricing plan."
- vercel-json, line 1919 (legacy `builds`): "The following will include all
  HTML files as-is (to be served statically), and build all Python files and JS
  files into Vercel functions" - `{ "src": "*.js", "use": "@vercel/node" }`.
  So what `builds` + `@vercel/node` makes of `server.js` is a Vercel Function,
  the thing line 60 speaks of.
- vercel-json, line 1219 (in the `routes` section): a route with
  `"headers": { "cache-control": "s-maxage=1000" }` - `routes` and CDN caching
  are shown together.

What the pages do not say: there is no sentence that names `builds` and
`s-maxage` at once. The conclusion rests on "what `builds` produces is a Vercel
Function" plus "a Function's response with `s-maxage` is cached". It is to be
confirmed on the first deploy: two requests for `/styles.css`, the second with
`x-vercel-cache: HIT` (cache-control-headers, line 353, describes this check).

Criteria the response has to meet (cdn-cache, lines 770-779): GET or HEAD; no
`Authorization` request header; status 200, 404, 410, 301, 302, 307 or 308; at
most 10MB; no `set-cookie`; no `private`, `no-cache` or `no-store`; no
`Vary: *` and no `Vary` naming `Cookie`. A file of public/ meets them: the
server sets no cookie, and `Vary: Origin` (cors) names neither. The largest
file expected, `vendor/three.module.min.js`, is far under 10MB.

`CDN-Cache-Control` was not chosen: with it "Vercel forwards `Cache-Control`
to the client as is" and `CDN-Cache-Control` itself is returned to the browser
(cdn-cache, lines 280-285; cache-control-headers, line 45). With
`Cache-Control` alone the CDN's part never reaches the browser:

- cache-control-headers, line 45: "When `Cache-Control` is the only cache
  header on the response, Vercel's proxy consumes `s-maxage`. After processing
  it, the CDN does not include it in the final HTTP response to the client."
- cache-control-headers, line 62: the same of `stale-while-revalidate`, and:
  "This allows you to deliver the latest content to your visitors right after
  creating a new deployment (as opposed to waiting for browser cache to
  expire). It also prevents content-flash."
- cache-control-headers, lines 151-156: function says
  `Cache-Control: s-maxage=60` -> "Headers sent to the client:
  `Cache-Control: public, max-age=0`".

## Question 2. Is that cache dropped by a new deploy?

Yes: the deployment is part of the cache key.

- purge, lines 27-35: "Each request to Vercel's CDN has a cache key derived
  from the following: The request method; The request URL; The host domain;
  The unique deployment URL; The scheme. Since each deployment has a different
  cache key, you can promote a new deployment to production without affecting
  the cache of the previous deployment."
- cache-control-headers, line 35: "`max-age=0, s-maxage=86400` is a safe
  starting point. It lets Vercel's CDN cache and invalidate responses on
  deploy, and the browser always gets the latest version."

## HTML stays out

- cache-control-headers, line 22: "The default value is `cache-control:
  public, max-age=0, must-revalidate` which instructs both the CDN and the
  browser not to cache." This is exactly what the server says for `.html`.

## Limits worth knowing

- cdn-cache, line 803: "cache times are best-effort and not guaranteed ... If
  your asset is rarely requested (e.g. once a day), it may be evicted from the
  regional cache." The cache is per region (line 795): the first request in
  each region after a deploy is a MISS.

## The test, before and after

- `red-before.txt` - `__tests__/routes/staticCache.test.js` with `app.js` of
  the commit before the fix.
- `green-after.txt` - the same test on the fix.
