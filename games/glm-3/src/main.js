// Cosmic Zoo — main controller
import * as THREE from 'three';
import { buildWorld, RING, ringPoint, ringNormal } from './world.js';
import { spawnAll } from './creatures.js';
import { SPECIES } from './species.js';
import { VisitorQueue } from './visitors.js';
import { Soundscape } from './audio.js';

const $ = id => document.getElementById(id);
const app = $('app');
const sound = new Soundscape();

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, .1, 600);
camera.position.set(0, 1.7, RING.rz + 7);

const world = buildWorld(scene, renderer);
const creatures = [];
const clock = new THREE.Clock();
let elapsed = 0;

// ---------- tour ----------
const TOUR_SECONDS = 60;
const tour = { active: true, t: 0, stops: world.tour.stops, curve: world.tour.curve, timeToU: world.tour.timeToU, captionIdx: -1 };
const look = new THREE.Vector3(0, 3, 0);
const lookTarget = new THREE.Vector3(0, 3, 0);
let captionStop = -1;
const tmpV = new THREE.Vector3();

function tourUpdate(dt) {
  tour.t += dt / TOUR_SECONDS;
  if (tour.t >= 1 && tour.holdU === undefined) { restartTour(false); return; }
  // `tour.holdU` (debugging/screenshots) pins the camera to one point of the route while the world keeps living
  const u = tour.holdU !== undefined ? tour.holdU : (tour.timeToU ? tour.timeToU(tour.t) : tour.t);
  const curve = tour.curve;
  const pos = curve.getPointAt(u);
  const ahead = curve.getPointAt(Math.min(1, u + .006));
  // direction of travel
  const dir = tmpV.subVectors(ahead, pos); dir.y = 0; dir.normalize();
  // walking bob (height is settled below: the eye rises at the viewing rail of a stop)
  const bob = Math.sin(elapsed * 7) * .035;
  camera.position.x = pos.x; camera.position.z = pos.z;
  // the stop whose zone we are in
  let s = null; for (const st of tour.stops) if (u >= st.lo && u <= st.hi) { s = st; break; }
  // gaze: look ahead along the path, but blend towards the animals when we are close to their stop
  const lookAhead = u < .08 ? 22 : 14;
  let gaze = new THREE.Vector3(pos.x + dir.x * lookAhead, 1.5, pos.z + dir.z * lookAhead);
  let ease = 0;
  if (s && s.enc) {
    const bd = Math.abs(s.u - u);
    const near = THREE.MathUtils.clamp(1 - bd / .035, 0, 1); // 1 at the stop, 0 beyond ~2 s away
    ease = near * near * (3 - 2 * near);
    gaze.lerp(focusPoint(s.enc), ease);
  }
  if (s && s.enc && ease > .55) showCaption(s, tour.stops.indexOf(s)); else if (!s || !s.enc || ease < .3) hideCaption();
  // at a stop the visitor steps onto the viewing rail: eye rises a little to look over the fence and
  // the view leans in (narrower fov) so the animals fill the frame; both ease in and out
  eyeY += ((s && s.enc ? 2.05 : 1.7) - eyeY) * Math.min(1, dt * 2.5);
  camera.position.y = eyeY + bob;
  const fovT = s && s.enc ? (s.enc.fov || 40) : 55;
  if (Math.abs(camera.fov - fovT) > .05) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 2.2); camera.updateProjectionMatrix(); }
  look.lerp(gaze, Math.min(1, dt * 2.4));
  camera.lookAt(look);
  updateProgress(u);
}
let eyeY = 1.7;
// where a stop is interesting: the animals' centroid (so small animals are never lost behind the rails),
// pulled a little towards the enclosure centre so the gaze never swings too far
const focusTmp = new THREE.Vector3();
function focusPoint(enc) {
  const c = enc.center;
  const w = new THREE.Vector3(c.x, enc.lookY, c.z);
  if (enc.animals.length) {
    focusTmp.set(0, 0, 0);
    for (const a of enc.animals) focusTmp.add(a.pos);
    focusTmp.multiplyScalar(1 / enc.animals.length); focusTmp.y = 0;
    // local (enclosure) → world
    enc.group.updateMatrixWorld();
    const a = enc.group.localToWorld(focusTmp.clone());
    a.y = enc.alien ? enc.lookY * .7 : .55;
    w.lerp(a, enc.alien ? .8 : 1);
  }
  return w;
}

function updateProgress(u) {
  const fill = document.querySelector('#progress .fill'); if (fill) fill.style.width = (u * 100).toFixed(1) + '%';
  const ticks = document.querySelectorAll('#progress .ticks i');
  ticks.forEach((tk, i) => tk.classList.toggle('past', u >= +tk.dataset.u));
}

// ---------- caption UI ----------
function showCaption(s, idx) {
  if (idx === captionStop) return; captionStop = idx;
  const spec = s.enc.spec; const c = $('caption');
  c.classList.toggle('alien', spec.kind === 'alien');
  $('capTitle').childNodes[0].nodeValue = spec.name;
  $('capLatin').textContent = spec.latin;
  $('capFrom').innerHTML = `<b>FROM</b>${spec.planet}`;
  $('capDiet').innerHTML = `<b>DIET</b>${short(spec.diet)}`;
  $('capDanger').innerHTML = `<b>${spec.kind === 'alien' ? 'WHY DANGEROUS' : 'TEMPERAMENT'}</b>${short(spec.danger.replace('Temperament: ', ''))}`;
  $('capGlyphs').textContent = spec.kind === 'alien' ? 'ᚠ ᛃ ᚺ ᛟ ᚲ ᛚ ᚾ ᛉ ᛏ ᛗ' : '';
  drawIcon(spec);
  c.classList.add('show');
  sound.creature(spec.sound, 8);
}
function short(t) { const s = t.split('. ')[0]; return s.length > 110 ? s.slice(0, 107) + '…' : s; }
function hideCaption() { $('caption').classList.remove('show'); }
function drawIcon(spec) {
  const cv = document.querySelector('#caption .pic canvas'); const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 160, 160);
  const col = spec.planetColor || '#1b2430';
  if (spec.kind === 'alien') {
    ctx.fillStyle = '#0d1a2b'; ctx.fillRect(0, 0, 160, 160);
    const g = ctx.createRadialGradient(80, 80, 10, 80, 80, 80); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 160, 160);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(80, 92, 44, 34, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(66, 82, 11, 0, 6.283); ctx.arc(94, 82, 11, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(68, 84, 5, 0, 6.283); ctx.arc(96, 84, 5, 0, 6.283); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(60, 58); ctx.lineTo(50, 40); ctx.moveTo(100, 58); ctx.lineTo(110, 40); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(50, 38, 5, 0, 6.283); ctx.arc(110, 38, 5, 0, 6.283); ctx.fill();
  } else {
    ctx.fillStyle = '#f6ecd2'; ctx.fillRect(0, 0, 160, 160);
    ctx.fillStyle = '#1b2430'; ctx.beginPath(); ctx.ellipse(80, 100, 48, 38, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(48, 64, 14, 18, -.5, 0, 6.283); ctx.ellipse(112, 64, 14, 18, .5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(66, 92, 11, 0, 6.283); ctx.arc(94, 92, 11, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(68, 94, 5, 0, 6.283); ctx.arc(96, 94, 5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(80, 118, 10, 7, 0, 0, 6.283); ctx.fill();
  }
}

// ---------- walk mode ----------
const walk = { active: false, keys: {}, yaw: 0, pitch: 0, locked: false, velocity: new THREE.Vector3(), dragging: false, lastX: 0, lastY: 0, lastStep: 0 };
function enterWalk() {
  if (walk.active) return;
  walk.active = true; tour.active = false;
  hideCaption(); $('progress').style.display = 'none';
  $('crosshair').classList.add('show'); $('walkhelp').classList.add('show');
  $('modebadge').innerHTML = '<b>FREE WALK</b> · C to return to the tour';
  const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); walk.yaw = e.y; walk.pitch = e.x;
  camera.fov = 55; camera.updateProjectionMatrix();
  $('fade').style.opacity = .6; setTimeout(() => $('fade').style.opacity = 0, 350);
  toast('Walk mode — look around with the mouse, WASD to move, E to feed');
  sound.uiWhoosh();
}
function exitWalk() {
  if (!walk.active) return;
  walk.active = false;
  $('crosshair').classList.remove('show'); $('walkhelp').classList.remove('show');
  $('modebadge').innerHTML = '';
  document.exitPointerLock && document.exitPointerLock();
  restartTour(true);
}
function restartTour(resume) {
  tour.active = true; tour.t = 0; captionStop = -1; eyeY = 1.7;
  $('progress').style.display = '';
  hideCaption();
  camera.position.set(0, 1.7, RING.rz + 7); camera.lookAt(0, 3, 0);
  camera.fov = 55; camera.updateProjectionMatrix();
  look.set(0, 3, 0);
  if (!resume) { $('fade').style.opacity = .8; setTimeout(() => $('fade').style.opacity = 0, 400); }
  $('modebadge').innerHTML = '<b>GUIDED TOUR</b> · 60 s · press C to walk';
}

function walkUpdate(dt) {
  const speed = (walk.keys['ShiftLeft'] ? 7 : 3.6);
  const fwd = new THREE.Vector3(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const v = new THREE.Vector3();
  if (walk.keys['KeyW'] || walk.keys['ArrowUp']) v.add(fwd);
  if (walk.keys['KeyS'] || walk.keys['ArrowDown']) v.sub(fwd);
  if (walk.keys['KeyD'] || walk.keys['ArrowRight']) v.add(right);
  if (walk.keys['KeyA'] || walk.keys['ArrowLeft']) v.sub(right);
  if (v.lengthSq() > 0) v.normalize().multiplyScalar(speed);
  walk.velocity.lerp(v, Math.min(1, dt * 10));
  const next = camera.position.clone().addScaledVector(walk.velocity, dt);
  if (!collides(next.x, next.z)) { camera.position.x = next.x; camera.position.z = next.z; }
  else if (!collides(next.x, camera.position.z)) camera.position.x = next.x;
  else if (!collides(camera.position.x, next.z)) camera.position.z = next.z;
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -95, 95); camera.position.z = THREE.MathUtils.clamp(camera.position.z, -95, 95);
  const moving = walk.velocity.length() > .5;
  const wantY = 1.7 + (moving ? Math.sin(elapsed * 9) * .035 : Math.sin(elapsed * 2) * .01);
  camera.position.y += (wantY - camera.position.y) * Math.min(1, dt * 4);
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  if (moving && Math.floor(elapsed * 3) !== walk.lastStep) { walk.lastStep = Math.floor(elapsed * 3); sound.step(); }
}
function collides(x, z) {
  for (const c of world.colliders) {
    if (c.type === 'circle') { if (Math.hypot(x - c.x, z - c.z) < c.r + .4) return true; continue; }
    // oriented rectangle: transform into local
    const dx = x - c.cx, dz = z - c.cz; const cos = Math.cos(-c.rot || 0), sin = Math.sin(-c.rot || 0);
    const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
    if (Math.abs(lx) < c.hw + .4 && Math.abs(lz) < c.hd + .4) return true;
  }
  for (const s of [-1, 1]) if (Math.hypot(x - s * (world.gate.userData.pillarX || 8), z - world.gate.position.z) < 1.4) return true;
  return false;
}

// ---------- feeding (E) ----------
const snacks = new THREE.Group(); scene.add(snacks);
function feed() {
  if (!walk.active) return;
  const fwd = new THREE.Vector3(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw));
  let best = null, bd = 9;
  for (const enc of world.enclosures) {
    const dx = enc.cx - camera.position.x, dz = enc.cz - camera.position.z; const d = Math.hypot(dx, dz) - Math.max(enc.hw, enc.hd);
    if (d < bd) { const toEnc = new THREE.Vector3(dx, 0, dz).normalize(); if (toEnc.dot(fwd) > .1) { bd = d; best = enc; } }
  }
  if (!best) { toast('No enclosure within reach — walk closer to a fence'); return; }
  const dir = new THREE.Vector3(camera.position.x - best.cx, 0, camera.position.z - best.cz).normalize();
  // snack goes just inside the fence on the visitor's side
  const local = best.group.worldToLocal(new THREE.Vector3(camera.position.x, 0, camera.position.z));
  local.z = best.hd - 1.0; local.x = THREE.MathUtils.clamp(local.x, -best.hw + 1.5, best.hw - 1.5); local.y = 0;
  const p = best.group.localToWorld(local.clone());
  spawnSnack(best, p);
  sound.feed();
  toast(`You fed the ${best.spec.name}. ${best.spec.kind === 'alien' ? 'The containment field hums.' : 'They appreciate it.'}`);
  for (const c of best.animals) { c.target.copy(local); c.state = 'wander'; c.timer = 8; c.eatWhenArrive = true; }
}
function spawnSnack(enc, worldPos) {
  const isAlien = enc.alien;
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), isAlien ? new THREE.MeshStandardMaterial({ color: '#c6a7ff', emissive: '#9a7cff', emissiveIntensity: 1.5 }) : new THREE.MeshStandardMaterial({ color: '#e0b45c', roughness: .8 }));
  m.position.y = .2; m.castShadow = true; g.add(m);
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), m.material); s.position.set((Math.random() - .5) * .5, .1, (Math.random() - .5) * .5); g.add(s); }
  g.position.copy(worldPos); g.position.y = .1; snacks.add(g);
  g.userData = { life: 25, enc };
}

// ---------- input ----------
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  walk.keys[e.code] = true;
  if (e.code === 'KeyC') { walk.active ? exitWalk() : enterWalk(); }
  if (e.code === 'KeyT') { if (walk.active) exitWalk(); else restartTour(false); }
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'KeyE') feed();
  if (e.code === 'Space' && walk.active) e.preventDefault();
});
window.addEventListener('keyup', e => { walk.keys[e.code] = false; });
renderer.domElement.addEventListener('click', () => { if (walk.active) renderer.domElement.requestPointerLock(); sound.init(); });
document.addEventListener('pointerlockchange', () => { walk.locked = document.pointerLockElement === renderer.domElement; });
window.addEventListener('mousemove', e => {
  if (!walk.active) return;
  if (walk.locked) { walk.yaw -= e.movementX * .0022; walk.pitch = THREE.MathUtils.clamp(walk.pitch - e.movementY * .0022, -1.2, 1.2); }
  else if (walk.dragging) { walk.yaw -= (e.clientX - walk.lastX) * .005; walk.pitch = THREE.MathUtils.clamp(walk.pitch - (e.clientY - walk.lastY) * .005, -1.2, 1.2); walk.lastX = e.clientX; walk.lastY = e.clientY; }
});
renderer.domElement.addEventListener('mousedown', e => { walk.dragging = true; walk.lastX = e.clientX; walk.lastY = e.clientY; });
window.addEventListener('mouseup', () => { walk.dragging = false; });
$('btnWalk').addEventListener('click', () => { walk.active ? exitWalk() : enterWalk(); });
$('btnTour').addEventListener('click', () => { if (walk.active) exitWalk(); else restartTour(false); });
$('btnSound').addEventListener('click', toggleSound);
function toggleSound() { const on = sound.toggle(); $('btnSound').innerHTML = `<b>M</b> Sound ${on ? 'off' : 'on'}`; $('btnSound').classList.toggle('off', !on); }

function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2800); }

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

// ---------- boot ----------
(async function () {
  const setProgress = (f, msg) => { $('bar').firstElementChild.style.width = (f * 100).toFixed(0) + '%'; if (msg) $('loadmsg').textContent = msg; };
  setProgress(.05, 'Opening the gates…');
  await new Promise(r => setTimeout(r, 50));
  const list = await spawnAll(world, p => setProgress(.05 + p * .7, 'Waking the creatures…'));
  creatures.push(...list);
  setProgress(.85, 'Letting the aliens queue up…');
  world.queue = new VisitorQueue(scene, world.gate, world.ring, world.tour.stops);
  // progress ticks per stop
  const ticks = document.querySelector('#progress .ticks');
  tour.stops.forEach(s => { const t = document.createElement('i'); t.style.left = (s.u * 100) + '%'; t.dataset.u = s.u; ticks.appendChild(t); });
  setProgress(1, 'Welcome to the Cosmic Zoo');
  await new Promise(r => setTimeout(r, 300));
  $('loading').classList.add('hide');
  $('hud').style.display = '';
  $('progress').style.display = '';
  $('modebadge').innerHTML = '<b>GUIDED TOUR</b> · 60 s · press C to walk';
  sound.init(); sound.setEnabled(false);
  $('btnSound').innerHTML = '<b>M</b> Sound on'; $('btnSound').classList.add('off');
  // sound starts on first user gesture (browser policy)
  const startAudio = () => { if (!sound.enabled) toggleSound(); window.removeEventListener('pointerdown', startAudio); window.removeEventListener('keydown', startAudio); };
  window.addEventListener('pointerdown', startAudio); window.addEventListener('keydown', startAudio);
  window.__zoo = { scene, camera, world, creatures, tour, walk, renderer, sound, stats: () => ({ creatures: creatures.length, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, tourT: +tour.t.toFixed(3), mode: walk.active ? 'walk' : 'tour', cam: camera.position.toArray().map(v => +v.toFixed(1)) }) };
  animate();
})();

// ---------- loop ----------
const visitorLocal = new THREE.Vector3(); const snackWorld = new THREE.Vector3();
let lastToastAt = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(.05, clock.getDelta()); elapsed += dt;
  if (tour.active) tourUpdate(dt); else if (walk.active) walkUpdate(dt);
  const vp = camera.position;
  for (const enc of world.enclosures) {
    visitorLocal.copy(enc.group.worldToLocal(vp.clone()));
    const dist = Math.hypot(vp.x - enc.cx, vp.z - enc.cz);
    for (const c of enc.animals) c.update(dt, elapsed, { visitor: true, visitorLocal, visitorDist: dist, sound, onReact: c => {
      // on the tour the caption tells each species' story; reaction toasts belong to free walking
      const now = performance.now(); if (!tour.active && dist < 20 && now - lastToastAt > 6000) { lastToastAt = now; toast(c.spec.reaction); }
    } });
    // containment field shimmer
    const sc = enc.fence.userData.scan;
    if (sc) { sc.t += dt; sc.walls.forEach((w, i) => w.material.opacity = .1 + Math.sin(sc.t * 2 + i) * .04); sc.light.intensity = 5 + Math.sin(sc.t * 3) * 1.5; }
    if (enc.inner.userData.water) enc.inner.userData.water.children[0].position.y = .07 + Math.sin(elapsed * 1.5 + enc.cx) * .01;
  }
  // snacks
  for (let i = snacks.children.length - 1; i >= 0; i--) {
    const s = snacks.children[i]; s.userData.life -= dt; s.rotation.y += dt; s.position.y = .1 + Math.sin(elapsed * 4) * .04;
    s.getWorldPosition(snackWorld); const local = s.userData.enc.group.worldToLocal(snackWorld.clone());
    for (const c of s.userData.enc.animals) if (c.pos.distanceTo(local) < 1.3) s.userData.life = Math.min(s.userData.life, .5);
    if (s.userData.life < 3) s.scale.setScalar(Math.max(.01, s.userData.life / 3));
    if (s.userData.life <= 0) snacks.remove(s);
  }
  if (world.queue) world.queue.update(dt, { sound, camPos: camera.position });
  if (world.saucers) world.saucers.forEach(s => { s.position.y = s.userData.base + Math.sin(elapsed * .8 + s.userData.ph) * .6; s.rotation.y += dt * .3; s.userData.lights.forEach((l, i) => l.material.color.setHex((Math.floor(elapsed * 4 + i) % 8 === 0) ? 0xffffff : 0xffb347)); });
  if (world.planet) world.planet.rotation.y += dt * .01;
  for (const fn of world.animated) fn(dt);
  renderer.render(scene, camera);
}
