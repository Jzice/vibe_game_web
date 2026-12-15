// Math toolkit shared by every module: scalars, headings, seeded randomness,
// value noise, and small vec3 / mat4 / quat libraries.
//
// Conventions (the whole game relies on these):
//   - Right-handed, Y up, metres / seconds / radians.
//   - Top-down the map is (x, z); a 2D canvas maps x -> right, z -> down.
//   - Heading `yaw` is a rotation about +Y. yaw = 0 faces +Z.
//       forward = ( sin yaw, 0, cos yaw)
//       right   = (-cos yaw, 0, sin yaw)        (+X is on the LEFT of a car facing +Z)
//     Turning right DEcreases yaw; turning left INcreases it.
//   - Matrices are column-major Float32Array(16), as WebGL expects.
//   - Euler order used by m4.compose / quat.fromEuler: R = Ry(yaw) * Rx(pitch) * Rz(roll).
//       pitch > 0 tips the nose (+Z) down, roll > 0 leans the body to its right.

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

// ---------------------------------------------------------------- scalars
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));
/** Map v from [a,b] to [c,d], clamped. */
export const remap = (v, a, b, c, d) => c + (d - c) * clamp01(invLerp(a, b, v));
export const smoothstep = (a, b, v) => {
  const t = clamp01(invLerp(a, b, v));
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent exponential approach of a toward b. lambda ~ 1/time-constant. */
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
/** Move a toward b by at most maxDelta. */
export const moveToward = (a, b, maxDelta) =>
  Math.abs(b - a) <= maxDelta ? b : a + Math.sign(b - a) * maxDelta;
export const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

// ---------------------------------------------------------------- angles / headings
/** Wrap to (-PI, PI]. */
export const wrapAngle = (a) => {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
};
/** Shortest signed turn from `from` to `to`. */
export const angleDiff = (from, to) => wrapAngle(to - from);
export const lerpAngle = (a, b, t) => a + angleDiff(a, b) * t;
export const dampAngle = (a, b, lambda, dt) => a + angleDiff(a, b) * (1 - Math.exp(-lambda * dt));

export const fwdX = (yaw) => Math.sin(yaw);
export const fwdZ = (yaw) => Math.cos(yaw);
export const rightX = (yaw) => -Math.cos(yaw);
export const rightZ = (yaw) => Math.sin(yaw);
/** Heading that faces along (dx, dz). */
export const yawFromDir = (dx, dz) => Math.atan2(dx, dz);

// ---------------------------------------------------------------- randomness
/** Small fast seeded PRNG. Returns a function producing floats in [0, 1). */
export function mulberry32(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded RNG with helpers. Deterministic for a given seed. */
export function makeRng(seed = 1) {
  const next = mulberry32(seed);
  return {
    next,
    /** float in [a, b) */
    range: (a, b) => a + (b - a) * next(),
    /** integer in [a, b] inclusive */
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    sign: () => (next() < 0.5 ? -1 : 1),
    /** roughly normal, mean 0, sd ~1 */
    gauss: () => (next() + next() + next() + next() - 2) * 1.224744871,
    /** Fisher-Yates, in place */
    shuffle: (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = arr[i];
        arr[i] = arr[j];
        arr[j] = t;
      }
      return arr;
    },
  };
}

// ---------------------------------------------------------------- noise
/** Deterministic hash of two integers to [0, 1). */
export function hash2(ix, iy) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1). */
export function valueNoise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** Fractal value noise in [0, 1). */
export function fbm2(x, y, octaves = 4, lacunarity = 2, gain = 0.5) {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2(x, y);
    norm += amp;
    x = x * lacunarity + 17.13;
    y = y * lacunarity - 9.71;
    amp *= gain;
  }
  return sum / norm;
}

// ---------------------------------------------------------------- vec3
// Plain arrays or Float32Array(3). `out` may alias an input unless noted.
export const v3 = {
  create: (x = 0, y = 0, z = 0) => [x, y, z],
  set(o, x, y, z) { o[0] = x; o[1] = y; o[2] = z; return o; },
  copy(o, a) { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; return o; },
  add(o, a, b) { o[0] = a[0] + b[0]; o[1] = a[1] + b[1]; o[2] = a[2] + b[2]; return o; },
  sub(o, a, b) { o[0] = a[0] - b[0]; o[1] = a[1] - b[1]; o[2] = a[2] - b[2]; return o; },
  scale(o, a, s) { o[0] = a[0] * s; o[1] = a[1] * s; o[2] = a[2] * s; return o; },
  /** o = a + b * s */
  addScaled(o, a, b, s) { o[0] = a[0] + b[0] * s; o[1] = a[1] + b[1] * s; o[2] = a[2] + b[2] * s; return o; },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross(o, a, b) {
    const x = a[1] * b[2] - a[2] * b[1];
    const y = a[2] * b[0] - a[0] * b[2];
    const z = a[0] * b[1] - a[1] * b[0];
    o[0] = x; o[1] = y; o[2] = z;
    return o;
  },
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  lenSq: (a) => a[0] * a[0] + a[1] * a[1] + a[2] * a[2],
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  normalize(o, a) {
    const l = Math.hypot(a[0], a[1], a[2]);
    if (l > 1e-9) { o[0] = a[0] / l; o[1] = a[1] / l; o[2] = a[2] / l; } else { o[0] = 0; o[1] = 0; o[2] = 0; }
    return o;
  },
  lerp(o, a, b, t) {
    o[0] = a[0] + (b[0] - a[0]) * t;
    o[1] = a[1] + (b[1] - a[1]) * t;
    o[2] = a[2] + (b[2] - a[2]) * t;
    return o;
  },
  /** Transform a point (w = 1) by a mat4. */
  transformPoint(o, a, m) {
    const x = a[0], y = a[1], z = a[2];
    o[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    o[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    o[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    return o;
  },
  /** Transform a direction (w = 0) by a mat4. */
  transformDir(o, a, m) {
    const x = a[0], y = a[1], z = a[2];
    o[0] = m[0] * x + m[4] * y + m[8] * z;
    o[1] = m[1] * x + m[5] * y + m[9] * z;
    o[2] = m[2] * x + m[6] * y + m[10] * z;
    return o;
  },
};

// ---------------------------------------------------------------- mat4
export const m4 = {
  create() {
    const o = new Float32Array(16);
    o[0] = o[5] = o[10] = o[15] = 1;
    return o;
  },
  identity(o) {
    o.fill(0);
    o[0] = o[5] = o[10] = o[15] = 1;
    return o;
  },
  copy(o, a) { o.set(a); return o; },

  /** o = a * b (apply b first, then a). o may alias a or b. */
  multiply(o, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let i = 0; i < 16; i += 4) {
      const b0 = b[i], b1 = b[i + 1], b2 = b[i + 2], b3 = b[i + 3];
      o[i] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      o[i + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      o[i + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      o[i + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    }
    return o;
  },

  translation(o, x, y, z) {
    m4.identity(o);
    o[12] = x; o[13] = y; o[14] = z;
    return o;
  },
  scaling(o, x, y, z) {
    o.fill(0);
    o[0] = x; o[5] = y; o[10] = z; o[15] = 1;
    return o;
  },
  rotationX(o, a) {
    const c = Math.cos(a), s = Math.sin(a);
    m4.identity(o);
    o[5] = c; o[6] = s; o[9] = -s; o[10] = c;
    return o;
  },
  rotationY(o, a) {
    const c = Math.cos(a), s = Math.sin(a);
    m4.identity(o);
    o[0] = c; o[2] = -s; o[8] = s; o[10] = c;
    return o;
  },
  rotationZ(o, a) {
    const c = Math.cos(a), s = Math.sin(a);
    m4.identity(o);
    o[0] = c; o[1] = s; o[4] = -s; o[5] = c;
    return o;
  },

  /**
   * Model matrix T * Ry(yaw) * Rx(pitch) * Rz(roll) * S.
   * The workhorse for placing things: m4.compose(out, x, y, z, yaw).
   */
  compose(o, x, y, z, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = 1, sz = 1) {
    const cy = Math.cos(yaw), sy_ = Math.sin(yaw);
    const cx = Math.cos(pitch), sx_ = Math.sin(pitch);
    const cz = Math.cos(roll), sz_ = Math.sin(roll);
    // rows of R
    const r00 = cy * cz + sy_ * sx_ * sz_, r01 = -cy * sz_ + sy_ * sx_ * cz, r02 = sy_ * cx;
    const r10 = cx * sz_, r11 = cx * cz, r12 = -sx_;
    const r20 = -sy_ * cz + cy * sx_ * sz_, r21 = sy_ * sz_ + cy * sx_ * cz, r22 = cy * cx;
    o[0] = r00 * sx; o[1] = r10 * sx; o[2] = r20 * sx; o[3] = 0;
    o[4] = r01 * sy; o[5] = r11 * sy; o[6] = r21 * sy; o[7] = 0;
    o[8] = r02 * sz; o[9] = r12 * sz; o[10] = r22 * sz; o[11] = 0;
    o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
    return o;
  },

  /** Model matrix from a unit quaternion [x,y,z,w], a position and optional uniform scale. */
  fromQuatPos(o, q, x, y, z, s = 1) {
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
    const xx = qx * x2, xy = qx * y2, xz = qx * z2;
    const yy = qy * y2, yz = qy * z2, zz = qz * z2;
    const wx = qw * x2, wy = qw * y2, wz = qw * z2;
    o[0] = (1 - (yy + zz)) * s; o[1] = (xy + wz) * s; o[2] = (xz - wy) * s; o[3] = 0;
    o[4] = (xy - wz) * s; o[5] = (1 - (xx + zz)) * s; o[6] = (yz + wx) * s; o[7] = 0;
    o[8] = (xz + wy) * s; o[9] = (yz - wx) * s; o[10] = (1 - (xx + yy)) * s; o[11] = 0;
    o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
    return o;
  },

  /** Post-multiply by a translation: o = m * T(x,y,z). */
  translate(o, m, x, y, z) {
    if (o !== m) o.set(m);
    o[12] = m[0] * x + m[4] * y + m[8] * z + m[12];
    o[13] = m[1] * x + m[5] * y + m[9] * z + m[13];
    o[14] = m[2] * x + m[6] * y + m[10] * z + m[14];
    o[15] = m[3] * x + m[7] * y + m[11] * z + m[15];
    return o;
  },
  /** Post-multiply by a scale: o = m * S(x,y,z). */
  scale(o, m, x, y, z) {
    for (let i = 0; i < 4; i++) {
      o[i] = m[i] * x;
      o[4 + i] = m[4 + i] * y;
      o[8 + i] = m[8 + i] * z;
      o[12 + i] = m[12 + i];
    }
    return o;
  },

  /** Right-handed perspective, clip-space z in [-1, 1]. fovY in radians. */
  perspective(o, fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2);
    o.fill(0);
    o[0] = f / aspect;
    o[5] = f;
    o[10] = (far + near) / (near - far);
    o[11] = -1;
    o[14] = (2 * far * near) / (near - far);
    return o;
  },
  /** Right-handed orthographic, clip-space z in [-1, 1]. */
  ortho(o, left, right, bottom, top, near, far) {
    o.fill(0);
    o[0] = 2 / (right - left);
    o[5] = 2 / (top - bottom);
    o[10] = -2 / (far - near);
    o[12] = -(right + left) / (right - left);
    o[13] = -(top + bottom) / (top - bottom);
    o[14] = -(far + near) / (far - near);
    o[15] = 1;
    return o;
  },
  /** View matrix looking from eye toward target. */
  lookAt(o, eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let l = Math.hypot(zx, zy, zz) || 1;
    zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1;
    xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    o[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    o[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    o[15] = 1;
    return o;
  },

  /** General inverse. Returns null (and leaves o untouched) if singular. o may alias m. */
  invert(o, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1 / det;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return o;
  },
};

// ---------------------------------------------------------------- quat  [x, y, z, w]
export const quat = {
  create: () => [0, 0, 0, 1],
  identity(o) { o[0] = 0; o[1] = 0; o[2] = 0; o[3] = 1; return o; },
  copy(o, a) { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = a[3]; return o; },
  /** Axis must be normalised. */
  fromAxisAngle(o, ax, ay, az, angle) {
    const s = Math.sin(angle / 2);
    o[0] = ax * s; o[1] = ay * s; o[2] = az * s; o[3] = Math.cos(angle / 2);
    return o;
  },
  /** Same rotation as m4.compose: Ry(yaw) * Rx(pitch) * Rz(roll). */
  fromEuler(o, yaw, pitch = 0, roll = 0) {
    const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2);
    const cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2);
    const cz = Math.cos(roll / 2), sz = Math.sin(roll / 2);
    // qY * qX * qZ
    o[0] = cy * sx * cz + sy * cx * sz;
    o[1] = sy * cx * cz - cy * sx * sz;
    o[2] = cy * cx * sz - sy * sx * cz;
    o[3] = cy * cx * cz + sy * sx * sz;
    return o;
  },
  /** o = a * b (apply b first, then a). o may alias. */
  multiply(o, a, b) {
    const ax = a[0], ay = a[1], az = a[2], aw = a[3];
    const bx = b[0], by = b[1], bz = b[2], bw = b[3];
    o[0] = aw * bx + ax * bw + ay * bz - az * by;
    o[1] = aw * by - ax * bz + ay * bw + az * bx;
    o[2] = aw * bz + ax * by - ay * bx + az * bw;
    o[3] = aw * bw - ax * bx - ay * by - az * bz;
    return o;
  },
  normalize(o, a) {
    const l = Math.hypot(a[0], a[1], a[2], a[3]) || 1;
    o[0] = a[0] / l; o[1] = a[1] / l; o[2] = a[2] / l; o[3] = a[3] / l;
    return o;
  },
  /** Shortest-path spherical interpolation. */
  slerp(o, a, b, t) {
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    let cos = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
    if (cos < 0) { cos = -cos; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let s0, s1;
    if (1 - cos > 1e-6) {
      const om = Math.acos(cos), sn = Math.sin(om);
      s0 = Math.sin((1 - t) * om) / sn;
      s1 = Math.sin(t * om) / sn;
    } else {
      s0 = 1 - t;
      s1 = t;
    }
    o[0] = s0 * a[0] + s1 * bx;
    o[1] = s0 * a[1] + s1 * by;
    o[2] = s0 * a[2] + s1 * bz;
    o[3] = s0 * a[3] + s1 * bw;
    return o;
  },
  /** Rotate vector v by unit quaternion q. o may alias v. */
  rotateVec3(o, q, v) {
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const x = v[0], y = v[1], z = v[2];
    const tx = 2 * (qy * z - qz * y);
    const ty = 2 * (qz * x - qx * z);
    const tz = 2 * (qx * y - qy * x);
    o[0] = x + qw * tx + (qy * tz - qz * ty);
    o[1] = y + qw * ty + (qz * tx - qx * tz);
    o[2] = z + qw * tz + (qx * ty - qy * tx);
    return o;
  },
  /** Advance orientation q by world-space angular velocity (wx, wy, wz) rad/s over dt. */
  integrate(o, q, wx, wy, wz, dt) {
    const hx = wx * dt * 0.5, hy = wy * dt * 0.5, hz = wz * dt * 0.5;
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    o[0] = qx + hx * qw + hy * qz - hz * qy;
    o[1] = qy - hx * qz + hy * qw + hz * qx;
    o[2] = qz + hx * qy - hy * qx + hz * qw;
    o[3] = qw - hx * qx - hy * qy - hz * qz;
    return quat.normalize(o, o);
  },
  /** Heading (yaw) of the rotated +Z axis, for turning an orientation back into a map heading. */
  yawOf(q) {
    const fx = 2 * (q[0] * q[2] + q[3] * q[1]);
    const fz = 1 - 2 * (q[0] * q[0] + q[1] * q[1]);
    return Math.atan2(fx, fz);
  },
};
