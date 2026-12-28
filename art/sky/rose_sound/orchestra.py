"""An orchestra for our own music, played from the CC0 recordings of VSCO 2 Community Edition (Versilian Studios): one note at a time, by number.
Where they come from: docs/CREDITS.md. ROSE_LIB is a folder with the unpacked instruments: ins/<name>/Instrument.xml and SampleData/ (see rose_sound/README.md).
   O = Orchestra(seconds, loop=False)   O.play('Harp', midi, beat_in_seconds, length, volume 0..1, pan -1..1)   O.mix() -> stereo array"""
import os, re, functools
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
SR = 44100; LIB = os.environ['ROSE_LIB']; rng = np.random.default_rng(100)
hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
tt = lambda s: np.arange(int(s * SR)) / SR
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=-1)


@functools.lru_cache(None)
def table(name):  # every recording of an instrument: its own note, how hard it was played, the file
    d = f'{LIB}/ins/{name}'; x = open(d + '/Instrument.xml', encoding='utf8').read(); out = []
    files = {int(re.match(r'Sample(\d+)', f)[1]): f for f in os.listdir(d + '/SampleData')}
    for i, s in enumerate(re.findall(r'<Sample>(.*?)</Sample>', x, re.S)):
        g = lambda k: int(re.search(rf'<{k}>(-?\d+)</{k}>', s)[1])
        if i in files: out.append((g('BaseNote'), g('VelocityStart'), g('VelocityEnd'), f'{d}/SampleData/{files[i]}', re.search('<Name>(.*?)</Name>', s)[1]))
    return out


def pitch(x):  # the note that is really in a recording (midi, with a fraction)
    y = x[int(.12 * SR):int(1.1 * SR)]; y = y * np.hanning(len(y)); S = np.abs(np.fft.rfft(y, 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / SR); c = np.arange(20, 109, .02); p = 0
    for k, w in ((1, 1), (2, .8), (3, .6), (4, .4), (5, .3)): p = p + w * np.log(np.interp(hz(c) * k, f, S) + S.max() * 1e-4)
    return c, p


@functools.lru_cache(None)
def sample(path, base):  # mono, starts where the sound starts, equally loud, and how far out of tune it is
    x, sr = sf.read(path, always_2d=True); x = x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr)
    e = np.abs(x); on = np.argmax(e > e.max() * .02); x = x[max(0, on - 200):]; n = int(.05 * SR); r = np.sqrt(np.convolve(x[:3 * SR] ** 2, np.ones(n) / n, 'valid').max()); x = x / r * .2
    off = 0.
    if base:
        c, p = pitch(x); k = np.abs(c - base) < .6; off = float(c[k][np.argmax(p[k])] - base)
        if abs(off) > .5: off = 0.
    return x, off


class Orchestra:
    def __init__(s, sec, loop=False): s.n = int(round(sec * SR)); s.loop = loop; s.dry = np.zeros((2, s.n)); s.send = np.zeros((2, s.n)); s.turn = {}
    def put(s, x, t, vol, pan=0., wet=.3):
        i = int(round(t * SR)) + np.arange(x.shape[-1]); th = (pan + 1) * np.pi / 4; y = np.stack([x * np.cos(th), x * np.sin(th)]) * 1.414 * vol if x.ndim == 1 else x * vol
        if s.loop: i %= s.n
        else: k = (i >= 0) & (i < s.n); i = i[k]; y = y[:, k]
        for c in (0, 1): np.add.at(s.dry[c], i, y[c]); np.add.at(s.send[c], i, y[c] * wet)
    def play(s, name, m, t, d, vol=.5, pan=0., wet=.3, att=.0, rel=.25, hard=None, dark=None, swell=None):
        T = table(name); v = (hard if hard is not None else vol) * 127; near = min(abs(b[0] - m) for b in T); L = [b for b in T if abs(b[0] - m) == near]
        h = [b for b in L if b[1] <= v <= b[2]] or [min(L, key=lambda b: min(abs(b[1] - v), abs(b[2] - v)))]; k = s.turn[name] = s.turn.get(name, 0) + 1; b = h[k % len(h)]
        x, off = sample(b[3], b[0]); r = 2 ** ((m - b[0] - off) / 12); n = int((d + rel) * SR); q = np.arange(n) * r; keep = q < len(x) - 2; y = np.interp(q[keep], np.arange(len(x)), x); u = np.arange(len(y)) / SR
        if len(y) < n * .98 and rel > .1: e = min(len(y), int(.12 * SR)); y[-e:] *= np.linspace(1, 0, e)
        g = np.clip((d + rel - u) / rel, 0, 1) ** 1.6
        if att: g = g * np.sin(np.clip(u / att, 0, 1) * np.pi / 2) ** 1.5
        if swell: g = g * np.interp(u / (d + rel), [0, .5, 1], swell)
        y = y * g
        if dark: y = filt(y, 'low', dark)
        s.put(y, t, vol, pan, wet)
    def one(s, word, t, vol, pan=0., wet=.3, cut=None, rel=.3, rate=1., inst='GM-StylePerc'):  # a drum, a cymbal, a triangle: by its name
        L = [b for b in table(inst) if word in b[4]]; assert L, word; k = s.turn[word] = s.turn.get(word, 0) + 1; x = sample(L[k % len(L)][3], 0)[0]
        if rate != 1: x = np.interp(np.arange(int(len(x) / rate)) * rate, np.arange(len(x)), x)
        if cut: x = x[:int(cut * SR)] * np.clip((cut - np.arange(min(len(x), int(cut * SR))) / SR) / rel, 0, 1)
        s.put(x, t, vol, pan, wet)
    def box(s, m, t, vol=.4, pan=0., wet=.45):  # our own music box: a steel tooth that is plucked, and the little tick of it
        u = tt(3.4); f = hz(m); d = 1.35 * (72 / m) ** 2.2; y = 0
        for r, g, k in ((1, 1, d), (1.0016, .5, d * 1.1), (2.0, .10, d * .5), (3.93, .22, d * .22), (6.8, .10, d * .1), (10.4, .05, .05)):
            if f * r < 17000: y = y + g * np.sin(2 * np.pi * f * r * u + r) * np.exp(-u / k)
        y = y * np.minimum(1, u / .0012) + .22 * filt(rng.standard_normal(len(u)), 'high', 3000) * np.exp(-u / .004); s.put(y * .32 * np.clip((3.4 - u) / .5, 0, 1), t, vol, pan, wet)
    def mix(s, sec=2.6, dark=5200, room=.9):  # the hall
        h = np.zeros((2, int((sec + .03) * SR))); t = tt(sec)
        for c in (0, 1): z = rng.standard_normal(len(t)); b = filt(z, 'low', dark) * np.exp(-6.9 * t / sec) + .5 * filt(z, 'low', 900) * np.exp(-6.9 * t / (sec * 1.35)); h[c, -len(t):] = filt(b * np.minimum(1, t / .012), 'high', 180)
        h /= np.sqrt((h ** 2).sum(1, keepdims=True)); N = s.n if s.loop else s.n + h.shape[1]; out = s.dry.copy()
        for c in (0, 1): z = np.fft.irfft(np.fft.rfft(s.send[c], N) * np.fft.rfft(h[c], N), N); out[c] += room * z[:s.n]
        return out


def loud(x, lufs, peak=.93):  # to a loudness, with a soft ceiling
    import subprocess, tempfile
    p = tempfile.mktemp('.wav'); sf.write(p, x.T, SR); o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; os.remove(p)
    x = x * 10 ** ((lufs - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])) / 20); from_ = .7; a = np.abs(x).max(0); w = int(.004 * SR)
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    a = maximum_filter1d(a, 2 * w); g = np.where(a > from_, (from_ + (peak - from_) * np.tanh((a - from_) / (peak - from_))) / np.maximum(a, 1e-9), 1); return x * uniform_filter1d(g, w)


def pack(x, path, kbps=112, rate=44100):
    import subprocess, tempfile
    p = tempfile.mktemp('.wav'); sf.write(p, x.T, SR, subtype='PCM_24'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-map_metadata', '-1', '-ar', str(rate), '-b:a', f'{kbps}k', path], check=True); os.remove(p)
