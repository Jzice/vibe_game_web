// The minimap: a north-up plan of the whole proving ground on a small canvas
// (world x runs right, world z runs down, fitted from world.bounds).
//
// The ground plan never changes during a race, so it is drawn once into an offscreen
// canvas and only redrawn when the canvas is resized or the world changes. Each redraw
// (about 20 a second, whatever the frame rate) blits that picture and adds the moving
// things: the next gate, pickups, dummies, rivals and the player's arrow.
//
// Importing this module touches nothing; createMinimap() needs a canvas element.

import { PALETTE } from '../game/config.js';

/** Minimum time between redraws (ms): about 20 a second. */
const REDRAW_MS = 48;
/** Sharper than this buys nothing on a map this small. */
const MAX_DPR = 2;
const INK = '#1d1d21';
/** Same teal as the Dummies goal on the HUD. */
const DUMMY_COLOR = '#3bdacf';
/** With this many dummies left (or fewer) each one gets a pulsing ring. */
const LAST_DUMMIES = 5;

/** Fill (closed shapes) or stroke colour per shape kind; `w` = stroke width in metres for lines. */
const STYLE = {
  grass: { color: 'rgba(118, 184, 82, 0.46)', w: 0 },
  dirt: { color: 'rgba(196, 156, 104, 0.72)', w: 5 },
  pad: { color: 'rgba(214, 209, 196, 0.66)', w: 6 },
  road: { color: '#8a919b', w: 13 },
  building: { color: '#f3efe4', w: 3, edge: 'rgba(29, 29, 33, 0.7)' },
  ramp: { color: PALETTE.safetyOrange, w: 3, edge: 'rgba(29, 29, 33, 0.7)' },
  other: { color: 'rgba(240, 240, 235, 0.5)', w: 2 },
};

/**
 * @param {HTMLCanvasElement} canvas the minimap canvas (sized by CSS)
 * @returns {{ draw(state: object, nowMs?: number): void, resize(): void, destroy(): void }}
 *   draw(state)  state = { world, player: { x, z, yaw }, rivals: [{ x, z, wrecked, color }],
 *                dummies: [{ x, z }], pickups: [{ x, z }], nextGate: { x, z, yaw?, halfWidth? } | null }
 *   resize()     forget the cached ground plan (it is rebuilt on the next draw)
 */
export function createMinimap(canvas) {
  const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  const doc = canvas ? canvas.ownerDocument : null;
  const view = doc && doc.defaultView ? doc.defaultView : globalThis;

  let bg = null;
  let bgCtx = null;
  let world = null;
  let dirty = true;
  let lastDraw = -1e9;
  let W = 0; // backing size in device pixels
  let H = 0;
  let dpr = 1;
  let k = 1; // device pixels per metre
  let ox = 0;
  let oz = 0;

  let observer = null;
  const markDirty = () => { dirty = true; };
  if (canvas && typeof view.ResizeObserver === 'function') {
    observer = new view.ResizeObserver(markDirty);
    observer.observe(canvas);
  }
  if (typeof view.addEventListener === 'function') view.addEventListener('resize', markDirty);

  /** Size the backing stores to the CSS box and fit the world into them. */
  function measure(w) {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!(cw > 0 && ch > 0)) return false;
    dpr = Math.min(MAX_DPR, view.devicePixelRatio || 1);
    W = Math.max(1, Math.round(cw * dpr));
    H = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    if (!bg) {
      bg = doc.createElement('canvas');
      bgCtx = bg.getContext('2d');
    }
    if (bg.width !== W) bg.width = W;
    if (bg.height !== H) bg.height = H;
    const b = w.bounds;
    const spanX = b.maxX - b.minX || 1;
    const spanZ = b.maxZ - b.minZ || 1;
    const pad = Math.max(2 * dpr, W * 0.035);
    k = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanZ);
    ox = (W - spanX * k) / 2 - b.minX * k;
    oz = (H - spanZ * k) / 2 - b.minZ * k;
    return true;
  }

  function trace(g, pts, closed) {
    g.beginPath();
    g.moveTo(pts[0][0] * k + ox, pts[0][1] * k + oz);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * k + ox, pts[i][1] * k + oz);
    if (closed) g.closePath();
  }

  /** Draw everything that stays put: surfaces, roads, buildings, the Loop and its start line. */
  function drawGround(w) {
    const g = bgCtx;
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const shapes = w.minimap && w.minimap.shapes ? w.minimap.shapes : [];
    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      if (!s.points || s.points.length < 2) continue;
      const st = STYLE[s.kind] || STYLE.other;
      trace(g, s.points, !!s.closed);
      // Roads come as centre lines (the Loop is a closed one); every other closed shape is an area.
      if (s.kind === 'road' || !s.closed) {
        g.strokeStyle = st.color;
        g.lineWidth = Math.max(1.6 * dpr, st.w * k);
        g.stroke();
      } else {
        g.fillStyle = st.color;
        g.fill();
        if (st.edge) {
          g.strokeStyle = st.edge;
          g.lineWidth = Math.max(1, 0.75 * dpr);
          g.stroke();
        }
      }
    }

    const route = w.route && w.route.points ? w.route.points : null;
    if (route && route.length > 2) {
      const line = () => {
        g.beginPath();
        g.moveTo(route[0].x * k + ox, route[0].z * k + oz);
        for (let i = 1; i < route.length; i++) g.lineTo(route[i].x * k + ox, route[i].z * k + oz);
        g.closePath();
      };
      // the Loop: a tarmac band, then the racing line on top
      line();
      g.strokeStyle = '#646a74';
      g.lineWidth = Math.max(3.2 * dpr, 14 * k);
      g.stroke();
      line();
      g.strokeStyle = PALETTE.hazardYellow;
      g.lineWidth = Math.max(1.1 * dpr, 2.5 * k);
      g.stroke();

      // a few chevrons show which way round it goes
      const marks = 6;
      const size = Math.max(2.6 * dpr, W * 0.032);
      g.fillStyle = INK;
      for (let m = 0; m < marks; m++) {
        const i = Math.floor(((m + 0.5) / marks) * route.length) % route.length;
        const a = route[i];
        const b = route[(i + 1) % route.length];
        let fx = b.x - a.x;
        let fz = b.z - a.z;
        const len = Math.hypot(fx, fz) || 1;
        fx /= len;
        fz /= len;
        const cx = a.x * k + ox;
        const cz = a.z * k + oz;
        g.beginPath();
        g.moveTo(cx + fx * size, cz + fz * size);
        g.lineTo(cx - fx * size * 0.6 - fz * size * 0.8, cz - fz * size * 0.6 + fx * size * 0.8);
        g.lineTo(cx - fx * size * 0.6 + fz * size * 0.8, cz - fz * size * 0.6 - fx * size * 0.8);
        g.closePath();
        g.fill();
      }
    }

    // start / finish line: a white bar across gate 0
    const gate = w.checkpoints && w.checkpoints[0];
    if (gate) {
      const half = (gate.halfWidth || 9) * k + 1.5 * dpr;
      const lx = Math.cos(gate.yaw || 0);
      const lz = -Math.sin(gate.yaw || 0);
      const cx = gate.x * k + ox;
      const cz = gate.z * k + oz;
      g.beginPath();
      g.moveTo(cx - lx * half, cz - lz * half);
      g.lineTo(cx + lx * half, cz + lz * half);
      g.strokeStyle = INK;
      g.lineWidth = Math.max(3 * dpr, W * 0.035);
      g.stroke();
      g.strokeStyle = '#ffffff';
      g.lineWidth = Math.max(1.6 * dpr, W * 0.018);
      g.stroke();
    }
  }

  /**
   * Redraw if enough time has passed. Cheap to call every frame.
   * @param {object} state see createMinimap
   * @param {number} [nowMs] timestamp in ms (defaults to performance.now())
   */
  function draw(state, nowMs) {
    if (!ctx || !state || !state.world) return;
    const now = typeof nowMs === 'number' ? nowMs : (view.performance ? view.performance.now() : Date.now());
    if (now - lastDraw < REDRAW_MS && !dirty && state.world === world) return;
    if (dirty || state.world !== world) {
      if (!measure(state.world)) return; // not laid out yet (hidden): try again next time
      world = state.world;
      dirty = false;
      drawGround(world);
    }
    lastDraw = now;

    const g = ctx;
    g.clearRect(0, 0, W, H);
    g.drawImage(bg, 0, 0);
    const u = W / 100;

    // next gate: a bar across the road and a pulsing ring
    const gate = state.nextGate;
    if (gate) {
      const cx = gate.x * k + ox;
      const cz = gate.z * k + oz;
      const beat = (now % 900) / 900;
      g.lineCap = 'round';
      if (typeof gate.yaw === 'number') {
        const half = (gate.halfWidth || 9) * k + 2 * u;
        const lx = Math.cos(gate.yaw);
        const lz = -Math.sin(gate.yaw);
        g.beginPath();
        g.moveTo(cx - lx * half, cz - lz * half);
        g.lineTo(cx + lx * half, cz + lz * half);
        g.strokeStyle = INK;
        g.lineWidth = Math.max(3.4 * dpr, 4.4 * u);
        g.stroke();
        g.strokeStyle = PALETTE.gateNext;
        g.lineWidth = Math.max(1.8 * dpr, 2.4 * u);
        g.stroke();
      }
      g.beginPath();
      g.arc(cx, cz, Math.max(3 * dpr, 4 * u) * (1 + beat * 1.5), 0, Math.PI * 2);
      g.globalAlpha = 1 - beat;
      g.strokeStyle = PALETTE.gateNext;
      g.lineWidth = Math.max(1.4 * dpr, 1.6 * u);
      g.stroke();
      g.globalAlpha = 1;
    }

    // pickups: cyan diamonds
    const pickups = state.pickups;
    if (pickups && pickups.length > 0) {
      const r = Math.max(2.4 * dpr, 2.7 * u);
      g.beginPath();
      for (let i = 0; i < pickups.length; i++) {
        const cx = pickups[i].x * k + ox;
        const cz = pickups[i].z * k + oz;
        g.moveTo(cx, cz - r);
        g.lineTo(cx + r, cz);
        g.lineTo(cx, cz + r);
        g.lineTo(cx - r, cz);
        g.closePath();
      }
      g.fillStyle = '#2ad4ff';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = Math.max(1, 0.6 * dpr);
      g.stroke();
    }

    // dummies still standing: teal squares (the colour of the Dummies goal on the HUD) with a
    // dark rim, at least 3 CSS px across, so they stand out from the yellow racing line
    const dummies = state.dummies;
    if (dummies && dummies.length > 0) {
      const r = Math.max(1.5 * dpr, 1.5 * u);
      const rim = Math.max(1, 0.75 * dpr);
      g.beginPath();
      for (let i = 0; i < dummies.length; i++) {
        g.rect(dummies[i].x * k + ox - r - rim, dummies[i].z * k + oz - r - rim, (r + rim) * 2, (r + rim) * 2);
      }
      g.fillStyle = INK;
      g.fill();
      g.beginPath();
      for (let i = 0; i < dummies.length; i++) g.rect(dummies[i].x * k + ox - r, dummies[i].z * k + oz - r, r * 2, r * 2);
      g.fillStyle = DUMMY_COLOR;
      g.fill();
      // The last few are the hard ones to find: ring them the way the next gate is ringed.
      if (dummies.length <= LAST_DUMMIES) {
        const beat = ((now + 450) % 900) / 900;
        g.globalAlpha = 1 - beat;
        g.strokeStyle = DUMMY_COLOR;
        g.lineWidth = Math.max(1.4 * dpr, 1.6 * u);
        for (let i = 0; i < dummies.length; i++) {
          g.beginPath();
          g.arc(dummies[i].x * k + ox, dummies[i].z * k + oz, Math.max(3 * dpr, 4 * u) * (1 + beat * 1.2), 0, Math.PI * 2);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
    }

    // rivals: their own colour, grey once wrecked
    const rivals = state.rivals;
    if (rivals) {
      g.lineWidth = Math.max(1, 0.8 * dpr);
      g.strokeStyle = INK;
      for (let i = 0; i < rivals.length; i++) {
        const v = rivals[i];
        g.beginPath();
        g.arc(v.x * k + ox, v.z * k + oz, Math.max(2.3 * dpr, 2.9 * u) * (v.wrecked ? 0.75 : 1), 0, Math.PI * 2);
        g.fillStyle = v.wrecked ? '#6f747c' : v.color || '#ff6a13';
        g.fill();
        g.stroke();
      }
    }

    // the player: a white arrow along its heading. forward = (sin yaw, cos yaw) in (x, z), z is down.
    const p = state.player;
    if (p) {
      const cx = p.x * k + ox;
      const cz = p.z * k + oz;
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      const len = Math.max(4.6 * dpr, 5.6 * u);
      const wide = len * 0.72;
      g.beginPath();
      g.moveTo(cx + fx * len, cz + fz * len);
      g.lineTo(cx - fx * len * 0.75 - fz * wide, cz - fz * len * 0.75 + fx * wide);
      g.lineTo(cx - fx * len * 0.3, cz - fz * len * 0.3);
      g.lineTo(cx - fx * len * 0.75 + fz * wide, cz - fz * len * 0.75 - fx * wide);
      g.closePath();
      g.lineJoin = 'round';
      g.strokeStyle = INK;
      g.lineWidth = Math.max(2 * dpr, 2 * u);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fill();
    }
  }

  /** Forget the cached ground plan; the next draw rebuilds it. */
  function resize() {
    dirty = true;
  }

  /** Stop watching for size changes. */
  function destroy() {
    if (observer) observer.disconnect();
    if (typeof view.removeEventListener === 'function') view.removeEventListener('resize', markDirty);
  }

  return { draw, resize, destroy };
}
