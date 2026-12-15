// Shared, generated micro-surface detail: no extra image downloads or render passes.
import * as THREE from "three";
import { ParticleBudget } from "./feedback.js";

const STONE = /rock|cliff|stone|shibei|shitai|foqiang|cebi|step|fotou|lishixiang|huxianfengzuoxiang|redwall|bungalow|landscape_HFM02_Temple/i;
const _foot = new THREE.Vector3();

/** A periodic normal/roughness tile. RG = surface slope, B = roughness variation. */
export function makeDetailTexture(size = 128) {
  const heights = new Float32Array(size * size), bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2;
    heights[y * size + x] = 0.5 + 0.16 * Math.sin(3 * u + Math.sin(2 * v)) +
      0.12 * Math.sin(13 * u + 7 * v) + 0.08 * Math.sin(29 * u - 17 * v) + 0.05 * Math.cos(47 * u + 31 * v);
  }
  const h = (x, y) => heights[((y + size) % size) * size + (x + size) % size];
  const pack = (n) => Math.round(THREE.MathUtils.clamp(n, 0, 1) * 255);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    bytes[i] = pack(0.5 + (h(x - 1, y) - h(x + 1, y)) * 0.6);
    bytes[i + 1] = pack(0.5 + (h(x, y - 1) - h(x, y + 1)) * 0.6);
    bytes[i + 2] = pack(h(x, y)); bytes[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(bytes, size, size);
  texture.name = "shared-stone-detail";
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}

export class ArenaSurfaces {
  constructor(game, arena, scene) {
    this.game = game;
    this.center = new THREE.Vector3(...arena.playArea.center);
    this.radius = arena.playArea.radius;
    this.mobile = game.r.mobile;
    this.budget = new ParticleBudget(this.mobile ? 32 : 58, this.mobile ? 18 : 32);
    this.reset();
    this.time = { value: 0 };
    this.detail = makeDetailTexture();
    const mobile = game.r.mobile;
    const anisotropy = Math.min(mobile ? 2 : 4, game.r.renderer.capabilities.getMaxAnisotropy());
    this.detail.anisotropy = anisotropy;
    this.materials = new Set();
    scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m.isMeshStandardMaterial || m.transparent || m.alphaTest > 0 || !STONE.test(m.name)) continue;
        if (this.materials.has(m)) continue;
        this.materials.add(m);
        for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = anisotropy;
        this.patch(m, mobile);
      }
    });
  }

  patch(material, mobile) {
    const previous = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      Object.assign(shader.uniforms, {
        surfaceDetail: { value: this.detail }, surfaceTime: this.time,
        surfaceCenter: { value: this.center }, surfaceRadius: { value: this.radius },
      });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSurfaceWorld;")
        .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
          vec4 surfacePosition = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            surfacePosition = instanceMatrix * surfacePosition;
          #endif
          vSurfaceWorld = (modelMatrix * surfacePosition).xyz;`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vSurfaceWorld;
        uniform sampler2D surfaceDetail;
        uniform float surfaceTime, surfaceRadius;
        uniform vec3 surfaceCenter;`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          vec3 surfaceN = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
          vec3 weights = pow(abs(surfaceN), vec3(4.0));
          weights /= max(dot(weights, vec3(1.0)), 0.0001);
          float detailFade = 1.0 - smoothstep(5.0, ${mobile ? "14.0" : "24.0"}, length(vViewPosition));
          vec3 surfaceGradient = vec3(0.0);
          float surfaceGrain = 0.5;
          if (detailFade > 0.001) {
          ${mobile ? `
          vec3 tile;
          if (weights.y >= max(weights.x, weights.z)) {
            tile = texture2D(surfaceDetail, vSurfaceWorld.xz * 0.8).rgb;
            surfaceGradient = vec3(tile.r * 2.0 - 1.0, 0.0, tile.g * 2.0 - 1.0);
          } else if (weights.x >= weights.z) {
            tile = texture2D(surfaceDetail, vSurfaceWorld.yz * 0.8).rgb;
            surfaceGradient = vec3(0.0, tile.rg * 2.0 - 1.0);
          } else {
            tile = texture2D(surfaceDetail, vSurfaceWorld.xy * 0.8).rgb;
            surfaceGradient = vec3(tile.rg * 2.0 - 1.0, 0.0);
          }
          surfaceGrain = tile.b;` : `
          vec3 tx = texture2D(surfaceDetail, vSurfaceWorld.yz * 0.8).rgb;
          vec3 ty = texture2D(surfaceDetail, vSurfaceWorld.xz * 0.8).rgb;
          vec3 tz = texture2D(surfaceDetail, vSurfaceWorld.xy * 0.8).rgb;
          surfaceGradient = vec3(0.0, tx.rg * 2.0 - 1.0) * weights.x +
            vec3(ty.r * 2.0 - 1.0, 0.0, ty.g * 2.0 - 1.0) * weights.y +
            vec3(tz.rg * 2.0 - 1.0, 0.0) * weights.z;
          surfaceGrain = dot(vec3(tx.b, ty.b, tz.b), weights);`}
          }
          vec2 pool = vSurfaceWorld.xz - surfaceCenter.xz;
          float wet = (1.0 - smoothstep(surfaceRadius * 0.72, surfaceRadius, length(pool))) *
            (1.0 - smoothstep(0.16, 0.60, abs(vSurfaceWorld.y - surfaceCenter.y))) *
            smoothstep(0.65, 0.95, surfaceN.y);
          float patches = 0.5 + 0.25 * sin(pool.x * 0.63 + sin(pool.y * 0.41)) + 0.25 * sin(pool.y * 0.77 - pool.x * 0.21);
          wet *= smoothstep(0.38, 0.72, patches);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.65, 0.43, 0.40), wet * 0.55);
          roughnessFactor = mix(clamp(roughnessFactor + (surfaceGrain - 0.5) * 0.12 * detailFade, 0.08, 1.0), 0.28, wet * 0.72);
          surfaceGradient *= ${mobile ? "0.14" : "0.22"} * (1.0 - wet * 0.65);
          surfaceGradient.x += cos(pool.x * 3.1 + pool.y * 1.7 + surfaceTime * 1.2) * 0.012 * wet;
          surfaceGradient.z += sin(pool.y * 2.7 - pool.x * 1.3 + surfaceTime * 0.9) * 0.012 * wet;
          surfaceGradient -= surfaceN * dot(surfaceGradient, surfaceN);
          normal = normalize(normal + mat3(viewMatrix) * surfaceGradient * detailFade);`);
    };
    material.customProgramCacheKey = () => `arena-surface-v1-${mobile ? "mobile" : "desktop"}`;
    material.needsUpdate = true;
  }

  reset() { this.motion = new WeakMap(); this.impacts = new WeakMap(); this.budget.reset(); }

  update(dt) {
    this.time.value += dt;
    this.budget.update(dt);
    const p = this.game.player;
    if (!(dt > 0) || !p) return;
    const ch = p.ch;
    if (!p.alive || !ch.root.visible || !ch.model.visible || this.game.state !== "fight") {
      this.motion.delete(ch); return;
    }
    let m = this.motion.get(ch);
    if (!m) {
      this.motion.set(ch, { pos: ch.position.clone(), direction: new THREE.Vector3(), speed: 0, peak: 0, distance: 0, stamp: null });
      return;
    }
    const dx = ch.position.x - m.pos.x, dz = ch.position.z - m.pos.z, distance = Math.hypot(dx, dz);
    m.pos.copy(ch.position);
    if (distance > Math.max(3, dt * 35)) { this.motion.delete(ch); return; } // teleport/restart
    const speed = distance / dt;
    if (distance > 0.001) m.direction.set(dx / distance, 0, dz / distance);
    const rolling = p.state === "action" && ["dodge", "perfectDodge"].includes(p.action?.kind);
    const free = p.state === "move" || p.state === "idle";
    if (rolling) {
      if (m.stamp !== ch.cur?.stamp) { m.distance = 0; m.stamp = ch.cur?.stamp; }
      m.distance += distance;
      const spacing = this.mobile ? 0.95 : 0.65;
      if (p.ctl.grounded && m.distance >= spacing) {
        m.distance %= spacing;
        const floor = this.floorAt(ch.position);
        if (floor) this.contact(floor, "roll", 1, m.direction);
      }
    } else {
      m.distance = 0;
      if (free && p.ctl.grounded && m.peak > 4 && m.speed >= 1.5 && speed < 1.5) {
        const floor = this.floorAt(ch.position);
        if (floor) this.contact(floor, "brake", 1, m.direction);
        m.peak = 0;
      }
    }
    m.peak = free ? Math.max(speed, m.peak - dt * 2) : 0;
    m.speed = speed;
  }

  floorAt(p, reach = 0.65) {
    const floor = this.game.world.groundAt(p.x, p.z, p.y + 0.2, reach);
    return floor && floor.normal.y >= 0.65 ? floor : null;
  }

  // Same footprint as the material shader, used only after confirming a nearby floor hit.
  wetnessAt(point, up = 1) {
    if (this.game.bloodPool?.surfaceAt(point) != null) return up > 0.65 ? 1 : 0;
    const p = this.center, x = point.x - p.x, z = point.z - p.z;
    const smooth = THREE.MathUtils.smoothstep;
    const patches = 0.5 + 0.25 * Math.sin(x * 0.63 + Math.sin(z * 0.41)) + 0.25 * Math.sin(z * 0.77 - x * 0.21);
    return (1 - smooth(Math.hypot(x, z), this.radius * 0.72, this.radius)) *
      (1 - smooth(Math.abs(point.y - p.y), 0.16, 0.60)) * smooth(up, 0.65, 0.95) * smooth(patches, 0.38, 0.72);
  }

  footstep(ch, bone) {
    if (!ch.model.visible || !ch.root.visible || !ch.bonePos(bone, _foot)) return;
    const floor = this.floorAt(_foot, Math.max(0.65, (ch.anims.height || 2) * 0.15));
    if (floor) this.contact(floor, "step", ch === this.game.boss.ch ? 1.5 : 0.65);
  }

  /** Authored weapon-to-ground contact only; never create rubble at an airborne enemy hit. */
  impact(ch, floor, level = 0) {
    if (!floor || floor.normal.y < 0.65) return false;
    if (this.impacts.get(ch) === ch.cur?.stamp) return true;
    this.impacts.set(ch, ch.cur?.stamp);
    this.contact(floor, "impact", 1 + Math.min(4, Math.max(0, level)) * 0.18);
    return true;
  }

  contact(floor, kind, scale, direction = null) {
    const p = floor.point.clone(), L = this.game.vfx.layers, B = this.budget;
    const waterHeight = this.game.bloodPool?.surfaceAt(p);
    if (waterHeight != null) {
      this.game.bloodPool.disturb(p, kind === "impact" ? 1 : kind === "step" ? 0.3 : 0.6);
      p.y = waterHeight;
    }
    const impact = kind === "impact", step = kind === "step";
    const dx = direction?.x || 0, dz = direction?.z || 0;
    const wet = waterHeight != null || this.wetnessAt(p, floor.normal.y) >= 0.45;
    if (wet) {
      B.spawn(L.ring, p.x, p.y + 0.035, p.z, 0, 0, 0,
        { size: [0.18 * scale, (impact ? 3.0 : 1.3) * scale], life: impact ? 0.65 : 0.5,
          color: [0.24, 0.09, 0.07], alpha: impact ? 0.5 : 0.38 });
      B.spawn(L.splash, p.x, p.y + 0.04, p.z, dx * 0.4, 0.3, dz * 0.4,
        { size: [0.15 * scale, (impact ? 1.1 : 0.5) * scale], life: 0.25, color: [0.3, 0.08, 0.06], alpha: 0.4 });
      if (!step) for (let i = 0, n = this.mobile ? 2 : impact ? 7 : 4; i < n; i++) {
        const a = Math.random() * Math.PI * 2, speed = impact ? 2.3 * scale : 0.7;
        B.spawn(L.liquid, p.x, p.y + 0.06, p.z, Math.cos(a) * speed + dx, 0.7 + Math.random(), Math.sin(a) * speed + dz,
          { size: [0.12 * scale, 0.28 * scale], life: 0.32, color: [0.3, 0.06, 0.04], alpha: 0.55, gravity: 12, frames: 64 });
      }
      return;
    }
    const count = step ? 1 : this.mobile ? 2 : impact ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, spread = impact ? 0.9 : 0.16;
      B.spawn(L.dust8 || L.smoke, p.x + Math.cos(angle) * spread, p.y + 0.08, p.z + Math.sin(angle) * spread,
        dx * 0.7 + Math.cos(angle) * spread, 0.12, dz * 0.7 + Math.sin(angle) * spread,
        { size: [(impact ? 0.45 : 0.16) * scale, (impact ? 1.8 : step ? 0.55 : 0.95) * scale],
          life: impact ? 0.6 : 0.36, color: [0.48, 0.40, 0.31], alpha: step ? 0.12 : 0.22,
          drag: 2, frames: 64, rot: angle, rotSpeed: 0.3 });
    }
    if (impact) for (let i = 0, n = this.mobile ? 4 : 8; i < n; i++) {
      const a = Math.random() * Math.PI * 2, speed = (1 + Math.random() * 2) * scale;
      B.spawn(L.debris, p.x, p.y + 0.1, p.z, Math.cos(a) * speed, 1.8 + Math.random() * 2, Math.sin(a) * speed,
        { size: [0.08 * scale, 0.05 * scale], life: 0.45, color: [0.46, 0.39, 0.3],
          gravity: 18, frame: Math.floor(Math.random() * 16), rotSpeed: (Math.random() - 0.5) * 10 });
    }
  }
}
