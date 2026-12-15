import * as THREE from "three";
import { PoolReflection } from "./pool-reflection.js";
import { ShallowWater } from "./shallow-water.js";
import { patchWaterShader } from "./water-shader.js";

// HFM02_Temple_Bloodpool: source InteractiveWater height, relative to arena origin.
export const BLOOD_LEVEL = (-748.24719 + 151) / 100;
const MAX_RIPPLES = 8;

/** Fresh blood landing in the pool: a density per simulation cell (0..1) that spreads by diffusion and fades back into the
 * dirty pool. The source material reads the fluid's density (RT_VeloDensity, DensityTxtMult 0.3); here it reddens and
 * thickens the surface (water-shader.js). Dry cells hold none. Explicit diffusion, sub-stepped to stay stable. */
export class FreshBlood {
  constructor(cols, rows, dx, dz, depths, { diffusion = 0.05, fade = 45, rate = 20 } = {}) {
    this.cols = cols; this.rows = rows; this.dx = dx; this.dz = dz; this.depths = depths;
    this.value = new Float32Array(cols * rows); this.next = new Float32Array(cols * rows);
    this.pixels = new Uint8Array(cols * rows);
    this.diffusion = diffusion; this.fade = fade; this.interval = 1 / rate;
    this.reset();
  }

  reset() { this.value.fill(0); this.pixels.fill(0); this.active = false; this.clock = 0; }

  /** Gaussian blob (pool-local metres), peak `amount`, radius in metres */
  add(x, z, amount, radius) {
    const { cols, rows, dx, dz, depths, value } = this, r2 = radius * radius;
    const i0 = Math.max(0, Math.floor((x - 2 * radius) / dx)), i1 = Math.min(cols - 1, Math.ceil((x + 2 * radius) / dx));
    const j0 = Math.max(0, Math.floor((z - 2 * radius) / dz)), j1 = Math.min(rows - 1, Math.ceil((z + 2 * radius) / dz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * cols + i;
      if (depths[k] < 0.035) continue;
      const d2 = (i * dx - x) ** 2 + (j * dz - z) ** 2;
      value[k] = Math.min(1, value[k] + amount * Math.exp(-d2 / r2));
      this.active = true;
    }
  }

  step(dt) {
    const { cols, rows, depths } = this, ix = this.diffusion / this.dx ** 2, iz = this.diffusion / this.dz ** 2;
    const n = Math.max(1, Math.ceil(dt * 2 * (ix + iz) / 0.9)), h = dt / n, keep = Math.exp(-h / this.fade);
    let v = this.value, nv = this.next, peak = 0;
    for (let s = 0; s < n; s++) {
      peak = 0;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x, c = v[i];
        if (depths[i] < 0.035) { nv[i] = 0; continue; }
        let lap = 0; // no flux across dry cells or the basin edge
        if (x > 0 && depths[i - 1] >= 0.035) lap += (v[i - 1] - c) * ix;
        if (x < cols - 1 && depths[i + 1] >= 0.035) lap += (v[i + 1] - c) * ix;
        if (y > 0 && depths[i - cols] >= 0.035) lap += (v[i - cols] - c) * iz;
        if (y < rows - 1 && depths[i + cols] >= 0.035) lap += (v[i + cols] - c) * iz;
        const out = (c + lap * h) * keep;
        nv[i] = out; if (out > peak) peak = out;
      }
      const t = v; v = nv; nv = t;
    }
    this.value = v; this.next = nv;
    for (let i = 0; i < v.length; i++) this.pixels[i] = Math.round(Math.min(1, v[i]) * 255);
    this.active = peak > 0.5 / 255;
  }

  /** fixed-rate steps while any fresh blood is left; true when `pixels` changed */
  update(dt) {
    if (!this.active) return false;
    this.clock += Math.max(0, dt);
    if (this.clock < this.interval) return false;
    this.step(Math.min(this.clock, 0.25)); this.clock = 0;
    return true;
  }
}

/** Browser approximation of M_SLWater_DirtyBlood_Interactive: absorption, two advected normal scales,
 * surface scum and reflection, now driven by a finite-difference shallow-water height field. */
export class BloodPool {
  constructor(game) {
    this.game = game;
    const rect = game.arena.playArea.walkableRect;
    this.min = new THREE.Vector2(...rect.min);
    this.max = new THREE.Vector2(...rect.max);
    this.size = this.max.clone().sub(this.min);
    this.height = BLOOD_LEVEL;
    this.cols = game.r.mobile ? 128 : 192; this.rows = game.r.mobile ? 96 : 144;
    const bytes = new Uint8Array(this.cols * this.rows * 4);
    this.depths = new Float32Array(this.cols * this.rows);
    for (let z = 0; z < this.rows; z++) for (let x = 0; x < this.cols; x++) {
      const wx = this.min.x + x / (this.cols - 1) * this.size.x;
      const wz = this.min.y + z / (this.rows - 1) * this.size.y;
      const floor = game.world.groundAt(wx, wz, this.height + 3, 4.2);
      const depth = floor && floor.normal.y > 0.65 ? this.height - floor.point.y : 0;
      const valid = depth > 0.035 && depth < 1.1;
      const i = z * this.cols + x;
      this.depths[i] = valid ? depth : 0;
      bytes[i * 4] = valid ? Math.round(Math.min(depth, 1) * 255) : 0;
      bytes[i * 4 + 3] = 255;
    }
    this.mask = new THREE.DataTexture(bytes, this.cols, this.rows);
    this.mask.minFilter = this.mask.magFilter = THREE.LinearFilter;
    this.mask.needsUpdate = true;
    // Reuse the source material's DetailWaveNormal (512 -> 256 px, 34 KiB WebP).
    game.vfx?.addTextures({ poolWaveNormal: { file: "T_WaterDetail_03.webp", linear: true } });
    this.wave = game.vfx?.tex.poolWaveNormal || new THREE.DataTexture(new Uint8Array([128, 128, 255, 128]), 1, 1);
    this.wave.wrapS = this.wave.wrapT = THREE.RepeatWrapping;
    this.wave.needsUpdate = true;
    const rippleCount = game.r.mobile ? 4 : MAX_RIPPLES;
    this.ripples = Array.from({ length: rippleCount }, () => new THREE.Vector4(0, 0, -100, 0));
    this.time = { value: 0 }; this.nextRipple = 0;
    this.motion = new WeakMap();
    // three's Reflector renders into a HalfFloat target: without EXT_color_buffer_float it stays black (environment only)
    this.reflection = !game.r.mobile && game.r.renderer?.extensions?.has("EXT_color_buffer_float") ? new PoolReflection(game, this.height) : null;
    this.maskSize = new THREE.Vector2(this.cols, this.rows);
    this.simulation = new ShallowWater(this.cols, this.rows, this.size.x, this.size.y, this.depths, {
      pressureIterations: game.r.mobile ? 2 : 4, flowFeedback: 0.99, edgeBouncyness: 0.1, viscosity: 0.18,
    });
    this.stateTexture = new THREE.DataTexture(this.simulation.pixels, this.cols, this.rows);
    this.stateTexture.minFilter = this.stateTexture.magFilter = THREE.LinearFilter;
    this.stateTexture.needsUpdate = true;
    this.fresh = new FreshBlood(this.cols, this.rows, this.size.x / (this.cols - 1), this.size.y / (this.rows - 1), this.depths);
    this.freshTexture = new THREE.DataTexture(this.fresh.pixels, this.cols, this.rows, THREE.RedFormat);
    this.freshTexture.minFilter = this.freshTexture.magFilter = THREE.LinearFilter;
    this.freshTexture.needsUpdate = true;
    this.nearFar = new THREE.Vector2(0.1, 1000);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.024, 0.0012, 0.00055), roughness: 0.1, metalness: 0,
      transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 0.4,
    });
    material.onBeforeCompile = (shader) => {
      const reflection = this.reflection, frame = game.r.waterFrame;
      Object.assign(shader.uniforms, {
        poolMask: { value: this.mask }, poolWave: { value: this.wave }, poolState: { value: this.stateTexture }, poolTime: this.time,
        poolFresh: { value: this.freshTexture },
        poolMin: { value: this.min }, poolSize: { value: this.size }, poolMaskSize: { value: this.maskSize },
        poolSceneColor: { value: frame?.snapshot.texture || this.mask }, poolSceneDepth: { value: frame?.snapshot.depthTexture || this.mask },
        poolSceneSize: { value: frame?.size || new THREE.Vector2(1, 1) }, poolSceneReady: frame?.ready || { value: 0 },
        poolNearFar: { value: this.nearFar },
        poolMirror: { value: reflection?.mirror.getRenderTarget().texture || this.mask },
        poolMirrorMatrix: { value: reflection?.matrix || new THREE.Matrix4() }, poolMirrorReady: reflection?.ready || { value: 0 },
      });
      patchWaterShader(shader, !!reflection);
    };
    material.customProgramCacheKey = () => `blood-basin-v4-${!!this.reflection}`;
    const geometry = new THREE.PlaneGeometry(this.size.x, this.size.y, this.cols - 1, this.rows - 1);
    geometry.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = "blood-basin";
    this.mesh.position.set((this.min.x + this.max.x) / 2, this.height, (this.min.y + this.max.y) / 2);
    this.mesh.receiveShadow = true; this.mesh.renderOrder = 2;
    this.mesh.onBeforeRender = (renderer, scene, camera) => {
      this.nearFar.set(camera.near, camera.far);
      this.reflection?.render(renderer, scene, camera);
      game.r.waterFrame?.capture(renderer, camera);
    };
    game.r.scene.add(this.mesh);
  }

  contains(point) {
    const x = (point.x - this.min.x) / this.size.x * (this.cols - 1);
    const z = (point.z - this.min.y) / this.size.y * (this.rows - 1);
    if (x < 0 || z < 0 || x > this.cols - 1 || z > this.rows - 1) return false;
    const ix = Math.floor(x), iz = Math.floor(z), jx = Math.min(ix + 1, this.cols - 1), jz = Math.min(iz + 1, this.rows - 1);
    const a = THREE.MathUtils.lerp(this.depths[iz * this.cols + ix], this.depths[iz * this.cols + jx], x - ix);
    const b = THREE.MathUtils.lerp(this.depths[jz * this.cols + ix], this.depths[jz * this.cols + jx], x - ix);
    return THREE.MathUtils.lerp(a, b, z - iz) > 0.08;
  }

  surfaceAt(point) { return this.contains(point) && point.y < this.height + 0.15 ? this.height : null; }

  disturb(point, strength = 0.4) {
    if (!this.contains(point)) return false;
    if (this.ripples.some((r) => this.time.value - r.z < 0.12 && Math.hypot(point.x - r.x, point.z - r.y) < 0.5)) return false;
    this.ripples[this.nextRipple].set(point.x, point.z, this.time.value, Math.min(1, strength));
    this.nextRipple = (this.nextRipple + 1) % this.ripples.length;
    this.simulation.impulse(point.x - this.min.x, point.z - this.min.y, strength, 0.45 + strength * 0.6);
    return true;
  }

  /** Blood landing in the pool: a ripple plus fresh blood (FreshBlood) that spreads and thins out. */
  addBlood(amount = 0.3, point, radius = 0.5) {
    if (!point || !this.contains(point)) return false;
    this.disturb(point, 0.3 + amount * 0.6);
    this.fresh.add(point.x - this.min.x, point.z - this.min.y, amount, radius);
    return true;
  }

  update(dt) {
    this.time.value += dt;
    if (this.simulation.update(dt)) this.stateTexture.needsUpdate = true;
    if (this.fresh.update(dt)) this.freshTexture.needsUpdate = true;
    if (dt <= 0 || this.game.state !== "fight") return;
    for (const actor of [this.game.player, this.game.boss]) {
      if (!actor?.ch) continue;
      const ch = actor.ch, pos = ch.position;
      let track = this.motion.get(ch);
      if (!track) { this.motion.set(ch, { pos: pos.clone(), distance: 0 }); continue; }
      const distance = Math.hypot(pos.x - track.pos.x, pos.z - track.pos.z);
      track.pos.copy(pos);
      if (!actor.alive || !actor.ctl.grounded || !ch.root.visible || !ch.model.visible ||
          distance > Math.max(3, 35 * dt) || this.surfaceAt(pos) == null) { track.distance = 0; continue; }
      track.distance += distance;
      const stride = this.game.r.mobile ? 1.1 : 0.7;
      if (track.distance >= stride) {
        this.disturb(pos, actor === this.game.boss ? 0.65 : 0.38);
        track.distance %= stride;
      }
    }
  }
  reset() {
    this.time.value = 0; this.nextRipple = 0; this.motion = new WeakMap(); this.reflection?.reset();
    for (const r of this.ripples) r.set(0, 0, -100, 0);
    this.simulation.reset(); this.stateTexture.needsUpdate = true;
    this.fresh.reset(); this.freshTexture.needsUpdate = true;
  }

  dispose() {
    this.reflection?.dispose(); this.mask.dispose(); this.stateTexture.dispose(); this.freshTexture.dispose();
    if (!this.game.vfx?.tex.poolWaveNormal) this.wave.dispose();
    this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose();
  }
}
