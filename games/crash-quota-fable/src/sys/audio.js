// All game audio, synthesised at run time with the Web Audio API. No audio files.
//
//   one-shots ──► sfx bus ───┐
//   engine / skid / wind ──► engine bus ──► master ─► mute ─► limiter ─► soft clip ─► speakers
//   music voices ─► song ─► music bus ──┘
//
// Nothing here touches the audio hardware until unlock() runs inside a user gesture:
// before that every method only remembers settings and stays silent.
//
// Music is written in A mixolydian (race) and C major (menu); every pitched effect is
// tuned to A so chimes and jingles sit in key with the driving loop.

/** Every one-shot effect name accepted by audio.play(). */
export const SOUND_NAMES = [
  'uiMove', 'uiSelect', 'uiBack',
  'countdown', 'go', 'checkpoint', 'lap', 'finalLap', 'timeBonus', 'timeLow', 'wrongWay', 'win', 'lose',
  'crashLight', 'crashHeavy', 'scrape', 'land', 'horn', 'recover', 'carWrecked',
  'dummyHit', 'dummyCombo', 'comboBreak',
  'propCone', 'propBox', 'propBarrel', 'propTire', 'propSign', 'propFence',
  'pickup', 'nitro', 'repair', 'ramPlate', 'magnet', 'overtime',
];

const MUSIC_MODES = ['off', 'menu', 'race', 'tense', 'win', 'lose'];

// ---------------------------------------------------------------- mix
const MASTER_TRIM = 0.8; // headroom before the limiter (its makeup gain adds a few dB back)
const SFX_LEVEL = 1.0;
const ENGINE_LEVEL = 0.28;
const MUSIC_LEVEL = 0.17; // music sits under the effects

const MAX_VOICES = 24; // simultaneous one-shots
const REPEAT_WINDOW = 0.04; // seconds: a second copy of the same sound inside this is dropped
const LOOKAHEAD = 0.12; // seconds of music scheduled ahead of the audio clock
const TICK_MS = 25; // music scheduler period
const START_GRACE_MS = 500; // after asking the context to run, one-shots may be queued for this long

// Per-sound loudness trims, measured with dev/audio-test.html so every one-shot peaks
// in the same region.
const TRIM = {
  uiMove: 2.1, uiSelect: 0.66, uiBack: 0.5,
  countdown: 0.45, go: 0.53, checkpoint: 0.7, lap: 0.9, finalLap: 0.7, timeBonus: 0.74, timeLow: 1.15,
  wrongWay: 0.47, win: 1.0, lose: 0.82,
  crashLight: 1.4, crashHeavy: 1.05, scrape: 1.05, land: 1.3, horn: 0.5, recover: 0.9, carWrecked: 1.15,
  dummyHit: 1.0, dummyCombo: 0.82, comboBreak: 1.65,
  propCone: 2.05, propBox: 2.0, propBarrel: 0.95, propTire: 0.9, propSign: 1.65, propFence: 1.0,
  pickup: 1.15, nitro: 0.76, repair: 0.78, ramPlate: 0.95, magnet: 1.1, overtime: 0.78,
};

// ---------------------------------------------------------------- helpers
const clamp01 = (v) => (v > 0 ? (v < 1 ? v : 1) : 0); // NaN and undefined become 0
const mtof = (midi) => 440 * 2 ** ((midi - 69) / 12);
/** Pattern character to number: '0'-'9' are 0-9, 'a'-'z' are 10-35. */
const digit = (code) => (code < 58 ? code - 48 : code - 87);
const noop = () => {};
/** Milliseconds on a clock that keeps going while the audio clock stands still. */
const wallClock = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const DOT = 46; // '.'  rest
const DASH = 45; // '-'  tie
const HIT = 120; // 'x'
const OPEN = 111; // 'o'  open hat
const IDLE = Object.freeze({ active: false });
const GESTURES = ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'];

/** Soft limiter curve for a WaveShaper fed at half level: linear to 0.7, never above 0.95. */
function softClipCurve() {
  const n = 4097;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = ((i / (n - 1)) * 2 - 1) * 2; // real amplitude -2..2
    const a = Math.abs(x);
    const y = a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25);
    curve[i] = x < 0 ? -y : y;
  }
  return curve;
}

/** Gentle overdrive used to thicken the engine. */
function driveCurve(amount) {
  const n = 1025;
  const curve = new Float32Array(n);
  const norm = Math.tanh(amount);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * amount) / norm;
  }
  return curve;
}

/** Two seconds of white noise shared by every noise voice. */
function makeNoiseBuffer(ctx) {
  const length = Math.floor(ctx.sampleRate * 2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x2f6e2b1;
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    data[i] = seed / 2147483648;
  }
  return buffer;
}

// ---------------------------------------------------------------- one-shot note tables (Hz)
const LAP_NOTES = [880, 1108.73, 1318.51, 1760]; // A major, rising
const BONUS_NOTES = [1318.51, 1479.98, 1760, 1975.53, 2217.46, 2637.02];
const WIN_NOTES = [880, 1108.73, 1318.51, 1760, 2217.46];
const LOSE_NOTES = [329.63, 261.63, 220];
const COMBO_RATIOS = [1, 1.2599, 1.4983, 2];
const BARREL_PARTIALS = [1, 1.47, 2.09, 2.56, 3.27, 5.43, 6.79];
const SIGN_PARTIALS = [1, 1.34, 1.87, 2.41];
const RAM_PARTIALS = [1, 1.51, 2.32, 3.46];

// ---------------------------------------------------------------- music data
// Patterns are 16 steps (sixteenth notes) per bar. '.' is a rest, '-' ties the previous note.

// Race loop: A mixolydian, 142 BPM, 32 bars = A (8) B (8) A' (8) B' (8).
const RACE_BPM = 142;
const TENSE_BPM = 156;
const RACE_STEPS = 32 * 16;
const RACE_ROOTS = [45, 43, 38, 40]; // chord 0 A, 1 G, 2 D, 3 E (bass register)
const RACE_VOICINGS = [[57, 61, 64], [55, 59, 62], [57, 62, 66], [59, 62, 64]];
const RACE_CHORDS_A = '00120013'; // A A G D | A A G E
const RACE_CHORDS_B = '22001133'; // D D A A | G G E E
// Lead notes index this scale: 0 = E4 ... 7 = E5 ... e = E6.
const RACE_SCALE = [64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85, 86, 88];
const RACE_LEAD_A = [
  'a.a9.7.9a-.7.57.',
  '9.7.5.7-..3.5.7.',
  '9.98.6.89-.6.46.',
  '8.6.5.6-..6.8.a.',
  'a.a9.7.9a-.7.57.',
  '9.7.5.7-..a.c.e.',
  'd-..b.9.b-..9.6.',
  '7.7.77.7b-.b.be-',
];
const RACE_LEAD_B = [
  '8---..a-d---c-a-',
  '8---..a-d-c-a-8-',
  '7---..a-c---b-a-',
  '7---..5-7-a-7-5-',
  '6---..9-b---a-9-',
  '6---..9-b-d-b-9-',
  '7-7-b-b-7-7-b-b-',
  '7.8.9.a.b.c.d.e.',
];
const RACE_ARP = [0, 1, 2, 1, 0, 2, 1, 2];

// Menu loop: C major (ii V I vi), 96 BPM with a lazy swing, 8 bars.
const MENU_BPM = 96;
const MENU_STEPS = 8 * 16;
const MENU_SWING = 0.16;
const MENU_ROOTS = [38, 43, 36, 45, 40, 45]; // Dm9 G9 Cmaj9 Am7 Em7 A7sus
const MENU_VOICINGS = [
  [53, 57, 60, 64], [53, 57, 59, 62], [52, 55, 59, 62], [55, 57, 60, 64], [55, 59, 62, 64], [55, 57, 62, 64],
];
const MENU_CHORDS = '01230145';
// Melody notes index this scale: 0 = G4 ... 3 = C5 ... a = C6.
const MENU_SCALE = [67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86];
const MENU_LEAD = [
  '..6-5-4-..3-4---',
  '..........2-4-6-',
  '5---..3-..5-7---',
  '..8-7-5-..3-1---',
  '..6-5-4-..6-8---',
  '..9-8-7-6-4-2---',
  '5---..7-..9-b---',
  '8---7---5-4-1---',
];

// Stingers (MIDI notes).
const WIN_CHORDS = [[62, 66, 69], [64, 68, 71], [57, 61, 64, 69]]; // D, E, A
const WIN_TAIL = [88, 93, 97, 100];
const LOSE_CHORDS = [[57, 60, 64], [53, 57, 60], [45, 52, 57, 60]]; // Am, F, low Am

// Slots remembering the last value sent to each continuously driven AudioParam.
let slotCount = 0;
const S_OUT = slotCount++;
const S_SAW = slotCount++;
const S_SQ = slotCount++;
const S_SUB = slotCount++;
const S_TREM = slotCount++;
const S_TREM_DEPTH = slotCount++;
const S_LP = slotCount++;
const S_LP_Q = slotCount++;
const S_BARK = slotCount++;
const S_BARK_F = slotCount++;
const S_AMP = slotCount++;
const S_NZ = slotCount++;
const S_NZ_BP = slotCount++;
const S_BOOST = slotCount++;
const S_BOOST_F = slotCount++;
const S_ROAR = slotCount++;
const S_ROAR_F = slotCount++;
const S_SK1 = slotCount++;
const S_SK1_F = slotCount++;
const S_SK1B_F = slotCount++;
const S_SK2 = slotCount++;
const S_SK2_F = slotCount++;
const S_WIND = slotCount++;
const S_WIND_F = slotCount++;
const S_ROAD = slotCount++;

/**
 * Create the game's audio system. Nothing is constructed and nothing sounds until
 * unlock() is called from a user gesture.
 * @param {{ context?: BaseAudioContext }} [options] Pass an existing AudioContext or
 *   OfflineAudioContext to render into it (tests). The audio object is then unlocked at
 *   once and never creates or closes a context.
 * @returns {object} The audio API: unlock, play, update, music, setMuted, setMusicEnabled,
 *   setSfxEnabled, setMasterVolume, pause, resume, dispose and the read-only flags
 *   unlocked, muted, musicEnabled, sfxEnabled.
 */
export function createAudio(options) {
  const external = options && options.context ? options.context : null;

  let ctx = null;
  let graph = null; // nodes, built once by unlock()
  let isOffline = false;
  let renderEnd = 0; // offline only: length of the render in seconds
  let disposed = false;
  let paused = false;
  let failure = null; // first internal error; audio goes quiet instead of breaking the game

  // Settings. They are remembered even before unlock().
  let muted = false;
  let musicEnabled = true;
  let sfxEnabled = true;
  let masterVolume = 1;
  let requestedMusic = 'off';

  const voices = []; // live one-shots, oldest first
  let liveVoices = 0; // one-shots and music notes whose nodes are still connected
  const lastStart = Object.create(null); // name -> start time of its latest one-shot
  const warned = Object.create(null);
  const lastAim = new Float64Array(slotCount).fill(NaN);

  let song = null; // the music currently being scheduled
  const dying = []; // { node, at }: faded-out nodes waiting to be disconnected
  let timer = 0;

  let wasActive = false;
  let misfireIn = 0;
  let flutter = 0;
  let sinceUpdate = 0;

  let startingUntil = 0; // wallClock() time until which a context that was asked to run counts as starting
  let lead = 0.01; // seconds between asking for a sound and its scheduled start
  let warmUntil = 0.25; // context time until which the output device is still settling

  function fail(err) {
    if (failure) return;
    failure = err || new Error('audio failure');
    if (timer) clearInterval(timer);
    timer = 0;
    try {
      graph.mute.gain.cancelScheduledValues(0);
      graph.mute.gain.setValueAtTime(0, ctx.currentTime);
    } catch (err2) {
      // the graph was never finished
    }
    if (typeof console !== 'undefined') console.warn('[audio] disabled after an error:', failure);
  }

  // -------------------------------------------------------------- node helpers
  function G(dest, value) {
    const n = ctx.createGain();
    n.gain.value = value;
    n.connect(dest);
    return n;
  }
  function F(dest, type, freq, q) {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = freq;
    n.Q.value = q;
    n.connect(dest);
    return n;
  }
  /** Percussive envelope: silent, up to `peak` after `a` s, exponential fall to silence over `d` s. */
  function perc(param, t, peak, a, d) {
    param.value = 0;
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(peak, t + a);
    param.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  /** Gain node with a percussive envelope, connected to dest. */
  function EP(dest, t, peak, a, d) {
    const n = ctx.createGain();
    perc(n.gain, t, peak, a, d);
    n.connect(dest);
    return n;
  }
  /** Gain node with a held envelope: attack `a`, level `peak` until t + dur, release `r`. */
  function EH(dest, t, peak, a, dur, r) {
    const n = ctx.createGain();
    const p = n.gain;
    p.value = 0;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + a);
    p.setValueAtTime(peak, t + Math.max(a, dur));
    p.linearRampToValueAtTime(0, t + Math.max(a, dur) + r);
    n.connect(dest);
    return n;
  }
  function sweep(param, t, from, to, dur) {
    param.setValueAtTime(from, t);
    param.exponentialRampToValueAtTime(to, t + dur);
  }

  // -------------------------------------------------------------- voices
  // A voice is one gain node plus the sources feeding it. When its last source has
  // ended the whole sub-graph is disconnected so nothing leaks.
  function newVoice(dest, level, tracked) {
    const out = ctx.createGain();
    out.gain.value = level;
    out.connect(dest);
    const v = { out, tail: null, pending: 0, srcs: tracked ? [] : null, done: false, onended: null };
    liveVoices++;
    v.onended = () => {
      if (--v.pending <= 0) freeVoice(v);
    };
    return v;
  }
  function freeVoice(v) {
    if (v.done) return;
    v.done = true;
    liveVoices--;
    v.out.disconnect();
    if (v.tail) v.tail.disconnect();
    const i = voices.indexOf(v);
    if (i >= 0) voices.splice(i, 1);
  }
  /** Fade a one-shot out fast and stop its sources (used when the voice cap is hit). */
  function stealVoice(v, now) {
    const i = voices.indexOf(v);
    if (i >= 0) voices.splice(i, 1);
    v.out.gain.setTargetAtTime(0, now, 0.01);
    for (let k = 0; k < v.srcs.length; k++) {
      try {
        v.srcs[k].stop(now + 0.06);
      } catch (err) {
        // already stopped
      }
    }
    dying.push({ node: v.tail || v.out, at: now + 0.12 });
  }
  /** Oscillator running from t0 to t1, connected to dest. */
  function O(v, dest, type, freq, t0, t1) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.onended = v.onended;
    v.pending++;
    if (v.srcs) v.srcs.push(o);
    o.connect(dest);
    o.start(t0);
    o.stop(t1);
    return o;
  }
  /** Looping slice of the shared noise buffer running from t0 to t1, connected to dest. */
  function NZ(v, dest, t0, t1, rate) {
    const s = ctx.createBufferSource();
    s.buffer = graph.noise;
    s.loop = true;
    if (rate) s.playbackRate.value = rate;
    s.onended = v.onended;
    v.pending++;
    if (v.srcs) v.srcs.push(s);
    s.connect(dest);
    s.start(t0, Math.random() * 1.8);
    s.stop(t1);
    return s;
  }
  /** Enveloped oscillator. Returns the oscillator so the caller can bend its pitch. */
  function tone(v, dest, type, freq, t, a, d, peak) {
    return O(v, EP(dest, t, peak, a, d), type, freq, t, t + a + d + 0.03);
  }
  /** Enveloped, filtered noise burst. Returns the filter so the caller can sweep it. */
  function burst(v, dest, type, freq, q, t, a, d, peak) {
    const f = F(EP(dest, t, peak, a, d), type, freq, q);
    NZ(v, f, t, t + a + d + 0.03, 0);
    return f;
  }
  /** Small bell: a sine with two quieter, faster-fading partials. */
  function bell(v, dest, freq, t, d, peak) {
    tone(v, dest, 'sine', freq, t, 0.002, d, peak);
    tone(v, dest, 'sine', freq * 2, t, 0.002, d * 0.6, peak * 0.35);
    tone(v, dest, 'sine', freq * 3.01, t, 0.001, d * 0.35, peak * 0.2);
  }

  // -------------------------------------------------------------- graph
  function buildGraph() {
    const g = {};
    graph = g;
    g.noise = makeNoiseBuffer(ctx);

    g.clip = ctx.createWaveShaper();
    g.clip.curve = softClipCurve();
    g.clip.connect(ctx.destination);
    g.limiter = ctx.createDynamicsCompressor();
    g.limiter.threshold.value = -8;
    g.limiter.knee.value = 6;
    g.limiter.ratio.value = 14;
    g.limiter.attack.value = 0.003;
    g.limiter.release.value = 0.12;
    g.limiter.connect(G(g.clip, 0.5));
    g.mute = G(g.limiter, muted ? 0 : 1);
    g.master = G(g.mute, masterVolume * MASTER_TRIM);
    g.sfxBus = G(g.master, sfxEnabled ? SFX_LEVEL : 0);
    g.engineBus = G(g.master, sfxEnabled ? ENGINE_LEVEL : 0);
    g.musicBus = G(g.master, MUSIC_LEVEL);

    buildEngine(g);
  }

  /** The always-running sources behind update(): engine, nitro, skid, wind and road. */
  function buildEngine(g) {
    const e = {};
    g.engine = e;
    const loopNoise = (rate, offset) => {
      const s = ctx.createBufferSource();
      s.buffer = g.noise;
      s.loop = true;
      s.playbackRate.value = rate;
      s.start(0, offset);
      return s;
    };
    const run = (type, freq) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.start();
      return o;
    };
    e.nzA = loopNoise(1, 0.3);
    e.nzB = loopNoise(0.83, 1.1);
    e.nzSlow = loopNoise(0.012, 0.7); // a slow random wobble used as a crackle modulator

    e.out = G(g.engineBus, 0); // follows state.active

    // Engine: saw at the firing rate + square an octave below + sine body, through a
    // low-pass that opens with load, a soft overdrive and a firing-cycle tremolo.
    e.mis = G(e.out, 1); // misfire dips
    e.amp = G(e.mis, 0.3);
    e.shaper = ctx.createWaveShaper();
    e.shaper.curve = driveCurve(2.2);
    e.shaper.connect(e.amp);
    e.pre = G(e.shaper, 0.55); // keeps the sum inside the soft part of the drive curve
    e.lp = F(e.pre, 'lowpass', 400, 1.5);
    // A band of upper harmonics (the exhaust "bark") keeps the engine audible on small
    // speakers that cannot reproduce its fundamental.
    e.barkG = G(e.pre, 5);
    e.bark = F(e.barkG, 'bandpass', 800, 0.8);
    e.saw = run('sawtooth', 45);
    const sawMix = G(e.lp, 0.4);
    e.saw.connect(sawMix);
    sawMix.connect(e.bark);
    e.sq = run('square', 22.6);
    const sqMix = G(e.lp, 0.2);
    e.sq.connect(sqMix);
    sqMix.connect(e.bark);
    e.sub = run('sine', 45);
    e.sub.connect(G(e.lp, 0.16));
    e.trem = run('sine', 11);
    e.tremDepth = G(e.amp.gain, 0.06);
    e.trem.connect(e.tremDepth);
    e.nzG = G(e.amp, 0.2); // intake / exhaust breath, chopped by the same tremolo
    e.nzBp = F(e.nzG, 'bandpass', 900, 0.8);
    e.nzA.connect(e.nzBp);
    e.popG = G(e.out, 0); // backfire pop
    e.nzA.connect(F(e.popG, 'lowpass', 700, 2));

    // Nitro: a rising whistle plus a roar.
    e.boostG = G(e.out, 0);
    e.boostOsc = run('triangle', 900);
    e.boostOsc.connect(e.boostG);
    e.roarG = G(e.out, 0);
    e.roarBp = F(e.roarG, 'bandpass', 500, 0.9);
    e.nzB.connect(e.roarBp);

    // Skid on hard ground: two narrow bands of noise that wander a little (screech).
    e.sk1G = G(e.out, 0);
    e.sk1Bp = F(e.sk1G, 'bandpass', 1750, 14);
    e.sk1bBp = F(G(e.sk1G, 0.5), 'bandpass', 2660, 10);
    e.nzA.connect(e.sk1Bp);
    e.nzA.connect(e.sk1bBp);
    e.skLfo = run('sine', 6.3);
    e.skLfo.connect(G(e.sk1Bp.frequency, 70));
    if ('automationRate' in e.sk1Bp.frequency) e.sk1Bp.frequency.automationRate = 'k-rate'; // cheaper
    // Skid on loose ground: a broad hiss broken up by the crackle modulator.
    e.sk2G = G(e.out, 0);
    e.sk2Am = G(e.sk2G, 0.6);
    e.sk2Bp = F(e.sk2Am, 'bandpass', 2600, 0.7);
    e.nzB.connect(e.sk2Bp);
    e.nzSlow.connect(G(e.sk2Am.gain, 0.6));

    // Wind and road rumble.
    e.windG = G(e.out, 0);
    e.windBp = F(e.windG, 'bandpass', 400, 0.5);
    e.nzB.connect(e.windBp);
    e.roadG = G(e.out, 0);
    e.nzA.connect(F(e.roadG, 'lowpass', 260, 0.8));

    e.sources = [e.nzA, e.nzB, e.nzSlow, e.saw, e.sq, e.sub, e.trem, e.boostOsc, e.skLfo];
  }

  // -------------------------------------------------------------- one-shots
  // Each entry builds one sound into voice `v` (output node `o`), starting at time `t`,
  // with every pitch multiplied by `p`.
  const SFX = {
    __proto__: null,

    // ---- UI
    uiMove(v, o, t, p) {
      sweep(tone(v, o, 'triangle', 880 * p, t, 0.002, 0.07, 0.5).frequency, t, 990 * p, 700 * p, 0.05);
      burst(v, o, 'bandpass', 3200, 2, t, 0.001, 0.025, 0.3);
    },
    uiSelect(v, o, t, p) {
      const f = F(o, 'lowpass', 4200, 0.7);
      tone(v, f, 'square', 660 * p, t, 0.003, 0.1, 0.22);
      tone(v, f, 'triangle', 1320 * p, t, 0.003, 0.1, 0.2);
      tone(v, f, 'square', 990 * p, t + 0.07, 0.003, 0.2, 0.22);
      tone(v, f, 'triangle', 1980 * p, t + 0.07, 0.003, 0.24, 0.2);
    },
    uiBack(v, o, t, p) {
      const f = F(o, 'lowpass', 2600, 0.7);
      tone(v, f, 'square', 587.33 * p, t, 0.003, 0.1, 0.26);
      tone(v, f, 'square', 392 * p, t + 0.07, 0.003, 0.2, 0.28);
      tone(v, o, 'sine', 196 * p, t + 0.07, 0.003, 0.22, 0.3);
    },

    // ---- race flow
    countdown(v, o, t, p) {
      const g = EH(F(o, 'lowpass', 2400, 0.7), t, 0.42, 0.004, 0.16, 0.05);
      O(v, g, 'sine', 440 * p, t, t + 0.24);
      O(v, G(g, 0.3), 'square', 440 * p, t, t + 0.24);
    },
    go(v, o, t, p) {
      const g = EH(F(o, 'lowpass', 4500, 0.7), t, 0.34, 0.004, 0.34, 0.3);
      O(v, g, 'sine', 880 * p, t, t + 0.68);
      O(v, G(g, 0.3), 'square', 880 * p, t, t + 0.68);
      O(v, G(g, 0.5), 'triangle', 1320 * p, t, t + 0.68);
      burst(v, o, 'highpass', 5000, 0.7, t, 0.002, 0.3, 0.14);
    },
    checkpoint(v, o, t, p) {
      bell(v, o, 1318.51 * p, t, 0.35, 0.42);
      bell(v, o, 1760 * p, t + 0.085, 0.6, 0.46);
    },
    lap(v, o, t, p) {
      const f = F(o, 'lowpass', 5000, 0.7);
      for (let i = 0; i < 4; i++) {
        const d = i === 3 ? 0.5 : 0.14;
        tone(v, f, 'square', LAP_NOTES[i] * p, t + i * 0.075, 0.003, d, 0.2);
        tone(v, f, 'triangle', LAP_NOTES[i] * 2 * p, t + i * 0.075, 0.003, d, 0.2);
      }
    },
    finalLap(v, o, t, p) {
      const f = F(o, 'lowpass', 5200, 0.7);
      for (let i = 0; i < 6; i++) {
        tone(v, f, 'square', (i & 1 ? 1567.98 : 1318.51) * p, t + i * 0.07, 0.002, 0.075, 0.26);
      }
      tone(v, f, 'square', 1760 * p, t + 0.42, 0.003, 0.4, 0.26);
      tone(v, o, 'sine', 880 * p, t + 0.42, 0.003, 0.45, 0.3);
    },
    timeBonus(v, o, t, p) {
      for (let i = 0; i < 6; i++) bell(v, o, BONUS_NOTES[i] * p, t + i * 0.05, 0.22 + i * 0.03, 0.3);
    },
    timeLow(v, o, t, p) {
      sweep(tone(v, o, 'sine', 1000 * p, t, 0.001, 0.07, 0.6).frequency, t, 1250 * p, 880 * p, 0.04);
      burst(v, o, 'bandpass', 2400, 5, t, 0.001, 0.04, 1.0);
      tone(v, o, 'sine', 1760 * p, t + 0.1, 0.001, 0.05, 0.3);
    },
    wrongWay(v, o, t, p) {
      const f = F(o, 'lowpass', 1500, 2);
      for (let i = 0; i < 2; i++) {
        const ti = t + i * 0.22;
        const g = EH(f, ti, 0.3, 0.005, 0.15, 0.02);
        O(v, g, 'sawtooth', 155 * p, ti, ti + 0.2);
        O(v, g, 'square', 164 * p, ti, ti + 0.2);
      }
    },
    win(v, o, t, p) {
      for (let i = 0; i < 5; i++) bell(v, o, WIN_NOTES[i] * p, t + i * 0.06, 0.3, 0.26);
      const f = F(o, 'lowpass', 4500, 0.7);
      for (let i = 0; i < 3; i++) tone(v, f, 'sawtooth', WIN_NOTES[i] * p, t + 0.32, 0.01, 0.9, 0.1);
      burst(v, o, 'highpass', 7000, 0.7, t + 0.32, 0.005, 0.7, 0.12);
    },
    lose(v, o, t, p) {
      const f = F(o, 'lowpass', 1100, 3);
      for (let i = 0; i < 3; i++) {
        const ti = t + i * 0.2;
        O(v, EH(f, ti, 0.3, 0.02, 0.15, 0.04), 'sawtooth', LOSE_NOTES[i] * p, ti, ti + 0.22);
      }
      const ti = t + 0.6;
      const s = O(v, EH(f, ti, 0.32, 0.02, 0.5, 0.25), 'sawtooth', 174.61 * p, ti, ti + 0.8);
      sweep(s.frequency, ti + 0.12, 174.61 * p, 116.5 * p, 0.6);
      O(v, G(s.frequency, 5 * p), 'sine', 6.5, ti, ti + 0.8);
    },

    // ---- driving
    crashLight(v, o, t, p) {
      burst(v, o, 'bandpass', 1900 * p, 0.9, t, 0.001, 0.15, 1.3);
      burst(v, o, 'highpass', 4500, 0.7, t, 0.001, 0.05, 0.4);
      sweep(tone(v, o, 'sine', 150 * p, t, 0.002, 0.13, 0.55).frequency, t, 170 * p, 70 * p, 0.09);
    },
    crashHeavy(v, o, t, p) {
      sweep(burst(v, o, 'lowpass', 3000, 1, t, 0.002, 0.6, 1.0).frequency, t, 3800 * p, 300 * p, 0.45);
      burst(v, o, 'bandpass', 950 * p, 3, t + 0.03, 0.002, 0.32, 0.9);
      burst(v, o, 'highpass', 3500, 0.7, t + 0.05, 0.003, 0.25, 0.3);
      sweep(tone(v, o, 'sine', 90 * p, t, 0.003, 0.42, 1.0).frequency, t, 120 * p, 36 * p, 0.3);
      tone(v, o, 'square', 61 * p, t, 0.002, 0.16, 0.22);
    },
    scrape(v, o, t, p) {
      const rough = G(EH(o, t, 0.6, 0.02, 0.27, 0.12), 0.55);
      O(v, G(rough.gain, 0.45), 'sawtooth', 43, t, t + 0.43);
      const hi = F(rough, 'bandpass', 2900 * p, 5);
      const s = NZ(v, hi, t, t + 0.43, 0);
      s.connect(F(rough, 'bandpass', 1300 * p, 3));
      sweep(hi.frequency, t, 3300 * p, 2500 * p, 0.4);
    },
    land(v, o, t, p) {
      sweep(tone(v, o, 'sine', 100 * p, t, 0.003, 0.28, 0.9).frequency, t, 130 * p, 46 * p, 0.14);
      burst(v, o, 'lowpass', 500, 0.7, t, 0.002, 0.13, 0.7);
      burst(v, o, 'bandpass', 850, 1.2, t, 0.002, 0.07, 0.9);
      const s = tone(v, o, 'triangle', 400 * p, t + 0.05, 0.02, 0.17, 0.25); // spring creak
      s.frequency.setValueAtTime(380 * p, t + 0.05);
      s.frequency.linearRampToValueAtTime(560 * p, t + 0.11);
      s.frequency.linearRampToValueAtTime(420 * p, t + 0.2);
    },
    horn(v, o, t, p) {
      const g = EH(F(o, 'bandpass', 1050, 0.8), t, 0.5, 0.012, 0.3, 0.05);
      O(v, g, 'sawtooth', 392 * p, t, t + 0.38);
      O(v, g, 'sawtooth', 493.88 * p, t, t + 0.38);
      O(v, G(g, 0.5), 'square', 196 * p, t, t + 0.38);
    },
    recover(v, o, t, p) {
      sweep(burst(v, o, 'bandpass', 500, 2.5, t, 0.12, 0.3, 1.0).frequency, t, 380, 3200, 0.3);
      sweep(tone(v, o, 'sine', 300 * p, t, 0.05, 0.3, 0.3).frequency, t, 260 * p, 1040 * p, 0.3);
      bell(v, o, 1318.51 * p, t + 0.3, 0.3, 0.3);
    },
    carWrecked(v, o, t, p) {
      sweep(burst(v, o, 'lowpass', 2800, 0.8, t, 0.004, 0.95, 1.0).frequency, t, 3200, 150, 0.7);
      sweep(tone(v, o, 'sine', 70 * p, t, 0.004, 0.75, 1.0).frequency, t, 95 * p, 28 * p, 0.5);
      tone(v, o, 'square', 47 * p, t, 0.003, 0.25, 0.25);
      for (let i = 0; i < 7; i++) { // clatter of loose parts
        const ti = t + 0.14 + i * 0.09 + Math.random() * 0.06;
        const freq = (900 + Math.random() * 2600) * p;
        burst(v, o, 'bandpass', freq, 14, ti, 0.001, 0.07 + Math.random() * 0.06, 3 - i * 0.3);
      }
    },

    // ---- dummies
    dummyHit(v, o, t, p) {
      p *= 0.9 + Math.random() * 0.2;
      sweep(tone(v, o, 'sine', 600 * p, t, 0.001, 0.09, 0.8).frequency, t, 760 * p, 420 * p, 0.05); // bonk
      burst(v, o, 'bandpass', 1700 * p, 4, t, 0.001, 0.035, 1.2);
      const t1 = t + 0.045; // boing: a spring whose wobble dies away while the pitch climbs
      const s = tone(v, o, 'triangle', 260 * p, t1, 0.006, 0.42, 0.55);
      const s2 = tone(v, F(o, 'lowpass', 1800, 1), 'sawtooth', 260 * p, t1, 0.006, 0.36, 0.14);
      sweep(s.frequency, t1, 240 * p, 520 * p, 0.38);
      sweep(s2.frequency, t1, 240 * p, 520 * p, 0.38);
      const wobble = G(s.frequency, 0);
      wobble.connect(s2.frequency);
      perc(wobble.gain, t1, 110 * p, 0.005, 0.4);
      O(v, wobble, 'sine', 19, t1, t1 + 0.45);
    },
    dummyCombo(v, o, t, p) {
      const f = F(o, 'lowpass', 6000, 0.7);
      for (let i = 0; i < 4; i++) {
        const freq = 659.26 * p * COMBO_RATIOS[i];
        const d = i === 3 ? 0.24 : 0.08;
        tone(v, f, 'square', freq, t + i * 0.055, 0.002, d, 0.2);
        tone(v, f, 'sine', freq * 2, t + i * 0.055, 0.002, d, 0.18);
      }
    },
    comboBreak(v, o, t, p) {
      const s = tone(v, o, 'triangle', 520 * p, t, 0.005, 0.4, 0.5);
      sweep(s.frequency, t, 560 * p, 150 * p, 0.34);
      O(v, G(s.frequency, 25 * p), 'square', 13, t, t + 0.43);
      burst(v, o, 'lowpass', 900, 0.7, t, 0.01, 0.2, 0.3);
    },

    // ---- props
    propCone(v, o, t, p) {
      sweep(tone(v, o, 'sine', 480 * p, t, 0.001, 0.07, 0.8).frequency, t, 620 * p, 330 * p, 0.035);
      burst(v, o, 'bandpass', 900 * p, 7, t, 0.001, 0.06, 2.0);
    },
    propBox(v, o, t, p) {
      burst(v, o, 'lowpass', 1100 * p, 0.8, t, 0.002, 0.17, 1.0);
      burst(v, o, 'bandpass', 2600, 0.8, t + 0.01, 0.004, 0.08, 0.5); // papery rustle
      sweep(tone(v, o, 'sine', 140 * p, t, 0.002, 0.12, 0.5).frequency, t, 160 * p, 85 * p, 0.08);
    },
    propBarrel(v, o, t, p) {
      for (let i = 0; i < 7; i++) {
        tone(v, o, 'sine', 260 * p * BARREL_PARTIALS[i], t, 0.001, 0.85 - i * 0.1, i < 5 ? 0.26 : 0.2);
      }
      burst(v, o, 'bandpass', 2300, 1.2, t, 0.001, 0.05, 0.8);
      sweep(tone(v, o, 'sine', 100 * p, t, 0.002, 0.12, 0.4).frequency, t, 120 * p, 70 * p, 0.08);
    },
    propTire(v, o, t, p) {
      sweep(tone(v, o, 'triangle', 260 * p, t, 0.004, 0.24, 0.9).frequency, t, 310 * p, 150 * p, 0.12);
      sweep(tone(v, o, 'sine', 95 * p, t, 0.004, 0.2, 0.45).frequency, t, 120 * p, 62 * p, 0.12);
      burst(v, o, 'bandpass', 700, 1.5, t, 0.003, 0.1, 1.5);
      const t1 = t + 0.13; // the bounce
      sweep(tone(v, o, 'triangle', 300 * p, t1, 0.004, 0.15, 0.4).frequency, t1, 350 * p, 200 * p, 0.08);
      burst(v, o, 'bandpass', 800, 1.5, t1, 0.003, 0.06, 0.5);
    },
    propSign(v, o, t, p) {
      const g = G(o, 0.6);
      O(v, G(g.gain, 0.35), 'square', 58, t, t + 0.3); // rattle
      for (let i = 0; i < 4; i++) {
        tone(v, g, 'triangle', 1180 * p * SIGN_PARTIALS[i], t, 0.001, 0.24 - i * 0.03, 0.3);
      }
      burst(v, g, 'bandpass', 4200, 2, t, 0.001, 0.07, 1.0);
    },
    propFence(v, o, t, p) {
      burst(v, o, 'highpass', 1800, 0.7, t, 0.0005, 0.03, 0.9);
      burst(v, o, 'bandpass', 720 * p, 5, t, 0.001, 0.08, 2.0);
      burst(v, o, 'bandpass', 1150 * p, 6, t + 0.04, 0.001, 0.06, 1.4); // the splinter
      burst(v, o, 'highpass', 2500, 0.7, t + 0.04, 0.0005, 0.02, 0.5);
      tone(v, o, 'triangle', 260 * p, t, 0.001, 0.05, 0.3);
    },

    // ---- pickups
    pickup(v, o, t, p) {
      burst(v, o, 'bandpass', 1000, 1.5, t, 0.001, 0.1, 1.0); // crate smash
      burst(v, o, 'lowpass', 500, 0.8, t, 0.002, 0.09, 0.5);
      for (let i = 0; i < 4; i++) { // sparkle
        bell(v, o, (2093 + i * 370 + Math.random() * 200) * p, t + 0.05 + i * 0.055, 0.25, 0.22);
      }
    },
    nitro(v, o, t, p) {
      sweep(burst(v, o, 'bandpass', 400, 1.6, t, 0.25, 0.45, 1.2).frequency, t, 300, 3200, 0.55);
      const lp = F(o, 'lowpass', 600, 4);
      sweep(lp.frequency, t, 400, 4000, 0.5);
      sweep(tone(v, lp, 'sawtooth', 110 * p, t, 0.2, 0.5, 0.3).frequency, t, 98 * p, 392 * p, 0.55);
    },
    repair(v, o, t, p) {
      for (let i = 0; i < 5; i++) { // ratchet
        burst(v, o, 'bandpass', 2600 + i * 160, 6, t + i * 0.045, 0.001, 0.028, 1.6);
        tone(v, o, 'square', 330, t + i * 0.045, 0.001, 0.02, 0.1);
      }
      bell(v, o, 1174.66 * p, t + 0.26, 0.25, 0.3);
      bell(v, o, 1479.98 * p, t + 0.36, 0.42, 0.36);
    },
    ramPlate(v, o, t, p) {
      burst(v, o, 'highpass', 5500, 0.7, t, 0.002, 0.32, 0.4); // shing
      for (let i = 0; i < 4; i++) {
        tone(v, o, 'sine', 330 * p * RAM_PARTIALS[i], t, 0.001, 0.75 - i * 0.12, 0.24);
      }
      tone(v, F(o, 'lowpass', 900, 1), 'square', 82.41 * p, t, 0.002, 0.32, 0.4);
      burst(v, o, 'bandpass', 1400, 1.5, t, 0.001, 0.05, 0.6);
    },
    magnet(v, o, t, p) {
      const s = tone(v, o, 'sine', 220 * p, t, 0.03, 0.62, 0.45);
      sweep(s.frequency, t, 196 * p, 587.33 * p, 0.5);
      const s2 = tone(v, o, 'triangle', 440 * p, t, 0.03, 0.62, 0.3);
      sweep(s2.frequency, t, 392 * p, 1174.66 * p, 0.5);
      const lfo = O(v, G(s.frequency, 45 * p), 'sine', 9, t, t + 0.68); // quickening wobble
      lfo.connect(G(s2.frequency, 90 * p));
      sweep(lfo.frequency, t, 8, 30, 0.55);
    },
    overtime(v, o, t, p) {
      for (let i = 0; i < 2; i++) { // tick, tock
        const ti = t + i * 0.11;
        burst(v, o, 'bandpass', i ? 1700 : 2300, 6, ti, 0.001, 0.035, 1.0);
        tone(v, o, 'sine', (i ? 739.99 : 987.77) * p, ti, 0.001, 0.04, 0.3);
      }
      bell(v, o, 987.77 * p, t + 0.24, 0.3, 0.3);
      bell(v, o, 1318.51 * p, t + 0.33, 0.35, 0.3);
      bell(v, o, 1975.53 * p, t + 0.42, 0.6, 0.34);
    },
  };

  /**
   * Delay to add to "now" so that a new sound starts with its attack intact. The audio
   * thread renders in bursts of one device buffer; a sound scheduled for the exact current
   * time can lose its first milliseconds when a burst lands while its nodes are being
   * built, and a context that has just started renders several buffers at once.
   */
  function startDelay(now) {
    if (isOffline) return 0;
    return now < warmUntil || ctx.state !== 'running' ? 0.1 : lead;
  }

  /**
   * Fire a one-shot effect.
   * @param {string} name One of SOUND_NAMES.
   * @param {{ volume?: number, pitch?: number, pan?: number, delay?: number }} [opts]
   */
  function play(name, opts) {
    const build = SFX[name];
    if (!build) {
      if (!warned[name]) {
        warned[name] = true;
        if (typeof console !== 'undefined') console.warn('[audio] unknown sound:', name);
      }
      return;
    }
    // While paused the clock stands still: anything scheduled now would burst out on resume.
    if (!graph || failure || !sfxEnabled || paused) return;
    // The same goes for a context the browser stopped by itself (a phone call, a state change that has
    // not landed yet). Only a context that was asked to run a moment ago may queue a sound, so the
    // effect of the key press or tap that starts the audio is not lost.
    if (!isOffline && ctx.state !== 'running' && wallClock() > startingUntil) return;
    try {
      let volume = 1;
      let pitch = 1;
      let pan = 0;
      let delay = 0;
      if (opts) {
        if (typeof opts.volume === 'number') volume = opts.volume;
        if (typeof opts.pitch === 'number') pitch = opts.pitch;
        if (typeof opts.pan === 'number') pan = opts.pan;
        if (typeof opts.delay === 'number') delay = opts.delay;
      }
      volume = volume > 0 ? Math.min(volume, 2) : 0;
      if (volume < 0.001) return;
      pitch = pitch > 0 ? Math.min(Math.max(pitch, 0.25), 4) : 1;
      pan = pan > -1 ? (pan < 1 ? pan : 1) : pan <= -1 ? -1 : 0;
      const now = ctx.currentTime;
      const t = now + startDelay(now) + (delay > 0 ? delay : 0);
      const prev = lastStart[name];
      if (prev !== undefined && Math.abs(t - prev) < REPEAT_WINDOW) return;
      lastStart[name] = t;
      if (voices.length >= MAX_VOICES) stealVoice(voices[0], now);

      let dest = graph.sfxBus;
      let tail = null;
      if (pan !== 0 && ctx.createStereoPanner) {
        tail = ctx.createStereoPanner();
        tail.pan.value = pan;
        tail.connect(dest);
        dest = tail;
      }
      const v = newVoice(dest, volume * TRIM[name], true);
      v.tail = tail;
      voices.push(v);
      build(v, v.out, t, pitch);
    } catch (err) {
      fail(err);
    }
  }

  // -------------------------------------------------------------- music voices
  function mKick(d, t, vel) {
    const v = newVoice(d, vel, false);
    sweep(tone(v, v.out, 'sine', 150, t, 0.002, 0.3, 1).frequency, t, 165, 46, 0.11);
    burst(v, v.out, 'lowpass', 2500, 0.7, t, 0.001, 0.02, 0.3);
  }
  function mSnare(d, t, vel) {
    const v = newVoice(d, vel, false);
    burst(v, v.out, 'bandpass', 2100, 0.6, t, 0.001, 0.26, 0.9);
    sweep(tone(v, v.out, 'triangle', 200, t, 0.001, 0.1, 0.5).frequency, t, 240, 170, 0.06);
  }
  function mHat(d, t, vel, open) {
    const v = newVoice(d, vel, false);
    burst(v, v.out, 'highpass', 7500, 0.7, t, 0.001, open ? 0.45 : 0.09, 0.6);
  }
  function mTom(d, t, vel, freq) {
    const v = newVoice(d, vel, false);
    sweep(tone(v, v.out, 'sine', freq, t, 0.002, 0.26, 0.9).frequency, t, freq * 1.3, freq * 0.75, 0.16);
  }
  function mCrash(d, t, vel) {
    const v = newVoice(d, vel, false);
    burst(v, v.out, 'highpass', 5200, 0.7, t, 0.002, 1.5, 0.5);
  }
  function mRim(d, t, vel) {
    const v = newVoice(d, vel, false);
    burst(v, v.out, 'bandpass', 1700, 5, t, 0.001, 0.06, 2.2);
    tone(v, v.out, 'sine', 820, t, 0.001, 0.035, 0.3);
  }
  function mBass(d, t, midi, dur, vel) {
    const v = newVoice(d, vel, false);
    const f = F(v.out, 'lowpass', 300, 7);
    f.frequency.setValueAtTime(280, t);
    f.frequency.linearRampToValueAtTime(1600, t + 0.012);
    f.frequency.exponentialRampToValueAtTime(520, t + 0.17);
    const g = EH(f, t, 0.5, 0.004, dur, 0.04);
    const freq = mtof(midi);
    O(v, g, 'sawtooth', freq, t, t + dur + 0.06);
    O(v, G(g, 0.5), 'square', freq * 1.004, t, t + dur + 0.06);
  }
  /** Lead synth. `bend` (cents) droops the pitch over the note, for the lose stinger. */
  function mLead(d, t, midi, dur, vel, bend) {
    const v = newVoice(d, vel, false);
    const g = EH(F(v.out, 'lowpass', 3400, 1.5), t, 0.3, 0.006, dur, 0.07);
    const freq = mtof(midi);
    const a = O(v, g, 'square', freq * 1.003, t, t + dur + 0.09);
    const b = O(v, G(g, 0.6), 'sawtooth', freq * 0.997, t, t + dur + 0.09);
    if (bend) {
      a.detune.setValueAtTime(0, t + 0.2);
      a.detune.linearRampToValueAtTime(bend, t + dur);
      b.detune.setValueAtTime(0, t + 0.2);
      b.detune.linearRampToValueAtTime(bend, t + dur);
    }
  }
  function mStab(d, t, notes, dur, vel, bright) {
    const v = newVoice(d, vel, false);
    const f = F(v.out, 'lowpass', bright, 1);
    sweep(f.frequency, t, bright, 600, dur);
    const g = EH(f, t, 0.2, 0.005, dur * 0.6, dur * 0.5);
    for (let i = 0; i < notes.length; i++) O(v, g, 'sawtooth', mtof(notes[i]), t, t + dur * 1.1 + 0.04);
  }
  function mArp(d, t, midi, vel) {
    const v = newVoice(d, vel, false);
    tone(v, F(v.out, 'lowpass', 5200, 0.7), 'square', mtof(midi), t, 0.002, 0.12, 0.25);
  }
  /** The alarm-like ticker of the tense layer. */
  function mTick(d, t, midi, vel) {
    const v = newVoice(d, vel, false);
    const freq = mtof(midi);
    tone(v, F(v.out, 'lowpass', 6000, 0.7), 'square', freq, t, 0.002, 0.18, 0.22);
    tone(v, v.out, 'triangle', freq * 2, t, 0.002, 0.1, 0.12);
  }
  function mKeys(d, t, notes, dur, vel) {
    const v = newVoice(d, vel, false);
    for (let i = 0; i < notes.length; i++) {
      const freq = mtof(notes[i]);
      tone(v, v.out, 'sine', freq, t, 0.004, dur, 0.13);
      tone(v, v.out, 'triangle', freq * 2, t, 0.003, dur * 0.5, 0.07);
      tone(v, v.out, 'sine', freq * 4, t, 0.002, 0.3, 0.06); // tine
    }
  }
  function mVibe(d, t, midi, dur, vel) {
    const v = newVoice(d, vel, false);
    const freq = mtof(midi);
    tone(v, v.out, 'sine', freq, t, 0.003, Math.max(0.4, dur * 1.6), 0.4);
    tone(v, v.out, 'sine', freq * 2, t, 0.002, 0.3, 0.1);
    tone(v, v.out, 'sine', freq * 4, t, 0.002, 0.15, 0.12);
    tone(v, v.out, 'triangle', freq, t, 0.003, 0.2, 0.1);
  }

  // -------------------------------------------------------------- songs
  /** One sixteenth of the race loop. `s.tense` pushes it: faster, four-on-the-floor, ticker. */
  function stepRace(s, d, step, t, sd) {
    const bar = step >> 4;
    const st = step & 15;
    const sec = bar >> 3; // 0 A, 1 B, 2 A', 3 B'
    const b8 = bar & 7;
    const inB = (sec & 1) === 1;
    const late = sec >= 2;
    const fill = b8 === 7;
    const tense = s.tense;
    const ci = (inB ? RACE_CHORDS_B : RACE_CHORDS_A).charCodeAt(b8) - 48;
    const root = RACE_ROOTS[ci];
    const voicing = RACE_VOICINGS[ci];

    // drums
    let kick;
    let snare;
    let hat;
    if (fill) {
      kick = 'x...x...x...x...';
      snare = inB ? '....x...xxxxxxxx' : '....x..x.x..xxxx';
      hat = 'x.x.x.x.........';
    } else if (inB || tense) {
      kick = 'x...x...x...x...';
      snare = '....x.......x...';
      hat = 'x.o.x.o.x.o.x.o.';
    } else {
      kick = b8 & 1 ? 'x.....x.x.....x.' : 'x.....x.x.......';
      snare = '....x.......x...';
      hat = late ? 'xxxxxxxxxxxxxxo.' : b8 & 1 ? 'x.x.x.x.x.x.x.o.' : 'x.x.x.x.x.x.x.x.';
    }
    if (kick.charCodeAt(st) === HIT) mKick(d, t, 0.95);
    if (snare.charCodeAt(st) === HIT) mSnare(d, t, fill && st > 4 ? 0.3 + (st - 4) * 0.032 : 0.65);
    const h = hat.charCodeAt(st);
    if (h === HIT) mHat(d, t, st & 1 ? 0.22 : 0.4, false);
    else if (h === OPEN) mHat(d, t, 0.36, true);
    if (st === 0 && b8 === 0) mCrash(d, t, 0.4);
    if (fill && inB && st >= 12) mTom(d, t, 0.6, 190 - (st - 12) * 28);

    // bass
    let bass;
    if (fill) bass = '0.0.0.0.7.7.c.c.';
    else if (inB) bass = b8 & 1 ? '0.c.0.c.0.c.7.c.' : '0.c.0.c.0.c.0.c7';
    else bass = b8 & 1 ? '0.00..0.c.0c.7.7' : '0.00..0.0.c0.7c.';
    const bc = bass.charCodeAt(st);
    if (bc !== DOT) mBass(d, t, root + digit(bc), sd * 1.5, 0.62);

    // chords: syncopated stabs in A, long pushes in B
    if (inB) {
      if (st === 0 || st === 8) mStab(d, t, voicing, sd * 6, 0.8, 2600);
    } else if (st === 3 || st === 6 || st === 11) {
      mStab(d, t, voicing, sd * 1.8, 1, 3200);
    }

    // lead (it rests for the first half of A' so the arpeggio can breathe)
    if (!(sec === 2 && b8 < 4)) {
      const line = (inB ? RACE_LEAD_B : RACE_LEAD_A)[b8];
      const lc = line.charCodeAt(st);
      if (lc !== DOT && lc !== DASH) {
        let len = 1;
        while (st + len < 16 && line.charCodeAt(st + len) === DASH) len++;
        const idx = digit(lc);
        mLead(d, t, RACE_SCALE[idx], len * sd * 0.9, 1, 0);
        if (sec === 3) mLead(d, t, RACE_SCALE[Math.min(idx + 2, 14)], len * sd * 0.9, 0.45, 0); // a third above
      }
    }
    if (late) mArp(d, t, voicing[RACE_ARP[st & 7]] + 12, st & 1 ? 0.35 : 0.5);
    if (tense && !(st & 1)) mTick(d, t, st & 2 ? 93 : 88, st & 2 ? 1 : 0.7); // urgent ticker
  }

  /** One sixteenth of the menu loop. */
  function stepMenu(s, d, step, t, sd) {
    const bar = (step >> 4) & 7;
    const st = step & 15;
    const ci = MENU_CHORDS.charCodeAt(bar) - 48;
    const root = MENU_ROOTS[ci];
    const voicing = MENU_VOICINGS[ci];
    if (st === 0 || st === 7 || st === 10) mKick(d, t, st ? 0.6 : 0.85);
    if (st === 4 || st === 12) mRim(d, t, 0.8);
    if ('x.x.x.xxx.x.x.xx'.charCodeAt(st) === HIT) mHat(d, t, st & 1 ? 0.2 : 0.32, false);
    if (bar === 7 && st === 14) mHat(d, t, 0.3, true);
    const bc = (bar & 1 ? '0.....0.7..c.0..' : '0.....0...c..7..').charCodeAt(st);
    if (bc !== DOT) mBass(d, t, root + digit(bc), st === 0 ? sd * 4.5 : sd * 1.8, 0.55);
    if (st === 0) mKeys(d, t, voicing, 1.6, 0.9);
    else if (st === 7) mKeys(d, t, voicing, 0.4, 0.45);
    else if (st === 10) mKeys(d, t, voicing, 0.9, 0.65);
    const line = MENU_LEAD[bar];
    const lc = line.charCodeAt(st);
    if (lc !== DOT && lc !== DASH) {
      let len = 1;
      while (st + len < 16 && line.charCodeAt(st + len) === DASH) len++;
      mVibe(d, t, MENU_SCALE[digit(lc)], len * sd, 1.1);
    }
  }

  /** Win stinger: rising A major run, IV, V, then a held tonic with a sparkle tail (about 3 s). */
  function stingWin(d, t) {
    const q = 0.105;
    mKick(d, t, 0.95);
    mBass(d, t, 45, q * 3, 0.62);
    mLead(d, t, 69, q * 0.9, 1, 0);
    mLead(d, t + q, 73, q * 0.9, 1, 0);
    mLead(d, t + 2 * q, 76, q * 0.9, 1, 0);
    mLead(d, t + 3 * q, 81, q * 1.6, 1, 0);
    let u = t + 5 * q;
    mSnare(d, u, 0.65);
    mStab(d, u, WIN_CHORDS[0], q * 2.4, 1, 3200);
    mBass(d, u, 38, q * 2, 0.62);
    mLead(d, u, 78, q * 2, 1, 0);
    u = t + 8 * q;
    mKick(d, u, 0.95);
    mSnare(d, u, 0.65);
    mStab(d, u, WIN_CHORDS[1], q * 2.4, 1, 3200);
    mBass(d, u, 40, q * 2, 0.62);
    mLead(d, u, 80, q * 2, 1, 0);
    u = t + 11 * q;
    mKick(d, u, 0.95);
    mCrash(d, u, 0.4);
    mStab(d, u, WIN_CHORDS[2], 1.7, 1, 4000);
    mBass(d, u, 45, 1.1, 0.62);
    mLead(d, u, 81, 1.2, 1, 0);
    mLead(d, u, 85, 1.2, 0.5, 0);
    for (let i = 0; i < 4; i++) mArp(d, u + (i + 2) * q, WIN_TAIL[i], 0.7);
  }

  /** Lose stinger: three falling notes in A minor, then a drooping low chord (about 2.7 s). */
  function stingLose(d, t) {
    const q = 0.16;
    mStab(d, t, LOSE_CHORDS[0], 0.5, 0.8, 1800);
    mBass(d, t, 45, 0.3, 0.6);
    mLead(d, t, 76, 0.26, 0.9, 0);
    mLead(d, t + 2 * q, 74, 0.26, 0.9, 0);
    mLead(d, t + 4 * q, 72, 0.26, 0.9, 0);
    mStab(d, t + 4 * q, LOSE_CHORDS[1], 0.45, 0.8, 1600);
    mBass(d, t + 4 * q, 41, 0.3, 0.6);
    const u = t + 6 * q;
    mLead(d, u, 69, 1.2, 0.9, -220);
    mStab(d, u, LOSE_CHORDS[2], 1.6, 0.9, 1400);
    mBass(d, u, 33, 1.2, 0.7);
    mTom(d, u, 0.7, 95);
    mTom(d, u + 0.36, 0.6, 72);
  }

  // -------------------------------------------------------------- music scheduler
  const stepSeconds = (s) => 15 / (s.menu ? MENU_BPM : s.tense ? TENSE_BPM : RACE_BPM);

  /** Schedule every step of the current song that starts before the lookahead horizon. */
  function scheduleSong(now) {
    const s = song;
    if (!s || !s.loop) return;
    const total = s.menu ? MENU_STEPS : RACE_STEPS;
    const horizon = isOffline ? renderEnd : now + LOOKAHEAD;
    if (s.time < now - 0.03) { // the timer was throttled: skip the missed steps silently
      const missed = Math.ceil((now + 0.05 - s.time) / stepSeconds(s));
      s.time += missed * stepSeconds(s);
      s.step = (s.step + missed) % total;
    }
    while (s.time < horizon) {
      const sd = stepSeconds(s);
      if (s.menu) stepMenu(s, s.gain, s.step, s.time + (s.step & 1 ? sd * MENU_SWING : 0), sd);
      else stepRace(s, s.gain, s.step, s.time, sd);
      s.time += sd;
      s.step = (s.step + 1) % total;
    }
  }

  function tick() {
    if (!graph || paused || failure) return;
    try {
      const now = ctx.currentTime;
      for (let i = dying.length - 1; i >= 0; i--) {
        if (dying[i].at <= now) {
          dying[i].node.disconnect();
          dying.splice(i, 1);
        }
      }
      scheduleSong(now);
    } catch (err) {
      fail(err);
    }
  }
  function startTimer() {
    if (!timer && graph && !failure && !isOffline && !paused) timer = setInterval(tick, TICK_MS);
  }
  function stopTimer() {
    if (timer) clearInterval(timer);
    timer = 0;
  }

  function stopSong(now) {
    if (!song) return;
    song.gain.gain.setTargetAtTime(0, now, 0.09);
    dying.push({ node: song.gain, at: now + 0.8 });
    song = null;
  }
  function startSong(mode, now) {
    const gain = G(graph.musicBus, mode === 'menu' ? 1.3 : 1);
    const t0 = now + 0.05 + startDelay(now);
    song = {
      mode, gain, step: 0, time: t0,
      menu: mode === 'menu', tense: mode === 'tense', loop: mode !== 'win' && mode !== 'lose',
    };
    if (mode === 'win') stingWin(gain, t0);
    else if (mode === 'lose') stingLose(gain, t0);
    else scheduleSong(now);
  }
  const isDrive = (mode) => mode === 'race' || mode === 'tense';

  /** Bring what is playing in line with the requested mode and the music switch. */
  function applyMusic() {
    if (!graph || failure) return;
    try {
      const want = musicEnabled ? requestedMusic : 'off';
      const have = song ? song.mode : 'off';
      if (want === have) return;
      const now = ctx.currentTime;
      if (song && !isOffline && isDrive(want) && isDrive(have)) {
        song.mode = want; // race <-> tense: same loop, same position, new tempo and layers
        song.tense = want === 'tense';
        return;
      }
      stopSong(now);
      if (want !== 'off') startSong(want, now);
    } catch (err) {
      fail(err);
    }
  }

  /**
   * Switch the music.
   * @param {'off'|'menu'|'race'|'tense'|'win'|'lose'} mode
   */
  function music(mode) {
    if (MUSIC_MODES.indexOf(mode) < 0) {
      if (!warned['music:' + mode]) {
        warned['music:' + mode] = true;
        if (typeof console !== 'undefined') console.warn('[audio] unknown music mode:', mode);
      }
      return;
    }
    // A stinger that cannot play right now is dropped rather than played late.
    const stinger = mode === 'win' || mode === 'lose';
    requestedMusic = stinger && (!graph || !musicEnabled) ? 'off' : mode;
    applyMusic();
  }

  // -------------------------------------------------------------- continuous sounds
  /** setTargetAtTime, skipped when the target has not moved since the last call. */
  function aim(param, slot, value, now, tc) {
    const prev = lastAim[slot];
    if (prev === prev && Math.abs(value - prev) <= 1e-3 * (Math.abs(prev) + 1e-3)) return;
    lastAim[slot] = value;
    param.setTargetAtTime(value, now, tc);
  }

  /**
   * Drive the engine, skid, wind and nitro sounds. Call once per frame while racing.
   * @param {number} dt Seconds since the previous call.
   * @param {{ active?: boolean, rpm?: number, throttle?: number, speed?: number, skid?: number,
   *   surface?: string, airborne?: boolean, boost?: boolean, damage?: number }} state
   */
  function update(dt, state) {
    if (!graph || failure) return;
    try {
      const s = state || IDLE;
      const e = graph.engine;
      const now = ctx.currentTime;
      const active = !!s.active && sfxEnabled;
      // Every target below is smoothed over 35 ms or more, so about 30 updates a second
      // are plenty: skip the frames in between (matters on 120 Hz screens).
      sinceUpdate += dt > 0 ? (dt < 0.1 ? dt : 0.1) : 1 / 60;
      if (active === wasActive && sinceUpdate < 0.03) return;
      const step = sinceUpdate;
      sinceUpdate = 0;
      aim(e.out.gain, S_OUT, active ? 1 : 0, now, 0.08);
      if (!active && !wasActive) return;
      wasActive = active;

      const rpm = clamp01(s.rpm);
      const throttle = clamp01(s.throttle);
      const speed = clamp01(s.speed);
      const damage = clamp01(s.damage);
      const airborne = !!s.airborne;
      const boost = !!s.boost;
      const skid = airborne ? 0 : clamp01(s.skid);
      const surface = s.surface;
      const loose = surface === 'grass' || surface === 'dirt';
      const load = airborne ? throttle * 0.3 : throttle; // wheels in the air: the engine freewheels

      // Engine. Damage makes the revs flutter and the firing-cycle wobble deeper.
      flutter += ((Math.random() - 0.5) * damage * 0.09 - flutter) * Math.min(1, step * 14);
      const f = (45 + 145 * rpm) * (1 + flutter);
      aim(e.saw.frequency, S_SAW, f, now, 0.035);
      aim(e.sq.frequency, S_SQ, f * 0.503, now, 0.035);
      aim(e.sub.frequency, S_SUB, f, now, 0.035);
      aim(e.trem.frequency, S_TREM, f * 0.25, now, 0.05);
      aim(e.lp.frequency, S_LP, 520 + rpm * 800 + load * (600 + 1700 * rpm) + (boost ? 700 : 0), now, 0.05);
      aim(e.lp.Q, S_LP_Q, 1.2 + load * 2.2, now, 0.05);
      aim(e.bark.frequency, S_BARK_F, 600 + 3 * f, now, 0.05);
      aim(e.barkG.gain, S_BARK, 5.5 - 2.5 * rpm + 0.5 * load, now, 0.05);
      const level = (0.3 + 0.26 * load) * (0.75 + 0.25 * rpm) * (boost ? 1.15 : 1);
      aim(e.amp.gain, S_AMP, level, now, 0.05);
      const wobble = Math.min(0.9, 0.2 + 0.2 * (1 - load) + 0.5 * damage);
      aim(e.tremDepth.gain, S_TREM_DEPTH, level * wobble, now, 0.06);
      aim(e.nzG.gain, S_NZ, 0.2 + 0.35 * load * rpm + 0.35 * damage, now, 0.06);
      aim(e.nzBp.frequency, S_NZ_BP, 600 + rpm * 2400, now, 0.06);

      // Misfires: the engine cuts out for a moment, then pops.
      if (active && damage > 0.6) {
        misfireIn -= step;
        if (misfireIn <= 0) {
          misfireIn = 0.1 + Math.random() * (1.6 - damage) * 0.9;
          const back = now + 0.04 + Math.random() * 0.03;
          e.mis.gain.setTargetAtTime(0.12, now, 0.006);
          e.mis.gain.setTargetAtTime(1, back, 0.02);
          e.popG.gain.setTargetAtTime(0.3, back, 0.004);
          e.popG.gain.setTargetAtTime(0, back + 0.015, 0.02);
        }
      }

      // Nitro: the whistle climbs while the boost lasts.
      aim(e.boostG.gain, S_BOOST, boost ? 0.1 : 0, now, boost ? 0.15 : 0.1);
      aim(e.boostOsc.frequency, S_BOOST_F, boost ? 2300 + 900 * rpm : 900, now, boost ? 0.7 : 0.2);
      aim(e.roarG.gain, S_ROAR, boost ? 0.6 : 0, now, 0.12);
      aim(e.roarBp.frequency, S_ROAR_F, boost ? 1200 : 450, now, boost ? 0.6 : 0.2);

      // Skid: screech on hard ground, gravelly hiss on loose ground.
      const concrete = surface === 'concrete';
      const sk = skid * (0.65 + 0.35 * skid);
      const pitch = (concrete ? 2150 : 1750) + skid * 260;
      aim(e.sk1G.gain, S_SK1, loose ? 0 : sk * (concrete ? 1.6 : 2), now, 0.05);
      aim(e.sk1Bp.frequency, S_SK1_F, pitch, now, 0.08);
      aim(e.sk1bBp.frequency, S_SK1B_F, pitch * 1.52, now, 0.08);
      aim(e.sk2G.gain, S_SK2, sk * (loose ? (surface === 'dirt' ? 1.1 : 0.8) : 0.08), now, 0.05);
      aim(e.sk2Bp.frequency, S_SK2_F, surface === 'dirt' ? 1500 : loose ? 2900 : 3600, now, 0.1);

      // Wind and road rumble follow speed.
      aim(e.windG.gain, S_WIND, speed * speed * 0.3, now, 0.1);
      aim(e.windBp.frequency, S_WIND_F, 350 + speed * 1500, now, 0.1);
      aim(e.roadG.gain, S_ROAD, airborne ? 0 : speed * (loose ? 2 : 0.6), now, 0.08);
    } catch (err) {
      fail(err);
    }
  }

  // -------------------------------------------------------------- lifecycle and settings
  function createContext() {
    const Ctor = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!Ctor) return null;
    try {
      return new Ctor({ latencyHint: 'interactive' });
    } catch (err) {
      return new Ctor();
    }
  }
  // The context changes state some time after it was asked to, and until then `state` still shows the
  // old one. `paused` is the state that is wanted; whenever a request lands, the opposite request is
  // made if `paused` changed in the meantime.
  const afterSleep = () => {
    if (paused || !graph || disposed) return;
    try {
      wake(); // resume() arrived while the context was still stopping
    } catch (err) {
      // retried on the next key press or tap
    }
  };
  function sleep() {
    if (!ctx || isOffline || !ctx.suspend || ctx.state !== 'running') return;
    const p = ctx.suspend();
    if (p && p.then) p.then(afterSleep, noop);
  }
  const afterWake = () => {
    if (ctx) warmUntil = ctx.currentTime + 0.25;
    if (paused) sleep(); // pause() arrived while the context was still starting
  };
  /** Ask a suspended or interrupted context to run (Safari starts suspended). */
  function wake() {
    if (!ctx || isOffline || !ctx.resume || ctx.state === 'running' || ctx.state === 'closed') return;
    startingUntil = wallClock() + START_GRACE_MS;
    const p = ctx.resume();
    if (p && p.then) p.then(afterWake, noop);
  }
  // Once unlocked, any later key press or tap restarts a context the browser stopped by
  // itself (iOS interrupts audio for calls, alarms and screen locks).
  function onGesture() {
    if (paused || !ctx || ctx.state === 'running') return;
    try {
      wake();
    } catch (err) {
      // retried on the next gesture
    }
  }
  function watchGestures(on) {
    if (external || typeof window === 'undefined' || !window.addEventListener) return;
    for (let i = 0; i < GESTURES.length; i++) {
      if (on) window.addEventListener(GESTURES[i], onGesture, { capture: true, passive: true });
      else window.removeEventListener(GESTURES[i], onGesture, true);
    }
  }
  /** Glide a gain to a new value without a click. */
  function ramp(param, value) {
    try {
      param.setTargetAtTime(value, ctx.currentTime, 0.03);
    } catch (err) {
      fail(err);
    }
  }

  /**
   * Start the audio system. Must be called from a user gesture (key press, tap, click).
   * Safe to call again: later calls only make sure the context is running.
   */
  function unlock() {
    if (disposed || failure) return;
    try {
      const first = !graph;
      if (first) {
        ctx = external || createContext();
        if (!ctx) return;
        isOffline = typeof ctx.startRendering === 'function';
        if (isOffline) renderEnd = ctx.length / ctx.sampleRate;
        // one device buffer (plus a render quantum) of headroom for every new sound
        lead = Math.min(0.04, Math.max(0.005, ctx.baseLatency > 0 ? ctx.baseLatency : 0.006)) + 0.003;
        buildGraph();
      }
      // Safari only lets a context start inside a gesture, so the first call wakes it even
      // when the game is paused; wake() then puts it straight back to sleep.
      if (first || !paused) wake();
      if (first) {
        watchGestures(true);
        startTimer();
        applyMusic();
      }
    } catch (err) {
      fail(err);
    }
  }

  /** Master mute with a short fade. Remembered across pause / resume. */
  function setMuted(value) {
    muted = !!value;
    if (graph && !failure) ramp(graph.mute.gain, muted ? 0 : 1);
  }
  /** Turn the music on or off. A looping mode resumes when it is turned back on. */
  function setMusicEnabled(value) {
    musicEnabled = !!value;
    if (!musicEnabled && (requestedMusic === 'win' || requestedMusic === 'lose')) requestedMusic = 'off';
    applyMusic();
  }
  /** Turn effects and the engine on or off. */
  function setSfxEnabled(value) {
    sfxEnabled = !!value;
    if (!graph || failure) return;
    ramp(graph.sfxBus.gain, sfxEnabled ? SFX_LEVEL : 0);
    ramp(graph.engineBus.gain, sfxEnabled ? ENGINE_LEVEL : 0);
  }
  /** Master volume, 0..1. */
  function setMasterVolume(value) {
    if (typeof value !== 'number' || value !== value) return;
    masterVolume = clamp01(value);
    if (graph && !failure) ramp(graph.master.gain, masterVolume * MASTER_TRIM);
  }

  /** Suspend all audio (pause menu, hidden tab). Safe in any state. */
  function pause() {
    paused = true;
    stopTimer();
    try {
      sleep();
    } catch (err) {
      // a context that cannot suspend just keeps running
    }
  }
  /** Resume after pause(). Safe in any state. */
  function resume() {
    paused = false;
    if (!graph || disposed) return;
    try {
      wake();
    } catch (err) {
      // nothing to do: the next unlock() retries
    }
    startTimer();
  }

  /** Stop everything and release the context (unless it was supplied by the caller). */
  function dispose() {
    if (disposed) return;
    disposed = true;
    stopTimer();
    watchGestures(false);
    if (graph) {
      try {
        const sources = graph.engine.sources;
        for (let i = 0; i < sources.length; i++) sources[i].stop();
        graph.master.disconnect();
        graph.clip.disconnect();
      } catch (err) {
        // the context is already gone
      }
    }
    if (ctx && !external && ctx.close && ctx.state !== 'closed') {
      try {
        const p = ctx.close();
        if (p && p.catch) p.catch(noop);
      } catch (err) {
        // already closing
      }
    }
    song = null;
    voices.length = 0;
    dying.length = 0;
    graph = null;
    ctx = null;
  }

  const api = {
    unlock,
    play,
    update,
    music,
    setMuted,
    setMusicEnabled,
    setSfxEnabled,
    setMasterVolume,
    pause,
    resume,
    dispose,
    get unlocked() { return graph !== null && failure === null; },
    get muted() { return muted; },
    get musicEnabled() { return musicEnabled; },
    get sfxEnabled() { return sfxEnabled; },
    /** First internal error, or null. After an error the audio stays silent. */
    get error() { return failure; },
    /** Diagnostics for tests: one-shots sounding, voices not yet released, nodes awaiting cleanup, music, context. */
    get stats() {
      return {
        voices: voices.length,
        live: liveVoices,
        fading: dying.length,
        music: song ? song.mode : 'off',
        step: song ? song.step : 0,
        state: ctx ? ctx.state : 'none',
        time: ctx ? ctx.currentTime : 0,
      };
    },
  };
  if (external) unlock();
  return api;
}
