// DEAD SUMMER audio: everything is synthesized with the Web Audio API (no sample files).
// master -> compressor -> limiter -> soft clip -> out; buses: music / ambience / sfx; one convolver reverb whose
// procedurally generated impulse response is swapped for outdoors / buildings / subway.
// World sounds go through a fixed pool of 24 positional voices (panner + distance low-pass + reverb send).
const rr = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.random() * a.length | 0];
const NV = 24;
const SPACES = { out: { len: 0.7, decay: 5.5, dark: 0.55, wet: 0.1, taps: 0 }, in: { len: 1.0, decay: 4.2, dark: 0.35, wet: 0.24, taps: 4 }, sub: { len: 3.4, decay: 1.5, dark: 0.25, wet: 0.5, taps: 7 } };
const DMIN = [587.3, 698.5, 784, 880, 1046.5, 1174.7, 1396.9];
const CHORDS = [[146.8, 174.6, 220], [116.5, 174.6, 233.1], [98, 146.8, 233.1], [110, 138.6, 164.8]]; // Dm, Bb, Gm, A

export class AudioEngine {
  constructor(ctx) {
    const c = this.ctx = ctx, sr = c.sampleRate; this.t0 = 0; this.offline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext; this.vol = 0.8; this.muted = false;
    this.master = c.createGain(); this.master.gain.value = this.vol;
    // glue compressor with a slow attack (Chrome's compressor crushes fast noisy transients), then a soft-knee clipper as the brick wall:
    // linear up to 0.6, saturates smoothly toward 0.98 for anything hotter (input range ±2) -> the output can never clip
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -6; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.03; comp.release.value = 0.3;
    const pre = c.createGain(), post = c.createGain(), clip = c.createWaveShaper(), cv = new Float32Array(4097); pre.gain.value = 0.5; post.gain.value = 2;
    for (let i = 0; i < 4097; i++) { const u = i / 2048 - 1, a = Math.abs(u); cv[i] = Math.sign(u) * (a < 0.3 ? a : 0.3 + 0.19 * Math.tanh((a - 0.3) / 0.19)); } clip.curve = cv;
    this.master.connect(comp); comp.connect(pre); pre.connect(clip); clip.connect(post); post.connect(c.destination); this.comp = comp; this.clip = clip;
    this.bus = {}; for (const [k, g] of [['music', 0.32], ['amb', 0.5], ['sfx', 1]]) { const n = c.createGain(); n.gain.value = g; n.connect(this.master); this.bus[k] = n; }
    // reverb
    this.verbIn = c.createGain(); this.conv = c.createConvolver(); this.verbOut = c.createGain(); this.verbOut.gain.value = 1;
    this.verbOut.connect(this.master); this.irs = {}; this.space = null;
    if (this.offline) { this.verbs = {}; for (const k in SPACES) { const cv2 = c.createConvolver(), g = c.createGain(); g.gain.value = 0; this.verbIn.connect(cv2); cv2.connect(g); g.connect(this.verbOut); this.verbs[k] = { cv: cv2, g, set: false }; } }
    else { this.verbIn.connect(this.conv); this.conv.connect(this.verbOut); }
    this.setSpace('out', true);
    // noise tables (rendered once)
    const mk = (sec, f) => { const b = c.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0); f(d); return b; };
    this.buf = {
      w: mk(3, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }),
      p: mk(3, (d) => { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; } }),
      b: mk(3, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }),
    };
    // positional voice pool
    this.voices = [];
    for (let i = 0; i < NV; i++) {
      const v = { inp: c.createGain(), lp: c.createBiquadFilter(), pan: c.createPanner(), wet: c.createGain(), end: 0, pri: 0, sg: null, t: 0 };
      v.lp.type = 'lowpass'; v.lp.frequency.value = 18000; v.pan.panningModel = 'equalpower'; v.pan.distanceModel = 'inverse'; v.pan.refDistance = 3; v.pan.maxDistance = 120; v.pan.rolloffFactor = 1;
      v.inp.connect(v.lp); v.lp.connect(v.pan); v.pan.connect(this.bus.sfx); v.pan.connect(v.wet); v.wet.connect(this.verbIn); this.voices.push(v);
    }
    this.L = { x: 0, y: 1.6, z: 0 }; this.st = { night: 0, rain: 0, space: 'out' }; this.acc = 0; this.duck = 0; this.chase = 0; this.beds = false; this.log = null;
    this.tim = { mbox: 3, chord: 0, cr: 0, dog: 20, drip: 0, sdrip: 0, beat: 0, buzz: 4, plop: 0, thunder: 12 }; this.chordI = 0;
  }
  // ------------------------------------------------------------------ recorded one-shots (Pixabay, see CREDITS.md); decoded once, synth fallback if missing
  loadSamples(base = './assets/audio/') {
    this.smp ??= {}; if (typeof fetch === 'undefined') return Promise.resolve();
    return Promise.all(SAMPLES.map((n) => fetch(base + n + '.ogg').then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => ab && this.ctx.decodeAudioData(ab)).then((b) => { if (b) this.smp[n] = b; }).catch(() => {})));
  }
  // play a sample into o at t with random pitch (+-var) and gain (+-1.5 dB); returns its duration, or 0 when it is not loaded
  sp(o, t, name, { g = 1, vr = 0.03, rate = 1 } = {}) {
    const b = this.smp?.[name]; if (!b) return 0; const c = this.ctx, s2 = c.createBufferSource(), gn = c.createGain(), r = rate * (1 + (Math.random() * 2 - 1) * vr);
    s2.buffer = b; s2.playbackRate.value = r; gn.gain.value = g * Math.pow(10, (Math.random() * 2 - 1) * 1.5 / 20); s2.connect(gn); gn.connect(o); s2.start(t); return b.duration / r;
  }
  // ------------------------------------------------------------------ primitives
  env(g, t, a, d, peak) { const p = g.gain; p.setValueAtTime(0.0001, t); if (a > 0.0015) p.linearRampToValueAtTime(peak, t + a); else p.setValueAtTime(peak, t + 0.0005); p.exponentialRampToValueAtTime(0.0001, t + a + d); }
  nz(o, t, { n = 'w', ft = 'bandpass', f = 1000, f1 = 0, q = 1, a = 0.001, d = 0.1, g = 0.5, rate = 1 }) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain();
    s.buffer = this.buf[n]; s.loop = true; s.playbackRate.value = rate; fl.type = ft; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d); fl.Q.value = q;
    s.connect(fl); fl.connect(gn); gn.connect(o); this.env(gn, t, a, d, g); s.start(t, Math.random() * 2.5); s.stop(t + a + d + 0.05); return a + d;
  }
  tn(o, t, { w = 'sine', f = 440, f1 = 0, a = 0.001, d = 0.1, g = 0.3 }) {
    const c = this.ctx, s = c.createOscillator(), gn = c.createGain(); s.type = w; s.frequency.setValueAtTime(f, t); if (f1) s.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    s.connect(gn); gn.connect(o); this.env(gn, t, a, d, g); s.start(t); s.stop(t + a + d + 0.05); return a + d;
  }
  click(o, t, f, g) { this.nz(o, t, { ft: 'bandpass', f: Math.max(2200, f * 2), q: 0.8, d: 0.005, g: g }); this.ring(o, t, f * 1.9, 0.035, g * 0.5); return 0.05; }
  // metal resonance: a noise impulse through a narrow band-pass (no oscillator, so it rings like metal instead of beeping)
  ring(o, t, f, d, g, q = 22) { this.nz(o, t, { ft: 'bandpass', f, q, a: 0.0008, d, g: g * Math.sqrt(q) * 0.55 }); }
  // one mechanical event: sharp transient + metal ring(s) + optional low body thump
  mech(o, t, { tr = 0.6, f = 3200, f2 = 0, d = 0.06, rg = 0.5, body = 0, bf = 180 } = {}) { this.nz(o, t, { ft: 'bandpass', f: 4200, q: 0.8, d: 0.004, g: tr * 1.3 }); this.ring(o, t, f, d, rg); if (f2) this.ring(o, t, f2, d * 0.7, rg * 0.6); if (body) this.nz(o, t, { n: 'b', ft: 'lowpass', f: bf, d: 0.05, g: body }); }
  scrape(o, t, { f = 2200, f1 = 3400, d = 0.07, g = 0.25 } = {}) { this.nz(o, t, { ft: 'bandpass', f, f1, q: 3, a: d * 0.3, d: d * 0.7, g }); this.nz(o, t, { ft: 'bandpass', f: 5500, q: 1.2, a: d * 0.3, d: d * 0.7, g: g * 0.3 }); }
  // ------------------------------------------------------------------ reverb
  ir(kind) {
    if (this.irs[kind]) return this.irs[kind];
    const c = this.ctx, s = SPACES[kind], n = Math.floor(c.sampleRate * s.len), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) { const tt = i / c.sampleRate, w = Math.random() * 2 - 1; lp += (w - lp) * (1 - s.dark * Math.min(1, tt * 2 + 0.3)); d[i] = lp * Math.exp(-tt * s.decay) * Math.min(1, tt * 200); }
      for (let k = 0; k < s.taps; k++) { const i = Math.floor(c.sampleRate * (0.012 + k * 0.021 + Math.random() * 0.03)); if (i < n) d[i] += (Math.random() < 0.5 ? -1 : 1) * 0.5 * Math.exp(-k * 0.3); } }
    return (this.irs[kind] = b);
  }
  setSpace(kind, now, at) {
    if (this.space === kind) return; this.space = kind; const c = this.ctx, t = c.currentTime, s = SPACES[kind];
    if (this.verbs) { const T = at ?? t; for (const k in this.verbs) { const v = this.verbs[k]; if (k === kind && !v.set) { v.cv.buffer = this.ir(k); v.set = true; } v.g.gain.setTargetAtTime(k === kind ? 1 : 0, T, now ? 0.001 : 0.12); } return; }
    if (now) { this.conv.buffer = this.ir(kind); this.verbOut.gain.value = 1; return; }
    this.verbOut.gain.setTargetAtTime(0, t, 0.04); setTimeout(() => { if (this.space !== kind) return; this.conv.buffer = this.ir(kind); this.verbOut.gain.setTargetAtTime(1, this.ctx.currentTime, 0.15); }, 140);
    this.baseWet = s.wet;
  }
  // ------------------------------------------------------------------ voices
  voice(pri, x, y, z, ref = 3, bright = 1, at = this.ctx.currentTime) {
    const c = this.ctx, now = at; let best = null;
    for (const v of this.voices) { if (v.end <= now) { best = v; break; } if (v.pri <= pri && (!best || v.pri < best.pri || (v.pri === best.pri && v.t < best.t))) best = v; }
    if (!best) return null; const v = best;
    if (v.sg) { if (now - c.currentTime > 0.05) v.sg.gain.setValueAtTime(0, now); else v.sg.disconnect(); } const sg = c.createGain(); sg.connect(v.inp); v.sg = sg; v.pri = pri; v.t = now; v.end = now + 3;
    const L = this.L, dx = x - L.x, dy = y - L.y, dz = z - L.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const P = v.pan; if (P.positionX) { P.positionX.setValueAtTime(x, now); P.positionY.setValueAtTime(y, now); P.positionZ.setValueAtTime(z, now); } else P.setPosition(x, y, z);
    P.refDistance = ref; v.lp.frequency.setValueAtTime(Math.max(900, Math.min(18000, 18000 * Math.pow(Math.max(1, ref * 2.5) / Math.max(dist, 1), 1.1) * bright)), now);
    v.wet.gain.setValueAtTime((SPACES[this.space].wet) + Math.min(0.5, dist / 70), now);
    return { o: sg, v, dist };
  }
  // play a sound: kind, world position (x,y,z), params. Returns nothing; safe to call at any rate (voice-capped).
  play(kind, x = this.L.x, y = this.L.y, z = this.L.z, p = {}) {
    this.log?.push(kind); const R = RECIPES[kind]; if (!R) return; const t = this.ctx.currentTime + 0.005 + (p.delay || 0), vc = this.voice(R.pri, x, y, z, R.ref, p.bright ?? ((R.bright && !(this.smp?.pistol_mag_in && (kind === 'magIn' || kind === 'magOut'))) ? R.bright : 1), t); if (!vc) return;
    const dur = R.fn.call(this, vc.o, t, p, vc.dist); vc.v.end = t + dur + 0.25; vc.o.gain.setValueAtTime((R.g ?? 1) * (p.g ?? 1), t - 0.004);
    if (R.duck) this.duck = Math.max(this.duck, R.duck);
  }
  // ------------------------------------------------------------------ persistent beds: ambience + music
  // ---------------------------------------------------------------- rain: recorded loop if present (assets/audio/rain_loop.mp3, optional
  // rain_indoor_loop.mp3), looped with crossfades and following the rain amount; otherwise only a very quiet soft bed + rare thunder.
  rainBeds(A, loop) {
    const c = this.ctx, R = this.rainL = { files: {}, play: {} };
    R.lp = c.createBiquadFilter(); R.lp.type = 'lowpass'; R.lp.frequency.value = 16000; R.lp.Q.value = 0.5; R.roof = c.createBiquadFilter(); R.roof.type = 'lowshelf'; R.roof.frequency.value = 220; R.roof.gain.value = 0; R.lp.connect(R.roof); R.roof.connect(A); R.roof.connect(this.verbIn);
    R.out = c.createGain(); R.out.gain.value = 0; R.out.connect(R.lp); R.in = c.createGain(); R.in.gain.value = 0; R.in.connect(A);
    R.bed = loop('p', 'lowpass', 600, 0.5, R.lp).g;
    if (!this.offline) this.loadRain();
  }
  // indoor version is made at runtime (low-pass of the outdoor loop); rain_indoor_loop.mp3 is used only if someone adds one
  loadRain(base = './assets/audio/') { const R = this.rainL; if (!R || typeof fetch === 'undefined') return Promise.resolve();
    return Promise.all([['out', 'rain_loop.mp3'], ['in', 'rain_indoor_loop.mp3']].map(([k, f]) => fetch(base + f).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => ab && this.ctx.decodeAudioData(ab)).then((buf) => { if (buf) R.files[k] = buf; }).catch(() => {}))); }
  // keeps a recorded loop going: overlapping copies with 1.5 s equal-power crossfades (hides mp3 padding and the loop seam)
  rainLoop(key, out, now) {
    const R = this.rainL, buf = R.files[key]; if (!buf) return; const P = R.play[key] ??= { next: 0 }, X = Math.min(1.5, buf.duration / 4);
    if (now < P.next - 0.4) return; const c = this.ctx, t = Math.max(now + 0.05, P.next), s2 = c.createBufferSource(), g = c.createGain(); s2.buffer = buf; s2.connect(g); g.connect(out);
    const N = 16, up = new Float32Array(N), dn = new Float32Array(N); for (let i = 0; i < N; i++) { up[i] = Math.sin(i / (N - 1) * Math.PI / 2); dn[i] = Math.cos(i / (N - 1) * Math.PI / 2); }
    g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(up, t, X); g.gain.setValueCurveAtTime(dn, t + buf.duration - X - 0.05, X); s2.start(t); s2.stop(t + buf.duration); P.next = t + buf.duration - X - 0.05;
  }
  rainUpdate(s, now, k, sub, ins, out) {
    const R = this.rainL, r = s.rain, T = this.tim, st = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, I = st(0.03, 0.9, r);
    const hasOut = !!R.files.out, hasIn = !!R.files.in;
    if (r > 0.02) { this.rainLoop('out', R.out, now); if (ins) this.rainLoop('in', R.in, now); }
    R.out.gain.setTargetAtTime(sub ? I * 0.02 : ins && hasIn ? 0 : I * (ins ? 0.3 : 0.55), now, 0.6); R.in.gain.setTargetAtTime(ins ? I * 0.55 : 0, now, 0.6);
    R.lp.frequency.setTargetAtTime(sub ? 350 : ins ? 800 : 16000, now, 0.4); R.roof.gain.setTargetAtTime(ins ? 6 : 0, now, 0.4);
    R.bed.gain.setTargetAtTime(sub ? 0 : r * (hasOut ? 0 : 0.008), now, 0.8); // no recording: just a very quiet soft bed
    // distant thunder when it pours
    if (!sub && r > 0.62 && (T.thunder -= k) <= 0) { T.thunder = rr(18, 45); const pan = rr(-0.7, 0.7), mf = ins ? 0.6 : 1;
      this.oneShot(this.bus.amb, now + 0.05, (o2, t) => { this.nz(o2, t, { n: 'b', ft: 'lowpass', f: 160, a: 0.6, d: 4.5, g: 0.55 * mf }); for (let i = 0; i < 4; i++) this.nz(o2, t + 0.3 + i * rr(0.4, 0.9), { n: 'b', ft: 'lowpass', f: rr(180, 320), a: 0.08, d: rr(0.6, 1.4), g: rr(0.2, 0.4) * mf }); this.nz(o2, t, { n: 'p', ft: 'bandpass', f: 500, q: 0.7, a: 0.05, d: 0.8, g: 0.06 * mf }); }, pan, 0.5); }
  }
  startBeds() {
    if (this.beds) return; this.beds = true; const c = this.ctx, A = this.bus.amb, M = this.bus.music, t = c.currentTime;
    const loop = (n, ft, f, q, out) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf[n]; s.loop = true; fl.type = ft; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); return { s, fl, g }; };
    this.rainBeds(A, loop);
    this.wind = loop('b', 'bandpass', 420, 0.8, A); this.gust = 0.3; this.gustV = 0;
    this.cicada = loop('w', 'bandpass', 5200, 7, A); { const am = c.createOscillator(), ag = c.createGain(); am.frequency.value = 47; ag.gain.value = 0.5; const mid = c.createGain(); mid.gain.value = 0.5; this.cicada.fl.disconnect(); this.cicada.fl.connect(mid); mid.connect(this.cicada.g); am.connect(ag); ag.connect(mid.gain); am.start(t); }
    // fluorescent hum under the gas station canopy (positional)
    { const pn = c.createPanner(); pn.panningModel = 'equalpower'; pn.distanceModel = 'inverse'; pn.refDistance = 3; pn.maxDistance = 60; pn.rolloffFactor = 1.4; if (pn.positionX) { pn.positionX.value = 41; pn.positionY.value = 4.4; pn.positionZ.value = -18; } else pn.setPosition(41, 4.4, -18);
      const g = c.createGain(); g.gain.value = 0; pn.connect(A); g.connect(pn);
      const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 120; const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 240; f1.Q.value = 3; o1.connect(f1); f1.connect(g);
      const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = 120.4; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 3100; f2.Q.value = 5; const g2 = c.createGain(); g2.gain.value = 0.12; o2.connect(f2); f2.connect(g2); g2.connect(g);
      o1.start(t); o2.start(t); this.hum = { g, pn }; }
    // subway: low station hum
    { const g = c.createGain(); g.gain.value = 0; g.connect(A); g.connect(this.verbIn); for (const [f, k] of [[50, 1], [100, 0.5], [150.6, 0.2]]) { const o = c.createOscillator(); o.frequency.value = f; const og = c.createGain(); og.gain.value = k; o.connect(og); og.connect(g); o.start(t); } this.subHum = g; }
    // music: D minor drone + pad + heartbeat (music box notes are scheduled one-shots)
    { const dr = c.createGain(); dr.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 1.5; lp.connect(dr); dr.connect(M); dr.connect(this.verbIn);
      for (const [f, w, k] of [[73.42, 'triangle', 1], [73.71, 'sawtooth', 0.35], [110, 'sine', 0.45], [36.71, 'sine', 0.6]]) { const o = c.createOscillator(); o.type = w; o.frequency.value = f; const og = c.createGain(); og.gain.value = k; o.connect(og); og.connect(lp); o.start(t); }
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.045; lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t); this.drone = { g: dr, lp };
      const pg = c.createGain(); pg.gain.value = 0; const pl = c.createBiquadFilter(); pl.type = 'lowpass'; pl.frequency.value = 700; pl.connect(pg); pg.connect(M); pg.connect(this.verbIn);
      this.pad = { g: pg, lp: pl, o: CHORDS[0].map((f, i) => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = (i - 1) * 6; const og = c.createGain(); og.gain.value = 0.33; o.connect(og); og.connect(pl); o.start(t); return o; }) }; }
  }
  stopBedsForTest() { /* beds live for the page lifetime */ }
  // ------------------------------------------------------------------ car engine (built when you get in, torn down when you get out)
  // V8 firing-pulse buffer: 6 engine cycles (2 revs = 8 firing pulses each) at a reference 1000 rpm, uneven cross-plane pattern + jitter.
  // Played as a loop; playbackRate = rpm / 1000, so pulses stay pulses (no held tone) and rpm glides without zipper noise.
  pulseBuf() {
    if (this._pb) return this._pb; const c = this.ctx, sr = c.sampleRate, cyc = 0.12, n = Math.floor(sr * cyc * 6), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const PAT = [1, 0.62, 0.88, 0.55, 0.95, 0.7, 0.82, 0.58]; let lp = 0;
    for (let k = 0; k < 48; k++) { const t0 = (k * cyc / 8 + (Math.random() - 0.5) * 0.0016) * sr | 0, A = PAT[k % 8] * (0.85 + Math.random() * 0.3), len = sr * 0.012 | 0;
      for (let i = 0; i < len && t0 + i < n; i++) { const tt = i / sr, press = Math.sin(Math.min(1, tt / 0.003) * Math.PI) * (tt < 0.003 ? 1 : 0), w = Math.random() * 2 - 1; lp += (w - lp) * 0.25;
        d[t0 + i] += A * (0.9 * press + 0.55 * lp * Math.exp(-tt / 0.0035)); } }
    return (this._pb = b);
  }
  engineOn(on, at, quiet) {
    const c = this.ctx, t = at ?? c.currentTime, dl = t - c.currentTime;
    if (on && !this.eng) {
      const out = c.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(0.5, t + 0.45, 0.25); out.connect(this.bus.sfx);
      const src = c.createBufferSource(); src.buffer = this.pulseBuf(); src.loop = true; src.playbackRate.value = 0.3; src.playbackRate.setTargetAtTime(0.75, t + 0.3, 0.12);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.7; src.connect(lp);
      const dry = c.createGain(); dry.gain.value = 0.55; lp.connect(dry); dry.connect(out);
      for (const [f, q, g] of [[95, 3.5, 1.4], [225, 3, 0.7]]) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const bg = c.createGain(); bg.gain.value = g; src.connect(bp); bp.connect(bg); bg.connect(out); }
      // load rasp: the pulse train pushed through a soft clipper and a band around 500-1200 Hz, faded in with throttle
      const sh = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 3); sh.curve = cv;
      const rb = c.createBiquadFilter(); rb.type = 'bandpass'; rb.frequency.value = 700; rb.Q.value = 0.8; const rasp = c.createGain(); rasp.gain.value = 0; src.connect(sh); sh.connect(rb); rb.connect(rasp); rasp.connect(out);
      const nIn = c.createBufferSource(); nIn.buffer = this.buf.p; nIn.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 450; nf.Q.value = 0.8; const ng = c.createGain(); ng.gain.value = 0; nIn.connect(nf); nf.connect(ng); ng.connect(out);
      // tyres: road rumble (speed), wet spray (speed x wet), skid hiss (slip)
      const mkN = (n, ft, f, q) => { const s2 = c.createBufferSource(); s2.buffer = this.buf[n]; s2.loop = true; const fl = c.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s2.connect(fl); fl.connect(g); g.connect(this.bus.sfx); s2.start(t, Math.random() * 2); return { s: s2, fl, g }; };
      const rum = mkN('b', 'lowpass', 180, 0.7), spray = mkN('w', 'highpass', 1500, 0.5), skid = mkN('w', 'bandpass', 2500, 1.2);
      { const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; skid.fl.disconnect(); skid.fl.connect(hp); hp.connect(skid.g); }
      src.start(quiet ? t : t + 0.3, Math.random() * 0.5); nIn.start(quiet ? t : t + 0.3);
      this.eng = { out, src, lp, rasp, ng, rum, spray, skid, rpm: 750, gear: 0, srcs: [src, nIn, rum.s, spray.s, skid.s], chirpT: 0, slipPrev: 0 };
      if (quiet) { out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0.5, t); src.playbackRate.cancelScheduledValues(t); src.playbackRate.setValueAtTime(1.5, t); } else { this.play('carDoor', undefined, undefined, undefined, { delay: dl }); this.play('starter', undefined, undefined, undefined, { delay: dl + 0.05 }); }
    } else if (!on && this.eng) {
      const e = this.eng; this.eng = null; e.out.gain.setTargetAtTime(0, t, 0.12); for (const x of [e.rum, e.spray, e.skid]) x.g.gain.setTargetAtTime(0, t, 0.05); e.src.playbackRate.setTargetAtTime(0.35, t, 0.3);
      for (const x of e.srcs) x.stop(t + 0.9); this.play('carDoor', undefined, undefined, undefined, { delay: dl + 0.25 });
    }
  }
  engineUpdate(dt, s, now) {
    const e = this.eng, car = s.car, v = Math.abs(car.v), thr = Math.abs(car.thr), R = [520, 300, 190, 135];
    // simple gearbox: up at 3500 rpm (lands ~2000), down below 1500
    if (e.gear < 3 && v * R[e.gear] > 3500) e.gear++; else if (e.gear > 0 && v * R[e.gear] < 1500) e.gear--;
    const target = Math.max(750 + (v < 2 ? thr * 900 : 0), v * R[e.gear] + thr * 120);
    e.rpm += (target - e.rpm) * Math.min(1, dt * (target < e.rpm ? 9 : 5)); const load = thr * (0.6 + 0.4 * Math.min(1, e.rpm / 3500));
    e.src.playbackRate.setTargetAtTime(e.rpm / 1000, now, 0.04);
    e.lp.frequency.setTargetAtTime(300 + load * 450 + e.rpm * 0.05, now, 0.08); e.rasp.gain.setTargetAtTime(load * 0.22, now, 0.08); e.ng.gain.setTargetAtTime(0.02 + load * 0.07, now, 0.1);
    e.out.gain.setTargetAtTime((0.22 + load * 0.2) * (0.8 + Math.min(1, e.rpm / 3500) * 0.3), now, 0.1);
    const sp = Math.min(1, v / 18), wet = s.wet > 0.5 ? 1 : 0, slip = Math.min(1, Math.abs(car.slip) * v * 0.12);
    e.rum.g.gain.setTargetAtTime(sp * 0.35, now, 0.1); e.rum.fl.frequency.setTargetAtTime(120 + sp * 200, now, 0.2);
    e.spray.g.gain.setTargetAtTime(wet * sp * 0.06, now, 0.1); e.spray.fl.frequency.setTargetAtTime(1500 + sp * 1500, now, 0.2);
    const sk = slip > 0.2 ? (slip - 0.2) * 1.25 : 0; e.skid.g.gain.setTargetAtTime(wet * sk * 0.16, now, 0.05); e.skid.fl.frequency.setTargetAtTime(2000 + sk * 2500 + Math.sin(now * 9) * 400, now, 0.05);
    e.chirpT -= dt; if (!wet && sk > 0.15 && e.slipPrev <= 0.15 && e.chirpT <= 0) { e.chirpT = 0.6; this.play('chirp'); } e.slipPrev = sk;
    if (wet && sk > 0.3 && Math.random() < dt * 6) this.play('splash');
  }
  // ------------------------------------------------------------------ per-frame update (cheap: params refreshed at ~15 Hz, one-shots scheduled by timers)
  // s: { x, y, z, fx, fz, night, rain, wet, space, ugK, chase, car: { v, thr, slip } | null, outdoors }
  update(dt, s, now = this.ctx.currentTime) {
    const c = this.ctx, L = this.L, lis = c.listener; L.x = s.x; L.y = s.y; L.z = s.z;
    if (this.offline) { for (const [k, v] of [['positionX', s.x], ['positionY', s.y], ['positionZ', s.z], ['forwardX', s.fx], ['forwardY', 0], ['forwardZ', s.fz], ['upX', 0], ['upY', 1], ['upZ', 0]]) lis[k].setValueAtTime(v, now); }
    else if (lis.positionX) { lis.positionX.value = s.x; lis.positionY.value = s.y; lis.positionZ.value = s.z; lis.forwardX.value = s.fx; lis.forwardY.value = 0; lis.forwardZ.value = s.fz; lis.upX.value = 0; lis.upY.value = 1; lis.upZ.value = 0; }
    else { lis.setPosition(s.x, s.y, s.z); lis.setOrientation(s.fx, 0, s.fz, 0, 1, 0); }
    this.setSpace(s.space, false, now); this.duck = Math.max(0, this.duck - dt * 0.6); this.chase += ((s.chase || 0) - this.chase) * Math.min(1, dt * 0.8);
    if (this.eng && s.car) this.engineUpdate(dt, s, now);
    if (!this.beds) return;
    this.acc += dt; if (this.acc < 0.066) return; const k = this.acc; this.acc = 0; const T = this.tim;
    const sub = s.space === 'sub', ins = s.space === 'in', out = !sub && !ins, rain = sub ? 0 : s.rain, nt = s.night;
    // rain bed: bright outdoors, muffled drumming indoors, a faint wash down in the subway
    this.rainUpdate(s, now, k, sub, ins, out);
    // wind gusts (smooth random walk)
    this.gustV += (Math.random() - 0.5) * k * 1.6 - this.gustV * k * 0.6; this.gust = Math.max(0, Math.min(1, this.gust + this.gustV * k));
    this.wind.g.gain.setTargetAtTime(sub ? 0 : (0.06 + 0.2 * this.gust + 0.1 * rain) * (ins ? 0.3 : 1), now, 0.5); this.wind.fl.frequency.setTargetAtTime(260 + this.gust * 520, now, 0.6);
    this.cicada.g.gain.setTargetAtTime(out ? nt * (1 - rain) * 0.012 : 0, now, 1);
    { const dx = 41 - s.x, dz = -18 - s.z; this.hum.g.gain.setTargetAtTime(sub || dx * dx + dz * dz > 3600 ? 0 : 0.05 * (0.35 + 0.65 * nt), now, 0.3); }
    this.subHum.gain.setTargetAtTime(sub ? 0.05 : 0, now, 0.8);
    // music: drone always, pad swells at night, both rise with the chase; ducked under gunshots
    const ch = this.chase, mg = (0.5 + 0.5 * nt) * (1 - this.duck * 0.75);
    this.drone.g.gain.setTargetAtTime((0.045 + ch * 0.08) * mg, now, 0.5); this.drone.lp.frequency.setTargetAtTime(300 + ch * 500, now, 0.6);
    this.pad.g.gain.setTargetAtTime((0.02 + nt * 0.022) * (1 - ch * 0.4) * mg, now, 1.2); this.pad.lp.frequency.setTargetAtTime(500 + nt * 300 + Math.sin(now * 0.07) * 200, now, 1);
    if ((T.chord -= k) <= 0) { T.chord = 14 + Math.random() * 8; this.chordI = (this.chordI + 1) % CHORDS.length; CHORDS[this.chordI].forEach((f, i) => this.pad.o[i].frequency.setTargetAtTime(f, now, 2.5)); }
    if ((T.mbox -= k) <= 0) { T.mbox = rr(3.5, 9) * (1 + ch); const f = pick(DMIN); this.oneShot(this.bus.music, now + 0.02, (o, t) => { this.tn(o, t, { f, d: 2.2, g: 0.05 * (1 - this.duck) }); this.tn(o, t, { f: f * 3.01, d: 0.7, g: 0.012 }); this.tn(o, t, { f: f * 5.2, d: 0.3, g: 0.006 }); }, rr(-0.6, 0.6), 0.35); }
    if (ch > 0.05 && (T.beat -= k) <= 0) { T.beat = 60 / (68 + 52 * ch); const g = 0.25 + 0.4 * ch; this.oneShot(this.bus.music, now + 0.02, (o, t) => { this.tn(o, t, { f: 62, f1: 44, d: 0.11, g }); this.tn(o, t + 0.2, { f: 55, f1: 40, d: 0.13, g: g * 0.7 }); }, 0, 0); }
    // crickets at night outdoors, drips, distant dog, subway drips
    if (out && nt > 0.4 && rain < 0.5 && (T.cr -= k) <= 0) { T.cr = rr(0.08, 0.3); const f = rr(4100, 4900), n = 2 + (Math.random() * 3 | 0), g = rr(0.006, 0.02) * nt;
      this.oneShot(this.bus.amb, now + 0.01, (o, t) => { const os = c.createOscillator(), gg = c.createGain(); os.frequency.value = f; gg.gain.value = 0; os.connect(gg); gg.connect(o); for (let i = 0; i < n; i++) { gg.gain.setValueAtTime(g, t + i * 0.034); gg.gain.setValueAtTime(0, t + i * 0.034 + 0.016); } os.start(t); os.stop(t + n * 0.034 + 0.05); }, rr(-1, 1), 0); }
    if (sub && (T.sdrip -= k) <= 0) { T.sdrip = rr(0.6, 2.8); this.oneShot(this.bus.amb, now + 0.01, (o, t) => { const f = rr(900, 1700); this.tn(o, t, { f, f1: f * 0.5, d: 0.05, g: 0.06 }); }, rr(-1, 1), 0.9); }
    if (!sub && (T.dog -= k) <= 0) { T.dog = rr(25, 70); const n = 2 + (Math.random() * 3 | 0), base = rr(380, 520), pan = rr(-0.9, 0.9);
      this.oneShot(this.bus.amb, now + 0.01, (o, t) => { for (let i = 0; i < n; i++) { const tt = t + i * rr(0.32, 0.45); this.voc(o, tt, { f: base * rr(0.95, 1.05), f1: base * 0.7, d: 0.13, form: [800, 1500, 2600], g: 0.07, breath: 0.4, lp: 1400 }); } }, pan, 0.6); }
  }
  // non-positional one-shot through a stereo panner (ambience / music)
  oneShot(bus, t, fn, pan, wet) { const c = this.ctx, sp = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (sp.pan) sp.pan.value = pan; sp.connect(bus); if (wet) { const w = c.createGain(); w.gain.value = wet; sp.connect(w); w.connect(this.verbIn); } fn(sp, t); }
  // formant voice: buzzy source (saw + breath noise) through three band-pass formants; optional gurgle (AM)
  voc(o, t, { f = 90, f1 = 0, d = 1, a = 0.08, form = [600, 1000, 2500], q = [6, 8, 10], g = 0.4, breath = 0.5, gurgle = 0, vib = 0, lp = 0, dist = 0 }) {
    const c = this.ctx, src = c.createGain(), env = c.createGain(), out = c.createGain(); out.gain.value = 1; let tail = env;
    const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f, t); if (f1) os.frequency.exponentialRampToValueAtTime(f1, t + a + d); os.connect(src);
    if (vib) { const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = rr(4, 7); lg.gain.value = vib; lf.connect(lg); lg.connect(os.frequency); lf.start(t); lf.stop(t + a + d + 0.1); }
    const nb = c.createBufferSource(); nb.buffer = this.buf.w; nb.loop = true; const ng = c.createGain(); ng.gain.value = breath; nb.connect(ng); ng.connect(src);
    form.forEach((ff, i) => { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(ff, t); bp.frequency.linearRampToValueAtTime(ff * rr(0.85, 1.15), t + a + d); bp.Q.value = q[i]; const fg = c.createGain(); fg.gain.value = [1.6, 1.0, 0.5][i]; src.connect(bp); bp.connect(fg); fg.connect(env); });
    if (dist) { const sh = c.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * dist); } sh.curve = cv; env.connect(sh); tail = sh; }
    if (lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; tail.connect(l); tail = l; }
    if (gurgle) { const am = c.createGain(), lf = c.createOscillator(), lg = c.createGain(); am.gain.value = 1 - gurgle * 0.5; lf.frequency.value = rr(8, 14); lg.gain.value = gurgle * 0.5; lf.connect(lg); lg.connect(am.gain); tail.connect(am); tail = am; lf.start(t); lf.stop(t + a + d + 0.1); }
    tail.connect(out); out.connect(o); this.env(env, t, a, d, g); os.start(t); os.stop(t + a + d + 0.05); nb.start(t, Math.random() * 2); nb.stop(t + a + d + 0.05); return a + d;
  }
  setVolume(v) { this.vol = v; this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.05); }
  setMuted(m) { this.muted = m; this.setVolume(this.vol); }
}

// ------------------------------------------------------------------ recipes: fn(out, t, params, distance) -> duration
// pri: voice-steal priority, ref: panner reference distance (bigger = carries further), g: output gain
const SAMPLES = ['shotgun_shot', 'pistol_mag_out', 'pistol_mag_in', 'pistol_shot', 'rifle_shot', 'rifle_bolt_open', 'rifle_bolt_close', 'rifle_rounds', 'shotgun_shell', 'shotgun_pump'];
export const RECIPES = {
  gun: { pri: 6, ref: 9, g: 1.1, duck: 1, fn(o, t, p, dist) {
    const r = rr(0.95, 1.05), far = Math.min(1, dist / 40), nf = 1 - far;
    if (p.w === 'pistol' && this.smp?.pistol_shot) return this.sp(o, t, 'pistol_shot', { g: 0.8 });
    if (p.w === 'rifle' && this.smp?.rifle_shot) return this.sp(o, t, 'rifle_shot', { g: 1.15 });
    if (p.w === 'shotgun' && this.smp?.shotgun_shot) return this.sp(o, t, 'shotgun_shot', { g: 1.8 });
    if (p.w === 'shotgun') { // wide, boomy: heavy low thump, dull blast with a softer attack, pellet crunch, long low rumble
      this.tn(o, t, { f: 115 * r, f1: 42, a: 0.003, d: 0.38, g: 1.25 }); this.tn(o, t + 0.004, { f: 68 * r, f1: 32, a: 0.006, d: 0.55, g: 0.9 });
      this.nz(o, t, { n: 'p', ft: 'lowpass', f: 2300 * (1 - far * 0.7), q: 0.6, a: 0.004, d: 0.2 * rr(0.9, 1.1), g: 1.0 * (0.4 + 0.6 * nf) });
      for (let i = 0; i < 6; i++) this.nz(o, t + Math.random() * 0.005, { ft: 'highpass', f: rr(1200, 2600), d: 0.004, g: 0.28 * nf });
      this.nz(o, t + 0.02, { n: 'b', ft: 'lowpass', f: 300, a: 0.04, d: 1.4 * (1 + far * 0.5), g: 0.55 });
      return 1.6 + far * 0.7; }
    if (p.w === 'rifle') { // sharp supersonic crack, little low end, delayed slap echo, long rolling tail
      this.nz(o, t, { ft: 'bandpass', f: 3800 * r, q: 0.7, d: 0.005, g: 3.2 * (0.55 + 0.45 * nf) }); this.nz(o, t, { ft: 'highpass', f: 2200, d: 0.008, g: 1.8 * (0.6 + 0.4 * nf) });
      this.nz(o, t + 0.001, { ft: 'bandpass', f: 1800, q: 1, d: 0.035, g: 0.8 * nf }); this.tn(o, t, { f: 150 * r, f1: 70, d: 0.06, g: 0.4 * nf });
      const sl = rr(0.09, 0.14); this.nz(o, t + sl, { ft: 'bandpass', f: 900, q: 0.9, a: 0.004, d: 0.14, g: 0.7 }); this.nz(o, t + sl, { n: 'b', ft: 'lowpass', f: 650, a: 0.01, d: 0.3, g: 0.4 });
      this.nz(o, t + sl + rr(0.2, 0.3), { n: 'b', ft: 'lowpass', f: 550, a: 0.05, d: 0.5, g: 0.22 }); this.nz(o, t + 0.03, { n: 'b', ft: 'lowpass', f: 700, a: 0.08, d: 1.9 * (1 + far * 0.4), g: 0.3 });
      return 2.3 + far; }
    // pistol: smaller, snappier, mid-heavy pop
    this.nz(o, t, { ft: 'highpass', f: 2600 * r, d: 0.005, g: 1.0 * nf }); this.nz(o, t, { ft: 'bandpass', f: 1100 * r, q: 1.1, a: 0.001, d: 0.05, g: 2.0 });
    this.tn(o, t, { f: 190 * r, f1: 85, d: 0.06, g: 0.9 }); this.nz(o, t + 0.01, { n: 'b', ft: 'lowpass', f: 1100 * (1 - far * 0.5), a: 0.01, d: 0.3 * (1 + far), g: 0.22 });
    return 0.5 + far * 0.4; } },
  dry: { pri: 3, ref: 2, g: 0.4, fn(o, t) { this.mech(o, t, { tr: 0.5, f: 3600, d: 0.03, rg: 0.35 }); return 0.06; } },
  pump: { pri: 4, ref: 3, g: 0.5, fn(o, t) { // rack back (slide + clack), push forward (heavier lock)
    if (this.smp?.shotgun_pump) return this.sp(o, t, 'shotgun_pump', { g: 1.1 });
    this.scrape(o, t, { f: 1300, f1: 2100, d: 0.09, g: 0.35 }); this.mech(o, t + 0.1, { tr: 0.7, f: 2400, f2: 4100, d: 0.07, rg: 0.55, body: 0.35, bf: 220 });
    this.scrape(o, t + 0.2, { f: 2100, f1: 1300, d: 0.08, g: 0.3 }); this.mech(o, t + 0.3, { tr: 0.9, f: 3600, f2: 2700, d: 0.1, rg: 0.7, body: 0.5, bf: 200 }); return 0.45; } },
  bolt: { pri: 4, ref: 3, g: 0.5, fn(o, t) { // lift, pull back, push forward, turn down to lock
    if (this.smp?.rifle_bolt_open && this.smp?.rifle_bolt_close) { const d1 = this.sp(o, t, 'rifle_bolt_open', { g: 1.1, vr: 0.02 }); return d1 + 0.08 + this.sp(o, t + d1 + 0.08, 'rifle_bolt_close', { g: 1.1, vr: 0.02 }); }
    this.mech(o, t, { tr: 0.5, f: 2900, d: 0.05, rg: 0.45 }); this.scrape(o, t + 0.05, { f: 2600, f1: 3600, d: 0.09, g: 0.3 }); this.mech(o, t + 0.15, { tr: 0.6, f: 3800, f2: 5200, d: 0.06, rg: 0.5 });
    this.scrape(o, t + 0.3, { f: 3500, f1: 2500, d: 0.08, g: 0.28 }); this.mech(o, t + 0.39, { tr: 0.7, f: 3300, d: 0.07, rg: 0.55, body: 0.3 }); this.mech(o, t + 0.5, { tr: 0.8, f: 2500, f2: 4300, d: 0.09, rg: 0.6, body: 0.45, bf: 200 }); return 0.6; } },
  magOut: { pri: 3, ref: 2, g: 0.32, bright: 0.12, fn(o, t) { if (this.smp?.pistol_mag_out) return this.sp(o, t, 'pistol_mag_out', { g: 1.8, vr: 0.02 }); this.mech(o, t, { tr: 0.5, f: 3400, d: 0.035, rg: 0.4 }); this.scrape(o, t + 0.03, { f: 1800, f1: 2800, d: 0.07, g: 0.22 }); this.nz(o, t + 0.12, { n: 'p', ft: 'bandpass', f: 900, q: 1.5, d: 0.03, g: 0.12 }); return 0.2; } },
  magIn: { pri: 3, ref: 2, g: 0.32, bright: 0.12, fn(o, t) { // mag seated (double click), slide pulled and released (snap + ring)
    if (this.smp?.pistol_mag_in) return this.sp(o, t, 'pistol_mag_in', { g: 1.8, vr: 0.02 });
    this.scrape(o, t - 0.02, { f: 2400, f1: 1600, d: 0.04, g: 0.15 }); this.mech(o, t + 0.02, { tr: 0.7, f: 2800, d: 0.04, rg: 0.45, body: 0.35 }); this.mech(o, t + 0.05, { tr: 0.8, f: 3300, d: 0.05, rg: 0.5, body: 0.25 });
    this.mech(o, t + 0.36, { tr: 0.5, f: 4200, d: 0.04, rg: 0.35 }); this.scrape(o, t + 0.37, { f: 3000, f1: 4200, d: 0.06, g: 0.22 }); this.mech(o, t + 0.47, { tr: 1.0, f: 4600, f2: 3100, d: 0.12, rg: 0.7, body: 0.35, bf: 260 }); return 0.6; } },
  shellIn: { pri: 3, ref: 2, g: 0.5, fn(o, t) { if (this.smp?.shotgun_shell) return this.sp(o, t, 'shotgun_shell', { g: 1.1, vr: 0.04 }); this.nz(o, t, { n: 'p', ft: 'bandpass', f: 800, q: 1.2, a: 0.01, d: 0.03, g: 0.18 }); this.scrape(o, t + 0.015, { f: 1500, f1: 2300, d: 0.04, g: 0.18 }); this.mech(o, t + 0.05, { tr: 0.6, f: 3000, f2: 4400, d: 0.05, rg: 0.5, body: 0.25 }); return 0.12; } },
  rifleLoad: { pri: 3, ref: 2, g: 0.5, fn(o, t) { // bolt up/back, rounds pressed in, bolt forward/down
    if (this.smp?.rifle_bolt_open && this.smp?.rifle_rounds && this.smp?.rifle_bolt_close) { this.sp(o, t, 'rifle_bolt_open', { g: 1.1, vr: 0.02 }); this.sp(o, t + 0.8, 'rifle_rounds', { g: 1.0, vr: 0.02 }); return 1.65 + this.sp(o, t + 1.65, 'rifle_bolt_close', { g: 1.1, vr: 0.02 }); }
    this.mech(o, t, { tr: 0.5, f: 2900, d: 0.05, rg: 0.45 }); this.scrape(o, t + 0.05, { f: 2600, f1: 3600, d: 0.1, g: 0.3 }); this.mech(o, t + 0.17, { tr: 0.6, f: 3800, d: 0.06, rg: 0.5 });
    for (let i = 0; i < 4; i++) { const tt = t + 0.55 + i * 0.33; this.nz(o, tt, { n: 'p', ft: 'bandpass', f: 900, q: 1.3, d: 0.025, g: 0.12 }); this.mech(o, tt + 0.03, { tr: 0.45, f: 3400 + i * 120, d: 0.04, rg: 0.4 }); }
    this.scrape(o, t + 1.95, { f: 3500, f1: 2500, d: 0.09, g: 0.28 }); this.mech(o, t + 2.05, { tr: 0.7, f: 3300, d: 0.07, rg: 0.55, body: 0.3 }); this.mech(o, t + 2.17, { tr: 0.8, f: 2500, f2: 4300, d: 0.09, rg: 0.6, body: 0.45, bf: 200 }); return 2.3; } },
  casing: { pri: 1, ref: 1.5, g: 0.3, fn(o, t, p) { if (p.type === 1) { this.nz(o, t, { ft: 'bandpass', f: 900, q: 2, d: 0.03, g: 0.3 }); this.tn(o, t, { f: 480, d: 0.03, g: 0.12 }); return 0.06; }
    const b = rr(3600, 4600) * (p.type === 2 ? 0.8 : 1), gg = 0.16 / (1 + (p.n || 0)); for (const [m, k] of [[1, 1], [1.47, 0.6], [2.09, 0.4]]) this.tn(o, t, { f: b * m, d: rr(0.06, 0.14), g: gg * k }); return 0.18; } },
  whoosh: { pri: 3, ref: 2, g: 0.35, fn(o, t, p) { const [f0, f1, d] = p.w === 'bat' ? [260, 900, 0.34] : p.w === 'machete' ? [900, 2800, 0.2] : [500, 1500, 0.26]; this.nz(o, t, { n: 'p', ft: 'bandpass', f: f0, f1, q: 1.6, a: d * 0.55, d: d * 0.45, g: 0.5 }); return d; } },
  thud: { pri: 4, ref: 3, g: 0.5, fn(o, t, p) { const h = p.heavy || 1; this.tn(o, t, { f: 110 / Math.sqrt(h), f1: 45, d: 0.1, g: 0.8 * h }); this.nz(o, t, { ft: 'lowpass', f: 500, d: 0.09, g: 0.55 * h }); this.nz(o, t + 0.01, { ft: 'bandpass', f: p.cut ? 2400 : 1300, q: 1.5, d: p.cut ? 0.08 : 0.05, g: p.cut ? 0.2 : 0.12 }); return 0.15; } },
  clang: { pri: 4, ref: 4, g: 0.4, fn(o, t) { const f0 = rr(480, 620); [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tn(o, t, { f: f0 * m, d: rr(0.25, 0.6) / (1 + i * 0.4), g: 0.22 / (i + 1) })); this.nz(o, t, { ft: 'highpass', f: 3000, d: 0.012, g: 0.4 }); return 0.6; } },
  step: { pri: 1, ref: 2, g: 0.32, fn(o, t, p) {
    const g = p.run ? 1 : 0.6, s = p.s;
    if (s === 'asphalt') { this.nz(o, t, { ft: 'bandpass', f: rr(1300, 1800), q: 1, d: 0.04, g: 0.35 * g }); this.nz(o, t, { ft: 'highpass', f: 4000, d: 0.02, g: 0.12 * g }); this.tn(o, t, { f: 75, f1: 50, d: 0.045, g: 0.3 * g }); }
    else if (s === 'tile') { this.nz(o, t, { ft: 'bandpass', f: rr(2200, 2800), q: 1.5, d: 0.028, g: 0.33 * g }); this.tn(o, t, { f: 190, f1: 120, d: 0.025, g: 0.2 * g }); }
    else if (s === 'wood') { this.nz(o, t, { ft: 'bandpass', f: rr(700, 950), q: 1.4, d: 0.05, g: 0.35 * g }); this.tn(o, t, { f: 120, f1: 80, d: 0.05, g: 0.3 * g }); }
    else if (s === 'metal') { this.tn(o, t, { f: rr(400, 450), d: 0.12, g: 0.13 * g }); this.tn(o, t, { f: rr(1100, 1180), d: 0.08, g: 0.07 * g }); this.nz(o, t, { ft: 'bandpass', f: 2000, q: 1, d: 0.03, g: 0.25 * g }); this.tn(o, t, { f: 90, f1: 60, d: 0.05, g: 0.25 * g }); }
    else if (s === 'wheat') { for (let i = 0; i < 3; i++) this.nz(o, t + i * rr(0.03, 0.05), { ft: 'bandpass', f: rr(3800, 6200), q: 0.8, a: 0.01, d: 0.08, g: 0.16 * g }); this.nz(o, t, { ft: 'bandpass', f: 1800, q: 0.6, a: 0.03, d: 0.18, g: 0.1 * g }); }
    else { this.nz(o, t, { ft: 'bandpass', f: rr(3000, 4200), q: 0.6, a: 0.015, d: 0.11, g: 0.2 * g }); this.tn(o, t, { f: 70, f1: 50, d: 0.04, g: 0.15 * g }); }
    if (p.wet) { this.nz(o, t, { ft: 'bandpass', f: rr(900, 1300), q: 0.9, a: 0.004, d: 0.12, g: 0.28 * g }); this.tn(o, t + 0.02, { f: 500, f1: 1300, d: 0.05, g: 0.05 * g }); }
    return 0.25; } },
  groan: { pri: 2, ref: 3, g: 0.3, fn(o, t, p) { const pi = p.pitch || 1, v = pick([[600, 1000, 2500], [500, 850, 2400], [700, 1150, 2600], [420, 900, 2300]]).map((f) => f * (0.85 + pi * 0.15));
    return this.voc(o, t, { f: rr(70, 100) * pi, f1: rr(55, 75) * pi, a: rr(0.1, 0.3), d: rr(0.7, 1.6), form: v, g: 0.45, breath: rr(0.4, 0.9), gurgle: Math.random() < 0.5 ? rr(0.4, 1) : 0, vib: 4 }); } },
  shriek: { pri: 5, ref: 6, g: 0.35, fn(o, t, p) { const pi = p.pitch || 1; return this.voc(o, t, { f: rr(330, 420) * pi, f1: rr(230, 280) * pi, a: 0.04, d: rr(0.6, 0.9), form: [950, 1900, 3100].map((f) => f * pi), q: [5, 6, 8], g: 0.5, breath: 1.2, vib: 25, dist: 1.4 }); } },
  growl: { pri: 4, ref: 3, g: 0.35, fn(o, t, p) { const pi = p.pitch || 1; return this.voc(o, t, { f: rr(55, 70) * pi, f1: 45 * pi, a: 0.03, d: 0.42, form: [450, 800, 2200], g: 0.5, breath: 0.7, gurgle: 1, lp: 1800, dist: 1.5 }); } },
  fall: { pri: 3, ref: 3, g: 0.8, fn(o, t) { this.nz(o, t, { n: 'b', ft: 'lowpass', f: 150, a: 0.004, d: 0.12, g: 1.0 }); this.tn(o, t, { f: 85, f1: 55, a: 0.004, d: 0.11, g: 0.45 }); this.nz(o, t + 0.01, { n: 'p', ft: 'bandpass', f: 1100, q: 0.8, a: 0.02, d: 0.09, g: 0.07 }); return 0.25; } },
  exhale: { pri: 2, ref: 3, g: 0.3, fn(o, t, p) { const pi = p.pitch || 1; return this.voc(o, t, { f: rr(70, 85) * pi, f1: 50 * pi, a: 0.08, d: rr(0.45, 0.7), form: [500, 900, 2300], g: 0.3, breath: 1.3, gurgle: 0.45, lp: 1500 }); } },
  hurt: { pri: 4, ref: 2, g: 0.35, fn(o, t) { this.voc(o, t, { f: rr(130, 160), f1: 100, a: 0.02, d: 0.25, form: [700, 1200, 2600], g: 0.35, breath: 0.6 }); this.tn(o, t, { f: 90, f1: 50, d: 0.08, g: 0.4 }); return 0.3; } },
  door: { pri: 2, ref: 3, g: 0.3, fn(o, t) { // stick-slip creak: a train of tiny clicks whose rate wanders, through a resonant band
    const c = this.ctx, d = rr(0.5, 0.9), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = rr(900, 1500); bp.Q.value = 9; bp.connect(g); g.connect(o); g.gain.value = 0.9;
    let tt = t, r = rr(25, 45); while (tt < t + d) { const s = c.createBufferSource(); s.buffer = this.buf.w; const cg = c.createGain(); cg.gain.setValueAtTime(rr(0.4, 1), tt); cg.gain.exponentialRampToValueAtTime(0.001, tt + 0.006); s.connect(cg); cg.connect(bp); s.start(tt, Math.random() * 2, 0.008); r = Math.max(15, Math.min(90, r + rr(-12, 14))); tt += 1 / r; }
    return d; } },
  torch: { pri: 3, ref: 1.5, g: 0.3, fn(o, t) { this.click(o, t, 2600, 0.5); this.tn(o, t + 0.008, { f: 1200, d: 0.015, g: 0.1 }); return 0.05; } },
  battery: { pri: 3, ref: 1.5, g: 0.3, fn(o, t) { this.click(o, t, 1800, 0.4); this.nz(o, t + 0.1, { ft: 'bandpass', f: 2600, q: 1, a: 0.03, d: 0.1, g: 0.15 }); this.click(o, t + 0.3, 1300, 0.45); this.tn(o, t + 0.32, { f: 520, d: 0.04, g: 0.12 }); return 0.4; } },
  rummage: { pri: 2, ref: 2, g: 0.3, fn(o, t) { let tt = t; for (let i = 0; i < 9; i++) { this.nz(o, tt, { n: Math.random() < 0.5 ? 'p' : 'w', ft: 'bandpass', f: rr(700, 4500), q: rr(0.7, 2), a: 0.01, d: rr(0.03, 0.1), g: rr(0.1, 0.3) }); if (Math.random() < 0.35) this.tn(o, tt, { f: rr(800, 2600), d: 0.04, g: 0.05 }); tt += rr(0.05, 0.14); } return tt - t + 0.1; } },
  pick: { pri: 3, ref: 1.5, g: 0.3, fn(o, t) { this.nz(o, t, { n: 'p', ft: 'bandpass', f: 1800, q: 0.8, a: 0.02, d: 0.08, g: 0.25 }); this.click(o, t + 0.09, 1600, 0.35); return 0.2; } },
  ammo: { pri: 3, ref: 1.5, g: 0.3, fn(o, t) { for (let i = 0; i < 4; i++) this.tn(o, t + i * rr(0.03, 0.06), { f: rr(3000, 4200), d: 0.05, g: 0.06 }); this.nz(o, t, { ft: 'bandpass', f: 1500, q: 1, d: 0.06, g: 0.15 }); return 0.3; } },
  zip: { pri: 2, ref: 1.5, g: 0.25, fn(o, t, p) { const n = 12; let tt = t; for (let i = 0; i < n; i++) { this.nz(o, tt, { ft: 'bandpass', f: 3000 + (p.close ? -i : i) * 60, q: 2, d: 0.012, g: 0.2 }); tt += 0.028 - i * 0.0012; } return tt - t + 0.05; } },
  buzz: { pri: 2, ref: 1.5, g: 0.25, fn(o, t) { this.tn(o, t, { w: 'sawtooth', f: 98, a: 0.01, d: 0.25, g: 0.07 }); this.tn(o, t, { w: 'square', f: 196.5, a: 0.01, d: 0.2, g: 0.025 }); return 0.3; } },
  carDoor: { pri: 3, ref: 3, g: 0.5, fn(o, t) { this.tn(o, t, { f: 70, f1: 38, d: 0.14, g: 0.9 }); this.nz(o, t, { ft: 'lowpass', f: 350, d: 0.1, g: 0.6 }); this.nz(o, t, { ft: 'bandpass', f: 140, q: 6, d: 0.18, g: 0.9 }); this.nz(o, t, { ft: 'bandpass', f: 420, q: 5, d: 0.09, g: 0.35 }); this.click(o, t + 0.005, 1300, 0.25); this.nz(o, t + 0.03, { ft: 'bandpass', f: 2200, q: 3, d: 0.05, g: 0.06 }); return 0.25; } },
  starter: { pri: 3, ref: 3, g: 0.3, fn(o, t) { for (let i = 0; i < 6; i++) { this.nz(o, t + i * 0.085, { ft: 'lowpass', f: 400, d: 0.06, g: 0.6 }); this.tn(o, t + i * 0.085, { f: 90, f1: 60, d: 0.05, g: 0.4 }); } return 0.55; } },
  carHit: { pri: 5, ref: 4, g: 0.65, fn(o, t) { this.tn(o, t, { f: 80, f1: 35, d: 0.18, g: 1 }); this.nz(o, t, { ft: 'lowpass', f: 450, d: 0.14, g: 0.8 }); this.nz(o, t, { ft: 'bandpass', f: 120, q: 5, d: 0.22, g: 0.9 }); this.nz(o, t, { ft: 'bandpass', f: 380, q: 4, d: 0.12, g: 0.4 }); this.nz(o, t + 0.01, { ft: 'bandpass', f: 1600, q: 2, d: 0.06, g: 0.12 }); return 0.3; } },
  chirp: { pri: 3, ref: 3, g: 0.25, fn(o, t) { this.nz(o, t, { ft: 'bandpass', f: 1700, f1: 1400, q: 7, a: 0.02, d: 0.14, g: 0.6 }); return 0.2; } },
  splash: { pri: 1, ref: 3, g: 0.2, fn(o, t) { this.nz(o, t, { ft: 'bandpass', f: rr(700, 1400), q: 0.9, a: 0.01, d: rr(0.08, 0.18), g: 0.5 }); this.nz(o, t, { ft: 'highpass', f: 3000, a: 0.01, d: 0.12, g: 0.25 }); return 0.25; } },
  whooshUG: { pri: 2, ref: 2, g: 0.3, fn(o, t) { this.nz(o, t, { n: 'b', ft: 'lowpass', f: 300, f1: 1200, a: 0.3, d: 0.5, g: 0.35 }); return 0.8; } },
};

// ------------------------------------------------------------------ singleton used by the game; every call is a no-op without an AudioContext (headless, old browsers)
export const audio = {
  e: null,
  init() { if (this.e) return this.e; try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; this.e = new AudioEngine(new AC()); this.e.loadSamples(); this.e.startBeds();
      const v = +(localStorage.getItem('ds_vol') ?? 0.8); this.e.setVolume(isFinite(v) ? v : 0.8); if (localStorage.getItem('ds_mute') === '1') this.e.setMuted(true);
      document.addEventListener('visibilitychange', () => { if (!this.e) return; if (document.hidden) this.e.ctx.suspend(); else this.e.ctx.resume(); }); this.e.ctx.resume?.(); } catch (err) { console.warn('audio disabled', err); this.e = null; } return this.e; },
  play(kind, x, y, z, p) { if (!this.e) return; try { this.e.play(kind, x, y, z, p); } catch (err) { /* never let sound break the game */ } },
  update(dt, s) { if (this.e) try { this.e.update(dt, s); } catch (err) { /* ignore */ } },
  engine(on) { if (this.e) try { this.e.engineOn(on); } catch (err) { /* ignore */ } },
  mute() { if (!this.e) return false; this.e.setMuted(!this.e.muted); localStorage.setItem('ds_mute', this.e.muted ? '1' : '0'); return this.e.muted; },
  volume(v) { if (!this.e) return; this.e.setVolume(v); localStorage.setItem('ds_vol', v); },
};
