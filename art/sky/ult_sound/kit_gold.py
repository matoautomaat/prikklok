"""Tools for the film sound of 61, 59 and 37 (61.py, 59.py, 37.py): real recordings cut, tuned, layered, put in a hall and mastered.
Needs numpy, scipy and ffmpeg. The recordings (public domain / CC0, rows in SOURCES_A.md and SOURCES_B.md) are not in the project, the cue sheets are in cues/:
  ULTSOUND=<folder with lib/>  python3 art/sky/ult_sound/61.py
Everything is stereo float at 48 kHz, shape (2, n). Fixed seeds: the same recordings give the same track every time."""
import os, json, subprocess
from fractions import Fraction
import numpy as np
from scipy import signal as sg
from scipy.ndimage import map_coordinates, maximum_filter1d, uniform_filter1d
HZ = 48000
WORK = os.environ.get('ULTSOUND', '/tmp/claude-0/s/315604982439/scratchpad/ultsound')
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '../../../web/sky/assets/ult')
db = lambda v: 10 ** (v / 20)
_raw = {}

def note(n):  # 'D3' -> Hz
    k = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}[n[:-1]]
    return 440 * 2 ** ((k - 9 + 12 * (int(n[-1]) - 4)) / 12)

def rec(name):
    if name not in _raw:
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{WORK}/lib/{name}.wav', '-ac', '2', '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        _raw[name] = np.frombuffer(b, np.float32).reshape(-1, 2).T.astype(float)
    return _raw[name]

def fade(x, i=.003, o=.03):
    x = x.copy(); n = x.shape[1]; a, b = min(n, int(i * HZ)), min(n, int(o * HZ))
    if a > 1: x[:, :a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b > 1: x[:, n - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x

def speed(x, r):  # like a tape: faster and higher
    f = Fraction(1 / r).limit_denominator(160)
    return x if f == 1 else sg.resample_poly(x, f.numerator, f.denominator, axis=1)

def cut(name, a=0, b=None, r=1, i=.003, o=.05, back=False):  # a..b: seconds in the recording
    x = rec(name)[:, int(a * HZ): None if b is None else int(b * HZ)]
    x = speed(x, r)
    if back: x = x[:, ::-1]
    return level(fade(x, i, o))

def hit(name, a, b, r=1, o=.1):  # a blow: begins exactly where it begins, so all layers of a blow fall together
    x = rec(name)[:, int(a * HZ):int(b * HZ)]; e = np.abs(x).max(0); k = max(0, int(np.argmax(e > .3 * e.max())) - int(.002 * HZ)); return level(fade(speed(x[:, k:], r), .0008, o))

def mid(name, a, b, r=1, o=.1, lo=300, hi=1500, k=3.): return level(fade(drive(bp(hit(name, a, b, r, o) * 1.6, lo, hi), k), .0008, o))  # only what a phone can play of a real blow, pushed until it is thick
def crack(long=.8, r=1.):  # sky, stone and iron between 300 and 1500 Hz: the punch of a big blow on a small speaker
    n = int(long * HZ); y = np.zeros((2, n))
    for name, a, k, g, w in (('thunder_tearing_sky', .15, .8, 0, 1.6), ('thunder_giant_crack_long', 0, .85, 0, 1.4), ('avalanche_denali_blocks', 1.5, .7, -3, 1.6), ('boom_dam_blast', .1, 1.5, -2, 1.3)): x = wide(mid(name, a, a + long * k * r, k * r, .2), w)[:, :n]; y[:, :x.shape[1]] += x * db(g)
    return level(shape(y, (0, 2), (.05, 0), (long * .4, -3), (long, -18)))

def warp(x, f, long):  # f(t) -> speed at every moment: passing by, winding up
    t = np.arange(int(long * HZ)) / HZ; at = np.cumsum(f(t)); at = at[at < x.shape[1] - 2]
    return np.stack([map_coordinates(c, [at], order=3, mode='nearest') for c in x])

def loop(x, long, cross=.25):  # goes on without a seam
    n, c = int(long * HZ), int(cross * HZ); w = np.linspace(0, np.pi / 2, c); out = x.copy()
    while out.shape[1] < n:
        out = np.concatenate([out[:, :-c], out[:, -c:] * np.cos(w) + x[:, :c] * np.sin(w), x[:, c:]], 1)
    return out[:, :n]

def filt(x, kind, f, order=2): return sg.sosfilt(sg.butter(order, f, kind, fs=HZ, output='sos'), x, axis=1)
hp = lambda x, f, o=2: filt(x, 'high', f, o)
lp = lambda x, f, o=2: filt(x, 'low', f, o)
bp = lambda x, a, b, o=2: filt(x, 'band', [a, b], o)
def bell_eq(x, f, gain, q=1.):  # one hump or dip
    A = 10 ** (gain / 40); w = 2 * np.pi * f / HZ; al = np.sin(w) / (2 * q); c = np.cos(w)
    return sg.lfilter(np.array([1 + al * A, -2 * c, 1 - al * A]) / (1 + al / A), [1, -2 * c / (1 + al / A), (1 - al / A) / (1 + al / A)], x, axis=1)
def shelf(x, f, gain):  # everything above f
    A = 10 ** (gain / 40); w = 2 * np.pi * f / HZ; c, s = np.cos(w), np.sin(w) / 2 * np.sqrt(2) * 2 * np.sqrt(A) / 1
    b = [A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]; a = [(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]
    return sg.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=1)
def sweep(x, f0, f1, curve=1.):  # a low-pass that opens or closes: short overlapping blocks
    n = x.shape[1]; h = 1024; w = np.hanning(2 * h + 1)[:-1]; out = np.zeros((2, n + 2 * h)); p = np.pad(x, ((0, 0), (h, 2 * h))); f = np.fft.rfftfreq(2 * h, 1 / HZ); 
    for k in range(0, n + h, h):
        c = f0 * (f1 / f0) ** (min(1, k / n) ** curve); S = np.fft.rfft(p[:, k:k + 2 * h] * w) / np.sqrt(1 + (f / c) ** 6); y = np.fft.irfft(S, 2 * h); e = min(2 * h, out.shape[1] - k); out[:, k:k + e] += y[:, :e]
    return out[:, h:h + n]
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def level(x):  # the loudest twentieth of a second becomes 0 (= -12 dBFS rms), so every number in a recipe means the same
    y = filt(x, 'high', 70, 1); k = int(.05 * HZ)
    if y.shape[1] < k: y = np.pad(y, ((0, 0), (0, k)))
    return x * (.25 / (np.sqrt(uniform_filter1d((y ** 2).mean(0), k).max()) + 1e-9))
def shape(x, *pts):  # volume by points (seconds, dB)
    t = np.arange(x.shape[1]) / HZ; return x * db(np.interp(t, [p[0] for p in pts], [p[1] for p in pts]))
def duck(x, times, depth=6., back=.14):  # makes room for every blow (times: seconds in x) and comes up again behind it
    t = np.arange(x.shape[1]) / HZ; g = np.zeros_like(t)
    for a in times: u = t - a; g = np.maximum(g, np.where(u < 0, np.clip(1 + u / .015, 0, 1), np.exp(-np.maximum(u, 0) / back)))
    return x * db(-depth * g)
def die(x, k): return x * np.exp(-np.arange(x.shape[1]) / HZ * k)
def wide(x, k):  # k > 1 wider; one that was mono first gets a different comb left and right (adds up to the same in mono)
    m, s = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2
    if np.abs(s).max() < 1e-4 * np.abs(m).max(): d = int(.011 * HZ); s = np.concatenate([np.zeros(d), hp(np.stack([m, m]), 250)[0][:-d]]) * .4
    return np.stack([m + k * s, m - k * s])

# ---- a little of our own, under the recordings
def T(long): return np.arange(int(long * HZ)) / HZ
def two(x): return np.stack([x, x])
def sub(f0, f1, long, k=8., decay=3.):  # a drop, with overtones so a small speaker tells it too
    t = T(long); f = f1 + (f0 - f1) * np.exp(-t * k); p = 2 * np.pi * np.cumsum(f) / HZ; e = np.exp(-t * decay) * np.minimum(1, t / .003)
    return level(fade(two(np.tanh(2.2 * e * np.sin(p)) + .35 * e * np.sin(2 * p) + .22 * e * np.sin(3 * p)), .001, .05))
def body(f0, f1, long=.5, k=16., decay=8.):  # 120..450 Hz, the part of a blow a phone can make
    t = T(long); f = f1 + (f0 - f1) * np.exp(-t * k); p = 2 * np.pi * np.cumsum(f) / HZ; e = np.exp(-t * decay) * np.minimum(1, t / .002)
    return level(fade(two(np.tanh(3 * e * (np.sin(p) + .5 * np.sin(2.01 * p) + .3 * np.sin(3.02 * p)))), .001, .04))

_ir = {}
def hall(long=3., dark=4200., seed=1):
    if (long, dark, seed) not in _ir:
        g = np.random.default_rng(seed); n = int(long * HZ); t = np.arange(n) / HZ; w = g.standard_normal((2, n)); lo = lp(w, dark * .25) * np.exp(-t * 5.2 / long) * 1.5; hi = lp(hp(w, dark * .25), dark) * np.exp(-t * 9 / long)
        y = (lo + hi) * np.minimum(1, t / .03); y = hp(y, 110); _ir[(long, dark, seed)] = y / np.sqrt((y ** 2).sum(1, keepdims=True))
    return _ir[(long, dark, seed)]

class Mix:
    def __init__(s, long): s.n = round(long * HZ); s.pad = 4 * HZ; s.dry = np.zeros((2, s.n + s.pad)); s.wet = {}; s.gates = []; s.done = 0.
    def add(s, x, t, vol=0., pan=0., send=None, room=(2.6, 4200.)):  # send: how much goes to the hall (dB under the sound itself)
        a, b = np.cos((pan + 1) * np.pi / 4) * 2 ** .5, np.sin((pan + 1) * np.pi / 4) * 2 ** .5; x = x * db(vol); x = np.stack([x[0] * a, x[1] * b]) if pan else x
        k = round(t * HZ);
        if k < 0: x = x[:, -k:]; k = 0
        e = min(x.shape[1], s.dry.shape[1] - k)
        if e <= 0: return
        s.dry[:, k:k + e] += x[:, :e]
        if send is not None: s.wet.setdefault(room, np.zeros_like(s.dry))[:, k:k + e] += x[:, :e] * db(send)
    def hush(s, a, b, depth=-70., i=.03, o=.004): s.gates.append((a, b, depth, i, o))  # real silence: also the hall holds its breath
    def touch(s, f): s.dry = f(s.sum(False)); s.wet = {}; s.gates = []  # everything so far, hall included, goes through f
    def ride(s, *pts): s.touch(lambda y: shape(y, *pts))  # one hand on the volume of everything so far: (second of the film, dB)
    def choke(s, t, depth, o=.012): s.ride((t - o, 0), (t, -depth))  # a new blow pushes the old tails away
    def close(s, t, o=.015):  # everything so far, hall included, ends here for good
        y = s.sum(False); y *= np.interp(np.arange(y.shape[1]) / HZ, [t - o, t], [1, 0]); s.done = s.done + y; s.dry[:] = 0; s.wet = {}; s.gates = []
    def sum(s, all=True):
        y = s.dry.copy()
        for (long, dark), x in s.wet.items(): h = hall(long, dark); y += np.stack([sg.fftconvolve(x[c], h[c])[:y.shape[1]] for c in (0, 1)])
        t = np.arange(y.shape[1]) / HZ
        for a, b, d, i, o in s.gates: y *= db(np.interp(t, [a - i, a, b - o, b], [0, d, d, 0]))
        return (y + s.done)[:, :s.n] if all else y

def kw(x):  # K weighting (BS.1770, 48 kHz)
    y = sg.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=1)
    return sg.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=1)
def lufs(x, win=1.): p = (kw(x) ** 2).sum(0); k = int(win * HZ); c = np.cumsum(np.concatenate([[0], p])); return -.691 + 10 * np.log10((c[k:] - c[:-k]) / k + 1e-12)
def limit(x, top):  # looks ahead 4 ms, on four times the samples
    u = np.abs(sg.resample_poly(x, 4, 1, axis=1)).max(0).reshape(-1, 4).max(1); k = int(.004 * HZ); g = np.minimum(1, top / np.maximum(u, 1e-9)); g = -maximum_filter1d(-g, 2 * k + 1)
    r = np.exp(-1 / (.09 * HZ))
    out = np.empty_like(g); v = 1.
    for i, q in enumerate(g): v = q if q < v else v * r + q * (1 - r); out[i] = v  # down at once, back slowly
    return x * uniform_filter1d(out, k)
def master(x, peak=-10.1, top=-2.0, end=.12, sheen=2.5):
    x = bell_eq(hp(x, 32, 2), 52, -3.5, .8); x = shelf(shelf(x, 2800, 2.), 7500, sheen)
    for _ in range(4): y = limit(1.0 * np.tanh(x * .9) / .9, db(top)); x = x * db(np.clip(peak - lufs(y).max(), -6, 6))
    return fade(limit(np.tanh(x * .9) / .9, db(top)), .004, end)

def cues(id):
    with open(f'{HERE}/cues/{id}.json') as f: c = json.load(f)
    return c, {q['id']: q for q in c['cues']}
def finish(id, y, film):
    os.makedirs(GAME, exist_ok=True); os.makedirs(f'{WORK}/out', exist_ok=True); w = f'{WORK}/work/f{id}.f32'; os.makedirs(f'{WORK}/work', exist_ok=True); y.T.astype(np.float32).tofile(w); mp3 = os.path.normpath(f'{GAME}/f{id}.mp3'); raw = ['-f', 'f32le', '-ar', str(HZ), '-ac', '2', '-i', w]
    run = lambda *a: subprocess.run(['nice', '-n', '10', 'ffmpeg', '-v', 'error', '-y', *a], check=True)
    run(*raw, '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-map_metadata', '-1', mp3)
    run('-i', film, *raw, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', f'{WORK}/out/{id}_with_sound.mp4'); os.remove(w); print(mp3, os.path.getsize(mp3), 'bytes', f'{y.shape[1] / HZ:.3f} s')
