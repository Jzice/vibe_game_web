// App shell: title screen, town map, scene HUD, settings, install prompt.
import { load, data, save, resetAll } from './store.js';
import { unlockAudio, sfx, syncMusic } from './audio.js';
import { initScene, enterScene, leaveScene, tidyScene, bringChar, refreshChar, unpack, currentScene } from './scene.js';
import { SCENES } from './world/index.js';
import { avatarSvg } from './avatar.js';
import { ITEMS } from './items.js';
import { drawMap } from './map.js';
import { initEditor, openEditor, editorOpen, close as closeEditor } from './editor.js';
import { initTyper, openTyper, typerOpen, closeTyper } from './typer.js';

load();

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let view = 'title';

function show(name) {
  view = name;
  for (const s of ['title', 'map', 'scene']) {
    const el = $(s);
    el.classList.toggle('show', s === name);
    if (s === name) { el.classList.add('enter'); setTimeout(() => el.classList.remove('enter'), 400); }
  }
}

// ------------------------------------------------------------ title

function buildTitle() {
  const glyphs = ['🍭', '🍬', '🧁', '🍩', '🍦', '🎈', '⭐', '🍓', '🍪', '🌈'];
  const spots = [[4, 8], [16, 70], [30, 6], [46, 80], [58, 10], [70, 74], [84, 12], [94, 58], [38, 44], [2, 44]];
  $('title-floaters').innerHTML = spots.map(([x, y], i) =>
    `<span style="left:${x}%;top:${y}%;font-size:${4 + (i % 3) * 1.6}vh;animation-delay:-${(i * 0.53).toFixed(2)}s;animation-duration:${2.4 + (i % 4) * 0.5}s">${glyphs[i]}</span>`).join('');
  const hero = $('title-hero');
  hero.innerHTML = `<div class="wave">${avatarSvg(data.chars.gabriel.cfg, { crop: 'full' })}</div>`;
  const arm = hero.querySelector('.armR');
  if (arm) arm.setAttribute('transform', `rotate(-150 ${arm.dataset.px} ${arm.dataset.py})`);
}

function goFullscreen() {
  // In a phone browser tab, go fullscreen + landscape so it feels like an app.
  // (When installed, the manifest already takes care of this.)
  if (!matchMedia('(pointer: coarse)').matches) return;
  if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return;
  const el = document.documentElement;
  if (!el.requestFullscreen) return;
  el.requestFullscreen({ navigationUI: 'hide' })
    .then(() => window.screen.orientation && window.screen.orientation.lock && window.screen.orientation.lock('landscape'))
    .catch(() => {});
}

$('btn-play').addEventListener('click', () => {
  unlockAudio();
  sfx('yay');
  goFullscreen();
  toMap();
});

// ------------------------------------------------------------ map

function toMap() {
  leaveScene();
  closePanels();
  drawMap($('map-art'), data.chars.gabriel.cfg);
  show('map');
  updateArrows();
  if (data.seen.hint) document.querySelector('.map-hint').hidden = true;
}

// The map is wider than the screen: swipe it, drag it with a mouse, or use the arrows.
const mapArt = $('map-art');
let mapDrag = null, mapDragged = false;
function updateArrows() {
  const max = mapArt.scrollWidth - mapArt.clientWidth;
  $('map-left').hidden = mapArt.scrollLeft < 24;
  $('map-right').hidden = mapArt.scrollLeft > max - 24;
}
mapArt.addEventListener('scroll', () => { updateArrows(); if (mapArt.scrollLeft > 40) document.querySelector('.map-hint').hidden = true; }, { passive: true });
addEventListener('resize', updateArrows);
$('map-left').addEventListener('click', () => { sfx('tap'); mapArt.scrollBy({ left: -mapArt.clientWidth * 0.7, behavior: 'smooth' }); });
$('map-right').addEventListener('click', () => { sfx('tap'); mapArt.scrollBy({ left: mapArt.clientWidth * 0.7, behavior: 'smooth' }); });
mapArt.addEventListener('pointerdown', (e) => { mapDragged = false; if (e.pointerType === 'mouse') mapDrag = { x: e.clientX, left: mapArt.scrollLeft }; });
addEventListener('pointermove', (e) => {
  if (!mapDrag) return;
  if (Math.abs(e.clientX - mapDrag.x) > 8) mapDragged = true;
  if (mapDragged) mapArt.scrollLeft = mapDrag.left - (e.clientX - mapDrag.x);
});
addEventListener('pointerup', () => { mapDrag = null; });

mapArt.addEventListener('click', (e) => {
  if (mapDragged) return;
  const p = e.target.closest('.place');
  if (!p) return;
  unlockAudio();
  sfx('pop');
  p.classList.add('go');
  setTimeout(() => go(p.dataset.scene), 160);
});

function go(id) {
  if (!SCENES[id]) return;
  closePanels();
  show('scene');
  enterScene(id);
  $('scene-name').textContent = `${SCENES[id].icon || ''} ${SCENES[id].name}`;
  data.last = id;
  renderPack();
  history.pushState({ s: 'scene' }, '');
  if (!data.seen.hint) { data.seen.hint = 1; save(); toast('Drag anything! Tap things to see what they do ✨', 3600); }
}

// ------------------------------------------------------------ scene HUD

let toastT = 0;
function toast(text, ms = 1800) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, ms);
}

function closePanels() {
  $('tray').hidden = true;
  $('pack-panel').hidden = true;
  $('btn-cast').classList.remove('on');
  $('btn-pack').classList.remove('on');
}

$('btn-map').addEventListener('click', () => { sfx('pop'); toMap(); });

let tidyArmed = 0;
$('btn-tidy').addEventListener('click', () => {
  const now = Date.now();
  if (now - tidyArmed > 2600) {
    tidyArmed = now;
    $('btn-tidy').classList.add('on');
    setTimeout(() => $('btn-tidy').classList.remove('on'), 2600);
    toast('Tap again to tidy up this place 🧹', 2400);
    sfx('tap');
    return;
  }
  tidyArmed = 0;
  $('btn-tidy').classList.remove('on');
  tidyScene();
  toast('All tidy! ✨');
  if (!$('tray').hidden) renderTray();
});

function renderPack() {
  const n = data.pack.length;
  const badge = $('pack-count');
  badge.hidden = !n;
  badge.textContent = n;
  let h = '';
  for (let i = 0; i < 12; i++) {
    const it = data.pack[i], def = it && ITEMS[it.d];
    h += def ? `<button class="slot full" data-i="${i}">${def.f ? `<span style="filter:${def.f}">${def.g}</span>` : def.g}</button>` : `<div class="slot"></div>`;
  }
  $('pack-panel').innerHTML = h + `<p class="hint">Drag things onto 🎒 to carry them anywhere</p>`;
}

$('btn-pack').addEventListener('click', () => {
  const p = $('pack-panel');
  const open = p.hidden;
  closePanels();
  p.hidden = !open;
  $('btn-pack').classList.toggle('on', open);
  sfx('zip');
  renderPack();
});
$('pack-panel').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  unpack(Number(b.dataset.i));
});

function renderTray() {
  const here = currentScene();
  let h = `<button class="head-btn tool" data-id="*"><span class="face">✏️</span><span class="nm">Dress up</span></button>`;
  for (const id of data.order) {
    const c = data.chars[id];
    h += `<button class="head-btn${c.scene === here ? ' here' : ''}" data-id="${id}"><span class="face">${avatarSvg(c.cfg, { crop: 'head' })}</span><span class="nm">${esc(c.cfg.name || '')}</span></button>`;
  }
  $('tray').innerHTML = h;
}

$('btn-cast').addEventListener('click', () => {
  const t = $('tray');
  const open = t.hidden;
  closePanels();
  t.hidden = !open;
  $('btn-cast').classList.toggle('on', open);
  sfx('tap');
  if (!t.hidden) renderTray();
});
$('tray').addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  if (b.dataset.id === '*') { editor('gabriel'); return; }
  bringChar(b.dataset.id);
  renderTray();
});

function editor(id) {
  sfx('pop');
  openEditor(id || 'gabriel', (changed) => {
    for (const cid of changed) refreshChar(cid);
    if (!$('tray').hidden) renderTray();
    if (view === 'map') drawMap($('map-art'), data.chars.gabriel.cfg);
  });
  history.pushState({ s: 'editor' }, '');
}

$('btn-people').addEventListener('click', () => { unlockAudio(); editor('gabriel'); });

initEditor();
initTyper();
initScene($('viewport'), {
  goto: (id) => go(id),
  openEditor: (id) => editor(id),
  typer(text, done) { closePanels(); openTyper(text, done); history.pushState({ s: 'typer' }, ''); },
  packChanged: renderPack,
  overPack(x, y, drop) {
    const r = $('btn-pack').getBoundingClientRect(), m = 16;
    const inside = x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m;
    $('btn-pack').classList.toggle('hot', inside && !drop);
    return inside;
  },
  dragging(kind, on) { if (!on) $('btn-pack').classList.remove('hot'); },
});

// Android back button / gesture: step back instead of leaving the game.
addEventListener('popstate', () => {
  if (typerOpen()) closeTyper();
  else if (editorOpen()) closeEditor();
  else if (!$('settings').hidden) $('settings').hidden = true;
  else if (view === 'scene') toMap();
});

// ------------------------------------------------------------ settings

function renderSettings() {
  $('set-sfx').classList.toggle('on', !!data.opts.sfx);
  $('set-music').classList.toggle('on', !!data.opts.music);
  $('set-install-row').hidden = !installEvt;
}
$('btn-settings').addEventListener('click', () => { unlockAudio(); sfx('tap'); renderSettings(); $('settings').hidden = false; });
$('set-close').addEventListener('click', () => { $('settings').hidden = true; sfx('pop'); });
$('set-sfx').addEventListener('click', () => { data.opts.sfx = !data.opts.sfx; save(); renderSettings(); sfx('ding'); });
$('set-music').addEventListener('click', () => { data.opts.music = !data.opts.music; save(); renderSettings(); syncMusic(); });

let resetT = 0;
const resetBtn = $('set-reset');
const resetStart = (e) => {
  e.preventDefault();
  resetBtn.classList.add('holding');
  resetT = setTimeout(() => { resetAll(); location.reload(); }, 1650);
};
const resetStop = () => { resetBtn.classList.remove('holding'); clearTimeout(resetT); };
resetBtn.addEventListener('pointerdown', resetStart);
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) resetBtn.addEventListener(ev, resetStop);

// ------------------------------------------------------------ install & offline

let installEvt = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  $('btn-install').hidden = false;
  renderSettings();
});
addEventListener('appinstalled', () => { installEvt = null; $('btn-install').hidden = true; renderSettings(); });
async function install() {
  if (!installEvt) return;
  const e = installEvt;
  installEvt = null;
  $('btn-install').hidden = true;
  renderSettings();
  try { await e.prompt(); } catch { /* dismissed */ }
}
$('btn-install').addEventListener('click', install);
$('set-install').addEventListener('click', install);

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Stop the browser from zooming or selecting during play.
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener('pointerdown', unlockAudio, { once: true });

buildTitle();
show('title');
