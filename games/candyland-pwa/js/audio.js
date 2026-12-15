// All sound is synthesised with WebAudio at runtime: no audio files to ship.
import { data } from './store.js';

let ctx = null, sfxBus = null, musicBus = null, noiseBuf = null;
let musicTimer = 0, nextBar = 0, bar = 0;

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(ctx.destination);
    const n = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, n, n);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  syncMusic();
}

function tone({ f = 440, f2, type = 'sine', t = 0.12, v = 0.2, a = 0.006, d = 0, bus, vib }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + d;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + t);
  if (vib) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = vib; lg.gain.value = f * 0.06; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + t + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  o.connect(g); g.connect(bus || sfxBus);
  o.start(t0); o.stop(t0 + t + 0.05);
}

function noise({ t = 0.2, v = 0.2, f = 1200, f2, q = 1, type = 'bandpass', d = 0, a = 0.005 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + d;
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t0);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + t);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  s.connect(fl); fl.connect(g); g.connect(sfxBus);
  s.start(t0, Math.random()); s.stop(t0 + t + 0.05);
}

const NOTE = (n) => 261.63 * Math.pow(2, n / 12); // semitones from middle C

const SFX = {
  pick: () => tone({ f: 480, f2: 820, t: 0.09, type: 'triangle', v: 0.18 }),
  drop: () => { tone({ f: 210, f2: 110, t: 0.11, v: 0.25 }); noise({ t: 0.05, v: 0.06, f: 500 }); },
  tap: () => tone({ f: 660, f2: 520, t: 0.06, type: 'triangle', v: 0.14 }),
  pop: () => { tone({ f: 900, f2: 300, t: 0.07, v: 0.25 }); noise({ t: 0.04, v: 0.12, f: 2500 }); },
  munch: () => { for (let i = 0; i < 3; i++) noise({ t: 0.07, v: 0.22, f: 1800 - i * 300, q: 2, d: i * 0.13 }); },
  gulp: () => { for (let i = 0; i < 2; i++) tone({ f: 260, f2: 520, t: 0.12, v: 0.2, d: i * 0.2 }); },
  boing: () => tone({ f: 170, f2: 560, t: 0.28, type: 'triangle', v: 0.22, vib: 26 }),
  ding: () => { tone({ f: 1568, t: 0.7, v: 0.14 }); tone({ f: 2093, t: 0.5, v: 0.08 }); },
  click: () => noise({ t: 0.03, v: 0.18, f: 3000, q: 3 }),
  open: () => { tone({ f: 190, f2: 300, t: 0.16, type: 'sawtooth', v: 0.05 }); noise({ t: 0.06, v: 0.08, f: 800 }); },
  close: () => { tone({ f: 150, f2: 80, t: 0.1, v: 0.25 }); noise({ t: 0.05, v: 0.1, f: 400 }); },
  splash: () => { noise({ t: 0.45, v: 0.22, f: 2600, f2: 500, q: 0.7 }); tone({ f: 500, f2: 160, t: 0.2, v: 0.1 }); },
  water: () => noise({ t: 0.9, v: 0.1, f: 3200, f2: 2400, q: 0.5 }),
  flush: () => { noise({ t: 1.4, v: 0.2, f: 1600, f2: 240, q: 0.8 }); tone({ f: 140, f2: 70, t: 1.1, v: 0.08, type: 'triangle' }); },
  beep: () => tone({ f: 1250, t: 0.09, type: 'square', v: 0.07 }),
  cash: () => { tone({ f: 1760, t: 0.5, v: 0.12 }); tone({ f: 2637, t: 0.4, v: 0.08, d: 0.07 }); noise({ t: 0.12, v: 0.08, f: 5000, q: 4 }); },
  woof: () => { for (let i = 0; i < 2; i++) { tone({ f: 330, f2: 190, t: 0.13, type: 'sawtooth', v: 0.14, d: i * 0.2 }); noise({ t: 0.1, v: 0.08, f: 700, d: i * 0.2 }); } },
  meow: () => { tone({ f: 620, f2: 940, t: 0.18, type: 'triangle', v: 0.16 }); tone({ f: 940, f2: 520, t: 0.3, type: 'triangle', v: 0.16, d: 0.17 }); },
  giggle: () => { const b = 520 + Math.random() * 160; [0, 3, 5, 3, 7].forEach((n, i) => tone({ f: b * Math.pow(2, n / 12), f2: b * Math.pow(2, (n + 2) / 12), t: 0.08, type: 'triangle', v: 0.14, d: i * 0.085 })); },
  yay: () => [0, 4, 7, 12].forEach((n, i) => tone({ f: NOTE(n + 12), t: 0.22, type: 'triangle', v: 0.14, d: i * 0.08 })),
  whoosh: () => noise({ t: 0.3, v: 0.16, f: 500, f2: 3200, q: 1.2 }),
  slide: () => noise({ t: 0.7, v: 0.12, f: 2600, f2: 700, q: 1.5 }),
  sparkle: () => { for (let i = 0; i < 6; i++) tone({ f: 1400 + Math.random() * 2200, t: 0.25, v: 0.07, d: i * 0.05 }); },
  squeak: () => tone({ f: 850, f2: 1500, t: 0.14, type: 'triangle', v: 0.16 }),
  honk: () => { tone({ f: 392, t: 0.22, type: 'square', v: 0.07 }); tone({ f: 494, t: 0.22, type: 'square', v: 0.07 }); },
  toot: () => { tone({ f: 523, t: 0.16, type: 'sawtooth', v: 0.07 }); tone({ f: 659, t: 0.3, type: 'sawtooth', v: 0.07, d: 0.16 }); },
  roar: () => { tone({ f: 160, f2: 70, t: 0.55, type: 'sawtooth', v: 0.14, vib: 30 }); noise({ t: 0.5, v: 0.1, f: 400 }); },
  drum: () => { tone({ f: 190, f2: 60, t: 0.18, v: 0.35 }); noise({ t: 0.09, v: 0.12, f: 1800 }); },
  strum: () => [0, 4, 7, 12].forEach((n, i) => tone({ f: NOTE(n - 5), t: 0.7, type: 'sawtooth', v: 0.05, d: i * 0.03 })),
  ribbit: () => { for (let i = 0; i < 2; i++) tone({ f: 190, f2: 320, t: 0.11, type: 'square', v: 0.07, d: i * 0.14, vib: 40 }); },
  launch: () => { noise({ t: 0.7, v: 0.16, f: 300, f2: 4200, q: 1 }); tone({ f: 200, f2: 1400, t: 0.6, type: 'triangle', v: 0.1 }); },
  yuck: () => tone({ f: 300, f2: 150, t: 0.35, type: 'sawtooth', v: 0.08, vib: 14 }),
  brr: () => tone({ f: 700, f2: 900, t: 0.35, type: 'triangle', v: 0.1, vib: 22 }),
  snip: () => { noise({ t: 0.04, v: 0.16, f: 4500, q: 4 }); noise({ t: 0.04, v: 0.16, f: 5200, q: 4, d: 0.09 }); },
  boo: () => tone({ f: 420, f2: 240, t: 0.5, type: 'sine', v: 0.16, vib: 7 }),
  bubbles: () => { for (let i = 0; i < 5; i++) tone({ f: 500 + Math.random() * 900, f2: 1600, t: 0.07, v: 0.1, d: i * 0.07 }); },
  zip: () => tone({ f: 300, f2: 1200, t: 0.14, type: 'triangle', v: 0.12 }),
  tick: () => tone({ f: 1000, t: 0.03, type: 'square', v: 0.05 }),
  trumpet: () => { tone({ f: 330, f2: 660, t: 0.5, type: 'sawtooth', v: 0.1, vib: 18 }); tone({ f: 495, f2: 880, t: 0.45, type: 'square', v: 0.04, d: 0.05 }); },
  chirp: () => { for (let i = 0; i < 3; i++) tone({ f: 2200 + i * 300, f2: 3200, t: 0.07, v: 0.1, d: i * 0.1 }); },
  monkey: () => { for (let i = 0; i < 4; i++) tone({ f: 700 + (i % 2) * 400, f2: 1100 + (i % 2) * 300, t: 0.09, type: 'triangle', v: 0.13, d: i * 0.1 }); },
  baa: () => tone({ f: 420, f2: 360, t: 0.5, type: 'sawtooth', v: 0.09, vib: 16 }),
  hiss: () => noise({ t: 0.6, v: 0.12, f: 6000, q: 0.8 }),
  quack: () => { for (let i = 0; i < 2; i++) tone({ f: 520, f2: 380, t: 0.1, type: 'sawtooth', v: 0.09, d: i * 0.16 }); },
  game: () => [0, 7, 12, 7, 16, 12, 19, 24].forEach((n, i) => tone({ f: NOTE(n + 12), t: 0.09, type: 'square', v: 0.06, d: i * 0.09 })),
  tune: () => [0, 4, 7, 12, 9, 7, 4, 7, 0].forEach((n, i) => tone({ f: NOTE(n), t: 0.3, type: 'triangle', v: 0.14, d: i * 0.2 })),
  fire: () => noise({ t: 0.7, v: 0.1, f: 900, f2: 400, q: 0.6 }),
};

export function sfx(name) {
  if (!ctx || !data.opts.sfx) return;
  const fn = SFX[name];
  if (fn) fn();
}

// Says a word out loud with the device's own built-in voice (no network).
// Quietly does nothing on devices that have no voice installed.
export function speak(text) {
  if (!data.opts.sfx) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.8; u.pitch = 1.15;
    synth.speak(u);
  } catch { /* no voice available */ }
}

export function note(n, type = 'triangle') {
  if (!ctx || !data.opts.sfx) return;
  tone({ f: NOTE(n), t: 0.6, type, v: 0.16 });
  tone({ f: NOTE(n + 12), t: 0.3, type: 'sine', v: 0.05 });
}

// ---------- background music: a small generated loop ----------

const CHORDS = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]];
const TUNE = [
  [12, null, 16, 19, null, 16, 12, null], [21, null, 16, null, 12, 16, null, 14], [17, 12, null, 17, 21, null, 17, null], [19, null, 14, 19, 23, null, 19, 14],
  [24, null, 19, 16, null, 19, 24, null], [21, 17, null, 12, 17, null, 21, 17], [14, null, 17, 21, null, 17, 14, null], [19, 23, 19, null, 14, null, 11, null],
];
const BAR = 1.92; // seconds per bar

function scheduleBar(i, t0) {
  const ch = CHORDS[i % CHORDS.length], mel = TUNE[i % TUNE.length], step = BAR / 8;
  tone({ f: NOTE(ch[0] - 24), t: BAR * 0.95, type: 'triangle', v: 0.5, d: t0 - ctx.currentTime, bus: musicBus, a: 0.03 });
  for (let k = 0; k < 4; k++) {
    tone({ f: NOTE(ch[k % 3] - 12), t: step * 1.6, type: 'sine', v: 0.22, d: t0 - ctx.currentTime + k * step * 2 + step, bus: musicBus });
  }
  mel.forEach((n, k) => {
    if (n == null) return;
    tone({ f: NOTE(n), t: step * 1.7, type: 'triangle', v: 0.3, d: t0 - ctx.currentTime + k * step, bus: musicBus });
  });
}

function pump() {
  if (!ctx || ctx.state !== 'running') return;
  if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.08;
  while (nextBar < ctx.currentTime + 0.6) {
    scheduleBar(bar++, nextBar);
    nextBar += BAR;
  }
}

export function syncMusic() {
  const want = !!(ctx && data.opts.music && !document.hidden);
  if (want && !musicTimer) { musicTimer = setInterval(pump, 200); pump(); }
  if (!want && musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
  syncMusic();
});
