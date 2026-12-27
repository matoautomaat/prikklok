"""The mixing desk of the films 40 (Bear Heart) and 57 (Hound of the Deep). Real recordings (public domain or CC0; where each comes from:
SOURCES_40_57.md) are cut, tuned, warmed and laid in time; only the lowest tone under a blow is worked out here. Same input, same result.
    python 57.py <library folder> cues/57.json <out .mp3> [film.mp4 film_with_sound.mp4]
Everything is kept as M (the middle) and S (the sides, opposite on left and right): together in one phone speaker S disappears and nothing is lost.
Needs numpy, scipy and ffmpeg."""
import json, subprocess, sys
import numpy as np
from scipy.ndimage import map_coordinates, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, iirpeak, lfilter, resample_poly, sosfilt, sosfiltfilt

SR = 48000
TAU = 2 * np.pi
db = lambda x: 10 ** (x / 20)
LIB = '.'
_seen = {}


def load(name):
    if name not in _seen:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{LIB}/{name}.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float); _seen[name] = np.stack([(x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2])
    return _seen[name]


def hp(x, f, n=2): return sosfilt(butter(n, f, 'hp', fs=SR, output='sos'), x)
def lp(x, f, n=2): return sosfilt(butter(n, min(f, 23000), 'lp', fs=SR, output='sos'), x)


def bell(x, f, gain, q=1.0):
    A = 10 ** (gain / 40); w = TAU * f / SR; a = np.sin(w) / 2 / q; b = np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]); c = np.array([1 + a / A, -2 * np.cos(w), 1 - a / A])
    return lfilter(b / c[0], c / c[0], x)


def loud(x, win=.06):
    n = int(win * SR); m = x[0] if x.ndim == 2 else x
    return np.sqrt(uniform_filter1d(np.pad(m, n) ** 2, n).max() + 1e-18)


def line(n, pts):
    a, b = zip(*pts); return np.interp(np.arange(n) / SR, a, b)


def play(x, rate):
    """the tape faster or slower; rate: a number, or [(seconds in the result, rate), ...] for a pitch that moves"""
    n = x.shape[-1]
    if np.isscalar(rate): pos = np.arange(int(n / rate)) * rate
    else: pos = np.cumsum(line(int(n / min(r for _, r in rate)) + 1, rate)); pos = pos[pos < n - 1]
    top = rate if np.isscalar(rate) else max(r for _, r in rate)
    if top > 1.05: x = sosfiltfilt(butter(4, 21000 / top, 'lp', fs=SR, output='sos'), x)
    return np.stack([map_coordinates(c, [pos], order=3, mode='nearest') for c in x])


def warm(x, k):
    """saturation: gives a deep sound the overtones a phone can play; a little uneven, so there are even ones too"""
    p = np.abs(x[0]).max() + 1e-12; f = lambda v: np.tanh(k * v / p + .18 * k) - np.tanh(.18 * k)
    y = np.stack([f(x[0]), np.tanh(k * x[1] / p)]); return hp(y, 25)


_r = np.random.default_rng(4057)
_velvet = np.zeros(int(.024 * SR)); _velvet[_r.integers(40, len(_velvet), 26)] = _r.choice([-1, 1], 26) / np.sqrt(26); _velvet *= np.exp(-np.arange(len(_velvet)) / (.009 * SR))


def clip(name, a, b, rate=1, low=None, high=None, eq=(), drive=0, wide=.35, fi=.004, fo=.05, back=False, shape=None, beat=None, norm=.06):
    """a piece of a recording, ready to be laid down: seconds a..b of the file, loudest moment always equally loud"""
    x = load(name)[:, int(a * SR):int(b * SR)].copy()
    if back: x = x[:, ::-1]
    x = play(x, rate)
    if low: x = hp(x, low)
    if high: x = lp(x, high)
    for e in eq: x = bell(x, *e)
    if drive: x = warm(x, drive)
    n = x.shape[1]; t = np.arange(n) / SR; e = np.minimum(1, t / fi) * np.minimum(1, (n / SR - t) / fo); e = np.sin(e * np.pi / 2) ** 2
    if shape: e *= db(line(n, shape))
    if beat: e *= 1 - beat[1] * (.5 + .5 * np.cos(TAU * beat[0] * t))
    x *= e; x *= .2 / loud(x, norm)
    if wide: x[1] += wide * hp(fftconvolve(x[0], _velvet)[:n], 260)
    return x


def ring(x, freqs, q=180, amps=None):
    """a real sound (ice that cracks) sings through tuned bodies"""
    o = np.zeros_like(x)
    for i, f in enumerate(freqs):
        b, a = iirpeak(f, q, fs=SR); o += lfilter(b, a, x) * (amps[i] if amps else 1)
    return o * .2 / loud(o)


def breath(x, k=5, low=1500, high=3400):
    """the open mouth: the rasp that belongs to this very roar (its own overtones, driven), so it flutters along with it"""
    y = hp(x[0], 450); y = np.tanh(k * y / (np.abs(y).max() + 1e-12)); y = lp(hp(y, low, 3), high, 3); return np.stack([y, 0 * y]) * .2 / loud(y)


def drop(f0, f1, fast, fall, d=1.2, over=.5):
    """the lowest tone under a blow (worked out): it falls from f0 to f1, with overtones so that a phone hears it too"""
    t = np.arange(int(d * SR)) / SR; p = TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-t * fast)) / SR
    y = (np.sin(p) + over * (.6 * np.sin(2 * p) + .45 * np.sin(3 * p) + .25 * np.sin(4 * p)) * np.exp(-t * fall)) * np.exp(-t * fall) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .05)
    y *= .2 / loud(y); return np.stack([y, 0 * y])


class Desk:
    def __init__(self, long, tail=2.4, dark=3500, seed=1, early=.018):
        self.n = int(round(long * SR)); self.long = long; self.bus = {k: np.zeros((2, self.n)) for k in ('fx', 'bed', 'send')}; self.duck = np.ones(self.n); self.mute = np.ones(self.n)
        r = np.random.default_rng(seed); t = np.arange(int(tail * 1.2 * SR)) / SR; self.ir = []
        for k in range(2):
            z = r.standard_normal(len(t)); y = sum(sosfilt(butter(2, band, 'bp', fs=SR, output='sos'), z) * np.exp(-6.9 * t / (tail * f)) for band, f in (((90, 500), 1), ((500, dark), .75), ((dark, dark * 3), .35)))
            y *= np.clip((t - early) / .012, 0, 1); self.ir.append(y / np.sqrt((y ** 2).sum()))

    def put(self, x, at, g=0, send=None, pan=0, bus='fx', hit=False):
        """hit: the blow itself (not the start of the clip) falls on `at`"""
        if hit:
            e = np.sqrt(uniform_filter1d(x[0] ** 2, 144)); at -= int(np.argmax(e > .35 * e.max())) / SR
        i = int(round(at * SR)); x = x[:, max(0, -i):]; i = max(0, i); m = min(x.shape[1], self.n - i)
        if m <= 0: return
        x = x[:, :m] * db(g); p = pan if not np.isscalar(pan) else [(0, pan)]; p = line(m, p) if len(p) > 1 else np.full(m, p[0][1])
        x = np.stack([x[0], x[1] + .8 * p * x[0]]); self.bus[bus][:, i:i + m] += x
        if send is not None: self.bus['send'][:, i:i + m] += x * db(send)

    def dip(self, a, b, depth, inn=.03, out=.06, all=False):
        """makes room: the bed (or everything) goes down between a and b"""
        t = np.arange(self.n) / SR; k = np.clip((t - a + inn) / inn, 0, 1) * np.clip((b + out - t) / out, 0, 1); g = db(depth * np.sin(k * np.pi / 2) ** 2)
        if all: self.mute *= g
        else: self.duck *= g

    def finish(self, push=0, ride=None, ceiling=-1.6, out_fade=.12, glue=2.2, fade=None, lift=None):
        """ride: the large line before everything is held together; lift: the same after it (what must stand out); fade: (from, to), the last smooth fall"""
        w = np.stack([hp(fftconvolve(self.bus['send'][0], h)[:self.n], 110) for h in self.ir]); w[1] = hp(w[1], 200)
        x = self.bus['fx'] + self.bus['bed'] * self.duck + w * np.array([[1.0], [.75]])
        x = x * self.mute * (db(line(self.n, ride)) if ride else 1) * db(push); x = hp(x, 28)
        lr = np.stack([x[0] + x[1], x[0] - x[1]])
        lev = np.sqrt(uniform_filter1d((lr ** 2).mean(0), int(.22 * SR)) + 1e-12); over = np.maximum(0, 20 * np.log10(lev) + 14); lr *= db(-uniform_filter1d(over * (1 - 1 / glue), int(.1 * SR)))  # holds the loudest together, so slowly that a roar keeps its flutter and a blow its point
        if lift: lr *= db(line(self.n, lift))
        lr = np.where(np.abs(lr) > .5, np.sign(lr) * (.5 + .5 * np.tanh((np.abs(lr) - .5) / .5)), lr)  # soft tops
        if fade: s = np.clip((np.arange(self.n) / SR - fade[0]) / (fade[1] - fade[0]), 0, 1); lr *= np.cos(s * np.pi / 2) ** 2
        top = db(ceiling); up = np.abs(resample_poly(lr, 4, 1, axis=1)).reshape(2, -1, 4).max((0, 2)); need = np.minimum(1, top / np.maximum(up, 1e-9)); k = int(.004 * SR)
        g = uniform_filter1d(minimum_filter1d(need, 2 * k + 1), k); lr *= g; t = np.arange(self.n) / SR
        return np.clip(lr * np.minimum(1, (self.long - t) / out_fade) * np.minimum(1, t / .01), -top, top)


def run(cook):
    """python <id>.py library cues.json out.mp3 [film.mp4 film_with_sound.mp4]"""
    global LIB
    a = sys.argv[1:]; LIB = a[0]; sheet = json.load(open(a[1])); lr = cook(sheet)
    pcm = lr.T.astype(np.float32).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', a[2]], input=pcm, check=True)
    if len(a) > 4: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a[3], '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', a[4]], input=pcm, check=True)
