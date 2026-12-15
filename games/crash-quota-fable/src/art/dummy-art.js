// Crash-test dummy art: four rigid body parts, the rig that joins them and the
// procedural animation that poses them.
//
// A dummy is drawn as six instances of four meshes - torso, head, arm (x2), leg (x2).
// Every part is modelled around its own joint, so a pose is nothing more than one
// rotation per joint. The parts are near-white with dark joint bands and dark marker
// quarters: the renderer multiplies them by a per-instance colour, which tints the
// body while the dark bits stay dark.
//
// This module owns everything about how a dummy LOOKS, including its motion:
// dummies.js only keeps a handful of blend weights per dummy (stride, panic, tumble
// ...) and poseDummy() turns those into joint angles. previewDummy() runs the very
// same code, so what the mesh previewer shows is what the game draws.
//
// Frame: +Y up, +Z is the dummy's front, +X its LEFT side. Angles in radians.
// Pure JS - no DOM, no WebGL.

import { MeshBuilder, toRgb } from '../engine/geom.js';
import { quat } from '../engine/math.js';
import { DUMMY, PALETTE } from '../game/config.js';

// ---------------------------------------------------------------- rig
/**
 * Joint layout in metres at scale 1. Offsets are relative to the torso origin,
 * which is the hip centre; the standing height is DUMMY.height.
 */
export const DUMMY_RIG = Object.freeze({
  /** Standing height (m): hipHeight + neckY + headHeight. */
  height: DUMMY.height,
  /** Torso origin (hip centre) above the ground when standing straight. */
  hipHeight: 0.82,
  /** Leg joints sit at (+-hipX, hipY, 0). */
  hipX: 0.1,
  hipY: -0.04,
  /** Arm joints sit at (+-shoulderX, shoulderY, 0). */
  shoulderX: 0.279,
  shoulderY: 0.505,
  /** The head joint sits at (0, neckY, 0). */
  neckY: 0.595,
  /** Shoulder joint to fingertip. */
  armLength: 0.65,
  /** Hip joint to sole: hipHeight + hipY. */
  legLength: 0.78,
  /** Neck joint to the top of the head. */
  headHeight: 0.335,
  /** Torso origin above the ground when the body lies flat (half the chest depth). */
  restHeight: 0.11,
  /** How far the toe / the heel reach from the leg axis. */
  toe: 0.2,
  heel: 0.085,
});
const RIG = DUMMY_RIG;

// ---------------------------------------------------------------- colours
// Vertex colours are multiplied by the instance colour, so "white" means "takes the tint".
const BODY = [0.97, 0.97, 0.97];
const BODY_LOW = [0.84, 0.84, 0.84]; // pelvis, hands, feet: a shade darker so the segments read
const JOINT = toRgb(PALETTE.dummyMark);
const MARK_DARK = toRgb(PALETTE.dummyMark);
const MARK_LIGHT = [1, 1, 1];
/** Height of a marker above the surface it sits on (m): enough to win the depth test at range. */
const MARK_LIFT = 0.006;
/** Radius of the light wedges as a fraction of the disc: the rest is the dark rim. */
const MARK_RIM = 0.8;

// ---------------------------------------------------------------- modelling helpers
/** Rectangle of half-sizes (hx, hz) at height y, ordered so that loft() faces outward. */
function rect(y, hx, hz, cz = 0) {
  return [[-hx, y, cz + hz], [hx, y, cz + hz], [hx, y, cz - hz], [-hx, y, cz - hz]];
}

/** The same rectangle with its corners cut off by c: an octagon. */
function oct(y, hx, hz, c) {
  return [
    [-hx + c, y, hz], [hx - c, y, hz], [hx, y, hz - c], [hx, y, -hz + c],
    [hx - c, y, -hz], [-hx + c, y, -hz], [-hx, y, -hz + c], [-hx, y, hz - c],
  ];
}

/**
 * Skin a stack of rings (lowest first, same point count) with quads.
 * colors: one colour per band. capBottom / capTop: colour of a flat end cap, or null to leave it open.
 */
function loft(B, rings, colors, capBottom, capTop) {
  const n = rings[0].length;
  for (let r = 0; r + 1 < rings.length; r++) {
    const lo = rings[r], hi = rings[r + 1];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      B.quad(lo[j], lo[k], hi[k], hi[j], colors[r]);
    }
  }
  if (capTop) {
    const t = rings[rings.length - 1];
    for (let j = 1; j + 1 < n; j++) B.tri(t[0], t[j], t[j + 1], capTop);
  }
  if (capBottom) {
    const b = rings[0];
    for (let j = 1; j + 1 < n; j++) B.tri(b[0], b[j + 1], b[j], capBottom);
  }
}

/**
 * The calibration target: a flat disc cut into four quarters, two dark and two light, the
 * light ones framed by a dark rim so the disc reads on any body colour (the light quarters
 * take the instance tint, the dark parts stay dark). All of it lies in one plane, a few
 * millimetres proud of the surface. (cx, cy, cz) is the centre on the surface; u and v span
 * the plane and u x v is the way the disc faces. segments must be a multiple of 4.
 */
function markerDisc(B, cx, cy, cz, u, v, radius, segments) {
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const at = (a, r) => [
    cx + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r + n[0] * MARK_LIFT,
    cy + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r + n[1] * MARK_LIFT,
    cz + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r + n[2] * MARK_LIFT,
  ];
  const step = (Math.PI * 2) / segments;
  const inner = radius * MARK_RIM;
  for (let i = 0; i < segments; i++) {
    const a0 = i * step, a1 = a0 + step;
    if (Math.floor((i * 4) / segments) % 2 === 0) {
      B.tri(at(0, 0), at(a0, radius), at(a1, radius), MARK_DARK);
    } else {
      B.tri(at(0, 0), at(a0, inner), at(a1, inner), MARK_LIGHT);
      B.quad(at(a0, inner), at(a0, radius), at(a1, radius), at(a1, inner), MARK_DARK);
    }
  }
}

// ---------------------------------------------------------------- parts
function buildTorso() {
  const B = new MeshBuilder();
  // Pelvis block, the hip joints are buried inside it.
  loft(B, [rect(-0.115, 0.165, 0.09), rect(0.085, 0.172, 0.1)], [BODY_LOW], BODY_LOW, BODY_LOW);
  // Waist joint.
  loft(B, [rect(0.085, 0.112, 0.072), rect(0.145, 0.112, 0.072)], [JOINT], null, null);
  // Chest, widening to the shoulders.
  const y0 = 0.145, y1 = 0.57, z0 = 0.092, z1 = 0.122;
  loft(B, [rect(y0, 0.145, z0), rect(y1, 0.215, z1)], [BODY], BODY, BODY);
  // Target markers on the chest and between the shoulder blades (most dummies are seen
  // from behind, running away). The front and back faces slant, so the discs do too.
  const my = 0.39;
  const slope = (z1 - z0) / (y1 - y0);
  const l = Math.hypot(1, slope);
  const mz = z0 + (my - y0) * slope;
  markerDisc(B, 0, my, mz, [1, 0, 0], [0, 1 / l, slope / l], 0.095, 8);
  markerDisc(B, 0, my, -mz, [-1, 0, 0], [0, 1 / l, -slope / l], 0.095, 8);
  return B.build();
}

function buildHead() {
  const B = new MeshBuilder();
  // Neck joint, reaching down into the chest so the head can nod without opening a gap.
  loft(B, [rect(-0.04, 0.05, 0.05), rect(0.06, 0.05, 0.05)], [JOINT], null, null);
  // Helmet-like skull: a box with every edge knocked off. No face.
  const hx = 0.134, hz = 0.14;
  loft(B, [
    oct(0.045, 0.085, 0.092, 0.036),
    oct(0.13, hx, hz, 0.054),
    oct(0.265, hx, hz, 0.054),
    oct(RIG.headHeight, 0.082, 0.09, 0.038),
  ], [BODY, BODY, BODY], BODY_LOW, BODY);
  // A target marker on each temple.
  markerDisc(B, hx, 0.1975, 0, [0, 0, -1], [0, 1, 0], 0.06, 8);
  markerDisc(B, -hx, 0.1975, 0, [0, 0, 1], [0, 1, 0], 0.06, 8);
  return B.build();
}

function buildArm() {
  const B = new MeshBuilder();
  // Hangs down -Y from the shoulder joint. Symmetric in X, so one mesh serves both sides.
  loft(B, [
    rect(-0.5, 0.043, 0.046),
    rect(-0.305, 0.05, 0.052),
    rect(-0.24, 0.052, 0.054),
    rect(0, 0.06, 0.065),
    rect(0.055, 0.038, 0.044),
  ], [BODY, JOINT, BODY, BODY], null, BODY);
  // Mitten: a flat paddle that widens from the wrist, thumb to the front.
  loft(B, [rect(-RIG.armLength, 0.03, 0.066), rect(-0.5, 0.043, 0.046)], [BODY_LOW], BODY_LOW, null);
  B.box(0, -0.56, 0.078, 0.044, 0.06, 0.04, BODY_LOW, { skip: ['nz'] });
  return B.build();
}

function buildLeg() {
  const B = new MeshBuilder();
  // Hangs down -Y from the hip joint; the top is hidden inside the pelvis block.
  loft(B, [
    rect(-0.725, 0.052, 0.055),
    rect(-0.4, 0.06, 0.063),
    rect(-0.325, 0.063, 0.066),
    rect(0.03, 0.074, 0.082),
  ], [BODY, JOINT, BODY], null, null);
  // Block foot pointing +Z, its top sloping down to the toe.
  const x = 0.065, zh = -RIG.heel, zt = RIG.toe, ys = -RIG.legLength;
  B.hexa([
    [-x, ys, zh], [x, ys, zh], [x, ys, zt], [-x, ys, zt],
    [-x, -0.685, zh], [x, -0.685, zh], [x, -0.73, zt], [-x, -0.73, zt],
  ], BODY_LOW);
  return B.build();
}

/**
 * Build the four body-part meshes, each modelled around its joint origin:
 *   torso - origin at the hip centre, up to the shoulders, target marker on the chest
 *   head  - origin at the neck joint, a marker on each temple
 *   arm   - origin at the shoulder, hanging down -Y (used for both sides)
 *   leg   - origin at the hip joint, hanging down -Y, foot pointing +Z (used for both sides)
 * @returns {{ torso: object, head: object, arm: object, leg: object }} MeshData per part
 */
export function buildDummyParts() {
  return { torso: buildTorso(), head: buildHead(), arm: buildArm(), leg: buildLeg() };
}

// ---------------------------------------------------------------- pose and animation
/**
 * Joint angles of one dummy. "Fwd" swings a limb from hanging straight down toward the
 * front (PI/2 = pointing forward, PI = straight up); "Out" spreads it away from the body.
 * lift / pitch / roll place the torso of a dummy that is on its feet.
 */
export function createDummyPose() {
  return {
    lift: 0, pitch: 0, roll: 0,
    headYaw: 0, headPitch: 0, headRoll: 0,
    armLFwd: 0, armLOut: 0, armRFwd: 0, armROut: 0,
    legLFwd: 0, legLOut: 0, legRFwd: 0, legROut: 0,
  };
}

/**
 * Animation inputs of one dummy: a clock, a stride cycle and blend weights (0..1).
 * dummies.js eases these; poseDummy() turns them into a pose.
 */
export function createDummyAnim() {
  return {
    /** Seconds; give every dummy a different offset so they do not move in unison. */
    t: 0,
    /** Stride cycle in radians, advanced with the distance covered. */
    phase: 0,
    /** Leg swing: 0 standing, about 0.45 walking, 0.7 jogging, 1 sprinting. */
    stride: 0,
    /** Head turn relative to the body, + to the left. */
    look: 0,
    /** Arms thrown up, running for it. */
    panic: 0,
    /** Arms stretched forward, heels dug in: towed by the magnet. */
    reach: 0,
    /** One arm up and waving; waveArm picks it (+1 left, -1 right). */
    wave: 0,
    waveArm: 1,
    /** Off balance after a shove. */
    stagger: 0,
    /** Airborne: every limb flails. */
    tumble: 0,
    /** Lying flat, limbs resting at the splay* angles. */
    splay: 0,
    splayArmL: 1.5, splayArmR: 1.1, splayLegL: 0.3, splayLegR: 0.45, splayHead: 0.4,
  };
}

/** Leg swing (rad) at stride 1, arm counter-swing, and the leg angle beyond which a runner is airborne. */
const LEG_SWING = 0.82;
const ARM_SWING = 0.8;
const PLANT_LIMIT = 0.5;
/** Foot reach of a leg at PLANT_LIMIT: the least a planted foot reaches below the hip. */
const PLANT_REACH = footReach(PLANT_LIMIT, 0);
/** Swung back the toe digs in, swung forward the heel does; half of that is allowed to sink. */
const TOE_TIP = RIG.toe * 0.5, HEEL_TIP = RIG.heel * 0.5;

/**
 * Working values of poseDummy(). They live in a typed array rather than in local variables:
 * a float that is changed inside an `if`, or handed to a helper the engine does not inline,
 * ends up boxed on the heap, and the pose is worked out for every dummy every frame.
 */
const WORK = new Float64Array(14);
const PITCH = 0, ROLL = 1, LEG_L = 2, LEG_R = 3, LEG_L_OUT = 4, LEG_R_OUT = 5, ARM_L = 6, ARM_R = 7;
const ARM_L_OUT = 8, ARM_R_OUT = 9, HEAD_YAW = 10, HEAD_PITCH = 11, HEAD_ROLL = 12, HOP = 13;

/**
 * Turn animation inputs into joint angles.
 * @param {object} p pose to fill (createDummyPose)
 * @param {object} a animation inputs (createDummyAnim)
 * @returns {object} p
 */
export function poseDummy(p, a) {
  const t = a.t;
  const s = a.stride;
  const sn = Math.sin(a.phase), cs = Math.cos(a.phase);
  const still = 1 - Math.min(1, Math.max(0, s / 0.3)); // idle sway fades out as soon as the feet move
  const W = WORK;

  // Limb angles below are measured from the vertical; the lean is folded in at the end.
  // --- standing sway + stride cycle
  W[PITCH] = 0.05 * s + 0.2 * s * s + still * 0.015 * Math.sin(t * 0.83 + 1.3);
  W[ROLL] = 0.06 * Math.min(1, s * 2.4) * (1 - 0.45 * s) * cs + still * 0.022 * Math.sin(t * 1.1);
  W[LEG_L] = LEG_SWING * s * sn;
  W[LEG_R] = -W[LEG_L];
  W[LEG_L_OUT] = 0.035;
  W[LEG_R_OUT] = 0.035;
  W[ARM_L] = -ARM_SWING * s * sn + still * 0.04 * Math.sin(t * 1.1 + 0.6);
  W[ARM_R] = ARM_SWING * s * sn + still * 0.04 * Math.sin(t * 1.1 + 2.1);
  W[ARM_L_OUT] = 0.09 + 0.07 * s;
  W[ARM_R_OUT] = W[ARM_L_OUT];
  W[HEAD_YAW] = a.look;
  W[HEAD_PITCH] = 0;
  W[HEAD_ROLL] = still * 0.03 * Math.sin(t * 0.7 + 2);
  W[HOP] = 0.05 * s * s * sn * sn;

  // --- arms up, running for it
  let k = a.panic;
  if (k > 0) {
    W[ARM_L] += (2.72 + 0.26 * Math.sin(t * 12.5) - W[ARM_L]) * k;
    W[ARM_R] += (2.72 + 0.26 * Math.sin(t * 12.5 + 2.4) - W[ARM_R]) * k;
    W[ARM_L_OUT] += (0.5 + 0.2 * Math.sin(t * 9.5 + 1) - W[ARM_L_OUT]) * k;
    W[ARM_R_OUT] += (0.5 + 0.2 * Math.sin(t * 10.5 + 3) - W[ARM_R_OUT]) * k;
    W[HEAD_ROLL] += k * 0.1 * Math.sin(t * 10);
    W[HEAD_PITCH] -= k * 0.1;
  }

  // --- towed by the magnet: leaning back like a water-skier, arms out in front
  k = a.reach;
  if (k > 0) {
    W[PITCH] += (-0.27 - W[PITCH]) * k;
    W[ROLL] += (0.03 * Math.sin(t * 9) - W[ROLL]) * k;
    W[LEG_L] += (0.5 + 0.04 * Math.sin(t * 21) - W[LEG_L]) * k;
    W[LEG_R] += (0.36 + 0.04 * Math.sin(t * 19 + 1) - W[LEG_R]) * k;
    W[ARM_L] += (1.5 + 0.06 * Math.sin(t * 17) - W[ARM_L]) * k;
    W[ARM_R] += (1.5 + 0.06 * Math.sin(t * 15 + 2) - W[ARM_R]) * k;
    W[ARM_L_OUT] += (0.07 - W[ARM_L_OUT]) * k;
    W[ARM_R_OUT] += (0.07 - W[ARM_R_OUT]) * k;
    W[HOP] *= 1 - k;
  }

  // --- waving
  k = a.wave;
  if (k > 0) {
    const out = 2.45 + 0.34 * Math.sin(t * 9.5);
    if (a.waveArm >= 0) {
      W[ARM_L] += (0.2 - W[ARM_L]) * k;
      W[ARM_L_OUT] += (out - W[ARM_L_OUT]) * k;
      W[HEAD_ROLL] -= k * 0.09;
    } else {
      W[ARM_R] += (0.2 - W[ARM_R]) * k;
      W[ARM_R_OUT] += (out - W[ARM_R_OUT]) * k;
      W[HEAD_ROLL] += k * 0.09;
    }
  }

  // --- off balance
  k = a.stagger;
  if (k > 0) {
    W[ROLL] += k * 0.2 * Math.sin(t * 15);
    W[PITCH] += k * 0.13 * Math.sin(t * 12 + 1);
    W[ARM_L_OUT] += k * (0.9 + 0.35 * Math.sin(t * 16));
    W[ARM_R_OUT] += k * (0.9 + 0.35 * Math.sin(t * 16 + 2.5));
  }

  // --- airborne flail
  k = a.tumble;
  if (k > 0) {
    W[ARM_L] += (0.5 + 1.4 * Math.sin(t * 10.3) - W[ARM_L]) * k;
    W[ARM_R] += (0.5 + 1.4 * Math.sin(t * 9.1 + 2) - W[ARM_R]) * k;
    W[ARM_L_OUT] += (0.85 + 0.45 * Math.sin(t * 7.7 + 1) - W[ARM_L_OUT]) * k;
    W[ARM_R_OUT] += (0.85 + 0.45 * Math.sin(t * 8.3 + 3) - W[ARM_R_OUT]) * k;
    W[LEG_L] += (0.75 * Math.sin(t * 8.9 + 0.5) - W[LEG_L]) * k;
    W[LEG_R] += (0.75 * Math.sin(t * 9.7 + 3.4) - W[LEG_R]) * k;
    W[LEG_L_OUT] += (0.38 + 0.25 * Math.sin(t * 6.3) - W[LEG_L_OUT]) * k;
    W[LEG_R_OUT] += (0.38 + 0.25 * Math.sin(t * 7.1 + 2) - W[LEG_R_OUT]) * k;
    W[HEAD_YAW] += (0.5 * Math.sin(t * 6) - W[HEAD_YAW]) * k;
    W[HEAD_PITCH] += (0.3 * Math.sin(t * 7.4) - W[HEAD_PITCH]) * k;
    W[HEAD_ROLL] *= 1 - k;
    W[PITCH] *= 1 - k;
    W[ROLL] *= 1 - k;
    W[HOP] *= 1 - k;
  }

  // --- lying in a heap: limbs flat in the plane of the body
  k = a.splay;
  if (k > 0) {
    W[ARM_L] += (0 - W[ARM_L]) * k;
    W[ARM_R] += (0 - W[ARM_R]) * k;
    W[ARM_L_OUT] += (a.splayArmL - W[ARM_L_OUT]) * k;
    W[ARM_R_OUT] += (a.splayArmR - W[ARM_R_OUT]) * k;
    W[LEG_L] += (0 - W[LEG_L]) * k;
    W[LEG_R] += (0 - W[LEG_R]) * k;
    W[LEG_L_OUT] += (a.splayLegL - W[LEG_L_OUT]) * k;
    W[LEG_R_OUT] += (a.splayLegR - W[LEG_R_OUT]) * k;
    W[HEAD_YAW] += (a.splayHead - W[HEAD_YAW]) * k;
    W[HEAD_PITCH] *= 1 - k;
    W[HEAD_ROLL] *= 1 - k;
    W[PITCH] *= 1 - k;
    W[ROLL] *= 1 - k;
    W[HOP] *= 1 - k;
  }

  // Hip height: the lower foot stays planted. Rigid legs make that a stiff bob; past
  // PLANT_LIMIT the dummy is simply airborne between strides (a run has a flight phase).
  // (footReach() is written out for each leg, for the reason given at WORK.)
  const reachL = (RIG.legLength * Math.cos(W[LEG_L]) + (W[LEG_L] < 0 ? TOE_TIP : HEEL_TIP) * Math.abs(Math.sin(W[LEG_L]))) * Math.cos(W[LEG_L_OUT]);
  const reachR = (RIG.legLength * Math.cos(W[LEG_R]) + (W[LEG_R] < 0 ? TOE_TIP : HEEL_TIP) * Math.abs(Math.sin(W[LEG_R]))) * Math.cos(W[LEG_R_OUT]);
  const pitch = W[PITCH], roll = W[ROLL];
  p.lift = Math.max(reachL, reachR, PLANT_REACH) - RIG.legLength + W[HOP];
  p.pitch = pitch;
  p.roll = roll;

  // Joint angles are relative to the torso, so take the lean back out of the limbs.
  p.legLFwd = W[LEG_L] + pitch;
  p.legRFwd = W[LEG_R] + pitch;
  p.armLFwd = W[ARM_L] + pitch;
  p.armRFwd = W[ARM_R] + pitch;
  p.legLOut = W[LEG_L_OUT] - roll;
  p.legROut = W[LEG_R_OUT] + roll;
  p.armLOut = W[ARM_L_OUT] - roll * 0.5;
  p.armROut = W[ARM_R_OUT] + roll * 0.5;
  p.headYaw = W[HEAD_YAW];
  p.headPitch = W[HEAD_PITCH] - pitch * 0.85;
  p.headRoll = W[HEAD_ROLL] - roll * 0.7;
  return p;
}

/**
 * Ground covered by one step (half a stride cycle) at a given stride, in metres at scale 1.
 * dummies.js advances the cycle by PI per step length so the feet do not skate.
 */
export function dummyStepLength(stride) {
  return 2 * RIG.legLength * Math.sin(LEG_SWING * Math.max(0.18, Math.min(stride, 1.2)));
}

/** How far below the hip joint the lowest point of a foot is, for a leg at `fwd` from the vertical. */
function footReach(fwd, out) {
  // Swung back the toe digs in, swung forward the heel does; half of that is allowed to sink.
  const tip = (fwd < 0 ? RIG.toe : RIG.heel) * 0.5;
  return (RIG.legLength * Math.cos(fwd) + tip * Math.abs(Math.sin(fwd))) * Math.cos(out);
}

// ---------------------------------------------------------------- matrices
// Everything below passes its numbers through typed-array scratch and object fields, never
// as float arguments: a float handed to a function that the engine does not inline is boxed
// on the heap, and this code runs six times per dummy per frame.
/** Torso placement: columns of the scaled rotation (0..8), then the position (9..11). */
const BASE = new Float64Array(12);
/** One joint: [x, y, z, yaw, pitch, roll]. */
const JARGS = new Float64Array(6);

function setJoint(x, y, z, yaw, pitch, roll) {
  JARGS[0] = x; JARGS[1] = y; JARGS[2] = z; JARGS[3] = yaw; JARGS[4] = pitch; JARGS[5] = roll;
}

/** out[o..o+15] = BASE * T(x, y, z) * Ry(yaw) * Rx(pitch) * Rz(roll), joint parameters from JARGS. */
function writeJoint(out, o) {
  const jx = JARGS[0], jy = JARGS[1], jz = JARGS[2];
  const cy = Math.cos(JARGS[3]), sy = Math.sin(JARGS[3]);
  const cx = Math.cos(JARGS[4]), sx = Math.sin(JARGS[4]);
  const cz = Math.cos(JARGS[5]), sz = Math.sin(JARGS[5]);
  // rows of the joint rotation (same convention as m4.compose)
  const r00 = cy * cz + sy * sx * sz, r01 = -cy * sz + sy * sx * cz, r02 = sy * cx;
  const r10 = cx * sz, r11 = cx * cz, r12 = -sx;
  const r20 = -sy * cz + cy * sx * sz, r21 = sy * sz + cy * sx * cz, r22 = cy * cx;
  const a00 = BASE[0], a10 = BASE[1], a20 = BASE[2];
  const a01 = BASE[3], a11 = BASE[4], a21 = BASE[5];
  const a02 = BASE[6], a12 = BASE[7], a22 = BASE[8];
  out[o] = a00 * r00 + a01 * r10 + a02 * r20;
  out[o + 1] = a10 * r00 + a11 * r10 + a12 * r20;
  out[o + 2] = a20 * r00 + a21 * r10 + a22 * r20;
  out[o + 3] = 0;
  out[o + 4] = a00 * r01 + a01 * r11 + a02 * r21;
  out[o + 5] = a10 * r01 + a11 * r11 + a12 * r21;
  out[o + 6] = a20 * r01 + a21 * r11 + a22 * r21;
  out[o + 7] = 0;
  out[o + 8] = a00 * r02 + a01 * r12 + a02 * r22;
  out[o + 9] = a10 * r02 + a11 * r12 + a12 * r22;
  out[o + 10] = a20 * r02 + a21 * r12 + a22 * r22;
  out[o + 11] = 0;
  out[o + 12] = a00 * jx + a01 * jy + a02 * jz + BASE[9];
  out[o + 13] = a10 * jx + a11 * jy + a12 * jz + BASE[10];
  out[o + 14] = a20 * jx + a21 * jy + a22 * jz + BASE[11];
  out[o + 15] = 1;
}

/**
 * Write the six model matrices of one posed dummy.
 * @param {object} body { x, y, z, yaw, quat [x,y,z,w], scale } - where the dummy is.
 *        Not tumbling: it stands on (x, y, z) facing `yaw`, and the pose's lift / pitch / roll
 *        place the torso above that point. Tumbling: (x, y, z) is the centre of the body (the
 *        torso origin) and `quat` its orientation.
 * @param {boolean} tumbling see body
 * @param {object} p pose from poseDummy()
 * @param {Float32Array} torso receives 1 matrix at offset `to`
 * @param {Float32Array} head receives 1 matrix at offset `ho`
 * @param {Float32Array} arm receives 2 matrices at offset `ao` (left, then right)
 * @param {Float32Array} leg receives 2 matrices at offset `lo` (left, then right)
 */
export function writeDummyMatrices(body, tumbling, p, torso, to, head, ho, arm, ao, leg, lo) {
  const s = body.scale;
  if (tumbling) {
    const q = body.quat;
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
    const xx = qx * x2, xy = qx * y2, xz = qx * z2;
    const yy = qy * y2, yz = qy * z2, zz = qz * z2;
    const wx = qw * x2, wy = qw * y2, wz = qw * z2;
    BASE[0] = (1 - (yy + zz)) * s; BASE[1] = (xy + wz) * s; BASE[2] = (xz - wy) * s;
    BASE[3] = (xy - wz) * s; BASE[4] = (1 - (xx + zz)) * s; BASE[5] = (yz + wx) * s;
    BASE[6] = (xz + wy) * s; BASE[7] = (yz - wx) * s; BASE[8] = (1 - (xx + yy)) * s;
    BASE[10] = body.y;
  } else {
    // Ry(yaw) * Rx(pitch) * Rz(roll), as m4.compose builds it
    const cy = Math.cos(body.yaw), sy = Math.sin(body.yaw);
    const cx = Math.cos(p.pitch), sx = Math.sin(p.pitch);
    const cz = Math.cos(p.roll), sz = Math.sin(p.roll);
    BASE[0] = (cy * cz + sy * sx * sz) * s; BASE[1] = cx * sz * s; BASE[2] = (-sy * cz + cy * sx * sz) * s;
    BASE[3] = (-cy * sz + sy * sx * cz) * s; BASE[4] = cx * cz * s; BASE[5] = (sy * sz + cy * sx * cz) * s;
    BASE[6] = sy * cx * s; BASE[7] = -sx * s; BASE[8] = cy * cx * s;
    BASE[10] = body.y + (RIG.hipHeight + p.lift) * s;
  }
  BASE[9] = body.x;
  BASE[11] = body.z;

  torso[to] = BASE[0]; torso[to + 1] = BASE[1]; torso[to + 2] = BASE[2]; torso[to + 3] = 0;
  torso[to + 4] = BASE[3]; torso[to + 5] = BASE[4]; torso[to + 6] = BASE[5]; torso[to + 7] = 0;
  torso[to + 8] = BASE[6]; torso[to + 9] = BASE[7]; torso[to + 10] = BASE[8]; torso[to + 11] = 0;
  torso[to + 12] = BASE[9]; torso[to + 13] = BASE[10]; torso[to + 14] = BASE[11]; torso[to + 15] = 1;

  setJoint(0, RIG.neckY, 0, p.headYaw, p.headPitch, p.headRoll);
  writeJoint(head, ho);
  // A positive joint pitch swings a hanging limb backward, hence the minus signs; the
  // right-hand limbs mirror the spread.
  setJoint(RIG.shoulderX, RIG.shoulderY, 0, 0, -p.armLFwd, p.armLOut);
  writeJoint(arm, ao);
  setJoint(-RIG.shoulderX, RIG.shoulderY, 0, 0, -p.armRFwd, -p.armROut);
  writeJoint(arm, ao + 16);
  setJoint(RIG.hipX, RIG.hipY, 0, 0, -p.legLFwd, p.legLOut);
  writeJoint(leg, lo);
  setJoint(-RIG.hipX, RIG.hipY, 0, 0, -p.legRFwd, -p.legROut);
  writeJoint(leg, lo + 16);
}

// ---------------------------------------------------------------- preview
/** Named poses for the mesh previewer: animation inputs plus how to place the body. */
const PREVIEW_POSES = {
  stand: {},
  idle: { t: 1.4, look: 0.5 },
  walk: { stride: 0.45, phase: Math.PI / 2 },
  jog: { stride: 0.7, phase: Math.PI / 2 },
  flee: { stride: 1, phase: Math.PI / 2, panic: 1, t: 0.42 },
  wave: { wave: 1, waveArm: 1, t: 0.16, look: 0.3 },
  reach: { reach: 1, t: 0.1 },
  stagger: { stagger: 1, t: 0.33 },
  fly: { tumble: 1, t: 0.31, euler: [0.5, 1.15, 0.5], y: 1.7 },
  down: { tumble: 0, splay: 1, euler: [0.4, -Math.PI / 2, 0], y: RIG.restHeight },
};

/**
 * One combined MeshData of an assembled dummy, for tools/preview-mesh.mjs.
 * @param {string|object} [pose='stand'] 'stand' | 'idle' | 'walk' | 'jog' | 'flee' | 'wave' | 'reach' |
 *        'stagger' | 'fly' | 'down', or an object of createDummyAnim() fields
 * @param {object} [opts] { tint: colour multiplied in, as the renderer does; ground: true adds a floor
 *        slab; strip: n lays out n copies stepping through the stride cycle / the clock; scale;
 *        plus any createDummyAnim() field to override }
 */
export function previewDummy(pose = 'stand', opts = {}) {
  const parts = buildDummyParts();
  const base = typeof pose === 'string' ? PREVIEW_POSES[pose] : pose;
  if (!base) throw new Error(`previewDummy: unknown pose "${pose}" (${Object.keys(PREVIEW_POSES).join(', ')})`);
  const B = new MeshBuilder();
  const count = opts.strip || 1;
  const scale = opts.scale || 1;
  const anim = createDummyAnim();
  const p = createDummyPose();
  const body = { x: 0, y: 0, z: 0, yaw: opts.yaw || 0, quat: quat.create(), scale };
  const mats = { torso: new Float32Array(16), head: new Float32Array(16), arm: new Float32Array(32), leg: new Float32Array(32) };
  const fresh = createDummyAnim();
  for (let i = 0; i < count; i++) {
    for (const key of Object.keys(fresh)) anim[key] = opts[key] ?? base[key] ?? fresh[key];
    if (count > 1) {
      // A contact sheet: step the stride cycle when the pose is walking, the clock otherwise.
      if (anim.stride > 0 && !anim.reach) anim.phase = (i / count) * Math.PI * 2;
      else anim.t += i * (opts.dt || 0.07);
    }
    poseDummy(p, anim);
    body.x = (i - (count - 1) / 2) * 1.1;
    body.y = base.euler ? base.y * scale : 0;
    if (base.euler) quat.fromEuler(body.quat, base.euler[0], base.euler[1], base.euler[2]);
    writeDummyMatrices(body, !!base.euler, p, mats.torso, 0, mats.head, 0, mats.arm, 0, mats.leg, 0);
    B.merge(parts.torso, mats.torso);
    B.merge(parts.head, mats.head);
    for (let side = 0; side < 2; side++) {
      B.merge(parts.arm, mats.arm.subarray(side * 16, side * 16 + 16));
      B.merge(parts.leg, mats.leg.subarray(side * 16, side * 16 + 16));
    }
  }
  if (opts.tint) {
    const tint = toRgb(opts.tint);
    for (let i = 0; i < B.col.length; i += 3) { B.col[i] *= tint[0]; B.col[i + 1] *= tint[1]; B.col[i + 2] *= tint[2]; }
  }
  if (opts.ground) {
    // Small tiles: the previewer sorts whole polygons, one big slab would cut through the legs.
    const half = Math.ceil((count * 1.1 + 0.6) / 0.4);
    for (let i = -half; i < half; i++) for (let j = -4; j < 4; j++) B.plane(i * 0.2 + 0.1, -0.002, j * 0.2 + 0.1, 0.2, 0.2, (i + j) & 1 ? [0.6, 0.64, 0.68] : [0.66, 0.7, 0.74]);
  }
  return B.build();
}
