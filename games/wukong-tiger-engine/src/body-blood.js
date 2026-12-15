// Persistent blood on the tiger's body where the staff lands on flesh (fur + skin). Browser addition: no exported
// asset drives body wounds for this fight [INFERENCE], so sizes, colours and ageing are tuned by eye.
// Stains live in skin space (the rig's bind pose, bindMatrix * position) instead of on a bone: the hit picks the nearest
// CPU-skinned body vertex (blended bone matrices, so the stain sits on the real deformed surface, not on a bone axis),
// stores that vertex's bind position/normal, and the vertex shader passes bind-space position/normal per fragment.
// Stains therefore ride every bone blend exactly, never smear onto a limb swinging through them, and need no per-frame
// CPU work beyond a clock uniform and the short grow-in of new stains.
import * as THREE from "three";

const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _t = new THREE.Matrix4();
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _att = new THREE.Vector3();

// per-fragment cost: one cheap reach pass over the active stains; fragments near a stain pay one 3D value noise
// (desktop: two octaves + rim droplets) and one full pass (spot + taper drip + facing) per stain
const FRAG_PARS = /* glsl */ `
uniform vec4 uTbA[TB_MAX]; // bind-space centre, radius
uniform vec4 uTbB[TB_MAX]; // bind-space surface normal, birth time (s)
uniform vec4 uTbC[TB_MAX]; // bind-space drip vector (direction * current length), amount 0..1
uniform int uTbCount;
uniform float uTbTime, uTbUnit; // clock (s); metres per bind-space unit (the rig positions are quantized)
varying vec3 vTbPos, vTbNrm;
// stone.js declares a local rockWeight (stone skin / arm petrification) before this code runs; that local hides this
// global, so the blood fades under rock in any hook install order and reads 0 on materials without the rock layer
float rockWeight = 0.0;
float tbHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float tbNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(tbHash(i), tbHash(i + vec3(1, 0, 0)), f.x), mix(tbHash(i + vec3(0, 1, 0)), tbHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(tbHash(i + vec3(0, 0, 1)), tbHash(i + vec3(1, 0, 1)), f.x), mix(tbHash(i + vec3(0, 1, 1)), tbHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;

// after the albedo (map, stone rock layer, fur body-tint): mask, thickness and wetness of the strongest stain
const FRAG_ALBEDO = /* glsl */ `
float tbMask = 0.0, tbThick = 0.0, tbWet = 0.0;
if (uTbCount > 0) {
  bool tbNear = false;
  for (int i = 0; i < TB_MAX; i++) {
    if (i >= uTbCount) break;
    vec3 d = vTbPos - uTbA[i].xyz; float R = uTbA[i].w * 3.2 + length(uTbC[i].xyz);
    if (dot(d, d) < R * R) { tbNear = true; break; }
  }
  if (tbNear) {
    vec3 nb = normalize(vTbNrm);
    vec3 pm = vTbPos * uTbUnit;
#ifdef TB_CHEAP
    float n = tbNoise(pm * 18.0), n2 = 0.0;
#else
    float n2 = tbNoise(pm * 47.0), n = tbNoise(pm * 15.0) * 0.68 + n2 * 0.32;
#endif
    for (int i = 0; i < TB_MAX; i++) {
      if (i >= uTbCount) break;
      vec4 A = uTbA[i], B = uTbB[i], C = uTbC[i];
      vec3 d = vTbPos - A.xyz;
      // short projector along the struck surface normal: fur cards standing up to ~3 radii above the skin take the
      // stain of the skin below them (distance measured in the tangent plane)
      float h = dot(d, B.xyz);
      d -= B.xyz * h;
      float r0 = length(d) / A.w;
      float q = r0 + (n - 0.5) * 1.1;                          // noise-broken, lobed rim
      float m = smoothstep(1.0, 0.9, q);
#ifndef TB_CHEAP
      m = max(m, smoothstep(0.78, 0.84, n2) * step(1.0, q) * smoothstep(1.8, 1.25, r0)); // flung droplets past the rim
#endif
      float dl = dot(C.xyz, C.xyz), th = clamp((1.0 - q) * 1.6, 0.0, 1.0) * (0.6 + 0.4 * C.w);
      if (dl > 1e-6) { // drip: tapering streak from the centre along the (bind-space) downhill direction at impact
        float k = clamp(dot(d, C.xyz) / dl, 0.0, 1.0);
        float w = A.w * mix(0.3, 0.07, k) * (0.7 + 0.6 * n);
        float s = smoothstep(1.0, 0.75, length(d - C.xyz * k) / w) * smoothstep(1.0, 0.9, k + n * 0.3);
        m = max(m, s); th = max(th, s * (0.75 - 0.4 * k)); // a running drip is a thick bead, thinning towards its tip
      }
      m *= smoothstep(-0.1, 0.4, dot(nb, B.xyz)) * smoothstep(3.0, 1.8, abs(h) / A.w); // struck side, near the skin
      float wet = 1.0 - smoothstep(2.0, 55.0, uTbTime - B.w);
      tbMask = max(tbMask, m); tbThick = max(tbThick, m * th); tbWet = max(tbWet, m * wet);
    }
    tbWet = tbMask > 0.0 ? tbWet / max(tbMask, 1e-3) : 0.0;
    tbMask *= 1.0 - clamp(rockWeight, 0.0, 1.0);
    // translucent film: thin blood keeps the fur/skin red channel and absorbs green/blue (hue shift from the orange fur
    // to crimson), thick blood replaces the albedo; fresh = saturated crimson, dried = darker, browner, less saturated
    vec3 fresh = mix(vec3(0.34, 0.012, 0.014), vec3(0.16, 0.004, 0.005), smoothstep(0.35, 0.9, tbThick));
    vec3 dried = mix(vec3(0.085, 0.02, 0.011), vec3(0.04, 0.01, 0.006), smoothstep(0.35, 0.9, tbThick));
    vec3 film = diffuseColor.rgb * mix(vec3(0.5, 0.1, 0.085), vec3(0.95, 0.13, 0.11), tbWet);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(film, mix(dried, fresh, tbWet), smoothstep(0.05, 0.45, tbThick)), tbMask);
  }
}
`;

// after every roughness/metalness edit (stone clamps roughness to >= 0.32): wet blood is glossy, dried blood satin
const FRAG_ROUGH = /* glsl */ `
if (tbMask > 0.0) {
  roughnessFactor = mix(roughnessFactor, mix(0.72, 0.22, tbWet), tbMask * (0.55 + 0.45 * smoothstep(0.0, 0.4, tbThick)));
  metalnessFactor *= 1.0 - tbMask;
}
`;

// after every normal edit (normal map, stone normals, fur grooming): the liquid film fills the fur/skin relief
const FRAG_NORMAL = /* glsl */ `
if (tbMask > 0.0) normal = normalize(mix(normal, nonPerturbedNormal, tbMask * tbWet * 0.7));
`;

// liquid film reflectance (water/plasma IOR ~1.33-1.35 -> F0 ~0.02); keeps the gloss from greying the red at normal
// incidence while the Fresnel rim (F90 = 1) still reads wet
const FRAG_SPEC = /* glsl */ `
material.specularColor = mix(material.specularColor, vec3(0.02), tbMask);
material.specularColorBlended = mix(material.specularColorBlended, vec3(0.02), tbMask);
`;

const VERT = /* glsl */ `
#ifdef USE_SKINNING
vTbPos = (bindMatrix * vec4(position, 1.0)).xyz; vTbNrm = mat3(bindMatrix) * normal;
#else
vTbPos = position; vTbNrm = normal;
#endif
`;

const GROW = 0.3, DRIP_TIME = 1.6, MERGE = 0.8;

export class BodyBlood {
  constructor(game, ch, { max = 16 } = {}) {
    this.game = game; this.ch = ch; this.max = max;
    this.mobile = !!game.r?.mobile;
    this.t = 0; this.count = 0;
    this.stains = Array.from({ length: max }, () => ({
      c: new THREE.Vector3(), n: new THREE.Vector3(), drip: new THREE.Vector3(),
      r: 0, rGoal: 0, len: 0, lenGoal: 0, amount: 0, birth: 0, sample: -1, // sample: picked body sample (debug/QA)
    }));
    this.U = {
      uTbA: { value: Array.from({ length: max }, () => new THREE.Vector4()) },
      uTbB: { value: Array.from({ length: max }, () => new THREE.Vector4()) },
      uTbC: { value: Array.from({ length: max }, () => new THREE.Vector4()) },
      uTbCount: { value: 0 }, uTbTime: { value: 0 }, uTbUnit: { value: 1 },
    };
    let body = null;
    const mats = new Set();
    ch.model.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m?.isMeshStandardMaterial) continue;
        // MF_HFM_HuXianFeng_Yi_Body skin + M_hfm_huxianfeng_yi_hair_headcards fur; eyes/teeth, mouth and weapon excluded
        if (/_Body$/i.test(m.name)) { body ||= o; mats.add(m); } else if (/hair|fur/i.test(m.name)) mats.add(m);
      }
    });
    for (const m of mats) this.patch(m);
    this.materials = [...mats].map((m) => m.name);
    if (body?.isSkinnedMesh) this.sample(body);
  }

  /** subsampled skin data of the body mesh: bind-space positions/normals + skin indices/weights */
  sample(mesh) {
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal;
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    const stride = Math.max(1, Math.round(P.count / (this.mobile ? 3000 : 6500)));
    const n = Math.ceil(P.count / stride);
    this.mesh = mesh; this.ns = n; this.stride = stride;
    this.sp = new Float32Array(n * 3); this.sn = new Float32Array(n * 3);
    this.si = new Uint16Array(n * 4); this.sw = new Float32Array(n * 4);
    const v4 = new THREE.Vector4();
    for (let i = 0, s = 0; s < n; i += stride, s++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix).toArray(this.sp, s * 3);
      _n.fromBufferAttribute(N, i).transformDirection(mesh.bindMatrix).toArray(this.sn, s * 3);
      v4.fromBufferAttribute(SI, i).toArray(this.si, s * 4);
      v4.fromBufferAttribute(SW, i).toArray(this.sw, s * 4);
    }
    this.bm = new Float32Array(mesh.skeleton.bones.length * 16);
  }

  patch(mat) {
    if (mat.userData.tigerBlood) return;
    mat.userData.tigerBlood = true;
    const U = this.U, defs = `#define TB_MAX ${this.max}\n${this.mobile ? "#define TB_CHEAP\n" : ""}`;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
    mat.onBeforeCompile = (sh, r) => {
      prev?.call(mat, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTbPos, vTbNrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + defs + FRAG_PARS)
        .replace("#include <alphamap_fragment>", FRAG_ALBEDO + "#include <alphamap_fragment>")
        .replace("#include <normal_fragment_begin>", FRAG_ROUGH + "#include <normal_fragment_begin>")
        .replace("#include <clearcoat_normal_fragment_begin>", FRAG_NORMAL + "#include <clearcoat_normal_fragment_begin>")
        .replace("#include <lights_fragment_begin>", FRAG_SPEC + "#include <lights_fragment_begin>");
    };
    mat.customProgramCacheKey = () => (prevKey ? prevKey() : "") + `+tigerblood-${this.max}${this.mobile ? "m" : ""}`;
    mat.needsUpdate = true;
  }

  /** staff contact at worldPoint; strength 0.5 (light) .. 1.5 (heavy / crit) */
  hit(worldPoint, strength = 1) {
    if (!this.mesh || !worldPoint) return null;
    const s = this.pick(worldPoint);
    if (s < 0) return null;
    // bind-space centre/normal of the picked vertex; blended skin matrix -> world->bind direction + scale
    const c = _v.fromArray(this.sp, s * 3), n = _n.fromArray(this.sn, s * 3).normalize();
    const e = _m.elements, bm = this.bm;
    e.fill(0);
    for (let k = 0; k < 4; k++) {
      const w = this.sw[s * 4 + k];
      if (w) for (let j = 0, o = this.si[s * 4 + k] * 16; j < 16; j++) e[j] += w * bm[o + j];
    }
    const scale = Math.max(1e-9, _att.setFromMatrixColumn(_m, 0).length());
    this.U.uTbUnit.value = scale;
    const down = _att.set(0, -1, 0).transformDirection(_mi.copy(_m).invert());
    down.addScaledVector(n, -down.dot(n)); // downhill along the surface at the moment of impact
    const slope = down.length();
    const k = Math.min(1.5, Math.max(0.3, strength));
    const r = (0.055 + 0.07 * k + (k > 1 ? 0.09 * (k - 1) : 0)) / scale;
    // nearby stain on the same side: strengthen/grow/re-wet it instead of stacking
    let best = null, bestD = Infinity;
    for (let i = 0; i < this.count; i++) {
      const st = this.stains[i], d = st.c.distanceTo(c);
      if (d < MERGE * (st.rGoal + r) && st.n.dot(n) > 0.3 && d < bestD) { best = st; bestD = d; }
    }
    if (best) {
      best.c.lerp(c, 0.25);
      best.rGoal = Math.min(0.3 / scale, Math.max(best.rGoal, r) * (1 + 0.1 * k));
      best.amount = Math.min(1, best.amount + 0.25 * k);
      best.birth = this.t;
      if (slope > 0.35) {
        if (best.lenGoal <= 0) best.drip.copy(down).normalize();
        best.lenGoal = Math.min(best.rGoal * 3, best.lenGoal + r * 0.8 * k);
      }
      this.write(this.stains.indexOf(best));
      return best;
    }
    let slot = this.count;
    if (slot >= this.max) { // replace the weakest, driest stain
      let low = Infinity;
      for (let i = 0; i < this.max; i++) {
        const st = this.stains[i], wet = 1 - Math.min(1, (this.t - st.birth) / 55);
        const score = st.amount + 0.6 * wet;
        if (score < low) { low = score; slot = i; }
      }
    } else this.count++;
    const st = this.stains[slot];
    st.c.copy(c); st.n.copy(n); st.sample = s;
    st.drip.copy(down).normalize();
    st.rGoal = r; st.r = r * 0.45;
    // drips only on sloped surfaces and for fuller hits; length ~1.2-2.4 radii
    st.lenGoal = slope > 0.35 && (k >= 0.8 || Math.random() < 0.5) ? r * (1.2 + 0.8 * k) * Math.min(1, slope) : 0;
    st.len = 0;
    st.amount = Math.min(1, 0.45 + 0.4 * k);
    st.birth = this.t;
    this.write(slot);
    this.U.uTbCount.value = this.count;
    return st;
  }

  /** nearest CPU-skinned body sample to p, preferring vertices facing the attacker (the struck side) */
  pick(p) {
    const ch = this.ch, sk = this.mesh.skeleton, bm = this.bm;
    ch.root.updateMatrixWorld(true); // poses advanced by the mixer this step
    for (let b = 0; b < sk.bones.length; b++) _t.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]).toArray(bm, b * 16);
    const att = this.game.player?.ch?.position;
    if (att) _att.set(att.x - p.x, att.y + 1 - p.y, att.z - p.z).normalize(); else _att.set(0, 0, 0);
    const sp = this.sp, sn = this.sn, si = this.si, sw = this.sw;
    let best = -1, bestScore = Infinity;
    for (let s = 0; s < this.ns; s++) {
      const px = sp[s * 3], py = sp[s * 3 + 1], pz = sp[s * 3 + 2];
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw[s * 4 + k];
        if (!w) continue;
        const o = si[s * 4 + k] * 16;
        x += w * (bm[o] * px + bm[o + 4] * py + bm[o + 8] * pz + bm[o + 12]);
        y += w * (bm[o + 1] * px + bm[o + 5] * py + bm[o + 9] * pz + bm[o + 13]);
        z += w * (bm[o + 2] * px + bm[o + 6] * py + bm[o + 10] * pz + bm[o + 14]);
      }
      const d2 = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2;
      if (d2 >= bestScore) continue;
      // facing test only for candidates that could win: back-side vertices count as 1.6x farther
      const nx = sn[s * 3], ny = sn[s * 3 + 1], nz = sn[s * 3 + 2];
      let fx = 0, fy = 0, fz = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw[s * 4 + k];
        if (!w) continue;
        const o = si[s * 4 + k] * 16;
        fx += w * (bm[o] * nx + bm[o + 4] * ny + bm[o + 8] * nz);
        fy += w * (bm[o + 1] * nx + bm[o + 5] * ny + bm[o + 9] * nz);
        fz += w * (bm[o + 2] * nx + bm[o + 6] * ny + bm[o + 10] * nz);
      }
      const score = fx * _att.x + fy * _att.y + fz * _att.z < 0 ? d2 * 2.56 : d2;
      if (score < bestScore) { bestScore = score; best = s; }
    }
    return best;
  }

  write(i) {
    const st = this.stains[i], U = this.U;
    U.uTbA.value[i].set(st.c.x, st.c.y, st.c.z, st.r);
    U.uTbB.value[i].set(st.n.x, st.n.y, st.n.z, st.birth);
    U.uTbC.value[i].set(st.drip.x * st.len, st.drip.y * st.len, st.drip.z * st.len, st.amount);
  }

  update(dt) {
    this.t += dt;
    this.U.uTbTime.value = this.t;
    // grow-in: the splat spreads over GROW s, the drip runs down over DRIP_TIME s
    for (let i = 0; i < this.count; i++) {
      const st = this.stains[i];
      if (st.r >= st.rGoal && st.len >= st.lenGoal) continue;
      st.r = Math.min(st.rGoal, st.r + (st.rGoal * 0.55 / GROW) * dt);
      st.len = Math.min(st.lenGoal, st.len + (Math.max(st.lenGoal, 1e-3) / DRIP_TIME) * dt);
      this.write(i);
    }
  }

  reset() {
    this.count = 0; this.t = 0;
    this.U.uTbCount.value = 0; this.U.uTbTime.value = 0;
  }
}
