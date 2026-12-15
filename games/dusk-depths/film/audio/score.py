"""Score and sound effects for the Last Light Arcade film: 72 s, 120 BPM, A minor, synthwave.

Every section time comes from DIRECTION.md. Every effect time comes from the capture logs
(build/shots/*.events.json) plus build/cues-extra.json, so sounds land on the frames where
things happen in the recorded games. Pure synthesis with numpy and scipy: no samples, no models.

    python audio/score.py            -> build/audio/music.wav, build/audio/sfx.wav, build/audio/cues.json
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

FILM = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(FILM, 'build', 'audio'); os.makedirs(OUT, exist_ok=True)
SR = 48000; BPM = 120; BEAT = 60 / BPM; BAR = 4 * BEAT; DUR = 72.0; N = int(SR * DUR)
rng = np.random.default_rng(2026)

# ---------------------------------------------------------------- timeline (seconds), from DIRECTION.md
START = {'OPEN': 0, 'J1': 6, 'J2': 9.5, 'J3': 12, 'J4': 14.5, 'K1': 20, 'K2': 24, 'K3': 27, 'K4': 30.5,
         'R1': 34, 'R2': 37.5, 'R3': 40, 'R4': 43, 'D1': 46, 'D2': 49.5, 'D3': 52, 'D4': 57, 'END': 64}
for k in range(8): START['M%d' % (k + 1)] = 60 + 0.5 * k
DISSOLVES = [6, 20, 34, 46, 64]

def events(shot):
    p = os.path.join(FILM, 'build', 'shots', shot + '.events.json')
    if not os.path.exists(p): return []
    return [(START[shot] + e['f'] / 60, json.loads(e['v'])) for e in json.load(open(p))]

def rising(shot, idx):
    """times at which element idx of a logged array (or the value itself) went up"""
    out, prev = [], None
    for t, v in events(shot):
        x = v[idx] if isinstance(v, list) else v
        if prev is not None and x > prev: out.append(t)
        prev = x
    return out

cues = {
    'missile_fire': rising('J4', 0), 'missile_hit': rising('J4', 1),
    'rocket_fire': rising('R3', 0), 'rocket_hit': rising('R3', 1),
    'go': [t for t, v in events('K1') if v == 'run'][:1],
    'ready': [t for t, v in events('D2') if v is True][:1],
    'torpedo_hit': rising('D3', 0),
    'roll': [START['J2'] + 30 / 60],
}
extra = os.path.join(FILM, 'build', 'cues-extra.json')
if os.path.exists(extra): cues.update(json.load(open(extra)))
slow = [t for t, v in events('D3') if isinstance(v, list) and v[1]]
cues['slow_start'] = slow[:1]
cues['slow_end'] = [t for t, v in events('D3') if isinstance(v, list) and not v[1] and slow and t > slow[0]][:1]
json.dump(cues, open(os.path.join(OUT, 'cues.json'), 'w'), indent=1)

# ---------------------------------------------------------------- building blocks
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def lp(x, fc, o=2): return sosfilt(butter(o, min(fc, SR * 0.45), 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def st(x, pan=0.0): return np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1)
buses = {k: np.zeros((N, 2)) for k in ['drums', 'bass', 'pad', 'arp', 'lead', 'sfx']}
def put(bus, t0, sig, pan=0.0, gain=1.0):
    i = int(round(t0 * SR))
    if i >= N: return
    if sig.ndim == 1: sig = st(sig, pan)
    j = min(N, i + len(sig)); buses[bus][max(0, i):j] += sig[max(0, -i):j - i] * gain

def saw(f, t, k=30):
    s = np.zeros_like(t)
    for n in range(1, int(min(k, SR * 0.45 // f)) + 1): s += np.sin(2 * np.pi * n * f * t) / n
    return s
def square(f, t, k=25, duty=0.5):
    s = np.zeros_like(t)
    for n in range(1, int(min(k, SR * 0.45 // f)) + 1): s += np.sin(np.pi * n * duty) * np.cos(2 * np.pi * n * f * t) / n
    return s
def adsr(t, a, d, s, r_at, r):
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    return e * np.clip((r_at + r - t) / r, 0, 1) * (t < r_at + r)

# instruments
def pad(notes, dur, amp=0.10, cut=1400):
    t = tt(dur + 1.2); L = np.zeros_like(t); R = np.zeros_like(t)
    for n in notes:
        for c, p in [(-9, -0.7), (0, 0), (9, 0.7)]:
            v = saw(hz(n) * 2 ** (c / 1200), t + rng.uniform(0, 1), 18)
            L += v * np.sqrt((1 - p) / 2); R += v * np.sqrt((1 + p) / 2)
    x = lp(np.stack([L, R], 1), cut) / (3 * len(notes))
    return x * adsr(t, 0.6, 1.0, 0.85, dur, 1.2)[:, None] * amp * 3
def pluck(n, amp=0.12, dur=0.22, duty=0.25, cut=3200):
    t = tt(dur + 0.25); x = square(hz(n), t, 30, duty)
    return lp(x * np.exp(-t * 9) * np.minimum(1, t / 0.003), cut) * amp
def bassnote(n, dur, amp=0.32, cut=700):
    t = tt(dur + 0.05)
    x = 0.6 * saw(hz(n), t, 20) + 0.6 * np.sin(2 * np.pi * hz(n - 12) * t)
    return lp(x, cut) * adsr(t, 0.004, 0.18, 0.55, dur * 0.9, 0.05) * amp
def kick(amp=0.9):
    t = tt(0.42); f = 48 + 120 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) * amp
def snare(amp=0.42):
    t = tt(0.3); n = rng.standard_normal(len(t))
    return (bp(n, 1500, 7000) * np.exp(-t * 16) * 0.9 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 22) * 0.5) * amp
def hat(amp=0.09, open_=False):
    t = tt(0.25 if open_ else 0.06); return hp(rng.standard_normal(len(t)), 7500) * np.exp(-t * (14 if open_ else 70)) * amp
def crash(amp=0.22):
    t = tt(2.4); return hp(rng.standard_normal(len(t)), 4500) * np.exp(-t * 2.0) * amp
def noise_sweep(dur, f0, f1, amp):
    t = tt(dur); x = rng.standard_normal(len(t)); out = np.zeros_like(x); blk = 512
    for b in range(0, len(x), blk):
        fc = f0 * (f1 / f0) ** (b / len(x)); out[b:b + blk] = bp(x[b:b + blk + 0], max(60, fc * 0.6), min(SR * 0.45, fc * 1.4))[:len(out[b:b + blk])]
    return out * np.sin(np.pi * t / dur) ** 1.5 * amp

# ---------------------------------------------------------------- harmony: one chord a bar
# A minor: Am F C G  |  Am F C E (turnaround). Notes as MIDI.
PROG = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'C': [55, 60, 64], 'G': [55, 59, 62], 'E': [56, 59, 64], 'Dm': [57, 62, 65]}
ROOT = {'Am': 45, 'F': 41, 'C': 48, 'G': 43, 'E': 40, 'Dm': 38}
seq = ['Am', 'F', 'C', 'G'] * 4 + ['Am', 'F', 'C', 'E'] + ['Am', 'F', 'C', 'G'] * 3 + ['Dm', 'F', 'Am', 'E'] + ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'] + ['F', 'C', 'Am', 'Am']
seq = seq[:36]

def section(bar):
    t = bar * BAR
    if t < 6: return 'open'
    if t < 20: return 'jet'
    if t < 24: return 'grid'
    if t < 34: return 'race'
    if t < 46: return 'rotor'
    if t < 60: return 'depths'
    if t < 64: return 'montage'
    return 'end'

slow0 = cues['slow_start'][0] if cues['slow_start'] else 54.5
slow1 = cues['slow_end'][0] if cues['slow_end'] else slow0 + 1.25
def muted(t): return slow0 - 0.02 <= t < slow1   # the score drops out for the slow-motion hit

for bar, ch in enumerate(seq):
    t0 = bar * BAR; sec = section(bar); notes = PROG[ch]; root = ROOT[ch]
    # pad: always, darker under water, brighter at the end
    cut = {'open': 900, 'depths': 650, 'end': 2200, 'montage': 1900}.get(sec, 1400)
    if not muted(t0) and not (t0 < slow0 < t0 + BAR):
        put('pad', t0, pad(notes + [notes[0] + 12], BAR, 0.09 if sec != 'end' else 0.12, cut))
    else:
        put('pad', t0, pad(notes, max(0.05, slow0 - t0), 0.09, cut)) if slow0 > t0 else None
    for b in range(16):                                   # sixteenth-note grid
        t = t0 + b * BEAT / 4
        if muted(t): continue
        beat = b // 4; off = b % 4
        # arpeggio: up-down over the chord, two octaves
        arp = [notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[0] + 24, notes[2] + 12, notes[1] + 12, notes[0] + 12, notes[2]]
        if sec in ('open', 'jet', 'race', 'montage', 'end') or (sec == 'depths' and b % 2 == 0) or (sec == 'rotor' and b % 2 == 0) or sec == 'grid' and b % 4 == 0:
            a = 0.05 if sec == 'open' else (0.08 if sec != 'depths' else 0.05)
            put('arp', t, pluck(arp[b % 8], a, cut=1800 if sec in ('open', 'depths') else 3400), pan=(-0.35 if b % 2 else 0.35))
            put('arp', t + 3 * BEAT / 4, pluck(arp[b % 8], a * 0.3, cut=1500), pan=(0.5 if b % 2 else -0.5))  # dotted-eighth echo
        # bass
        if sec in ('jet', 'montage') and off in (0, 2):
            put('bass', t, bassnote(root, BEAT / 2 * 0.9))
        elif sec == 'race' and off in (0, 2):
            put('bass', t, bassnote(root + (12 if off == 2 else 0), BEAT / 2 * 0.85, 0.30))
        elif sec == 'rotor' and off == 0 and beat in (0, 2):
            put('bass', t, bassnote(root, BEAT * 1.6, 0.36, 500))
        elif sec == 'depths' and b == 0:
            put('bass', t, bassnote(root, BAR * 0.95, 0.22, 300))
        elif sec == 'end' and b == 0 and bar < 35:
            put('bass', t, bassnote(root, BAR, 0.28, 600))
        # drums
        if sec in ('jet', 'race', 'montage') and off == 0: put('drums', t, kick())
        if sec in ('jet', 'race', 'montage') and off == 0 and beat in (1, 3): put('drums', t, snare())
        if sec in ('jet', 'race', 'montage') and off == 2: put('drums', t, hat(0.08, open_=(sec == 'race')), pan=0.3)
        if sec == 'montage' and off in (1, 3): put('drums', t, hat(0.05), pan=-0.3)
        if sec == 'rotor' and b in (0, 10): put('drums', t, kick())
        if sec == 'rotor' and b == 8: put('drums', t, snare(0.5))
        if sec == 'rotor' and off == 2: put('drums', t, hat(0.07), pan=0.25)
        if sec == 'grid' and b == 0: put('drums', t, kick(0.6))
        if sec == 'depths' and b in (0, 6) and t0 >= 57: put('drums', t, kick(0.45))
    # fills into section changes
    if (bar + 1) * BAR in DISSOLVES + [24, 60]:
        for k in range(4): put('drums', t0 + BAR - BEAT + k * BEAT / 4, snare(0.25 + 0.08 * k))

# lead hook for the montage and the end card: square wave, a little vibrato
def lead(n, dur, amp=0.07):
    t = tt(dur + 0.1); f = hz(n) * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.2))
    x = square(1, np.cumsum(f) / SR, 20, 0.5) if False else np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.6
    return lp(x, 2600) * adsr(t, 0.01, 0.3, 0.7, dur, 0.08) * amp
hook = [(76, 1), (74, 0.5), (72, 0.5), (71, 1), (69, 1)]
for base in (60, 64, 68):
    t = base
    for n, d in hook:
        put('lead', t, lead(n, d * BEAT * 2 * 0.95), pan=0.1); t += d * BEAT * 2
put('lead', 70.0, lead(69, 1.8, 0.06))

# accents: a crash on every section start, a riser into every dissolve
for t in [6, 8.0, 20, 24, 34, 46, 60, 64]: put('drums', t, crash())
for t in DISSOLVES:
    put('sfx', t - 1.4, noise_sweep(1.6, 400, 6000, 0.16))

# ---------------------------------------------------------------- effects, on the logged frames
def boom(amp=0.8, low=55, dur=1.8, bright=2500):
    t = tt(dur); n = rng.standard_normal(len(t))
    body = lp(n, bright) * np.exp(-t * 3.2) * 0.7 + np.sin(2 * np.pi * np.cumsum(low * (1 + 1.5 * np.exp(-t * 9))) / SR) * np.exp(-t * 3) * 0.9
    return body * np.minimum(1, t / 0.004) * amp
def whoosh(dur=0.9, f0=600, f1=3000, amp=0.3): return noise_sweep(dur, f0, f1, amp)
def beep(f, dur, amp=0.18):
    t = tt(dur); return np.sign(np.sin(2 * np.pi * f * t)) * adsr(t, 0.003, 0.05, 0.8, dur - 0.03, 0.03) * amp * 0.5
def ping(amp=0.22):
    t = tt(2.4); x = np.sin(2 * np.pi * 1320 * t) * np.exp(-t * 2.4) + 0.3 * np.sin(2 * np.pi * 2640 * t) * np.exp(-t * 4)
    return x * np.minimum(1, t / 0.005) * amp
def engine_pass(dur, f0, f1, amp):
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur); ph = np.cumsum(f) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * 0.5 + 0.5 * np.sin(2 * np.pi * ph * 0.5)
    return lp(x, 1600) * np.sin(np.pi * t / dur) ** 0.8 * amp

for t in cues['missile_fire']: put('sfx', t, whoosh(1.1, 300, 4000, 0.32)); put('sfx', t, boom(0.25, 90, 0.5, 4000))
for t in cues['missile_hit']: put('sfx', t, boom(0.85))
for t in cues['rocket_fire']: put('sfx', t, whoosh(0.5, 900, 5000, 0.18), pan=rng.uniform(-0.3, 0.3))
for t in cues['rocket_hit']: put('sfx', t, boom(0.45, 70, 1.2, 3500), pan=rng.uniform(-0.4, 0.4))
for t in cues.get('lights', []): put('sfx', t, beep(880, 0.22))
for t in cues['go']: put('sfx', t, beep(1760, 0.5, 0.22)); put('sfx', t + 0.05, engine_pass(3.5, 90, 260, 0.16))
for t in cues['roll']: put('sfx', t, whoosh(0.8, 500, 2500, 0.18))
for t in cues['ready']: put('sfx', t, beep(1320, 0.07)); put('sfx', t + 0.12, beep(1320, 0.07)); put('sfx', t + 0.24, beep(1760, 0.12))
for t in [47.0, 51.0, 57.5]: put('sfx', t, ping(0.16), pan=-0.2)
# race: engine passes under the coast pack and the mesa
put('sfx', 24.0, engine_pass(3.0, 180, 240, 0.10)); put('sfx', 30.5, engine_pass(3.5, 260, 300, 0.11))
# rotor chop under the Dusk Rotor section
t = tt(12.0); chop = lp(rng.standard_normal(len(t)), 900) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 6.2 * t))) * np.minimum(1, t / 1.5) * np.minimum(1, (12 - t) / 1.0) * 0.10
put('sfx', 34.0, chop)
# the torpedo hit: a deep, slowed boom that rings through the silence, then a second blast when time speeds up again
for t in cues['torpedo_hit']:
    put('sfx', t, boom(1.0, 38, 3.2, 900)); put('sfx', t, whoosh(2.2, 200, 60, 0.12))
for t in cues['slow_end']: put('sfx', t, boom(0.5, 60, 1.5, 2600))

# ---------------------------------------------------------------- mix down the music, keep effects separate
music = sum(buses[k] * g for k, g in [('drums', 0.9), ('bass', 0.85), ('pad', 0.8), ('arp', 0.75), ('lead', 0.8)])
# a short room
ir_t = tt(1.6); ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t * 4.0)[:, None]; ir[:, 0] *= 0.9
wet = np.stack([fftconvolve(music[:, c], ir[:, c])[:N] for c in range(2)], 1) * 0.035
music = music + wet
# under water the whole score sits behind a low-pass; it opens again for the montage
dep0, dep1 = int(46.5 * SR), int(60.0 * SR)
music[dep0:dep1] = lp(music[dep0:dep1], 1500, 2) * 1.15
fade = np.ones(N); fade[int(70.5 * SR):] = np.linspace(1, 0, N - int(70.5 * SR)); music *= fade[:, None]
sfx = buses['sfx'] * fade[:, None]
music = music * (0.6 / np.abs(music).max()); sfx = sfx * (0.9 / max(1e-6, np.abs(sfx).max()))   # gain staging before the duck
env = lp(np.abs(sfx).max(axis=1), 12, 1); env = np.clip(env / 0.25, 0, 1)
music = music * (1 - 0.45 * env)[:, None]                       # about -5 dB under a loud effect
mix = music + sfx
for name, x in [('music', music), ('sfx', sfx), ('mix', mix)]:
    sf.write(os.path.join(OUT, name + '.wav'), np.clip(x, -1, 1).astype(np.float32), SR, subtype='FLOAT')
print('cues', {k: [round(x, 2) for x in v] for k, v in cues.items()})
print('peaks music %.2f sfx %.2f' % (np.abs(music).max(), np.abs(sfx).max()))
