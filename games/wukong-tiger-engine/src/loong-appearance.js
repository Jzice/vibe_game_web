// 小黄龙 (Unit_player_psd_long) appearance that psd_long.glb does not carry (extract/hair/build_hair.py):
// - CharacterMesh0 overrides material slot 2 with MF_LYS_DuLongShouLing_01_Body1: the enemy body material plus an
//   ML_OpacityMask layer blended by T_LYS_DuLongShouLing_01_weiba_M (MLB_OpacityMask_Multipy_Texture, BLEND_Masked,
//   OpacityMaskClipValue 0.3333). The mask is black over the tails' UV band, so the transformed player has no tails;
//   without it the three weiba_* chains render as straight rods in their reference pose.
// - The unit's six TressFXComponents (hair, topknot strands, back hair, beard, long whiskers): strands drawn as
//   camera-facing ribbons at least `minPx` pixels wide, coloured root -> tip from M_lys_dulongshouling_01_main_hair's
//   RootColorTex / TipColorTex (sampled per strand by the bake) and thinning to nothing over TipTransparentLength.
//   Every strand is rooted on `head` (its TressFX bone map). Groups with a HairPhysicsAsset hang under TressFX
//   simulation in the game; here their points blend from `head` towards `spine_03` along the strand, so long hair
//   follows the upper back instead of swinging rigidly with the head [INFERENCE: no simulation].
import * as THREE from "three";

const MAGIC = 0x31484b57; // "WKH1"
const FOLLOW_BONE = "spine_03";
const MOBILE_STRIDE = { HAIR_main: 3, HAIR_back: 2, HAIR_beard: 2, HAIR_main_noise: 2, HAIR_main_noise_reduce: 2 };

/** psd_long.hair.bin -> {header, groups: [{...header group, positions: Float32Array(strands * points * 3) (model space,
 * m), colors: Uint8Array(strands * 6) (root sRGB, tip sRGB)}]} */
export function parseHair(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 8 || dv.getUint32(0, true) !== MAGIC) throw new Error("hair.bin: not WKH1");
  const n = dv.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n)));
  const base = 8 + n;
  const groups = header.groups.map((g) => {
    const S = g.strands, K = g.points, q = g.quantum, [ox, oy, oz] = g.origin;
    const roots = base + g.offset, deltas = roots + S * 6, colors = deltas + S * (K - 1) * 3;
    if (colors + S * 6 > bytes.byteLength) throw new Error(`hair.bin: ${g.name} truncated`);
    const positions = new Float32Array(S * K * 3);
    for (let s = 0, o = 0; s < S; s++) {
      let x = dv.getInt16(roots + s * 6, true), y = dv.getInt16(roots + s * 6 + 2, true), z = dv.getInt16(roots + s * 6 + 4, true);
      for (let k = 0; k < K; k++, o += 3) {
        if (k > 0) {
          const d = deltas + (s * (K - 1) + k - 1) * 3;
          x += dv.getInt8(d); y += dv.getInt8(d + 1); z += dv.getInt8(d + 2);
        }
        positions[o] = ox + x * q; positions[o + 1] = oy + y * q; positions[o + 2] = oz + z * q;
      }
    }
    return { ...g, positions, colors: bytes.slice(colors, colors + S * 6) };
  });
  return { header, groups };
}

/** half-width profile along the strand (u = 0 root .. 1 tip): full, then down to 0 over the tip length */
export const strandTaper = (u, tipLength) => (u <= 1 - tipLength ? 1 : Math.max(0, (1 - u) / tipLength));

/** weight of FOLLOW_BONE at u for a simulated group: the root stays on the head [INFERENCE] */
export const followWeight = (u) => 0.85 * THREE.MathUtils.smoothstep(u, 0.1, 1);

const _c = new THREE.Color();

/** ribbon geometry: two vertices per strand point (side -1 / +1), quads between consecutive points */
export function hairGeometry(parsed, { mobile = false } = {}) {
  const tip = parsed.header.material?.tipTransparentLength ?? 0.3;
  const picked = parsed.groups.map((g) => ({ g, stride: mobile ? MOBILE_STRIDE[g.name] ?? 1 : 1 }));
  let verts = 0, tris = 0;
  for (const { g, stride } of picked) {
    const S = Math.ceil(g.strands / stride);
    verts += S * g.points * 2; tris += S * (g.points - 1) * 2;
  }
  const pos = new Float32Array(verts * 3), dir = new Int8Array(verts * 3), width = new Int8Array(verts);
  const color = new Uint8Array(verts * 3), skinIndex = new Uint8Array(verts * 4), skinWeight = new Uint8Array(verts * 4);
  const index = new Uint32Array(tris * 3);
  let v = 0, t = 0;
  const col = new THREE.Vector3(), root = new THREE.Vector3(), tipC = new THREE.Vector3();
  for (const { g, stride } of picked) {
    const K = g.points, P = g.positions;
    for (let s = 0; s < g.strands; s += stride) {
      const p0 = s * K * 3;
      _c.setRGB(g.colors[s * 6] / 255, g.colors[s * 6 + 1] / 255, g.colors[s * 6 + 2] / 255, THREE.SRGBColorSpace); root.set(_c.r, _c.g, _c.b);
      _c.setRGB(g.colors[s * 6 + 3] / 255, g.colors[s * 6 + 4] / 255, g.colors[s * 6 + 5] / 255, THREE.SRGBColorSpace); tipC.set(_c.r, _c.g, _c.b);
      for (let k = 0; k < K; k++) {
        const u = k / (K - 1), a = p0 + Math.max(0, k - 1) * 3, b = p0 + Math.min(K - 1, k + 1) * 3;
        let dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2];
        const len = Math.hypot(dx, dy, dz) || 1; dx /= len; dy /= len; dz /= len;
        const w = strandTaper(u, tip), f = g.simulated ? followWeight(u) : 0;
        col.copy(root).lerp(tipC, u);
        for (let side = -1; side <= 1; side += 2, v++) {
          pos[v * 3] = P[p0 + k * 3]; pos[v * 3 + 1] = P[p0 + k * 3 + 1]; pos[v * 3 + 2] = P[p0 + k * 3 + 2];
          dir[v * 3] = Math.round(dx * 127); dir[v * 3 + 1] = Math.round(dy * 127); dir[v * 3 + 2] = Math.round(dz * 127);
          width[v] = Math.round(side * w * 127);
          color[v * 3] = Math.round(col.x * 255); color[v * 3 + 1] = Math.round(col.y * 255); color[v * 3 + 2] = Math.round(col.z * 255);
          skinIndex[v * 4 + 1] = 1;
          skinWeight[v * 4] = Math.round((1 - f) * 255); skinWeight[v * 4 + 1] = 255 - skinWeight[v * 4];
        }
        if (k < K - 1) {
          const l0 = v - 2, r0 = v - 1, l1 = v, r1 = v + 1; // faces the camera: (side x strand) points at the eye
          index.set([l0, r0, l1, r0, r1, l1], t); t += 6;
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("hairDir", new THREE.BufferAttribute(dir, 3, true));
  geo.setAttribute("hairWidth", new THREE.BufferAttribute(width, 1, true));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3, true));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4, true));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

/** MeshStandardMaterial whose vertex stage widens each strand point sideways (view space) into a ribbon */
function hairMaterial(parsed, center) {
  const M = parsed.header.material || {};
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: M.roughness ?? 0.4, metalness: 0, envMapIntensity: 0.85 });
  mat.name = "M_lys_dulongshouling_01_main_hair (TressFX strands)";
  const uniforms = {
    hairCenter: { value: center },
    hairRadius: { value: (M.fiberRadiusCm ?? 0.05) * 0.01 * (parsed.header.scale ?? 1) },
    hairMinPx: { value: 1 },
    hairViewport: { value: 720 },
  };
  mat.userData.hair = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec3 hairDir; attribute float hairWidth;
        uniform vec3 hairCenter; uniform float hairRadius, hairMinPx, hairViewport;`)
      // shading normal: away from the head, made perpendicular to the strand below
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(position - hairCenter); vec3 hairT = hairDir;")
      .replace("#include <skinnormal_vertex>", `#include <skinnormal_vertex>
        #ifdef USE_SKINNING
          hairT = (skinMatrix * vec4(hairT, 0.0)).xyz;
        #endif`)
      .replace("#include <defaultnormal_vertex>", `#include <defaultnormal_vertex>
        vec3 hairTV = normalize(mat3(modelViewMatrix) * hairT);
        transformedNormal = normalize(transformedNormal - dot(transformedNormal, hairTV) * hairTV + 1e-3 * hairTV);`)
      .replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        vec3 hairSide = cross(hairTV, normalize(-mvPosition.xyz));
        float hairLen = length(hairSide);
        hairSide = hairLen > 1e-4 ? hairSide / hairLen : vec3(1.0, 0.0, 0.0);
        float hairPx = -mvPosition.z * 2.0 / (projectionMatrix[1][1] * hairViewport); // world size of one pixel
        mvPosition.xyz += hairSide * hairWidth * max(hairRadius, 0.5 * hairMinPx * hairPx);
        gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => "tressfx-strands-v1";
  return mat;
}

const _size = new THREE.Vector2(), _inv = new THREE.Matrix4();

/** strand mesh skinned to `head` (+ FOLLOW_BONE) of ch; positions are model space, so the bind inverses are the bones'
 * model-space rest matrices (read now: the model has not been animated yet) */
export function addHair(ch, parsed, { mobile = false } = {}) {
  const head = ch.bone(parsed.header.bone || "head"), follow = ch.bone(FOLLOW_BONE);
  if (!head || !follow) throw new Error("hair: bones missing");
  const model = ch.model;
  model.updateMatrixWorld(true);
  _inv.copy(model.matrixWorld).invert();
  const inverses = [head, follow].map((b) => new THREE.Matrix4().multiplyMatrices(_inv, b.matrixWorld).invert());
  const main = parsed.groups.find((g) => g.name === "HAIR_main") || parsed.groups[0];
  const center = new THREE.Vector3(), p = main.positions;
  for (let s = 0; s < main.strands; s++) center.x += p[s * main.points * 3], center.y += p[s * main.points * 3 + 1], center.z += p[s * main.points * 3 + 2];
  center.divideScalar(main.strands); // centroid of the scalp roots: inside the head
  const mesh = new THREE.SkinnedMesh(hairGeometry(parsed, { mobile }), hairMaterial(parsed, center));
  mesh.name = "tressfx-hair";
  mesh.bind(new THREE.Skeleton([head, follow], inverses), new THREE.Matrix4());
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
  const u = mesh.material.userData.hair;
  mesh.onBeforeRender = (renderer) => { u.hairViewport.value = renderer.getDrawingBufferSize(_size).y; };
  model.add(mesh);
  return mesh;
}

/** Body1's opacity mask on the body material: alpha = mask (the body texture has no alpha), clipped at 0.3333. The
 * optimized glb stores quantized UVs that the body's maps rescale (KHR_texture_transform): the mask takes the same
 * transform as the base colour map. */
export function maskTails(ch, bitmap) {
  const done = new Set();
  ch.model.traverse((o) => {
    if (!o.isMesh || !/^MF_LYS_DuLongShouLing_01_Body$/.test(o.material?.name) || done.has(o.material)) return;
    done.add(o.material);
    const m = o.material, map = m.map, tex = new THREE.Texture(bitmap);
    tex.flipY = false; // glTF UV convention, like the body's own maps
    tex.colorSpace = THREE.NoColorSpace;
    if (map) {
      tex.channel = map.channel; tex.offset.copy(map.offset); tex.repeat.copy(map.repeat);
      tex.center.copy(map.center); tex.rotation = map.rotation;
      tex.matrixAutoUpdate = map.matrixAutoUpdate; tex.matrix.copy(map.matrix);
    }
    tex.needsUpdate = true;
    m.alphaMap = tex; m.alphaTest = 0.3333; m.needsUpdate = true;
  });
  return done.size;
}

/** ML_Emissive_JGB_Inst spear lightning flow overlay on MF_LYS_DuLongShouLing_01_Weapon (graded by 气势 level 1..3) */
export function patchSpearFlow(ch) {
  const U = {
    uSpearFlow: { value: 0 },
    uSpearTime: { value: 0 },
    uSpearColor: { value: new THREE.Color(1.3, 2.5, 3.6) },
  };
  ch.userData = ch.userData || {};
  ch.userData.spearFlow = U;
  const done = new Set();
  ch.model.traverse((o) => {
    if (!o.isMesh || !o.material || !/Weapon/i.test(o.material.name || "") || done.has(o.material)) return;
    done.add(o.material);
    const m = o.material, prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (sh, r) => {
      prev?.call(m, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vSpearLocal;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpearLocal = position;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uSpearFlow, uSpearTime;\nuniform vec3 uSpearColor;\nvarying vec3 vSpearLocal;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          if (uSpearFlow > 0.001) {
            float along = vSpearLocal.y * 5.5 + vSpearLocal.z * 5.5;
            float w1 = sin(along - uSpearTime * 9.0) * 0.5 + 0.5;
            float w2 = sin(along * 2.7 + uSpearTime * 14.5 + vSpearLocal.x * 18.0) * 0.5 + 0.5;
            float arcBand = pow(w1 * w2, 2.4) * 1.8 + 0.18 * w1;
            totalEmissiveRadiance += uSpearColor * (uSpearFlow * arcBand);
          }`);
    };
    m.customProgramCacheKey = () => (prevKey ? prevKey() : "") + "+loong-spear-flow";
    m.needsUpdate = true;
  });
  return U;
}

/** Body1 tail mask + TressFX hair + spear lightning flow on the 小黄龙 form */
export function dressLoong(ch, files, { mobile = false } = {}) {
  maskTails(ch, files.formTailMask);
  patchSpearFlow(ch);
  return addHair(ch, parseHair(files.formHair), { mobile });
}
