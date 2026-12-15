// Records a shot from a real game page, frame by frame, on a controlled clock.
// The page's requestAnimationFrame and performance.now are taken over (after loading) so each
// screenshot is exactly 1/60 s of game time later, and Math.random is seeded so a shot repeats.
// Frames are piped into ffmpeg; nothing is written to disk but the clip.
//   node tools/capture.mjs <shots.mjs> [name ...]
import { createRequire } from 'module';
import { spawn } from 'child_process';
import path from 'path';
// Playwright is resolved from this folder (npm install in film/), or from PLAYWRIGHT_FROM if it lives elsewhere
const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const { chromium } = require('playwright');
const FILM = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = path.resolve(FILM, '..');
const FF = process.env.FFMPEG || 'ffmpeg', FPS = 60, W = 1920, H = 1080;

export const INIT = (seed) => `(() => {
  const realRAF = window.requestAnimationFrame.bind(window), realNow = performance.now.bind(performance);
  let manual = false, fake = 0, q = [];
  performance.now = () => manual ? fake : realNow();
  window.requestAnimationFrame = cb => { if (manual) { q.push(cb); return q.length; } return realRAF(t => manual ? q.push(cb) : cb(t)); };
  let s = ${seed} | 0;
  Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__cap = { start() { manual = true; fake = realNow(); }, frame(dt) { fake += dt * 1000; const c = q; q = []; for (const f of c) f(fake); }, get t() { return fake; }, get queued() { return q.length; } };
})();`;

const shotsFile = path.resolve(process.argv[2]);
const only = process.argv.slice(3);
const STILLS = process.env.STILLS ? process.env.STILLS.split(',').map(Number) : null;
import fs from 'fs';
fs.mkdirSync(path.join(FILM, 'build/stills'), { recursive: true });
const { SHOTS, HELPERS } = await import(shotsFile);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--force-device-scale-factor=1'] });
for (const sh of SHOTS) {
  if (only.length && !only.includes(sh.name)) continue;
  const t0 = Date.now();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(INIT(sh.seed ?? 7));
  await page.goto('file://' + path.join(ROOT, sh.page));
  if (sh.handle) await page.waitForFunction(h => window[h] && window[h].info().started && !window[h].info().loading, sh.handle, { timeout: 90000, polling: 100 });
  else await page.waitForLoadState('networkidle');
  await page.waitForTimeout(sh.settle ?? 300);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => __cap.start());
  await page.waitForFunction(() => __cap.queued > 0, null, { polling: 20, timeout: 5000 });   // the frame that was waiting on a real vsync
  if (sh.css) await page.addStyleTag({ content: sh.css });
  if (HELPERS) await page.evaluate(HELPERS);
  if (sh.overlay) await page.evaluate(html => { const d = document.createElement('div'); d.id = 'filmov'; d.innerHTML = html; document.body.appendChild(d); }, sh.overlay);
  await page.evaluate(sh.setup);
  const pre = sh.pre ?? 30;
  await page.evaluate(([n, fn]) => { const F = (0, eval)('(' + fn + ')'); for (let i = 0; i < n; i++) { F(i - n); __cap.frame(1 / 60); } }, [pre, sh.each || '()=>{}']);
  const out = path.join(FILM, 'build/shots', sh.name + '.mp4');
  if (STILLS) {
    const last = Math.max(...STILLS);
    for (let i = 0; i <= last; i++) {
      await page.evaluate(([i, fn]) => { (0, eval)('(' + fn + ')')(i); __cap.frame(1 / 60); }, [i, sh.each || '()=>{}']);
      if (STILLS.includes(i)) await page.screenshot({ path: path.join(FILM, 'build/stills', `${sh.name}-${i}.png`) });
    }
    console.log(`${sh.name}: stills ${STILLS.join(',')}${errs.length ? '  ERRORS: ' + errs.join(' | ') : ''}`);
    if (sh.probe) console.log('  probe at end:', JSON.stringify(await page.evaluate(sh.probe)));
    await ctx.close(); continue;
  }
  const events = [];
  const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '8', '-pix_fmt', 'yuv444p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise(r => ff.on('close', r));
  for (let i = 0; i < sh.frames; i++) {
    await page.evaluate(([i, fn]) => { (0, eval)('(' + fn + ')')(i); __cap.frame(1 / 60); }, [i, sh.each || '()=>{}']);
    if (sh.probe) { const v = JSON.stringify(await page.evaluate(sh.probe)); if (!events.length || events[events.length - 1].v !== v) events.push({ f: i, v }); }
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
  if (sh.probe) fs.writeFileSync(out.replace(/\.mp4$/, '.events.json'), JSON.stringify(events, null, 0));
  console.log(`${sh.name}: ${sh.frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s${errs.length ? '  ERRORS: ' + errs.join(' | ') : ''}`);
  await ctx.close();
}
await browser.close();
