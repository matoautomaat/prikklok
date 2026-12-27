"""Tools for the film tracks 53 (Blue River) and 58 (Thunder Dragon): take a moment out of a real recording, tune, filter, place and pan it,
give it a valley or a heaven to ring in, duck the beds under the blows, master, write the mp3 and put it under the film. Nothing here is random: the same result every time.
Every layer has a level L: the loudest tenth of a second of that layer, in dB (RMS), after all filtering. So the levels in a recipe can be read like a mixer.
The recordings (public domain and CC0) are not in the repository: ULT_LIB says where they are, docs/CREDITS.md and the SOURCES list say where they come from."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
SR = 48000
WORK = os.environ.get('ULT_WORK', '/tmp/claude-0/s/315604982439/scratchpad/ultsound')
LIB = os.environ.get('ULT_LIB', WORK + '/lib')
FILMS = os.environ.get('ULT_FILMS', os.path.join(os.path.dirname(WORK), 'show/ult'))
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(HERE + '/../../..')
OUT = os.environ.get('ULT_OUT', ROOT + '/web/sky/assets/ult')
db = lambda v: 10 ** (v / 20)
_c = {}
def clip(name):
    if name not in _c:
        if '/' in name:   # one of our own small mp3 files
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', ROOT + '/' + name, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
        else:
            x, sr = sf.read(f'{LIB}/{name}.wav', always_2d=True); assert sr == SR
        _c[name] = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
    return _c[name]
def filt(x, lo=None, hi=None, order=2, zero=False):
    f = sosfiltfilt if zero else sosfilt
    if lo: x = f(butter(order, lo, 'hp', fs=SR, output='sos'), x, axis=0)
    if hi: x = f(butter(order, hi, 'lp', fs=SR, output='sos'), x, axis=0)
    return x
def bell(x, f0, g, q=.8):   # a wide bump or dip round f0
    a = db(g / 2); w = 2 * np.pi * f0 / SR; al = np.sin(w) / 2 / q; b = np.array([1 + al * a, -2 * np.cos(w), 1 - al * a]); d = np.array([1 + al / a, -2 * np.cos(w), 1 - al / a])
    return sosfilt(np.r_[b / d[0], d / d[0]][None], x, axis=0)
def loud(x):
    m = (x ** 2).mean(1); n = int(.1 * SR)
    if len(m) <= n: return np.sqrt(m.sum() / n + 1e-14)
    c = np.cumsum(np.r_[0, m]); return np.sqrt((c[n:] - c[:-n]).max() / n + 1e-14)
def line(n, pts):   # pts: [(seconds, value), ...]
    return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])
def hall(seconds, dark, seed, early=.012):
    r = np.random.default_rng(seed); n = int(seconds * SR); t = np.arange(n) / SR; h = r.standard_normal((n, 2)) * np.exp(-6.9 * t / seconds)[:, None]
    h = filt(h, 160, dark); h *= np.minimum(1, t / early)[:, None]; return h / np.sqrt((h ** 2).sum(0))
class Mix:
    trim = 0.   # dB on everything that is put in from here on: the balance of the parts of a film
    def __init__(s, long):
        s.long = long; s.n = int(round(long * SR)); s.bus = {k: np.zeros((s.n + SR, 2)) for k in ('bed', 'fx', 'hit', 'valley', 'heaven', 'last')}
    def put(s, x, t, bus='fx', valley=0., heaven=0.):
        i = int(round(t * SR)); a = max(0, -i); x = x[a:]; i = max(0, i); x = x[:max(0, s.n + SR - i)] * db(s.trim)
        s.bus[bus][i:i + len(x)] += x
        if valley: s.bus['valley'][i:i + len(x)] += x * valley
        if heaven: s.bus['heaven'][i:i + len(x)] += x * heaven
    def add(s, name, t, on, pre=.0, post=1., L=-20, sp=1., fi=.004, fo=.15, lo=None, hi=None, eq=(), sat=0., pan=0., wide=1., shape=None, wob=None, back=False, even=0., **k):
        """The moment `on` (seconds in the recording) lands on `t`; it begins `pre` before and lasts `post` after it, both in seconds of the FILM. sp: speed (and pitch), a number or (from, to). pan: -1..1 or [(seconds, pan)]; shape: [(seconds from its begin, dB)]"""
        x = clip(name); n = int((pre + post) * SR)
        if back: x = x[::-1]; on = len(x) / SR - on
        v = np.linspace(sp[0], sp[1], n) if isinstance(sp, tuple) else np.full(n, float(sp))
        p = np.cumsum(v) - v[0]; p += on * SR - p[min(n - 1, int(pre * SR))]
        if v.max() > 1.05: x = filt(x, None, min(20000, 21000 / v.max()), 4)
        q = np.arange(len(x)); y = np.stack([np.interp(p, q, x[:, j], left=0, right=0) for j in (0, 1)], 1)
        y = filt(y, lo, hi)
        for e in eq: y = bell(y, *e)
        g = np.minimum(1, np.arange(n) / SR / max(fi, 1e-4)) * np.clip((n - np.arange(n)) / SR / max(fo, 1e-4), 0, 1) ** 1.6
        y = y * g[:, None]
        if shape: y *= db(line(n, shape))[:, None]
        if even:   # a slow hand that lifts the soft parts of a voice: loud without breaking it
            m = np.sqrt(filt((y ** 2).mean(1), None, 9, 1, True).clip(1e-9)); y = y * ((np.maximum(m, m.max() * .06) / m.max()) ** -even)[:, None]
        if sat: y = y / (loud(y) + 1e-9) * .35; y = np.tanh(y * (1 + sat * 3)) ; y = filt(y, 30, None)
        if wob: tt = np.arange(n) / SR; y *= (1 - wob[1] * (.5 - .5 * np.cos(2 * np.pi * wob[0] * tt)))[:, None]
        m, d = y.mean(1), (y[:, 0] - y[:, 1]) / 2 * wide; y = np.stack([m + d, m - d], 1)
        a = line(n, pan) if isinstance(pan, list) else np.full(n, float(pan)); a = (a + 1) * np.pi / 4; y = y * np.stack([np.cos(a), np.sin(a)], 1) * 2 ** .5
        y *= db(L) / loud(y); s.put(y, t - pre, **k); return y
    def tone(s, t, long, f, L, fi=.05, fo=.3, bend=1., parts=((1, 1), (2, .4), (3, .2), (4, .1)), beat=.6, decay=0., shape=None, drive=0., pan=0., **k):
        n = int(long * SR); u = np.arange(n) / SR; w = f * np.linspace(1, bend, n); ph = 2 * np.pi * np.cumsum(w) / SR
        y = np.stack([sum(a * np.sin(ph * h + 2 * np.pi * beat * u * z * h ** .5 + h) for h, a in parts) for z in (-.5, .5)], 1)
        y *= (np.minimum(1, u / fi) * np.clip((long - u) / fo, 0, 1) ** 1.5 * np.exp(-u * decay))[:, None]
        if shape: y *= db(line(n, shape))[:, None]
        if drive: y = np.tanh(y * drive)
        y *= db(L) / loud(y) * np.array([1 - max(0, pan), 1 + min(0, pan)]); s.put(y, t, **k)
    def drop(s, t, f0, f1, L, long=1.2, fast=9., fo=.3, drive=1.6, bus='hit', **k):   # the blow in your chest, with overtones a phone can make
        n = int(long * SR); u = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-u * fast)) / SR
        y = np.tanh(drive * np.sin(ph) * np.exp(-u * 3.2 / long)) + .28 * np.sin(2 * ph) * np.exp(-u * 5 / long) + .3 * np.sin(4 * ph) * np.exp(-u * 7 / long)
        y *= np.minimum(1, u / .003) * np.clip((long - u) / fo, 0, 1); y = np.stack([y, y], 1); s.put(y * db(L) / loud(y), t, bus, **k)
    def snaps(s, times, L=-24, pan=0., body=.5, seed=1, hi=8500, lo=250, long=.16, sp=None, **k):
        """real sparks, one per time: the recording of the spark chamber, each spark with a slowed copy of itself as its body"""
        r = np.random.default_rng(seed); on = sparks()
        for i, t in enumerate(times):
            o = on[int(r.integers(len(on)))]; v = sp or r.uniform(.72, 1.12); l = L[i] if isinstance(L, (list, np.ndarray)) else L + r.uniform(-4, 1); p = pan[i] if isinstance(pan, (list, np.ndarray)) else np.clip(pan + r.uniform(-.75, .75), -1, 1)
            s.add('elec_spark_chamber_snaps', t, o, .003, long, l, v, fo=long * .7, lo=lo, hi=hi, eq=((3200, -4, .8), (900, 4, .8)), pan=float(p), **k)
            if body: s.add('elec_spark_chamber_snaps', t, o, .003, long * 1.8, l - 3 + 20 * np.log10(body), v * .33, fo=long, lo=130, hi=2200, sat=.6, pan=float(p) * .6, **k)
    def forks(s, times, L, pan, seed, **k):   # a branch of lightning: not one spark but a handful, tumbling over each other
        r = np.random.default_rng(seed)
        for i, t in enumerate(times):
            n = int(r.integers(9, 20)); q = t + np.cumsum(r.uniform(.003, .015, n)); l = L[i % len(L)] if isinstance(L, (list, np.ndarray)) else L
            s.snaps(list(q), list(l + r.uniform(-9, 0, n) - np.linspace(0, 6, n)), list(np.clip((pan[i % len(pan)] + r.uniform(-.25, .25, n)), -1, 1)), .3, seed * 31 + i, long=.1, **k)
    def arc(s, a, b, L, seed, where, long=(.22, .4), gap=(.05, .11), hi=4200, body=1., grow=0., **k):
        """electricity that holds on: an arc of real sparks that crackles for a quarter of a second or longer, lets go, and jumps somewhere else. Mostly body, little hiss"""
        r = np.random.default_rng(seed); t, i = a, 0
        while t < b - .05:
            e = min(b, t + r.uniform(*long)); q = [t]
            while q[-1] < e: q.append(q[-1] + r.uniform(.006, .03))
            u = (np.array(q) - t) / (e - t); l = L + grow * (t - a) / (b - a) - 7 * u ** 1.5 + r.uniform(-7, 0, len(q)); l[0] = L + 1
            s.snaps(q, list(l), list(np.clip(where[i % len(where)] + .3 * u + r.uniform(-.1, .1, len(q)), -1, 1)), body, seed * 17 + i, hi, 180, .1, **k); t = e + r.uniform(*gap); i += 1
    def master(s, duck=(), gain=0., bed=((0, 0),), ride=((0, 0),), push=((0, 0),), fade=.25, tilt=-1.5, valley=(2.6, 3800, -13), heaven=(3.4, 5200, -12), air=9500):
        n = s.n + SR; b = s.bus
        for name, (sec, dark, lev), seed in (('valley', valley, 5), ('heaven', heaven, 9)):
            h = hall(sec, dark, seed); w = b[name]; b[name] = np.stack([fftconvolve(w[:, j] * .75 + w[:, 1 - j] * .25, h[:, j])[:n] for j in (0, 1)], 1) * db(lev) * 3
        g = line(n, list(bed))
        for t, deep, back in duck:   # the beds bow for a blow at t
            u = np.arange(n) / SR - t; g = g + np.where(u < 0, np.clip(u / .03 + 1, 0, 1), np.exp(-np.maximum(u, 0) / back)) * deep
        x = (b['bed'] * db(g)[:, None] + b['fx'] + b['hit'] + b['valley'] + b['heaven'])[:s.n]
        x = x * db(line(s.n, list(ride)))[:, None]   # one hand on the fader for the whole film; the bus 'last' does not follow it
        for t0, t1, deep, f in getattr(s, 'holes', []):   # the held breath: everything goes, and quickly
            u = np.arange(s.n) / SR; k = np.clip((u - t0) / f, 0, 1) * np.clip((t1 - u) / .006, 0, 1); x = x * db(deep * k)[:, None]
        x = x + b['last'][:s.n]; x = filt(x, 27, None); low = filt(x, None, 130, 2, True); m = low.mean(1); x = x - low + np.stack([m, m], 1)   # the deep in the middle
        x = bell(x, 3400, tilt, .7); hi = filt(x, air, None, 2, True); x = x - hi * .45; x = x * db(gain)
        a = np.abs(x).max(1); h = SR // 2; print('peaks before the limiter, dB, every half second:', ' '.join(f'{20 * np.log10(a[i:i + h].max() + 1e-6):.0f}' for i in range(0, len(a), h)))
        p = db(line(s.n, list(push)))[:, None]; x = np.where(p > 1.001, 1.3 * np.tanh(x * p / 1.3), x)   # the great blows are pressed full and round, like tape
        x = limit(x, 1.25, .004, .14); a = np.abs(x); x = np.where(a < .65, x, np.sign(x) * (.65 + .35 * np.tanh((a - .65) / .35)))   # the tops are rounded, not cut
        f = int(fade * SR); x[-f:] *= (np.linspace(1, 0, f) ** 1.5)[:, None]; k = int(.004 * SR); x[:k] *= np.linspace(0, 1, k)[:, None]; return x
def sparks():
    if 'on' not in _c:
        x = clip('elec_spark_chamber_snaps').mean(1); h = 240; e = np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)); o = []; last = -99
        for i in range(2, len(e) - 1):
            if e[i] > .05 and e[i] > 4 * e[i - 2] and i - last > 30: j = i * h - h + int(np.abs(x[i * h - h:i * h + h]).argmax()); o.append(j / SR); last = i
        _c['on'] = o
    return _c['on']
def limit(x, top, ahead=.004, back=.09):
    up = np.abs(resample_poly(x, 4, 1, axis=0)).max(1); up = up[:len(up) // 4 * 4].reshape(-1, 4).max(1)[:len(x)]; need = np.minimum(1, top / np.maximum(up, 1e-9)); a = int(ahead * SR)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    need = minimum_filter1d(need, 2 * a + 1); g = np.empty(len(need)); v = 1.; k = np.exp(-1 / back / SR)
    for i, q in enumerate(need.tolist()): v = q if q < v else 1 - (1 - v) * k if 1 - (1 - v) * k < q else q; g[i] = v
    return x * uniform_filter1d(g, a)[:, None]
def lufs(f, extra=''):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', extra + 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], capture_output=True, text=True).stderr
    v = lambda k: float(e.rsplit(k, 1)[1].split()[0]); return {'I': v('I:'), 'LRA': v('LRA:'), 'peak': v('Peak:')}
def curve(f, extra='', step=.1):   # momentary loudness
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-v', 'verbose', '-i', f, '-af', extra + 'ebur128=framelog=verbose', '-f', 'null', '-'], capture_output=True, text=True).stderr; r = []
    for l in e.splitlines():
        if ' M:' in l and ' t:' in l: r.append((float(l.split(' t:')[1].split()[0]), float(l.split(' M:')[1].split()[0]), float(l.split(' S:')[1].split()[0])))
    return r
def finish(id, film, render, cues):
    """mp3 always goes a little over, so the ceiling comes down until the finished file stays under -1 dB"""
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK + '/out', exist_ok=True); wav = f'{WORK}/out/{id}.wav'; mp3 = f'{OUT}/f{id}.mp3'; top = -2.
    for _ in range(4):
        sf.write(wav, limit(render, db(top)), SR, 'PCM_24')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-map_metadata', '-1', '-id3v2_version', '0', mp3], check=True)
        over = lufs(mp3)['peak'] + 1.05
        if over <= 0: break
        top -= max(.2, over)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{FILMS}/{film}.mp4', '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', f'{WORK}/out/{id}_with_sound.mp4'], check=True); os.remove(wav)
    tell(id, mp3, cues)
def tell(id, mp3, cues=()):
    a, p = lufs(mp3), lufs(mp3, 'highpass=f=280:p=2,highpass=f=280:p=2,'); y = curve(mp3); z = curve(mp3, 'highpass=f=280:p=2,highpass=f=280:p=2,'); mono = lufs(mp3, 'pan=mono|c0=.5*c0+.5*c1,')
    print(f"{id}: {os.path.getsize(mp3)} bytes  I {a['I']}  peak {a['peak']} dBTP  max M {max(v[1] for v in y):.1f}  max S {max(v[2] for v in y):.1f}  | phone I {p['I']} max M {max(v[1] for v in z):.1f} | mono I {mono['I']}")
    print('  t   M  phone'); print('  '.join(f'{v[0]:.1f}:{v[1]:.0f}/{w[1]:.0f}' for v, w in zip(y[1::2], z[1::2])))
