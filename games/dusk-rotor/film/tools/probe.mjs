// node tools/probe.mjs <page> <handle> <seed> "<js run after start; may return a value>"  (uses the same clock takeover as capture)
import { createRequire } from 'module';
import path from 'path';
// Playwright is resolved from this folder (npm install in film/), or from PLAYWRIGHT_FROM if it lives elsewhere
const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const [pg, handle, seed, js] = process.argv.slice(2);
const INIT = (seed) => `(() => {
  const realRAF = window.requestAnimationFrame.bind(window), realNow = performance.now.bind(performance);
  let manual = false, fake = 0, q = [];
  performance.now = () => manual ? fake : realNow();
  window.requestAnimationFrame = cb => { if (manual) { q.push(cb); return q.length; } return realRAF(t => manual ? q.push(cb) : cb(t)); };
  let s = ${seed} | 0;
  Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__cap = { start() { manual = true; fake = realNow(); }, frame(dt) { fake += dt * 1000; const c = q; q = []; for (const f of c) f(fake); }, run(n, f) { for (let i = 0; i < n; i++) { if (f) f(i); this.frame(1 / 60); } }, get queued() { return q.length; } };
})();`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.addInitScript(INIT(+seed));
await page.goto('file://' + path.join(ROOT, pg));
await page.waitForFunction(h => window[h] && window[h].info().started && !window[h].info().loading, handle, { timeout: 90000, polling: 100 });
await page.waitForTimeout(300);
await page.evaluate(() => __cap.start());
  await page.waitForFunction(() => __cap.queued > 0, null, { polling: 20, timeout: 5000 });   // the frame that was waiting on a real vsync
console.log(JSON.stringify(await page.evaluate('(async()=>{' + js + '})()'), null, 0));
if (errs.length) console.log('ERR', errs.join('|'));
await browser.close();
