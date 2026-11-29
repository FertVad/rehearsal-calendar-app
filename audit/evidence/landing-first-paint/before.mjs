import { webkit } from 'playwright';
import fs from 'node:fs';
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://localhost:4311';
const pages = [['home', '/cinema'], ['lead', '/cinema-lead'], ['cast', '/cinema-cast']];
const browser = await webkit.launch();
for (const [name, path] of pages) for (const width of [390, 1440]) for (const lang of ['en', 'ru']) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 2, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let release; const held = new Promise((r) => { release = r; });
  let threeAt = null; const t0 = Date.now();
  await page.route('**/vendor/three.module.min.js', async (route) => { await Promise.race([held, new Promise((r) => setTimeout(r, 3000))]); threeAt = Date.now() - t0; await route.continue(); });
  await page.goto(`${BASE}${path}?lang=${lang}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.readyState !== 'loading' && [...document.styleSheets].some((s) => s.href && s.href.includes('cinema.css')));
  await page.waitForTimeout(500);
  const visible = await page.evaluate(() => [...document.querySelectorAll('.beat__copy')].filter((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.visibility !== 'hidden' && +c.opacity > 0.05; }).length);
  const file = `${OUT}/${name}-${width}-${lang}-500ms.png`;
  const shotStart = Date.now() - t0;
  await page.screenshot({ path: file });
  const shotEnd = Date.now() - t0; const threeBeforeShot = threeAt !== null && threeAt < shotEnd; release();
  console.log(file.split('/').pop(), 'copies stacked and visible:', visible, 'html class:', JSON.stringify(await page.evaluate(() => document.documentElement.className)), errors.join('|'), `shot ${shotStart}-${shotEnd} ms, three released at ${threeAt} ms, before shot ended: ${threeBeforeShot}`);
  await ctx.close();
}
await browser.close();
