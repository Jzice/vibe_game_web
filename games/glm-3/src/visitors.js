// Alien visitors queue at the gate — a line of little grey/one-eyed beings with tickets, waiting to get in.
import * as THREE from 'three';
import { glowTexture } from './textures.js';

const SKINS = ['#b9e3d6', '#e8c3a0', '#c9b3e6', '#a6d8f5', '#f5d6a6', '#d6a6c9'];
const EYES = ['#3fe07a', '#ff6b6b', '#ffd36b', '#8ff3ff', '#c6a7ff'];

function makeVisitor(rnd) {
  const g = new THREE.Group(); g.scale.setScalar(.85);
  const skin = SKINS[(rnd() * SKINS.length) | 0];
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: .6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#111', emissive: EYES[(rnd() * EYES.length) | 0], emissiveIntensity: 1.4, roughness: .3 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.32, .6, 6, 12), mat); body.position.y = .8; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 14), mat); head.position.y = 1.5; head.scale.set(1, 1.15, .9); head.castShadow = true; g.add(head);
  const type = rnd();
  if (type < .4) { // one big eye
    const e = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 12), eyeMat); e.position.set(0, 1.55, .22); g.add(e);
  } else if (type < .7) { // two stalk eyes
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .35, 6), mat); st.position.set(s * .15, 1.85, 0); st.rotation.z = s * .4; g.add(st); const e = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 10), eyeMat); e.position.set(s * .22, 2.03, .05); g.add(e); }
  } else { // three eyes
    for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 10), eyeMat); e.position.set((i - 1) * .16, 1.58 + (i === 1 ? .08 : 0), .24); g.add(e); }
  }
  // antennae
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.015, .03, .5, 5), mat); ant.position.set(0, 1.95, 0); ant.rotation.z = .2; g.add(ant);
  const bulb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: eyeMat.emissive, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); bulb.scale.setScalar(.3); bulb.position.set(-.05, 2.2, 0); g.add(bulb);
  // legs
  const legs = [];
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.07, .06, .5, 6), mat); l.position.set(s * .15, .25, 0); l.castShadow = true; g.add(l); legs.push(l); }
  // arms (one holds a ticket)
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .45, 6), mat); a.position.set(s * .4, .9, 0); a.rotation.z = s * 1.1; g.add(a); arms.push(a); }
  const ticket = new THREE.Mesh(new THREE.PlaneGeometry(.22, .14), new THREE.MeshStandardMaterial({ color: '#ffd36b', emissive: '#ffb347', emissiveIntensity: .5, side: THREE.DoubleSide })); ticket.position.set(.55, 1.0, .15); ticket.rotation.x = -.5; g.add(ticket);
  g.userData = { legs, arms, ticket, bulb, body, head, ph: rnd() * 6.28, speed: .6 + rnd() * .8 };
  return g;
}

export class VisitorQueue {
  constructor(scene, gate, pathCurve, stops = []) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.gate = gate; this.curve = pathCurve; this.stops = stops;
    const gz = gate.position.z; // gate z
    this.visitors = [];
    this.n = 11;
    let s = 77; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    // Queue: in front of the gate, outside, going further out (+z)
    const start = new THREE.Vector3(3.6, 0, gz + 1.5);
    for (let i = 0; i < this.n; i++) { const v = makeVisitor(rnd); v.position.copy(start).add(new THREE.Vector3((rnd() - .5) * .6, 0, i * 1.25 + rnd() * .3)); v.rotation.y = Math.PI; this.group.add(v); this.visitors.push({ obj: v, slot: i, state: 'queue', t: 0, next: 0, target: new THREE.Vector3() }); }
    this.queueStart = start;
    // Inside the zoo: a few wanderers walking the path
    this.wanderers = [];
    for (let i = 0; i < 9; i++) { const v = makeVisitor(rnd); const t = rnd(); const p = pathCurve.getPointAt(t); const p2 = pathCurve.getPointAt((t + .004) % 1); let nx = -(p2.z - p.z), nz = (p2.x - p.x); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * p.x + nz * p.z < 0) { nx = -nx; nz = -nz; } const sd = this.pathSide(t); v.position.set(p.x + nx * 2.4 * sd, 0, p.z + nz * 2.4 * sd); this.group.add(v); this.wanderers.push({ obj: v, t, speed: (.004 + rnd() * .006) * (rnd() < .5 ? 1 : -1), state: 'walk' }); }
    // A sign on a post: "QUEUE HERE — ALL SPECIES"
    this.sign = this.makeQueueSign(); this.sign.position.set(6.2, 0, gz + 2.2); this.sign.rotation.y = .35; this.group.add(this.sign);
    // velvet rope posts along the queue
    const postMat = new THREE.MeshStandardMaterial({ color: '#c9a227', metalness: .8, roughness: .3 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: '#8a1f2b', roughness: .8 });
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1, 8), postMat); p.position.set(2.4, .5, gz + 1 + i * 2.4); this.group.add(p); if (i > 0) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.4, 6), ropeMat); r.position.set(2.4, .85, gz + 1 + i * 2.4 - 1.2); r.rotation.x = Math.PI / 2; this.group.add(r); } }
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1, 8), postMat); p.position.set(4.8, .5, gz + 1 + i * 2.4); this.group.add(p); if (i > 0) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.4, 6), ropeMat); r.position.set(4.8, .85, gz + 1 + i * 2.4 - 1.2); r.rotation.x = Math.PI / 2; this.group.add(r); } }
    this.time = 0; this.admitT = 6;
  }
  makeQueueSign() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const ctx = c.getContext('2d');
    ctx.fillStyle = '#0d1a2b'; ctx.fillRect(0, 0, 512, 256); ctx.strokeStyle = '#8ff3ff'; ctx.lineWidth = 8; ctx.strokeRect(12, 12, 488, 232);
    ctx.fillStyle = '#8ff3ff'; ctx.font = '800 56px "Segoe UI", Arial'; ctx.textAlign = 'center'; ctx.fillText('QUEUE HERE', 256, 100);
    ctx.fillStyle = '#ffb347'; ctx.font = '600 28px "Segoe UI", Arial'; ctx.fillText('ALL SPECIES · ONE TICKET EACH', 256, 150);
    ctx.fillStyle = '#cfe3ff'; ctx.font = '24px "Segoe UI Symbol", "Arial Unicode MS", sans-serif'; ctx.fillText('ᚠᛃᛗᚺᛟ ᚲᛚᚾᛉ', 256, 200);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1.8, 8), new THREE.MeshStandardMaterial({ color: '#2a2a3a', metalness: .7, roughness: .3 })); post.position.y = .9; g.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, .7, .05), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .4 })); board.position.y = 1.75; g.add(board);
    return g;
  }
  update(dt, ctx) {
    this.time += dt;
    const gz = this.gate.position.z;
    // queue shuffles forward: each visitor targets its slot
    for (const v of this.visitors) {
      const u = v.obj.userData;
      const target = new THREE.Vector3(1.2, 0, gz + 1.5 + v.slot * 1.25);
      const d = v.obj.position.distanceTo(target);
      if (v.state === 'queue') {
        if (d > .1) { const dir = new THREE.Vector3().subVectors(target, v.obj.position); dir.y = 0; dir.normalize(); v.obj.position.addScaledVector(dir, Math.min(d, dt * 1.1)); v.obj.rotation.y = Math.atan2(dir.x, dir.z); this.walkAnim(u, dt, 1); }
        else { v.obj.rotation.y = Math.PI + Math.sin(this.time * .5 + u.ph) * .15; this.walkAnim(u, dt, 0); this.idleAnim(u); }
      } else if (v.state === 'enter') {
        // walk through the gate and down the lead-in path, then vanish to become a wanderer
        const goal = new THREE.Vector3(-4.5, 0, gz - 7); const dir = new THREE.Vector3().subVectors(goal, v.obj.position); dir.y = 0; const dd = dir.length();
        if (dd > .8) { dir.normalize(); v.obj.position.addScaledVector(dir, dt * 1.3); v.obj.rotation.y = Math.atan2(dir.x, dir.z); this.walkAnim(u, dt, 1); }
        else { v.state = 'gone'; v.obj.visible = false; }
      }
    }
    // admit the next one every so often
    this.admitT -= dt;
    if (this.admitT <= 0) {
      this.admitT = 9 + Math.random() * 7;
      const first = this.visitors.filter(v => v.state === 'queue').sort((a, b) => a.slot - b.slot)[0];
      if (first) {
        first.state = 'enter';
        for (const v of this.visitors) if (v.state === 'queue' && v.slot > first.slot) v.slot--;
        if (ctx.sound) ctx.sound.alienAlarm();
      }
      // respawn a 'gone' visitor at the back of the queue
      const gone = this.visitors.find(v => v.state === 'gone');
      if (gone) { gone.state = 'queue'; gone.slot = this.n - 1; gone.obj.visible = true; gone.obj.position.set(1.2 + (Math.random() - .5) * .5, 0, gz + 1.5 + gone.slot * 1.25 + 2); }
    }
    // wanderers follow the path, keeping to its outer edge (away from the enclosures) so they never stand
    // between the tour camera and the animals; now and then one stops at a pen to watch the creatures
    for (const w of this.wanderers) {
      const u = w.obj.userData;
      // never step in front of someone standing at a rail: a wanderer freezes while the camera is close,
      // so the view of the animals stays clear
      const nearCam = ctx.camPos && w.obj.position.distanceTo(ctx.camPos) < 5.5;
      if (w.state === 'watch' || nearCam) {
        if (w.state === 'watch') w.t -= dt;
        this.idleAnim(u);
        if (w.state === 'watch' && w.t <= 0) { w.state = 'walk'; w.speed = (.004 + Math.random() * .006) * (Math.random() < .5 ? 1 : -1); }
        continue;
      }
      w.t = (w.t + w.speed * dt * 60 * .016 + 1) % 1;
      const p = this.curve.getPointAt(w.t); const p2 = this.curve.getPointAt((w.t + .004 * Math.sign(w.speed) + 1) % 1);
      let nx = -(p2.z - p.z), nz = (p2.x - p.x); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (nx * p.x + nz * p.z < 0) { nx = -nx; nz = -nz; } // outward (away from the zoo centre)
      const side = this.pathSide(w.t);
      const target = new THREE.Vector3(p.x + nx * 2.4 * side, 0, p.z + nz * 2.4 * side);
      const dir = new THREE.Vector3().subVectors(target, w.obj.position); dir.y = 0; const d = dir.length();
      if (d > .05) { dir.normalize(); w.obj.position.addScaledVector(dir, Math.min(d, dt * 1.4)); w.obj.rotation.y = Math.atan2(dir.x, dir.z); this.walkAnim(u, dt, 1); }
      else if (Math.random() < dt * .12) { w.state = 'watch'; w.t = 4 + Math.random() * 6; w.obj.rotation.y = Math.atan2(-nx * side, -nz * side); }
    }
  }
  // +1 / -1: the side of the path (relative to its outward normal) a wanderer should keep to near route
  // parameter t — the edge opposite the nearest enclosure
  pathSide(t) {
    let best = null, bd = .07;
    for (const s of this.stops) { if (!s.enc) continue; const d = Math.abs(s.u - t); if (d < bd) { bd = d; best = s; } }
    return best ? (best.enc.side === 'outer' ? -1 : 1) : 1;
  }
  walkAnim(u, dt, w) { u.ph += dt * (6 * w); u.legs[0].rotation.x = Math.sin(u.ph) * .5 * w; u.legs[1].rotation.x = -Math.sin(u.ph) * .5 * w; u.body.position.y = .8 + Math.abs(Math.sin(u.ph)) * .04 * w; u.head.position.y = 1.5 + Math.abs(Math.sin(u.ph)) * .05 * w; u.arms[0].rotation.x = -Math.sin(u.ph) * .4 * w; u.arms[1].rotation.x = Math.sin(u.ph) * .4 * w; }
  idleAnim(u) { u.body.position.y = .8 + Math.sin(this.time * 2 + u.ph) * .02; u.head.rotation.z = Math.sin(this.time * .8 + u.ph) * .08; u.arms[1].rotation.x = -.6 + Math.sin(this.time * 3 + u.ph) * .1; u.bulb.material.opacity = .6 + Math.sin(this.time * 5 + u.ph) * .3; }
}
