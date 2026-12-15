// UE 5 post chain for the HDR frame, ported from ThreeRT (MIT, github.com/meshy-dev/ThreeRT: renderer/src/post.rs,
// renderer/src/live/targets.rs, renderer/shaders/live.wgsl), which ports UE 5.8 TonemapCommon.ush FilmToneMap,
// PostProcessCombineLUTs.usf (gamut expansion, blue correction, LinToLog LUT), histogram eye adaptation
// (PostProcessHistogram), Standard bloom and the cos^4 vignette. Tone curve, bloom, vignette and the histogram's
// percentiles / range / speeds are UE's PostProcessSettings defaults (the level's own post volumes carry no overrides);
// the exposure compensation and limits are the caller's calibration.
//
// Ported portions: Copyright (c) 2026 Meshy LLC, MIT License. Permission is hereby granted, free of charge, to any
// person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software
// without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute,
// sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so,
// subject to the following conditions: The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
// EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE
// AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
// SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";

export const UE_POST = {
  film: { slope: 0.88, toe: 0.55, shoulder: 0.26, blackClip: 0, whiteClip: 0.04 },
  expandGamut: 1, blueCorrection: 0.6,
  // Standard bloom: intensity, size scale, BloomN size (% of the stage width) and tint.
  bloom: { intensity: 0.675, sizeScale: 4, sizes: [0.3, 1, 2, 10, 30, 64], tints: [0.3465, 0.138, 0.1176, 0.066, 0.066, 0.061] },
  vignette: 0.4,
  eyeAdaptation: { lowPercent: 10, highPercent: 90, logMin: -10, logMax: 20, speedUp: 3, speedDown: 1 },
};

// ------------------------------------------------------------------ filmic tone curve (CPU, baked into the LUT)
// HLSL initialisers are row-major; rows are kept as written.
const mul = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
const mm = (...ms) => ms.reduce((a, b) => a.map((row) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j])));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const AP0_XYZ = [[0.9525523959, 0, 0.0000936786], [0.3439664498, 0.7281660966, -0.0721325464], [0, 0, 1.0088251844]];
const XYZ_AP0 = [[1.0498110175, 0, -0.0000974845], [-0.4959030231, 1.3733130458, 0.0982400361], [0, 0, 0.9912520182]];
const AP1_XYZ = [[0.6624541811, 0.1340042065, 0.1561876870], [0.2722287168, 0.6740817658, 0.0536895174], [-0.0055746495, 0.0040607335, 1.0103391003]];
const XYZ_AP1 = [[1.6410233797, -0.3248032942, -0.2364246952], [-0.6636628587, 1.6153315917, 0.0167563477], [0.0117218943, -0.0082844420, 0.9883948585]];
const XYZ_SRGB = [[3.2409699419, -1.5373831776, -0.4986107603], [-0.9692436363, 1.8759675015, 0.0415550574], [0.0556300797, -0.2039769589, 1.0569715142]];
const SRGB_XYZ = [[0.4123907993, 0.3575843394, 0.1804807884], [0.2126390059, 0.7151686788, 0.0721923154], [0.0193308187, 0.1191947798, 0.9505321522]];
const D65_D60 = [[1.0130349146, 0.0061052578, -0.0149709436], [0.0076982301, 0.9981633521, -0.0050320385], [-0.0028413174, 0.0046851567, 0.9245061375]];
const D60_D65 = [[0.9872240087, -0.0061132286, 0.0159532883], [-0.0075983718, 1.0018614847, 0.0053300358], [0.0030725771, -0.0050959615, 1.0816806031]];
const WIDE_XYZ = [[0.5441691, 0.2395926, 0.1666943], [0.2394656, 0.7021530, 0.0583814], [-0.0023439, 0.0361834, 1.0552183]];
const BLUE_AP0 = [[0.9404372683, -0.0183068787, 0.0778696104], [0.0083786969, 0.8286599939, 0.1629613092], [0.0005471261, -0.0008833746, 1.0003362486]];
const BLUE_INV_AP0 = [[1.06318, 0.0233956, -0.0865726], [-0.0106337, 1.20632, -0.19569], [-0.000590887, 0.00105248, 0.999538]];
const SRGB_AP1 = mm(XYZ_AP1, D65_D60, SRGB_XYZ), AP1_SRGB = mm(XYZ_SRGB, D60_D65, AP1_XYZ);
const AP0_AP1 = mm(XYZ_AP1, AP0_XYZ), AP1_AP0 = mm(XYZ_AP0, AP1_XYZ);
const EXPAND = mm(XYZ_AP1, WIDE_XYZ, AP1_SRGB);
const BLUE = mm(AP0_AP1, BLUE_AP0, AP1_AP0), BLUE_INV = mm(AP0_AP1, BLUE_INV_AP0, AP1_AP0);
const AP1_Y = [0.2722287168, 0.6740817658, 0.0536895174];

const { slope: SLOPE, toe: TOE, shoulder: SHOULDER, blackClip: BLACK_CLIP, whiteClip: WHITE_CLIP } = UE_POST.film;
const TOE_SCALE = 1 + BLACK_CLIP - TOE, SHOULDER_SCALE = 1 + WHITE_CLIP - SHOULDER;
const TOE_MATCH = TOE > 0.8 ? (1 - TOE - 0.18) / SLOPE + Math.log10(0.18) : (() => {
  const bt = (0.18 + BLACK_CLIP) / TOE_SCALE - 1;
  return Math.log10(0.18) - 0.5 * Math.log((1 + bt) / (1 - bt)) * (TOE_SCALE / SLOPE);
})();
const STRAIGHT_MATCH = (1 - TOE) / SLOPE - TOE_MATCH;
const SHOULDER_MATCH = SHOULDER / SLOPE - STRAIGHT_MATCH;

function filmCurve(c) {
  const logC = Math.log10(Math.max(c, 1e-10));
  const straight = SLOPE * (logC + STRAIGHT_MATCH);
  const toe = logC >= TOE_MATCH ? straight
    : -BLACK_CLIP + 2 * TOE_SCALE / (1 + Math.exp((-2 * SLOPE / TOE_SCALE) * (logC - TOE_MATCH)));
  const shoulder = logC <= SHOULDER_MATCH ? straight
    : 1 + WHITE_CLIP - 2 * SHOULDER_SCALE / (1 + Math.exp((2 * SLOPE / SHOULDER_SCALE) * (logC - SHOULDER_MATCH)));
  let t = Math.min(1, Math.max(0, (logC - TOE_MATCH) / (SHOULDER_MATCH - TOE_MATCH)));
  if (SHOULDER_MATCH < TOE_MATCH) t = 1 - t;
  t = (3 - 2 * t) * t * t;
  return toe + (shoulder - toe) * t;
}

/** FilmToneMap on AP1: ACES RRT glow and red modifier, the film curve, then 0.93 saturation. */
function filmToneMap(ap1) {
  let ap0 = mul(AP1_AP0, ap1);
  const mx = Math.max(...ap0), mn = Math.min(...ap0);
  const sat = (Math.max(mx, 1e-10) - Math.max(mn, 1e-10)) / Math.max(mx, 1e-2);
  const [r, g, b] = ap0;
  const yc = (b + g + r + 1.75 * Math.sqrt(Math.max(0, b * (b - g) + g * (g - r) + r * (r - b)))) / 3;
  const x = (sat - 0.4) / 0.2, st = Math.max(0, 1 - Math.abs(0.5 * x));
  const s = 0.5 * (1 + (x < 0 ? -1 : 1) * (1 - st * st));
  const gain = 0.05 * s;
  const glow = 1 + (yc <= 2 / 3 * 0.08 ? gain : yc >= 2 * 0.08 ? 0 : gain * (0.08 / yc - 0.5));
  ap0 = ap0.map((v) => v * glow);
  let hue = ap0[0] === ap0[1] && ap0[1] === ap0[2] ? 0
    : 180 / Math.PI * Math.atan2(Math.sqrt(3) * (ap0[1] - ap0[2]), 2 * ap0[0] - ap0[1] - ap0[2]);
  if (hue < 0) hue += 360;
  if (hue > 180) hue -= 360; // centred on 0 (red)
  const hw = smoothstep(0, 1, 1 - Math.abs(2 * hue / 135)) ** 2;
  ap0[0] += hw * sat * (0.03 - ap0[0]) * (1 - 0.82);
  let wc = mul(AP0_AP1, ap0).map((v) => Math.max(v, 0));
  wc = lerp3([dot(wc, AP1_Y), dot(wc, AP1_Y), dot(wc, AP1_Y)], wc, 0.96);
  const tone = wc.map(filmCurve), y = dot(tone, AP1_Y);
  return lerp3([y, y, y], tone, 0.93).map((v) => Math.max(v, 0));
}

/** Exposed linear sRGB scene colour -> display-referred linear sRGB (before the sRGB OETF), neutral grading. */
export function ueFilmic(linear) {
  let ap1 = mul(SRGB_AP1, linear).map((v) => Math.max(v, 0));
  const luma = dot(ap1, AP1_Y);
  if (luma > 0) {
    const cd = ap1.reduce((a, v) => a + (v / luma - 1) ** 2, 0);
    const amount = (1 - 2 ** (-4 * cd)) * (1 - 2 ** (-4 * UE_POST.expandGamut * luma * luma));
    ap1 = lerp3(ap1, mul(EXPAND, ap1), amount);
  }
  ap1 = lerp3(ap1, mul(BLUE, ap1), UE_POST.blueCorrection);
  ap1 = filmToneMap(ap1);
  ap1 = lerp3(ap1, mul(BLUE_INV, ap1), UE_POST.blueCorrection);
  return mul(AP1_SRGB, ap1).map((v) => Math.max(v, 0));
}

const LUT_SIZE = 32, LOG_OFFSET = 0.0026883;
const srgbEncode = (c) => (c < 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** UE CombineLUTs: 32^3 LUT over LinToLog-encoded input, storing display sRGB (half floats keep the dark end smooth). */
export function filmicLut() {
  const n = LUT_SIZE, data = new Uint16Array(n * n * n * 4);
  const enc = (k) => Math.max(2 ** ((k / (n - 1) - 444 / 1023) * 14) * 0.18 - LOG_OFFSET, 0);
  const one = THREE.DataUtils.toHalfFloat(1);
  let i = 0;
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) {
    for (const c of ueFilmic([enc(r), enc(g), enc(b)])) data[i++] = THREE.DataUtils.toHalfFloat(srgbEncode(Math.min(c, 1)));
    data[i++] = one;
  }
  const texture = new THREE.Data3DTexture(data, n, n, n);
  texture.type = THREE.HalfFloatType;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

// ------------------------------------------------------------------ GPU passes
const VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const pass = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false,
}));
// Non-finite (NaN / Inf) colours read as black. The test is on the exponent bits: compilers may fold isnan()/isinf()
// away under fast-math (ANGLE's D3D backend did).
const FINITE_GLSL = `
  vec3 finiteOr0(vec3 c) { return any(equal(floatBitsToUint(c) & 0x7f800000u, uvec3(0x7f800000u))) ? vec3(0.0) : c; }`;

/** Standard bloom, eye adaptation, FilmToneMap through the LUT, vignette, FXAA. Bloom stage k blurs level max(k - 1, 0)
 * of a 1/4 .. 1/64 chain; the six stage sums accumulate from the widest kernel up (ThreeRT live path). The histogram
 * meters the coarsest chain level of at most 2048 texels. exposure: { compensation (EV), min, max (exposure scale
 * limits), fixed (the scale used where float targets are missing and the adapted value cannot be stored) }. */
export class UePost {
  constructor(renderer, { exposure, type = THREE.HalfFloatType }) {
    this.renderer = renderer;
    const target = () => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, stencilBuffer: false });
    this.levels = Array.from({ length: 5 }, target);
    this.scratch = Array.from({ length: 5 }, target);
    this.stages = Array.from({ length: 6 }, target);
    this.ldr = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
    this.lut = filmicLut();
    this.width = 0; this.height = 0;
    this.radii = new Float32Array(6);
    this.adaptive = type !== THREE.UnsignedByteType;
    this.adapt = this.adaptive ? [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, stencilBuffer: false })) : [];
    this.current = 0; this.snap = true; this.last = null; this.meterLevel = 4;
    const ea = UE_POST.eyeAdaptation, f = (x) => Number(x).toFixed(4);
    this.meter = pass({ src: { value: null }, prev: { value: null }, dt: { value: 0 }, snap: { value: 1 } }, `
      uniform sampler2D src, prev; uniform float dt, snap; varying vec2 vUv;
      const float LOG_MIN = ${f(ea.logMin)}, LOG_MAX = ${f(ea.logMax)};
      void main() {
        // 64 buckets of log2 luminance (uniform RGB weights), each sample split between its two buckets.
        ivec2 size = textureSize(src, 0);
        float hist[64];
        for (int i = 0; i < 64; i++) hist[i] = 0.0;
        for (int y = 0; y < size.y; y++) for (int x = 0; x < size.x; x++) {
          vec3 c = texelFetch(src, ivec2(x, y), 0).rgb;
          float b = clamp((log2(max((c.r + c.g + c.b) / 3.0, 1e-10)) - LOG_MIN) / (LOG_MAX - LOG_MIN), 0.0, 1.0) * 63.0;
          int b0 = min(int(b), 63);
          float w = b - float(b0);
          hist[b0] += 1.0 - w; hist[min(b0 + 1, 63)] += w;
        }
        // Mean log luminance between the low and high percentiles (UE ComputeAverageLuminanceWithoutOutlier).
        float total = float(size.x * size.y), high = ${f(ea.highPercent / 100)} * total;
        float low = min(${f(ea.lowPercent / 100)} * total, high), sum = 0.0, count = 0.0;
        for (int i = 0; i < 64; i++) {
          float v = hist[i], cut = min(v, low);
          v -= cut; low -= cut; high -= cut;
          v = min(v, high); high -= v;
          sum += v * (LOG_MIN + float(i) / 63.0 * (LOG_MAX - LOG_MIN)); count += v;
        }
        float target = count > 0.0 ? sum / count : log2(0.18);
        // UE ComputeEyeAdaptation: exponential in log space, faster towards a brighter scene.
        float old = texture2D(prev, vec2(0.5)).r, diff = target - old;
        float speed = diff > 0.0 ? ${f(ea.speedUp)} : ${f(ea.speedDown)};
        gl_FragColor = vec4(snap > 0.5 ? target : old + diff * (1.0 - exp2(-dt * speed)), 0.0, 0.0, 1.0);
      }`);
    this.down = pass({ src: { value: null }, texel: { value: new THREE.Vector2() }, wide: { value: 0 } }, `
      uniform sampler2D src; uniform vec2 texel; uniform float wide; varying vec2 vUv;
      ${FINITE_GLSL}
      void main() {
        // Level 0 averages a 4x4 block with four bilinear taps, the others a 2x2 block with one. A non-finite tap is
        // dropped there, so one bad pixel cannot spread over the bloom and the exposure meter.
        vec3 c = wide > 0.5 ? 0.25 * (finiteOr0(texture2D(src, vUv - texel).rgb) + finiteOr0(texture2D(src, vUv + texel).rgb) +
          finiteOr0(texture2D(src, vUv + vec2(texel.x, -texel.y)).rgb) + finiteOr0(texture2D(src, vUv - vec2(texel.x, -texel.y)).rgb))
          : texture2D(src, vUv).rgb;
        gl_FragColor = vec4(c, 1.0);
      }`);
    this.blur = pass({ src: { value: null }, prev: { value: null }, step: { value: new THREE.Vector2() },
      radius: { value: 1 }, tint: { value: 1 }, addPrev: { value: 0 } }, `
      uniform sampler2D src, prev; uniform vec2 step; uniform float radius, tint, addPrev; varying vec2 vUv;
      void main() {
        // UE Compute1DGaussianFilterKernel: exp(-16.7 (x / R)^2), radius at most 31 texels, normalised.
        float r = clamp(radius, 1e-4, 31.0);
        int n = int(min(ceil(r), 31.0));
        vec3 sum = vec3(0.0); float weights = 0.0;
        for (int i = -n; i <= n; i++) {
          float x = float(i) / r, w = exp(-16.7 * x * x);
          sum += texture2D(src, vUv + step * float(i)).rgb * w; weights += w;
        }
        vec3 c = sum / weights * tint;
        if (addPrev > 0.5) c += texture2D(prev, vUv).rgb;
        gl_FragColor = vec4(c, 1.0);
      }`);
    // log2 scale = key - adapted log luminance, key = log2(0.18 * 2^compensation), within [min, max].
    const key = Math.log2(0.18) + exposure.compensation;
    const limits = this.adaptive ? [Math.log2(exposure.min), Math.log2(exposure.max)] : [Math.log2(exposure.fixed), Math.log2(exposure.fixed)];
    this.composite = pass({ scene: { value: null }, bloom: { value: null }, lut: { value: this.lut },
      adapted: { value: this.adapt[0]?.texture ?? null }, meter: { value: new THREE.Vector3(key, ...limits) },
      vignette: { value: new THREE.Vector2() } }, `
      uniform sampler2D scene, bloom, adapted; uniform sampler3D lut; uniform vec3 meter; uniform vec2 vignette;
      varying vec2 vUv;
      ${FINITE_GLSL}
      void main() {
        float logScale = clamp(meter.x - texture2D(adapted, vec2(0.5)).r, meter.y, meter.z);
        vec3 c = (finiteOr0(texture2D(scene, vUv).rgb) + texture2D(bloom, vUv).rgb) * exp2(logScale);
        vec2 p = (vUv * 2.0 - 1.0) * vignette;
        float v = 1.0 / (dot(p, p) + 1.0);
        c *= v * v;
        vec3 logC = clamp(log2(max(c, 0.0) + ${LOG_OFFSET}) / 14.0 - log2(0.18) / 14.0 + 444.0 / 1023.0, 0.0, 1.0);
        gl_FragColor = vec4(texture(lut, logC * ${(LUT_SIZE - 1) / LUT_SIZE} + ${0.5 / LUT_SIZE}).rgb, 1.0);
      }`);
    this.fxaa = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: this.ldr.texture }, resolution: { value: new THREE.Vector2() } },
      vertexShader: FXAAShader.vertexShader, fragmentShader: FXAAShader.fragmentShader, depthTest: false, depthWrite: false,
    }));
  }

  /** Camera cut: the next frame adapts at once instead of over seconds. */
  resetExposure() { this.snap = true; }

  setSize(width, height) {
    if (width === this.width && height === this.height) return;
    this.width = width; this.height = height;
    let w = Math.ceil(width / 4), h = Math.ceil(height / 4);
    for (let j = 0; j < 5; j++) {
      this.levels[j].setSize(w, h); this.scratch[j].setSize(w, h);
      w = Math.ceil(w / 2); h = Math.ceil(h / 2);
    }
    const { sizes, sizeScale, tints, intensity } = UE_POST.bloom;
    for (let k = 0; k < 6; k++) {
      const level = this.levels[Math.max(k - 1, 0)];
      this.stages[k].setSize(level.width, level.height);
      this.radii[k] = level.width * sizes[k] * sizeScale * 0.01 * 0.5;
    }
    // The coarsest level the histogram reads: the finest one of at most 2048 texels (a single fragment loops over it).
    this.meterLevel = this.levels.findIndex((t) => t.width * t.height <= 2048);
    if (this.meterLevel < 0) this.meterLevel = 4;
    this.tints = tints.map((t) => t * intensity / 6);
    this.ldr.setSize(width, height);
    const aspect = height / width, scale = Math.SQRT2 / Math.sqrt(1 + aspect * aspect) * UE_POST.vignette;
    this.composite.material.uniforms.vignette.value.set(scale, aspect * scale);
    this.fxaa.material.uniforms.resolution.value.set(1 / width, 1 / height);
  }

  /** HDR `source` -> `output` (null = canvas). */
  render(source, output) {
    const r = this.renderer, down = this.down.material.uniforms, blur = this.blur.material.uniforms;
    for (let j = 0; j < 5; j++) {
      const from = j === 0 ? source : this.levels[j - 1].texture;
      down.src.value = from; down.wide.value = j === 0 ? 1 : 0;
      down.texel.value.set(1 / from.image.width, 1 / from.image.height);
      r.setRenderTarget(this.levels[j]); this.down.render(r);
    }
    if (this.adaptive) {
      const now = performance.now(), m = this.meter.material.uniforms, next = 1 - this.current;
      m.src.value = this.levels[this.meterLevel].texture; m.prev.value = this.adapt[this.current].texture;
      m.dt.value = this.last == null ? 0 : Math.min(0.25, (now - this.last) / 1000); m.snap.value = this.snap ? 1 : 0;
      r.setRenderTarget(this.adapt[next]); this.meter.render(r);
      this.current = next; this.last = now; this.snap = false;
    }
    for (let k = 5; k >= 0; k--) {
      const li = Math.max(k - 1, 0), level = this.levels[li], scratch = this.scratch[li];
      blur.radius.value = this.radii[k];
      blur.src.value = level.texture; blur.step.value.set(1 / level.width, 0); blur.tint.value = 1; blur.addPrev.value = 0;
      r.setRenderTarget(scratch); this.blur.render(r);
      blur.src.value = scratch.texture; blur.step.value.set(0, 1 / level.height); blur.tint.value = this.tints[k];
      blur.addPrev.value = k < 5 ? 1 : 0; blur.prev.value = k < 5 ? this.stages[k + 1].texture : null;
      r.setRenderTarget(this.stages[k]); this.blur.render(r);
    }
    const c = this.composite.material.uniforms;
    c.scene.value = source; c.bloom.value = this.stages[0].texture;
    if (this.adaptive) c.adapted.value = this.adapt[this.current].texture;
    else c.adapted.value = this.stages[0].texture; // unused: min = max pins the scale
    r.setRenderTarget(this.ldr); this.composite.render(r);
    r.setRenderTarget(output); this.fxaa.render(r);
  }

  dispose() {
    for (const t of [...this.levels, ...this.scratch, ...this.stages, ...this.adapt, this.ldr]) t.dispose();
    this.lut.dispose();
    for (const q of [this.down, this.blur, this.meter, this.composite, this.fxaa]) { q.material.dispose(); q.dispose(); }
  }
}
