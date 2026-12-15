// Procedural canvas textures & text — everything is generated at runtime, no image files.
import * as THREE from 'three';

const cache = new Map();
function canvasTexture(key, w, h, draw, opts = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  cache.set(key, t);
  return t;
}

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function grassTexture() {
  return canvasTexture('grass', 512, 512, (ctx, w, h) => {
    const r = rnd(7);
    ctx.fillStyle = '#5f9a3c'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = r() * w, y = r() * h, l = 2 + r() * 6;
      ctx.strokeStyle = `hsl(${88 + r() * 24}, ${38 + r() * 22}%, ${30 + r() * 22}%)`;
      ctx.lineWidth = 1 + r(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 3, y - l); ctx.stroke();
    }
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(70,120,40,${.1 + r() * .15})`; ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 20 + r() * 40, 10 + r() * 25, r() * 3, 0, 6.283); ctx.fill(); }
  }, { repeat: [1, 1] });
}
export function dirtTexture() {
  return canvasTexture('dirt', 512, 512, (ctx, w, h) => {
    const r = rnd(11);
    ctx.fillStyle = '#9c7a4a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { ctx.fillStyle = `hsl(${26 + r() * 14}, ${30 + r() * 25}%, ${32 + r() * 26}%)`; ctx.beginPath(); ctx.arc(r() * w, r() * h, .6 + r() * 2.4, 0, 6.283); ctx.fill(); }
  }, { repeat: [1, 1] });
}
export function sandTexture() {
  return canvasTexture('sand', 512, 512, (ctx, w, h) => {
    const r = rnd(13);
    ctx.fillStyle = '#e2cf98'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { ctx.fillStyle = `hsla(${40 + r() * 12}, ${40 + r() * 20}%, ${60 + r() * 25}%, .5)`; ctx.beginPath(); ctx.arc(r() * w, r() * h, .5 + r() * 1.8, 0, 6.283); ctx.fill(); }
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(160,130,80,${.08 + r() * .1})`; ctx.lineWidth = 2 + r() * 4; ctx.beginPath(); const y = r() * h; ctx.moveTo(0, y); ctx.bezierCurveTo(w * .3, y + 20 * (r() - .5), w * .6, y + 20 * (r() - .5), w, y); ctx.stroke(); }
  }, { repeat: [1, 1] });
}
export function rockTexture() {
  return canvasTexture('rock', 512, 512, (ctx, w, h) => {
    const r = rnd(17);
    ctx.fillStyle = '#8a8378'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { ctx.fillStyle = `hsl(${30 + r() * 30}, ${8 + r() * 14}%, ${30 + r() * 30}%)`; ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 7, 0, 6.283); ctx.fill(); }
    for (let i = 0; i < 50; i++) { ctx.strokeStyle = `rgba(40,35,30,${.15 + r() * .2})`; ctx.lineWidth = 1 + r() * 2; ctx.beginPath(); let x = r() * w, y = r() * h; ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 60; y += (r() - .5) * 60; ctx.lineTo(x, y); } ctx.stroke(); }
  }, { repeat: [1, 1] });
}
export function stoneWallTexture() {
  return canvasTexture('stonewall', 512, 256, (ctx, w, h) => {
    const r = rnd(19);
    ctx.fillStyle = '#6f6659'; ctx.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = row % 2 ? -30 : 0;
      while (x < w) {
        const bw = 50 + r() * 70;
        ctx.fillStyle = `hsl(${28 + r() * 20}, ${12 + r() * 12}%, ${40 + r() * 16}%)`;
        ctx.fillRect(x + 2, row * rh + 2, bw - 4, rh - 4);
        ctx.fillStyle = `rgba(255,255,255,${.04 + r() * .06})`; ctx.fillRect(x + 4, row * rh + 4, bw - 8, 4);
        x += bw;
      }
    }
  }, { repeat: [1, 1] });
}
export function woodTexture() {
  return canvasTexture('wood', 256, 256, (ctx, w, h) => {
    const r = rnd(23);
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { ctx.strokeStyle = `hsla(${22 + r() * 10}, ${40 + r() * 20}%, ${25 + r() * 30}%, .35)`; ctx.lineWidth = 1 + r() * 3; ctx.beginPath(); let y = r() * h; ctx.moveTo(0, y); ctx.bezierCurveTo(w * .3, y + 8 * (r() - .5), w * .7, y + 8 * (r() - .5), w, y); ctx.stroke(); }
  }, { repeat: [1, 1] });
}
export function metalTexture() {
  return canvasTexture('metal', 256, 256, (ctx, w, h) => {
    const r = rnd(29);
    ctx.fillStyle = '#8d99a6'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { ctx.fillStyle = `hsla(210, ${5 + r() * 10}%, ${50 + r() * 30}%, .25)`; ctx.fillRect(r() * w, 0, 1 + r() * 2, h); }
  }, { repeat: [1, 1] });
}
export function waterNormalTexture() {
  return canvasTexture('waterN', 256, 256, (ctx, w, h) => {
    const r = rnd(31);
    ctx.fillStyle = 'rgb(128,128,255)'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { ctx.strokeStyle = `rgba(${100 + r() * 60},${100 + r() * 60},${220 + r() * 35},.5)`; ctx.lineWidth = 1 + r() * 3; const x = r() * w, y = r() * h; ctx.beginPath(); ctx.arc(x, y, 6 + r() * 20, r() * 6, r() * 6 + 1.2); ctx.stroke(); }
  }, { repeat: [3, 3], linear: true });
}
export function glowTexture() {
  return canvasTexture('glow', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}
export function smokeTexture() {
  return canvasTexture('smoke', 128, 128, (ctx, w, h) => {
    const r = rnd(37);
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${.05 + r() * .1})`; ctx.beginPath(); ctx.arc(w / 2 + (r() - .5) * 50, h / 2 + (r() - .5) * 50, 10 + r() * 20, 0, 6.283); ctx.fill(); }
  });
}
export function cloudTexture() {
  return canvasTexture('cloud', 256, 256, (ctx, w, h) => {
    const r = rnd(41);
    for (let i = 0; i < 26; i++) {
      const g = ctx.createRadialGradient(w / 2 + (r() - .5) * 120, h / 2 + (r() - .5) * 60, 0, w / 2 + (r() - .5) * 120, h / 2 + (r() - .5) * 60, 40 + r() * 40);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
  });
}

// ---------- sign artwork (canvas) ----------
const FONT_TITLE = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const FONT_GLYPH = '"Segoe UI Symbol", "Noto Sans Symbols", "Arial Unicode MS", sans-serif';
const ALIEN_GLYPHS = 'ᚠᚡᚢᚣᚤᚥᚦᚧᚨᚩᚪᚫᚬᚭᚮᚯᚰᚱᚲᚳᚴᚵᚶᚷᚸᚹᚺᚻᚼᚽᚾᚿᛀᛁᛂᛃᛄᛅᛆᛇᛈᛉᛊᛋᛌᛍᛎᛏᛐᛑᛒᛓᛔᛕᛖᛗᛘᛙᛚᛛᛜᛝᛞᛟ';
function glyphs(n, r) { let s = ''; for (let i = 0; i < n; i++) s += ALIEN_GLYPHS[(r() * ALIEN_GLYPHS.length) | 0]; return s; }

export function signTexture(spec, kind) {
  const W = 1024, H = 640;
  return canvasTexture('sign-' + spec.name, W, H, (ctx, w, h) => {
    const r = rnd(spec.name.length * 131 + 7);
    const alien = kind === 'alien';
    const bg = alien ? '#0d1a2b' : '#f6ecd2';
    const fg = alien ? '#8ff3ff' : '#1b2430';
    const accent = alien ? '#ffb347' : '#c0392b';
    // background with subtle border
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (alien) {
      // starfield
      for (let i = 0; i < 220; i++) { ctx.fillStyle = `rgba(143,243,255,${.15 + r() * .6})`; ctx.beginPath(); ctx.arc(r() * w, r() * h, .5 + r() * 1.5, 0, 6.283); ctx.fill(); }
      // planet disc
      const g = ctx.createRadialGradient(w * .82, h * .22, 10, w * .82, h * .22, 150);
      g.addColorStop(0, spec.planetColor || '#7be3ff'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w * .82, h * .22, 150, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.ellipse(w * .82, h * .22, 220, 44, -.35, 0, 6.283); ctx.fill();
    } else {
      for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(90,70,40,${r() * .06})`; ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 3, 0, 6.283); ctx.fill(); }
    }
    // border frame
    ctx.strokeStyle = alien ? 'rgba(143,243,255,.5)' : 'rgba(60,40,20,.5)'; ctx.lineWidth = 6; ctx.strokeRect(18, 18, w - 36, h - 36);
    // header band
    ctx.fillStyle = accent; ctx.fillRect(18, 18, w - 36, 118);
    ctx.fillStyle = alien ? '#0d1a2b' : '#fff'; ctx.font = `700 26px ${FONT_TITLE}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(alien ? 'XENO Zoological Exchange · SPECIMEN FILE' : 'COSMIC ZOO · TERRA COLLECTION', 44, 60);
    // name
    ctx.font = `800 ${spec.name.length > 14 ? 60 : 72}px ${FONT_TITLE}`; ctx.fillStyle = alien ? '#0d1a2b' : '#fff';
    ctx.fillText(spec.name, 44, 104);
    // glyph line (alien writing) under the header
    ctx.font = `26px ${FONT_GLYPH}`; ctx.fillStyle = alien ? 'rgba(143,243,255,.75)' : 'rgba(60,40,20,.6)';
    ctx.fillText(glyphs(26, r), 44, 168);
    // rows
    const rows = [
      ['HOME WORLD', spec.planet],
      ['DIET', spec.diet],
      [alien ? 'WHY DANGEROUS' : 'TEMPERAMENT', spec.danger],
    ];
    let y = 218;
    for (const [label, text] of rows) {
      ctx.font = `700 18px ${FONT_TITLE}`; ctx.fillStyle = accent; ctx.fillText(label, 44, y);
      ctx.font = `500 27px ${FONT_TITLE}`; ctx.fillStyle = fg;
      const lines = wrap(ctx, text, 44, y + 34, w - 88, 34);
      y += 34 + lines * 34 + 14;
    }
    // footer warning
    ctx.fillStyle = alien ? 'rgba(255,179,71,.12)' : 'rgba(192,57,43,.1)'; ctx.fillRect(18, h - 76, w - 36, 58);
    ctx.font = `700 18px ${FONT_TITLE}`; ctx.fillStyle = accent; ctx.textAlign = 'center';
    ctx.fillText(alien ? '⚠ KEEP BEHIND THE CONTAINMENT FIELD · DO NOT FEED · DO NOT ANSWER QUESTIONS' : 'Please don\'t feed the animals — they have a strict diet', w / 2, h - 46);
    ctx.textAlign = 'left';
  });
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = ''; let yy = y; let n = 0;
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); n++; line = wd; yy += lh; } else line = t;
  }
  if (line) { ctx.fillText(line, x, yy); n++; }
  return n;
}
export function glyphLineTexture(seed, n = 14) {
  return canvasTexture('glyphline-' + seed, 512, 64, (ctx, w, h) => {
    const r = rnd(seed); ctx.clearRect(0, 0, w, h);
    ctx.font = `34px ${FONT_GLYPH}`; ctx.fillStyle = '#8ff3ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(glyphs(n, r), w / 2, h / 2);
  });
}

// ---------- entrance arch letters (3D-extruded text comes from FontLoader; here only logo canvas) ----------
export function logoTexture() {
  return canvasTexture('logo', 1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#ffb347');
    ctx.fillStyle = g; ctx.font = `900 150px Impact, "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(w / 2, h / 2 - 10); ctx.scale(1, 1.15); ctx.fillText('COSMIC ZOO', 0, 0); ctx.restore();
    ctx.strokeStyle = '#7a3b12'; ctx.lineWidth = 8; ctx.strokeText('COSMIC ZOO', w / 2, h / 2 - 10);
    ctx.font = `600 34px "Segoe UI", sans-serif`; ctx.fillStyle = '#8ff3ff';
    ctx.fillText('I N T E R G A L A C T I C   W I L D L I F E   P A R K', w / 2, h - 36);
  });
}
