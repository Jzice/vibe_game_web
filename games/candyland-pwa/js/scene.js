// The play-scene engine: a side-on dollhouse where every character and prop
// can be dragged, dropped, worn, eaten, sat down, tucked in or bounced.
import { data, save } from './store.js';
import { ITEMS, itemSize, GIFTS } from './items.js';
import { avatarSvg, applyPose, anchors, charHeight } from './avatar.js';
import { sfx, note, speak } from './audio.js';
import { SCENES, FIX } from './world/index.js';
import { phase } from './world/kit.js';

export const H = 640;
const GRAV = 2600;
const MAX_ITEMS = 90;
const Z = { interior: 20, front: 30, free: 100, fore: 100000, night: 200000, glow: 200010, fx: 200020 };

let viewport = null, world = null, fxLayer = null, bgEl = null;
let S = null;
let hooks = {};
let vrect = { left: 0, top: 0, width: 1, height: 1 };

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function initScene(viewportEl, h) {
  viewport = viewportEl;
  world = viewport.querySelector('#world');
  hooks = h || {};
  viewport.addEventListener('pointerdown', onDown);
  viewport.addEventListener('pointermove', onMove);
  viewport.addEventListener('pointerup', onUp);
  viewport.addEventListener('pointercancel', onUp);
  viewport.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', () => { if (S) layout(); });
  addEventListener('blur', dropAllPointers);
  document.addEventListener('visibilitychange', () => { if (document.hidden) dropAllPointers(); });
}

export const currentScene = () => (S ? S.id : null);

// ---------------------------------------------------------------- build

export function enterScene(id) {
  if (S) leaveScene();
  const def = SCENES[id];
  if (!def) return;
  let st = data.scenes[id];
  if (!st) st = data.scenes[id] = { items: null, fx: {}, night: false };
  st.fx ||= {};
  S = {
    id, def, st, W: def.width, floorY: def.floorY ?? 575,
    camX: st.camX ?? def.startX ?? 0, camV: 0, camTarget: null, scale: 1, vw: 1, vh: 1,
    ents: new Map(), fixtures: [], fixById: {}, pointers: new Map(), topZ: Z.free, last: 0, raf: 0, n: 0,
  };
  world.innerHTML = '';
  world.style.width = S.W + 'px';
  world.style.height = H + 'px';
  world.classList.toggle('night', !!st.night);

  bgEl = document.createElement('div');
  bgEl.className = 'bg';
  drawBg();
  world.appendChild(bgEl);

  for (const inst of def.fixtures || []) {
    const fdef = FIX[inst.type];
    if (!fdef) continue;
    const f = { id: inst.id, type: inst.type, x: inst.x, y: inst.y, p: inst, def: fdef, occ: {} };
    f.st = st.fx[f.id] ||= { ...(fdef.init || {}), ...(inst.init || {}) };
    const [bx, by, bw, bh] = fdef.box;
    const mk = (cls, z) => {
      const el = document.createElement('div');
      el.className = cls;
      el.dataset.fid = f.id;
      el.style.transform = `translate(${f.x}px,${f.y}px)`;
      el.style.zIndex = z;
      el.innerHTML = `<svg viewBox="${bx} ${by} ${bw} ${bh}" width="${bw}" height="${bh}" style="left:${bx}px;top:${by}px"></svg>`;
      world.appendChild(el);
      return el;
    };
    f.elBack = mk('fix' + (fdef.ghost ? ' ghost' : ''), fdef.z ?? 10);
    f.elFront = mk('fix front' + (fdef.ghostFront ? ' ghost' : ''), fdef.zFront ?? Z.front);
    if (fdef.glow) f.elGlow = mk('fix glow', Z.glow);
    S.fixtures.push(f);
    S.fixById[f.id] = f;
    redraw(f);
  }

  const night = document.createElement('div');
  night.className = 'nightshade';
  night.style.zIndex = Z.night;
  world.appendChild(night);
  fxLayer = document.createElement('div');
  fxLayer.className = 'fxlayer';
  fxLayer.style.zIndex = Z.fx;
  world.appendChild(fxLayer);

  const firstVisit = !st.items;
  const fresh = (i) => ({ d: i[0], x: i[1], y: i[2], n: true });
  // A place that grew in an update (its new things are marked with the `rev`
  // they arrived in) brings them into an older save once.
  const added = firstVisit ? [] : (def.items || []).filter((i) => (i[3] || 1) > (st.rev || 1)).map(fresh);
  // New furniture may need room made for it in an older save.
  if (!firstVisit && def.upgrade && (st.rev || 1) < (def.rev || 1)) def.upgrade(st);
  st.rev = def.rev || 1;
  const list = firstVisit ? (def.items || []).map(fresh) : st.items.concat(added);
  for (const rec of list) {
    if (!ITEMS[rec.d]) continue;
    const it = makeItem(rec);
    it.x = rec.x; it.y = rec.y; it.sp = rec.sp;
    world.appendChild(it.el);
    if (rec.n) settle(it, true);
    else {
      if (rec.in && S.fixById[rec.in]) { it.inside = rec.in; it.z = Z.interior; it.behind = true; }
      else if (rec.bh) { it.z = Z.interior; it.behind = true; }
      if (rec.fl) it.el.classList.add('float');
      const land = findLanding(it);
      if (land.s && land.s.flow && Math.abs(land.y - it.y) < 3) it.on = land;   // carry on drifting
    }
    place(it);
  }
  for (const cid of data.order) {
    const rec = data.chars[cid];
    if (rec && rec.scene === id) addChar(rec);
  }
  layout();
  S.last = performance.now();
  S.raf = requestAnimationFrame(tick);
  if (firstVisit || added.length) persist();
}

export function leaveScene() {
  if (!S) return;
  persist();
  cancelAnimationFrame(S.raf);
  S = null;
  world.innerHTML = '';
}

function drawBg() {
  bgEl.innerHTML = `<svg viewBox="0 0 ${S.W} ${H}" width="${S.W}" height="${H}">${S.def.bg(S.st)}</svg>`;
}

function redraw(f) {
  const d = f.def.draw(f.st, f, S.st);
  const back = typeof d === 'string' ? d : d.back || '';
  const front = typeof d === 'string' ? '' : d.front || '';
  f.elBack.firstChild.innerHTML = back;
  f.elFront.firstChild.innerHTML = front;
  f.elFront.style.display = front ? '' : 'none';
  if (f.elGlow) f.elGlow.firstChild.innerHTML = f.def.glow(f.st, f, S.st) || '';
}

// ---------------------------------------------------------------- entities

function makeItem(rec) {
  const def = ITEMS[rec.d];
  const size = itemSize(def);
  const el = document.createElement('div');
  const it = { id: 'i' + (++S.n), kind: 'item', defId: rec.d, def, el, x: 0, y: 0, vx: 0, vy: 0, z: ++S.topZ, bites: rec.b || 0 };
  el.className = 'ent item';
  el.dataset.eid = it.id;
  if (it.bites) el.dataset.bites = it.bites;
  el.innerHTML = glyphHtml(def, size);
  S.ents.set(it.id, it);
  return it;
}

const glyphHtml = (def, size) =>
  `<div class="g" style="width:${size}px;height:${size}px;left:${-size / 2}px;top:${-size}px;font-size:${Math.round(size * 0.86)}px;line-height:${size}px${def.f ? ';filter:' + def.f : ''}">${def.g}</div>`;

function changeDef(it, defId) {
  it.defId = defId; it.def = ITEMS[defId]; it.bites = 0;
  delete it.el.dataset.bites;
  it.el.innerHTML = glyphHtml(it.def, itemSize(it.def));
  if (it.holder) updateChar(it.holder);
}

function addChar(rec) {
  const el = document.createElement('div');
  const ch = {
    id: rec.id, kind: 'char', rec, cfg: rec.cfg, el, x: rec.x ?? 400, y: rec.y ?? S.floorY, vx: 0, vy: 0,
    pose: 'stand', dir: 'L', seat: null, held: {}, z: ++S.topZ, faceT: 0,
  };
  el.className = 'ent char';
  el.dataset.eid = ch.id;
  el.dataset.face = 'def';
  el.innerHTML = `<div class="inner"><div class="hopper">${avatarSvg(rec.cfg)}</div></div><div class="tag">${esc(rec.cfg.name || '')}</div>`;
  el.querySelector('.blink') && (el.querySelector('.blink').style.animationDelay = `-${rand(0, 4).toFixed(2)}s`);
  ch.hopper = el.querySelector('.hopper');
  world.appendChild(el);
  S.ents.set(ch.id, ch);
  for (const slot in rec.held || {}) {
    const h = rec.held[slot];
    if (h && ITEMS[h.d]) attach(makeItem(h), ch, slot);
  }
  let seated = false;
  if (rec.seat) {
    const f = S.fixById[rec.seat.f];
    if (f && f.def.seats && f.def.seats[rec.seat.i] && !f.occ[rec.seat.i]) { sit(ch, f, rec.seat.i, true); seated = true; }
  }
  if (!seated) { updateChar(ch); settle(ch, false); }
  place(ch);
  return ch;
}

function removeEnt(e) {
  if (e.kind === 'item' && e.holder) { const h = e.holder; delete h.held[e.slot]; e.holder = null; updateChar(h); }
  if (e.kind === 'char') {
    unsit(e);
    for (const s in e.held) S.ents.delete(e.held[s].id);
  }
  e.el.remove();
  S.ents.delete(e.id);
}

function place(e) {
  if (e.holder) return;
  e.el.style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px)`;
  e.el.style.zIndex = e.z;
}

function updateChar(ch) {
  const hL = !!ch.held.handL, hR = !!ch.held.handR;
  applyPose(ch.el, ch.cfg, ch.pose, ch.dir, hL, hR);
  const A = ch.A = anchors(ch.cfg, ch.pose, ch.dir, hL, hR);
  for (const slot in ch.held) {
    const it = ch.held[slot], size = itemSize(it.def);
    let x, y, rot = A.head.rot || 0;
    if (slot === 'head') { x = A.head.x; y = A.head.y + size * (it.def.wearDy ?? 0.2); if (rot) { x += Math.sign(rot) * size * 0.2; y -= size * 0.2; } }
    else if (slot === 'face') { x = A.face.x; y = A.face.y + size * 0.5; if (rot) { x -= Math.sign(rot) * size * 0.5; y -= size * 0.5; } }
    else { x = A[slot].x; y = A[slot].y + size * 0.5; }
    it.lx = x; it.ly = y;
    it.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot}deg)`;
    it.el.style.zIndex = slot === 'face' ? 1 : slot === 'head' ? 2 : 3;
  }
}

function attach(it, ch, slot) {
  if (it.holder) { delete it.holder.held[it.slot]; updateChar(it.holder); }
  const old = ch.held[slot];
  if (old) { release(old); old.x += rand(-30, 30); startFall(old, { vy: -350, vx: rand(-90, 90) }); }
  ch.held[slot] = it;
  it.holder = ch; it.slot = slot; it.falling = false; it.inside = null; it.behind = false; it.vx = 0; it.vy = 0; it.rising = false; it.on = null;
  it.el.classList.add('held');
  it.el.classList.remove('float', 'drag');
  ch.hopper.appendChild(it.el);
  updateChar(ch);
}

function release(it) {
  const ch = it.holder;
  if (!ch) return;
  delete ch.held[it.slot];
  it.holder = null; it.slot = null;
  it.x = ch.x + (it.lx || 0); it.y = ch.y + (it.ly || 0);
  it.z = ++S.topZ;
  it.el.classList.remove('held');
  world.appendChild(it.el);
  place(it);
  updateChar(ch);
}

// ---------------------------------------------------------------- faces & fx

function baseFace(ch) {
  if (ch.dragging) return 'happy';
  if (ch.seat) {
    const f = S.fixById[ch.seat.f], seat = f && f.def.seats[ch.seat.i];
    if (seat && seat.sleep && S.st.night) return 'sleep';
    if (seat && seat.sleep === 'always') return 'sleep';
    if (seat && seat.happy) return 'happy';
  }
  return 'def';
}

function setFace(ch, face, ms) {
  clearTimeout(ch.faceT);
  const apply = (f) => {
    ch.el.dataset.face = f;
    let z = ch.el.querySelector('.zzz');
    if (f === 'sleep' && !z) { z = document.createElement('div'); z.className = 'zzz'; z.textContent = '💤'; ch.el.appendChild(z); }
    if (f !== 'sleep' && z) z.remove();
    if (z) { const A = ch.A || {}; z.style.left = ((A.headC?.x || 0) + 20) + 'px'; z.style.top = ((A.headC?.y || -150) - 90) + 'px'; }
  };
  apply(face || baseFace(ch));
  if (ms) ch.faceT = setTimeout(() => { if (S && S.ents.get(ch.id) === ch) apply(baseFace(ch)); }, ms);
}

function puff(x, y, glyphs, n = 5, size = 30) {
  if (!fxLayer) return;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'puff';
    el.textContent = glyphs[i % glyphs.length];
    el.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px;--dx:${rand(-80, 80).toFixed(0)}px;--dy:${rand(-120, -40).toFixed(0)}px;--r:${rand(-120, 120).toFixed(0)}deg`;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }
}

// A word bubble in the scene (used by the speech room's cards and talk board).
function word(x, y, text) {
  if (!fxLayer) return;
  const el = document.createElement('div');
  el.className = 'word';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

function say(ch, text) {
  const old = ch.el.querySelector('.say');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'say';
  el.textContent = text;
  el.style.top = ((ch.A?.headC?.y || -150) - 120) + 'px';
  el.style.left = (ch.A?.headC?.x || 0) + 'px';
  ch.el.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

function hop(e) {
  const t = e.kind === 'char' ? e.hopper : e.el.firstChild;
  if (!t) return;
  t.classList.remove('hop');
  void t.offsetWidth;
  t.classList.add('hop');
}

function showTag(ch) {
  const t = ch.el.querySelector('.tag');
  if (!t) return;
  t.textContent = ch.cfg.name || '';
  t.style.left = (ch.A?.headC?.x || 0) + 'px';
  t.style.top = ((ch.A?.headC?.y || -150) - 104 - (ch.held.head ? 44 : 0)) + 'px';
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
}

function flash() {
  const el = document.createElement('div');
  el.className = 'flash';
  viewport.appendChild(el);
  setTimeout(() => el.remove(), 320);
}

// ---------------------------------------------------------------- physics

function surfacesOf(f) {
  const s = f.def.surfaces;
  return typeof s === 'function' ? s(f.st, f) : (s || []);
}

function findLanding(e, force) {
  const isChar = e.kind === 'char';
  let best = { y: S.floorY, s: null, f: null };
  const cands = [];
  for (const f of S.fixtures) {
    for (const s of surfacesOf(f)) {
      if (isChar ? s.char === false : s.item === false) continue;
      if (s.inside && !force && !f.st.open) continue;
      if (e.x < f.x + s.x1 || e.x > f.x + s.x2) continue;
      const c = { y: f.y + s.y, s, f };
      if (s.floor) best = c; else cands.push(c);
    }
  }
  for (const c of cands) if (c.y >= e.y - 34 && c.y < best.y) best = c;
  return best;
}

function settle(e, force) {
  if (e.kind === 'item' && e.def.rise) { e.rising = true; e.vy = 0; return; }
  const land = findLanding(e, force);
  e.y = land.y;
  e.falling = false;
  applyLanding(e, land, true);
}

function applyLanding(e, land, quiet) {
  const s = land.s;
  e.on = s ? land : null;
  e.inside = s && s.inside ? land.f.id : null;
  e.behind = !!(s && (s.inside || s.behind));
  e.z = e.behind ? Z.interior + (e.kind === 'char' ? 1 : 2) : (e.z < Z.free ? ++S.topZ : e.z);
  e.el.classList.toggle('float', !!(s && s.float));
  if (e.kind === 'char') setTube(e, !!(s && s.tube));
  place(e);
  if (!quiet && s && s.onLand) s.onLand(api, land.f, e);
}

// Whatever an entity was resting on, it is not any more.
function leaveSurface(e) {
  e.on = null;
  e.el.classList.remove('float');
  if (e.kind === 'char') setTube(e, false);
}

// Anyone who lands in the lazy river gets an inflatable ring to sit in.
const TUBES = ['#FF5D6C', '#FF9F43', '#FFD23F', '#5FD068', '#3FA9F5', '#A66BF0', '#FF7EB9'];
function setTube(ch, on) {
  if (!!ch.tube === on) return;
  if (!on) {
    for (const el of ch.tube) el.remove();
    ch.tube = null;
    if (ch.pose === 'sit') { ch.pose = 'stand'; updateChar(ch); }
    return;
  }
  ch.pose = 'sit';
  updateChar(ch);
  let n = 0;
  for (const c of ch.id) n += c.charCodeAt(0);
  const col = TUBES[n % TUBES.length], hip = ch.A.hip;
  const half = (sweep) => {
    const el = document.createElement('div'), d = `M-56,0 A56,15 0 0 ${sweep} 56,0`;
    el.className = 'tube';
    el.style.transform = `translate(${hip.x.toFixed(1)}px,${hip.y.toFixed(1)}px)`;
    el.innerHTML = `<svg viewBox="-72 -30 144 60" width="144" height="60"><path d="${d}" fill="none" stroke="${col}" stroke-width="22"/><path d="${d}" fill="none" stroke="#fff" stroke-width="22" stroke-dasharray="15 27" stroke-dashoffset="-13" opacity=".9"/></svg>`;
    return el;
  };
  ch.tube = [half(1), half(0)];   // far side behind the body, near side in front
  ch.el.firstChild.insertBefore(ch.tube[0], ch.hopper);
  ch.el.firstChild.appendChild(ch.tube[1]);
}

function startFall(e, o = {}) {
  if (e.holder) return;
  e.vy = o.vy ?? 0;
  e.vx = o.vx ?? 0;
  e.bn = 0;
  e.path = null;
  leaveSurface(e);
  if (e.kind === 'item' && e.def.rise) { e.rising = true; e.falling = false; return; }
  e.land = findLanding(e);
  e.falling = true;
}

function stepEnt(e, dt) {
  if (e.dragging || e.holder) return;
  if (e.path) {
    const p = e.path, t = p.pts[p.i];
    const dx = t[0] - e.x, dy = t[1] - e.y, d = Math.hypot(dx, dy), step = p.speed * dt;
    if (d <= step) { e.x = t[0]; e.y = t[1]; if (++p.i >= p.pts.length) { e.path = null; p.done && p.done(); } }
    else { e.x += dx / d * step; e.y += dy / d * step; p.speed += (p.accel || 0) * dt; }
    place(e);
    return;
  }
  if (e.rising) {
    const top = 62 + itemSize(e.def);
    e.vy = Math.max(-260, e.vy - 500 * dt);
    e.y += e.vy * dt;
    if (e.y <= top) { e.y = top; e.rising = false; e.vy = 0; e.el.classList.add('float'); persistSoon(); }
    place(e);
    return;
  }
  if (!e.falling) {
    // resting on moving water: drift along with it, then go round the bend
    const on = e.on, s = on && on.s;
    if (s && s.flow) {
      e.x += s.flow * dt;
      if (s.flow > 0 ? e.x >= on.f.x + s.x2 - (s.pad || 0) : e.x <= on.f.x + s.x1 + (s.pad || 0)) { e.on = null; s.onEnd && s.onEnd(api, on.f, e); }
      place(e);
    }
    return;
  }
  e.vy += GRAV * dt;
  e.y += e.vy * dt;
  if (e.vx) {
    e.x += e.vx * dt;
    if (e.x < 30) { e.x = 30; e.vx = Math.abs(e.vx) * 0.7; }
    if (e.x > S.W - 30) { e.x = S.W - 30; e.vx = -Math.abs(e.vx) * 0.7; }
    e.land = findLanding({ kind: e.kind, x: e.x, y: Math.min(e.y, e.land ? e.land.y : e.y) });
  }
  const land = e.land;
  if (e.vy > 0 && e.y >= land.y) {
    e.y = land.y;
    const s = land.s;
    const rest = (s && s.bounce) || (e.kind === 'item' && e.def.bounce) || 0;
    const maxB = s && s.bounce ? 7 : 5;
    if (rest && e.vy > 240 && e.bn < maxB) {
      e.vy = -e.vy * rest;
      e.vx *= 0.75;
      e.bn++;
      sfx(s && s.bounce ? 'boing' : 'tap');
      if (e.kind === 'char') setFace(e, 'happy', 700);
    } else {
      const hard = e.vy > 500;
      e.falling = false; e.vy = 0; e.vx = 0;
      applyLanding(e, land);
      if (hard) { if (!(s && s.quiet)) sfx('drop'); squash(e); }
      persistSoon();
    }
  }
  place(e);
}

function squash(e) {
  const t = e.kind === 'char' ? e.hopper : e.el.firstChild;
  if (!t) return;
  t.classList.remove('squash');
  void t.offsetWidth;
  t.classList.add('squash');
}

function glide(e, pts, speed, done, accel) {
  e.falling = false;
  e.path = { pts, i: 0, speed, done, accel };
}

// ---------------------------------------------------------------- seats

function seatOf(ch) {
  if (!ch.seat) return null;
  const f = S.fixById[ch.seat.f];
  return f ? f.def.seats[ch.seat.i] : null;
}

function sit(ch, f, i, quiet) {
  const seat = f.def.seats[i];
  leaveSurface(ch);
  f.occ[i] = ch.id;
  ch.seat = { f: f.id, i };
  ch.x = f.x + seat.x; ch.y = f.y + seat.y;
  ch.pose = seat.pose || 'sit';
  ch.dir = seat.dir || 'L';
  ch.falling = false; ch.vy = 0; ch.vx = 0; ch.path = null;
  ch.z = seat.tuck ? Z.interior + 1 : ++S.topZ;
  const inner = ch.el.firstChild;
  inner.className = 'inner' + (seat.anim ? ' anim-' + seat.anim : '');
  if (seat.anim) {
    inner.style.setProperty('--pv', (seat.pivot || 0) + 'px');
    inner.style.setProperty('--px', (seat.pivotX || 0) + 'px');
    inner.style.animationDelay = phase(seat.period || 2.4, seat.offset || 0);
  }
  updateChar(ch);
  setFace(ch);
  place(ch);
  if (!quiet) { sfx('tap'); squash(ch); }
  if (seat.onSit) seat.onSit(api, f, ch, i, quiet);
  if (f.def.onSeat) { f.def.onSeat(api, f); redraw(f); }
}

function unsit(ch) {
  if (!ch.seat) return;
  const f = S.fixById[ch.seat.f];
  if (f) {
    delete f.occ[ch.seat.i];
    if (f.def.onSeat) { f.def.onSeat(api, f); redraw(f); }
  }
  ch.seat = null;
  const inner = ch.el.firstChild;
  inner.className = 'inner';
  inner.style.animationDelay = '';
}

function trySeat(ch) {
  const h = charHeight(ch.cfg);
  let best = null;
  for (const f of S.fixtures) {
    const seats = f.def.seats;
    if (!seats) continue;
    for (let i = 0; i < seats.length; i++) {
      if (f.occ[i]) continue;
      const seat = seats[i];
      if (seat.when && !seat.when(f.st)) continue;
      const sx = f.x + seat.x, sy = f.y + seat.y;
      const dx = Math.abs(ch.x - sx);
      if (dx > (seat.r || 70)) continue;
      if (sy < ch.y - h * 0.95 || sy > ch.y + 46) continue;
      const score = dx + Math.abs(ch.y - h * 0.35 - sy) * 0.4;
      if (!best || score < best.score) best = { f, i, score };
    }
  }
  if (!best) return false;
  sit(ch, best.f, best.i);
  return true;
}

// ---------------------------------------------------------------- give / eat / wear

function freeHand(ch, near) {
  const A = ch.A;
  const order = ['handL', 'handR'].filter((s) => !ch.held[s]);
  if (!order.length) return null;
  if (near && order.length === 2) {
    const dL = Math.abs(near.x - (ch.x + A.handL.x)), dR = Math.abs(near.x - (ch.x + A.handR.x));
    return dL <= dR ? 'handL' : 'handR';
  }
  return order[0];
}

function react(ch, def) {
  const A = ch.A, mx = ch.x + A.mouth.x, my = ch.y + A.mouth.y;
  if (def.react === 'hot') { setFace(ch, 'wow', 1500); puff(mx, my - 20, ['🔥', '💨'], 5); sfx('yuck'); say(ch, '🥵'); }
  else if (def.react === 'sour') { setFace(ch, 'yuck', 1400); sfx('yuck'); say(ch, '😖'); }
  else if (def.react === 'cold') { setFace(ch, 'wow', 1100); puff(mx, my - 20, ['❄️'], 4, 22); sfx('brr'); }
  else {
    setFace(ch, 'happy', 1000);
    if (Math.random() < 0.5) { puff(mx, my - 50, ['❤️'], 2, 24); }
    if (Math.random() < 0.35) sfx(ch.cfg.body === 'dog' ? 'woof' : ch.cfg.body === 'cat' ? 'meow' : 'giggle');
  }
}

function feed(ch, it) {
  const def = it.def, total = def.eat || def.drink, A = ch.A;
  it.bites = (it.bites || 0) + 1;
  sfx(def.drink ? 'gulp' : 'munch');
  setFace(ch, 'chew', 750);
  puff(ch.x + A.mouth.x, ch.y + A.mouth.y, def.drink ? ['💧'] : [def.g], 3, 16);
  if (it.bites >= total) {
    removeEnt(it);
    setTimeout(() => { if (S && S.ents.get(ch.id) === ch) react(ch, def); }, 720);
  } else {
    it.el.dataset.bites = it.bites;
    if (it.holder !== ch) {
      const hand = freeHand(ch, it);
      if (hand) attach(it, ch, hand); else startFall(it);
    }
  }
  persistSoon();
}

function giveTo(it) {
  const size = itemSize(it.def), cx = it.x, cy = it.y - size / 2, def = it.def;
  let best = null;
  for (const ch of S.ents.values()) {
    if (ch.kind !== 'char' || ch.dragging || ch.path) continue;
    const A = ch.A;
    const dHead = Math.hypot(cx - ch.x - A.headC.x, cy - ch.y - A.headC.y);
    const dBody = Math.hypot(cx - ch.x - A.body.x, (cy - ch.y - A.body.y) * 0.75);
    const dHand = Math.min(Math.hypot(cx - ch.x - A.handL.x, cy - ch.y - A.handL.y), Math.hypot(cx - ch.x - A.handR.x, cy - ch.y - A.handR.y));
    const d = Math.min(dHead - 14, dBody, dHand);
    if (d < 62 && (!best || d < best.d)) best = { ch, d, head: dHead - 14 <= Math.min(dBody, dHand) };
  }
  if (!best) return false;
  const ch = best.ch;
  if (def.wear && (best.head || !freeHand(ch))) { attach(it, ch, def.wear); sfx('pop'); hop(ch); setFace(ch, 'happy', 800); persistSoon(); return true; }
  if ((def.eat || def.drink) && (best.head || !freeHand(ch))) { feed(ch, it); return true; }
  const hand = freeHand(ch, it);
  if (hand) { attach(it, ch, hand); sfx('tap'); persistSoon(); return true; }
  return false;
}

// Zoo and farm animals are props, but they still like a snack.
function feedPet(it) {
  if (!it.def.eat) return false;
  const cx = it.x, cy = it.y - itemSize(it.def) / 2;
  let best = null;
  for (const a of S.ents.values()) {
    if (a.kind !== 'item' || !a.def.pet || a === it || a.holder) continue;
    const s = itemSize(a.def), d = Math.hypot(cx - a.x, cy - (a.y - s / 2));
    if (d < s * 0.6 + 16 && (!best || d < best.d)) best = { a, d };
  }
  if (!best) return false;
  const a = best.a;
  sfx('munch');
  puff(a.x, a.y - itemSize(a.def), ['❤️'], 3, 24);
  puff(it.x, it.y - 20, [it.def.g], 3, 16);
  hop(a);
  removeEnt(it);
  setTimeout(() => { if (S && S.ents.get(a.id) === a) sfx(a.def.tap || 'squeak'); }, 450);
  persistSoon();
  return true;
}

// ---------------------------------------------------------------- taps

function tapChar(ch) {
  showTag(ch);
  const food = [ch.held.handL, ch.held.handR].find((i) => i && (i.def.eat || i.def.drink));
  if (food) { feed(ch, food); return; }
  hop(ch);
  setFace(ch, 'happy', 900);
  const b = ch.cfg.body;
  if (b === 'dog' || b === 'cat') { sfx(b === 'dog' ? 'woof' : 'meow'); puff(ch.x, ch.y - 150, ['❤️'], 3, 24); }
  else sfx('giggle');
}

function tapItem(it) {
  const k = it.def.tap;
  hop(it);
  switch (k) {
    case 'kick':
      if (!it.holder) { startFall(it, { vy: -rand(760, 980), vx: (Math.random() < 0.5 ? -1 : 1) * rand(120, 300) }); sfx('boing'); }
      else sfx('tap');
      break;
    case 'launch':
      sfx('launch');
      if (!it.holder) { puff(it.x, it.y, ['💨'], 3, 26); startFall(it, { vy: -1500, vx: rand(-60, 60) }); }
      break;
    case 'sparkle': sfx('sparkle'); puff(worldPos(it).x, worldPos(it).y - 30, ['✨', '⭐'], 6, 24); break;
    case 'bubbles': sfx('bubbles'); puff(worldPos(it).x, worldPos(it).y - 30, ['⚪', '🔵'], 6, 22); break;
    case 'pop': sfx('pop'); puff(worldPos(it).x, worldPos(it).y - 40, ['🎉', '✨'], 6, 24); removeEnt(it); persistSoon(); break;
    case 'gift': {
      sfx('yay');
      const p = worldPos(it);
      puff(p.x, p.y - 40, ['🎉', '✨', '🎊'], 8, 26);
      changeDef(it, GIFTS[Math.floor(Math.random() * GIFTS.length)]);
      persistSoon();
      break;
    }
    case 'spin': sfx('zip'); it.el.firstChild.classList.remove('hop'); it.el.firstChild.classList.add('spin'); setTimeout(() => it.el.firstChild && it.el.firstChild.classList.remove('spin'), 700); break;
    case 'flash': sfx('click'); flash(); break;
    case undefined: sfx('tap'); break;
    default: sfx(k);
  }
}

function worldPos(e) {
  return e.holder ? { x: e.holder.x + (e.lx || 0), y: e.holder.y + (e.ly || 0) } : { x: e.x, y: e.y };
}

// ---------------------------------------------------------------- pointer input

function toWorld(cx, cy) {
  return { x: S.camX - S.offX + (cx - vrect.left) / S.scale, y: (cy - vrect.top) / S.scale };
}

function onDown(e) {
  if (!S) return;
  if (e.button > 0) return;
  // A finger that never reported "up" (it can happen when a touch leaves the
  // screen edge) must not leave anything stuck in mid-air.
  if (S.pointers.has(e.pointerId)) finishPointer(e.pointerId);
  const p = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, type: 'pan' };
  const entEl = e.target.closest && e.target.closest('.ent');
  const ent = entEl && S.ents.get(entEl.dataset.eid);
  if (ent && !ent.grab) {
    p.type = 'ent'; p.ent = ent; ent.grab = p.id;
    const w = toWorld(e.clientX, e.clientY), pos = worldPos(ent);
    p.ox = w.x - pos.x; p.oy = w.y - pos.y;
    ent.el.classList.add('press');
  } else {
    const fEl = e.target.closest && e.target.closest('.fix');
    p.fix = fEl ? S.fixById[fEl.dataset.fid] : null;
    p.cam0 = S.camX; p.lastX = e.clientX; p.lastT = p.t; p.v = 0;
    S.camV = 0; S.camTarget = null;
  }
  S.pointers.set(e.pointerId, p);
  try { viewport.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  e.preventDefault();
}

function onMove(e) {
  const p = S && S.pointers.get(e.pointerId);
  if (!p) return;
  p.x = e.clientX; p.y = e.clientY;
  if (!p.moved && Math.hypot(p.x - p.sx, p.y - p.sy) > 9) {
    p.moved = true;
    if (p.type === 'ent') beginDrag(p);
  }
  if (!p.moved) return;
  if (p.type === 'ent') moveDrag(p);
  else {
    const now = performance.now();
    const dt = Math.max(1, now - p.lastT);
    p.v = 0.6 * p.v + 0.4 * (-(p.x - p.lastX) / S.scale / dt * 1000);
    p.lastX = p.x; p.lastT = now;
    S.camX = p.cam0 - (p.x - p.sx) / S.scale;
    clampCam(); applyCam();
  }
}

function onUp(e) { finishPointer(e.pointerId); }

function dropAllPointers() {
  if (!S) return;
  for (const id of [...S.pointers.keys()]) { const p = S.pointers.get(id); p.moved = p.moved || p.type === 'ent'; p.cancel = true; finishPointer(id); }
}

function finishPointer(id) {
  const p = S && S.pointers.get(id);
  if (!p) return;
  S.pointers.delete(id);
  try { viewport.releasePointerCapture(id); } catch { /* ignore */ }
  if (p.type === 'ent') {
    const ent = p.ent;
    ent.grab = null;
    ent.el.classList.remove('press');
    if (!S.ents.has(ent.id)) return;
    if (!p.moved) { if (ent.kind === 'char') tapChar(ent); else tapItem(ent); }
    else if (ent.dragging) endDrag(p);
  } else if (!p.moved) {
    if (p.fix && p.fix.def.tap && !p.cancel) {
      const w = toWorld(p.x, p.y), f = p.fix;
      f.def.tap(api, f, w.x - f.x, w.y - f.y);
      if (S && S.fixById[f.id] === f) { redraw(f); persistSoon(); }
    }
  } else if (performance.now() - p.lastT < 80) {
    S.camV = clamp(p.v, -3000, 3000);
  }
}

function beginDrag(p) {
  const e = p.ent;
  const w = toWorld(p.sx, p.sy);
  leaveSurface(e);
  if (e.holder) {
    release(e);
  } else if (e.kind === 'char' && e.seat) {
    const h = charHeight(e.cfg);
    unsit(e);
    e.x = w.x; e.y = w.y + h * 0.45;
  }
  if (e.kind === 'char') {
    e.pose = 'held';
    updateChar(e);
  }
  p.ox = w.x - e.x; p.oy = w.y - e.y;
  e.dragging = true; e.falling = false; e.rising = false; e.path = null; e.inside = null; e.behind = false; e.vx = 0; e.vy = 0;
  e.z = ++S.topZ;
  e.el.classList.add('drag');
  if (e.kind === 'char') setFace(e);
  sfx('pick');
  if (navigator.vibrate) { try { navigator.vibrate(8); } catch { /* not allowed */ } }
  hooks.dragging && hooks.dragging(e.kind, true);
  moveDrag(p);
}

function moveDrag(p) {
  const e = p.ent, w = toWorld(p.x, p.y);
  e.x = clamp(w.x - p.ox, 24, S.W - 24);
  e.y = clamp(w.y - p.oy, 50, H - 8);
  place(e);
  if (e.kind === 'item' && hooks.overPack) hooks.overPack(p.x, p.y);
}

function endDrag(p) {
  const e = p.ent;
  e.dragging = false;
  e.el.classList.remove('drag');
  hooks.dragging && hooks.dragging(e.kind, false);
  if (e.kind === 'item') {
    if (hooks.overPack && hooks.overPack(p.x, p.y, true)) { packItem(e); return; }
    if (giveTo(e)) return;
    if (feedPet(e)) return;
    for (const f of S.fixtures) {
      if (!f.def.accept) continue;
      const [bx, by, bw, bh] = f.def.box;
      const cy = e.y - itemSize(e.def) / 2;
      if (e.x < f.x + bx || e.x > f.x + bx + bw || cy < f.y + by || cy > f.y + by + bh) continue;
      if (f.def.accept(api, f, e, e.x - f.x, cy - f.y)) { if (S.ents.has(e.id)) redraw(f); persistSoon(); return; }
    }
    startFall(e);
  } else {
    e.pose = 'stand';
    if (!trySeat(e)) { updateChar(e); setFace(e); startFall(e); }
    persistSoon();
  }
}

// ---------------------------------------------------------------- camera & loop

function layout() {
  vrect = viewport.getBoundingClientRect();
  S.vw = vrect.width || 1; S.vh = vrect.height || 1;
  S.scale = S.vh / H;
  // Re-promote the world layer so the browser re-rasterises it crisply at the new scale.
  world.style.willChange = 'auto';
  clampCam(); applyCam();
  requestAnimationFrame(() => { if (world) world.style.willChange = 'transform'; });
}

function clampCam() {
  const view = S.vw / S.scale;
  const max = Math.max(0, S.W - view);
  S.offX = view > S.W ? (view - S.W) / 2 : 0;
  S.camX = clamp(S.camX, 0, max);
}

function applyCam() {
  world.style.transform = `translate3d(${((S.offX - S.camX) * S.scale).toFixed(1)}px,0,0) scale(${S.scale})`;
}

function tick(now) {
  if (!S) return;
  S.raf = requestAnimationFrame(tick);
  const dt = Math.min(0.034, (now - S.last) / 1000);
  S.last = now;
  if (dt <= 0) return;
  let cam = false;
  for (const p of S.pointers.values()) {
    if (p.type !== 'ent' || !p.moved) continue;
    const edge = Math.min(110, S.vw * 0.12);
    let dir = 0;
    if (p.x < vrect.left + edge) dir = -1; else if (p.x > vrect.left + S.vw - edge) dir = 1;
    if (dir) { S.camX += dir * 620 * dt; cam = true; }
  }
  if (S.camTarget != null) {
    S.camX += (S.camTarget - S.camX) * Math.min(1, dt * 7);
    if (Math.abs(S.camTarget - S.camX) < 1) S.camTarget = null;
    cam = true;
  } else if (Math.abs(S.camV) > 8) {
    S.camX += S.camV * dt;
    S.camV *= Math.pow(0.04, dt);
    cam = true;
  }
  if (cam) {
    const before = S.camX;
    clampCam(); applyCam();
    if (before !== S.camX) { S.camV = 0; S.camTarget = null; }
    for (const p of S.pointers.values()) if (p.type === 'ent' && p.moved) moveDrag(p);
  }
  for (const e of S.ents.values()) stepEnt(e, dt);
}

// ---------------------------------------------------------------- persistence

let persistT = 0;
function persistSoon() {
  if (!persistT) persistT = setTimeout(() => { persistT = 0; persist(); }, 300);
}

function persist() {
  if (!S) return;
  const items = [];
  for (const e of S.ents.values()) {
    if (e.kind === 'item') {
      if (e.holder) continue;
      let y = e.y;
      if (e.falling && e.land) y = e.land.y; else if (e.dragging) y = findLanding(e).y;
      items.push({ d: e.defId, x: Math.round(e.x), y: Math.round(y), b: e.bites || undefined, in: e.inside || undefined, bh: (e.behind && !e.inside) || undefined, fl: e.el.classList.contains('float') || undefined, sp: e.sp || undefined });
    } else {
      const r = e.rec;
      r.scene = S.id;
      r.x = Math.round(e.x); r.y = Math.round(e.y);
      r.seat = e.seat ? { ...e.seat } : null;
      r.held = {};
      for (const s in e.held) r.held[s] = { d: e.held[s].defId, b: e.held[s].bites || undefined };
    }
  }
  S.st.items = items;
  S.st.camX = Math.round(S.camX);
  save();
}

// ---------------------------------------------------------------- api for fixtures & HUD

function spawn(defId, x, y, o = {}) {
  if (!ITEMS[defId]) return null;
  let count = 0, oldest = null;
  for (const e of S.ents.values()) if (e.kind === 'item' && !e.holder) { count++; if (e.sp && !e.dragging && !oldest) oldest = e; }
  if (count >= MAX_ITEMS && oldest) { puff(oldest.x, oldest.y - 30, ['💨'], 2, 22); removeEnt(oldest); }
  const it = makeItem({ d: defId });
  it.x = clamp(x, 30, S.W - 30); it.y = y; it.sp = true;
  world.appendChild(it.el);
  it.el.firstChild.classList.add('hop');
  place(it);
  startFall(it, { vy: o.vy ?? -420, vx: o.vx ?? rand(-70, 70) });
  persistSoon();
  return it;
}

function packItem(it) {
  if (data.pack.length >= 12) { sfx('yuck'); startFall(it, { vy: -500, vx: rand(-120, -60) }); return; }
  data.pack.push({ d: it.defId, b: it.bites || undefined });
  removeEnt(it);
  sfx('zip');
  persistSoon();
  hooks.packChanged && hooks.packChanged();
}

export function unpack(i) {
  if (!S) return;
  const rec = data.pack.splice(i, 1)[0];
  if (!rec || !ITEMS[rec.d]) return;
  const it = spawn(rec.d, S.camX - S.offX + S.vw / S.scale / 2 + rand(-80, 80), 150, { vy: 0, vx: 0 });
  if (it && rec.b) { it.bites = rec.b; it.el.dataset.bites = rec.b; }
  if (it) it.sp = undefined;
  sfx('pop');
  hooks.packChanged && hooks.packChanged();
}

function setNight(v) {
  S.st.night = !!v;
  world.classList.toggle('night', S.st.night);
  drawBg();
  for (const f of S.fixtures) redraw(f);
  for (const e of S.ents.values()) if (e.kind === 'char') setFace(e);
  persistSoon();
}

const api = {
  sfx, note, speak, word, spawn, puff, say, glide, startFall, flash, redraw, hop, setFace, rand,
  count: (defId) => { let n = 0; for (const e of S.ents.values()) if (e.defId === defId) n++; return n; },
  pick: (a) => a[Math.floor(Math.random() * a.length)],
  itemsIn: (f) => [...S.ents.values()].filter((e) => e.kind === 'item' && e.inside === f.id),
  itemsNear: (x, y, r) => [...S.ents.values()].filter((e) => e.kind === 'item' && !e.holder && Math.hypot(e.x - x, e.y - y) < r),
  transform(it, defId) { changeDef(it, defId); puff(it.x, it.y - 30, ['✨'], 3, 22); persistSoon(); },
  remove(e) { removeEnt(e); persistSoon(); },
  get night() { return !!S.st.night; },
  toggleNight() { setNight(!S.st.night); sfx('click'); },
  goto: (id) => hooks.goto && hooks.goto(id),
  editor: (id) => hooks.openEditor && hooks.openEditor(id),
  // opens the big-letter keyboard; `done` gets what was typed once it is closed
  typer(f, text, done) { hooks.typer && hooks.typer(text, (w) => { if (!S || S.fixById[f.id] !== f) return; done(w); redraw(f); persistSoon(); }); },
  stand(ch) { unsit(ch); ch.pose = 'stand'; updateChar(ch); setFace(ch); startFall(ch); },
  release: unsit,
  pose(ch, pose) { ch.pose = pose; updateChar(ch); },
  fix: (id) => (S ? S.fixById[id] : null),
  charNear(x, r) { let best = null, bd = r; for (const e of S.ents.values()) if (e.kind === 'char') { const d = Math.abs(e.x - x); if (d < bd) { bd = d; best = e.id; } } return best; },
  seated: (f) => Object.values(f.occ).map((id) => S.ents.get(id)).filter(Boolean),
  // everything sitting still on (or floating in) one of a fixture's surfaces
  resting: (f) => [...S.ents.values()].filter((e) => e.on && e.on.f === f && !e.falling && !e.dragging),
  // put an entity down on a surface without dropping it there
  rest(e, f, s) { e.path = null; e.falling = false; e.y = f.y + s.y; applyLanding(e, { y: e.y, s, f }, true); },
  // move an entity behind (or back in front of) the fixtures' middle layer
  layer(e, behind) { e.behind = !!behind; e.z = behind ? Z.interior + (e.kind === 'char' ? 1 : 2) : ++S.topZ; },
  redrawAll() { for (const f of S.fixtures) redraw(f); },
};

export function tidyScene() {
  if (!S) return;
  const id = S.id;
  persist();
  for (const cid of data.order) {
    const r = data.chars[cid];
    if (r.scene === id) { r.seat = null; r.y = null; }
  }
  const camX = S.camX;
  cancelAnimationFrame(S.raf);
  S = null;
  delete data.scenes[id];
  enterScene(id);
  S.camX = camX; clampCam(); applyCam();
  sfx('sparkle');
}

export function bringChar(id) {
  if (!S) return;
  const rec = data.chars[id];
  if (!rec) return;
  let ch = S.ents.get(id);
  const view = S.vw / S.scale;
  if (ch) {
    S.camTarget = clamp(ch.x - view / 2, 0, Math.max(0, S.W - view));
    hop(ch); showTag(ch); setFace(ch, 'happy', 900);
    sfx('tap');
    return;
  }
  rec.scene = S.id; rec.seat = null;
  rec.x = clamp(S.camX - S.offX + view / 2 + rand(-140, 140), 60, S.W - 60);
  rec.y = 150;
  ch = addChar(rec);
  ch.y = 150;
  place(ch);
  startFall(ch);
  // land on the ground in front of the furniture, not on top of a shelf
  ch.land = findLanding({ kind: 'char', x: ch.x, y: S.floorY - 4 });
  puff(ch.x, 190, ['✨', '⭐'], 6, 26);
  showTag(ch);
  sfx('whoosh');
  persistSoon();
}

// Re-draw a character after the editor changed it (or remove it if deleted).
export function refreshChar(id) {
  if (!S) return;
  const ch = S.ents.get(id), rec = data.chars[id];
  if (!ch) return;
  if (!rec) { removeEnt(ch); return; }
  ch.cfg = rec.cfg;
  const old = ch.hopper.querySelector('svg.ch');
  const tmp = document.createElement('div');
  tmp.innerHTML = avatarSvg(rec.cfg);
  if (old) old.replaceWith(tmp.firstChild);
  updateChar(ch);
  setFace(ch);
}

export function sceneChars() {
  return S ? [...S.ents.values()].filter((e) => e.kind === 'char').map((e) => e.id) : [];
}

// test hook: lets automated checks inspect the running scene
export const _debug = () => S;
