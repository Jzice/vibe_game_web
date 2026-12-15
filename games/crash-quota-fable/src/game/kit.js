// Small shared helpers for gameplay modules: the event bus, local/world frame
// conversion, the closed racing-line ("route") helper and the static-collider index.
// Pure JS - no DOM, no WebGL - so everything here also runs under Node for tests.

import { wrapAngle } from '../engine/math.js';

// ---------------------------------------------------------------- event bus
/**
 * Tiny synchronous publish/subscribe. See docs/ARCHITECTURE.md for the event catalogue.
 * bus.on(type, fn) returns an unsubscribe function. bus.on('*', (type, payload) => ...) hears everything.
 */
export function createBus() {
  const map = new Map();
  return {
    on(type, fn) {
      let list = map.get(type);
      if (!list) map.set(type, (list = []));
      list.push(fn);
      return () => {
        const i = list.indexOf(fn);
        if (i >= 0) list.splice(i, 1);
      };
    },
    emit(type, payload) {
      const list = map.get(type);
      if (list) for (let i = 0; i < list.length; i++) list[i](payload);
      const any = map.get('*');
      if (any) for (let i = 0; i < any.length; i++) any[i](type, payload);
    },
    clear() { map.clear(); },
  };
}

// ---------------------------------------------------------------- frames
// An oriented frame on the map has an origin (ox, oz) and a heading yaw.
// Its local +Z axis is "forward" = (sin yaw, cos yaw); its local +X axis is (cos yaw, -sin yaw),
// which is the LEFT side of something facing forward.

/** World (x, z) -> local [lx (left +), lz (forward +)] of the frame (ox, oz, yaw). */
export function toLocal(ox, oz, yaw, x, z, out) {
  const dx = x - ox, dz = z - oz;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  out[0] = dx * c - dz * s;
  out[1] = dx * s + dz * c;
  return out;
}

/** Local (lx, lz) of the frame (ox, oz, yaw) -> world [x, z]. */
export function toWorld(ox, oz, yaw, lx, lz, out) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  out[0] = ox + lx * c + lz * s;
  out[1] = oz - lx * s + lz * c;
  return out;
}

/**
 * Horizontal velocity of the point (x, z) on a body that moves with (vx, vz) and
 * spins with yawRate (rad/s, positive = turning left) about (ox, oz). out = [vx, vz].
 */
export function pointVelocity(ox, oz, vx, vz, yawRate, x, z, out) {
  const rx = x - ox, rz = z - oz;
  out[0] = vx + yawRate * rz;
  out[1] = vz - yawRate * rx;
  return out;
}

/**
 * Is the point (x, z) inside the oriented box (centre ox/oz, heading yaw, half-sizes hx across / hz along),
 * grown by `margin`? Returns true and writes the local coordinates to `out` ([lx, lz]) when given.
 */
export function pointInBox(ox, oz, yaw, hx, hz, x, z, margin = 0, out = null) {
  const dx = x - ox, dz = z - oz;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (out) { out[0] = lx; out[1] = lz; }
  return Math.abs(lx) <= hx + margin && Math.abs(lz) <= hz + margin;
}

// ---------------------------------------------------------------- route (closed racing line)
/**
 * Resample a closed loop of control points with a Catmull-Rom spline.
 * ctrl: [{ x, z, w }] (w = usable half-width in metres). Returns [{ x, z, w }] spaced about `spacing` metres.
 */
export function catmullRomClosed(ctrl, spacing = 3) {
  const n = ctrl.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i + n - 1) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
    const segLen = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const steps = Math.max(1, Math.round(segLen / spacing));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const a = -0.5 * t3 + t2 - 0.5 * t, b = 1.5 * t3 - 2.5 * t2 + 1, c = -1.5 * t3 + 2 * t2 + 0.5 * t, d = 0.5 * t3 - 0.5 * t2;
      out.push({
        x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
        z: a * p0.z + b * p1.z + c * p2.z + d * p3.z,
        w: p1.w + (p2.w - p1.w) * t,
      });
    }
  }
  return out;
}

const RT1 = {}, RT2 = {};

/**
 * Build the route helper from a dense closed centre line [{ x, z, w }].
 * route = {
 *   points, cum (Float32Array, cumulative distance; cum[n] = length), length, closed: true,
 *   nearest(x, z, hint = -1, out = {}) -> out { index, t, x, z, dist, s, yaw, w, side }
 *       closest point on the line. s = distance along the route. yaw = driving direction there.
 *       side = signed lateral offset, positive when (x, z) is to the LEFT of the driving direction.
 *       Pass the previous result's index as `hint` for a fast local search (use -1 for a full search).
 *   pointAt(s, out = {}) -> out { x, z, yaw, w, index, s }      point at distance s (wraps around)
 *   curvatureAt(s, span = 12) -> signed 1/m, positive = the route bends LEFT there
 *   delta(sFrom, sTo) -> shortest signed distance along the loop from sFrom to sTo (-length/2 .. length/2)
 * }
 */
export function buildRoute(points) {
  const n = points.length;
  const cum = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    cum[i + 1] = cum[i] + Math.hypot(b.x - a.x, b.z - a.z);
  }
  const length = cum[n];
  const route = {
    points, cum, length, closed: true,
    nearest(x, z, hint = -1, out = {}) {
      let i0 = 0, cnt = n;
      if (hint >= 0) { i0 = (((hint - 12) % n) + n) % n; cnt = Math.min(n, 32); }
      let best = Infinity, bi = 0, bt = 0;
      for (let k = 0; k < cnt; k++) {
        const i = (i0 + k) % n;
        const a = points[i], b = points[(i + 1) % n];
        const dx = b.x - a.x, dz = b.z - a.z;
        const l2 = dx * dx + dz * dz || 1e-9;
        let t = ((x - a.x) * dx + (z - a.z) * dz) / l2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = a.x + dx * t, pz = a.z + dz * t;
        const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
        if (d2 < best) { best = d2; bi = i; bt = t; }
      }
      const a = points[bi], b = points[(bi + 1) % n];
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      out.index = bi;
      out.t = bt;
      out.x = a.x + dx * bt;
      out.z = a.z + dz * bt;
      out.dist = Math.sqrt(best);
      out.s = cum[bi] + (cum[bi + 1] - cum[bi]) * bt;
      out.yaw = Math.atan2(dx, dz);
      out.w = a.w + (b.w - a.w) * bt;
      out.side = ((x - a.x) * dz - (z - a.z) * dx) / l;
      return out;
    },
    pointAt(s, out = {}) {
      s = ((s % length) + length) % length;
      let lo = 0, hi = n;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= s) lo = mid; else hi = mid;
      }
      const a = points[lo], b = points[(lo + 1) % n];
      const t = (s - cum[lo]) / (cum[lo + 1] - cum[lo] || 1e-9);
      out.x = a.x + (b.x - a.x) * t;
      out.z = a.z + (b.z - a.z) * t;
      out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
      out.w = a.w + (b.w - a.w) * t;
      out.index = lo;
      out.s = s;
      return out;
    },
    curvatureAt(s, span = 12) {
      const y0 = route.pointAt(s - span * 0.5, RT1).yaw;
      const y1 = route.pointAt(s + span * 0.5, RT2).yaw;
      return wrapAngle(y1 - y0) / span;
    },
    delta(sFrom, sTo) {
      let d = (sTo - sFrom) % length;
      if (d > length / 2) d -= length;
      if (d < -length / 2) d += length;
      return d;
    },
  };
  return route;
}

// ---------------------------------------------------------------- static colliders
/**
 * Make a static box collider: an oriented footprint centred on (x, z) with half-sizes
 * hx (along its local X) and hz (along its local Z), rotated by yaw, solid between heights y0 and y1.
 * kind: 'building' | 'wall' | 'barrier' | 'ramp' | 'pole' | ... (free-form label used for effects).
 */
export function makeBox(kind, x, z, hx, hz, yaw = 0, y0 = 0, y1 = 10) {
  return { id: -1, kind, x, z, hx, hz, yaw, y0, y1, r: Math.hypot(hx, hz), cos: Math.cos(yaw), sin: Math.sin(yaw) };
}

/**
 * Index colliders in a uniform grid. Fills in id / r / cos / sin on each collider and returns
 * queryColliders(x, z, radius, out) -> count, which clears `out` and pushes every collider whose
 * bounding circle touches the query circle.
 */
export function buildColliderIndex(colliders, cell = 24) {
  const grid = new Map();
  const key = (cx, cz) => (cx + 4096) * 8192 + (cz + 4096);
  colliders.forEach((c, i) => {
    c.id = i;
    c.r = Math.hypot(c.hx, c.hz);
    c.cos = Math.cos(c.yaw);
    c.sin = Math.sin(c.yaw);
    c._stamp = 0;
    const x0 = Math.floor((c.x - c.r) / cell), x1 = Math.floor((c.x + c.r) / cell);
    const z0 = Math.floor((c.z - c.r) / cell), z1 = Math.floor((c.z + c.r) / cell);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = key(cx, cz);
        let list = grid.get(k);
        if (!list) grid.set(k, (list = []));
        list.push(c);
      }
    }
  });
  let stamp = 0;
  return function queryColliders(x, z, radius, out) {
    out.length = 0;
    stamp++;
    const x0 = Math.floor((x - radius) / cell), x1 = Math.floor((x + radius) / cell);
    const z0 = Math.floor((z - radius) / cell), z1 = Math.floor((z + radius) / cell);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = grid.get(key(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (c._stamp === stamp) continue;
          c._stamp = stamp;
          const dx = c.x - x, dz = c.z - z, rr = c.r + radius;
          if (dx * dx + dz * dz <= rr * rr) out.push(c);
        }
      }
    }
    return out.length;
  };
}
