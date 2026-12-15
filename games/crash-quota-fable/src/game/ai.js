// Rival drivers: the brains of the five feral self-driving prototypes.
//
// Every driver is three thin layers, run once per simulation step:
//   brain  - a small state machine per style (hunter, cruiser, ambusher, blocker, wrongway).
//            It only decides WHERE to go and HOW FAST: an aim point, a wanted speed, a few flags.
//   pilot  - the driving skills every style shares. Turns the aim into steering (pure pursuit),
//            the wanted speed into throttle / brake, and layers on feelers for static colliders
//            and the map edge, give-way for other rivals, and the unstick manoeuvre.
//   output - sanitised, slew-limited values written into vehicle.controls.
//
// Lapping uses a speed profile computed once per driver from the route's curvature and the
// car's grip and brakes (corner speeds, then a braking sweep), so "brake before the corner"
// is a table lookup instead of a per-step scan.
//
// Pure JS, no DOM. Nothing is allocated per step: all scratch state lives on the driver.
// Randomness comes from a private stream seeded from the rng given to createDriver, so a
// race replays exactly and resetDriver() rewinds it.

import { clamp, clamp01, wrapAngle, moveToward, makeRng } from '../engine/math.js';
import { SURFACES, SIM_DT } from './config.js';
import { pointInBox } from './kit.js';
import * as vehicleModule from './vehicle.js';

// The drivers plan with the physics' own handling numbers, so retuning the cars retunes the
// rivals with them. (Namespace import: a renamed export degrades to the fallbacks, not a crash.)
const VT = vehicleModule.VEHICLE_TUNE || {};

function finite0(v, fallback) {
  return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity ? v : fallback;
}

// ---------------------------------------------------------------- tuning
/**
 * Driving constants shared by every style. Exported so tests and the lead can inspect them;
 * per-rival character comes from spec.ai = { style, aggression, skill } in config.js.
 */
export const AI_TUNE = {
  /** Sideways grip (m/s^2) the tyres really hold at spec.grip 1.0 on asphalt: straight from the physics. */
  tyreGrip: finite0(VT.lateralGrip, 24) * finite0(VT.yawGripUse, 0.95),
  /** Share of that grip a skill-1.0 driver plans its corners with (lower skill uses less). */
  gripUse: 0.9,
  /** The steering lock shrinks as 1 / (1 + steerFalloff * speed / topSpeed): also from the physics. */
  steerFalloff: finite0(VT.steerSpeedFalloff, 3),
  /** Launch and reverse acceleration as shares of spec.accel: also from the physics. */
  launch: finite0(VT.launch, 0.5),
  reverse: finite0(VT.reverse, 0.38),
  /** Fraction of spec.brake assumed when planning braking distances. */
  brakeUse: 0.75,
  /** Distance (m) over which route curvature is measured for the speed profile. */
  curvSpan: 10,
  /** Steering lookahead = lookBase + lookTime * speed, in metres (lookTime grows with skill). */
  lookBase: 4,
  lookMin: 6,
  lookMax: 42,
  /** Keep this far (m) inside the usable edge of the road. */
  edge: 0.6,
  /** How far ahead (s) the feelers reach, and their half-angle. */
  feelTime: 0.75,
  feelTimeRoute: 0.45,
  feelAngle: 0.35,
  /** Stuck = asking for drive but slower than stuckSpeed for stuckAfter seconds. */
  stuckSpeed: 1,
  stuckAfter: 1.2,
  unstickFor: 1.2,
  /** Failed unstick attempts before the driver gives up on its current line. */
  stuckTries: 3,
  /** Steering slew, full-scale units per second. */
  steerSlew: 7,
  /** A player further than this outside the map is treated as absent (attract mode parks a ghost far away). */
  outOfPlay: 60,
  /**
   * Jammed = bumper against the same car for jamAfter seconds while slower than jamSpeed.
   * Leaning on it harder never helps, so the driver backs out and takes the other side.
   */
  jamAfter: 1.2,
  jamSpeed: 4,
  jamDetour: 3,
  /** ...and keeps backing until that car is out of its way, for at most this long (s). */
  jamBackMax: 3,
  /** Once out of the way it waits this long (s) at most for the other car to come past. */
  jamPauseMax: 1.5,
  /**
   * The wrong-way driver moves into the lane of an oncoming player from hogSight metres out and
   * fixes its line hogCommitTime seconds before they meet, never closer than hogCommit metres:
   * from there it is a game of chicken, not a guided missile.
   */
  hogSight: 110,
  hogCommit: 48,
  hogCommitTime: 0.9,
  /**
   * ...and it comes down to this speed (m/s) for the pass. Two cars closing at full pace leave
   * nobody time to move a car's width; this keeps the last 40 m worth about three quarters of a second.
   */
  hogSpeed: 17,
  /** Chance that its nerve fails and it takes the lane beside the player's = (1 - aggression) * hogNerve. */
  hogNerve: 0.5,
  /** Share of its planned speed the cruiser laps at when nobody is behind it. */
  cruisePace: 0.7,
  /** Share of the planned speed the blocker may use to get in front of the player and stay there. */
  blockPace: 1.06,
  /** Ambusher: seconds between deciding to go and the car actually moving off. */
  launchLag: 0.18,
  /**
   * ...and it aims to reach the player's lane this much (s) before the player does. Early puts
   * it in their path, where the line can still bend toward them; late is a clean miss behind them.
   */
  launchLead: 0.2,
};

const STYLES = ['hunter', 'cruiser', 'ambusher', 'blocker', 'wrongway'];
const SIN_FEEL = Math.sin(AI_TUNE.feelAngle);
const COS_FEEL = Math.cos(AI_TUNE.feelAngle);
/** Side feelers are shorter than the centre one: they only need to pick a side. */
const SIDE_FRAC = 0.75;
/** Distance from the route beyond which the windowed nearest-point search is not trusted. */
const FAR_OFF = 30;
/** Speed (m/s) for turning round in the open: fast enough to swing quickly, slow enough for a tight circle. */
const TURNABOUT_SPEED = 10;
/** Length (m) of the ambusher's planned run-up table, one entry per metre. */
const RUN_N = 64;
/** More of the physics' own numbers, for planning a standing start over grass. */
const HILL_START = finite0(VT.hillStart, 0.6);
const ROLL_DRAG = finite0(VT.rollingDrag, 0.35);

/**
 * vehicle -> its driver. Lets one driver read where another rival is on the Loop (its lane)
 * without searching the route again. Weak, so finished races are collected with their vehicles.
 */
const DRIVERS = new WeakMap();

/**
 * Route positions of vehicles that have no driver here (in attract mode the real player car is
 * parked on the road while the rivals chase a far-away stand-in). Recomputed only when the
 * vehicle has moved, so a parked car costs one search for the whole race.
 */
const STRANGERS = new WeakMap();

const finite = finite0;
const mod = (a, n) => ((a % n) + n) % n;

function nearResult() {
  return { index: 0, t: 0, x: 0, z: 0, dist: 0, s: 0, yaw: 0, w: 0, side: 0 };
}

/** Where is vehicle `o` on the Loop? Its own driver knows; otherwise look it up (cached). */
function routePosOf(d, o) {
  const od = DRIVERS.get(o);
  if (od) return od.near;
  if (d.hasPlayer && d.ctx && o === d.ctx.player) return d.pNear;   // already tracked every step
  let rec = STRANGERS.get(o);
  if (!rec) {
    rec = { near: nearResult(), hint: -1, x: NaN, z: NaN };
    STRANGERS.set(o, rec);
  }
  const x = o.pos[0], z = o.pos[2];
  if (x !== rec.x || z !== rec.z) {
    // moved a long way since it was last looked up: the old index is no place to start from
    const jump = !((x - rec.x) * (x - rec.x) + (z - rec.z) * (z - rec.z) < 100);
    d.route.nearest(x, z, jump || rec.near.dist > FAR_OFF ? -1 : rec.hint, rec.near);
    rec.hint = rec.near.index;
    rec.x = x; rec.z = z;
  }
  return rec.near;
}

// ---------------------------------------------------------------- create / reset
/**
 * Create the driver for one rival. Behaviour comes from vehicle.spec.ai.
 * @param {object} vehicle  see docs/ARCHITECTURE.md 4.3
 * @param {object} world    see docs/ARCHITECTURE.md 4.2
 * @param {object} rng      seeded rng from makeRng(); only read here, to seed the driver's own stream
 * @returns {object} driver. Readable extras: driver.mode (what it is doing now), driver.aimX / aimZ,
 *                   driver.wantSpeed, driver.lane, driver.style, driver.aggression, driver.skill.
 */
export function createDriver(vehicle, world, rng) {
  const spec = vehicle.spec || {};
  const ai = spec.ai || {};
  const style = STYLES.indexOf(ai.style) >= 0 ? ai.style : 'cruiser';
  const aggression = clamp01(finite(ai.aggression, 0.5));
  const skill = clamp01(finite(ai.skill, 0.6));
  const route = world.route;
  const n = route.points.length;
  const topSpeed = finite(spec.topSpeed, 30);
  const wheelBase = finite(spec.wheelBase, 2.7);
  const steerLock = finite(spec.steerLock, 0.55);

  const d = {
    vehicle, world, route, style, aggression, skill,
    seed: Math.floor(finite(rng && rng.next ? rng.next() : 0.5, 0.5) * 4294967296) >>> 0,
    rng: null,
    /** +1 laps the Loop the normal way, -1 against it. */
    dir: style === 'wrongway' ? -1 : 1,

    // ---- car numbers, cached
    topSpeed, wheelBase, steerLock,
    halfWidth: finite(spec.halfWidth, 0.95),
    halfLength: finite(spec.halfLength, 2.3),
    height: finite(spec.height, 1.4),
    /** Acceleration (m/s^2) actually available off the line, and in reverse. */
    accel: Math.max(0.5, finite(spec.accel, 10) * AI_TUNE.launch),
    accelRev: Math.max(0.5, finite(spec.accel, 10) * AI_TUNE.reverse),
    brake: Math.max(1, finite(spec.brake, 20)),
    /** Lateral acceleration this driver is prepared to corner at (on asphalt). */
    latAccel: AI_TUNE.tyreGrip * finite(spec.grip, 1) * AI_TUNE.gripUse * (0.78 + 0.22 * skill),
    /** ...and what the tyres would really give, for "how tight can I possibly turn at this speed". */
    latLimit: AI_TUNE.tyreGrip * finite(spec.grip, 1),
    lookTime: 0.28 + 0.12 * skill,

    /** Planned speed (m/s) at every route point for this car, lapping the normal way and against it. */
    profileFwd: new Float32Array(n),
    profileRev: new Float32Array(n),
    /** Average distance between route points (m). */
    spacing: route.length / Math.max(1, n),

    // ---- scratch (never reallocated)
    near: nearResult(),
    pNear: nearResult(),
    chk: nearResult(),
    look: { x: 0, z: 0, yaw: 0, w: 0, index: 0, s: 0 },
    tmpPt: { x: 0, z: 0, yaw: 0, w: 0, index: 0, s: 0 },
    hits: [],
    tmp2: [0, 0],
    /** Ambusher: seconds from a standing start to cover k metres of its run-up, planned when it parks. */
    runT: new Float32Array(RUN_N),

    // ---- state; every field below is (re)initialised by resetDriver()
    mode: 'lap',
  };
  buildProfiles(d);
  resetDriver(d);
  DRIVERS.set(vehicle, d);
  return d;
}

/**
 * Put a driver back to its starting state (call after the vehicle has been moved back to its spawn).
 * Also rewinds the driver's private random stream, so the same race replays the same way.
 * @param {object} driver
 */
export function resetDriver(driver) {
  const d = driver;
  const rng = (d.rng = makeRng(d.seed));
  const { style, aggression, skill } = d;

  d.mode = 'lap';
  d.modeTime = 0;
  d.modeDur = 0;
  d.clock = 0;

  // route tracking
  d.hint = -1;
  d.fullSearchCd = 0;
  d.pHint = -1;
  d.pFullSearchCd = 0;
  d.near.dist = 0;
  d.pNear.dist = 0;

  // lane: metres to the LEFT of the route's own direction. Cruiser and wrongway hold the middle;
  // the others get a seeded lane of their own so the pack is not nose to tail.
  const spread = style === 'cruiser' || style === 'wrongway' ? 0 : rng.range(0.8, 2.6) * rng.sign();
  d.laneBase = spread;
  d.lane = spread;
  d.laneTarget = spread;
  d.laneRateBase = 2.5 + 4 * aggression;
  d.laneRate = d.laneRateBase;

  // low skill = a slow seeded wobble in the lane and a little steering noise
  d.wobbleAmp = (1 - skill) * 1.1;
  d.wobbleF1 = rng.range(0.55, 0.95);
  d.wobbleF2 = rng.range(1.7, 2.6);
  d.wobbleP1 = rng.range(0, 6.283);
  d.wobbleP2 = rng.range(0, 6.283);
  d.wobble = 0;

  // brain outputs
  d.aimX = d.vehicle.pos ? d.vehicle.pos[0] : 0;
  d.aimZ = d.vehicle.pos ? d.vehicle.pos[2] : 0;
  d.wantSpeed = 0;
  d.reverse = false;
  d.hold = false;
  d.hardBrake = false;

  // player awareness
  d.hasPlayer = false;
  d.pDist = Infinity;
  d.pLx = 0;
  d.pLz = 0;
  d.pGap = Infinity;
  d.pAlong = 0;
  d.pAcc = 0;
  d.touchTime = 0;
  d.hitPlayer = false;
  d.prevSpeed = 0;
  d.cooldown = 0;
  /** True while the brain is going for the player: only then is the player not something to steer round. */
  d.attack = false;
  /** True while the brain wants the speed kept whatever the steering asks for (a charge, not a corner). */
  d.flatOut = false;
  d.jamWith = null;
  d.jamTime = 0;
  d.jamEscape = 0;
  d.jamX = 0; d.jamZ = 0; d.jamSin = 0; d.jamCos = 1; d.jamGo = 1; d.jamShift = 0;
  d.jamRoute = false;
  d.jamDir = 1;
  d.jamPause = false;
  d.hogSet = false;
  d.hogShy = false;
  d.hogOff = 0;
  d.hogX = 0; d.hogZ = 0; d.hogDx = 0; d.hogDz = 1;

  // style numbers scaled by aggression
  d.engageDist = style === 'hunter' ? 58 + 36 * aggression        // ~90 m at 0.9
    : style === 'wrongway' ? 39 + 35 * aggression                  // ~60 m at 0.6
      : style === 'ambusher' ? 45 * (0.86 + 0.2 * aggression)      // ~45 m at 0.7
        : 60 * (0.8 + 1.0 * aggression);                           // cruiser: ~60 m at 0.2
  d.giveUpDist = 150;
  d.leadSkill = 0.55 + 0.45 * skill;

  // hunter
  d.backReverse = false;
  d.losCd = 0;
  d.losClear = true;

  // ambusher
  d.spotOk = false;
  d.spotX = 0; d.spotZ = 0; d.spotYaw = 0;
  d.spotS = 0; d.spotSide = 1; d.spotOff = 12; d.spotStopS = 0;
  d.spotLead = 120;
  d.relDir = 1;
  d.backinReverse = true;
  d.dwell = 0;
  d.timingError = 0;
  d.patience = 0;
  d.idle = 0;
  d.launchMin = 0;
  d.launches = 0;
  d.launchTimed = false;
  d.launchEta = 0;
  d.launchX = 0; d.launchZ = 0;
  d.crossS = 0;

  // blocker
  d.bcState = 0;                       // 0 idle, 1 easing off to lure the player in, 2 on the brakes
  d.bcTimer = rng.range(5, 9) * (1.4 - 0.7 * aggression);
  d.bcTime = 0;
  d.bcFloor = 6;
  d.gap = 0;

  // pilot
  d.slideTime = 0;
  d.noseTime = 0;
  d.steerOut = 0;
  d.throttleOut = 0;
  d.sinYaw = 0;
  d.cosYaw = 1;
  d.reach = 0;
  d.feelC = 0; d.feelL = 0; d.feelR = 0;
  d.avoidSide = 0;
  d.avoidHold = 0;
  d.ctx = null;
  d.laneShift = 0;
  d.passSide = 0;
  d.passHold = 0;
  d.dodge = 0;
  d.dodgeTarget = 0;
  d.dodgeHold = 0;
  d.laneBlocked = false;
  d.onRoute = false;
  d.dt = SIM_DT;
  d.avoidSteer = 0;
  d.avoidCap = Infinity;
  d.avoidU = 0;
  d.trafficSteer = 0;
  d.trafficCap = Infinity;

  // unstick
  d.stuckTime = 0;
  d.stuckCount = 0;
  d.stuckX = 0; d.stuckZ = 0;
  d.unstickTime = 0;
  d.unstickElapsed = 0;
  d.unstickDir = -1;
  d.unstickSteer = 1;
  d.unstickBlocked = 0;
  d.unstickFlip = rng.sign();
  d.detourTime = 0;
  d.detourLane = 0;
}

/**
 * Fill the speed profiles: the speed this car should carry at every route point when lapping
 * the normal way round (d.profileFwd) and against it (d.profileRev). First the grip-limited
 * corner speed, then a sweep against the direction of travel so each point is slow enough to
 * brake for what follows it.
 */
function buildProfiles(d) {
  const { world, route, profileFwd, profileRev } = d;
  const pts = route.points, cum = route.cum, n = pts.length;
  const aBrake = d.brake * AI_TUNE.brakeUse;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    let k = Math.abs(route.curvatureAt(cum[i], AI_TUNE.curvSpan));
    // a lane on the inside of the bend is a tighter circle than the centre line
    const lane = Math.min(2.5, Math.max(0, p.w - d.halfWidth - AI_TUNE.edge));
    const r = Math.max(4, 1 / Math.max(k, 1e-5) - lane);
    k = 1 / r;
    const surf = SURFACES[world.surfaceAt(p.x, p.z)] || SURFACES.asphalt;
    const vCorner = Math.sqrt((d.latAccel * surf.grip) / k);
    profileFwd[i] = profileRev[i] = Math.min(d.topSpeed, finite(vCorner, d.topSpeed));
  }
  // two sweeps each so the envelope wraps around the start / finish seam
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      const j = (i + 1) % n;                            // forward: travelling from point i to point j
      const lim = Math.sqrt(profileFwd[j] * profileFwd[j] + 2 * aBrake * (cum[i + 1] - cum[i]));
      if (profileFwd[i] > lim) profileFwd[i] = lim;
    }
    for (let j = 0; j < n; j++) {
      const i = (j + n - 1) % n;                        // reverse: travelling from point j to point i
      const lim = Math.sqrt(profileRev[i] * profileRev[i] + 2 * aBrake * (cum[i + 1] - cum[i]));
      if (profileRev[j] > lim) profileRev[j] = lim;
    }
  }
}

// ---------------------------------------------------------------- step
/**
 * Advance one driver by one simulation step and write vehicle.controls.
 * @param {object} driver
 * @param {{world: object, player: object, vehicles: object[], time: number}} ctx
 * @param {number} dt seconds
 */
export function stepDriver(driver, ctx, dt) {
  const d = driver;
  const v = d.vehicle;
  let c = v.controls;
  if (!c) c = v.controls = { throttle: 0, steer: 0, handbrake: false, boost: false };

  if (v.wrecked) {
    c.throttle = 0; c.steer = 0; c.handbrake = false; c.boost = false;
    d.mode = 'wrecked';
    d.steerOut = 0; d.throttleOut = 0; d.wantSpeed = 0;
    locateSelf(d, dt > 0 ? dt : SIM_DT);               // the others still steer round the wreck by its lane
    return;
  }
  if (d.mode === 'wrecked') d.mode = 'lap';            // repaired / reset without resetDriver()

  // A car whose own position is not a finite number is the physics' problem, but it must not
  // become ours: a spatial query at infinity never returns. Coast until it comes back.
  const px = v.pos[0], pz = v.pos[2];
  if (!(px - px === 0 && pz - pz === 0)) {
    c.throttle = 0; c.steer = 0; c.handbrake = false; c.boost = false;
    d.steerOut = 0; d.throttleOut = 0;
    return;
  }

  if (!(dt > 0)) dt = SIM_DT;
  else if (dt > 0.1) dt = 0.1;
  d.dt = dt;
  d.ctx = ctx;
  d.clock += dt;
  d.modeTime += dt;
  if (d.cooldown > 0) d.cooldown -= dt;
  if (d.avoidHold > 0) d.avoidHold -= dt;
  if (d.detourTime > 0) d.detourTime -= dt;

  const yaw = finite(v.yaw, 0);
  d.sinYaw = Math.sin(yaw);
  d.cosYaw = Math.cos(yaw);
  d.wobble = d.wobbleAmp * (0.65 * Math.sin(d.clock * d.wobbleF1 + d.wobbleP1) + 0.35 * Math.sin(d.clock * d.wobbleF2 + d.wobbleP2));

  locateSelf(d, dt);
  const player = sensePlayer(d, ctx, dt);

  // ---- brain
  d.reverse = false;
  d.hold = false;
  d.hardBrake = false;
  d.onRoute = false;
  d.attack = false;
  d.flatOut = false;
  d.laneTarget = d.laneBase;
  d.laneRate = d.laneRateBase;
  switch (d.style) {
    case 'hunter': thinkHunter(d, player, dt); break;
    case 'ambusher': thinkAmbusher(d, player, dt); break;
    case 'blocker': thinkBlocker(d, player, dt); break;
    case 'wrongway': thinkWrongway(d, player, dt); break;
    default: thinkCruiser(d, player, dt); break;
  }

  // ---- pilot
  if (d.unstickTime > 0) {
    d.jamEscape = 0;                                   // backing out did not work either: the unstick decides
    unstick(d, dt);
  } else {
    if (d.jamEscape > 0) jamBackOut(d, dt);
    pilot(d, ctx, dt);
    if (d.jamEscape <= 0) senseJam(d, ctx, dt);
  }

  // ---- output: never hand the physics a NaN or an out-of-range value
  let th = d.throttleOut, st = d.steerOut;
  if (!(th === th)) th = 0;
  if (!(st === st)) st = 0;
  d.throttleOut = th = th > 1 ? 1 : th < -1 ? -1 : th;
  d.steerOut = st = st > 1 ? 1 : st < -1 ? -1 : st;
  c.throttle = th;
  c.steer = st;
  c.handbrake = d.hold && d.unstickTime <= 0;
  c.boost = false;
  d.prevSpeed = finite(v.speed, 0);
}

function setMode(d, mode) {
  d.mode = mode;
  d.modeTime = 0;
}

// ---------------------------------------------------------------- sensing
/** Where am I on the Loop? Windowed search from last step's index, full search when far off it. */
function locateSelf(d, dt) {
  const v = d.vehicle, near = d.near;
  d.fullSearchCd -= dt;
  let hint = d.hint;
  if (hint >= 0 && near.dist > FAR_OFF && d.fullSearchCd <= 0) hint = -1;
  if (hint < 0) d.fullSearchCd = 0.4;
  d.route.nearest(v.pos[0], v.pos[2], hint, near);
  d.hint = near.index;
}

/**
 * Refresh everything the brains read about the player. Returns the player vehicle, or null when
 * there is nobody to react to (no player, wrecked, or parked far outside the map in attract mode).
 */
function sensePlayer(d, ctx, dt) {
  const v = d.vehicle;
  const p = ctx ? ctx.player : null;
  d.hitPlayer = false;
  if (!p || p === v || p.wrecked || !p.pos) return losePlayer(d);
  const b = d.world.bounds, out = AI_TUNE.outOfPlay;
  const x = p.pos[0], z = p.pos[2];
  // written so that NaN fails the test too
  if (!(x > b.minX - out && x < b.maxX + out && z > b.minZ - out && z < b.maxZ + out)) return losePlayer(d);

  d.hasPlayer = true;
  const dx = x - v.pos[0], dz = z - v.pos[2];
  const dist = Math.sqrt(dx * dx + dz * dz);
  const sy = d.sinYaw, cy = d.cosYaw;
  d.pDist = dist;
  d.pLx = dx * cy - dz * sy;
  d.pLz = dx * sy + dz * cy;

  // Contact. The physics does not tell the driver about impacts, so infer them: the two boxes
  // are (nearly) touching along the line between their centres AND the car was jolted, or
  // they have been leaning on each other for a while.
  if (dist < 18) {
    const inv = 1 / (dist || 1);
    const ux = dx * inv, uz = dz * inv;
    const ps = p.spec || v.spec;
    const mine = d.halfWidth * Math.abs(ux * cy - uz * sy) + d.halfLength * Math.abs(ux * sy + uz * cy);
    const pyaw = finite(p.yaw, 0);
    const pc = Math.cos(pyaw), psn = Math.sin(pyaw);
    const theirs = finite(ps.halfWidth, 0.95) * Math.abs(ux * pc - uz * psn) + finite(ps.halfLength, 2.3) * Math.abs(ux * psn + uz * pc);
    const gap = dist - mine - theirs;
    d.pGap = gap;
    if (gap < 0.45) d.touchTime += dt; else d.touchTime = 0;
    const jolt = Math.abs(finite(v.speed, 0) - d.prevSpeed) / dt;
    if ((gap < 1.0 && jolt > 55) || d.touchTime > 0.45) d.hitPlayer = true;
  } else {
    d.pGap = Infinity;
    d.touchTime = 0;
  }

  // Route position of the player: every style reasons along the Loop.
  {
    const pn = d.pNear;
    d.pFullSearchCd -= dt;
    let hint = d.pHint;
    if (hint >= 0 && pn.dist > FAR_OFF && d.pFullSearchCd <= 0) hint = -1;
    if (hint < 0) d.pFullSearchCd = 0.4;
    d.route.nearest(x, z, hint, pn);
    d.pHint = pn.index;
    // the player's speed along the Loop (negative when driving it backwards), and how it is changing
    const along = finite(p.vel[0], 0) * Math.sin(pn.yaw) + finite(p.vel[2], 0) * Math.cos(pn.yaw);
    d.pAcc += ((along - d.pAlong) / dt - d.pAcc) * (dt * 4 < 1 ? dt * 4 : 1);
    d.pAlong = along;
  }
  return p;
}

function losePlayer(d) {
  d.hasPlayer = false;
  d.pDist = Infinity;
  d.pGap = Infinity;
  d.touchTime = 0;
  d.pHint = -1;
  d.pAlong = 0;
  d.pAcc = 0;
  return null;
}

// ---------------------------------------------------------------- shared brain moves
/**
 * Lap the Loop: aim at a point `lookahead` metres further along it, shifted sideways into the
 * driver's lane, and take the wanted speed from the profile.
 * @param {number} pace  fraction of the planned speed
 * @param {number} cap   hard upper limit in m/s
 */
function followRoute(d, pace, cap) {
  const v = d.vehicle, route = d.route, near = d.near;
  const speed = Math.abs(finite(v.speed, 0));
  let look = AI_TUNE.lookBase + d.lookTime * speed;
  if (look < AI_TUNE.lookMin) look = AI_TUNE.lookMin; else if (look > AI_TUNE.lookMax) look = AI_TUNE.lookMax;
  const p = route.pointAt(near.s + d.dir * look, d.look);

  const lim = Math.max(0, p.w - d.halfWidth - AI_TUNE.edge);
  let lane = (d.detourTime > 0 ? d.detourLane : d.lane) + d.wobble;
  if (lane > lim) lane = lim; else if (lane < -lim) lane = -lim;
  lane += trafficLane(d, lane, lim, speed);
  lane += dodgeLane(d, p, look, lane, lim);
  d.aimX = p.x + Math.cos(p.yaw) * lane;
  d.aimZ = p.z - Math.sin(p.yaw) * lane;
  d.onRoute = true;

  let vp = plannedSpeed(d, d.dir, speed) * pace;
  if (d.laneBlocked && vp > 9) vp = 9;                 // nowhere to go round: slow right down
  d.wantSpeed = vp < cap ? vp : cap;
}

/**
 * The profile's speed for where the car is now, travelling `dir` round the Loop - taking the
 * lower of here and a little further on, because brakes and throttle do not act instantly.
 */
function plannedSpeed(d, dir, speed) {
  const near = d.near;
  const prof = dir > 0 ? d.profileFwd : d.profileRev, n = prof.length;
  const i = near.index;
  const j = i + 1 < n ? i + 1 : 0;
  let vp = prof[i] + (prof[j] - prof[i]) * near.t;
  const lag = Math.round((speed * 0.22) / d.spacing);
  if (lag > 0) {
    const k = mod(i + dir * lag, n);
    if (prof[k] < vp) vp = prof[k];
  }
  return vp;
}

/**
 * Speed limit for chasing something along the road: a little over the lapping plan for the
 * way the car is pointing, so a pursuit still brakes for the corner at the end of the
 * straight. Fades out as the car gets away from the road, where the plan means nothing.
 */
function chaseCap(d) {
  const near = d.near;
  const over = near.dist - near.w;                     // metres outside the usable road
  if (over > 12) return d.topSpeed;
  const v = d.vehicle;
  const dir = Math.cos(finite(v.yaw, 0) - near.yaw) >= 0 ? 1 : -1;
  const speed = Math.abs(finite(v.speed, 0));
  const cap = plannedSpeed(d, dir, speed) * 1.12 + 1.5 + (over > 0 ? over * 2.5 : 0);
  return cap < d.topSpeed ? cap : d.topSpeed;
}

/**
 * Other rivals (and wrecks) on the Loop ahead that this car is closing on or sitting behind:
 * returns the lane shift (m, + = left of the route's direction) that passes them with room to
 * spare, and sets d.trafficCap when there is no room and the car has to follow instead.
 * Reasoning in lanes rather than straight-line headings is what lets two cars meeting on a
 * bend sort themselves out early.
 *
 * Head-on meetings are deliberately one-sided: the car driving against the Loop holds its
 * line (it is a road hog) and the cars going the right way move over for it. Two cars each
 * dodging the other is how they end up mirroring one another into a crash.
 */
function trafficLane(d, lane, lim, speed) {
  const ctx = d.ctx;
  const list = ctx ? ctx.vehicles : null;
  let want = 0;
  d.trafficCap = Infinity;
  if (list) {
    const v = d.vehicle, route = d.route, player = ctx.player, sMe = d.near.s, dir = d.dir;
    const headway = 3 + 0.35 * speed;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === v || (o === player && d.attack)) continue;   // never give way to the one being hunted
      const on = routePosOf(d, o);
      if (on.dist > on.w + 3) continue;                 // not on the road: giveWay() handles it
      const ds = route.delta(sMe, on.s) * dir;          // metres ahead of me in my direction of travel
      const os = o.spec;
      const oHalfW = os ? finite(os.halfWidth, 1) : 1;
      const both = d.halfLength + (os ? finite(os.halfLength, 2.4) : 2.4);
      if (ds < -both - 1.5 || ds > 160) continue;       // well behind me, or far ahead
      const oAlong = (o.vel[0] * Math.sin(on.yaw) + o.vel[2] * Math.cos(on.yaw)) * dir;
      const oncoming = oAlong < -1;
      // I am the one going the wrong way: they move, I do not (unless I am already going round something)
      if (oncoming && dir < 0 && d.detourTime <= 0) continue;
      const closing = speed - oAlong;
      const room = ds - both;
      let ttc = Infinity;
      if (closing > 1) ttc = (room > 0 ? room : 0) / closing;
      // A threat if we meet soon, if I am sitting right on its tail, or while it is still
      // alongside (do not cut back in across its nose half-way through a pass).
      if (ds > 1.5 && ttc > (oncoming ? 3 : 2.4) && (room > headway || closing < -3)) continue;

      // Room wanted between the two centre lines. Oncoming cars get more: both of us cut the
      // inside of the same bend, and there is no time for a second look.
      const clear = d.halfWidth + oHalfW + (oncoming ? 2.2 : 1.4);
      const sep = lane - on.side;                       // where my lane puts me, relative to it
      const now = d.near.side - on.side;                // where I actually am, relative to it
      const asep = sep < 0 ? -sep : sep, anow = now < 0 ? -now : now;
      if (asep >= clear && anow >= clear) continue;
      // Which way round? Decided once per encounter and then held.
      let side = d.passSide;
      if (side === 0) {
        side = now > 0.2 ? 1 : now < -0.2 ? -1 : lane > 0 ? -1 : lane < 0 ? 1 : -dir;
        const target = on.side + side * clear;
        if (target > lim || target < -lim) {
          // no room on that side: the other way round, if that fits
          if (on.side - side * clear <= lim && on.side - side * clear >= -lim) side = -side;
        }
        d.passSide = side;
      }
      d.passHold = 0.6;
      let target = on.side + side * clear;
      if (target > lim) target = lim; else if (target < -lim) target = -lim;
      const shift = target - lane;
      // Not yet clear of something that is going my way: sit behind it rather than ram it.
      // (Anything stopped or coming at me is an obstacle to squeeze round, never one to queue behind.)
      if (ds > 1.5 && oAlong > 2 && anow < d.halfWidth + oHalfW + 0.4 && (ttc < 1.2 || room < headway)) {
        const follow = oAlong + (room - 2.5) * 0.8;
        if (follow < d.trafficCap) d.trafficCap = follow > 0 ? follow : 0;
      } else if (ds > 1.5 && oAlong <= 2 && oAlong > -1 && anow < d.halfWidth + oHalfW + 0.4 && room < 14) {
        // a stopped car or a wreck dead ahead: creep, so there is time to steer round
        const creep = 4 + (room > 0 ? room : 0) * 0.8;
        if (creep < d.trafficCap) d.trafficCap = creep;
      }
      if ((shift < 0 ? -shift : shift) > (want < 0 ? -want : want)) want = shift;
    }
  }
  if (d.passHold > 0) d.passHold -= d.dt; else d.passSide = 0;
  d.laneShift = moveToward(d.laneShift, want, 5 * d.dt);
  return d.laneShift;
}

/**
 * Is something solid standing in the lane ahead? Returns the sideways shift (m, + = left of the
 * route's direction) to the nearest lane that is clear, eased in and out so the car changes
 * lane rather than swerving. The lane is tested as a polyline along the Loop: car -> the
 * lookahead point -> a second point further on, so it sees round the bend the way the car
 * will actually drive it.
 */
function dodgeLane(d, p, look, lane, lim) {
  const v = d.vehicle, hits = d.hits;
  let m = 0;
  const n = d.world.queryColliders(p.x, p.z, look * 1.3 + lim + 5, hits);
  if (n > 0) {
    // keep only what stands at the car's height (overhead gantries and low kerbs do not count)
    const y = finite(v.pos[1], 0), top = y + d.height;
    for (let i = 0; i < n; i++) {
      const c = hits[i];
      if (c.y1 > y + 0.3 && c.y0 < top) hits[m++] = c;
    }
  }
  if (d.dodgeHold > 0) d.dodgeHold -= d.dt;
  d.laneBlocked = false;
  if (m > 0) {
    const q = d.route.pointAt(d.near.s + d.dir * look * 2.2, d.tmpPt);
    if (!laneFree(d, p, q, lane, m)) {
      d.dodgeHold = 0.7;
      if (d.dodgeTarget === 0 || !laneFree(d, p, q, lane + d.dodgeTarget, m)) {
        // nearest clear lane, trying the side toward the middle of the road first
        const first = lane > 0 ? -1 : lane < 0 ? 1 : d.unstickFlip;
        let found = false;
        for (let k = 1; k <= 4 && !found; k++) {
          for (let e = 0; e < 2 && !found; e++) {
            const shift = k * 1.6 * (e === 0 ? first : -first);
            const cand = lane + shift;
            if (cand > lim + 1.5 || cand < -lim - 1.5) continue;
            if (laneFree(d, p, q, cand, m)) { d.dodgeTarget = shift; found = true; }
          }
        }
        if (!found) d.laneBlocked = true;               // road closed: the feelers and the brakes take over
      }
    } else if (d.dodgeHold <= 0) {
      d.dodgeTarget = 0;
    }
  } else if (d.dodgeHold <= 0) {
    d.dodgeTarget = 0;
  }
  d.dodge = moveToward(d.dodge, d.dodgeTarget, 6 * d.dt);
  return d.dodge;
}

/** Is the lane `lane` metres left of the centre line clear along car -> p -> q? Tests the first m entries of d.hits. */
function laneFree(d, p, q, lane, m) {
  const v = d.vehicle;
  const ax = p.x + Math.cos(p.yaw) * lane, az = p.z - Math.sin(p.yaw) * lane;
  const bx = q.x + Math.cos(q.yaw) * lane, bz = q.z - Math.sin(q.yaw) * lane;
  // start at the nose: what is already alongside the car is not in its way
  const nose = d.halfLength * 0.8;
  return segFree(d, v.pos[0] + d.sinYaw * nose, v.pos[2] + d.cosYaw * nose, ax, az, m) && segFree(d, ax, az, bx, bz, m);
}

function segFree(d, x0, z0, x1, z1, m) {
  let dx = x1 - x0, dz = z1 - z0;
  const len = Math.sqrt(dx * dx + dz * dz);
  if (len < 1e-6) return true;
  dx /= len; dz /= len;
  const hits = d.hits, margin = d.halfWidth + 0.55;
  for (let i = 0; i < m; i++) {
    if (rayBox(x0, z0, dx, dz, hits[i], margin, len) < len) return false;
  }
  return true;
}

/**
 * Aim at the earliest point where this car's nose can meet the target, assuming the target
 * holds its current velocity. Scans the next `maxT` seconds for the first moment the car's
 * reach covers the gap, then bisects; if the target cannot be caught in that time it aims at
 * the nearest miss. (A fixed-point "where will it be when I get there" loop runs away when the
 * target is faster than the chaser, which is exactly the T-bone case.)
 * @param {number} lead  scales the prediction: 1 = exact, less = a careless driver under-leads
 * @param {number} maxT  how far ahead (s) the driver is prepared to predict
 */
function aimIntercept(d, p, lead, maxT) {
  const v = d.vehicle;
  const u = Math.max(finite(v.speed, 0), 0);
  // acceleration available now: it tails off as the cube of speed / top speed
  const frac = u / d.topSpeed;
  let a = d.accel * 0.95 * (1 - frac * frac * frac);
  if (a < 0.3) a = 0.3;
  const top = d.topSpeed;
  const ps = p.spec;
  // the nose has to arrive, not the middle of the car
  const reach = d.halfLength + (ps ? finite(ps.halfWidth, 1) : 1);
  const rx = p.pos[0] - v.pos[0], rz = p.pos[2] - v.pos[2];
  const vx = finite(p.vel[0], 0) * lead, vz = finite(p.vel[2], 0) * lead;
  const step = maxT / 8;
  let lo = 0, hi = -1, best = 0, bestMiss = Infinity;
  for (let k = 0; k <= 8; k++) {
    const t = k * step;
    const dx = rx + vx * t, dz = rz + vz * t;
    let can = u * t + 0.5 * a * t * t;
    if (can > top * t) can = top * t;
    const miss = Math.sqrt(dx * dx + dz * dz) - reach - can;
    if (miss <= 0) { hi = t; break; }
    if (miss < bestMiss) { bestMiss = miss; best = t; }
    lo = t;
  }
  let t = best;
  if (hi >= 0) {
    for (let k = 0; k < 4; k++) {
      const mid = (lo + hi) * 0.5;
      const dx = rx + vx * mid, dz = rz + vz * mid;
      let can = u * mid + 0.5 * a * mid * mid;
      if (can > top * mid) can = top * mid;
      if (Math.sqrt(dx * dx + dz * dz) - reach - can <= 0) hi = mid; else lo = mid;
    }
    t = hi;
  }
  d.aimX = p.pos[0] + vx * t;
  d.aimZ = p.pos[2] + vz * t;
}

// ---------------------------------------------------------------- hunter
// Laps until the player is close, then chases an intercept point and rams. After a hit it
// backs off for a moment and comes again. Loses interest when the player gets far away.
function thinkHunter(d, p, dt) {
  const v = d.vehicle;
  d.dir = 1;
  if (!p || d.detourTime > 0) {
    if (d.mode !== 'lap') { setMode(d, 'lap'); d.hint = -1; }
    followRoute(d, 1, d.topSpeed);
    return;
  }
  if (d.mode === 'lap') {
    if (d.pDist < d.engageDist && d.cooldown <= 0) setMode(d, 'pursue');
  } else if (d.mode === 'pursue') {
    if (d.pDist > d.giveUpDist) {
      setMode(d, 'lap');
      d.hint = -1;                                     // rejoin the Loop wherever it is closest now
    } else if (d.hitPlayer) {
      setMode(d, 'backoff');
      d.modeDur = 2.3 - 1.3 * d.aggression;
      // nose against the player and nearly stopped: reverse out for a run-up. Otherwise the
      // hit was a drive-by, so just keep going and swing round.
      d.backReverse = d.pLz > 0 && Math.abs(finite(v.speed, 0)) < 9;
      if (d.backReverse) d.modeDur += 0.9;             // backing up is slow: allow time for a real run-up
    }
  } else if (d.mode === 'backoff') {
    // done when the pause is over, or as soon as there is a decent run-up to charge back down
    if (d.modeTime > d.modeDur || (d.backReverse && d.pGap > 10)) setMode(d, 'pursue');
  } else {
    setMode(d, 'lap');
  }

  d.attack = d.mode !== 'lap';
  if (d.mode === 'lap') {
    followRoute(d, 1, d.topSpeed);
  } else if (d.mode === 'pursue') {
    aimIntercept(d, p, d.leadSkill, 1.6);
    d.wantSpeed = chaseCap(d);
    // Something solid between us? Then, if we are both on or near the Loop, chase along the
    // road instead of trying to drive through the scenery (and meet them head-on if that is
    // the shorter way round).
    d.losCd -= dt;
    if (d.losCd <= 0) {
      d.losCd = 0.2;
      d.losClear = d.pDist < 14 || lineClear(d, v.pos[0], v.pos[2], d.aimX, d.aimZ);
    }
    if (!d.losClear && d.near.dist < d.near.w + 14 && d.pNear.dist < d.pNear.w + 14) {
      const along = d.route.delta(d.near.s, d.pNear.s);
      if (along > 12 || along < -12) {
        d.dir = along > 0 ? 1 : -1;
        followRoute(d, 1, d.topSpeed);
      }
    }
  } else if (d.backReverse) {
    // back straight out: aiming the tail directly away from the player keeps the nose on them
    const k = 20 / (d.pDist > 0.5 ? d.pDist : 0.5);
    d.reverse = true;
    d.aimX = v.pos[0] - (p.pos[0] - v.pos[0]) * k;
    d.aimZ = v.pos[2] - (p.pos[2] - v.pos[2]) * k;
    d.wantSpeed = 9;
  } else if (d.near.dist < d.near.w + 6 && Math.cos(finite(v.yaw, 0) - d.near.yaw) > 0.3) {
    // a drive-by on the road: carry on round the Loop for a moment, then come again
    followRoute(d, 0.75, d.topSpeed);
  } else {
    d.aimX = v.pos[0] + d.sinYaw * 40;
    d.aimZ = v.pos[2] + d.cosYaw * 40;
    d.wantSpeed = d.topSpeed * 0.6;
  }
}

// ---------------------------------------------------------------- cruiser
// Dawdles round in the middle of the road. When somebody comes up behind it moves into their
// lane while they are still well back, picks its pace up so the pass takes longer, and weaves
// once they are close so there is never a settled gap to dive into.
function thinkCruiser(d, p, dt) {
  let mode = 'lap';
  if (p && d.detourTime <= 0) {
    const pn = d.pNear;
    const gap = d.route.delta(pn.s, d.near.s);         // metres of road I am ahead of the player
    // only block somebody who is actually following along the road, not oncoming or parked
    if (gap > 1 && gap < d.engageDist && pn.dist < pn.w + 3 && d.pAlong > 2) {
      mode = 'block';
      d.attack = true;
      const weave = gap < 28 ? Math.sin(d.clock * 2.3 + d.wobbleP1) * 1.4 : 0;
      d.laneTarget = pn.side + weave;
      d.laneRate = d.laneRateBase + 2.5;
    }
  }
  if (d.mode !== mode) setMode(d, mode);
  // (the extra pace only once they are close: there is no running away from somebody far behind)
  followRoute(d, mode === 'block' && d.pDist < 30 ? 1 : AI_TUNE.cruisePace, d.topSpeed);
}

// ---------------------------------------------------------------- wrongway
// Laps the Loop against the traffic. When the player comes the other way it moves into the
// player's lane while they are still far off; about a second before they would meet it picks
// the spot, points itself at it and holds that straight line to the end. A game of chicken,
// not a guided missile: a player who moves over by a car's width after that goes past. It
// never turns round after anyone, and it only plays with a player who is actually driving
// along the road toward it.
function thinkWrongway(d, p, dt) {
  const v = d.vehicle, near = d.near, pn = d.pNear;
  let mode = 'lap';
  let ahead = 0;
  if (p) ahead = d.route.delta(near.s, pn.s) * d.dir;   // metres up the road in my direction of travel
  if (d.mode === 'headon' && d.hogSet) {
    // committed: nothing the player does changes the line now
    mode = 'headon';
    if (!p || d.hitPlayer || ahead < 2 || ahead > AI_TUNE.hogSight || d.modeTime > d.modeDur) {
      mode = 'lap';
      d.cooldown = 2.5;
      if (d.hitPlayer) d.hogShy = d.hogOff === 0;         // (a scrape while giving way does not count)
      // a head-on that stopped us both: do not drive back into them, get out of it at once
      if (d.hitPlayer && finite(v.speed, 0) < 8 && d.unstickTime <= 0 && d.jamEscape <= 0) startJamEscape(d, p, d.pLx);
    }
  } else if (p && d.cooldown <= 0 && d.detourTime <= 0) {
    const oncoming = d.pAlong * d.dir < -4;
    if (oncoming && ahead > 4 && ahead < AI_TUNE.hogSight && pn.dist < pn.w + 1.5 && near.dist < near.w + 3) {
      mode = 'headon';
    } else if (d.mode === 'headon') {
      d.cooldown = 2.5;                                // they left the road or stopped: carry on lapping
    }
  }
  if (d.mode !== mode) {
    setMode(d, mode);
    d.hogSet = false;
    // Not every time. The meeting after a crash, and now and then for no reason at all, its
    // nerve fails and it lines up on the lane beside theirs instead (the side with more
    // road) - from the start, so it can be seen coming.
    d.hogOff = 0;
    if (mode === 'headon') {
      const lucky = d.rng.chance((1 - d.aggression) * AI_TUNE.hogNerve);
      if (lucky || d.hogShy) {
        const clear = d.halfWidth + finite((p.spec || v.spec).halfWidth, 1) + 1.6;
        d.hogOff = pn.side > 0 ? -clear : clear;
      }
      d.hogShy = false;
    }
  }
  if (mode !== 'headon') {
    followRoute(d, 1, d.topSpeed);
    return;
  }
  d.attack = true;
  if (!d.hogSet) {
    // ---- lining up: take the player's lane
    const lim = Math.max(0, near.w - d.halfWidth - AI_TUNE.edge);
    d.laneTarget = clamp(pn.side + d.hogOff, -lim, lim);
    followRoute(d, 1, AI_TUNE.hogSpeed);
    const mine = Math.max(finite(v.speed, 0), 1);
    const closing = mine - d.pAlong * d.dir;
    if (ahead < Math.max(AI_TUNE.hogCommit, closing * AI_TUNE.hogCommitTime)) {
      // ---- commit: the spot where we meet if they hold their lane, and the straight line to it
      const pt = d.route.pointAt(near.s + d.dir * ahead * (mine / closing), d.tmpPt);
      const limP = Math.max(0, pt.w - d.halfWidth - AI_TUNE.edge);
      const lane = clamp(pn.side + d.hogOff, -limP, limP);
      d.hogX = pt.x + Math.cos(pt.yaw) * lane;
      d.hogZ = pt.z - Math.sin(pt.yaw) * lane;
      const dx = d.hogX - v.pos[0], dz = d.hogZ - v.pos[2];
      const len = Math.sqrt(dx * dx + dz * dz) || 1;
      d.hogDx = dx / len;
      d.hogDz = dz / len;
      d.hogSet = true;
      d.modeTime = 0;
      d.modeDur = ahead / closing + 1;
    }
  }
  if (d.hogSet) {
    // drive at the spot, then straight on along the same line
    const along = (d.hogX - v.pos[0]) * d.hogDx + (d.hogZ - v.pos[2]) * d.hogDz;
    const reach = along > 8 ? along : 8;
    d.aimX = d.hogX + d.hogDx * (reach - along);
    d.aimZ = d.hogZ + d.hogDz * (reach - along);
    d.wantSpeed = Math.min(chaseCap(d), AI_TUNE.hogSpeed);
  }
}

// ---------------------------------------------------------------- blocker
// Rubber-bands its pace to stay 25-40 m ahead of the player along the Loop, sits in front of
// them, and every so often lets them close up and stands on the brakes.
function thinkBlocker(d, p, dt) {
  const route = d.route;
  const v = d.vehicle;
  if (!p || d.detourTime > 0) {
    if (d.mode !== 'lap') setMode(d, 'lap');
    d.bcState = 0;
    followRoute(d, 0.8, d.topSpeed);
    return;
  }
  const pn = d.pNear;
  const gap = route.delta(pn.s, d.near.s);             // > 0: I am ahead of the player
  d.gap = gap;
  const onRoad = pn.dist < pn.w + 10;
  // a player who has stopped is not going anywhere: no point parking on the road to wait
  if (d.pAlong > 3) d.idle = 0; else d.idle += dt;
  let mode, lapPace = 0.8;
  if (!onRoad || d.idle > 4) mode = 'lap';             // player elsewhere or idle: just lap
  else if (gap > 130 || gap < -400) {
    // A long way in front of them (or so far behind that it comes to the same thing): the
    // quickest way to be in their way again is to dawdle until they come round.
    mode = 'lap';
    lapPace = 0.6;
  } else if (gap < 5) mode = 'catchup';
  else mode = 'block';

  if (mode === 'lap') {
    d.bcState = 0;
    followRoute(d, lapPace, d.topSpeed);
  } else if (mode === 'catchup') {
    d.bcState = 0;
    // behind or alongside: flat out, and give the player a car's width while passing
    const lim = Math.max(0, d.near.w - d.halfWidth - AI_TUNE.edge);
    if (gap > -22) {
      d.laneTarget = pn.side > 0 ? Math.max(-lim, pn.side - 3.4) : Math.min(lim, pn.side + 3.4);
    } else {
      // Further back: the short way round. Hug the inside of whatever bend is coming
      // (yaw grows to the left, so a left-hander puts the inside at + lane).
      const s0 = d.near.s + 6, span = 24;
      const y0 = route.pointAt(s0, d.tmpPt).yaw;
      const turn = wrapAngle(route.pointAt(s0 + span, d.tmpPt).yaw - y0);
      d.laneTarget = clamp(turn * 9, -3.5, 3.5);
      if (d.laneTarget > lim) d.laneTarget = lim; else if (d.laneTarget < -lim) d.laneTarget = -lim;
    }
    d.attack = true;
    followRoute(d, AI_TUNE.blockPace, d.topSpeed);
  } else {
    // ---- in front: hold the gap
    d.attack = true;
    let wantGap = 32;
    const speed = finite(v.speed, 0);
    const aligned = Math.abs(pn.side - d.near.side) < 2.4;
    d.bcTimer -= dt;
    if (d.bcState === 0 && d.bcTimer <= 0 && d.pAlong > 8) { d.bcState = 1; d.bcTime = 0; }
    if (d.bcState === 1) {
      // ease off so the player closes right up...
      d.bcTime += dt;
      wantGap = 9;
      if (gap < 14 && aligned && speed > 9) {
        d.bcState = 2;
        d.bcTime = 0;
        // A short stab, not a stop: scrub off about a fifth of the speed. Getting it back takes
        // far longer than losing it did, and a brake check that lets the player sail past is a gift.
        d.modeDur = 0.24 + 0.16 * d.aggression;
        d.bcFloor = Math.max(6, speed * (0.84 - 0.1 * d.aggression));
      } else if (d.bcTime > 7) {
        d.bcState = 0;
        d.bcTimer = d.rng.range(4, 8);
      }
    } else if (d.bcState === 2) {
      // ...then stand on the brakes
      d.bcTime += dt;
      if (d.bcTime > d.modeDur || speed < d.bcFloor) {
        d.bcState = 0;
        d.bcTimer = d.rng.range(7, 13) * (1.4 - 0.7 * d.aggression);
      }
    }
    d.laneTarget = pn.side;                            // sit in front of the player...
    d.laneRate = d.laneRateBase + 3;                   // ...and follow them across when they pull out
    let vt = d.pAlong + (wantGap - gap) * 0.55;
    if (vt < 0) vt = 0;
    followRoute(d, AI_TUNE.blockPace, vt);
    if (d.bcState === 2) { d.hardBrake = true; d.wantSpeed = 0; mode = 'brakecheck'; }
  }
  if (d.mode !== mode) setMode(d, mode);
}

// ---------------------------------------------------------------- ambusher
// Drives to a spot beside the Loop ahead of the player, backs in so it faces the road, waits,
// and launches across the road to T-bone the player as they come past. Then it moves on.
function thinkAmbusher(d, p, dt) {
  const v = d.vehicle, route = d.route, L = route.length;
  d.dir = 1;
  if (!p) {
    // nobody to ambush: lap
    if (d.mode !== 'lap') { setMode(d, 'lap'); d.hint = -1; }
    d.spotOk = false;
    followRoute(d, 0.8, d.topSpeed);
    return;
  }
  if (d.detourTime > 0) {
    // the line to the spot did not work out; drive on a bit and choose again
    if (d.mode !== 'lap') setMode(d, 'lap');
    d.spotOk = false;
    followRoute(d, 0.8, d.topSpeed);
    return;
  }
  if (!d.spotOk || d.mode === 'lap') {
    pickSpot(d, p);
    setMode(d, 'relocate');
  }

  if (d.mode === 'relocate') {
    // A spot a short way back up the road is reached by driving back to it against the traffic.
    d.dir = d.relDir;
    // distance still to drive, the way I am going, to the pull-up point just past the spot (negative = overshot)
    let rem = mod((d.spotStopS - d.near.s) * d.relDir, L);
    if (rem > L - 60) rem -= L;
    if (rem < -3 || (rem < 2.5 && Math.abs(finite(v.speed, 0)) < 2.5)) {
      setMode(d, 'backin');
      // on the road side of the spot (the usual case): back in. Behind it: drive in forwards.
      const fx = Math.sin(d.spotYaw), fz = Math.cos(d.spotYaw);
      d.backinReverse = (v.pos[0] - d.spotX) * fx + (v.pos[2] - d.spotZ) * fz > 0;
    } else if (d.modeTime > 45) {
      d.spotOk = false;                                // taking far too long: plan again next step
    } else {
      const lim = Math.max(0, d.near.w - d.halfWidth - AI_TUNE.edge);
      // keep to the spot's side of the road for the last stretch
      d.laneTarget = rem < 60 ? d.spotSide * lim : d.laneBase;
      followRoute(d, d.relDir > 0 ? 0.9 : 0.6, Math.sqrt(2 * d.brake * 0.4 * Math.max(rem - 1, 0)) + 1);
    }
  }

  if (d.mode === 'backin') {
    const fx = Math.sin(d.spotYaw), fz = Math.cos(d.spotYaw);
    const dx = d.spotX - v.pos[0], dz = d.spotZ - v.pos[2];
    const dist = Math.sqrt(dx * dx + dz * dz);
    const front = -(dx * fx + dz * fz);                // how far I am in front of the spot, along its heading
    const slide = Math.min(dist * 0.55, 7);
    let arrived;
    if (d.backinReverse) {
      // The aim slides down the spot's centre line toward the spot as the car closes in,
      // which swings the tail round until the car is backing straight along that line.
      d.reverse = true;
      d.aimX = d.spotX + fx * slide;
      d.aimZ = d.spotZ + fz * slide;
      arrived = front < 0.4 || dist < 1.2;
    } else {
      d.aimX = d.spotX - fx * slide;
      d.aimZ = d.spotZ - fz * slide;
      arrived = front > -0.4 || dist < 1.2;
    }
    d.wantSpeed = dist > 12 ? 8 : dist > 5 ? 5 : 2.4;
    // somebody right behind the tail: wait for them to clear rather than back into them
    if (d.backinReverse && carBehind(d, 5)) { d.reverse = false; d.wantSpeed = 0; }
    if (arrived && d.near.dist > d.near.w + d.halfLength) {
      setMode(d, 'park');
      d.dwell = 0;
      d.idle = 0;
      d.patience = 10 + 14 * (1 - d.aggression) + d.rng.range(0, 5);
      d.timingError = (1 - d.skill) * d.rng.range(-0.3, 0.3);
      d.crossS = d.near.s;
      planRun(d);
    } else if (arrived || d.modeTime > 9 + d.spotOff * 0.4) {
      // Did not get there (blocked, shoved, or it ended up on the tarmac): never wait on the
      // driving line. Move on and choose somewhere else.
      d.spotOk = false;
    }
  }

  if (d.mode === 'park') {
    d.hold = true;
    d.wantSpeed = 0;
    d.aimX = v.pos[0] + d.sinYaw * 10;
    d.aimZ = v.pos[2] + d.cosYaw * 10;
    // A player who is lapping will be along; one who is hanging about somewhere will not.
    if (d.pAlong > 5) d.idle = Math.max(0, d.idle - dt); else d.idle += dt;
    if (d.near.dist < d.near.w + 1) {
      d.spotOk = false;                                // knocked onto the road: this is no place to wait
    } else if (shouldLaunch(d, p, dt)) {
      setMode(d, 'launch');
      d.launches++;
      d.launchMin = d.pDist;
      d.spotLead = 120;
      d.launchX = v.pos[0];
      d.launchZ = v.pos[2];
      // first aim: straight across to their lane
      const cp = route.pointAt(d.crossS, d.tmpPt);
      d.aimX = cp.x + Math.cos(cp.yaw) * d.pNear.side;
      d.aimZ = cp.z - Math.sin(cp.yaw) * d.pNear.side;
    } else if (d.idle > d.patience) {
      // Nobody is coming. Creep closer: each time the wait runs out the next spot is nearer
      // to wherever the player is, until it is right beside them.
      d.spotLead = d.spotLead > 40 ? d.spotLead * 0.6 : 0;
      d.idle = 0;
      if (Math.abs(route.delta(d.spotS, d.pNear.s + d.spotLead)) > 30) d.spotOk = false;
    }
  }

  if (d.mode === 'launch') {
    d.attack = true;
    let tLeft = 0;
    const pn = d.pNear;
    if (d.launchTimed && pn.dist < pn.w + 4) {
      // How long until my nose reaches the spot I am steering at, going by the run-up plan...
      const ps = p.spec || v.spec;
      const gone = Math.sqrt((v.pos[0] - d.launchX) * (v.pos[0] - d.launchX) + (v.pos[2] - d.launchZ) * (v.pos[2] - d.launchZ));
      const ax = d.aimX - v.pos[0], az = d.aimZ - v.pos[2];
      const left = Math.sqrt(ax * ax + az * az) - d.halfLength - finite(ps.halfWidth, 1);
      tLeft = runTime(d, gone + (left > 0 ? left : 0)) - runTime(d, gone);
      if (d.modeTime < AI_TUNE.launchLag) tLeft += AI_TUNE.launchLag - d.modeTime;
    }
    if (tLeft > 0.12) {
      // ...and where along the road they will be by then. Every step the guess gets better,
      // so the line bends toward them if they brake or speed up.
      const dirP = d.pAlong >= 0 ? 1 : -1;
      playerRun(d, p, dirP, Infinity, tLeft);
      const pt = route.pointAt(pn.s + dirP * d.tmp2[0], d.tmpPt);
      d.aimX = pt.x + Math.cos(pt.yaw) * pn.side;
      d.aimZ = pt.z - Math.sin(pt.yaw) * pn.side;
    } else {
      aimIntercept(d, p, 1, 1.6);
    }
    d.wantSpeed = d.topSpeed;
    // a charge: the weight of the hit is the whole point, so no lifting for the line
    d.flatOut = d.launchTimed && d.modeTime < d.launchEta + 0.6;
    // Missed once they are pulling away again. No long chases - that is the hunter's job.
    if (d.pDist < d.launchMin) d.launchMin = d.pDist;
    const missed = d.modeTime > 0.8 && d.pDist > d.launchMin + 8;
    if (d.hitPlayer || missed || d.modeTime > 4.5) {
      d.spotOk = false;                                // relocate: a new spot is picked next step
      d.hint = -1;
      setMode(d, 'lap');
      followRoute(d, 0.9, d.topSpeed);
    }
  }
}

/**
 * Parked and watching: is it time to go? Fires when the player, followed along the road, will
 * reach the car's nose line just as the car itself can get there at full speed (a T-bone), or
 * when the player lingers in range.
 */
function shouldLaunch(d, p, dt) {
  const pn = d.pNear, near = d.near;
  const dirP = d.pAlong >= 0 ? 1 : -1;
  const vP = d.pAlong * dirP;
  let coming = false;
  d.launchTimed = false;
  if (vP > 5 && pn.dist < pn.w + 2) {
    const toGo = d.route.delta(pn.s, d.crossS) * dirP;  // metres of road until they cross my nose line
    if (toGo > 0 && toGo < vP * 5 + 10) {
      coming = true;
      // my run: from the nose to their flank
      const ps = p.spec || d.vehicle.spec;
      const run = Math.abs(near.side - pn.side) - d.halfLength - finite(ps.halfWidth, 1);
      const tMe = runTime(d, run) + AI_TUNE.launchLag + AI_TUNE.launchLead + d.timingError;
      playerRun(d, p, dirP, toGo, 8);
      const tP = d.tmp2[0] < toGo - 0.5 ? Infinity : d.tmp2[1];
      // Go when the two times meet. If they are already closer than that the chance has gone:
      // sit tight, they will be round again.
      if (tP <= tMe && tP > tMe - 0.35) {
        d.launchTimed = true;
        d.launchEta = tP;
        return true;
      }
    }
  }
  if (d.pDist < d.engageDist && !coming && vP < 8) {
    // in range and hanging about: give it a moment, then go and get them
    d.dwell += dt;
    if (d.dwell > 1.3 - 0.7 * d.aggression) return true;
  } else {
    d.dwell = 0;
  }
  return false;
}

/**
 * Plan the run-up from where the car is parked: seconds from a standing start to cover each
 * metre straight ahead, with the real acceleration, the real surfaces and their drag.
 */
function planRun(d) {
  const v = d.vehicle, world = d.world, runT = d.runT;
  const x = v.pos[0], z = v.pos[2], fx = d.sinYaw, fz = d.cosYaw;
  const top = d.topSpeed, dt = 0.02;
  let sp = 0, dist = 0, t = 0, k = 1;
  let surf = SURFACES[world.surfaceAt(x, z)] || SURFACES.asphalt;
  runT[0] = 0;
  while (k < RUN_N && t < 12) {
    const u = sp / top;
    let a = d.accel * (1 - u * u * u) * (sp < 5 ? 1 + HILL_START * (1 - sp / 5) : 1) - ROLL_DRAG - surf.drag * (2 + 0.12 * sp);
    if (a < 0.3) a = 0.3;
    sp += a * dt;
    dist += sp * dt;
    t += dt;
    while (k < RUN_N && dist >= k) {
      runT[k++] = t;
      surf = SURFACES[world.surfaceAt(x + fx * k, z + fz * k)] || SURFACES.asphalt;
    }
  }
  while (k < RUN_N) runT[k++] = t;
}

/** Seconds the planned run-up takes to cover `run` metres. */
function runTime(d, run) {
  if (!(run > 0)) return 0;
  if (run >= RUN_N - 1) return d.runT[RUN_N - 1];
  const i = Math.floor(run);
  return d.runT[i] + (d.runT[i + 1] - d.runT[i]) * (run - i);
}

/**
 * Follow the player along the road, travelling `dirP` round the Loop, until they have covered
 * `toGo` metres or `tMax` seconds have passed: d.tmp2[0] = metres covered, d.tmp2[1] = seconds.
 * A straight-line guess is useless on a road that bends and a speed that changes for every
 * corner. A player on the throttle is assumed to stay on it up to what this car's own plan
 * says the road allows; otherwise they keep their present pace relative to that plan.
 */
function playerRun(d, p, dirP, toGo, tMax) {
  const prof = dirP > 0 ? d.profileFwd : d.profileRev, n = prof.length;
  const pn = d.pNear, step = d.spacing;
  const vP = d.pAlong * dirP, aP = d.pAcc * dirP;
  const pace = vP / (prof[pn.index] > 5 ? prof[pn.index] : 5);
  const pTop = p.spec ? finite(p.spec.topSpeed, 50) : 50;
  const lo = vP * 0.6 > 3 ? vP * 0.6 : 3;
  let t = 0, m = 0, i = pn.index, sp = vP > lo ? vP : lo;
  for (let k = 0; k < 400 && m < toGo; k++) {
    let cap = prof[i] * (pace > 1 ? pace : 1);
    if (cap > pTop) cap = pTop;
    if (aP > 0.5) {
      sp = Math.sqrt(sp * sp + 2 * aP * step);
      if (sp > cap && sp > vP) sp = cap > vP ? cap : vP;
    } else {
      sp = prof[i] * pace;
      if (sp > pTop) sp = pTop;
    }
    if (sp < lo) sp = lo;
    const seg = toGo - m < step ? toGo - m : step;
    if (t + seg / sp > tMax) { m += (tMax - t) * sp; t = tMax; break; }
    t += seg / sp;
    m += seg;
    i += dirP;
    if (i >= n) i = 0; else if (i < 0) i = n - 1;
  }
  d.tmp2[0] = m;
  d.tmp2[1] = t;
}

/** Is another car within `reach` metres behind the tail, in the path of a reverse? */
function carBehind(d, reach) {
  const list = d.ctx ? d.ctx.vehicles : null;
  if (!list) return false;
  const v = d.vehicle, sy = d.sinYaw, cy = d.cosYaw;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o === v || !o.pos) continue;
    const dx = o.pos[0] - v.pos[0], dz = o.pos[2] - v.pos[2];
    const lz = dx * sy + dz * cy;
    if (lz > -d.halfLength * 0.5 || lz < -(d.halfLength + reach + (o.radius || 2.4))) continue;
    const lx = dx * cy - dz * sy;
    const wide = d.halfWidth + (o.radius || 2.4) * 0.8;
    if (lx < wide && lx > -wide) return true;
  }
  return false;
}

/**
 * Choose the next ambush spot: beside the Loop, about d.spotLead metres ahead of the player,
 * well back from the road on open ground (the run-up is what gives the hit its weight; nearer
 * spots are only taken where there is no room for a deep one). If the player would get there
 * first, look further round the Loop until there is a spot this car can reach in time.
 */
function pickSpot(d, p) {
  const route = d.route, L = route.length, rng = d.rng, v = d.vehicle;
  const sMe = d.near.s;
  const sP = d.pNear.s;
  const vP = Math.max(d.pAlong, 0);
  const myPace = d.topSpeed * 0.55;
  const gapPM = mod(sMe - sP, L);                      // how far ahead of the player I am, going forward
  const firstSide = rng.sign();
  let found = false;

  for (let k = 0; k < 12 && !found; k++) {
    const lead = d.spotLead + k * 45;                  // metres ahead of the player
    if (lead > L + 110) break;
    const fwd = mod(lead - gapPM, L);                  // my drive to it going the normal way round
    const back = L - fwd;                              // ...and going back up the road
    // Back up the road only when it is close and clearly the shorter way.
    const dirTo = back < 180 && back < 0.6 * fwd ? -1 : 1;
    const dist = dirTo > 0 ? fwd : back;
    if (dist < 22) continue;                           // right on top of me: no room to pull up and back in
    // Would the player be past it before I am parked? (A slow or stopped player never is.)
    if (vP > 3 && dist / (dirTo > 0 ? myPace : myPace * 0.6) + 8 > lead / vP) continue;
    const s = sP + lead;
    for (let j = 0; j < 8 && !found; j++) {
      const side = j % 2 === 0 ? firstSide : -firstSide;
      const off = j < 4 ? rng.range(27, 34) : j < 6 ? rng.range(21, 27) : rng.range(14, 21);
      found = trySpot(d, s, side, off, dirTo);
    }
  }
  // Nothing workable relative to the player: take the first clear spot ahead of this car.
  for (let k = 0; k < 10 && !found; k++) {
    const s = sMe + 30 + k * 25;
    for (let j = 0; j < 4 && !found; j++) {
      found = trySpot(d, s, j % 2 === 0 ? firstSide : -firstSide, j < 2 ? rng.range(24, 31) : rng.range(14, 21), 1);
    }
  }
  if (!found) {
    // Boxed in everywhere (should not happen on a sane map): pull up on the verge instead.
    const pt = route.pointAt(sMe + 40, d.tmpPt);
    setSpot(d, pt, firstSide, Math.min(10, pt.w + 2), 1);
  }
  d.spotOk = true;
  d.dwell = 0;
}

/**
 * Test one candidate spot (`off` metres to `side` of the Loop at distance s, approached going
 * `dirTo` round it); on success store it on the driver and return true.
 */
function trySpot(d, s, side, off, dirTo) {
  const world = d.world, route = d.route;
  const pt = route.pointAt(s, d.tmpPt);
  // left of the route's direction is (cos yaw, -sin yaw)
  const lx = Math.cos(pt.yaw) * side, lz = -Math.sin(pt.yaw) * side;
  const x = pt.x + lx * off, z = pt.z + lz * off;
  const b = world.bounds;
  if (x < b.minX + 8 || x > b.maxX - 8 || z < b.minZ + 8 || z > b.maxZ - 8) return false;
  // level-ish ground, not perched on a mound, and not on a jump ramp or in its run-up / landing
  const y = world.heightAt(x, z), yRoad = world.heightAt(pt.x, pt.z);
  if (Math.abs(y - yRoad) > 1.2) return false;
  const ramps = world.ramps;
  if (ramps) {
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      const run = finite(r.length, 10) * 0.5;
      // the strip from 18 m before the ramp to 30 m after it, a car's length wider than the ramp
      if (pointInBox(r.x, r.z, r.yaw, finite(r.halfWidth, 4) + 5, run + 24, x - Math.sin(r.yaw) * 6, z - Math.cos(r.yaw) * 6)) return false;
    }
  }
  // the Loop must not double back through here (the spot has to be beside the road, not on another piece of it)
  const chk = route.nearest(x, z, -1, d.chk);
  if (chk.dist < off - 2.5) return false;
  // clear ground: the spot itself, the strip between it and the road, and the pull-up point
  // a little further along from which the car backs in
  const r = d.vehicle.radius || 2.5;
  if (!pointClear(d, x, z, r + 1.2, y)) return false;
  // the whole run-up, a step at a time: nothing standing in it and no bank to climb
  for (let m = 2.5; m < off; m += 2.5) {
    const sx = pt.x + lx * m, sz = pt.z + lz * m;
    if (Math.abs(world.heightAt(sx, sz) - yRoad) > 1.2) return false;
    if (!pointClear(d, sx, sz, d.halfWidth + 1.0, y)) return false;
  }
  // ...and the corner the car swings through as it backs in off the road
  const fx = Math.sin(pt.yaw) * dirTo, fz = Math.cos(pt.yaw) * dirTo;
  const cOut = Math.min(off * 0.6, pt.w + 4), cAlong = Math.min(off * 0.5, 6);
  if (!pointClear(d, pt.x + lx * cOut + fx * cAlong, pt.z + lz * cOut + fz * cAlong, d.halfWidth + 1.2, y)) return false;
  setSpot(d, pt, side, off, dirTo);
  return true;
}

function setSpot(d, pt, side, off, dirTo) {
  const lim = Math.max(0, pt.w - d.halfWidth - AI_TUNE.edge);
  d.spotS = pt.s;
  d.spotSide = side;
  d.spotOff = off;
  d.spotX = pt.x + Math.cos(pt.yaw) * side * off;
  d.spotZ = pt.z - Math.sin(pt.yaw) * side * off;
  // nose toward the road: a quarter turn from the route's direction, to the right for a spot on its left
  d.spotYaw = wrapAngle(pt.yaw - side * Math.PI * 0.5);
  // Pull up this far past the spot: a quarter-circle in reverse from the lane then ends on it.
  const pass = clamp(off - lim, 4, 9.5);
  d.relDir = dirTo;
  d.spotStopS = mod(pt.s + dirTo * pass, d.route.length);
}

/** True when no static collider (at the car's height) comes within `margin` of the point. */
function pointClear(d, x, z, margin, y) {
  const hits = d.hits;
  const n = d.world.queryColliders(x, z, margin, hits);
  const top = y + d.height;
  for (let i = 0; i < n; i++) {
    const c = hits[i];
    if (c.y1 <= y + 0.3 || c.y0 >= top) continue;
    if (pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, x, z, margin)) return false;
  }
  return true;
}

/** True when the straight line between two points misses every static collider at the car's height. */
function lineClear(d, x0, z0, x1, z1) {
  let dx = x1 - x0, dz = z1 - z0;
  const len = Math.sqrt(dx * dx + dz * dz);
  if (len < 1) return true;
  dx /= len; dz /= len;
  const hits = d.hits;
  const n = d.world.queryColliders((x0 + x1) * 0.5, (z0 + z1) * 0.5, len * 0.5 + 2, hits);
  const y = finite(d.vehicle.pos[1], 0), top = y + d.height, margin = d.halfWidth + 0.3;
  for (let i = 0; i < n; i++) {
    const c = hits[i];
    if (c.y1 <= y + 0.3 || c.y0 >= top) continue;
    if (rayBox(x0, z0, dx, dz, c, margin, len) < len) return false;
  }
  return true;
}

// ---------------------------------------------------------------- pilot
/** Turn the brain's aim point / wanted speed / flags into d.steerOut and d.throttleOut. */
function pilot(d, ctx, dt) {
  const v = d.vehicle;
  const speed = finite(v.speed, 0);
  const sy = d.sinYaw, cy = d.cosYaw;

  // lane changes are rate limited so weaving looks driven, not teleported
  d.lane = moveToward(d.lane, d.laneTarget, d.laneRate * dt);

  // ---- parked / holding still
  if (d.hold || (d.wantSpeed <= 0.05 && !d.reverse)) {
    let th = 0;
    if (speed > 0.6) th = -(d.hardBrake ? 1 : clamp(speed * 0.25, 0.3, 1));
    else if (speed < -0.6) th = clamp(-speed * 0.25, 0.3, 1);
    else d.hold = true;                                // at rest: handbrake keeps it there
    d.throttleOut = th;
    d.steerOut = moveToward(d.steerOut, 0, AI_TUNE.steerSlew * dt);
    d.stuckTime = 0;
    return;
  }

  // ---- steering: pure pursuit of the aim point
  const dx = d.aimX - v.pos[0], dz = d.aimZ - v.pos[2];
  let lx = dx * cy - dz * sy;                          // + = to my left
  let lz = dx * sy + dz * cy;                          // + = ahead
  if (d.reverse) { lx = -lx; lz = -lz; }               // driving tail first: the tail is "ahead"
  let d2 = lx * lx + lz * lz;
  // A far-off aim is pulled in to lookahead range, otherwise pure pursuit would sweep one huge
  // lazy arc to it instead of turning toward it and then driving straight.
  let reachAim = AI_TUNE.lookBase + d.lookTime * (speed < 0 ? -speed : speed);
  if (reachAim < AI_TUNE.lookMin) reachAim = AI_TUNE.lookMin;
  if (d2 > reachAim * reachAim) {
    const k = reachAim / Math.sqrt(d2);
    lx *= k; lz *= k;
    d2 = reachAim * reachAim;
  }
  // What the steering can do right now: the lock shrinks with speed...
  const aspeed = speed < 0 ? -speed : speed;
  const lock = d.steerLock / (1 + AI_TUNE.steerFalloff * (aspeed < d.topSpeed ? aspeed / d.topSpeed : 1));
  const kappaMax = Math.tan(lock) / d.wheelBase;
  let kappa;                                           // wanted path curvature, + = left
  if (lz > 0.3 * Math.abs(lx)) {
    kappa = (2 * lx) / (d2 > 9 ? d2 : 9);
  } else {
    // beside or behind me: turn as hard as the car can toward it
    kappa = lx >= 0 ? 1 : -1;
  }
  // ...and the tyres only hold so much (less on grass and dirt): asking for more curvature
  // than either allows is pointless
  const surf = SURFACES[v.surface];
  const sg = surf ? surf.grip : 1;
  let kLimit = (d.latLimit * sg) / (aspeed > 5 ? aspeed * aspeed : 25);
  if (kLimit > kappaMax) kLimit = kappaMax;
  const hard = kappa > kLimit || kappa < -kLimit;       // the line needs more than the car has
  if (kappa > kappaMax) kappa = kappaMax; else if (kappa < -kappaMax) kappa = -kappaMax;
  // steer +1 = right, so a left turn is negative; in reverse the same lock turns the car the other way
  let steer = -Math.atan(d.wheelBase * kappa) / lock;
  if (d.reverse) steer = -steer;

  // ---- speed: never faster than the turn being asked for allows
  let want = d.wantSpeed;
  const ak = kappa < 0 ? -kappa : kappa;
  if (ak > 1e-4) {
    let vTurn = Math.sqrt((d.latAccel * sg) / ak);
    // A turn the car cannot make at this speed (a target beside or behind it): the tightest
    // circle comes at walking pace, the quickest about-turn somewhere around 10 m/s. Take the
    // quick one in the open; the feelers bring it down to the tight one near anything solid.
    if (hard && vTurn > TURNABOUT_SPEED) vTurn = TURNABOUT_SPEED;
    if (vTurn < 3.5) vTurn = 3.5;
    if (want > vTurn && !d.flatOut) want = vTurn;
  }

  let throttle;
  if (d.reverse) {
    // ---- backing up (slow, no feelers: the brain only reverses over ground it has checked)
    const back = -speed;                               // + when moving backwards
    const err = want - back;
    if (err > 0) throttle = -clamp(0.3 + err * 0.6, 0, 1);
    else if (err < -0.6) throttle = clamp(-err * 0.4, 0, 1);
    else throttle = 0;
  } else {
    // ---- static obstacles, map edge, other rivals
    feel(d, speed > 0 ? speed : 0, lx);
    giveWay(d, ctx, speed);
    steer = steer * (1 - 0.55 * d.avoidU) + d.avoidSteer + d.trafficSteer;
    if (want > d.avoidCap) want = d.avoidCap;
    if (want > d.trafficCap) want = d.trafficCap;
    steer += d.wobble * 0.04;
    if (v.onGround === false) steer *= 0.3;            // wheels in the air: do not land on full lock

    // Understeer check: the car is turning much less than the line needs, so it is going
    // too fast for the grip it actually has here (whatever the plan assumed). Lift.
    if (speed > 9 && ak > 0.012) {
      const turning = finite(v.yawRate, 0) * (kappa > 0 ? 1 : -1);      // + when turning the way asked
      if (turning < 0.6 * speed * (ak < kLimit ? ak : kLimit)) d.slideTime += dt; else d.slideTime = 0;
      if (d.slideTime > 0.25 && want > speed - 2.5 && !d.flatOut) want = speed - 2.5;
    } else {
      d.slideTime = 0;
    }

    const err = want - speed;
    if (d.hardBrake) throttle = speed > 1 ? -1 : 0;
    else if (err > 0) throttle = clamp(err * 0.6 + 0.3 * (want / d.topSpeed), 0, 1);
    else if (err < -0.6) throttle = -clamp((-err - 0.6) * 0.5, 0.05, 1);
    else throttle = 0.12 * (want / d.topSpeed);
    if (speed < 0.5 && throttle < 0) throttle = 0;      // never let "brake" turn into reversing
  }

  if (steer > 1) steer = 1; else if (steer < -1) steer = -1;
  d.steerOut = moveToward(d.steerOut, steer, AI_TUNE.steerSlew * dt);
  d.throttleOut = throttle;

  // ---- stuck?
  const asking = d.reverse ? throttle < -0.2 : throttle > 0.2;
  const slow = speed < AI_TUNE.stuckSpeed && speed > -AI_TUNE.stuckSpeed;
  if (asking && slow && v.onGround !== false) d.stuckTime += dt;
  else if (d.stuckTime > 0) d.stuckTime = Math.max(0, d.stuckTime - 2 * dt);
  if (d.stuckCount > 0) {
    const mx = v.pos[0] - d.stuckX, mz = v.pos[2] - d.stuckZ;
    if (mx * mx + mz * mz > 225) d.stuckCount = 0;      // got 15 m away: that jam is behind us
  }
  if (d.stuckTime >= AI_TUNE.stuckAfter || (!d.reverse && d.noseTime > 0.3 && throttle > 0)) startUnstick(d, lx);
}

// ---------------------------------------------------------------- feelers
/**
 * Distance along a ray until it enters a collider's footprint grown by `margin` (slab test in
 * the box's own frame). Returns `maxT` when the ray misses.
 */
function rayBox(ox, oz, dx, dz, c, margin, maxT) {
  const rx = ox - c.x, rz = oz - c.z;
  const px = rx * c.cos - rz * c.sin, pz = rx * c.sin + rz * c.cos;
  const qx = dx * c.cos - dz * c.sin, qz = dx * c.sin + dz * c.cos;
  const hx = c.hx + margin, hz = c.hz + margin;
  let t0 = 0, t1 = maxT;
  if (qx > 1e-9 || qx < -1e-9) {
    let a = (-hx - px) / qx, b = (hx - px) / qx;
    if (a > b) { const t = a; a = b; b = t; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
    if (t0 > t1) return maxT;
  } else if (px > hx || px < -hx) return maxT;
  if (qz > 1e-9 || qz < -1e-9) {
    let a = (-hz - pz) / qz, b = (hz - pz) / qz;
    if (a > b) { const t = a; a = b; b = t; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
    if (t0 > t1) return maxT;
  } else if (pz > hz || pz < -hz) return maxT;
  return t0;
}

/** Distance along a ray until it leaves the playable rectangle shrunk by `margin`. */
function rayBounds(ox, oz, dx, dz, b, margin, maxT) {
  let t = maxT;
  if (dx > 1e-9) { const a = (b.maxX - margin - ox) / dx; if (a < t) t = a; }
  else if (dx < -1e-9) { const a = (b.minX + margin - ox) / dx; if (a < t) t = a; }
  if (dz > 1e-9) { const a = (b.maxZ - margin - oz) / dz; if (a < t) t = a; }
  else if (dz < -1e-9) { const a = (b.minZ + margin - oz) / dz; if (a < t) t = a; }
  return t < 0 ? 0 : t;
}

/**
 * Three feelers - straight ahead and angled to each side - against static colliders (at the
 * car's height) and the map edge. Sets d.avoidSteer (+ = right), d.avoidCap (m/s) and
 * d.avoidU (0..1 urgency).
 */
function feel(d, speed, aimLx) {
  const v = d.vehicle, world = d.world;
  const ox = v.pos[0], oz = v.pos[2];
  const fx = d.sinYaw, fz = d.cosYaw;
  // Lapping, the lane check already looks along the road, and a long straight feeler would
  // only poke at the outside of every bend; off the Loop the feelers are all there is.
  let reach = d.halfLength + 4 + speed * (d.onRoute ? AI_TUNE.feelTimeRoute : AI_TUNE.feelTime);
  if (reach < 8) reach = 8; else if (reach > 38) reach = 38;
  const sideReach = reach * SIDE_FRAC;
  d.reach = reach;
  // feeler directions: left = heading + angle, right = heading - angle
  const lxd = fx * COS_FEEL + fz * SIN_FEEL, lzd = fz * COS_FEEL - fx * SIN_FEEL;
  const rxd = fx * COS_FEEL - fz * SIN_FEEL, rzd = fz * COS_FEEL + fx * SIN_FEEL;
  const body = d.halfWidth + 0.45;                     // the centre feeler is as wide as the car
  const b = world.bounds;
  let dc = rayBounds(ox, oz, fx, fz, b, body + 0.6, reach);
  let dl = rayBounds(ox, oz, lxd, lzd, b, 1, sideReach);
  let dr = rayBounds(ox, oz, rxd, rzd, b, 1, sideReach);

  const hits = d.hits;
  const n = world.queryColliders(ox + fx * reach * 0.5, oz + fz * reach * 0.5, reach * 0.6, hits);
  if (n > 0) {
    const y = finite(v.pos[1], 0), top = y + d.height;
    for (let i = 0; i < n; i++) {
      const c = hits[i];
      if (c.y1 <= y + 0.3 || c.y0 >= top) continue;      // low enough to drive over, or overhead
      dc = rayBox(ox, oz, fx, fz, c, body, dc);
      dl = rayBox(ox, oz, lxd, lzd, c, 0.35, dl);
      dr = rayBox(ox, oz, rxd, rzd, c, 0.35, dr);
    }
  }
  d.feelC = dc; d.feelL = dl; d.feelR = dr;

  // Bumper probe: three points just ahead of the nose (left corner, middle, right corner).
  // Something solid there while crawling means there is no room left to steer out of it,
  // so do not grind forward until "stuck" trips - back out now.
  let nose = false;
  if (speed < 3) {
    const ahead = d.halfLength + 0.8;
    const cx = ox + fx * ahead, cz = oz + fz * ahead;   // middle of the probe line
    const sx = fz * d.halfWidth, sz = -fx * d.halfWidth; // half-width step to the car's left
    if (cx < b.minX + 0.4 || cx > b.maxX - 0.4 || cz < b.minZ + 0.4 || cz > b.maxZ - 0.4) nose = true;
    if (n > 0 && !nose) {
      const y = finite(v.pos[1], 0), top = y + d.height;
      for (let i = 0; i < n && !nose; i++) {
        const c = hits[i];
        if (c.y1 <= y + 0.3 || c.y0 >= top) continue;
        nose = pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, cx, cz, 0.1)
          || pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, cx + sx, cz + sz, 0.1)
          || pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, cx - sx, cz - sz, 0.1);
      }
    }
  }
  if (nose) d.noseTime += d.dt; else d.noseTime = 0;

  let steer = 0, cap = Infinity, u = 0;
  if (dc < reach) {
    u = 1 - dc / reach;
    let side = d.avoidSide;
    const open = dl - dr;                              // > 0: more room on the left
    if (side === 0) {
      // go round on the more open side; if there is nothing in it, the side the aim is on
      if (open > 0.75) side = -1;
      else if (open < -0.75) side = 1;
      else side = aimLx > 0 ? -1 : 1;
    } else if ((side < 0 && open < -3) || (side > 0 && open > 3)) {
      side = -side;                                    // the side picked has closed up: change
    }
    // Once chosen, a side is kept until the way ahead has been clear for a moment.
    // Re-deciding every step is how a car dithers itself into the thing it is avoiding.
    d.avoidSide = side;
    d.avoidHold = 0.7;
    steer = side * (0.3 + 1.3 * u);
    // slow enough to stop (or squeeze past) by the time the bumper gets there
    const free = dc - d.halfLength - 2;
    cap = Math.sqrt(2 * d.brake * 0.6 * (free > 0 ? free : 0)) + 2.5;
  } else {
    if (d.avoidHold <= 0) d.avoidSide = 0;
    if (dl < sideReach) steer += (1 - dl / sideReach) * 0.6;
    if (dr < sideReach) steer -= (1 - dr / sideReach) * 0.6;
  }
  d.avoidSteer = steer;
  d.avoidCap = cap;
  d.avoidU = u;
}

// ---------------------------------------------------------------- other rivals
/**
 * Rivals do not fight each other: swerve round another rival (or a wreck) that this car is
 * closing on, and lift if it is dead ahead. The player is only ignored while being attacked.
 * Sets d.trafficSteer (+ = right) and d.trafficCap.
 */
function giveWay(d, ctx, speed) {
  let steer = 0, cap = d.onRoute ? d.trafficCap : Infinity;
  const list = ctx ? ctx.vehicles : null;
  if (list) {
    const v = d.vehicle, player = ctx.player;
    const ox = v.pos[0], oz = v.pos[2];
    const sy = d.sinYaw, cy = d.cosYaw;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === v || (o === player && d.attack)) continue;
      if (d.onRoute) {
        // lapping: cars on the road were already dealt with lane by lane in trafficLane()
        const on = routePosOf(d, o);
        if (on.dist <= on.w + 3) continue;
      }
      const dx = o.pos[0] - ox, dz = o.pos[2] - oz;
      const lz = dx * sy + dz * cy;
      if (lz < 1 || lz > 120) continue;
      const lx = dx * cy - dz * sy;
      if (lx > 14 || lx < -14) continue;
      const ovf = o.vel[0] * sy + o.vel[2] * cy;         // its speed along my heading
      const closing = speed - ovf;
      if (closing < 1) continue;
      const room = lz - d.halfLength - (o.radius || 2.4);
      const ttc = (room > 0 ? room : 0) / closing;
      if (ttc > 1.7) continue;
      // where it will be, sideways, when we meet
      const meet = lx + (o.vel[0] * cy - o.vel[2] * sy) * ttc;
      const clear = d.halfWidth + (o.radius || 2.4) * 0.72 + 0.6;
      if (meet > clear || meet < -clear) continue;
      const u = 1 - ttc / 1.7;
      // pass on the side it is not on; dead centre -> keep right (so two head-on cars agree)
      const side = meet > 0.25 ? 1 : meet < -0.25 ? -1 : 1;
      steer += side * u * 1.2 * (1 - 0.5 * Math.abs(meet) / clear);
      if (ttc < 0.8 && ovf > -1 && meet < clear * 0.6 && meet > -clear * 0.6) {
        const follow = (ovf > 0 ? ovf : 0) + 2.5;
        if (follow < cap) cap = follow;
      }
    }
    if (steer > 1) steer = 1; else if (steer < -1) steer = -1;
  }
  d.trafficSteer = steer;
  d.trafficCap = cap;
}

// ---------------------------------------------------------------- jammed against a car
/**
 * Nose against another car and getting nowhere? The stuck timer misses this (the two cars
 * creep, or one shoves the other along), so it is watched for directly: after
 * AI_TUNE.jamAfter seconds bumper to bumper with the same car the driver backs out, swinging
 * its nose to the free side, and drives round. Applies to every style and to every car,
 * the player included.
 */
function senseJam(d, ctx, dt) {
  const list = ctx ? ctx.vehicles : null;
  const v = d.vehicle;
  const speed = finite(v.speed, 0);
  let with_ = null, side = 0;
  if (list && !d.hold && !d.reverse && speed < AI_TUNE.jamSpeed && speed > -AI_TUNE.jamSpeed) {
    const ox = v.pos[0], oz = v.pos[2], sy = d.sinYaw, cy = d.cosYaw;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === v || !o.pos) continue;
      const dx = o.pos[0] - ox, dz = o.pos[2] - oz;
      const d2 = dx * dx + dz * dz;
      if (!(d2 < 64)) continue;
      const lz = dx * sy + dz * cy;
      if (lz < d.halfLength * 0.5) continue;            // only what my nose is against
      const lx = dx * cy - dz * sy;
      const os = o.spec || v.spec;
      const dist = Math.sqrt(d2), inv = 1 / (dist || 1);
      const ux = dx * inv, uz = dz * inv;
      const mine = d.halfWidth * Math.abs(ux * cy - uz * sy) + d.halfLength * Math.abs(ux * sy + uz * cy);
      const oyaw = finite(o.yaw, 0);
      const oc = Math.cos(oyaw), osn = Math.sin(oyaw);
      const theirs = finite(os.halfWidth, 0.95) * Math.abs(ux * oc - uz * osn) + finite(os.halfLength, 2.3) * Math.abs(ux * osn + uz * oc);
      if (dist - mine - theirs > 0.5) continue;
      with_ = o;
      side = lx;
      break;
    }
  }
  if (with_) {
    if (with_ !== d.jamWith) { d.jamWith = with_; d.jamTime = 0; }
    d.jamTime += dt;
    if (d.jamTime >= AI_TUNE.jamAfter) startJamEscape(d, with_, side);
  } else if (d.jamTime > 0) {
    d.jamTime -= 2 * dt;
    if (d.jamTime <= 0) { d.jamTime = 0; d.jamWith = null; }
  }
}

/**
 * Begin backing out from car `o`, which is `side` metres to my left (negative = right): a
 * lane change in reverse to the side it is not on, a pause while it comes past, then that
 * side of the road for a few seconds. Turning on the spot is not an option nose to nose, and
 * driving forward again before the car is clear is how the pushing starts over.
 */
function startJamEscape(d, o, side) {
  const v = d.vehicle;
  const clear = d.halfWidth + finite((o.spec || v.spec).halfWidth, 1) + 1.5;
  d.jamRoute = false;
  d.detourLane = d.near.side;
  if (d.near.dist < d.near.w + 3) {
    const on = routePosOf(d, o);
    if (on.dist < on.w + 3) {
      // Two cars on the road: think in lanes (over my own bonnet a car I was steering at is
      // always "dead ahead", whichever side of me it really is). Take a lane well clear of it
      // on the side I am already on - it will drift back toward the middle of the road as it
      // gets going; dead centre -> the roomier side.
      const lim = Math.max(0, d.near.w - d.halfWidth - AI_TUNE.edge);
      const rel = d.near.side - on.side;
      let sgn = rel > 0.3 ? 1 : rel < -0.3 ? -1 : on.side > 0 ? -1 : 1;
      // no clear car's width between it and that edge, and there is on the other side: the other way round
      if (lim - sgn * on.side < clear - 0.9 && lim + sgn * on.side > lim - sgn * on.side) sgn = -sgn;
      d.detourLane = clamp(on.side + sgn * (clear + 2), -lim, lim);
      d.jamRoute = true;
      d.jamDir = Math.cos(finite(v.yaw, 0) - d.near.yaw) >= 0 ? 1 : -1;
    }
  }
  // off the road: a line parallel to my heading, a clear car's width to the side it is not on
  d.jamX = v.pos[0]; d.jamZ = v.pos[2];
  d.jamSin = d.sinYaw; d.jamCos = d.cosYaw;
  d.jamGo = side > 0 ? 1 : -1;                         // +1 = to my right
  d.jamShift = Math.max(1, clear - (side < 0 ? -side : side));
  d.jamEscape = AI_TUNE.jamBackMax;
  d.jamPause = false;
  d.detourTime = AI_TUNE.jamDetour + AI_TUNE.jamBackMax;
  d.jamWith = o;
  d.jamTime = 0;
  d.stuckTime = 0;
}

/** Run the back-out: overrides the brain until the car is a lane over and the other car is not coming at it. */
function jamBackOut(d, dt) {
  const v = d.vehicle, o = d.jamWith;
  d.jamEscape -= dt;
  let gone = !o || !o.pos, coming = false, beside = false;
  if (!gone) {
    const dx = o.pos[0] - v.pos[0], dz = o.pos[2] - v.pos[2];
    const d2 = dx * dx + dz * dz;
    gone = dx * d.sinYaw + dz * d.cosYaw < -1 || d2 > 625;   // it went past, or away
    // closing on me at more than a crawl, from close by
    coming = d2 < 324 && (o.vel[0] - v.vel[0]) * dx + (o.vel[2] - v.vel[2]) * dz < -1.5 * Math.sqrt(d2);
    beside = d2 < 36;
  }
  if (!d.jamPause && !gone && d.jamEscape > 0) {
    let over;
    const rx = v.pos[0] - d.jamX, rz = v.pos[2] - d.jamZ;
    if (d.jamRoute) {
      // the tail chases a point on the road behind, in the lane picked (and even a car that
      // is already in that lane backs off a little first: room to straighten up)
      over = Math.abs(d.near.side - d.detourLane) < 0.6 && rx * rx + rz * rz > 6;
      const pt = d.route.pointAt(d.near.s - d.jamDir * 8, d.tmpPt);
      d.aimX = pt.x + Math.cos(pt.yaw) * d.detourLane;
      d.aimZ = pt.z - Math.sin(pt.yaw) * d.detourLane;
    } else {
      const back = -(rx * d.jamSin + rz * d.jamCos);   // metres gone back along the heading I started with
      over = -(rx * d.jamCos - rz * d.jamSin) * d.jamGo > d.jamShift - 0.5;
      const ahead = (back > 0 ? back : 0) + 7;
      d.aimX = d.jamX - d.jamCos * d.jamGo * d.jamShift - d.jamSin * ahead;
      d.aimZ = d.jamZ + d.jamSin * d.jamGo * d.jamShift - d.jamCos * ahead;
    }
    if (over || carBehind(d, 3)) {
      // a lane over - or somebody is right behind the tail, and this is as far as it goes
      d.jamPause = true;
      if (d.jamEscape > AI_TUNE.jamPauseMax) d.jamEscape = AI_TUNE.jamPauseMax;
    } else {
      d.reverse = true;
      d.hold = false;
      d.hardBrake = false;
      d.onRoute = false;
      d.attack = false;
      d.wantSpeed = 10;
      return;
    }
  }
  if (d.jamPause && (coming || beside) && d.jamEscape > 0) {
    // out of its way: sit still while it comes past
    d.reverse = false;
    d.hold = true;
    d.attack = false;
    d.wantSpeed = 0;
    return;
  }
  d.jamEscape = 0;
  d.detourTime = AI_TUNE.jamDetour;
  // Still right on top of it (it followed, or there was no room to back away): if the two
  // end up nose to nose again, do not lean on it for the full spell before trying once more.
  if (beside && !gone) d.jamTime = AI_TUNE.jamAfter - 0.3;
}

// ---------------------------------------------------------------- unstick
/** Begin the escape: drive the other way with opposite lock for a moment. */
function startUnstick(d, aimLx) {
  const v = d.vehicle;
  const wasReversing = d.reverse;
  d.stuckTime = 0;
  if (d.stuckCount === 0) { d.stuckX = v.pos[0]; d.stuckZ = v.pos[2]; }
  d.stuckCount++;
  d.unstickTime = AI_TUNE.unstickFor + 0.3 * (d.stuckCount - 1);
  d.unstickElapsed = 0;
  d.unstickBlocked = 0;
  d.unstickDir = wasReversing ? 1 : -1;
  // Opposite lock: backing up while steering the other way swings the nose toward where the
  // car was trying to go. With no clear preference, alternate sides between attempts.
  let s = -d.steerOut;
  if (s < 0.25 && s > -0.25) {
    s = aimLx > 0.5 ? 1 : aimLx < -0.5 ? -1 : d.unstickFlip;
    d.unstickFlip = -d.unstickFlip;
  }
  d.unstickSteer = s > 0 ? 1 : -1;
  if (wasReversing) d.unstickSteer = 0;                // was backing in: just pull forward

  if (d.stuckCount >= AI_TUNE.stuckTries) {
    // This line is not working. Take the other side of the road for a while; the brains that
    // chase things across open ground also drop back onto the Loop while the detour runs.
    d.stuckCount = 0;
    d.detourTime = 6;
    const lim = Math.max(0, d.near.w - d.halfWidth - AI_TUNE.edge);
    const away = d.near.side > 0 ? -1 : 1;
    d.detourLane = away * d.rng.range(0.4, 1) * lim;
    d.avoidSide = -d.avoidSide;
    d.hint = -1;
  }
}

/** Run the escape manoeuvre; overrides the pilot until it finishes. */
function unstick(d, dt) {
  const v = d.vehicle;
  const speed = finite(v.speed, 0);
  d.unstickTime -= dt;
  d.unstickElapsed += dt;
  // blocked this way too: go the other way for what is left
  if (d.unstickElapsed > 0.45 && speed < 0.4 && speed > -0.4) {
    d.unstickBlocked += dt;
    if (d.unstickBlocked > 0.35) {
      d.unstickDir = -d.unstickDir;
      d.unstickSteer = -d.unstickSteer;
      d.unstickBlocked = 0;
      d.unstickElapsed = 0;
    }
  } else {
    d.unstickBlocked = 0;
  }
  d.throttleOut = d.unstickDir;
  d.steerOut = moveToward(d.steerOut, d.unstickSteer, AI_TUNE.steerSlew * 1.5 * dt);
  d.lane = moveToward(d.lane, d.laneTarget, d.laneRate * dt);
  if (d.unstickTime <= 0) {
    d.unstickTime = 0;
    d.stuckTime = 0;
  }
}
