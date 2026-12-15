// Persistent blood on the dry floor as deferred decals: each stain is a box around a floor point that tints whatever was
// rendered inside it, read back from the water frame's depth snapshot (water-frame.js), so it follows paving, steps and
// rubble instead of floating over them. Blood landing in the pool becomes the pool's own fresh blood (blood-pool.js
// addBlood). Multiply blending keeps the floor's own lighting; stains dry from wet red to brown and stay for the fight.
import * as THREE from "three";

const random = (a, b) => a + Math.random() * (b - a);
const _p = new THREE.Vector3();
const HALF_HEIGHT = 0.35;  // m above/below the floor point a stain still paints
const MAX_RADIUS = 1.6;
const DRY_TIME = 45;       // s from wet red to dried brown [INFERENCE]
const LANDING = 0.25;      // s for the drops of a hit to reach the floor

const VS = /* glsl */ `
attribute vec3 aCenter; attribute vec3 aUp; attribute vec4 aShape; // radius, yaw, seed, birth time
varying vec3 vCenter, vX, vUp, vZ; varying vec4 vShape;
void main() {
  vec3 up = normalize(aUp);
  vec3 ax = normalize(cross(abs(up.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), up));
  vec3 az = cross(ax, up);
  vX = ax * cos(aShape.y) + az * sin(aShape.y); vZ = cross(vX, up); vUp = up;
  vCenter = aCenter; vShape = aShape;
  vec3 p = aCenter + (vX * position.x + vZ * position.z) * (2.0 * aShape.x) + up * position.y * ${(2 * HALF_HEIGHT).toFixed(2)};
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FS = /* glsl */ `
uniform sampler2D uDepth; uniform vec2 uRes; uniform mat4 uInvProj, uCamWorld; uniform float uTime;
varying vec3 vCenter, vX, vUp, vZ; varying vec4 vShape;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  // the visible surface at this pixel (world space), from the depth drawn before the water
  vec2 suv = gl_FragCoord.xy / uRes;
  vec4 view = uInvProj * vec4(suv * 2.0 - 1.0, texture2D(uDepth, suv).r * 2.0 - 1.0, 1.0);
  vec3 wp = (uCamWorld * vec4(view.xyz / view.w, 1.0)).xyz;
  vec3 n = cross(dFdx(wp), dFdy(wp));
  vec3 rel = wp - vCenter;
  vec3 q = vec3(dot(rel, vX) / vShape.x, dot(rel, vUp) / ${HALF_HEIGHT.toFixed(2)}, dot(rel, vZ) / vShape.x);
  float r = length(q.xz);
  if (abs(q.y) > 1.0 || r > 1.0) discard;
  // floor-facing surfaces only: walls, legs and the sides of rubble stay clean
  float facing = smoothstep(0.5, 0.8, abs(dot(normalize(n), vUp)));
  // irregular splat with satellite drops and a thicker middle [INFERENCE: shape]
  float seed = vShape.z;
  vec2 dir = q.xz / max(r, 1e-4);
  float rim = 0.5 + 0.26 * noise(dir * 1.7 + seed * 7.0) + 0.12 * noise(q.xz * 6.0 + seed * 13.0);
  float body = 1.0 - smoothstep(rim - 0.07, rim, r);
  vec2 g = q.xz * 5.0 + seed * 3.0, cell = floor(g);
  float h = hash(cell + seed), size = 0.1 + h * 0.2;
  float drop = step(0.7, h) * (1.0 - smoothstep(size - 0.05, size, length(fract(g) - 0.5))) * (1.0 - smoothstep(0.75, 1.0, r));
  float age = uTime - vShape.w;
  float cover = max(body, drop) * facing * (1.0 - smoothstep(0.8, 1.0, abs(q.y))) * smoothstep(0.0, 0.15, age);
  float thick = body * (0.45 + 0.55 * noise(q.xz * 3.0 + seed * 5.0));
  vec3 wet = mix(vec3(0.6, 0.1, 0.08), vec3(0.28, 0.025, 0.02), thick);
  vec3 dried = mix(vec3(0.52, 0.24, 0.18), vec3(0.34, 0.13, 0.1), thick);
  gl_FragColor = vec4(mix(vec3(1.0), mix(wet, dried, smoothstep(0.0, ${DRY_TIME.toFixed(1)}, age)), cover), 1.0);
}`;

export class BloodStains {
  constructor(game) {
    this.game = game;
    this.max = game.r.mobile ? 24 : 48;
    this.n = 0; this.oldest = 0; this.time = { value: 0 };
    this.pending = [];
    const box = new THREE.BoxGeometry(1, 1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = box.index; g.setAttribute("position", box.getAttribute("position"));
    const attr = (k) => new THREE.InstancedBufferAttribute(new Float32Array(this.max * k), k);
    g.setAttribute("aCenter", this.aCenter = attr(3)); g.setAttribute("aUp", this.aUp = attr(3)); g.setAttribute("aShape", this.aShape = attr(4));
    g.instanceCount = 0;
    this.geo = g;
    const frame = game.r.waterFrame, camera = game.r.camera;
    this.material = new THREE.ShaderMaterial({
      uniforms: { uDepth: { value: frame.snapshot.depthTexture }, uRes: { value: frame.size }, uTime: this.time,
        uInvProj: { value: camera.projectionMatrixInverse }, uCamWorld: { value: camera.matrixWorld } },
      vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.name = "blood-stains"; this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3; // after the pool (2), which normally takes the colour/depth snapshot
    this.mesh.onBeforeRender = (renderer, scene, cam) => { if (!frame.ready.value) frame.capture(renderer, cam); };
    game.r.scene.add(this.mesh);
  }

  /** a hit's spray (blood-carrying hit at `point`, sprayed along `outward`) reaching the floor in front of the body */
  splatter(point, outward, strength = 1) {
    const d = random(0.3, 1.1) * strength;
    _p.set(point.x + outward.x * d, point.y, point.z + outward.z * d);
    this.land(_p, random(0.3, 0.45) * strength, 0.25 + 0.3 * strength, LANDING, 8);
  }

  /** BloodVersion Niagara systems with enough liquid leave blood under where they burst (foot/trail/smoke systems excluded) */
  fromSystem(sys, p, scale = 1) {
    const src = sys.source || "";
    if (!src.includes("/BloodVersion/") || /foothit|trail|smoke/i.test(src) || !Array.isArray(sys.emitters)) return false;
    let drops = 0;
    for (const em of sys.emitters) if (em.layer === "liquid") drops += (em.count ?? 0) + (em.rate ?? 0) * (em.dur ?? 0);
    if (drops < 10) return false;
    const s = Math.min(1.5, scale);
    return this.land(p, Math.min(MAX_RADIUS, 0.35 + drops * 0.02) * s, Math.min(1, 0.25 + drops * 0.012) * s, 0.35, 3);
  }

  /** blood reaching the floor below `p` (within `reach` m): pool cells get fresh blood, dry floor a stain */
  land(p, radius, amount, delay = 0, reach = 8) {
    const hit = this.game.world?.groundAt(p.x, p.z, p.y + 0.5, reach + 0.5);
    if (!hit) return false;
    this.pending.push({ at: this.time.value + delay, point: hit.point.clone(), normal: hit.normal.clone(), radius, amount });
    return true;
  }

  place(point, normal, radius, amount) {
    const pool = this.game.bloodPool;
    if (pool?.surfaceAt(point) != null) return pool.addBlood(amount, point, radius * 1.2);
    // a dry-floor stain whose box reaches over the pool would paint the basin floor: shrink it away from the pool
    for (let tries = 0; pool && this.overPool(pool, point, radius); tries++) {
      if (tries === 2) return false;
      radius *= 0.5;
    }
    return this.add(point, normal, radius);
  }

  overPool(pool, point, radius) {
    for (let a = 0; a < 8; a++) {
      _p.set(point.x + Math.cos(a * Math.PI / 4) * radius * 1.1, point.y, point.z + Math.sin(a * Math.PI / 4) * radius * 1.1);
      if (pool.contains(_p)) return true;
    }
    return false;
  }

  /** a stain (or growth of an overlapping one); returns its slot */
  add(point, normal, radius) {
    const c = this.aCenter.array, s = this.aShape.array, now = this.time.value;
    for (let i = 0; i < this.n; i++) {
      const r = s[i * 4], dx = c[i * 3] - point.x, dy = c[i * 3 + 1] - point.y, dz = c[i * 3 + 2] - point.z;
      if (dx * dx + dz * dz < (Math.max(r, radius) * 0.6) ** 2 && Math.abs(dy) < HALF_HEIGHT) {
        // more blood on the same spot: it spreads and wets again instead of stacking another box
        s[i * 4] = Math.min(MAX_RADIUS, Math.hypot(r, radius * 0.7));
        s[i * 4 + 3] = Math.max(s[i * 4 + 3], now - (now - s[i * 4 + 3]) * 0.3);
        this.aShape.needsUpdate = true;
        return i;
      }
    }
    let i = this.n;
    if (i < this.max) this.n++;
    else { i = this.oldest; this.oldest = (this.oldest + 1) % this.max; }
    point.toArray(c, i * 3); normal.toArray(this.aUp.array, i * 3);
    s[i * 4] = Math.min(MAX_RADIUS, radius); s[i * 4 + 1] = Math.random() * Math.PI * 2; s[i * 4 + 2] = Math.random() * 97; s[i * 4 + 3] = now;
    this.aCenter.needsUpdate = this.aUp.needsUpdate = this.aShape.needsUpdate = true;
    this.geo.instanceCount = this.n;
    return i;
  }

  update(dt) {
    this.time.value += Math.max(0, dt);
    if (!this.pending.length) return;
    let keep = 0;
    for (const p of this.pending) {
      if (p.at <= this.time.value) this.place(p.point, p.normal, p.radius, p.amount);
      else this.pending[keep++] = p;
    }
    this.pending.length = keep;
  }

  reset() {
    this.n = 0; this.oldest = 0; this.time.value = 0; this.pending.length = 0;
    this.geo.instanceCount = 0;
  }
}
