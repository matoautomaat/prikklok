#!/usr/bin/env python3
"""The sound of spell 62, Starless Hour: one track from second 0 of the film.
   python3 art/sky/spells/starless_sound.py <folder with the recordings> [out.wav]
Recordings: freesound.org, all Creative Commons 0 (list in REC; <folder>/<number>/a.mp3). Everything else is worked out here with numpy.
Writes web/sky/assets/spell/starless_hour.mp3 and docs/spells/starless-hour/cues.json. The times are those of AT in web/sky/combat/finale_62.js."""
import json, os, re, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '../../..')); SR = 44100
REC = {'ember': 510767, 'silk': 850705, 'touch': 494796, 'glass': 396293, 'ice': 855116, 'rip': 449126, 'smash': 848312, 'crash': 805170, 'debris': 452670, 'crickets': 746365, 'wind': 438894, 'breath': 389612, 'deep': 752217, 'step': 757207}
AT = {k: float(v) for k, v in re.findall(r'(\w+): ([\d.]+)', re.search(r'AT = \{(.*?)\}', open(os.path.join(ROOT, 'web/sky/combat/finale_62.js')).read(), re.S).group(1))}
END = AT['end'] + .6; N = int(END * SR); mix = np.zeros((N, 2)); wet = np.zeros((N, 2)); cues = []; rng = np.random.default_rng(62); TAU = 2 * np.pi

def rec(name, a=0, b=None):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), *(['-t', str(b - a)] if b else []), '-i', os.path.join(sys.argv[1], str(REC[name]), 'a.mp3'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float); return x / max(1e-6, np.abs(x).max())
def band(x, lo=0, hi=30000, soft=.35):  # a gentle filter in the spectrum
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9; g = np.ones(len(f))
    if lo: g *= 1 / (1 + (lo / f) ** (2 / soft))
    if hi < 30000: g *= 1 / (1 + (f / hi) ** (2 / soft))
    return np.fft.irfft(X * (g[:, None] if x.ndim > 1 else g), len(x), axis=0)
def speed(x, k):  # k > 1: higher and shorter
    n = int(len(x) / k); p = np.arange(n) * k; i = np.minimum(p.astype(int), len(x) - 2); f = (p - i)[:, None]; return x[i] * (1 - f) + x[i + 1] * f
def T(d): return np.arange(int(d * SR)) / SR
def env(t, *pts): return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
def st(x, pan=0.):  # mono -> stereo, pan -1..1 (a number or one per sample)
    a = (np.asarray(pan) + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
def fade(x, i=.005, o=.02):
    n = len(x); e = np.minimum(1, np.minimum(np.arange(n) / max(1, i * SR), (n - 1 - np.arange(n)) / max(1, o * SR))); return x * e[:, None]
def put(t, x, db, send=0., name=None):
    g = 10 ** (db / 20); i = int(t * SR); j = max(0, -i); x = x[j:]; i = max(0, i); x = x[:max(0, N - i)] * g; mix[i:i + len(x)] += x; wet[i:i + len(x)] += x * send
    if name: cues.append({'at': round(t, 3), 'sound': name, 'for': round(len(x) / SR, 2)})
def noise(d): return rng.standard_normal((int(d * SR), 2))
def swept(d, f0, f1, q=1.2, curve=1.):  # noise through a band that travels: short windows, laid over each other
    x = noise(d); n = 2048; w = np.hanning(n); out = np.zeros_like(x); fr = np.fft.rfftfreq(n, 1 / SR) + 1e-6
    for i in range(0, len(x) - n, n // 4):
        u = (i / len(x)) ** curve; f = f0 * (f1 / f0) ** u; g = np.exp(-(np.log2(fr / f) * q) ** 2); out[i:i + n] += np.fft.irfft(np.fft.rfft(x[i:i + n] * w[:, None], axis=0) * g[:, None], n, axis=0) * w[:, None]
    return out / np.abs(out).max()
def bell(f, d, bright=1.):  # glass: partials that do not quite fit, each with its own length
    t = T(d); y = 0
    for r, a, l in [(1, 1, 1), (1.003, .5, 1), (2.32, .45 * bright, .55), (4.25, .28 * bright, .32), (6.63, .16 * bright, .2), (9.38, .08 * bright, .12)]: y = y + a * np.sin(TAU * f * r * t + rng.random() * 6) * np.exp(-t * 4.6 / (d * l))
    y *= 1 - np.exp(-t * 900); return y / np.abs(y).max()
def boom(d, f0=92, f1=31, l=.55):  # a deep blow: a tone that falls
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t * 11); y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / l); y = np.tanh(y * 1.9) + .30 * band(rng.standard_normal(len(t)), 0, 240) / 1. * np.exp(-t * 7); return y / np.abs(y).max()
def pad(d, notes, wob=.25, bright=.35):  # slow voices: many slightly different sines
    t = T(d); L = np.zeros(len(t)); R = np.zeros(len(t))
    for f in notes:
        for k in range(5):
            df = f * (1 + (rng.random() - .5) * .006); ph = rng.random() * 6; v = 1 + wob * np.sin(TAU * (.07 + .12 * rng.random()) * t + rng.random() * 6); y = sum(bright ** h * np.sin(TAU * df * (h + 1) * t + ph * (h + 1)) for h in range(4)) * v; p = rng.random(); L += y * np.sqrt(p); R += y * np.sqrt(1 - p)
    x = np.stack([L, R], 1); return x / np.abs(x).max()
def choir(d, notes):  # low "ooh": a buzzing tone through the shape of a mouth
    t = T(d); x = np.zeros((len(t), 2))
    for f in notes:
        for k in range(6):
            fv = f * (1 + (rng.random() - .5) * .012) * (1 + .004 * np.sin(TAU * (4.6 + rng.random()) * t + rng.random() * 6)); ph = np.cumsum(fv) / SR; y = 2 * (ph % 1) - 1; p = rng.random(); x[:, 0] += y * np.sqrt(p); x[:, 1] += y * np.sqrt(1 - p)
    X = np.fft.rfft(x, axis=0); fr = np.fft.rfftfreq(len(x), 1 / SR); g = np.exp(-((fr - 340) / 110) ** 2) + .45 * np.exp(-((fr - 780) / 130) ** 2) + .10 * np.exp(-((fr - 2500) / 300) ** 2) + .5 * np.exp(-((fr - 130) / 80) ** 2); x = np.fft.irfft(X * g[:, None], len(x), axis=0); return x / np.abs(x).max()
def grains(d, n, f=(2500, 9000), grow=1.):  # dust of glass
    x = np.zeros((int(d * SR), 2))
    for _ in range(n):
        u = rng.random() ** (1 / grow); y = bell(np.exp(rng.uniform(*np.log(f))), .08 + .35 * rng.random(), .4); i = int(u * (len(x) - len(y))); x[max(0, i):max(0, i) + len(y)] += st(y, rng.uniform(-.9, .9)) * rng.uniform(.15, 1) ** 2
    return x / np.abs(x).max()

A = AT
# ---- 0: dusk. A low wind, one ember, a heart far away
w = band(rec('wind', 12, 12 + A['eye'] + 1.2), 0, 420); t = T(len(w) / SR)[:len(w)]; put(0, w * env(t, (0, 0), (1.2, 1), (A['lift'], .8), (A['eye'], .22), (A['open'] + .5, 0))[:, None], -17, .15, 'low wind')
e = band(rec('ember', 2, 8.2), 500); t = T(len(e) / SR)[:len(e)]; put(0, e * env(t, (0, 0), (.6, 1), (3.2, .7), (A['eye'], .0), (7, 0))[:, None], -15, .1, 'embers'); put(1.25, fade(band(rec('ember', 14.45, 14.95), 300), .002, .2), -15, .25, 'one ember cracks')
def beat(t0, db):
    for o, k in ((0, 1), (.27, .65)): d = T(.38); put(t0 + o, st(np.sin(TAU * np.cumsum(38 + 34 * np.exp(-d * 28)) / SR) * np.exp(-d * 11) * k), db, .3)
for i in range(6): beat(.55 + i * 1.12, [-14, -13, -12, -12, -14, -17][i])
cues.append({'at': .55, 'sound': 'heart, far away', 'for': 6.4})
# ---- the silk
put(A['hook'] - .05, fade(band(rec('touch', .15, .7), 200), .02, .2), -21, .1, 'a finger touches the silk')
sl = rec('silk', 1.6, 1.6 + A['up'] - A['lift'] + .5); t = T(len(sl) / SR)[:len(sl)]; put(A['lift'] - .1, fade(band(sl, 350, 9000), .25, .4) * env(t, (0, .4), (.6, 1), (1.2, .8), (2, .3))[:, None], -13, .15, 'silk is lifted')
put(A['up'] + .05, fade(band(rec('breath', .1, .95), 150, 5000), .05, .2), -16, .2, 'a breath')
# ---- the eyes: one note of glass, and under it something begins to grow
gl = rec('glass', 12, 17); fr = np.fft.rfftfreq(len(gl), 1 / SR); sp = np.abs(np.fft.rfft(gl[:, 0])); f0 = fr[np.argmax(sp * (fr > 150))]; print('the glass sings at %.1f Hz' % f0)
tune = 440 / f0
while tune > 1.42: tune /= 2
while tune < .71: tune *= 2
gl = speed(gl, tune); t = T(len(gl) / SR)[:len(gl)]; put(A['open'] - .1, fade(gl * env(t, (0, 0), (.9, .8), (1.3, 1), (2.45, .5), (2.65, 0), (9, 0))[:, None], .3, .1), -15, .6, 'a glass sings')
put(A['open'], st(bell(880, 2.6, .5), .15), -17, .7, 'one note of glass'); put(A['wide'], st(bell(1760, 1.7, .7), -.2), -17, .8, 'the eyes light up'); put(A['wide'] - .3, fade(grains(1.3, 60, (3000, 10000)), .2, .5), -27, .6)
hush = A['still'] - .12  # from here to the white picture: nothing
d = hush - A['open']; t = T(d); sub = np.sin(TAU * np.cumsum(env(t, (0, 36.7), (d, 55))) / SR); put(A['open'], st(sub * (t / d) ** 1.8 + .25 * np.sin(TAU * np.cumsum(env(t, (0, 73.4), (d, 110))) / SR) * (t / d) ** 2.5), -8, .0, 'the deep grows')
# ---- the fingers
put(A['hands'] - .05, fade(band(rec('silk', 2.4, 3.0), 500), .1, .3), -21, .1, 'sleeves')
for k, (o, f, p) in enumerate([(0, 1318.5, -.3), (.07, 1760, .3), (.15, 2217.5, -.5), (.24, 2637, .5), (.35, 3520, 0)]): put(A['cross'] + o, st(bell(f, 1.6, .8), p), -17 - k, .8)
cues.append({'at': A['cross'], 'sound': 'the fingers cross: a shimmer of bells', 'for': 1.6}); put(A['cross'], fade(swept(hush - A['cross'], 500, 5000, 1.6), .5, .01), -23, .3)
def silence(a, b, o=.02):  # everything stops, the hall as well
    e = np.ones(N); i, j, n = int(a * SR), int(b * SR), int(o * SR); e[i:j] = 0; e[i - n:i] = np.linspace(1, 0, n); return e[:, None]
cut1 = silence(hush, A['white']); cues.append({'at': round(hush, 3), 'sound': 'SILENCE', 'for': round(A['white'] - hush, 2)})
mixA, wetA = mix.copy(), wet.copy(); mix[:] = 0; wet[:] = 0

# ---- the white picture: a blow, and the air is pulled in
put(A['white'], st(boom(2.4, 120, 29, .7)), -3.5, .25, 'deep impact'); put(A['white'], fade(band(noise(.5), 700, 7000) / 4 * np.exp(-T(.5) * 16)[:, None], .001, .1), -12, .5); put(A['white'], fade(rec('smash', .22, .9), .001, .3), -17, .5)
d = A['worm'] - A['white'] + .1; sw = swept(d, 250, 3800, 1.3); put(A['white'], sw * (np.linspace(0, 1, len(sw)) ** 2.4)[:, None], -11, .2, 'the air is sucked in')
put(A['white'] + .1, band(rec('rip', 3.6, 4.05)[::1], 300), -20, .4, 'the white tears')
# ---- the tunnel
d = A['void'] - A['worm']; n = int(d * SR); t = T(d); u = t / d
put(A['worm'], fade(swept(d, 180, 2400, 1.0, 1.5) * env(t[:n], (0, .5), (.4, .7), (d - .35, 1), (d, 1))[:, None], .05, .02), -7, .25, 'the tunnel rises')
dp = rec('deep', 7.0, 7.0 + d + .3); put(A['worm'], fade(dp, .1, .1), -7, .1)
rise = sum(np.sin(TAU * np.cumsum(f * 2 ** (u * 1.0)) / SR + k) for k, f in enumerate((55, 82.4, 110.3, 164.8))) / 4; put(A['worm'], st(rise * u ** 1.3), -13, .3)
ch = choir(d, (55, 82.4, 110, 130.8)); put(A['worm'], fade(ch * env(t, (0, 0), (1, .8), (d, 1))[:, None], .3, .03), -6.5, .5, 'a low choir')
for k in range(9):  # galaxies fly past: each one a whoosh that falls when it has passed
    at = A['worm'] + .25 + k * .33 + .06 * rng.random(); L = 1.0; tt = T(L); x = (tt - .5) / .11; dop = 1 / (1 + .32 * np.tanh(x)); y = band(rng.standard_normal(len(tt)), 200, 5000); y = np.interp(np.cumsum(dop) / np.mean(dop) * .98, np.arange(len(y)), y); f = 330 * (1 + .5 * rng.random()); y = y * .5 + 1.2 * np.sin(TAU * np.cumsum(f * dop) / SR); s = 1 if k % 2 else -1; put(at - .5, st(y / 2 / (1 + x * x), np.clip(s * np.tanh(x * .8), -.95, .95)), -13.5, .3)
cues.append({'at': A['worm'] + .25, 'sound': 'galaxies fly past', 'for': 3.0}); put(A['worm'], fade(grains(d, 170, (2200, 9500), 1.8), .2, .05), -19, .5, 'dust of glass')
# ---- the void: almost nothing
tail = st(boom(4.5, 60, 24, 1.6)); put(A['void'], tail, -8, .5, 'out of the tunnel'); d = A['ink'] - A['void']; t = T(d)
dr = pad(d, (27.5, 41.2, 55.2, 82.5), .35, .3); put(A['void'], fade(dr * env(t, (0, 0), (1.4, 1), (4.2, .8), (d - .3, .62), (d, .5))[:, None], .1, .03), -13, .2, 'the void hums')
far = np.sin(TAU * 659.25 * t + .6 * np.sin(TAU * .21 * t)) * (.6 + .4 * np.sin(TAU * .13 * t)); put(A['void'] + .8, fade(st(far[:int((d - 1) * SR)], .35), 1.4, .8), -34, 1.2, 'one far tone')
gv = speed(rec('glass', 3, 9), tune / 2); put(A['void'] + 1.2, fade(gv[:int(5.2 * SR)], 1.6, 1.8), -29, 1.0)
put(A['hold'] - .32, fade(speed(rec('step', .96, 1.30), .82), .004, .2), -15, .7, 'one footstep in nothing'); put(A['hold'] - .5, fade(swept(.42, 300, 1500, 1.3), .3, .06), -28, .8)
put(A['hold'] + .06, fade(band(rec('touch', .15, .75), 120, 4000), .03, .2), -22, .3, 'a hand on the head'); beat(A['hold'] + 1.3, -17); beat(A['orbit'] + .3, -16); beat(A['orbit'] + 1.55, -15)
# ---- the silhouette, and the head comes off
put(A['ink'], fade(swept(.30, 1200, 7000, 1.4), .02, .12), -11, .5, 'one cut'); put(A['ink'], st(boom(1.2, 80, 34, .35)), -10, .3)
put(A['free'], fade(rec('rip', 1.0, 1.42), .003, .1), -13, .5, 'cloth tears'); put(A['free'] + .05, fade(rec('ice', 12.65, 13.5), .003, .3), -11, .5, 'ice breaks')
d = A['burst'] - A['free']; sw = swept(d, 160, 2600, 1.1); put(A['free'], sw * (np.linspace(0, 1, len(sw)) ** 2)[:, None], -16, .4, 'light comes out'); ch = pad(d, (110, 164.8, 220, 277.2, 329.6), .1, .45); put(A['free'], ch * (np.linspace(0, 1, len(ch)) ** 1.6)[:, None], -15, .4)
put(A['burst'], st(boom(3.2, 100, 36.7, 1.0)), -4.5, .4, 'a wide warm boom'); w = band(noise(2.2), 60, 900); put(A['burst'], w / np.abs(w).max() * np.exp(-T(2.2) * 2.6)[:, None], -12, .6); put(A['burst'], fade(grains(2.2, 150, (1800, 9000), .45), .001, .6), -15, .8, 'stars')
ch = pad(2.4, (110, 164.8, 220, 277.2, 440), .1, .4); put(A['burst'], fade(ch * np.exp(-T(2.4) * 1.5)[:, None], .01, .5), -13, .6)
# ---- home: crickets, and a sphere that hums
d = END - A['home']; cr = rec('crickets', 5, 5 + d); t = T(len(cr) / SR)[:len(cr)]; put(A['home'], cr * env(t, (0, 0), (.45, 1), (A['shatter'] - A['home'], .8), (A['shatter'] - A['home'] + .05, .12), (A['shatter'] - A['home'] + 1.5, .6), (d - .7, .6), (d, 0))[:, None], -14, .0, 'crickets')
d = A['shatter'] - A['home']; t = T(d); hum = pad(d, (110, 220.6, 330, 659.3), .3, .25); put(A['home'], fade(hum * env(t, (0, .2), (.8, .6), (d, 1))[:, None], .3, .01), -20, .4, 'the sphere hums')
put(A['pearl'], st(bell(1318.5, 2.0, .5), -.3), -21, .8, 'it turns to pearl')
for k, (o, a, b, db) in enumerate([(0, 3.30, 3.62, -12), (.22, 5.70, 6.05, -14), (.42, 6.95, 7.25, -11), (.60, 12.0, 12.35, -12), (.74, 14.9, 15.3, -9), (.86, 15.6, 15.9, -9)]): put(A['crack'] + o, fade(rec('ice', a, b), .001, .08), db, .35)
cues.append({'at': A['crack'], 'sound': 'it cracks', 'for': .95}); sw = swept(A['shatter'] - A['crack'], 300, 5200, 1.2); put(A['crack'], sw * (np.linspace(0, 1, len(sw)) ** 2.5)[:, None], -17, .2)
put(A['shatter'], st(boom(2.6, 110, 36.7, .7)), -4, .3, 'the sphere bursts'); put(A['shatter'], fade(rec('crash', .24, 1.3), .001, .2), -6, .5, 'glass'); put(A['shatter'] + .02, fade(rec('smash', .22, 1.5), .001, .2), -9, .5); put(A['shatter'] + .12, fade(rec('debris', .1, 2.4), .02, .5), -18, .6)
put(A['shatter'] + .1, fade(grains(2.0, 210, (1500, 9500), .5), .02, .5), -12, .7, 'a rain of glass')
d = END - A['shatter']; t = T(d); put(A['shatter'] + .2, st((np.sin(TAU * 55 * t) + .35 * np.sin(TAU * 110.2 * t) + .15 * np.sin(TAU * 164.8 * t)) * env(t, (0, 0), (.4, 1), (1.2, .8), (d - .3, 0), (d, 0))), -13, .3, 'the last low tone'); put(A['shatter'] + 1.0, st(bell(880, 1.5, .4), .2), -22, .9)

# ---- the hall: noise that dies away, darker as it dies
def hall(x, d, dark):
    n = int(d * SR); t = np.arange(n) / SR; h = rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / d)[:, None]; h = band(h, 120, dark); h[:int(.012 * SR)] = 0; h /= np.sqrt((h ** 2).sum(0)); m = 1 << int(np.ceil(np.log2(len(x) + n))); return np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(h, m, axis=0), m, axis=0)[:len(x)]
out = (mixA + hall(wetA, 2.4, 6000) * .55) * cut1 + mix + hall(wet, 3.6, 4200) * .55
f = np.arange(N) / SR; out *= env(f, (0, 0), (.02, 1), (END - .5, 1), (END, 0))[:, None]
# loudness: a slow hand on the quiet parts is not wanted here; only the peaks are held (the void must stay almost silent)
low = band(out, 0, 130); a = np.convolve(np.abs(low).max(1), np.ones(2205) / 2205, 'same')[:, None] + 1e-4; out = low * .72 + (out - low) * 1.25 + band(np.tanh(low / a * 1.6) * a, 150, 900) * 1.1  # a phone has no deep: its overtones say that it is there
out = band(out, 24) * cut1; pk = np.abs(out).max(1); n = int(.004 * SR); need = np.minimum(1, .89 / np.maximum(1e-6, np.max(np.lib.stride_tricks.sliding_window_view(np.pad(pk, n, mode='edge'), 2 * n + 1), 1))); k = np.hanning(2 * n + 1); k /= k.sum(); g = np.convolve(np.pad(need, n, mode='edge'), k, 'valid'); out *= np.minimum(g, 1)[:, None]; print('peaks held down to %.2f' % g.min(), 'peak %.2f' % np.abs(out).max())
wav = sys.argv[2] if len(sys.argv) > 2 else '/tmp/starless.wav'
mp3 = os.path.join(ROOT, 'web/sky/assets/spell/starless_hour.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', wav], input=out.astype(np.float32).tobytes(), check=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-b:a', '128k', mp3], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(A['white']), '-i', wav, '-map_metadata', '-1', '-b:a', '112k', mp3.replace('.mp3', '_late.mp3')], check=True)  # the film of a late cast begins at the white picture
os.makedirs(os.path.join(ROOT, 'docs/spells/starless-hour'), exist_ok=True); json.dump({'film': 'web/sky/combat/finale_62.js', 'track': 'web/sky/assets/spell/starless_hour.mp3', 'length': round(END, 2), 'shots': AT, 'sounds': sorted(cues, key=lambda c: c['at'])}, open(os.path.join(ROOT, 'docs/spells/starless-hour/cues.json'), 'w'), indent=1); print(os.path.getsize(mp3), 'bytes')
for s in range(int(END * 2)): seg = out[int(s * SR / 2):int((s + 1) * SR / 2)]; print('%.1f:%d' % (s / 2, 20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-6)), end='  ')
print()
