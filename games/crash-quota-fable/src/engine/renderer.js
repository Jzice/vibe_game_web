// WebGL2 renderer - the ONLY module that touches WebGL.
//
// Look: flat-shaded, vertex-coloured low-poly meshes lit by one sun with a
// shadow map, hemisphere ambient, exp2 distance fog, a gradient sky with a sun
// disk, and soft round particles. Bright daylight, saturated colours.
//
// Conventions (same as math.js): right-handed, Y up, metres, column-major
// Float32Array(16) matrices, clip-space z in [-1, 1], counter-clockwise front
// faces. Every colour handed to the renderer is sRGB 0..1 (values above 1 are
// accepted and simply brighter); lighting is done in linear space (gamma 2.2)
// and sRGB is written out.
//
// MeshData (plain object made by other modules):
//   positions: Float32Array  xyz per vertex
//   normals:   Float32Array  xyz per vertex, unit length (flat shading = duplicated vertices)
//   colors:    Float32Array  rgb per vertex, sRGB 0..1
//   uvs:       Float32Array | undefined   uv per vertex; (0, 0) is the TOP-left texel of the source
//   indices:   Uint16Array | Uint32Array
//   vertexCount, indexCount: optional - use only the first N vertices / indices
//                            (lets dynamic meshes keep over-allocated arrays)
//   The renderer keeps its own packed copy (normals and colours at 8 bits per channel),
//   so the arrays may be reused or dropped after createMesh / updateMesh.
//
// API
//   createRenderer(canvas, { antialias = true, maxPixelRatio = 2, shadowMapSize = 2048 }) -> renderer
//       throws Error('WebGL2 unavailable') when no webgl2 context can be created
//   renderer.gl, renderer.width, renderer.height, renderer.pixelRatio
//   renderer.resize() -> bool            call every frame; true when the drawing buffer changed size
//   renderer.setRenderScale(s)           0.5..1 dynamic resolution, default 1 (renderer.renderScale reads it back)
//   renderer.setQuality(q)               'low' (no shadows) | 'medium' (1024 map, 2x2 PCF) | 'high' (shadowMapSize, 3x3 PCF)
//   renderer.quality
//   renderer.createMesh(meshData, { dynamic = false }) -> mesh   { indexCount, vertexCount, bounds: { min, max, center, radius } }
//   renderer.updateMesh(mesh, meshData)
//   renderer.destroyMesh(mesh)
//   renderer.createTexture(source, { repeat = false, mipmaps = true, smooth = true, anisotropy = 4 }) -> texture
//       source: canvas | ImageBitmap | image element | { width, height, data: Uint8Array RGBA }, sRGB.
//       The source is kept by reference so that the texture can be rebuilt after a context loss.
//   renderer.updateTexture(texture, source)
//   renderer.destroyTexture(texture)
//
//   Per frame:
//   renderer.begin(frame)                see FrameParams below; everything is copied
//   renderer.draw(mesh, modelMatrix, opts)
//   renderer.drawInstanced(mesh, matrices, count, opts)     opts.colors: Float32Array(4 * count) RGBA multipliers
//       opts (all optional): tint [r,g,b], emissive 0..1, alpha 0..1, castShadow, receiveShadow,
//                            texture, doubleSided, depthBias, specular 0..1
//       Matrices, tint and colours are copied at call time, so callers may reuse scratch storage.
//   renderer.drawParticles(data, count, { additive = false })   8 floats per particle: x y z size r g b a
//   renderer.end()                       shadow pass -> sky -> opaque -> depthBias decals -> transparent -> particles
//   renderer.stats                       { drawCalls, triangles, instances, particles } of the last frame
//                                        (the same object every frame; drawCalls and triangles count every pass)
//   renderer.onContextLost               null or function, called when the context is lost
//
// Pass rules
//   - alpha < 1 puts a draw in the transparent pass: sorted back to front by model origin
//     (instanced batches by the centroid of their instance origins), depth write off.
//   - depthBias draws go to the decal pass: polygon offset, alpha blended, depth write off,
//     drawn in call order, never cast shadows.
//   - Texture alpha is used by the decal and transparent passes (ignored by the opaque pass).
//   - Transparent casters throw a dithered shadow whose strength follows opts.alpha.
//   - draw() is frustum-culled with mesh.bounds; drawInstanced() batches are never culled.
//
// Things worth knowing
//   - Model matrices may carry non-uniform scale (rotation * scale); a mirrored matrix is
//     handled by draw() but not per instance (use doubleSided for mirrored instances).
//   - Shadows exist only inside the sphere (shadowCenter, shadowRadius) and fade out at its edge.
//     Pass castShadow: false for the ground: it saves most of the shadow pass fill.
//   - Fog is mixed in linear light, so a bright fog colour lifts dark tones more than a
//     gamma-space fog of the same density would.
//   - Steady state allocates nothing. To keep it that way on the calling side too, pass matrices
//     as Float32Array and reuse the opts objects.
//
// Optional extras (not needed for normal use)
//   opts.transparent: true      force the transparent pass (for per-instance alpha with alpha 1)
//   renderer.contextLost        true while the context is lost
//   renderer.onContextRestored  null or function, called after GPU resources were rebuilt
//   renderer.stats.shadowDrawCalls / .culled
//   renderer.dispose()

import { m4 } from './math.js';

const INSTANCE_FLOATS = 20; // mat4 + rgba multiplier
const INSTANCE_BYTES = INSTANCE_FLOATS * 4;
const PARTICLE_FLOATS = 8; // x y z size r g b a
const PARTICLE_BYTES = PARTICLE_FLOATS * 4;
const SORT_BUCKETS = 1024;
const GAMMA = 2.2;
const QUALITIES = ['low', 'medium', 'high'];

// One record per queued draw in a pooled Float32Array. Numbers written to typed arrays are never
// boxed, which keeps draw() free of garbage (object fields and closure variables would allocate).
const ITEM_FLOATS = 28;
const ITEM_TINT = 16; // r, g, b (sRGB tint), alpha        [0..15] is the model matrix
const ITEM_PARAMS = 20; // emissive, specular, use texture, receive shadow
const ITEM_SORT = 24; // squared distance from the camera to the model origin

// Layout of the shadow volume record (light space).
const SV_AXIS_X = 0; // x axis of the light, 3 floats
const SV_AXIS_Y = 3; // y axis of the light, 3 floats
const SV_SNAP_X = 6; // texel-snapped centre
const SV_SNAP_Y = 7;
const SV_FAR_Z = 8; // far end of the depth range along the sun direction
const SV_RADIUS = 9;

const DEFAULT_SUN_DIR = [0.4, 0.8, 0.45];
const DEFAULT_SUN_COLOR = [1.0, 0.96, 0.86];
const DEFAULT_AMBIENT_SKY = [0.5, 0.6, 0.8];
const DEFAULT_AMBIENT_GROUND = [0.4, 0.36, 0.3];
const DEFAULT_SKY_TOP = [0.2, 0.45, 0.9];
const DEFAULT_SKY_HORIZON = [0.72, 0.85, 0.97];
const ORIGIN = [0, 0, 0];

// ---------------------------------------------------------------- shaders

const GLSL_VERSION = '#version 300 es\n';

const LIT_VS = `
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aUv;
#ifdef INSTANCED
layout(location = 4) in vec4 aModel0;
layout(location = 5) in vec4 aModel1;
layout(location = 6) in vec4 aModel2;
layout(location = 7) in vec4 aModel3;
layout(location = 8) in vec4 aInstColor;
#else
uniform mat4 uModel;
#endif
uniform mat4 uViewProj;
uniform mat4 uShadowMat;
uniform vec3 uSunDir;
uniform vec4 uTint;       // rgb: sRGB tint, a: alpha
uniform vec4 uShadowInfo; // w: normal offset in world units, scaled by sin(angle between normal and sun)
out vec4 vColor;             // linear albedo, alpha
out vec3 vNormal;
out vec3 vWorldPos;
out vec3 vShadowCoord;
out vec2 vUv;

void main() {
#ifdef INSTANCED
  mat4 model = mat4(aModel0, aModel1, aModel2, aModel3);
  vec4 tint = uTint * aInstColor;
#else
  mat4 model = uModel;
  vec4 tint = uTint;
#endif
  vec4 world = model * vec4(aPosition, 1.0);

  // Inverse-transpose of a rotation * scale matrix: each column divided by its squared length.
  vec3 c0 = model[0].xyz;
  vec3 c1 = model[1].xyz;
  vec3 c2 = model[2].xyz;
  vec3 n = c0 * (aNormal.x / max(dot(c0, c0), 1e-12))
         + c1 * (aNormal.y / max(dot(c1, c1), 1e-12))
         + c2 * (aNormal.z / max(dot(c2, c2), 1e-12));
  n *= inversesqrt(max(dot(n, n), 1e-20));

  // Normal-offset shadow lookup: push the sample point off the surface, toward the lit side.
  float ndl = dot(n, uSunDir);
  float sinT = sqrt(max(1.0 - ndl * ndl, 0.0));
  vec3 lookup = world.xyz + n * (uShadowInfo.w * sinT * (ndl < 0.0 ? -1.0 : 1.0));
  vShadowCoord = (uShadowMat * vec4(lookup, 1.0)).xyz;

  vColor = vec4(pow(aColor * tint.rgb, vec3(${GAMMA.toFixed(1)})), tint.a);
  vNormal = n;
  vWorldPos = world.xyz;
  vUv = aUv;
  gl_Position = uViewProj * world;
}
`;

const LIT_FS = `
precision highp float;
precision highp sampler2DShadow;
uniform sampler2D uTexture;
uniform sampler2DShadow uShadowMap;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;      // linear
uniform vec3 uAmbientSky;    // linear
uniform vec3 uAmbientGround; // linear
uniform vec4 uFog;           // rgb: linear fog colour, a: density
uniform vec4 uParams;        // x emissive, y specular, z use texture, w receive shadow
uniform vec4 uShadowInfo;    // x mode (0 off, 1 = 2x2, 2 = 3x3), y texel size (uv), z depth bias, w normal offset
uniform vec4 uShadowSphere;  // xyz centre, w 1 / radius^2
in vec4 vColor;
in vec3 vNormal;
in vec3 vWorldPos;
in vec3 vShadowCoord;
in vec2 vUv;
out vec4 outColor;

float tap(vec2 uv, float z) {
  return textureLod(uShadowMap, vec3(uv, z), 0.0);
}

// 1 = fully sunlit, 0 = fully shadowed. Fades to 1 at the edge of the covered sphere.
float sunVisibility() {
  vec3 rel = vWorldPos - uShadowSphere.xyz;
  float fade = clamp((0.94 - dot(rel, rel) * uShadowSphere.w) * 4.0, 0.0, 1.0);
  if (fade <= 0.0) return 1.0;
  vec2 uv = vShadowCoord.xy;
  float z = vShadowCoord.z - uShadowInfo.z;
  float t = uShadowInfo.y;
  float lit;
  if (uShadowInfo.x > 1.5) {
    // 3x3 taps with tent weights (1 2 1): smooth edges, and a 2-texel dither averages out exactly.
    lit = tap(uv + vec2(-t, -t), z) + tap(uv + vec2(t, -t), z) + tap(uv + vec2(-t, t), z) + tap(uv + vec2(t, t), z)
        + 2.0 * (tap(uv + vec2(0.0, -t), z) + tap(uv + vec2(-t, 0.0), z) + tap(uv + vec2(t, 0.0), z) + tap(uv + vec2(0.0, t), z))
        + 4.0 * tap(uv, z);
    lit *= 1.0 / 16.0;
  } else {
    float h = 0.5 * t;
    lit = tap(uv + vec2(-h, -h), z) + tap(uv + vec2(h, -h), z)
        + tap(uv + vec2(-h, h), z) + tap(uv + vec2(h, h), z);
    lit *= 0.25;
  }
  return mix(1.0, lit, fade);
}

// Gentle highlight shoulder: identity below the knee, rolls off toward 1 above it.
vec3 shoulder(vec3 c) {
  const float knee = 0.8;
  vec3 over = max(c - knee, 0.0);
  return min(c, vec3(knee)) + over / (1.0 + over * (1.0 / (1.0 - knee)));
}

void main() {
  vec3 albedo = vColor.rgb;
  float alpha = vColor.a;
  if (uParams.z > 0.5) {
    vec4 texel = texture(uTexture, vUv);
    albedo *= texel.rgb;
    alpha *= texel.a;
  }

  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  float ndl = max(dot(n, uSunDir), 0.0);

  float sun = 1.0;
  if (uShadowInfo.x > 0.5 && uParams.w > 0.5 && ndl > 0.0) sun = sunVisibility();

  vec3 light = mix(uAmbientGround, uAmbientSky, n.y * 0.5 + 0.5) + uSunColor * (ndl * sun);
  vec3 lit = albedo * light;

  if (uParams.y > 0.0 && ndl > 0.0) {
    vec3 v = normalize(uCameraPos - vWorldPos);
    vec3 h = normalize(v + uSunDir);
    float s = pow(max(dot(n, h), 0.0), 48.0);
    lit += uSunColor * (s * uParams.y * sun);
  }

  vec3 color = mix(shoulder(lit), albedo, uParams.x);

  vec3 toCam = vWorldPos - uCameraPos;
  float fog = exp(-uFog.a * uFog.a * dot(toCam, toCam));
  color = mix(uFog.rgb, color, fog);

  outColor = vec4(pow(color, vec3(${(1 / GAMMA).toFixed(6)})), alpha);
}
`;

const DEPTH_VS = `
precision highp float;
layout(location = 0) in vec3 aPosition;
#ifdef INSTANCED
layout(location = 4) in vec4 aModel0;
layout(location = 5) in vec4 aModel1;
layout(location = 6) in vec4 aModel2;
layout(location = 7) in vec4 aModel3;
#else
uniform mat4 uModel;
#endif
uniform mat4 uLightViewProj;

void main() {
#ifdef INSTANCED
  mat4 model = mat4(aModel0, aModel1, aModel2, aModel3);
#else
  mat4 model = uModel;
#endif
  vec4 p = uLightViewProj * (model * vec4(aPosition, 1.0));
  // Pancake casters that sit between the sun and the covered volume onto the near plane.
  p.z = max(p.z, -0.999 * p.w);
  gl_Position = p;
}
`;

const DEPTH_FS = `
precision highp float;
#ifdef DITHER
uniform float uAlpha;
#endif

void main() {
#ifdef DITHER
  // 2x2 ordered dither: the PCF kernel averages it into a partial shadow.
  ivec2 p = ivec2(gl_FragCoord.xy) & 1;
  float threshold = (p.x == p.y) ? (p.x == 0 ? 0.125 : 0.375) : (p.x == 1 ? 0.625 : 0.875);
  if (uAlpha < threshold) discard;
#endif
}
`;

const SKY_VS = `
precision highp float;
layout(location = 0) in vec2 aPosition;
uniform mat4 uInvViewProj;
out vec3 vRay;

void main() {
  vec4 p0 = uInvViewProj * vec4(aPosition, -1.0, 1.0); // on the near plane
  vec4 p1 = uInvViewProj * vec4(aPosition, 1.0, 1.0);  // on the far plane
  // (p1 / p1.w - p0 / p0.w) scaled by p0.w * p1.w: no division, fine with a far plane at infinity.
  vRay = p1.xyz * p0.w - p0.xyz * p1.w;
  gl_Position = vec4(aPosition, 1.0, 1.0);
}
`;

const SKY_FS = `
precision highp float;
uniform vec3 uSkyTop;     // linear
uniform vec3 uSkyHorizon; // linear
uniform vec3 uSunDir;
uniform vec4 uSun;        // rgb: linear sun colour, a: 1 when the disk is drawn
in vec3 vRay;
out vec4 outColor;

void main() {
  vec3 dir = normalize(vRay);
  float k = 1.0 - clamp(dir.y, 0.0, 1.0);
  vec3 color = mix(uSkyTop, uSkyHorizon, k * k * k);

  vec3 d = dir - uSunDir;
  float d2 = dot(d, d); // about angle^2 near the sun
  float disk = 1.0 - smoothstep(0.0011, 0.0019, d2);
  float glow = 0.5 / (1.0 + d2 * 90.0) + 0.14 / (1.0 + d2 * 6.0);
  vec3 sun = clamp(uSun.rgb * ((disk * 8.0 + glow) * uSun.a), 0.0, 1.0);
  color = 1.0 - (1.0 - color) * (1.0 - sun);

  color = pow(color, vec3(${(1 / GAMMA).toFixed(6)}));
  // A little ordered noise hides banding in the gradient.
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  outColor = vec4(color + (noise - 0.5) / 255.0, 1.0);
}
`;

const PARTICLE_VS = `
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aPosSize;
layout(location = 2) in vec4 aColor;
uniform mat4 uViewProj;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCameraPos;
uniform vec4 uFog;       // rgb: linear fog colour, a: density
uniform float uAdditive; // 0 = alpha blended, 1 = additive
out vec2 vUv;
out vec4 vColor;

void main() {
  vec3 centre = aPosSize.xyz;
  vec3 world = centre + (uCamRight * aCorner.x + uCamUp * aCorner.y) * aPosSize.w;
  vec3 toCam = centre - uCameraPos;
  float fog = exp(-uFog.a * uFog.a * dot(toCam, toCam));
  vec3 lin = pow(aColor.rgb, vec3(${GAMMA.toFixed(1)}));
  // Alpha particles fade toward the fog colour; additive ones just fade out.
  vec3 color = mix(uFog.rgb, lin, max(fog, uAdditive));
  float alpha = aColor.a * mix(1.0, fog, uAdditive);
  vColor = vec4(pow(color, vec3(${(1 / GAMMA).toFixed(6)})), alpha);
  vUv = aCorner * 2.0;
  gl_Position = uViewProj * vec4(world, 1.0);
}
`;

const PARTICLE_FS = `
precision highp float;
in vec2 vUv;
in vec4 vColor;
out vec4 outColor;

void main() {
  float f = clamp(1.0 - dot(vUv, vUv), 0.0, 1.0);
  f = f * f * (3.0 - 2.0 * f);
  outColor = vec4(vColor.rgb, vColor.a * f);
}
`;

const LIT_UNIFORMS = [
  'uModel', 'uViewProj', 'uShadowMat', 'uSunDir', 'uTint', 'uTexture', 'uShadowMap',
  'uCameraPos', 'uSunColor', 'uAmbientSky', 'uAmbientGround', 'uFog', 'uParams', 'uShadowInfo', 'uShadowSphere',
];
const DEPTH_UNIFORMS = ['uModel', 'uLightViewProj', 'uAlpha'];
const SKY_UNIFORMS = ['uInvViewProj', 'uSkyTop', 'uSkyHorizon', 'uSunDir', 'uSun'];
const PARTICLE_UNIFORMS = ['uViewProj', 'uCamRight', 'uCamUp', 'uCameraPos', 'uFog', 'uAdditive'];

// ---------------------------------------------------------------- helpers

/** out[0..2] = linear-light version of the sRGB colour c. */
function linearize(out, c) {
  out[0] = Math.pow(c[0] > 0 ? c[0] : 0, GAMMA);
  out[1] = Math.pow(c[1] > 0 ? c[1] : 0, GAMMA);
  out[2] = Math.pow(c[2] > 0 ? c[2] : 0, GAMMA);
}

function growFloats(old, needed, used) {
  let size = old.length * 2;
  if (size < needed) size = needed;
  const next = new Float32Array(size);
  if (used > 0) next.set(old.subarray(0, used));
  return next;
}

function sourceWidth(source) {
  return source.naturalWidth || source.videoWidth || source.width || 1;
}

function sourceHeight(source) {
  return source.naturalHeight || source.videoHeight || source.height || 1;
}

/**
 * @typedef {object} MeshData
 * @property {Float32Array} positions xyz per vertex
 * @property {Float32Array} normals xyz per vertex, unit length
 * @property {Float32Array} colors rgb per vertex, sRGB 0..1
 * @property {Float32Array} [uvs] uv per vertex
 * @property {Uint16Array|Uint32Array} indices
 * @property {number} [vertexCount] use only the first N vertices
 * @property {number} [indexCount] use only the first N indices
 */

/**
 * @typedef {object} FrameParams
 * @property {Float32Array} view view matrix
 * @property {Float32Array} proj projection matrix (clip z in [-1, 1])
 * @property {number[]} cameraPos
 * @property {number[]} sunDir unit vector from the scene toward the sun
 * @property {number[]} sunColor
 * @property {number[]} ambientSky
 * @property {number[]} ambientGround
 * @property {number[]} fogColor
 * @property {number} fogDensity exp2 fog: factor = exp(-(density * distance)^2)
 * @property {number[]} skyTop
 * @property {number[]} skyHorizon
 * @property {boolean} sunDisk
 * @property {number[]} shadowCenter
 * @property {number} shadowRadius
 * @property {number} time seconds
 */

/**
 * Create the renderer for a canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {{ antialias?: boolean, maxPixelRatio?: number, shadowMapSize?: number }} [options]
 * @returns {object} the renderer (see the header comment of this file for its API)
 * @throws {Error} 'WebGL2 unavailable' when no webgl2 context can be created
 */
export function createRenderer(canvas, options = {}) {
  const antialias = options.antialias !== false;
  const maxPixelRatio = options.maxPixelRatio > 0 ? Number(options.maxPixelRatio) : 2;
  const shadowMapSizeHigh = options.shadowMapSize > 0 ? Math.floor(options.shadowMapSize) : 2048;

  /** @type {WebGL2RenderingContext|null} */
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    gl = null;
  }
  if (!gl) throw new Error('WebGL2 unavailable');

  // ------------------------------------------------------------ GPU objects (rebuilt after a context loss)
  let contextLost = gl.isContextLost();
  let maxTextureSize = 4096;
  let anisoExt = null;
  let maxAnisotropy = 1;
  let litPlain = null;
  let litInst = null;
  let depthPlain = null;
  let depthInst = null;
  let depthPlainDither = null;
  let depthInstDither = null;
  let skyProg = null;
  let particleProg = null;
  let skyVbo = null;
  let skyVao = null;
  let quadVbo = null;
  let particleBufAlpha = null;
  let particleBufAdd = null;
  let particleVaoAlpha = null;
  let particleVaoAdd = null;
  let particleGpuAlpha = 0; // bytes allocated on the GPU
  let particleGpuAdd = 0;
  let instanceBuffer = null;
  let instanceGpuBytes = 0;
  let shadowTex = null;
  let shadowFbo = null;
  let shadowSize = 0;
  let shadowOk = false;
  let shadowDirty = true;
  let whiteTex = null;
  const noDrawBuffers = [gl.NONE];

  const meshes = new Set();
  const textures = new Set();

  // ------------------------------------------------------------ settings
  let quality = 'high';
  let renderScale = 1;

  // ------------------------------------------------------------ frame state (copied in begin)
  // Every per-frame number lives in a typed array: storing never allocates, and the vectors are
  // handed to gl.uniform*fv as they are. Colours are linear from here on.
  const view = new Float32Array(16);
  const proj = new Float32Array(16);
  const viewProj = new Float32Array(16);
  const invViewProj = new Float32Array(16);
  const lightViewProj = new Float32Array(16);
  const shadowMat = new Float32Array(16);
  const frustum = new Float32Array(24);
  m4.identity(view);
  m4.identity(proj);
  m4.identity(viewProj);
  m4.identity(invViewProj);
  m4.identity(lightViewProj);
  m4.identity(shadowMat);
  const uCameraPos = new Float32Array(3);
  const uCamRight = new Float32Array([1, 0, 0]);
  const uCamUp = new Float32Array([0, 1, 0]);
  const uSunDir = new Float32Array([0, 1, 0]);
  const uSunColor = new Float32Array([1, 1, 1]);
  const uAmbientSky = new Float32Array(3);
  const uAmbientGround = new Float32Array(3);
  const uFog = new Float32Array(4); // rgb, density
  const uSkyTop = new Float32Array(3);
  const uSkyHorizon = new Float32Array(3);
  const uSun = new Float32Array(4); // rgb, 1 when the disk is drawn
  const uShadowInfo = new Float32Array(4); // mode (0 off, 1 = 2x2, 2 = 3x3), texel size, depth bias, normal offset
  const uShadowSphere = new Float32Array([0, 0, 0, 1]); // centre, 1 / radius^2
  const shadowVolume = new Float64Array(10); // see SV_*
  shadowVolume[SV_RADIUS] = 60;
  let frameId = 0;
  let shadowsOn = false;

  // ------------------------------------------------------------ per-frame draw storage (pooled)
  const items = [];
  let itemCount = 0;
  let itemData = new Float32Array(ITEM_FLOATS * 512); // see ITEM_*
  let instData = new Float32Array(INSTANCE_FLOATS * 1024);
  let instCount = 0;
  const opaquePlain = [];
  const opaqueInst = [];
  const decals = [];
  const transparents = [];
  const casters = [];
  let opaquePlainCount = 0;
  let opaqueInstCount = 0;
  let decalCount = 0;
  let transparentCount = 0;
  let casterCount = 0;
  let culled = 0;

  let alphaParticles = new Float32Array(PARTICLE_FLOATS * 1024);
  let alphaSorted = new Float32Array(PARTICLE_FLOATS * 1024);
  let addParticles = new Float32Array(PARTICLE_FLOATS * 512);
  let alphaCount = 0;
  let addCount = 0;
  let sortKeys = new Float32Array(1024);
  let sortBucket = new Uint16Array(1024);
  const bucketStart = new Int32Array(SORT_BUCKETS);

  let statDraws = 0;
  let statTris = 0;
  let statShadowDraws = 0;

  // ------------------------------------------------------------ GL state cache
  let stProgram = null;
  let stVao;
  let stArrayBuffer;
  let stTex0;
  let stCull = -1;
  let stFrontCW = -1;
  let stBlend = -1;
  let stDepthWrite = -1;
  let stPolyOffset = -1;

  function invalidateState() {
    stProgram = null;
    stVao = undefined;
    stArrayBuffer = undefined;
    stTex0 = undefined;
    stCull = -1;
    stFrontCW = -1;
    stBlend = -1;
    stDepthWrite = -1;
    stPolyOffset = -1;
  }

  function bindVao(vao) {
    if (stVao !== vao) {
      gl.bindVertexArray(vao);
      stVao = vao;
    }
  }

  function bindArrayBuffer(buffer) {
    if (stArrayBuffer !== buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      stArrayBuffer = buffer;
    }
  }

  function bindTexture0(texture) {
    if (stTex0 !== texture) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      stTex0 = texture;
    }
  }

  function setCull(on) {
    const v = on ? 1 : 0;
    if (stCull !== v) {
      if (on) gl.enable(gl.CULL_FACE);
      else gl.disable(gl.CULL_FACE);
      stCull = v;
    }
  }

  function setFrontCW(cw) {
    const v = cw ? 1 : 0;
    if (stFrontCW !== v) {
      gl.frontFace(cw ? gl.CW : gl.CCW);
      stFrontCW = v;
    }
  }

  /** 0 = off, 1 = alpha blend, 2 = additive. */
  function setBlend(mode) {
    if (stBlend === mode) return;
    if (mode === 0) {
      gl.disable(gl.BLEND);
    } else {
      if (stBlend <= 0) gl.enable(gl.BLEND);
      if (mode === 1) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    }
    stBlend = mode;
  }

  function setDepthWrite(on) {
    const v = on ? 1 : 0;
    if (stDepthWrite !== v) {
      gl.depthMask(on);
      stDepthWrite = v;
    }
  }

  /** 0 = off, 1 = shadow map bias (away from the light), 2 = decal bias (toward the camera). */
  function setPolyOffset(mode) {
    if (stPolyOffset === mode) return;
    if (mode === 0) {
      gl.disable(gl.POLYGON_OFFSET_FILL);
    } else {
      if (stPolyOffset <= 0) gl.enable(gl.POLYGON_OFFSET_FILL);
      if (mode === 1) gl.polygonOffset(1.5, 2.0);
      else gl.polygonOffset(-1.0, -4.0);
    }
    stPolyOffset = mode;
  }

  // ------------------------------------------------------------ programs
  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  function createProgram(vsSource, fsSource, defines, uniformNames) {
    const vs = compileShader(gl.VERTEX_SHADER, GLSL_VERSION + defines + vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, GLSL_VERSION + defines + fsSource);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const log = `${gl.getProgramInfoLog(program) || ''}\n${gl.getShaderInfoLog(vs) || ''}\n${gl.getShaderInfoLog(fs) || ''}`;
      throw new Error(`Renderer shader failed to build: ${log.trim()}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    const u = {};
    for (let i = 0; i < uniformNames.length; i++) u[uniformNames[i]] = gl.getUniformLocation(program, uniformNames[i]);
    // last: per-draw uniform values currently set (tint 4, params 4, dither alpha 1); NaN = unknown.
    return { program, u, frame: -1, last: new Float32Array(9).fill(NaN) };
  }

  function createLitProgram(defines) {
    const p = createProgram(LIT_VS, LIT_FS, defines, LIT_UNIFORMS);
    gl.useProgram(p.program);
    gl.uniform1i(p.u.uTexture, 0);
    gl.uniform1i(p.u.uShadowMap, 1);
    return p;
  }

  function buildParticleVao(buffer) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, PARTICLE_BYTES, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, PARTICLE_BYTES, 16);
    gl.vertexAttribDivisor(2, 1);
    return vao;
  }

  function shadowSizeFor(q) {
    if (q === 'low') return 1;
    const size = q === 'medium' ? Math.min(1024, shadowMapSizeHigh) : shadowMapSizeHigh;
    return Math.max(1, Math.min(size, maxTextureSize));
  }

  /** (Re)allocate the shadow map for the current quality. Low keeps a 1x1 placeholder bound. */
  function allocShadowMap() {
    shadowDirty = false;
    if (contextLost) return;
    const size = shadowSizeFor(quality);
    if (shadowTex && size === shadowSize) return;
    if (shadowTex) gl.deleteTexture(shadowTex);
    if (!shadowFbo) shadowFbo = gl.createFramebuffer();
    shadowTex = gl.createTexture();
    shadowSize = size;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.drawBuffers(noDrawBuffers);
    gl.readBuffer(gl.NONE);
    shadowOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Create every renderer-owned GPU object. Runs at start-up and again after a context restore. */
  function initGL() {
    maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
    maxAnisotropy = anisoExt ? gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1 : 1;

    litPlain = createLitProgram('');
    litInst = createLitProgram('#define INSTANCED\n');
    depthPlain = createProgram(DEPTH_VS, DEPTH_FS, '', DEPTH_UNIFORMS);
    depthInst = createProgram(DEPTH_VS, DEPTH_FS, '#define INSTANCED\n', DEPTH_UNIFORMS);
    depthPlainDither = createProgram(DEPTH_VS, DEPTH_FS, '#define DITHER\n', DEPTH_UNIFORMS);
    depthInstDither = createProgram(DEPTH_VS, DEPTH_FS, '#define INSTANCED\n#define DITHER\n', DEPTH_UNIFORMS);
    skyProg = createProgram(SKY_VS, SKY_FS, '', SKY_UNIFORMS);
    particleProg = createProgram(PARTICLE_VS, PARTICLE_FS, '', PARTICLE_UNIFORMS);

    // Sky: one triangle that covers the screen.
    skyVbo = gl.createBuffer();
    skyVao = gl.createVertexArray();
    gl.bindVertexArray(skyVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Particles: a unit quad instanced per particle.
    quadVbo = gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    particleBufAlpha = gl.createBuffer();
    particleBufAdd = gl.createBuffer();
    particleGpuAlpha = 0;
    particleGpuAdd = 0;
    particleVaoAlpha = buildParticleVao(particleBufAlpha);
    particleVaoAdd = buildParticleVao(particleBufAdd);
    gl.bindVertexArray(null);

    instanceBuffer = gl.createBuffer();
    instanceGpuBytes = 0;

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);

    whiteTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, whiteTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    shadowTex = null;
    shadowFbo = null;
    shadowSize = 0;
    shadowOk = false;
    allocShadowMap();

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.cullFace(gl.BACK);
    gl.clearColor(0, 0, 0, 1);
    gl.clearDepth(1);
    invalidateState();
  }

  // ------------------------------------------------------------ meshes
  /** Pack MeshData into the mesh's interleaved CPU copy and recompute its bounds. */
  function packMesh(mesh, data) {
    const positions = data.positions;
    const normals = data.normals;
    const colors = data.colors;
    const uvs = data.uvs;
    const indices = data.indices;
    const vertexCount = (data.vertexCount !== undefined ? data.vertexCount : positions.length / 3) | 0;
    const indexCount = (data.indexCount !== undefined ? data.indexCount : indices.length) | 0;
    const hasUv = !!uvs;
    // Layout: position 3 x float32 | normal 4 x int8 | colour 4 x uint8 | uv 2 x float32 (optional)
    const stride = hasUv ? 28 : 20;
    const bytes = vertexCount * stride;

    if (!mesh.vertexBytes || mesh.vertexBytes.byteLength < bytes) {
      let capacity = bytes;
      if (mesh.dynamic && mesh.vertexBytes) {
        capacity = Math.max(bytes, Math.ceil((mesh.vertexBytes.byteLength * 1.5) / 4) * 4);
      }
      const buffer = new ArrayBuffer(Math.max(capacity, 4));
      mesh.vertexBytes = new Uint8Array(buffer);
      mesh.vertexFloats = new Float32Array(buffer);
      mesh.vertexInt8 = new Int8Array(buffer);
      mesh.vertexClamped = new Uint8ClampedArray(buffer);
    }
    if (mesh.stride !== stride) {
      mesh.stride = stride;
      mesh.layoutDirty = true;
    }
    mesh.hasUv = hasUv;

    const f32 = mesh.vertexFloats;
    const i8 = mesh.vertexInt8;
    const u8 = mesh.vertexClamped;
    const floatsPerVertex = stride >> 2;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0, p = 0, f = 0, b = 12; i < vertexCount; i++, p += 3, f += floatsPerVertex, b += stride) {
      const x = positions[p], y = positions[p + 1], z = positions[p + 2];
      f32[f] = x;
      f32[f + 1] = y;
      f32[f + 2] = z;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      if (normals) {
        const nx = normals[p], ny = normals[p + 1], nz = normals[p + 2];
        i8[b] = Math.round((nx < -1 ? -1 : nx > 1 ? 1 : nx) * 127);
        i8[b + 1] = Math.round((ny < -1 ? -1 : ny > 1 ? 1 : ny) * 127);
        i8[b + 2] = Math.round((nz < -1 ? -1 : nz > 1 ? 1 : nz) * 127);
      } else {
        i8[b] = 0;
        i8[b + 1] = 127;
        i8[b + 2] = 0;
      }
      i8[b + 3] = 0;
      if (colors) {
        u8[b + 4] = colors[p] * 255;
        u8[b + 5] = colors[p + 1] * 255;
        u8[b + 6] = colors[p + 2] * 255;
      } else {
        u8[b + 4] = 255;
        u8[b + 5] = 255;
        u8[b + 6] = 255;
      }
      u8[b + 7] = 255;
      if (hasUv) {
        f32[f + 5] = uvs[i * 2];
        f32[f + 6] = uvs[i * 2 + 1];
      }
    }

    const bounds = mesh.bounds;
    if (vertexCount === 0) {
      minX = minY = minZ = maxX = maxY = maxZ = 0;
    }
    const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
    let r2 = 0;
    for (let i = 0, p = 0; i < vertexCount; i++, p += 3) {
      const dx = positions[p] - cx, dy = positions[p + 1] - cy, dz = positions[p + 2] - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > r2) r2 = d2;
    }
    bounds.min[0] = minX; bounds.min[1] = minY; bounds.min[2] = minZ;
    bounds.max[0] = maxX; bounds.max[1] = maxY; bounds.max[2] = maxZ;
    bounds.center[0] = cx; bounds.center[1] = cy; bounds.center[2] = cz;
    bounds.radius = Math.sqrt(r2);

    // Index copy (keeps the caller's element type; anything else is converted).
    const wide = indices instanceof Uint32Array || (!(indices instanceof Uint16Array) && vertexCount > 65536);
    const IndexArray = wide ? Uint32Array : Uint16Array;
    let indexData = mesh.indexData;
    if (!indexData || indexData.constructor !== IndexArray || indexData.length < indexCount) {
      let capacity = indexCount;
      if (mesh.dynamic && indexData) capacity = Math.max(indexCount, Math.ceil(indexData.length * 1.5));
      indexData = new IndexArray(Math.max(capacity, 1));
      mesh.indexData = indexData;
    }
    if (indices.length === indexCount) {
      indexData.set(indices);
    } else {
      for (let i = 0; i < indexCount; i++) indexData[i] = indices[i];
    }
    mesh.indexType = wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    mesh.vertexCount = vertexCount;
    mesh.indexCount = indexCount;
    mesh.triangleCount = (indexCount / 3) | 0;
  }

  function buildMeshVao(mesh, instanced) {
    const vao = gl.createVertexArray();
    bindVao(vao);
    bindArrayBuffer(mesh.vbo);
    const stride = mesh.stride;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, stride, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, stride, 16);
    if (mesh.hasUv) {
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 2, gl.FLOAT, false, stride, 20);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
    if (instanced) {
      bindArrayBuffer(instanceBuffer);
      for (let i = 0; i < 5; i++) {
        gl.enableVertexAttribArray(4 + i);
        gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, INSTANCE_BYTES, i * 16);
        gl.vertexAttribDivisor(4 + i, 1);
      }
      mesh.instBase = 0;
    }
    return vao;
  }

  /** Upload the packed CPU copy. Reallocates GPU storage only when it has to grow. */
  function uploadMesh(mesh) {
    if (contextLost) return;
    const usage = mesh.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    if (!mesh.vbo) {
      mesh.vbo = gl.createBuffer();
      mesh.ibo = gl.createBuffer();
      mesh.gpuVertexBytes = 0;
      mesh.gpuIndexBytes = 0;
      mesh.layoutDirty = true;
    }
    const vertexBytes = mesh.vertexCount * mesh.stride;
    bindArrayBuffer(mesh.vbo);
    if (mesh.gpuVertexBytes < vertexBytes || mesh.gpuVertexBytes === 0) {
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertexBytes, usage);
      mesh.gpuVertexBytes = mesh.vertexBytes.byteLength;
    } else if (vertexBytes > 0) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.vertexBytes, 0, vertexBytes);
    }
    // Element buffers are bound through the default vertex array while uploading.
    bindVao(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
    const indexBytes = mesh.indexCount * mesh.indexData.BYTES_PER_ELEMENT;
    if (mesh.gpuIndexBytes < indexBytes || mesh.gpuIndexBytes === 0 || mesh.gpuIndexType !== mesh.indexType) {
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indexData, usage);
      mesh.gpuIndexBytes = mesh.indexData.byteLength;
      mesh.gpuIndexType = mesh.indexType;
    } else if (mesh.indexCount > 0) {
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, mesh.indexData, 0, mesh.indexCount);
    }
    if (mesh.layoutDirty) {
      if (mesh.vao) gl.deleteVertexArray(mesh.vao);
      if (mesh.vaoInst) gl.deleteVertexArray(mesh.vaoInst);
      mesh.vao = buildMeshVao(mesh, false);
      mesh.vaoInst = null;
      mesh.instBase = -1;
      mesh.layoutDirty = false;
    }
  }

  /**
   * Create a GPU mesh from MeshData.
   * @param {MeshData} meshData
   * @param {{ dynamic?: boolean }} [meshOptions] dynamic = true when updateMesh will be called often
   * @returns {object} handle with indexCount, vertexCount and bounds { min, max, center, radius }
   */
  function createMesh(meshData, meshOptions) {
    const mesh = {
      indexCount: 0,
      vertexCount: 0,
      // Created with fractional values so that the arrays hold raw doubles from the start
      // (packMesh overwrites them straight away).
      bounds: { min: [0.5, 0.5, 0.5], max: [0.5, 0.5, 0.5], center: [0.5, 0.5, 0.5], radius: 0.5 },
      triangleCount: 0,
      dynamic: !!(meshOptions && meshOptions.dynamic),
      hasUv: false,
      stride: 0,
      indexType: 0,
      layoutDirty: true,
      vbo: null,
      ibo: null,
      vao: null,
      vaoInst: null,
      instBase: -1,
      gpuVertexBytes: 0,
      gpuIndexBytes: 0,
      gpuIndexType: 0,
      vertexBytes: null,
      vertexFloats: null,
      vertexInt8: null,
      vertexClamped: null,
      indexData: null,
    };
    packMesh(mesh, meshData);
    meshes.add(mesh);
    uploadMesh(mesh);
    return mesh;
  }

  /**
   * Re-upload vertex data and indices of a (dynamic) mesh. Counts may change; bounds are recomputed.
   * @param {object} mesh
   * @param {MeshData} meshData
   */
  function updateMesh(mesh, meshData) {
    packMesh(mesh, meshData);
    uploadMesh(mesh);
  }

  /**
   * Free a mesh's GPU objects and CPU copy.
   * @param {object} mesh
   */
  function destroyMesh(mesh) {
    if (!mesh || !meshes.delete(mesh)) return;
    if (!contextLost) {
      if (mesh.vao) gl.deleteVertexArray(mesh.vao);
      if (mesh.vaoInst) gl.deleteVertexArray(mesh.vaoInst);
      if (mesh.vbo) gl.deleteBuffer(mesh.vbo);
      if (mesh.ibo) gl.deleteBuffer(mesh.ibo);
      invalidateState();
    }
    mesh.vao = mesh.vaoInst = mesh.vbo = mesh.ibo = null;
    mesh.vertexBytes = mesh.vertexFloats = mesh.vertexInt8 = mesh.vertexClamped = null;
    mesh.indexData = null;
    mesh.indexCount = 0;
    mesh.vertexCount = 0;
    mesh.triangleCount = 0;
  }

  // ------------------------------------------------------------ textures
  function uploadTexture(tex) {
    if (contextLost) return;
    const source = tex.source;
    if (!source) return;
    if (!tex.glTexture) {
      tex.glTexture = gl.createTexture();
      tex.width = 0;
      tex.height = 0;
    }
    gl.activeTexture(gl.TEXTURE0);
    bindTexture0(tex.glTexture);
    const raw = !!(source.data && source.data.buffer);
    const w = raw ? source.width : sourceWidth(source);
    const h = raw ? source.height : sourceHeight(source);
    const sameSize = w === tex.width && h === tex.height;
    if (raw) {
      if (sameSize) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, source.data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, source.data);
    } else if (sameSize) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }
    if (!sameSize) {
      tex.width = w;
      tex.height = h;
      const wrap = tex.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, tex.smooth ? gl.LINEAR : gl.NEAREST);
      let minFilter = tex.smooth ? gl.LINEAR : gl.NEAREST;
      if (tex.mipmaps) minFilter = tex.smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
      if (anisoExt && tex.mipmaps && tex.smooth && tex.anisotropy > 1) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(tex.anisotropy, maxAnisotropy));
      }
    }
    if (tex.mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  }

  /**
   * Create a texture. Texture colours are sRGB; uv (0, 0) is the top-left texel of the source.
   * @param {HTMLCanvasElement|ImageBitmap|HTMLImageElement|{width:number,height:number,data:Uint8Array}} source
   * @param {{ repeat?: boolean, mipmaps?: boolean, smooth?: boolean, anisotropy?: number }} [textureOptions]
   * @returns {object} opaque texture handle (width and height are readable)
   */
  function createTexture(source, textureOptions) {
    const o = textureOptions || {};
    const tex = {
      width: 0,
      height: 0,
      glTexture: null,
      source,
      repeat: !!o.repeat,
      mipmaps: o.mipmaps !== false,
      smooth: o.smooth !== false,
      anisotropy: o.anisotropy !== undefined ? Number(o.anisotropy) : 4,
    };
    textures.add(tex);
    uploadTexture(tex);
    return tex;
  }

  /**
   * Replace the pixels of a texture (the size may change).
   * @param {object} texture
   * @param {HTMLCanvasElement|ImageBitmap|HTMLImageElement|{width:number,height:number,data:Uint8Array}} source
   */
  function updateTexture(texture, source) {
    texture.source = source;
    uploadTexture(texture);
  }

  /**
   * Free a texture.
   * @param {object} texture
   */
  function destroyTexture(texture) {
    if (!texture || !textures.delete(texture)) return;
    if (!contextLost && texture.glTexture) {
      gl.deleteTexture(texture.glTexture);
      invalidateState();
    }
    texture.glTexture = null;
    texture.source = null;
  }

  // ------------------------------------------------------------ sizing and quality
  // Last known CSS size of the canvas, see resize().
  let cssW = 0;
  let cssH = 0;
  let cssSizeStale = true;
  let sizeObserver = null;
  function markCssSizeStale() {
    cssSizeStale = true;
  }
  if (typeof ResizeObserver === 'function') {
    try {
      sizeObserver = new ResizeObserver(markCssSizeStale);
      sizeObserver.observe(canvas);
    } catch (err) {
      sizeObserver = null;
    }
  }
  // The observer reports after the frame callbacks of the same frame; the window event comes before them,
  // so a window or orientation change is picked up without a one-frame delay.
  const sizeEvents = sizeObserver && typeof addEventListener === 'function';
  if (sizeEvents) addEventListener('resize', markCssSizeStale, false);

  /**
   * Match the drawing buffer to the canvas' CSS size * pixelRatio * renderScale. Call every frame.
   * @returns {boolean} true when the drawing buffer size changed
   */
  function resize() {
    const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
    const ratio = Math.min(dpr, maxPixelRatio);
    if (renderer.pixelRatio !== ratio) renderer.pixelRatio = ratio;
    // Reading the client size forces the browser to lay the page out, which is costly right after the HUD
    // wrote to the DOM. So the size is read again only after the canvas (or the window) reported a change,
    // or while it has no size yet. Without a ResizeObserver it is read on every call, as before.
    if (cssSizeStale || !sizeObserver || !(cssW > 0 && cssH > 0)) {
      cssSizeStale = false;
      cssW = canvas.clientWidth;
      cssH = canvas.clientHeight;
    }
    let changed = false;
    if (cssW > 0 && cssH > 0) {
      const w = Math.min(maxTextureSize, Math.max(1, Math.round(cssW * ratio * renderScale)));
      const h = Math.min(maxTextureSize, Math.max(1, Math.round(cssH * ratio * renderScale)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        changed = true;
      }
    }
    const bufferW = gl.drawingBufferWidth || canvas.width;
    const bufferH = gl.drawingBufferHeight || canvas.height;
    if (renderer.width !== bufferW) renderer.width = bufferW;
    if (renderer.height !== bufferH) renderer.height = bufferH;
    return changed;
  }

  /**
   * Dynamic resolution multiplier. Takes effect at the next resize().
   * @param {number} s 0.5..1
   */
  function setRenderScale(s) {
    const v = Number(s);
    if (!(v > 0)) return;
    renderScale = v < 0.5 ? 0.5 : v > 1 ? 1 : v;
    renderer.renderScale = renderScale;
  }

  /**
   * Shadow quality: 'low' (no shadow pass), 'medium' (1024 map, 2x2 PCF), 'high' (full map, 3x3 PCF).
   * @param {'low'|'medium'|'high'} q
   */
  function setQuality(q) {
    if (QUALITIES.indexOf(q) < 0 || q === quality) return;
    quality = q;
    renderer.quality = q;
    shadowDirty = true;
  }

  // ------------------------------------------------------------ frame set-up
  function extractFrustum() {
    const m = viewProj;
    const f = frustum;
    // left, right, bottom, top, near, far: row 3 +/- row 0..2
    for (let axis = 0; axis < 3; axis++) {
      for (let side = 0; side < 2; side++) {
        const sgn = side === 0 ? 1 : -1;
        let a = m[3] + sgn * m[axis];
        let b = m[7] + sgn * m[4 + axis];
        let c = m[11] + sgn * m[8 + axis];
        let d = m[15] + sgn * m[12 + axis];
        const len = Math.sqrt(a * a + b * b + c * c) || 1;
        a /= len; b /= len; c /= len; d /= len;
        const o = (axis * 2 + side) * 4;
        f[o] = a; f[o + 1] = b; f[o + 2] = c; f[o + 3] = d;
      }
    }
  }

  /** Orthographic light matrix over the shadow sphere, snapped to whole shadow texels. */
  function computeShadowMatrices() {
    const sv = shadowVolume;
    const R = sv[SV_RADIUS];
    const sunX = uSunDir[0], sunY = uSunDir[1], sunZ = uSunDir[2];
    // Light basis: z toward the sun, x and y span the shadow map.
    let upX = 0, upY = 1, upZ = 0;
    if (sunY > 0.99 || sunY < -0.99) {
      upY = 0;
      upZ = 1;
    }
    let xx = upY * sunZ - upZ * sunY;
    let xy = upZ * sunX - upX * sunZ;
    let xz = upX * sunY - upY * sunX;
    const xl = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = sunY * xz - sunZ * xy;
    const yy = sunZ * xx - sunX * xz;
    const yz = sunX * xy - sunY * xx;
    sv[SV_AXIS_X] = xx; sv[SV_AXIS_X + 1] = xy; sv[SV_AXIS_X + 2] = xz;
    sv[SV_AXIS_Y] = yx; sv[SV_AXIS_Y + 1] = yy; sv[SV_AXIS_Y + 2] = yz;

    const centreX = uShadowSphere[0], centreY = uShadowSphere[1], centreZ = uShadowSphere[2];
    const texelWorld = (2 * R) / shadowSize;
    const cx = xx * centreX + xy * centreY + xz * centreZ;
    const cy = yx * centreX + yy * centreY + yz * centreZ;
    const cz = sunX * centreX + sunY * centreY + sunZ * centreZ;
    // Snapping keeps world-space texels fixed while the centre moves: no shimmer.
    const sx = Math.round(cx / texelWorld) * texelWorld;
    const sy = Math.round(cy / texelWorld) * texelWorld;
    const nearZ = cz + R + R; // toward the sun; casters beyond it are pancaked
    const farZ = cz - R;
    sv[SV_SNAP_X] = sx;
    sv[SV_SNAP_Y] = sy;
    sv[SV_FAR_Z] = farZ;

    const m = lightViewProj;
    const invR = 1 / R;
    const k = -2 / (nearZ - farZ);
    m[0] = xx * invR; m[4] = xy * invR; m[8] = xz * invR; m[12] = -sx * invR;
    m[1] = yx * invR; m[5] = yy * invR; m[9] = yz * invR; m[13] = -sy * invR;
    m[2] = sunX * k; m[6] = sunY * k; m[10] = sunZ * k; m[14] = (nearZ + farZ) / (nearZ - farZ);
    m[3] = 0; m[7] = 0; m[11] = 0; m[15] = 1;

    // Clip [-1, 1] -> texture [0, 1] for xyz.
    const s = shadowMat;
    for (let col = 0; col < 4; col++) {
      const o = col * 4;
      const add = col === 3 ? 0.5 : 0;
      s[o] = m[o] * 0.5 + add;
      s[o + 1] = m[o + 1] * 0.5 + add;
      s[o + 2] = m[o + 2] * 0.5 + add;
      s[o + 3] = m[o + 3];
    }

    const high = quality === 'high';
    uShadowInfo[0] = high ? 2 : 1;
    uShadowInfo[1] = 1 / shadowSize;
    uShadowInfo[2] = (texelWorld * 0.3) / (nearZ - farZ);
    // Bias budget: the kernel reaches 2 texels (3x3) or 1.5 texels (2x2) from the sample on each axis.
    uShadowInfo[3] = texelWorld * (high ? 2.0 : 1.5);
  }

  /**
   * Start a frame. Everything in `frame` is copied, so the caller may reuse it.
   * @param {FrameParams} frame
   */
  function begin(frame) {
    frameId++;
    if (shadowDirty) allocShadowMap();

    view.set(frame.view);
    proj.set(frame.proj);
    m4.multiply(viewProj, proj, view);
    if (!m4.invert(invViewProj, viewProj)) m4.identity(invViewProj);
    const cam = frame.cameraPos || ORIGIN;
    uCameraPos[0] = cam[0]; uCameraPos[1] = cam[1]; uCameraPos[2] = cam[2];
    uCamRight[0] = view[0]; uCamRight[1] = view[4]; uCamRight[2] = view[8];
    uCamUp[0] = view[1]; uCamUp[1] = view[5]; uCamUp[2] = view[9];

    const sd = frame.sunDir || DEFAULT_SUN_DIR;
    const sl = Math.sqrt(sd[0] * sd[0] + sd[1] * sd[1] + sd[2] * sd[2]) || 1;
    uSunDir[0] = sd[0] / sl; uSunDir[1] = sd[1] / sl; uSunDir[2] = sd[2] / sl;

    linearize(uSunColor, frame.sunColor || DEFAULT_SUN_COLOR);
    uSun[0] = uSunColor[0]; uSun[1] = uSunColor[1]; uSun[2] = uSunColor[2];
    uSun[3] = frame.sunDisk === false ? 0 : 1;
    linearize(uAmbientSky, frame.ambientSky || DEFAULT_AMBIENT_SKY);
    linearize(uAmbientGround, frame.ambientGround || DEFAULT_AMBIENT_GROUND);
    linearize(uSkyHorizon, frame.skyHorizon || DEFAULT_SKY_HORIZON);
    linearize(uSkyTop, frame.skyTop || DEFAULT_SKY_TOP);
    linearize(uFog, frame.fogColor || frame.skyHorizon || DEFAULT_SKY_HORIZON);
    uFog[3] = frame.fogDensity > 0 ? frame.fogDensity : 0;

    const sc = frame.shadowCenter || cam;
    const radius = frame.shadowRadius > 0 ? frame.shadowRadius : 60;
    uShadowSphere[0] = sc[0]; uShadowSphere[1] = sc[1]; uShadowSphere[2] = sc[2];
    uShadowSphere[3] = 1 / (radius * radius);
    shadowVolume[SV_RADIUS] = radius;

    extractFrustum();
    shadowsOn = quality !== 'low' && shadowOk && !contextLost;
    if (shadowsOn) {
      computeShadowMatrices();
    } else {
      uShadowInfo[0] = 0;
    }

    itemCount = 0;
    instCount = 0;
    opaquePlainCount = 0;
    opaqueInstCount = 0;
    decalCount = 0;
    transparentCount = 0;
    casterCount = 0;
    alphaCount = 0;
    addCount = 0;
    culled = 0;
  }

  // ------------------------------------------------------------ draw submission
  function nextItem() {
    let item = items[itemCount];
    if (!item) {
      // Only references, small integers and booleans in here; the numbers are in itemData.
      item = {
        mesh: null,
        texture: null,
        instanced: false,
        base: 0, // offset of this draw's record in itemData
        instStart: 0,
        instCount: 1,
        pass: 0, // 0 opaque, 1 decal, 2 transparent
        castShadow: false,
        dither: false, // alpha < 1: dithered shadow
        doubleSided: false,
        flip: false,
      };
      items[itemCount] = item;
    }
    return item;
  }

  /** Copy the per-draw options into a pooled item and its record. False when the draw is invisible (alpha 0). */
  function readOpts(item, mesh, opts, base) {
    let alpha = 1, emissive = 0, specular = 0;
    let tr = 1, tg = 1, tb = 1;
    let cast = true, receive = 1, doubleSided = false, depthBias = false, forceTransparent = false;
    let texture = null;
    if (opts) {
      const tint = opts.tint;
      if (tint) {
        tr = tint[0]; tg = tint[1]; tb = tint[2];
      }
      // Each option is read exactly once: a property load may box a fractional number.
      const a = opts.alpha;
      if (a !== undefined) alpha = a < 0 ? 0 : a > 1 ? 1 : +a;
      const e = opts.emissive;
      if (e !== undefined) emissive = e < 0 ? 0 : e > 1 ? 1 : +e;
      const sp = opts.specular;
      if (sp !== undefined) specular = sp > 0 ? +sp : 0;
      if (opts.castShadow === false) cast = false;
      if (opts.receiveShadow === false) receive = 0;
      if (opts.doubleSided) doubleSided = true;
      if (opts.depthBias) depthBias = true;
      if (opts.transparent) forceTransparent = true;
      if (opts.texture) texture = opts.texture;
    }
    const useTexture = texture !== null && !!texture.glTexture && mesh.hasUv;
    const d = itemData;
    d[base + ITEM_TINT] = tr;
    d[base + ITEM_TINT + 1] = tg;
    d[base + ITEM_TINT + 2] = tb;
    d[base + ITEM_TINT + 3] = alpha;
    d[base + ITEM_PARAMS] = emissive;
    d[base + ITEM_PARAMS + 1] = specular;
    d[base + ITEM_PARAMS + 2] = useTexture ? 1 : 0;
    d[base + ITEM_PARAMS + 3] = receive;
    item.texture = useTexture ? texture : null;
    item.doubleSided = doubleSided;
    item.pass = depthBias ? 1 : (alpha < 1 || forceTransparent) ? 2 : 0;
    item.dither = alpha < 1;
    // Decals never cast; nearly invisible things throw no shadow at all.
    item.castShadow = shadowsOn && cast && !depthBias && alpha >= 0.125;
    return alpha > 0;
  }

  function addToPass(item) {
    if (item.pass === 1) decals[decalCount++] = item;
    else if (item.pass === 2) transparents[transparentCount++] = item;
    else if (item.instanced) opaqueInst[opaqueInstCount++] = item;
    else opaquePlain[opaquePlainCount++] = item;
  }

  /**
   * Queue one mesh. The matrix and the options are copied.
   * @param {object} mesh handle from createMesh
   * @param {Float32Array} modelMatrix column-major 4x4
   * @param {object} [opts] { tint, emissive, alpha, castShadow, receiveShadow, texture, doubleSided, depthBias, specular }
   */
  function draw(mesh, modelMatrix, opts) {
    if (!mesh || mesh.indexCount === 0) return;
    const base = itemCount * ITEM_FLOATS;
    if (base + ITEM_FLOATS > itemData.length) itemData = growFloats(itemData, base + ITEM_FLOATS, base);
    const item = nextItem();
    if (!readOpts(item, mesh, opts, base)) return;

    const m = modelMatrix;
    const a0 = m[0], a1 = m[1], a2 = m[2];
    const a4 = m[4], a5 = m[5], a6 = m[6];
    const a8 = m[8], a9 = m[9], a10 = m[10];
    const tx = m[12], ty = m[13], tz = m[14];

    // World-space bounding sphere.
    const bounds = mesh.bounds;
    const bc = bounds.center;
    const bx = bc[0], by = bc[1], bz = bc[2];
    const wx = a0 * bx + a4 * by + a8 * bz + tx;
    const wy = a1 * bx + a5 * by + a9 * bz + ty;
    const wz = a2 * bx + a6 * by + a10 * bz + tz;
    let scale2 = a0 * a0 + a1 * a1 + a2 * a2;
    const s1 = a4 * a4 + a5 * a5 + a6 * a6;
    const s2 = a8 * a8 + a9 * a9 + a10 * a10;
    if (s1 > scale2) scale2 = s1;
    if (s2 > scale2) scale2 = s2;
    const radius = bounds.radius * Math.sqrt(scale2);

    // Camera frustum (kept inline: a call would box its number arguments).
    let visible = true;
    const f = frustum;
    for (let i = 0; i < 24; i += 4) {
      if (f[i] * wx + f[i + 1] * wy + f[i + 2] * wz + f[i + 3] < -radius) {
        visible = false;
        break;
      }
    }
    // Shadow volume, conservative: anything between the sun and the covered box may cast into it.
    let casts = item.castShadow;
    if (casts) {
      const sv = shadowVolume;
      const reach = sv[SV_RADIUS] + radius;
      const lx = sv[SV_AXIS_X] * wx + sv[SV_AXIS_X + 1] * wy + sv[SV_AXIS_X + 2] * wz - sv[SV_SNAP_X];
      const ly = sv[SV_AXIS_Y] * wx + sv[SV_AXIS_Y + 1] * wy + sv[SV_AXIS_Y + 2] * wz - sv[SV_SNAP_Y];
      const lz = uSunDir[0] * wx + uSunDir[1] * wy + uSunDir[2] * wz;
      casts = lx <= reach && lx >= -reach && ly <= reach && ly >= -reach && lz + radius >= sv[SV_FAR_Z];
    }
    if (!visible && !casts) {
      culled++;
      return;
    }

    itemCount++;
    const d = itemData;
    d[base] = a0; d[base + 1] = a1; d[base + 2] = a2; d[base + 3] = m[3];
    d[base + 4] = a4; d[base + 5] = a5; d[base + 6] = a6; d[base + 7] = m[7];
    d[base + 8] = a8; d[base + 9] = a9; d[base + 10] = a10; d[base + 11] = m[11];
    d[base + 12] = tx; d[base + 13] = ty; d[base + 14] = tz; d[base + 15] = m[15];
    const dx = tx - uCameraPos[0], dy = ty - uCameraPos[1], dz = tz - uCameraPos[2];
    d[base + ITEM_SORT] = dx * dx + dy * dy + dz * dz;

    item.mesh = mesh;
    item.instanced = false;
    item.base = base;
    item.instCount = 1;
    // A mirrored matrix flips the winding.
    item.flip = a0 * (a5 * a10 - a6 * a9) - a4 * (a1 * a10 - a2 * a9) + a8 * (a1 * a6 - a2 * a5) < 0;

    if (visible) addToPass(item);
    if (casts) casters[casterCount++] = item;
  }

  /**
   * Queue `count` instances of one mesh. Matrices and colours are copied.
   * @param {object} mesh handle from createMesh
   * @param {Float32Array} matrices 16 floats per instance
   * @param {number} count
   * @param {object} [opts] same as draw(), plus colors: Float32Array(4 * count) RGBA multipliers
   */
  function drawInstanced(mesh, matrices, count, opts) {
    if (!mesh || mesh.indexCount === 0 || !(count > 0)) return;
    const base = itemCount * ITEM_FLOATS;
    if (base + ITEM_FLOATS > itemData.length) itemData = growFloats(itemData, base + ITEM_FLOATS, base);
    const item = nextItem();
    if (!readOpts(item, mesh, opts, base)) return;
    itemCount++;

    const start = instCount;
    const needed = (start + count) * INSTANCE_FLOATS;
    if (needed > instData.length) instData = growFloats(instData, needed, start * INSTANCE_FLOATS);
    const d = instData;
    const colors = opts && opts.colors ? opts.colors : null;
    let sumX = 0, sumY = 0, sumZ = 0;
    for (let i = 0, s = 0, c = 0, o = start * INSTANCE_FLOATS; i < count; i++, s += 16, c += 4, o += INSTANCE_FLOATS) {
      d[o] = matrices[s]; d[o + 1] = matrices[s + 1]; d[o + 2] = matrices[s + 2]; d[o + 3] = matrices[s + 3];
      d[o + 4] = matrices[s + 4]; d[o + 5] = matrices[s + 5]; d[o + 6] = matrices[s + 6]; d[o + 7] = matrices[s + 7];
      d[o + 8] = matrices[s + 8]; d[o + 9] = matrices[s + 9]; d[o + 10] = matrices[s + 10]; d[o + 11] = matrices[s + 11];
      const px = matrices[s + 12], py = matrices[s + 13], pz = matrices[s + 14];
      d[o + 12] = px; d[o + 13] = py; d[o + 14] = pz; d[o + 15] = matrices[s + 15];
      sumX += px; sumY += py; sumZ += pz;
      if (colors) {
        d[o + 16] = colors[c]; d[o + 17] = colors[c + 1]; d[o + 18] = colors[c + 2]; d[o + 19] = colors[c + 3];
      } else {
        d[o + 16] = 1; d[o + 17] = 1; d[o + 18] = 1; d[o + 19] = 1;
      }
    }
    instCount += count;

    // Sort key for the transparent pass: the centroid of the instance origins.
    const dx = sumX / count - uCameraPos[0], dy = sumY / count - uCameraPos[1], dz = sumZ / count - uCameraPos[2];
    itemData[base + ITEM_SORT] = dx * dx + dy * dy + dz * dz;

    item.mesh = mesh;
    item.instanced = true;
    item.base = base;
    item.instStart = start;
    item.instCount = count;
    item.flip = false;

    addToPass(item);
    if (item.castShadow) casters[casterCount++] = item;
  }

  /**
   * Queue camera-facing soft round sprites. The data is copied.
   * @param {Float32Array} data 8 floats per particle: x, y, z, size (diameter, world units), r, g, b, a
   * @param {number} count
   * @param {{ additive?: boolean }} [particleOptions]
   */
  function drawParticles(data, count, particleOptions) {
    if (!(count > 0)) return;
    const n = count * PARTICLE_FLOATS;
    if (particleOptions && particleOptions.additive) {
      const used = addCount * PARTICLE_FLOATS;
      if (used + n > addParticles.length) addParticles = growFloats(addParticles, used + n, used);
      const dst = addParticles;
      if (data.length === n) dst.set(data, used);
      else for (let i = 0; i < n; i++) dst[used + i] = data[i];
      addCount += count;
    } else {
      const used = alphaCount * PARTICLE_FLOATS;
      if (used + n > alphaParticles.length) alphaParticles = growFloats(alphaParticles, used + n, used);
      const dst = alphaParticles;
      if (data.length === n) dst.set(data, used);
      else for (let i = 0; i < n; i++) dst[used + i] = data[i];
      alphaCount += count;
    }
  }

  // ------------------------------------------------------------ frame execution
  /** Order the alpha particles far to near (counting sort on view depth) into alphaSorted. */
  function sortAlphaParticles() {
    const count = alphaCount;
    const src = alphaParticles;
    if (alphaSorted.length < src.length) alphaSorted = new Float32Array(src.length);
    if (sortKeys.length < count) {
      sortKeys = new Float32Array(Math.max(count, sortKeys.length * 2));
      sortBucket = new Uint16Array(sortKeys.length);
    }
    const dst = alphaSorted;
    const keys = sortKeys;
    const bucketOf = sortBucket;
    // View-space depth along the camera's forward axis.
    const fx = -view[2], fy = -view[6], fz = -view[10];
    let minD = Infinity, maxD = -Infinity;
    for (let i = 0, p = 0; i < count; i++, p += PARTICLE_FLOATS) {
      keys[i] = src[p] * fx + src[p + 1] * fy + src[p + 2] * fz;
      const depth = keys[i]; // as stored (float32), so that the bucket index below stays in range
      if (depth < minD) minD = depth;
      if (depth > maxD) maxD = depth;
    }
    const range = maxD - minD;
    if (!(range > 1e-6)) {
      for (let i = 0, n = count * PARTICLE_FLOATS; i < n; i++) dst[i] = src[i];
      return;
    }
    const starts = bucketStart;
    starts.fill(0);
    const scale = (SORT_BUCKETS - 1) / range;
    for (let i = 0; i < count; i++) {
      let bucket = ((maxD - keys[i]) * scale) | 0;
      if (bucket > SORT_BUCKETS - 1) bucket = SORT_BUCKETS - 1;
      bucketOf[i] = bucket;
      starts[bucket]++;
    }
    let total = 0;
    for (let b = 0; b < SORT_BUCKETS; b++) {
      const n = starts[b];
      starts[b] = total;
      total += n;
    }
    for (let i = 0, p = 0; i < count; i++, p += PARTICLE_FLOATS) {
      const o = starts[bucketOf[i]]++ * PARTICLE_FLOATS;
      dst[o] = src[p]; dst[o + 1] = src[p + 1]; dst[o + 2] = src[p + 2]; dst[o + 3] = src[p + 3];
      dst[o + 4] = src[p + 4]; dst[o + 5] = src[p + 5]; dst[o + 6] = src[p + 6]; dst[o + 7] = src[p + 7];
    }
  }

  function uploadStreams() {
    if (instCount > 0) {
      bindArrayBuffer(instanceBuffer);
      if (instData.byteLength > instanceGpuBytes) {
        gl.bufferData(gl.ARRAY_BUFFER, instData.byteLength, gl.DYNAMIC_DRAW);
        instanceGpuBytes = instData.byteLength;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData, 0, instCount * INSTANCE_FLOATS);
    }
    if (alphaCount > 0) {
      sortAlphaParticles();
      bindArrayBuffer(particleBufAlpha);
      if (alphaSorted.byteLength > particleGpuAlpha) {
        gl.bufferData(gl.ARRAY_BUFFER, alphaSorted.byteLength, gl.DYNAMIC_DRAW);
        particleGpuAlpha = alphaSorted.byteLength;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, alphaSorted, 0, alphaCount * PARTICLE_FLOATS);
    }
    if (addCount > 0) {
      bindArrayBuffer(particleBufAdd);
      if (addParticles.byteLength > particleGpuAdd) {
        gl.bufferData(gl.ARRAY_BUFFER, addParticles.byteLength, gl.DYNAMIC_DRAW);
        particleGpuAdd = addParticles.byteLength;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, addParticles, 0, addCount * PARTICLE_FLOATS);
    }
  }

  /** Bind the instanced vertex array of a mesh with its instance attributes at `start`. */
  function bindInstanced(mesh, start) {
    if (!mesh.vaoInst) {
      mesh.vaoInst = buildMeshVao(mesh, true);
    } else {
      bindVao(mesh.vaoInst);
    }
    if (mesh.instBase !== start) {
      bindArrayBuffer(instanceBuffer);
      const o = start * INSTANCE_BYTES;
      gl.vertexAttribPointer(4, 4, gl.FLOAT, false, INSTANCE_BYTES, o);
      gl.vertexAttribPointer(5, 4, gl.FLOAT, false, INSTANCE_BYTES, o + 16);
      gl.vertexAttribPointer(6, 4, gl.FLOAT, false, INSTANCE_BYTES, o + 32);
      gl.vertexAttribPointer(7, 4, gl.FLOAT, false, INSTANCE_BYTES, o + 48);
      gl.vertexAttribPointer(8, 4, gl.FLOAT, false, INSTANCE_BYTES, o + 64);
      mesh.instBase = start;
    }
  }

  function drawCaster(item) {
    const mesh = item.mesh;
    if (mesh.vao === null) return; // destroyed after it was queued
    const dither = item.dither;
    const prog = item.instanced
      ? (dither ? depthInstDither : depthInst)
      : (dither ? depthPlainDither : depthPlain);
    if (stProgram !== prog.program) {
      gl.useProgram(prog.program);
      stProgram = prog.program;
    }
    if (prog.frame !== frameId) {
      prog.frame = frameId;
      gl.uniformMatrix4fv(prog.u.uLightViewProj, false, lightViewProj);
      prog.last[8] = NaN;
    }
    if (dither) {
      const a = item.base + ITEM_TINT + 3;
      if (prog.last[8] !== itemData[a]) {
        gl.uniform1fv(prog.u.uAlpha, itemData, a, 1);
        prog.last[8] = itemData[a];
      }
    }
    if (item.instanced) {
      bindInstanced(mesh, item.instStart);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.indexCount, mesh.indexType, 0, item.instCount);
    } else {
      gl.uniformMatrix4fv(prog.u.uModel, false, itemData, item.base, 16);
      bindVao(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.indexCount, mesh.indexType, 0);
    }
    statDraws++;
    statShadowDraws++;
    statTris += mesh.triangleCount * item.instCount;
  }

  function renderShadowPass() {
    // The map must not be bound for sampling while it is the render target.
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.viewport(0, 0, shadowSize, shadowSize);
    setDepthWrite(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    setBlend(0);
    setCull(false); // both faces: open and one-sided meshes still cast
    setFrontCW(false);
    setPolyOffset(1);
    for (let i = 0; i < casterCount; i++) drawCaster(casters[i]);
    setPolyOffset(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function useLit(prog) {
    if (stProgram !== prog.program) {
      gl.useProgram(prog.program);
      stProgram = prog.program;
    }
    if (prog.frame === frameId) return;
    prog.frame = frameId;
    const u = prog.u;
    gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
    gl.uniformMatrix4fv(u.uShadowMat, false, shadowMat);
    gl.uniform3fv(u.uSunDir, uSunDir);
    gl.uniform3fv(u.uSunColor, uSunColor);
    gl.uniform3fv(u.uAmbientSky, uAmbientSky);
    gl.uniform3fv(u.uAmbientGround, uAmbientGround);
    gl.uniform3fv(u.uCameraPos, uCameraPos);
    gl.uniform4fv(u.uFog, uFog);
    gl.uniform4fv(u.uShadowInfo, uShadowInfo);
    gl.uniform4fv(u.uShadowSphere, uShadowSphere);
    prog.last.fill(NaN);
  }

  function drawLit(item) {
    const mesh = item.mesh;
    if (mesh.vao === null) return; // destroyed after it was queued
    const prog = item.instanced ? litInst : litPlain;
    useLit(prog);
    const u = prog.u;
    const d = itemData;
    const base = item.base;
    const last = prog.last;

    const tex = item.texture;
    if (tex !== null) bindTexture0(tex.glTexture || whiteTex);
    const p = base + ITEM_PARAMS;
    if (last[4] !== d[p] || last[5] !== d[p + 1] || last[6] !== d[p + 2] || last[7] !== d[p + 3]) {
      gl.uniform4fv(u.uParams, d, p, 4);
      last[4] = d[p]; last[5] = d[p + 1]; last[6] = d[p + 2]; last[7] = d[p + 3];
    }
    const t = base + ITEM_TINT;
    if (last[0] !== d[t] || last[1] !== d[t + 1] || last[2] !== d[t + 2] || last[3] !== d[t + 3]) {
      gl.uniform4fv(u.uTint, d, t, 4);
      last[0] = d[t]; last[1] = d[t + 1]; last[2] = d[t + 2]; last[3] = d[t + 3];
    }
    setCull(!item.doubleSided);
    setFrontCW(item.flip);

    if (item.instanced) {
      bindInstanced(mesh, item.instStart);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.indexCount, mesh.indexType, 0, item.instCount);
    } else {
      gl.uniformMatrix4fv(u.uModel, false, d, base, 16);
      bindVao(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.indexCount, mesh.indexType, 0);
    }
    statDraws++;
    statTris += mesh.triangleCount * item.instCount;
  }

  function renderMainPass() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.activeTexture(gl.TEXTURE0);
    bindTexture0(whiteTex);
    setDepthWrite(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    setBlend(0);
    setPolyOffset(0);
    setFrontCW(false);
    setCull(true);

    // Sky: far plane, no depth test, no depth write.
    gl.disable(gl.DEPTH_TEST);
    setDepthWrite(false);
    gl.useProgram(skyProg.program);
    stProgram = skyProg.program;
    gl.uniformMatrix4fv(skyProg.u.uInvViewProj, false, invViewProj);
    gl.uniform3fv(skyProg.u.uSkyTop, uSkyTop);
    gl.uniform3fv(skyProg.u.uSkyHorizon, uSkyHorizon);
    gl.uniform3fv(skyProg.u.uSunDir, uSunDir);
    gl.uniform4fv(skyProg.u.uSun, uSun);
    bindVao(skyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    statDraws++;
    statTris++;
    gl.enable(gl.DEPTH_TEST);
    setDepthWrite(true);

    // Opaque.
    for (let i = 0; i < opaquePlainCount; i++) drawLit(opaquePlain[i]);
    for (let i = 0; i < opaqueInstCount; i++) drawLit(opaqueInst[i]);

    // Decals: coplanar with what they lie on, in call order.
    if (decalCount > 0) {
      setBlend(1);
      setDepthWrite(false);
      setPolyOffset(2);
      for (let i = 0; i < decalCount; i++) drawLit(decals[i]);
      setPolyOffset(0);
    }

    // Transparent: back to front by model origin (insertion sort, the list is short).
    if (transparentCount > 0) {
      for (let i = 1; i < transparentCount; i++) {
        const item = transparents[i];
        const key = itemData[item.base + ITEM_SORT];
        let j = i - 1;
        while (j >= 0 && itemData[transparents[j].base + ITEM_SORT] < key) {
          transparents[j + 1] = transparents[j];
          j--;
        }
        transparents[j + 1] = item;
      }
      setBlend(1);
      setDepthWrite(false);
      for (let i = 0; i < transparentCount; i++) drawLit(transparents[i]);
    }

    // Particles: alpha blended (sorted), then additive.
    if (alphaCount > 0 || addCount > 0) {
      const u = particleProg.u;
      gl.useProgram(particleProg.program);
      stProgram = particleProg.program;
      gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
      gl.uniform3fv(u.uCamRight, uCamRight);
      gl.uniform3fv(u.uCamUp, uCamUp);
      gl.uniform3fv(u.uCameraPos, uCameraPos);
      gl.uniform4fv(u.uFog, uFog);
      setCull(false);
      setDepthWrite(false);
      if (alphaCount > 0) {
        setBlend(1);
        gl.uniform1f(u.uAdditive, 0);
        bindVao(particleVaoAlpha);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, alphaCount);
        statDraws++;
        statTris += alphaCount * 2;
      }
      if (addCount > 0) {
        setBlend(2);
        gl.uniform1f(u.uAdditive, 1);
        bindVao(particleVaoAdd);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, addCount);
        statDraws++;
        statTris += addCount * 2;
      }
    }

    setBlend(0);
    setDepthWrite(true);
    bindVao(null);
  }

  /** Run the frame: shadow pass, sky, opaque, decals, transparent, particles. */
  function end() {
    statDraws = 0;
    statTris = 0;
    statShadowDraws = 0;
    if (!contextLost) {
      invalidateState();
      uploadStreams();
      if (shadowsOn) renderShadowPass();
      renderMainPass();
    }
    const stats = renderer.stats;
    stats.drawCalls = statDraws;
    stats.triangles = statTris;
    stats.instances = instCount;
    stats.particles = alphaCount + addCount;
    stats.shadowDrawCalls = statShadowDraws;
    stats.culled = culled;
  }

  // ------------------------------------------------------------ context loss
  function handleContextLost(event) {
    event.preventDefault();
    contextLost = true;
    renderer.contextLost = true;
    if (typeof renderer.onContextLost === 'function') renderer.onContextLost(event);
  }

  function handleContextRestored() {
    // The upload helpers below only work with the private flag cleared; the public one stays true until
    // every GPU resource exists again, so code outside never sees a half rebuilt renderer.
    contextLost = false;
    initGL();
    for (const mesh of meshes) {
      mesh.vbo = null;
      mesh.ibo = null;
      mesh.vao = null;
      mesh.vaoInst = null;
      mesh.instBase = -1;
      uploadMesh(mesh);
    }
    for (const tex of textures) {
      tex.glTexture = null;
      try {
        uploadTexture(tex);
      } catch (err) {
        // The source is gone (closed bitmap, detached canvas): the draw falls back to plain vertex colours.
        tex.glTexture = null;
      }
    }
    invalidateState();
    cssSizeStale = true;
    resize();
    renderer.contextLost = false;
    if (typeof renderer.onContextRestored === 'function') renderer.onContextRestored();
  }

  /** Release every GPU object and stop listening for context events. */
  function dispose() {
    canvas.removeEventListener('webglcontextlost', handleContextLost, false);
    canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
    if (sizeEvents) removeEventListener('resize', markCssSizeStale, false);
    if (sizeObserver) {
      sizeObserver.disconnect();
      sizeObserver = null;
    }
    for (const mesh of Array.from(meshes)) destroyMesh(mesh);
    for (const tex of Array.from(textures)) destroyTexture(tex);
    if (contextLost) return;
    const programs = [litPlain, litInst, depthPlain, depthInst, depthPlainDither, depthInstDither, skyProg, particleProg];
    for (let i = 0; i < programs.length; i++) if (programs[i]) gl.deleteProgram(programs[i].program);
    gl.deleteVertexArray(skyVao);
    gl.deleteVertexArray(particleVaoAlpha);
    gl.deleteVertexArray(particleVaoAdd);
    gl.deleteBuffer(skyVbo);
    gl.deleteBuffer(quadVbo);
    gl.deleteBuffer(particleBufAlpha);
    gl.deleteBuffer(particleBufAdd);
    gl.deleteBuffer(instanceBuffer);
    gl.deleteTexture(whiteTex);
    gl.deleteTexture(shadowTex);
    gl.deleteFramebuffer(shadowFbo);
  }

  const renderer = {
    gl,
    width: 0,
    height: 0,
    pixelRatio: 1,
    renderScale: 1,
    quality,
    contextLost,
    stats: { drawCalls: 0, triangles: 0, instances: 0, particles: 0, shadowDrawCalls: 0, culled: 0 },
    onContextLost: null,
    onContextRestored: null,
    resize,
    setRenderScale,
    setQuality,
    createMesh,
    updateMesh,
    destroyMesh,
    createTexture,
    updateTexture,
    destroyTexture,
    begin,
    draw,
    drawInstanced,
    drawParticles,
    end,
    dispose,
  };

  canvas.addEventListener('webglcontextlost', handleContextLost, false);
  canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

  if (!contextLost) initGL();
  resize();
  return renderer;
}
