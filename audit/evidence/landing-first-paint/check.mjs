// node check.mjs <outdir> <scenario,...>   (PW_TEST_SCREENSHOT_NO_FONTS_READY=1)
import { webkit, chromium } from 'playwright';
import fs from 'node:fs';
const OUT = process.argv[2];
const ONLY = (process.argv[3] || '').split(',').filter(Boolean);
const engine = process.env.ENGINE === 'chromium' ? chromium : webkit;
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://localhost:4311';
const pages = [['home', '/cinema'], ['lead', '/cinema-lead'], ['cast', '/cinema-cast']];
const state = () => {
  const copies = [...document.querySelectorAll('.beat__copy')].map((e) => {
    const c = getComputedStyle(e); const r = e.getBoundingClientRect();
    return { pos: c.position, shown: c.visibility !== 'hidden' && +c.opacity > 0.05, op: (+c.opacity).toFixed(2), top: Math.round(r.top), h: Math.round(r.height), left: Math.round(r.left), w: Math.round(r.width) };
  });
  return { cls: document.documentElement.className, copies };
};
// Texts on top of each other: two shown copies whose boxes intersect.
const stacked = (s) => { const v = s.copies.filter((c) => c.shown); let n = 0; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (v[i].top + 2 < v[j].top + v[j].h && v[j].top + 2 < v[i].top + v[i].h && v[i].left + 2 < v[j].left + v[j].w && v[j].left + 2 < v[i].left + v[i].w) n++; /* 2 px: neighbours' rounded edges */ return n; };
const ribbon = (s) => s.cls.split(' ').includes('no-3d') && s.copies.every((c) => c.pos === 'static' && c.shown) && stacked(s) === 0;
const scenarios = {
  // three.js held: what is on screen 500 ms after the HTML
  held: { hold: 'three', at: 500, expect: (s) => stacked(s) === 0 && s.copies.filter((c) => c.shown && c.pos === 'fixed').length === 1 && s.copies[0].shown },
  loaded: { settle: true, scroll: true },
  nojs: { js: false, expect: ribbon, full: true },
  'blocked-cinema': { abort: '**/cinema.js', expect: ribbon, full: true },
  'blocked-three': { abort: '**/vendor/three.module.min.js', expect: ribbon, full: true },
  'reduced-motion': { reduced: true, expect: ribbon, full: true },
  'no-webgl': { nogl: true, expect: ribbon, full: true },
  'never-arrives': { hold: 'three', at: 9000, expect: ribbon, forever: true, few: true },
};
const browser = await engine.launch();
let bad = 0; const record = {};
for (const [sc, o] of Object.entries(scenarios)) {
  if (ONLY.length && !ONLY.includes(sc)) continue;
  for (const [name, path] of pages) for (const width of [390, 1440]) for (const lang of ['en', 'ru']) {
    if (o.few && !(name === 'home' && lang === 'en')) continue;
    const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 2, ignoreHTTPSErrors: true, javaScriptEnabled: o.js !== false, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)));
    let release = () => {};
    if (o.hold) { const held = new Promise((r) => { release = r; }); await page.route('**/vendor/three.module.min.js', async (route) => { await held; await route.continue().catch(() => {}); }); }
    if (o.abort) await page.route(o.abort, (route) => route.abort());
    if (o.nogl) await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    const id = `${sc}-${name}-${width}-${lang}`;
    await page.goto(`${BASE}${path}?lang=${lang}${o.scroll ? '&still' : ''}`, { waitUntil: 'commit' });
    if (o.js === false) await page.waitForLoadState('load');
    else await page.waitForFunction(() => document.readyState !== 'loading' && [...document.styleSheets].some((s) => s.href && s.href.includes('cinema.css')));
    await page.waitForTimeout(o.at ?? 1500);
    let s = o.js === false ? null : await page.evaluate(state);
    if (o.js === false) {
      // no page scripts: read the layout from outside
      s = await page.evaluate(state).catch(() => null);
    }
    await page.screenshot({ path: `${OUT}/${id}.png`, fullPage: !!o.full });
    release();
    let line = `${id}: class "${s?.cls}", shown ${s?.copies.filter((c) => c.shown).length}/${s?.copies.length}, stacked pairs ${s ? stacked(s) : '?'}`;
    if (o.expect) { const ok = s && o.expect(s); if (!ok) bad++; line += ok ? '  OK' : '  FAIL'; }
    if (o.scroll) {
      const steps = [];
      const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (const f of [0, .12, .3, .5, .7, .9, 1]) {
        await page.evaluate((y) => scrollTo(0, y), Math.round(total * f));
        await page.waitForTimeout(350);
        steps.push({ f, total, ...(await page.evaluate(state)) });
        if (f === .5) await page.screenshot({ path: `${OUT}/${id}-mid.png` });
      }
      record[id] = steps;
    }
    if (errors.length) line += `  errors: ${errors.join(' | ')}`;
    console.log(line);
    await ctx.close();
  }
}
if (Object.keys(record).length) fs.writeFileSync(`${OUT}/loaded-state.json`, JSON.stringify(record, null, 1));
await browser.close();
console.log(bad ? `FAILED: ${bad}` : 'all expectations met');
process.exit(bad ? 1 : 0);
