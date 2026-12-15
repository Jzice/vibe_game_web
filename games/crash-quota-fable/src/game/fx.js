// Visual effects simulation: sprite particles, tumbling debris chunks, tyre skid
// marks and camera shake.
//
// Nothing here draws. The module integrates its little bodies and fills typed
// arrays in the layouts the renderer consumes; view.js just hands them over:
//   fx.alphaData / fx.alphaCount          alpha-blended sprites, 8 floats each:
//                                         x, y, z, size (diameter, m), r, g, b, a
//   fx.additiveData / fx.additiveCount    same layout, drawn additive (fire, sparks, glows)
//   fx.chunks                             instanced unit cubes: a matrix and an rgba each
//   fx.skid.mesh / fx.skid.version        one dynamic MeshData holding every tyre mark
//   fx.shakeX / fx.shakeY / fx.shakeRoll  camera offsets from accumulated "trauma"
//
// Design notes:
//   - Sprites and chunks live in ring buffers kept in spawn order. Every step compacts
//     the survivors in place, so a full pool recycles its oldest member in O(1) and
//     the draw order never reshuffles (unsorted alpha sprites would flicker if it did).
//   - All state sits in flat typed arrays and scratch buffers: emit / step / skid.add
//     allocate nothing after construction. Two idioms keep the engine from boxing floats
//     behind our back in the hot loops: a constant or a call result is never merged with
//     a computed float through `?:` (Math.min / Math.max or arithmetic instead), and
//     what a world call returns is coerced with unary plus on arrival.
//   - Scatter comes from a private seeded generator, so the same calls replay the
//     same effects (tests, and identical restarts after clear()).
//   - An emit kind is a list of "parts" (see KINDS): one part for a puff of dust,
//     eight for an explosion. The caller's opts address the first part and scale the
//     others by the same ratio, so a composite grows and shrinks as one thing.
//   - Pure JS: no DOM, no WebGL, runs under Node.

import { GRAVITY, PALETTE } from './config.js';
import { TAU } from '../engine/math.js';
import { toRgb } from '../engine/geom.js';

// ---------------------------------------------------------------- tuning
/** Floats per sprite in fx.alphaData / fx.additiveData: x, y, z, size, r, g, b, a. */
export const PARTICLE_FLOATS = 8;

const ALPHA_SHARE = 0.7;         // share of maxParticles given to the alpha pool; the rest is additive
const MAX_DT = 0.1;              // s; a longer hitch is simulated as this much
const MAX_BURST = 400;           // sanity cap on one part of one emit call
const MIN_LIFE = 0.02;           // s
const DEFAULT_SEED = 0x5eedf00d;
const DEFAULT_WIND = [0.7, 0.35];  // m/s along x / z: the light breeze that leans smoke columns

// sprites
const AT_REST = 2;               // P_FLAG value: lying on the ground, no longer integrated
const SPLAT_FADE = 0.07;         // s a droplet or clod takes to vanish once it lands
const SPARK_BOUNCE = 0.45;       // restitution of the one bounce a spark gets
const SPARK_SKID = 0.7;          // share of its sideways speed that survives that bounce
const TRAIL_LAG = 0.007;         // s between the points of a spark streak: close enough to merge into a line at speed
const GROUND_EVERY = 8;          // a falling sprite re-samples the ground every Nth step (power of two) ...
const NEAR_GROUND_SPRITE = 0.3;  // ... and every step once it is this close (m) to the height it remembers
const WOBBLE_RATE = 7;           // rad/s of flutter
const TWINKLE_RATE = 38;         // rad/s of the sparkle flicker
const CALM_FLASH_ALPHA = 0.3;    // reduced motion: flashes are this much dimmer ...
const CALM_FLASH_SIZE = 0.6;     // ... and this much smaller

// chunks
const FLYING = 0;                // C_MODE values
const SLIDING = 1;
const ASLEEP = 2;
const CHUNK_FADE = 0.5;          // s of fade-out at the end of a chunk's life
const REST_SPEED = 0.9;          // m/s: a rebound slower than this ends the bouncing
const NEAR_GROUND = 0.4;         // m: a flying chunk this close to the ground height it remembers (plus two
                                 // steps' worth of climb or fall) re-samples it every step ...
const GROUND_EVERY_CHUNK = 4;    // ... otherwise every Nth step (power of two)
const DROP_OFF = 0.12;           // m the ground must fall away under a sliding chunk before it flies again
const SETTLE_RATE = 8;           // rad/s: how fast a chunk on the ground topples onto its broadest face
const ROLL_FULL = 1.5;           // m/s of sliding at which a round chunk rolls freely
const MIN_ROLL_RADIUS = 0.04;    // m
const MAX_SPIN = 28;             // rad/s; faster would strobe at 60 Hz
const SLEEP_SPIN = 0.25;         // rad/s below which a stopped chunk falls asleep
const YAW_KEEP = 6;              // 1/s decay of the flat spin of a sliding chunk

// skid marks
const SKID_QUADS = 700;
const SKID_MAX_QUADS = 16000;    // 4 vertices each must still fit 16-bit indices
const SKID_STRIPS = 64;          // strips (wheels) tracked at once
const SKID_LIFT = 0.03;          // m above the ground
const SKID_LAYER = 0.0005;       // m between the layers of different strips, so overlapping marks never z-fight
const SKID_MIN_STEP = 0.35;      // m: closer points are skipped
const SKID_MAX_GAP = 3;          // m: a longer jump breaks the strip
const SKID_TIMEOUT = 0.15;       // s without a point also breaks it (the wheel stopped sliding, nobody said so)
const SKID_MIN_DOT = 0.3;        // a sharper turn than this starts a fresh edge instead of twisting the quad
const SKID_WIDTH = 0.22;         // m, when the caller gives none
const SKID_MIN_ALPHA = 0.01;
const SKID_DARK = [0.06, 0.06, 0.07];   // a full-blooded slide
const SKID_LIGHT = [0.25, 0.26, 0.28];  // the faintest mark: about the tone of the asphalt itself

// camera shake
const SHAKE_DECAY = 1.6;         // trauma lost per second
const SHAKE_X = 0.35;            // m at full trauma
const SHAKE_Y = 0.3;             // m
const SHAKE_ROLL = 0.03;         // rad
const SHAKE_HZ = 14;             // noise cells per second: a rumble, not a buzz

// ---------------------------------------------------------------- sprite behaviours
const ALPHA = 0;
const ADDITIVE = 1;
// What a sprite does when it meets the ground.
const G_NONE = 0;    // nothing (smoke and flame never get there)
const G_BOUNCE = 1;  // bounces once, is snuffed by the second touch
const G_SPLAT = 2;   // stops dead and fades out within a few frames
const G_SETTLE = 3;  // lands and lies there until its time is up

const SPRITES = [];
/**
 * Register a sprite behaviour and return its id.
 *   pool     ALPHA or ADDITIVE
 *   gravity  multiple of GRAVITY pulling it down; negative = buoyant, it rises
 *   drag     1/s, exponential loss of speed (measured against the breeze when wind > 0)
 *   wind     0..1, how much of the breeze carries it
 *   grow     [from, to] multiplier on the spawn size over its life; ease = fast at first, then settling
 *   alpha    peak opacity; fadeIn / fadeOut = fractions of life where the fade-in ends / the fade-out starts
 *   soft     the fade-out is quadratic (a thinning cloud) instead of linear
 *   tint     colour multiplier reached at the end of its life
 *   ground   one of G_*; contact = touch radius as a fraction of the spawn size
 *   wobble   m/s^2 of sideways flutter;  twinkle = 0..1 depth of a fast flicker
 */
function sprite(row) {
  SPRITES.push({
    pool: ALPHA, gravity: 0, drag: 0, wind: 0, grow: [1, 1], ease: false, alpha: 1, fadeIn: 0, fadeOut: 0.5,
    soft: false, tint: [1, 1, 1], ground: G_NONE, contact: 0.3, wobble: 0, twinkle: 0, ...row,
  });
  return SPRITES.length - 1;
}

const T_DUST = sprite({ gravity: -0.03, drag: 2.6, wind: 1, grow: [1, 3.2], ease: true, alpha: 0.4, fadeIn: 0.08, fadeOut: 0, soft: true, tint: [1.05, 1.05, 1.08] });
const T_TIRE_SMOKE = sprite({ gravity: -0.045, drag: 3.2, wind: 1, grow: [1, 3.4], ease: true, alpha: 0.42, fadeIn: 0.1, fadeOut: 0, soft: true, tint: [1.05, 1.05, 1.05] });
const T_SMOKE = sprite({ gravity: -0.09, drag: 1.5, wind: 1, grow: [1, 3.4], ease: true, alpha: 0.44, fadeIn: 0.07, fadeOut: 0, soft: true, tint: [1.3, 1.3, 1.3] });
const T_BLACK_SMOKE = sprite({ gravity: -0.13, drag: 1.1, wind: 1, grow: [1, 3.6], ease: true, alpha: 0.66, fadeIn: 0.06, fadeOut: 0.2, soft: true, tint: [2.4, 2.4, 2.4] });
const T_SPARK = sprite({ pool: ADDITIVE, gravity: 1, drag: 0.9, grow: [1, 0.6], fadeOut: 0.55, tint: [1, 0.55, 0.25], ground: G_BOUNCE });
const T_FIRE = sprite({ pool: ADDITIVE, gravity: -0.28, drag: 1.4, wind: 0.6, grow: [1, 0.35], alpha: 0.5, fadeIn: 0.2, fadeOut: 0.5, tint: [1, 0.42, 0.18] });
const T_FIREBALL = sprite({ pool: ADDITIVE, gravity: -0.12, drag: 3.4, wind: 0.3, grow: [0.7, 1.6], ease: true, alpha: 0.6, fadeIn: 0.05, fadeOut: 0.3, tint: [1, 0.38, 0.12] });
const T_FLASH = sprite({ pool: ADDITIVE, grow: [0.35, 1], ease: true, fadeOut: 0.15, soft: true, tint: [1, 0.8, 0.5] });
// No drag: a boost flame travels with the car that makes it, so its length does not depend on the car's speed.
const T_NITRO = sprite({ pool: ADDITIVE, grow: [1, 0.42], alpha: 0.9, fadeOut: 0.45, tint: [0.45, 0.65, 1] });
const T_FOAM = sprite({ gravity: 0.2, drag: 2.4, wind: 0.7, grow: [1, 1.35], ease: true, alpha: 0.95, fadeOut: 0.7, ground: G_SETTLE, contact: 0.4, wobble: 3.5 });
const T_DROPLET = sprite({ gravity: 1, drag: 0.5, grow: [1, 0.7], alpha: 0.9, fadeOut: 0.6, ground: G_SPLAT });
const T_MIST = sprite({ gravity: 0.05, drag: 3, wind: 1, grow: [1, 2.6], ease: true, alpha: 0.5, fadeIn: 0.1, fadeOut: 0, soft: true });
const T_CLOD = sprite({ gravity: 1, drag: 0.7, grow: [1, 0.8], fadeOut: 0.7, ground: G_SPLAT });
const T_SPARKLE = sprite({ pool: ADDITIVE, gravity: -0.05, drag: 3.2, grow: [1, 0.35], fadeOut: 0.4, twinkle: 0.6 });

// Flattened into columns so the step loop reads numbers, not objects.
const SP_N = SPRITES.length;
const SP_POOL = new Uint8Array(SP_N);
const SP_GRAV = new Float64Array(SP_N);       // m/s^2 downward
const SP_DRAG = new Float64Array(SP_N);
const SP_WIND = new Float64Array(SP_N);
const SP_GROW0 = new Float64Array(SP_N);
const SP_GROWD = new Float64Array(SP_N);      // grow[1] - grow[0]
const SP_EASE = new Uint8Array(SP_N);
const SP_ALPHA = new Float64Array(SP_N);
const SP_FADE_IN = new Float64Array(SP_N);
const SP_FADE_OUT = new Float64Array(SP_N);
const SP_FADE_OUT_K = new Float64Array(SP_N); // 1 / (1 - fadeOut)
const SP_SOFT = new Uint8Array(SP_N);
const SP_TINT_R = new Float64Array(SP_N);     // tint - 1
const SP_TINT_G = new Float64Array(SP_N);
const SP_TINT_B = new Float64Array(SP_N);
const SP_GROUND = new Uint8Array(SP_N);
const SP_CONTACT = new Float64Array(SP_N);
const SP_WOBBLE = new Float64Array(SP_N);
const SP_TWINKLE = new Float64Array(SP_N);
for (let i = 0; i < SP_N; i++) {
  const s = SPRITES[i];
  SP_POOL[i] = s.pool;
  SP_GRAV[i] = s.gravity * GRAVITY;
  SP_DRAG[i] = s.drag;
  SP_WIND[i] = s.wind;
  SP_GROW0[i] = s.grow[0];
  SP_GROWD[i] = s.grow[1] - s.grow[0];
  SP_EASE[i] = s.ease ? 1 : 0;
  SP_ALPHA[i] = s.alpha;
  SP_FADE_IN[i] = s.fadeIn;
  SP_FADE_OUT[i] = s.fadeOut;
  SP_FADE_OUT_K[i] = s.fadeOut < 1 ? 1 / (1 - s.fadeOut) : 0;
  SP_SOFT[i] = s.soft ? 1 : 0;
  SP_TINT_R[i] = s.tint[0] - 1;
  SP_TINT_G[i] = s.tint[1] - 1;
  SP_TINT_B[i] = s.tint[2] - 1;
  SP_GROUND[i] = s.ground;
  SP_CONTACT[i] = s.contact;
  SP_WOBBLE[i] = s.wobble;
  SP_TWINKLE[i] = s.twinkle;
}

// Sprite state, one row of PS floats per sprite.
const P_X = 0, P_Y = 1, P_Z = 2;
const P_VX = 3, P_VY = 4, P_VZ = 5;
const P_AGE = 6;      // seconds lived; negative while a delayed sprite waits for its start
const P_LIFE = 7;
const P_SIZE = 8;     // diameter at spawn (m)
const P_R = 9, P_G = 10, P_B = 11;
const P_ALPHA = 12;   // peak opacity
const P_TYPE = 13;    // row of SPRITES
const P_FLAG = 14;    // ground contact: 0 none yet, 1 bounced, AT_REST
const P_PHASE = 15;   // 0..1 random: de-syncs wobble, twinkle and ground sampling
const P_GROUND = 16;  // cached ground height under it (NaN = not sampled yet)
const PS = 17;

// ---------------------------------------------------------------- chunk behaviours
const CHUNKS = [];
/**
 * Register a chunk behaviour and return its id.
 *   gravity  multiple of GRAVITY;  drag = 1/s of air drag (light things reach a slow terminal fall)
 *   bounce   restitution;  loss = share of the sliding speed lost at each bounce
 *   mu       friction once it slides along the ground
 *   roll     0..1, how readily it rolls instead of skidding
 *   flutter  m/s^2 of sideways sway while airborne (paper and card)
 */
function chunk(row) {
  CHUNKS.push({ gravity: 1, drag: 0.2, bounce: 0.35, loss: 0.3, mu: 0.6, roll: 0.4, flutter: 0, ...row });
  return CHUNKS.length - 1;
}

const C_BOLT = chunk({ drag: 0.15, bounce: 0.5, loss: 0.2, mu: 0.3, roll: 1 });
const C_DEBRIS = chunk({ drag: 0.3, bounce: 0.36, loss: 0.3, mu: 0.6, roll: 0.45 });
const C_SPLINTER = chunk({ gravity: 0.9, drag: 0.7, bounce: 0.3, loss: 0.35, mu: 0.65, roll: 0.3 });
const C_CARD = chunk({ gravity: 0.75, drag: 1.6, bounce: 0.18, loss: 0.45, mu: 0.75, roll: 0.1, flutter: 2.5 });
const C_CONFETTI = chunk({ gravity: 0.22, drag: 2.2, bounce: 0, loss: 1, mu: 1.2, roll: 0, flutter: 8 });

const CH_N = CHUNKS.length;
const CH_GRAV = new Float64Array(CH_N);       // m/s^2 downward
const CH_DRAG = new Float64Array(CH_N);
const CH_BOUNCE = new Float64Array(CH_N);
const CH_KEEP = new Float64Array(CH_N);       // 1 - loss
const CH_MU = new Float64Array(CH_N);
const CH_ROLL = new Float64Array(CH_N);
const CH_FLUTTER = new Float64Array(CH_N);
for (let i = 0; i < CH_N; i++) {
  const c = CHUNKS[i];
  CH_GRAV[i] = c.gravity * GRAVITY;
  CH_DRAG[i] = c.drag;
  CH_BOUNCE[i] = c.bounce;
  CH_KEEP[i] = 1 - c.loss;
  CH_MU[i] = c.mu;
  CH_ROLL[i] = c.roll;
  CH_FLUTTER[i] = c.flutter;
}

// Chunk state, one row of CS floats per chunk.
const C_X = 0, C_Y = 1, C_Z = 2;                // centre
const C_VX = 3, C_VY = 4, C_VZ = 5;
const C_QX = 6, C_QY = 7, C_QZ = 8, C_QW = 9;   // orientation
const C_WX = 10, C_WY = 11, C_WZ = 12;          // angular velocity, world space, rad/s
const C_HX = 13, C_HY = 14, C_HZ = 15;          // half extents of the box (m)
const C_R = 16, C_G = 17, C_B = 18;
const C_AGE = 19, C_LIFE = 20;
const C_TYPE = 21;                              // row of CHUNKS
const C_MODE = 22;                              // FLYING | SLIDING | ASLEEP
const C_GROUND = 23;                            // cached ground height under it (NaN = not sampled yet)
const C_PHASE = 24;                             // 0..1 random, re-rolled at every bounce
const CS = 25;

// ---------------------------------------------------------------- emit kinds
/** Bright paper colours for confetti (flat rgb triples). */
const CONFETTI = new Float32Array([
  1.0, 0.24, 0.32,
  1.0, 0.8, 0.12,
  0.22, 0.86, 0.42,
  0.16, 0.72, 1.0,
  0.78, 0.42, 1.0,
  1.0, 0.5, 0.1,
  1.0, 1.0, 1.0,
]);

/**
 * Normalise one part of an emit kind. Every part gets every field, so the hot path
 * sees a single object shape.
 *   sprite | chunk   behaviour id (exactly one of the two)
 *   count            default amount; fixedCount = does not scale with opts.count (a flash stays one flash)
 *   speed, spread    m/s and 0..1 (0 = tight jet, 1 = whole sphere) around the aim direction
 *   ring, tilt       spray evenly around the aim axis instead of into a cone; tilt = lift out of that plane (sin)
 *   size             sprite diameter, or a chunk's longest edge (m); shape = the chunk's proportions
 *   life             seconds; *Var fields = how far below the nominal value a random member may fall (0..1)
 *   color, colorVar  base colour and brightness scatter; palette = pick from these instead
 *   tintable         opts.color replaces the colour (false: flame stays flame-coloured)
 *   jitter, lift     spawn scatter radius and height offset (m); sit = extra lift as a fraction of the size
 *   twin             members spawn alternately this far (m) to either side of the aim axis: two jets from one call
 *   inherit          multiplier on the velocity the caller hands over (opts.vx / vy / vz)
 *   attach           the members stay with a moving source: they start one step back along the velocity they
 *                    inherit, so the step that follows puts them at the source, not a step's travel ahead of it
 *   keepUp           whatever would be kicked downward is turned back up (nothing sprays into the ground)
 *   trail            extra points following each sprite along its path (spark streaks)
 *   delay            [from, to] seconds before the sprite appears
 *   alpha            multiplier on the behaviour's opacity; flash = toned down under reduced motion
 *   spin             chunk tumble, rad/s
 */
function part(p) {
  const c = toRgb(p.color || '#ffffff');
  const shape = p.shape || [1, 1, 1];
  const delay = p.delay || [0, 0];
  return {
    sprite: p.sprite === undefined ? -1 : p.sprite,
    chunk: p.chunk === undefined ? -1 : p.chunk,
    count: p.count,
    fixedCount: p.fixedCount === true,
    ring: p.ring === true,
    tilt: p.tilt || 0,
    speed: p.speed || 0,
    speedVar: p.speedVar === undefined ? 0.5 : p.speedVar,
    spread: p.spread === undefined ? 0.5 : p.spread,
    size: p.size,
    sizeVar: p.sizeVar === undefined ? 0.3 : p.sizeVar,
    life: p.life,
    lifeVar: p.lifeVar === undefined ? 0.25 : p.lifeVar,
    r: c[0], g: c[1], b: c[2],
    colorVar: p.colorVar === undefined ? 0.1 : p.colorVar,
    palette: p.palette || null,
    tintable: p.tintable !== false,
    jitter: p.jitter || 0,
    lift: p.lift || 0,
    sit: p.sit || 0,
    twin: p.twin || 0,
    inherit: p.inherit === undefined ? 1 : p.inherit,
    attach: p.attach === true ? 1 : 0,
    keepUp: p.keepUp === true,
    trail: p.trail || 0,
    delay0: delay[0],
    delay1: delay[1],
    alpha: p.alpha === undefined ? 1 : p.alpha,
    flash: p.flash === true,
    shapeX: shape[0], shapeY: shape[1], shapeZ: shape[2],
    spin: p.spin || 0,
  };
}

const KINDS = Object.create(null);
/** Register an emit kind. The first part is the one opts.count / size / life / speed address directly. */
function kind(name, ...parts) {
  KINDS[name] = { name, parts: parts.map(part) };
}

const SOOT = [0.085, 0.085, 0.095];
const SPARK_COLOR = [1, 0.86, 0.48];

kind('dust',
  { sprite: T_DUST, count: 1, speed: 1.3, speedVar: 0.6, spread: 0.55, size: 0.55, sizeVar: 0.35, life: 0.9, lifeVar: 0.3, color: [0.8, 0.72, 0.58], jitter: 0.18, sit: 0.3, keepUp: true });
kind('tireSmoke',
  { sprite: T_TIRE_SMOKE, count: 1, speed: 0.9, speedVar: 0.6, spread: 0.6, size: 0.5, life: 0.6, color: [0.88, 0.88, 0.9], colorVar: 0.08, jitter: 0.12, sit: 0.3, keepUp: true });
kind('smoke',
  { sprite: T_SMOKE, count: 1, speed: 1.6, speedVar: 0.4, spread: 0.3, size: 0.6, life: 1.5, lifeVar: 0.2, color: [0.4, 0.4, 0.42], colorVar: 0.15, jitter: 0.15, keepUp: true });
kind('blackSmoke',
  { sprite: T_BLACK_SMOKE, count: 1, speed: 2.4, speedVar: 0.35, spread: 0.25, size: 0.95, life: 2.5, lifeVar: 0.2, color: SOOT, colorVar: 0.3, jitter: 0.3, keepUp: true });
// Sparks have to read from a chase camera ten metres away in daylight: fat, bright streaks ...
kind('sparks',
  { sprite: T_SPARK, count: 8, speed: 8, speedVar: 0.6, spread: 0.5, size: 0.17, sizeVar: 0.4, life: 0.5, lifeVar: 0.4, color: SPARK_COLOR, jitter: 0.05, trail: 4 },
  // ... a few hotter, heavier ones that fly further and glow longer (a hard hit, i.e. a big count, throws many) ...
  { sprite: T_SPARK, count: 3, speed: 12, speedVar: 0.5, spread: 0.6, size: 0.24, sizeVar: 0.3, life: 0.75, lifeVar: 0.3, color: [1, 0.8, 0.42], jitter: 0.05, trail: 5, tintable: false },
  // ... and a flash at the contact: now and then for a scrape, several on top of each other for a crash.
  { sprite: T_FLASH, count: 1, size: 1.3, sizeVar: 0.25, life: 0.1, lifeVar: 0, color: [1, 0.85, 0.55], colorVar: 0, alpha: 0.5, tintable: false, flash: true });
kind('fire',
  { sprite: T_FIRE, count: 1, speed: 2.8, speedVar: 0.4, spread: 0.3, size: 0.75, sizeVar: 0.35, life: 0.5, lifeVar: 0.3, color: [1, 0.58, 0.16], colorVar: 0.12, jitter: 0.3, keepUp: true });
kind('explosion',
  // a ring of fire puffs rolling outward ...
  { sprite: T_FIREBALL, count: 16, ring: true, tilt: 0.22, speed: 9, speedVar: 0.3, size: 1.5, life: 0.55, lifeVar: 0.3, color: [1, 0.62, 0.2], colorVar: 0.12, jitter: 0.3, lift: 0.5, tintable: false },
  // ... around a bright flash core and its afterglow ...
  { sprite: T_FLASH, count: 1, fixedCount: true, size: 6.5, sizeVar: 0, life: 0.16, lifeVar: 0, color: [1, 0.93, 0.72], colorVar: 0, lift: 0.8, tintable: false, flash: true },
  { sprite: T_FLASH, count: 1, fixedCount: true, size: 4.2, sizeVar: 0, life: 0.32, lifeVar: 0, color: [1, 0.6, 0.22], colorVar: 0, lift: 0.8, alpha: 0.6, tintable: false, flash: true },
  // ... a fireball rising out of the middle ...
  { sprite: T_FIREBALL, count: 8, speed: 6, spread: 0.4, size: 1.9, life: 0.7, color: [1, 0.58, 0.18], colorVar: 0.12, jitter: 0.5, lift: 0.6, keepUp: true, tintable: false },
  // ... then the black smoke that follows it up ...
  { sprite: T_BLACK_SMOKE, count: 12, speed: 3.6, spread: 0.45, size: 1.7, life: 2.5, color: SOOT, colorVar: 0.3, jitter: 0.9, lift: 0.6, keepUp: true, delay: [0.06, 0.3], tintable: false },
  // ... with sparks, body panels (opts.color) and loose bolts thrown clear.
  { sprite: T_SPARK, count: 10, speed: 13, speedVar: 0.6, spread: 0.5, size: 0.11, sizeVar: 0.4, life: 0.55, lifeVar: 0.4, color: SPARK_COLOR, lift: 0.6, trail: 2, tintable: false },
  { chunk: C_DEBRIS, count: 12, speed: 10, spread: 0.5, size: 0.4, sizeVar: 0.5, life: 4, lifeVar: 0.15, color: PALETTE.steelDark, colorVar: 0.15, shape: [1, 0.2, 0.7], spin: 12, jitter: 0.8, lift: 0.7 },
  { chunk: C_BOLT, count: 5, speed: 9, spread: 0.55, size: 0.16, sizeVar: 0.35, life: 3, color: PALETTE.steel, colorVar: 0.25, shape: [0.5, 0.5, 1], spin: 18, jitter: 0.6, lift: 0.7, tintable: false });
// A twin boost flame about a metre and a half long (speed x life), seen from behind and above
// by the chase camera: a blue jet from each side of the tail ...
// The game hands over 0.6 of the car's velocity, which suits smoke that should hang back; a
// flame stays on its exhaust, so these parts take all of it (inherit = 1 / 0.6) and are attached.
const NITRO_INHERIT = 1 / 0.6;
kind('nitro',
  { sprite: T_NITRO, count: 2, speed: 8.5, speedVar: 0.3, spread: 0.03, size: 0.7, sizeVar: 0.2, life: 0.22, lifeVar: 0.2, color: [0.3, 0.58, 1], colorVar: 0.08, jitter: 0.03, twin: 0.32, inherit: NITRO_INHERIT, attach: true },
  // ... each with a short white-hot core ...
  { sprite: T_NITRO, count: 2, speed: 8.5, speedVar: 0.3, spread: 0.02, size: 0.4, sizeVar: 0.2, life: 0.1, lifeVar: 0.25, color: [0.9, 0.97, 1], colorVar: 0.05, jitter: 0.02, twin: 0.32, inherit: NITRO_INHERIT, attach: true, tintable: false },
  // ... and a soft glow around the tail that makes the whole thing read at a glance.
  { sprite: T_NITRO, count: 1, speed: 3, speedVar: 0.3, spread: 0.1, size: 1.5, sizeVar: 0.15, life: 0.07, lifeVar: 0.2, color: [0.25, 0.5, 1], colorVar: 0.05, alpha: 0.35, inherit: NITRO_INHERIT, attach: true, tintable: false });
kind('foam',
  { sprite: T_FOAM, count: 14, speed: 4.5, speedVar: 0.7, spread: 0.6, size: 0.26, sizeVar: 0.4, life: 1.6, lifeVar: 0.3, color: [0.98, 0.94, 0.74], colorVar: 0.06, jitter: 0.25, keepUp: true });
kind('bolts',
  { chunk: C_BOLT, count: 6, speed: 6.5, speedVar: 0.6, spread: 0.5, size: 0.16, sizeVar: 0.35, life: 3, color: PALETTE.steel, colorVar: 0.25, shape: [0.5, 0.5, 1], spin: 18, jitter: 0.2 });
kind('debris',
  { chunk: C_DEBRIS, count: 6, speed: 7.5, spread: 0.5, size: 0.36, sizeVar: 0.5, life: 4, lifeVar: 0.15, color: PALETTE.steelDark, colorVar: 0.15, shape: [1, 0.2, 0.7], spin: 12, jitter: 0.4 });
kind('splinters',
  { chunk: C_SPLINTER, count: 8, speed: 6, spread: 0.5, size: 0.42, sizeVar: 0.5, life: 2.6, color: PALETTE.wood, colorVar: 0.25, shape: [0.2, 0.14, 1], spin: 14, jitter: 0.3 });
kind('cardboard',
  { chunk: C_CARD, count: 6, speed: 5, spread: 0.55, size: 0.36, sizeVar: 0.4, life: 3, color: PALETTE.cardboard, colorVar: 0.15, shape: [1, 0.07, 0.75], spin: 9, jitter: 0.3 },
  { sprite: T_DUST, count: 3, speed: 1.6, spread: 0.7, size: 0.65, life: 0.8, color: [0.8, 0.7, 0.55], jitter: 0.3, sit: 0.3, keepUp: true, tintable: false });
kind('water',
  { sprite: T_DROPLET, count: 20, speed: 6.5, speedVar: 0.6, spread: 0.42, size: 0.18, sizeVar: 0.45, life: 0.8, color: [0.72, 0.88, 1], colorVar: 0.08, jitter: 0.2, keepUp: true },
  { sprite: T_MIST, count: 4, speed: 2.2, spread: 0.6, size: 0.75, life: 0.5, color: [0.86, 0.94, 1], colorVar: 0.05, jitter: 0.2, sit: 0.3, keepUp: true, tintable: false });
kind('grass',
  { sprite: T_CLOD, count: 2, speed: 5.5, speedVar: 0.6, spread: 0.45, size: 0.18, sizeVar: 0.4, life: 0.5, lifeVar: 0.3, color: [0.38, 0.62, 0.24], colorVar: 0.25, jitter: 0.1, keepUp: true });
kind('dirt',
  { sprite: T_CLOD, count: 2, speed: 5.5, speedVar: 0.6, spread: 0.45, size: 0.17, sizeVar: 0.4, life: 0.5, lifeVar: 0.3, color: [0.46, 0.34, 0.21], colorVar: 0.25, jitter: 0.1, keepUp: true });
kind('confetti',
  { chunk: C_CONFETTI, count: 40, speed: 7, speedVar: 0.7, spread: 0.5, size: 0.2, life: 5, lifeVar: 0.2, palette: CONFETTI, colorVar: 0.08, shape: [1, 0.06, 0.8], spin: 9, jitter: 1.2 });
kind('pickupBurst',
  { sprite: T_SPARKLE, count: 16, ring: true, tilt: 0.18, speed: 5.5, speedVar: 0.25, size: 0.3, life: 0.5, lifeVar: 0.3, color: PALETTE.crate, colorVar: 0, jitter: 0.1, lift: 0.2 },
  { sprite: T_SPARKLE, count: 8, speed: 4.5, spread: 0.3, size: 0.24, life: 0.6, lifeVar: 0.3, color: PALETTE.crate, colorVar: 0, jitter: 0.2, lift: 0.2 },
  { sprite: T_FLASH, count: 1, fixedCount: true, size: 2.4, sizeVar: 0, life: 0.2, lifeVar: 0, color: PALETTE.crate, colorVar: 0, lift: 0.4, alpha: 0.5, flash: true });

/** Every kind fx.emit understands, in the order of docs/ARCHITECTURE.md. */
export const FX_KINDS = Object.freeze(Object.keys(KINDS));

/**
 * The defaults of each kind's leading part, for documentation and tests:
 * { count, life, size, speed, spread, pool: 'alpha' | 'additive' | 'chunks', parts }.
 */
export const FX_DEFAULTS = Object.freeze(Object.fromEntries(FX_KINDS.map((name) => {
  const parts = KINDS[name].parts;
  const p = parts[0];
  const pool = p.chunk >= 0 ? 'chunks' : SP_POOL[p.sprite] === ADDITIVE ? 'additive' : 'alpha';
  return [name, Object.freeze({ count: p.count, life: p.life, size: p.size, speed: p.speed, spread: p.spread, pool, parts: parts.length })];
})));

// Scratch slots for the emit call in progress: where it is, and the caller's opts (NaN = not given).
const O_X = 0, O_Y = 1, O_Z = 2;
const O_COUNT = 3, O_SPEED = 4, O_SPREAD = 5, O_SIZE = 6, O_LIFE = 7;
const O_DX = 8, O_DY = 9, O_DZ = 10, O_HAS_DIR = 11;
const O_R = 12, O_G = 13, O_B = 14, O_HAS_COLOR = 15;
const O_VX = 16, O_VY = 17, O_VZ = 18;
const O_SLOTS = 19;

// The random numbers one spawned member draws on (see roll()).
const R_AIM = 0, R_TURN = 1, R_SPEED = 2;           // direction off / around the aim axis, speed
const R_JX = 3, R_JY = 4, R_JZ = 5;                 // spawn scatter
const R_SIZE = 6, R_LIFE = 7, R_BRIGHT = 8, R_PICK = 9, R_DELAY = 10, R_PHASE = 11;
const R_Q1 = 12, R_Q2 = 13, R_Q3 = 14;              // chunk orientation
const R_AXIS = 15, R_AXIS_TURN = 16, R_SPIN = 17;   // chunk tumble
const R_SX = 18, R_SY = 19, R_SZ = 20;              // chunk proportions
const R_SLOTS = 21;

// Per-strip skid state.
const K_X = 0, K_Y = 1, K_Z = 2;                    // last accepted point
const K_W = 3, K_A = 4;                             // its width and alpha
const K_LX = 5, K_LZ = 6, K_RX = 7, K_RZ = 8;       // the edge laid down there (left and right vertex)
const K_DX = 9, K_DZ = 10;                          // heading of the quad that ended there
const KS = 11;

const finiteOr = (v, fallback) => (typeof v === 'number' && v > -Infinity && v < Infinity ? v : fallback);
const wholeOr = (v, fallback) => (typeof v === 'number' && v >= 0 && v < Infinity ? Math.floor(v) : fallback);

/**
 * Create the effects simulation.
 *
 * @param {object} [options]
 * @param {number} [options.maxParticles=3000]  sprite capacity, split about 70 / 30 between the alpha and additive pools
 * @param {number} [options.maxChunks=400]      debris chunk capacity
 * @param {boolean} [options.reducedMotion=false]  no camera shake, dimmer flashes (also settable later: fx.reducedMotion)
 * @param {number} [options.maxSkidQuads=700]   size of the skid-mark ring buffer
 * @param {number} [options.seed]               seed of the cosmetic random generator
 * @param {number[]} [options.wind]             [x, z] breeze in m/s that carries smoke and dust
 * @param {number[]} [options.skidDark]         [r, g, b] of a mark laid with alpha 1
 * @param {number[]} [options.skidLight]        [r, g, b] a mark tends to as alpha goes to 0
 * @returns {object} fx:
 *   emit(kind, x, y, z, opts)   spawn a burst. kind: one of FX_KINDS (anything else is ignored).
 *        opts (all optional): count (may be fractional: the fraction is the chance of one more),
 *        dirX / dirY / dirZ (aim; default straight up), speed (m/s), spread (0 jet .. 1 sphere),
 *        color ([r, g, b], '#rrggbb' or 0xRRGGBB), size (sprite diameter / chunk longest edge, m), life (s),
 *        vx / vy / vz (velocity every member inherits, e.g. the car's).
 *   step(dt, world)             integrate and refill the outputs. world may be null (ground at y = 0).
 *   alphaData, alphaCount, additiveData, additiveCount     sprites to draw, PARTICLE_FLOATS each, oldest first
 *   chunks { matrices, colors, count, capacity }           column-major model matrices of unit cubes (centred, side 1) + rgba
 *   skid { add(key, x, y, z, width, alpha), end(key), mesh, version, capacity, count, head, dark, light }
 *   shake(amount), shakeX, shakeY, shakeRoll, trauma       camera shake
 *   clear()                     empty everything and rewind the random generator
 *   reducedMotion, wind, time, alphaCapacity, additiveCapacity
 */
export function createFx({
  maxParticles = 3000,
  maxChunks = 400,
  reducedMotion = false,
  maxSkidQuads = SKID_QUADS,
  seed = DEFAULT_SEED,
  wind = DEFAULT_WIND,
  skidDark = SKID_DARK,
  skidLight = SKID_LIGHT,
} = {}) {
  const total = wholeOr(maxParticles, 3000);
  const alphaCap = Math.round(total * ALPHA_SHARE);
  const additiveCap = total - alphaCap;
  const chunkCap = wholeOr(maxChunks, 400);
  const quadCap = Math.min(SKID_MAX_QUADS, Math.max(1, wholeOr(maxSkidQuads, SKID_QUADS)));

  const makePool = (cap) => ({
    cap,
    state: new Float32Array(cap * PS),
    out: new Float32Array(cap * PARTICLE_FLOATS),
    start: 0,   // ring slot of the oldest sprite
    count: 0,   // sprites in the ring, the ones still waiting for a delayed start included
  });
  const alpha = makePool(alphaCap);
  const additive = makePool(additiveCap);

  const chunkState = new Float32Array(chunkCap * CS);
  const ring = { start: 0, count: 0 };
  const chunks = {
    matrices: new Float32Array(16 * chunkCap),
    colors: new Float32Array(4 * chunkCap),
    count: 0,
    capacity: chunkCap,
  };

  // Scratch. Numbers that travel between the functions below go through these typed
  // arrays rather than through arguments, return values or captured variables: some
  // engines box a float (a heap allocation) every time it crosses a call boundary.
  const O = new Float64Array(O_SLOTS);            // the emit call in progress
  const RND = new Float64Array(R_SLOTS);          // the current batch of random numbers
  const rngState = new Uint32Array(1);            // generator state
  const clock = new Float64Array(1);              // dt of the step in progress
  const N = [0, 1, 0];                            // ground normal under a bouncing chunk
  const spriteKeep = new Float64Array(SP_N);      // exp(-drag * dt) per behaviour, for the current dt
  const chunkKeep = new Float64Array(CH_N);
  let keepDt = -1;
  let tick = 0;
  rngState[0] = seed;

  const breeze = new Float64Array(2);
  breeze[0] = finiteOr(wind && wind[0], DEFAULT_WIND[0]);
  breeze[1] = finiteOr(wind && wind[1], DEFAULT_WIND[1]);

  /** Refill RND with fresh numbers in [0, 1) - one call serves a whole spawned member. */
  function roll() {
    let s = rngState[0] | 0;
    for (let i = 0; i < R_SLOTS; i++) {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      RND[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    rngState[0] = s;
  }

  // ---------------------------------------------------------------- emit
  /** Copy the caller's opts into O, validated: bad or missing numbers become "not given". */
  function readOpts(o) {
    O[O_COUNT] = NaN; O[O_SPEED] = NaN; O[O_SPREAD] = NaN; O[O_SIZE] = NaN; O[O_LIFE] = NaN;
    O[O_HAS_DIR] = 0; O[O_HAS_COLOR] = 0;
    O[O_VX] = 0; O[O_VY] = 0; O[O_VZ] = 0;
    if (o === undefined || o === null || typeof o !== 'object') return;

    let v = o.count;
    if (typeof v === 'number' && v >= 0) O[O_COUNT] = v;
    v = o.speed;
    if (typeof v === 'number' && v > -1e3 && v < 1e3) O[O_SPEED] = v;
    v = o.spread;
    if (typeof v === 'number' && v === v) O[O_SPREAD] = v < 0 ? 0 : v > 1 ? 1 : v;
    v = o.size;
    if (typeof v === 'number' && v > 0 && v < 1e3) O[O_SIZE] = v;
    v = o.life;
    if (typeof v === 'number' && v > 0 && v < 1e3) O[O_LIFE] = v;

    let dx = o.dirX, dy = o.dirY, dz = o.dirZ;
    if (!(typeof dx === 'number' && dx > -1e9 && dx < 1e9)) dx = 0;
    if (!(typeof dy === 'number' && dy > -1e9 && dy < 1e9)) dy = 0;
    if (!(typeof dz === 'number' && dz > -1e9 && dz < 1e9)) dz = 0;
    const dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dl > 1e-6) {
      O[O_DX] = dx / dl; O[O_DY] = dy / dl; O[O_DZ] = dz / dl;
      O[O_HAS_DIR] = 1;
    }
    v = o.vx;
    if (typeof v === 'number' && v > -1e4 && v < 1e4) O[O_VX] = v;
    v = o.vy;
    if (typeof v === 'number' && v > -1e4 && v < 1e4) O[O_VY] = v;
    v = o.vz;
    if (typeof v === 'number' && v > -1e4 && v < 1e4) O[O_VZ] = v;

    let c = o.color;
    if (c === undefined || c === null) return;
    let r, g, b;
    if (typeof c === 'number') {
      r = ((c >> 16) & 255) / 255; g = ((c >> 8) & 255) / 255; b = (c & 255) / 255;
    } else {
      if (typeof c === 'string') c = toRgb(c);   // parsed once per distinct string, then cached
      r = +c[0]; g = +c[1]; b = +c[2];
    }
    if (r >= 0 && g >= 0 && b >= 0) {            // NaN fails all three
      O[O_R] = r > 1 ? 1 : r; O[O_G] = g > 1 ? 1 : g; O[O_B] = b > 1 ? 1 : b;
      O[O_HAS_COLOR] = 1;
    }
  }

  /** Spawn one part of a kind at the position and with the opts held in O. */
  function emitPart(p, primary) {
    // ---- how many
    let c = p.count;
    const oc = O[O_COUNT];
    if (oc === oc) c = p.fixedCount ? (oc > 0 ? c : 0) : (c * oc) / primary.count;
    c = Math.min(c, MAX_BURST);
    let n = Math.floor(c);
    if (c > n) {
      roll();
      if (RND[0] < c - n) n++;
    }
    if (n <= 0) return;

    // ---- the caller's numbers, as ratios of the leading part so a composite scales as one
    const os = O[O_SIZE], ol = O[O_LIFE], ov = O[O_SPEED], op = O[O_SPREAD];
    const sizeK = os === os ? os / primary.size : 1;
    const size = p.size * sizeK;
    const life = p.life * (ol === ol ? ol / primary.life : 1);
    const speed = p.speed * (ov === ov ? ov / primary.speed : 1);
    const cosMax = Math.cos((op === op ? op : p.spread) * Math.PI);
    const jitter = p.jitter * sizeK;
    const twin = p.twin * sizeK;
    const inherit = p.inherit;
    const ivx = O[O_VX] * inherit, ivy = O[O_VY] * inherit, ivz = O[O_VZ] * inherit;
    const back = clock[0] * p.attach;   // one step for an attached part, nothing otherwise
    const x = O[O_X] - ivx * back, z = O[O_Z] - ivz * back;
    const baseY = O[O_Y] - ivy * back + p.lift * sizeK + p.sit * size;

    let r = p.r, g = p.g, b = p.b;
    let palette = p.palette;
    if (O[O_HAS_COLOR] === 1 && p.tintable) { r = O[O_R]; g = O[O_G]; b = O[O_B]; palette = null; }

    // ---- aim axis d and two axes a, b across it
    let dx = 0, dy = 1, dz = 0;
    if (O[O_HAS_DIR] === 1) { dx = O[O_DX]; dy = O[O_DY]; dz = O[O_DZ]; }
    let ax, ay, az;
    if (dy > -0.9 && dy < 0.9) { ax = dz; ay = 0; az = -dx; } else { ax = 0; ay = -dz; az = dy; }
    const al = 1 / Math.sqrt(ax * ax + ay * ay + az * az);
    ax *= al; ay *= al; az *= al;
    const bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax;

    const calm = p.flash && fx.reducedMotion;
    const type = p.sprite;
    const isChunk = p.chunk >= 0;
    if (isChunk && chunkCap === 0) return;
    const P = !isChunk && SP_POOL[type] === ADDITIVE ? additive : alpha;
    if (!isChunk && P.cap === 0) return;
    const opacity = isChunk ? 1 : SP_ALPHA[type] * p.alpha * (calm ? CALM_FLASH_ALPHA : 1);
    const sizeCalm = calm ? CALM_FLASH_SIZE : 1;
    const trail = p.trail;

    for (let i = 0; i < n; i++) {
      roll();
      // direction: cos of the angle off the aim axis, and the angle around it
      let ca, phi;
      if (p.ring) {
        ca = p.tilt + (RND[R_AIM] - 0.5) * 0.2;
        phi = ((i + RND[R_TURN] * 0.6) / n) * TAU;
      } else {
        ca = 1 - RND[R_AIM] * (1 - cosMax);
        phi = RND[R_TURN] * TAU;
      }
      const sa = Math.sqrt(ca < 1 ? 1 - ca * ca : 0);
      const ua = Math.cos(phi) * sa, ub = Math.sin(phi) * sa;
      const sp = speed * (1 - p.speedVar * RND[R_SPEED]);
      let vx = (dx * ca + ax * ua + bx * ub) * sp;
      let vy = (dy * ca + ay * ua + by * ub) * sp;
      let vz = (dz * ca + az * ua + bz * ub) * sp;
      if (p.keepUp && vy < 0) vy *= -0.4;
      vx += ivx; vy += ivy; vz += ivz;

      // odd and even members to opposite sides of the aim axis (twin = 0: no offset at all)
      const side = twin * ((i & 1) * 2 - 1);
      const px = x + (RND[R_JX] * 2 - 1) * jitter + ax * side;
      const py = baseY + RND[R_JY] * jitter * 0.5 + ay * side;
      const pz = z + (RND[R_JZ] * 2 - 1) * jitter + az * side;
      const big = size * (1 - p.sizeVar * RND[R_SIZE]);
      const lf = life * (1 - p.lifeVar * RND[R_LIFE]);
      const bright = 1 - p.colorVar * RND[R_BRIGHT];
      let cr = r, cg = g, cb = b;
      if (palette !== null) {
        const k = Math.floor(RND[R_PICK] * (palette.length / 3)) * 3;
        cr = palette[k]; cg = palette[k + 1]; cb = palette[k + 2];
      }
      cr *= bright; cg *= bright; cb *= bright;

      if (!isChunk) {
        const delay = p.delay0 + (p.delay1 - p.delay0) * RND[R_DELAY];
        const cap = P.cap, S = P.state;
        // k = 0 is the sprite itself. A streak (k > 0) is the same shot fired again a few
        // milliseconds later: it retraces the head's exact path, bounce included, so the
        // points stay in line.
        for (let k = 0; k <= trail; k++) {
          if (P.count === cap) {            // full: the oldest sprite makes room
            if (++P.start === cap) P.start = 0;
            P.count--;
          }
          let slot = P.start + P.count;
          if (slot >= cap) slot -= cap;
          P.count++;
          const o = slot * PS;
          const f = k === 0 ? 1 : 1 - k / (trail + 1.5);
          let phase = RND[R_PHASE] + k * 0.37;
          if (phase >= 1) phase -= 1;
          S[o + P_X] = px; S[o + P_Y] = py; S[o + P_Z] = pz;
          S[o + P_VX] = vx; S[o + P_VY] = vy; S[o + P_VZ] = vz;
          S[o + P_AGE] = -(delay + k * TRAIL_LAG);
          S[o + P_LIFE] = Math.max(lf, MIN_LIFE);
          S[o + P_SIZE] = k === 0 ? big * sizeCalm : big * (0.55 + 0.45 * f);
          S[o + P_R] = cr; S[o + P_G] = cg; S[o + P_B] = cb;
          S[o + P_ALPHA] = opacity * f;
          S[o + P_TYPE] = type;
          S[o + P_FLAG] = 0;
          S[o + P_PHASE] = phase;
          S[o + P_GROUND] = NaN;
        }
        continue;
      }

      // ---- a chunk: a small box with a random pose and tumble
      if (ring.count === chunkCap) {
        if (++ring.start === chunkCap) ring.start = 0;
        ring.count--;
      }
      let slot = ring.start + ring.count;
      if (slot >= chunkCap) slot -= chunkCap;
      ring.count++;
      const S = chunkState, o = slot * CS;
      S[o + C_X] = px; S[o + C_Y] = py; S[o + C_Z] = pz;
      S[o + C_VX] = vx; S[o + C_VY] = vy; S[o + C_VZ] = vz;
      const u1 = RND[R_Q1], a2 = RND[R_Q2] * TAU, a3 = RND[R_Q3] * TAU;   // uniformly random orientation
      const s1 = Math.sqrt(1 - u1), s2 = Math.sqrt(u1);
      S[o + C_QX] = s1 * Math.sin(a2); S[o + C_QY] = s1 * Math.cos(a2);
      S[o + C_QZ] = s2 * Math.sin(a3); S[o + C_QW] = s2 * Math.cos(a3);
      const zc = RND[R_AXIS] * 2 - 1, zs = Math.sqrt(1 - zc * zc), za = RND[R_AXIS_TURN] * TAU;   // random spin axis
      const spin = p.spin * (0.4 + 0.6 * RND[R_SPIN]);
      S[o + C_WX] = zs * Math.cos(za) * spin; S[o + C_WY] = zc * spin; S[o + C_WZ] = zs * Math.sin(za) * spin;
      S[o + C_HX] = 0.5 * big * p.shapeX * (0.8 + 0.4 * RND[R_SX]);
      S[o + C_HY] = 0.5 * big * p.shapeY * (0.8 + 0.4 * RND[R_SY]);
      S[o + C_HZ] = 0.5 * big * p.shapeZ * (0.8 + 0.4 * RND[R_SZ]);
      S[o + C_R] = cr; S[o + C_G] = cg; S[o + C_B] = cb;
      S[o + C_AGE] = 0;
      S[o + C_LIFE] = Math.max(lf, CHUNK_FADE);
      S[o + C_TYPE] = p.chunk;
      S[o + C_MODE] = FLYING;
      S[o + C_GROUND] = NaN;
      S[o + C_PHASE] = RND[R_PHASE];
    }
  }

  function emit(kind, x, y, z, opts) {
    const def = KINDS[kind];
    if (def === undefined) return;
    if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z))) return;
    O[O_X] = x; O[O_Y] = y; O[O_Z] = z;
    readOpts(opts);
    const parts = def.parts;
    const primary = parts[0];
    for (let i = 0; i < parts.length; i++) emitPart(parts[i], primary);
  }

  // ---------------------------------------------------------------- step: sprites
  /** Integrate one pool, drop the expired, close the gaps, refill its output. Returns the number drawn. */
  function stepSprites(P, world) {
    const S = P.state, out = P.out, cap = P.cap, n = P.count;
    const dt = clock[0];
    const windX = breeze[0], windZ = breeze[1];
    const sampleMask = GROUND_EVERY - 1;
    let src = P.start, dst = P.start, kept = 0, shown = 0;
    for (let i = 0; i < n; i++) {
      const o = src * PS;
      if (++src === cap) src = 0;

      let age = S[o + P_AGE];
      let life = S[o + P_LIFE];
      // h = the part of this step the sprite is alive for: a delayed one is born mid-step
      // (h < 0 while it still waits).
      let h = dt;
      if (age < 0) { age += dt; h = age; } else age += dt;
      if (age >= life) continue;

      const t = S[o + P_TYPE];
      let px = S[o + P_X], py = S[o + P_Y], pz = S[o + P_Z];
      let vx = S[o + P_VX], vy = S[o + P_VY], vz = S[o + P_VZ];
      const size0 = S[o + P_SIZE];
      const r0 = S[o + P_R], g0 = S[o + P_G], b0 = S[o + P_B], a0 = S[o + P_ALPHA];
      const phase = S[o + P_PHASE];
      let flag = S[o + P_FLAG];
      let gy = S[o + P_GROUND];

      if (h > 0 && flag !== AT_REST) {
        const keep = h === dt ? spriteKeep[t] : Math.max(0, 1 - SP_DRAG[t] * h);
        const carry = SP_WIND[t];
        const ax = windX * carry, az = windZ * carry;
        vx = ax + (vx - ax) * keep;
        vy = vy * keep - SP_GRAV[t] * h;
        vz = az + (vz - az) * keep;
        const wobble = SP_WOBBLE[t];
        if (wobble !== 0) {
          const ph = phase * TAU + age * WOBBLE_RATE;
          vx += Math.sin(ph) * wobble * h;
          vz += Math.cos(ph * 1.3) * wobble * h;
        }
        px += vx * h; py += vy * h; pz += vz * h;

        const mode = SP_GROUND[t];
        if (mode !== G_NONE && vy < 0) {
          // The ground height is remembered per sprite and only re-sampled now and then
          // while it is well above it: sprites are short-lived and barely travel, and
          // heightAt may not be cheap.
          const reach = size0 * SP_CONTACT[t];
          if (gy !== gy || py < gy + reach + NEAR_GROUND_SPRITE || ((tick + Math.floor(phase * GROUND_EVERY)) & sampleMask) === 0) {
            gy = world === null ? 0 : +world.heightAt(px, pz);
            if (!(gy > -1e6 && gy < 1e6)) gy = 0;
          }
          if (py < gy + reach) {
            py = gy + reach;
            if (mode === G_BOUNCE && flag === 0) {
              vy *= -SPARK_BOUNCE; vx *= SPARK_SKID; vz *= SPARK_SKID;
              flag = 1;
            } else {
              vx = 0; vy = 0; vz = 0;
              flag = AT_REST;
              if (mode !== G_SETTLE && life > age + SPLAT_FADE) life = age + SPLAT_FADE;
            }
          }
        }
      }

      const d = dst * PS;
      if (++dst === cap) dst = 0;
      kept++;
      S[d + P_X] = px; S[d + P_Y] = py; S[d + P_Z] = pz;
      S[d + P_VX] = vx; S[d + P_VY] = vy; S[d + P_VZ] = vz;
      S[d + P_AGE] = age;
      S[d + P_LIFE] = life;
      S[d + P_FLAG] = flag;
      S[d + P_GROUND] = gy;
      if (d !== o) {
        S[d + P_SIZE] = size0;
        S[d + P_R] = r0; S[d + P_G] = g0; S[d + P_B] = b0;
        S[d + P_ALPHA] = a0;
        S[d + P_TYPE] = t;
        S[d + P_PHASE] = phase;
      }
      if (h < 0) continue;   // alive, but its delayed start has not come yet: nothing to draw

      // ---- appearance over life
      const u = age / life;
      const e = SP_EASE[t] === 1 ? u * (2 - u) : u;
      let a = a0;
      const fadeIn = SP_FADE_IN[t];
      if (u < fadeIn) a *= u / fadeIn;
      if (u > SP_FADE_OUT[t]) {
        const f = (1 - u) * SP_FADE_OUT_K[t];
        a *= SP_SOFT[t] === 1 ? f * f : f;
      }
      const twinkle = SP_TWINKLE[t];
      if (twinkle !== 0) a *= 1 - twinkle * (0.5 + 0.5 * Math.sin(age * TWINKLE_RATE + phase * TAU));
      const r = r0 * (1 + SP_TINT_R[t] * u);
      const g = g0 * (1 + SP_TINT_G[t] * u);
      const b = b0 * (1 + SP_TINT_B[t] * u);

      const j = shown * PARTICLE_FLOATS;
      shown++;
      out[j] = px; out[j + 1] = py; out[j + 2] = pz;
      out[j + 3] = size0 * (SP_GROW0[t] + SP_GROWD[t] * e);
      out[j + 4] = r < 1 ? r : 1;
      out[j + 5] = g < 1 ? g : 1;
      out[j + 6] = b < 1 ? b : 1;
      out[j + 7] = a < 1 ? (a > 0 ? a : 0) : 1;
    }
    P.count = kept;
    return shown;
  }

  // ---------------------------------------------------------------- step: chunks
  /**
   * Chunks are boxes. In the air they fall and tumble; touching down they bounce off the
   * ground normal; once the rebound is too weak they slide with Coulomb friction while
   * toppling onto their broadest face, then sleep.
   * The contact height is exact for the pose (the box's reach along world Y), so a
   * resting chunk neither floats nor sinks whichever way up it is.
   */
  function stepChunks(world, hasNormal) {
    const S = chunkState, M = chunks.matrices, C = chunks.colors, cap = chunkCap, n = ring.count;
    const dt = clock[0];
    // The topple is first order; cap its gain so one long step cannot overshoot the flat pose.
    const settle = Math.min(SETTLE_RATE, 0.5 / dt);
    const yawKeep = Math.exp(-YAW_KEEP * dt);
    const sampleMask = GROUND_EVERY_CHUNK - 1;
    let src = ring.start, dst = ring.start, kept = 0;
    for (let i = 0; i < n; i++) {
      const o = src * CS;
      if (++src === cap) src = 0;
      const age = S[o + C_AGE] + dt;
      const life = S[o + C_LIFE];
      if (age >= life) continue;

      const t = S[o + C_TYPE];
      let px = S[o + C_X], py = S[o + C_Y], pz = S[o + C_Z];
      let vx = S[o + C_VX], vy = S[o + C_VY], vz = S[o + C_VZ];
      let qx = S[o + C_QX], qy = S[o + C_QY], qz = S[o + C_QZ], qw = S[o + C_QW];
      let wx = S[o + C_WX], wy = S[o + C_WY], wz = S[o + C_WZ];
      const hx = S[o + C_HX], hy = S[o + C_HY], hz = S[o + C_HZ];
      const cr = S[o + C_R], cg = S[o + C_G], cb = S[o + C_B];
      let mode = S[o + C_MODE];
      let gy = S[o + C_GROUND];
      let phase = S[o + C_PHASE];

      if (mode !== ASLEEP) {
        if (mode === FLYING) {
          const keep = chunkKeep[t];
          vx *= keep; vz *= keep;
          vy = vy * keep - CH_GRAV[t] * dt;
          const flutter = CH_FLUTTER[t];
          if (flutter !== 0) {
            const ph = phase * TAU + age * WOBBLE_RATE;
            vx += Math.sin(ph) * flutter * dt;
            vz += Math.cos(ph * 1.3) * flutter * dt;
          }
          py += vy * dt;
        }
        px += vx * dt; pz += vz * dt;
        // advance the orientation by the world-space angular velocity
        const ax = wx * dt * 0.5, ay = wy * dt * 0.5, az = wz * dt * 0.5;
        const nx = qx + ax * qw + ay * qz - az * qy;
        const ny = qy - ax * qz + ay * qw + az * qx;
        const nz = qz + ax * qy - ay * qx + az * qw;
        const nw = qw - ax * qx - ay * qy - az * qz;
        const nl = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
        qx = nx * nl; qy = ny * nl; qz = nz * nl; qw = nw * nl;
      }

      // rotation matrix: its columns are the box's own axes in world space
      const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
      const xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2;
      const sx = qw * x2, sy = qw * y2, sz = qw * z2;
      const m0 = 1 - (yy + zz), m1 = xy + sz, m2 = xz - sy;
      const m4 = xy - sz, m5 = 1 - (xx + zz), m6 = yz + sx;
      const m8 = xz + sy, m9 = yz - sx, m10 = 1 - (xx + yy);
      // how far the box reaches below (and above) its centre in this pose
      const reach = Math.abs(m1) * hx + Math.abs(m5) * hy + Math.abs(m9) * hz;

      if (mode === FLYING) {
        if (gy !== gy || py - reach < gy + NEAR_GROUND + Math.abs(vy) * dt * 2 || ((tick + Math.floor(phase * GROUND_EVERY_CHUNK)) & sampleMask) === 0) {
          gy = world === null ? 0 : +world.heightAt(px, pz);
          if (!(gy > -1e6 && gy < 1e6)) gy = 0;
        }
        if (py - reach < gy) {
          py = gy + reach;
          let nx = 0, ny = 1, nz = 0;
          if (hasNormal) {
            world.normalAt(px, pz, N);
            // anything but a sane, upward-facing unit vector is treated as flat ground
            if (N[1] > 0.3 && N[1] <= 1.001 && N[0] > -1 && N[0] < 1 && N[2] > -1 && N[2] < 1) { nx = N[0]; ny = N[1]; nz = N[2]; }
          }
          const vn = vx * nx + vy * ny + vz * nz;
          if (vn < 0) {
            const tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz;   // sliding part of the velocity
            const up = -vn * CH_BOUNCE[t];
            if (up < REST_SPEED) {
              // too weak to bounce again: it stays down and slides on
              mode = SLIDING;
              vx = tx; vy = 0; vz = tz;
            } else {
              const keep = CH_KEEP[t];
              vx = tx * keep + nx * up; vy = ty * keep + ny * up; vz = tz * keep + nz * up;
              // the hit turns part of the slide into roll and knocks the tumble about
              phase = phase * 9.37 + 0.613;
              phase -= Math.floor(phase);
              const inv = 1 / Math.max(reach, MIN_ROLL_RADIUS);
              const roll = CH_ROLL[t] * 0.6;
              const kick = -vn * 3 * (phase - 0.5);
              wx = wx * 0.5 + tz * inv * roll + kick;
              wy = wy * 0.6 + kick * 0.5;
              wz = wz * 0.5 - tx * inv * roll - kick * 0.7;
            }
          }
        }
      } else if (mode === SLIDING) {
        if (vx !== 0 || vz !== 0) {   // once it has stopped it only topples on the spot: same ground
          gy = world === null ? 0 : +world.heightAt(px, pz);
          if (!(gy > -1e6 && gy < 1e6)) gy = 0;
        }
        if (py - reach > gy + DROP_OFF) {
          mode = FLYING;   // slid off an edge
        } else {
          py = gy + reach;
          const speed = Math.sqrt(vx * vx + vz * vz);
          const lose = CH_MU[t] * GRAVITY * dt;
          let roll = 0;
          if (speed <= lose) {
            vx = 0; vz = 0;
          } else {
            const f = (speed - lose) / speed;
            vx *= f; vz *= f;
            roll = CH_ROLL[t] * (speed < ROLL_FULL ? speed / ROLL_FULL : 1);
          }
          // Topple: turn the box until its thinnest axis e stands upright, i.e. until it lies
          // on its broadest face - a plate never ends balanced on an edge, a stick never on
          // its end. Turning about e x Y does that, and the rate dies away as it gets there.
          let ex, ez, lean;
          if (hx <= hy && hx <= hz) { ex = m0; lean = m1; ez = m2; } else if (hy <= hz) { ex = m4; lean = m5; ez = m6; } else { ex = m8; lean = m9; ez = m10; }
          const gain = lean >= 0 ? settle : -settle;
          const tx = -ez * gain, tz = ex * gain;
          const inv = 1 / Math.max(reach, MIN_ROLL_RADIUS);
          wx = tx * (1 - roll) + vz * inv * roll;
          wz = tz * (1 - roll) - vx * inv * roll;
          wy *= yawKeep;
          if (vx === 0 && vz === 0 && tx * tx + tz * tz < SLEEP_SPIN * SLEEP_SPIN && wy * wy < SLEEP_SPIN * SLEEP_SPIN) {
            mode = ASLEEP;
            wx = 0; wy = 0; wz = 0;
          }
        }
      }
      if (mode !== ASLEEP) {
        const w2 = wx * wx + wy * wy + wz * wz;
        if (w2 > MAX_SPIN * MAX_SPIN) {
          const k = MAX_SPIN / Math.sqrt(w2);
          wx *= k; wy *= k; wz *= k;
        }
      }

      const d = dst * CS;
      if (++dst === cap) dst = 0;
      S[d + C_X] = px; S[d + C_Y] = py; S[d + C_Z] = pz;
      S[d + C_VX] = vx; S[d + C_VY] = vy; S[d + C_VZ] = vz;
      S[d + C_QX] = qx; S[d + C_QY] = qy; S[d + C_QZ] = qz; S[d + C_QW] = qw;
      S[d + C_WX] = wx; S[d + C_WY] = wy; S[d + C_WZ] = wz;
      S[d + C_AGE] = age;
      S[d + C_MODE] = mode;
      S[d + C_GROUND] = gy;
      S[d + C_PHASE] = phase;
      if (d !== o) {
        S[d + C_HX] = hx; S[d + C_HY] = hy; S[d + C_HZ] = hz;
        S[d + C_R] = cr; S[d + C_G] = cg; S[d + C_B] = cb;
        S[d + C_LIFE] = life;
        S[d + C_TYPE] = t;
      }

      // ---- instance: rotation * size, fading out over the last half second. It shrinks
      // as it fades, so it leaves tidily even if the renderer ignores instance alpha.
      const left = life - age;
      const fade = left < CHUNK_FADE ? left / CHUNK_FADE : 1;
      const k = fade * (2 - fade);
      const kx = 2 * hx * k, ky = 2 * hy * k, kz = 2 * hz * k;
      const j = kept * 16;
      M[j] = m0 * kx; M[j + 1] = m1 * kx; M[j + 2] = m2 * kx; M[j + 3] = 0;
      M[j + 4] = m4 * ky; M[j + 5] = m5 * ky; M[j + 6] = m6 * ky; M[j + 7] = 0;
      M[j + 8] = m8 * kz; M[j + 9] = m9 * kz; M[j + 10] = m10 * kz; M[j + 11] = 0;
      M[j + 12] = px;
      M[j + 13] = mode === FLYING ? py : py - reach * (1 - k);   // on the ground it shrinks toward the ground
      M[j + 14] = pz;
      M[j + 15] = 1;
      const q = kept * 4;
      C[q] = cr; C[q + 1] = cg; C[q + 2] = cb; C[q + 3] = fade;
      kept++;
    }
    ring.count = kept;
    chunks.count = kept;
  }

  // ---------------------------------------------------------------- step
  function step(dt, world) {
    if (!(dt > 0)) return;
    if (dt > MAX_DT) dt = MAX_DT;
    const land = world !== null && world !== undefined && typeof world.heightAt === 'function' ? world : null;
    const hasNormal = land !== null && typeof land.normalAt === 'function';
    tick = (tick + 1) & 0xffffff;
    clock[0] = dt;
    fx.time += dt;
    if (dt !== keepDt) {
      for (let i = 0; i < SP_N; i++) spriteKeep[i] = Math.exp(-SP_DRAG[i] * dt);
      for (let i = 0; i < CH_N; i++) chunkKeep[i] = Math.exp(-CH_DRAG[i] * dt);
      keepDt = dt;
    }

    fx.alphaCount = stepSprites(alpha, land);
    fx.additiveCount = stepSprites(additive, land);
    stepChunks(land, hasNormal);

    // ---- camera shake: trauma decays linearly; the offsets are smooth noise scaled by its square
    let trauma = fx.trauma;
    if (trauma > 0) {
      trauma -= SHAKE_DECAY * dt;
      if (!(trauma > 0)) trauma = 0;
      fx.trauma = trauma;
    }
    if (trauma > 0 && !fx.reducedMotion) {
      // Three strands of 1D value noise (random lattice values, smoothstep in between),
      // written out here rather than called so no float crosses a call boundary.
      const strength = trauma * trauma;
      for (let k = 0; k < 3; k++) {
        const t = fx.time * SHAKE_HZ * (1 + k * 0.13) + k * 40.5;
        const cell = Math.floor(t);
        const f = t - cell;
        let h = Math.imul((cell | 0) + k * 7919, 0x27d4eb2d);
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
        const a = ((h ^ (h >>> 13)) >>> 0) / 4294967296;
        h = Math.imul((cell | 0) + 1 + k * 7919, 0x27d4eb2d);
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
        const b = ((h ^ (h >>> 13)) >>> 0) / 4294967296;
        const v = (a + (b - a) * f * f * (3 - 2 * f)) * 2 - 1;   // -1..1
        if (k === 0) fx.shakeX = SHAKE_X * strength * v;
        else if (k === 1) fx.shakeY = SHAKE_Y * strength * v;
        else fx.shakeRoll = SHAKE_ROLL * strength * v;
      }
    } else {
      fx.shakeX = 0; fx.shakeY = 0; fx.shakeRoll = 0;
    }
  }

  function shake(amount) {
    if (!(amount > 0)) return;
    const t = fx.trauma + amount;
    fx.trauma = t < 1 ? t : 1;
  }

  // ---------------------------------------------------------------- skid marks
  const skidMesh = {
    positions: new Float32Array(quadCap * 12),
    normals: new Float32Array(quadCap * 12),
    colors: new Float32Array(quadCap * 12),
    indices: quadCap * 4 > 65536 ? new Uint32Array(quadCap * 6) : new Uint16Array(quadCap * 6),
  };
  // Normals and indices never change: every quad owns four vertices, so overwriting an
  // old quad cannot disturb its neighbours, and an unused quad (all four vertices at the
  // origin) is degenerate and draws nothing.
  for (let q = 0; q < quadCap; q++) {
    const v = q * 4, e = q * 6;
    for (let k = 0; k < 4; k++) skidMesh.normals[(v + k) * 3 + 1] = 1;
    skidMesh.indices[e] = v; skidMesh.indices[e + 1] = v + 1; skidMesh.indices[e + 2] = v + 2;
    skidMesh.indices[e + 3] = v; skidMesh.indices[e + 4] = v + 2; skidMesh.indices[e + 5] = v + 3;
  }
  const tone = (c, fallback) => {
    const out = new Float32Array(3);
    for (let i = 0; i < 3; i++) {
      const v = finiteOr(c && c[i], fallback[i]);
      out[i] = v < 0 ? 0 : v > 1 ? 1 : v;
    }
    return out;
  };
  const skid = {
    add: skidAdd,
    end: skidEnd,
    mesh: skidMesh,
    version: 0,
    capacity: quadCap,
    count: 0,                             // quads in use
    head: 0,                              // the quad the next segment will be written to
    dark: tone(skidDark, SKID_DARK),      // colour of a mark laid with alpha 1
    light: tone(skidLight, SKID_LIGHT),   // colour a mark tends to as alpha goes to 0
  };

  const stripKey = new Array(SKID_STRIPS).fill(undefined);
  const stripOn = new Uint8Array(SKID_STRIPS);      // 1 = has a last point to continue from
  const stripEdge = new Uint8Array(SKID_STRIPS);    // 1 = has laid an edge there
  const stripTime = new Float64Array(SKID_STRIPS);  // fx.time of the last add
  const stripUsed = new Float64Array(SKID_STRIPS);  // order of last use, for recycling slots
  const stripData = new Float32Array(SKID_STRIPS * KS);
  let stripCount = 0;
  let stripClock = 0;

  /** Slot of the strip `key`, or -1. With `create`, an unknown key takes a free or the longest-idle slot. */
  function stripOf(key, create) {
    for (let i = 0; i < stripCount; i++) if (stripKey[i] === key) return i;
    if (!create) return -1;
    let s = 0;
    if (stripCount < SKID_STRIPS) {
      s = stripCount++;
    } else {
      for (let i = 1; i < SKID_STRIPS; i++) if (stripUsed[i] < stripUsed[s]) s = i;
    }
    stripKey[s] = key;
    stripOn[s] = 0;
    stripEdge[s] = 0;
    return s;
  }

  function skidEnd(key) {
    const s = stripOf(key, false);
    if (s >= 0) stripOn[s] = 0;
  }

  function skidAdd(key, x, y, z, width, alpha) {
    if (key !== key || !(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z))) return;
    const a = alpha === undefined ? 1 : alpha > 1 ? 1 : alpha;
    if (!(a > SKID_MIN_ALPHA)) { skidEnd(key); return; }   // too faint to leave rubber (NaN lands here too)
    const w = width > 0 && width < 10 ? width : SKID_WIDTH;

    const s = stripOf(key, true);
    const D = stripData, d = s * KS;
    const now = fx.time;
    // A strip nobody added to for a while is over, even if nobody said so.
    let fresh = stripOn[s] === 0 || now - stripTime[s] > SKID_TIMEOUT;
    stripTime[s] = now;
    stripUsed[s] = ++stripClock;

    const lx = D[d + K_X], ly = D[d + K_Y], lz = D[d + K_Z];
    const dx = x - lx, dy = y - ly, dz = z - lz;
    const flat = Math.sqrt(dx * dx + dz * dz);
    if (!fresh) {
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < SKID_MIN_STEP * SKID_MIN_STEP) return;
      // a jump, or a move with no heading to square an edge to, also starts a new strip here
      fresh = d2 > SKID_MAX_GAP * SKID_MAX_GAP || flat < 0.05;
    }
    if (fresh) {
      D[d + K_X] = x; D[d + K_Y] = y; D[d + K_Z] = z;
      D[d + K_W] = w; D[d + K_A] = a;
      stripOn[s] = 1;
      stripEdge[s] = 0;
      return;
    }

    const fwdX = dx / flat, fwdZ = dz / flat;
    const leftX = fwdZ, leftZ = -fwdX;       // +X is the left of something heading +Z
    const lift = SKID_LIFT + (s & 7) * SKID_LAYER;
    const y0 = ly + lift, y1 = y + lift;

    // Start edge: the one the previous quad ended on, so the strip is seamless - unless
    // the heading swung so far that reusing it would twist this quad into a bow tie.
    let l0x, l0z, r0x, r0z;
    if (stripEdge[s] === 1 && D[d + K_DX] * fwdX + D[d + K_DZ] * fwdZ > SKID_MIN_DOT) {
      l0x = D[d + K_LX]; l0z = D[d + K_LZ]; r0x = D[d + K_RX]; r0z = D[d + K_RZ];
    } else {
      const h0 = D[d + K_W] * 0.5;
      l0x = lx + leftX * h0; l0z = lz + leftZ * h0; r0x = lx - leftX * h0; r0z = lz - leftZ * h0;
    }
    const h1 = w * 0.5;

    // counter-clockwise seen from above: right-back, right-front, left-front, left-back
    const P = skidMesh.positions, C = skidMesh.colors;
    const v = skid.head * 12;
    P[v] = r0x; P[v + 1] = y0; P[v + 2] = r0z;
    P[v + 3] = x - leftX * h1; P[v + 4] = y1; P[v + 5] = z - leftZ * h1;
    P[v + 6] = x + leftX * h1; P[v + 7] = y1; P[v + 8] = z + leftZ * h1;
    P[v + 9] = l0x; P[v + 10] = y0; P[v + 11] = l0z;
    const a0 = D[d + K_A];
    for (let k = 0; k < 3; k++) {
      const light = skid.light[k], range = skid.dark[k] - light;
      const c0 = light + range * a0, c1 = light + range * a;
      C[v + k] = c0; C[v + 3 + k] = c1; C[v + 6 + k] = c1; C[v + 9 + k] = c0;
    }
    skid.head = skid.head + 1 === quadCap ? 0 : skid.head + 1;
    if (skid.count < quadCap) skid.count++;
    skid.version++;

    // The edge is remembered as the mesh holds it (rounded to float32), so the next quad
    // starts on exactly the same vertices.
    D[d + K_X] = x; D[d + K_Y] = y; D[d + K_Z] = z;
    D[d + K_W] = w; D[d + K_A] = a;
    D[d + K_LX] = P[v + 6]; D[d + K_LZ] = P[v + 8]; D[d + K_RX] = P[v + 3]; D[d + K_RZ] = P[v + 5];
    D[d + K_DX] = fwdX; D[d + K_DZ] = fwdZ;
    stripEdge[s] = 1;
  }

  // ---------------------------------------------------------------- clear
  function clear() {
    alpha.start = 0; alpha.count = 0;
    additive.start = 0; additive.count = 0;
    ring.start = 0; ring.count = 0;
    fx.alphaCount = 0; fx.additiveCount = 0;
    chunks.count = 0;

    if (skid.count > 0) {
      skidMesh.positions.fill(0);
      skidMesh.colors.fill(0);
      skid.version++;
    }
    skid.count = 0; skid.head = 0;
    stripKey.fill(undefined);
    stripOn.fill(0); stripEdge.fill(0);
    stripCount = 0; stripClock = 0;

    fx.trauma = 0;
    fx.shakeX = 0; fx.shakeY = 0; fx.shakeRoll = 0;
    fx.time = 0;
    tick = 0;
    rngState[0] = seed;
  }

  const fx = {
    emit,
    step,
    clear,
    shake,
    alphaData: alpha.out,
    alphaCount: 0,
    additiveData: additive.out,
    additiveCount: 0,
    chunks,
    skid,
    shakeX: 0,
    shakeY: 0,
    shakeRoll: 0,
    // ---- beyond the contract
    trauma: 0,                       // current camera trauma, 0..1
    time: 0,                         // seconds simulated since creation / clear()
    reducedMotion: reducedMotion === true,
    wind: breeze,                    // [x, z] m/s, may be changed at any time
    alphaCapacity: alphaCap,
    additiveCapacity: additiveCap,
  };
  return fx;
}
