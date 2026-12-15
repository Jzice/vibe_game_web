// All sound is synthesized with WebAudio — no audio files needed.
export class Soundscape {
  constructor() {
    this.ctx = null; this.master = null; this.enabled = false; this.nodes = [];
    this.last = {}; // per-creature-type throttle
  }
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0; this.master.connect(this.ctx.destination);
    // --- ambience: wind + birds ---
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const d = buf.getChannelData(0); let lastV = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; lastV = (lastV + 0.02 * w) / 1.02; d[i] = lastV * 3.5; }
    const wind = this.ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const wg = this.ctx.createGain(); wg.gain.value = 0.5;
    wind.connect(lp).connect(wg).connect(this.master); wind.start();
    // slow LFO on wind level
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = this.ctx.createGain(); lg.gain.value = 0.25;
    lfo.connect(lg).connect(wg.gain); lfo.start();
    // birds chirp loop
    const chirp = () => { if (!this.enabled) { setTimeout(chirp, 1500); return; } this.chirp(); setTimeout(chirp, 900 + Math.random() * 3500); };
    setTimeout(chirp, 1200);
    // space hum for the alien half
    const hum = this.ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 52;
    const hum2 = this.ctx.createOscillator(); hum2.type = 'sine'; hum2.frequency.value = 52.7;
    const hg = this.ctx.createGain(); hg.gain.value = 0.06; hum.connect(hg); hum2.connect(hg); hg.connect(this.master); hum.start(); hum2.start();
  }
  setEnabled(on) {
    this.init();
    if (!this.ctx) return;
    this.enabled = on;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(on ? 0.8 : 0, this.ctx.currentTime + 0.8);
  }
  toggle() { this.setEnabled(!this.enabled); return this.enabled; }
  // generic helpers --------------------------------------------------------
  noiseBurst(dur, freq, q, gain, type = 'bandpass', when = 0) {
    const c = this.ctx, n = c.createBufferSource(); const len = Math.max(1, (dur * c.sampleRate) | 0);
    const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); const t = c.currentTime + when; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(f).connect(g).connect(this.master); n.start(t); n.stop(t + dur + 0.05);
  }
  tone(freq, dur, gain, type = 'sine', when = 0, slideTo = null) {
    const c = this.ctx; const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + when);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + when + dur);
    const g = c.createGain(); const t = c.currentTime + when; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  // per-creature calls, throttled -----------------------------------------
  creature(kind, dist) {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now(); const min = { growl: 9000, howl: 14000, hiss: 7000, chirp: 3000, hum: 6000, baa: 8000, moo: 9000, cluck: 4000, ribbit: 4000, drone: 5000, zap: 2500, screech: 9000, thump: 7000 }[kind] ?? 6000;
    if (this.last[kind] && now - this.last[kind] < min) return;
    this.last[kind] = now;
    const v = Math.max(0.05, 1 - dist / 60) * 0.9;
    switch (kind) {
      case 'growl': this.noiseBurst(0.9, 140, 1.2, 0.5 * v, 'lowpass'); this.tone(70, 0.9, 0.25 * v, 'sawtooth', 0, 55); break;
      case 'howl': { const b = 0.3 * v; this.tone(320, 1.4, b, 'sine', 0, 520); this.tone(322, 1.4, b * .7, 'triangle', .05, 540); this.tone(510, 1.0, b * .5, 'sine', 1.0, 380); break; }
      case 'hiss': this.noiseBurst(0.8, 3200, 0.7, 0.35 * v, 'highpass'); break;
      case 'chirp': for (let i = 0; i < 3; i++) this.tone(2400 + Math.random() * 1200, 0.09, 0.12 * v, 'sine', i * 0.12, 3400); break;
      case 'hum': this.tone(110, 1.6, 0.2 * v, 'sine'); this.tone(165, 1.6, 0.12 * v, 'triangle'); break;
      case 'baa': this.tone(440, 0.5, 0.3 * v, 'sawtooth', 0, 380); this.noiseBurst(0.5, 1200, 2, 0.1 * v); break;
      case 'moo': this.tone(160, 1.3, 0.35 * v, 'sawtooth', 0, 110); this.tone(80, 1.3, 0.2 * v, 'sine', 0, 60); break;
      case 'cluck': for (let i = 0; i < 2; i++) this.noiseBurst(0.08, 1400, 3, 0.25 * v, 'bandpass', i * 0.15); break;
      case 'ribbit': this.tone(180, 0.18, 0.3 * v, 'square', 0, 120); this.tone(170, 0.16, 0.25 * v, 'square', 0.22, 110); break;
      case 'drone': this.tone(220, 2.2, 0.12 * v, 'sawtooth', 0, 230); this.tone(331, 2.2, 0.06 * v, 'sine'); break;
      case 'zap': this.tone(1800, 0.12, 0.2 * v, 'square', 0, 300); this.noiseBurst(0.15, 4000, 1, 0.15 * v); break;
      case 'screech': this.tone(900, 0.7, 0.25 * v, 'sawtooth', 0, 1500); this.noiseBurst(0.6, 2000, 2, 0.15 * v); break;
      case 'thump': this.tone(55, 0.5, 0.6 * v, 'sine', 0, 30); break;
      default: this.chirp();
    }
  }
  chirp() {
    if (!this.ctx) return; const n = 2 + (Math.random() * 3 | 0); const b = 1600 + Math.random() * 1500;
    for (let i = 0; i < n; i++) this.tone(b * (1 + Math.random() * .2), 0.08, 0.05, 'sine', i * 0.13, b * 1.5);
  }
  eat() { if (this.enabled) this.noiseBurst(0.25, 900, 1, 0.2); }
  step() { if (this.enabled) this.noiseBurst(0.08, 300, 1, 0.06, 'lowpass'); }
  feed() { if (this.enabled) { this.noiseBurst(0.12, 1200, 2, 0.2); this.tone(600, 0.15, 0.08, 'sine', 0.05, 900); } }
  click() { if (this.enabled) this.tone(1200, 0.05, 0.08, 'square'); }
  uiWhoosh() { if (this.enabled) this.noiseBurst(0.6, 600, 0.5, 0.12, 'bandpass'); }
  alienAlarm() { if (!this.enabled) return; for (let i = 0; i < 3; i++) { this.tone(880, 0.18, 0.12, 'square', i * 0.3); this.tone(660, 0.18, 0.1, 'square', i * 0.3 + 0.15); } }
}
