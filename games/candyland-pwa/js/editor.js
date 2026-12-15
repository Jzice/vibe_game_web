// Character studio: change how anyone in town looks, or invite someone new.
import { data, save, newId } from './store.js';
import {
  avatarSvg, randomCfg, SKINS, HAIR_COLORS, EYE_COLORS, CLOTH_COLORS, HAIR_STYLES, EYE_STYLES, MOUTH_STYLES,
  TOP_STYLES, SWIM_TOPS, PRINTS, BOTTOM_STYLES, SWIM_BOTTOMS, SHOE_STYLES, GLASSES,
} from './avatar.js';
import { sfx } from './audio.js';

const MAX_CHARS = 24;
const FUR = ['#D9995B', '#8A5A3C', '#F2E2C4', '#9AA3B2', '#3A3A44', '#F4A261', '#FFFFFF', '#E9C46A', '#B5651D', '#FFB3C7'];
const NAMES = {
  kid: ['Sam', 'Ava', 'Noah', 'Lily', 'Kai', 'Ruby', 'Finn', 'Ivy', 'Theo', 'Luna', 'Max', 'Nora'],
  grown: ['Auntie Jo', 'Uncle Ben', 'Grandpa', 'Ms. Pearl', 'Mr. Bo', 'Coach Rae'],
  dog: ['Biscuit', 'Waffles', 'Scout', 'Peanut'],
  cat: ['Noodle', 'Pepper', 'Mittens', 'Boba'],
};
const TABS = {
  human: [['body', '🧒'], ['hair', '💇'], ['face', '👀'], ['top', '👕'], ['bottom', '👖']],
  pet: [['fur', '🐾']],
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isPet = (cfg) => cfg.body === 'dog' || cfg.body === 'cat';

let cur = 'gabriel', tab = 'body', onClose = null, changed = new Set(), delArmed = 0;

export function initEditor() {
  $('ed-done').addEventListener('click', close);
  $('ed-roster').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    sfx('tap');
    if (b.dataset.id === '+') { openNew(); return; }
    select(b.dataset.id);
  });
  $('ed-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab; sfx('tap');
    $('ed-options').scrollTop = 0;
    renderTabs(); renderOptions();
  });
  $('ed-options').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const cfg = data.chars[cur].cfg, k = b.dataset.k, t = b.dataset.t;
    let v = b.dataset.v;
    if (t === 'n') v = Number(v); else if (t === 'b') v = v === '1';
    cfg[k] = v;
    sfx('pop');
    touch();
    renderPreview(); renderOptions(); renderRoster();
  });
  $('ed-name').addEventListener('input', () => {
    const rec = data.chars[cur];
    if (cur === 'gabriel') return;
    rec.cfg.name = $('ed-name').value.replace(/[<>&"]/g, '').slice(0, 12);
    touch(); renderPreview();
  });
  $('ed-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('ed-name').blur(); });
  $('ed-dice').addEventListener('click', () => {
    const rec = data.chars[cur];
    const fresh = randomCfg(rec.cfg.body, rec.cfg.name);
    rec.cfg = fresh;
    sfx('sparkle'); touch();
    renderPreview(); renderOptions(); renderRoster();
  });
  $('ed-delete').addEventListener('click', () => {
    if (cur === 'gabriel') return;
    const now = Date.now();
    if (now - delArmed > 2500) { delArmed = now; $('ed-delete').classList.add('on'); sfx('tap'); setTimeout(() => $('ed-delete').classList.remove('on'), 2500); return; }
    delArmed = 0;
    delete data.chars[cur];
    data.order = data.order.filter((i) => i !== cur);
    changed.add(cur);
    sfx('whoosh'); save();
    select('gabriel');
  });
  $('ed-new-cancel').addEventListener('click', () => { $('ed-new').hidden = true; });
  $('ed-new-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-body]');
    if (!b) return;
    const body = b.dataset.body;
    const used = new Set(data.order.map((i) => data.chars[i].cfg.name));
    const pool = NAMES[body].filter((n) => !used.has(n));
    const name = (pool.length ? pool : NAMES[body])[Math.floor(Math.random() * (pool.length || NAMES[body].length))];
    const id = newId('c');
    data.chars[id] = { id, cfg: randomCfg(body, name), scene: null, x: null, y: null, pose: 'stand', seat: null, held: {} };
    data.order.push(id);
    changed.add(id);
    $('ed-new').hidden = true;
    sfx('yay'); save();
    select(id);
  });
}

function openNew() {
  const kinds = [['kid', 'Kid'], ['grown', 'Grown-up'], ['dog', 'Dog'], ['cat', 'Cat']];
  $('ed-new-grid').innerHTML = kinds.map(([body, label]) =>
    `<button data-body="${body}" aria-label="${label}"><span class="th">${avatarSvg(randomCfg(body), { crop: 'head' })}</span><span>${label}</span></button>`).join('');
  $('ed-new').hidden = false;
}

function touch() { changed.add(cur); save(); }

export function openEditor(id, cb) {
  cur = data.chars[id] ? id : 'gabriel';
  onClose = cb || null;
  changed = new Set();
  tab = isPet(data.chars[cur].cfg) ? 'fur' : 'body';
  const el = $('editor');
  el.classList.add('show', 'enter');
  setTimeout(() => el.classList.remove('enter'), 400);
  renderAll();
}

export const editorOpen = () => $('editor').classList.contains('show');

export function close() {
  if (!editorOpen()) return;
  $('ed-name').blur();
  $('editor').classList.remove('show');
  $('ed-new').hidden = true;
  save(); sfx('pop');
  if (onClose) onClose([...changed]);
}

function select(id) {
  cur = id;
  const pet = isPet(data.chars[cur].cfg);
  if (pet) tab = 'fur'; else if (tab === 'fur') tab = 'body';
  $('ed-options').scrollTop = 0;
  renderAll();
}

function renderAll() { renderRoster(); renderPreview(); renderTabs(); renderOptions(); }

function renderRoster() {
  let h = data.order.length < MAX_CHARS ? `<button class="head-btn tool" data-id="+" aria-label="Add a character"><span class="face">➕</span></button>` : '';
  for (const id of data.order) {
    const c = data.chars[id];
    h += `<button class="head-btn${id === cur ? ' sel' : ''}" data-id="${id}" aria-label="${esc(c.cfg.name)}"><span class="face">${avatarSvg(c.cfg, { crop: 'head' })}</span></button>`;
  }
  const box = $('ed-roster'), left = box.scrollLeft;
  box.innerHTML = h;
  box.scrollLeft = left;
  const sel = box.querySelector('.sel');
  if (sel && (sel.offsetLeft < box.scrollLeft || sel.offsetLeft + sel.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollLeft = sel.offsetLeft - 60;
}

function renderPreview() {
  const rec = data.chars[cur];
  $('ed-preview').innerHTML = avatarSvg(rec.cfg, { crop: 'full' });
  const name = $('ed-name');
  if (document.activeElement !== name) name.value = rec.cfg.name || '';
  name.readOnly = cur === 'gabriel';
  $('ed-delete').hidden = cur === 'gabriel';
}

function renderTabs() {
  const pet = isPet(data.chars[cur].cfg);
  $('ed-tabs').innerHTML = TABS[pet ? 'pet' : 'human'].map(([k, g]) => `<button class="hud-btn${k === tab ? ' sel' : ''}" data-tab="${k}">${g}</button>`).join('');
}

const swatches = (k, colors, curV, byIndex) => `<div class="opt-row">` + colors.map((c, i) => {
  const v = byIndex ? i : c;
  return `<button class="sw${curV === v ? ' sel' : ''}" style="background:${c}" data-k="${k}" data-v="${v}"${byIndex ? ' data-t="n"' : ''} aria-label="colour"></button>`;
}).join('') + `</div>`;

const thumbs = (k, values, cfg, crop) => `<div class="opt-row">` + values.map((v) =>
  `<button class="th${cfg[k] === v ? ' sel' : ''}" data-k="${k}" data-v="${v}">${avatarSvg({ ...cfg, [k]: v }, { crop })}</button>`).join('') + `</div>`;

const toggles = (k, cfg, labels) => `<div class="opt-row">` + [true, false].map((v, i) =>
  `<button class="th txt${(cfg[k] !== false && !!cfg[k]) === v ? ' sel' : ''}" data-k="${k}" data-v="${v ? 1 : 0}" data-t="b">${labels[i]}</button>`).join('') + `</div>`;

function renderOptions() {
  const cfg = data.chars[cur].cfg;
  const box = $('ed-options'), top = box.scrollTop;
  let h = '';
  if (tab === 'fur') {
    h += `<h3>Fur</h3>` + swatches('furColor', FUR, cfg.furColor) + `<h3>Collar</h3>` + swatches('topColor', CLOTH_COLORS, cfg.topColor);
  } else if (tab === 'body') {
    h += `<h3>Size</h3><div class="opt-row">` + [['kid', 'Kid'], ['grown', 'Grown-up']].map(([v, l]) => `<button class="th txt${cfg.body === v ? ' sel' : ''}" data-k="body" data-v="${v}">${l}</button>`).join('') + `</div>`;
    h += `<h3>Skin</h3>` + swatches('skin', SKINS, cfg.skin, true);
    h += `<h3>Rosy cheeks</h3>` + toggles('cheeks', { cheeks: cfg.cheeks !== false }, ['Yes', 'No']);
    h += `<h3>Freckles</h3>` + toggles('freckles', cfg, ['Yes', 'No']);
  } else if (tab === 'hair') {
    h += `<h3>Colour</h3>` + swatches('hairColor', HAIR_COLORS, cfg.hairColor) + `<h3>Style</h3>` + thumbs('hair', HAIR_STYLES, cfg, 'head');
  } else if (tab === 'face') {
    h += `<h3>Eyes</h3>` + thumbs('eyes', EYE_STYLES, cfg, 'head') + `<h3>Eye colour</h3>` + swatches('eyeColor', EYE_COLORS, cfg.eyeColor ?? 0, true) +
      `<h3>Mouth</h3>` + thumbs('mouth', MOUTH_STYLES, cfg, 'head') + `<h3>Glasses</h3>` + thumbs('glasses', GLASSES, { ...cfg, glasses: cfg.glasses || 'none' }, 'head');
  } else if (tab === 'top') {
    h += `<h3>Colour</h3>` + swatches('topColor', CLOTH_COLORS, cfg.topColor) + `<h3>Style</h3>` + thumbs('top', TOP_STYLES, cfg, 'full') +
      `<h3>Swimwear</h3>` + thumbs('top', SWIM_TOPS, cfg, 'full') +
      `<h3>Picture</h3>` + thumbs('print', PRINTS, { ...cfg, top: ['hoodie', 'dress', 'swimsuit', 'rashguard'].includes(cfg.top) ? cfg.top : 'tee' }, 'full');
  } else if (tab === 'bottom') {
    // a dress or one-piece hides the bottoms, so the samples are shown with a tee instead
    const view = { ...cfg, top: cfg.top === 'dress' || cfg.top === 'swimsuit' ? 'tee' : cfg.top, bottom: cfg.bottom || 'shorts', shoes: cfg.shoes || 'sneakers' };
    h += `<h3>Colour</h3>` + swatches('bottomColor', CLOTH_COLORS, cfg.bottomColor) + `<h3>Style</h3>` + thumbs('bottom', BOTTOM_STYLES, view, 'full') +
      `<h3>Swimwear</h3>` + thumbs('bottom', SWIM_BOTTOMS, view, 'full') +
      `<h3>Shoes</h3>` + swatches('shoeColor', CLOTH_COLORS, cfg.shoeColor) + thumbs('shoes', SHOE_STYLES, view, 'feet');
  }
  box.innerHTML = h;
  box.scrollTop = top;
}
