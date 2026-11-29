/**
 * T-432: Vercel's CDN keeps a function's response only when it says s-maxage,
 * and every file of public/ is a function's response here (vercel.json routes
 * everything to server.js). Styles, scripts and images therefore say it; pages
 * do not, because each response carries its own CSP nonce; nothing outside
 * express.static changes. Read through the real app.
 */
import { jest } from '@jest/globals';
import http from 'node:http';

const database = { get: jest.fn(), all: jest.fn(), run: jest.fn(), transaction: jest.fn() };
jest.unstable_mockModule('../../database/db.js', () => ({ default: database, isPostgres: false }));
jest.unstable_mockModule('../../config/env.js', () => { throw new Error('Tests must not load .env'); });

const runtime = { ensureInitialized: jest.fn(async () => true), checkReady: jest.fn(async () => true) };

const ASSET = 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800';
const PAGE = 'public, max-age=0, must-revalidate';

let server;
beforeAll(async () => {
  const { createApp } = await import('../../app.js');
  await new Promise((resolve, reject) => {
    server = createApp({ databaseRuntime: runtime }).listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
});
afterAll(async () => {
  server?.closeAllConnections();
  if (server) await new Promise(resolve => server.close(resolve));
});

const get = (route, headers) => fetch(`http://127.0.0.1:${server.address().port}${route}`, { headers, redirect: 'manual' });
async function cacheControl(route, status = 200) {
  const response = await get(route);
  expect([route, response.status]).toEqual([route, status]);
  return response.headers.get('cache-control');
}

describe('files of public/ that the CDN keeps', () => {
  it.each([
    '/cinema.css',
    '/cinema.js',
    '/lang.js',
    '/vendor/three.module.min.js',
    '/legal.css',
    '/i18n.js',
    '/legal.js',
    '/assets/mark.webp',
    '/assets/icon-180.png',
    '/invite-page/invite.css',
    '/invite-page/invite.js',
    '/admin/dashboard.css',
    '/admin/dashboard.js',
  ])('%s is kept by the CDN and revalidated by the browser', async (route) => {
    expect(await cacheControl(route)).toBe(ASSET);
  });

  it('gives the browser no lifetime: file names carry no hash, so a new page must not meet an old script', async () => {
    const header = await cacheControl('/legal.css');
    expect(header).toMatch(/(^|, )max-age=0(,|$)/);
    expect(header).not.toMatch(/immutable|private|no-store|no-cache/);
  });

  // node:http, because fetch adds Cache-Control: no-cache to a conditional
  // request and express then answers 200.
  it('says the same on a revalidation', async () => {
    const etag = (await get('/legal.css')).headers.get('etag');
    const again = await new Promise((resolve, reject) => {
      http.get({ host: '127.0.0.1', port: server.address().port, path: '/legal.css', headers: { 'If-None-Match': etag } }, (response) => {
        response.resume();
        resolve(response);
      }).on('error', reject);
    });
    expect(again.statusCode).toBe(304);
    expect(again.headers['cache-control']).toBe(ASSET);
  });

  // What express.static's setHeaders says of a file, whether or not public/
  // has one of the kind today (fonts and .mjs come with the next landing).
  async function headerFor(file) {
    const { setStaticCacheHeaders } = await import('../../utils/staticCache.js');
    const res = { setHeader: jest.fn() };
    setStaticCacheHeaders(res, `/var/task/public/any/${file}`);
    return res.setHeader.mock.calls;
  }

  it.each(['css', 'js', 'mjs', 'webp', 'png', 'svg', 'ico', 'woff', 'woff2', 'ttf', 'otf'])('.%s is one of them', async (extension) => {
    expect(await headerFor(`file.${extension}`)).toEqual([['Cache-Control', ASSET]]);
    expect(await headerFor(`FILE.min.${extension.toUpperCase()}`)).toEqual([['Cache-Control', ASSET]]);
  });

  it('.html is a page', async () => {
    expect(await headerFor('file.html')).toEqual([['Cache-Control', PAGE]]);
  });

  it.each(['file.json', 'file.txt', 'file.js.map', 'file.pdf', 'file', 'css'])('%s is left to express', async (file) => {
    expect(await headerFor(file)).toEqual([]);
  });
});

describe('pages stay out of the CDN: each response has its own CSP nonce', () => {
  it.each(['/', '/lead', '/cast', '/privacy', '/support', '/index.html', '/lead.html', '/cast.html', '/privacy.html', '/support.html'])('%s keeps its header', async (route) => {
    expect(await cacheControl(route)).toBe(PAGE);
  });

  it('two answers of one page carry two nonces', async () => {
    const nonce = async () => /'nonce-([^']+)'/.exec((await get('/')).headers.get('content-security-policy'))[1];
    expect(await nonce()).not.toBe(await nonce());
  });
});

describe('everything that is not a file of public/ is as it was', () => {
  it.each([
    ['/api/health', 200, null],
    ['/api/ready', 200, 'no-store'],
    ['/api/native/app-version', 200, 'no-store'],
    ['/api/nothing-here.js', 404, null],
    ['/invite/ABC123', 200, null],
    ['/.well-known/apple-app-site-association', 200, null],
    ['/.well-known/assetlinks.json', 200, null],
    ['/missing.css', 404, null],
    ['/assets/missing.webp', 404, null],
  ])('%s answers %i with Cache-Control %s', async (route, status, expected) => {
    expect(await cacheControl(route, status)).toBe(expected);
  });

  it('the admin document is not given to the CDN', async () => {
    const response = await get('/admin');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control') ?? '').not.toMatch(/s-maxage/);
  });

  it('apple-app-site-association is the route\'s JSON, not a file', async () => {
    const response = await get('/.well-known/apple-app-site-association');
    expect(response.headers.get('content-type')).toMatch(/^application\/json/);
    expect((await response.json()).applinks.details[0].paths).toEqual(['/invite/*']);
  });
});
