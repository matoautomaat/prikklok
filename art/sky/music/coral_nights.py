"""Coral Nights: the party track of the DJ stand on Coral Beach. Everything is worked out here: no samples, no recordings, no melody of anybody else.
   python3 art/sky/music/coral_nights.py [out folder]      needs numpy, scipy, ffmpeg. Writes coral_nights.wav and the small mp3.
96 beats a minute, G minor, 36 bars of 2.5 s = 90 s. All of it is made in a circle: the tail of the last bar sounds on in the first one, so the loop has no seam.
bars 0-3 intro · 4-11 hook · 12-19 groove with voices · 20-23 break · 24-31 drop · 32-35 out, and round again."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR, BPM, BARS = 44100, 96, 36
BAR = SR * 5 // 2; S16 = BAR / 16; L = BAR * BARS; PAD = SR // 5  # PAD: the same music goes on a little before and after the loop, whatever a decoder adds or cuts
rng = np.random.default_rng(96)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
at = lambda bar, s16=0: int(round((bar * 16 + s16) * S16))
db = lambda v: 10 ** (v / 20)

# ---------------------------------------------------------------- tools, all in a circle
def put(bus, x, i, g=1., pan=0.):
    x = np.atleast_2d(x); l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    x = np.vstack([x[0] * l, x[-1] * r]) * g; n = x.shape[1]; j = (i + np.arange(n)) % L
    for c in (0, 1): np.add.at(bus[c], j, x[c]) if n > L else bus[c].__setitem__(j, bus[c][j] + x[c])
def around(f, x): return f(np.concatenate([x, x], -1))[..., L:]
def filt(x, kind, f, order=2): return around(lambda y: sosfilt(butter(order, f, kind, fs=SR, output='sos'), y), x)
def one(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def shelf(x, f, g, high=False):  # a soft tilt: more or less of what lies under or over f
    return x + (db(g) - 1) * filt(x, 'high' if high else 'low', f, 1)
def bell(x, f, g, q=1.):
    A, w = 10 ** (g / 40), 2 * np.pi * f / SR; a = np.sin(w) / 2 / q; b = np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]); c = np.array([1 + a / A, -2 * np.cos(w), 1 - a / A])
    return around(lambda y: lfilter(b / c[0], c / c[0], y), x)
def spin(x, ir): return np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)  # a room, round the circle
def room(seconds, bright, pre=.012, seed=1):
    g = np.random.default_rng(seed); n = int(seconds * 1.6 * SR); t = np.arange(n) / SR; out = []
    for c in (0, 1):
        x = np.zeros(n)
        for lo, hi, k in ((180, 700, 1.), (700, 2600, .85), (2600, 6000, .55 * bright), (6000, 12000, .3 * bright)): x += one(g.standard_normal(n), 'band', (lo, hi)) * 10 ** (-3 * t / (seconds * k + .05)) * (1. if lo < 2600 else .7)
        x *= 1 - np.exp(-t / .006); early = np.zeros(n)
        for _ in range(9): early[int(g.uniform(.006, .055) * SR)] += g.choice([-1, 1]) * g.uniform(.3, .9)
        x = x / np.sqrt((x ** 2).sum()) + .35 * early / np.sqrt((early ** 2).sum()); out.append(np.concatenate([np.zeros(int(pre * SR)), x]))
    return np.array(out)
def env(n, a, d, s=0., r=.02):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)); k = int(r * SR); e[-k:] *= np.linspace(1, 0, k) ** 1.5; return e
def wave(freq, n, shape, phase=0.):  # freq a number or a line; shape(k): how loud harmonic k is. Never above 15 kHz: nothing folds back
    f = np.broadcast_to(np.asarray(freq, float), n); K = max(1, int(15000 / f.max())); k = np.arange(1, K + 1); q = np.arange(4097) / 4096 * 2 * np.pi
    tab = (np.sin(np.outer(q, k)) * shape(k)).sum(1); return np.interp((phase + np.cumsum(f) / SR) % 1 * 4096, np.arange(4097), tab)
saw = lambda k: .6 / k
soft = lambda k: .8 / k ** 1.7
hollow = lambda k: (k % 2) / k ** 1.25

# ---------------------------------------------------------------- the drums
def kick(hard=1.):
    n = int(.34 * SR); t = np.arange(n) / SR; f = 47 + 95 * np.exp(-t / .022) + 260 * np.exp(-t / .0035); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .115)
    click = one(rng.standard_normal(n), 'band', (1800, 6500)) * np.exp(-t / .004) * .28; return np.tanh((x * 1.5 + click) * 1.35 * hard) * .78 * env(n, .0006, 9, 1, .05)
def snare(tone=190., bright=1.):  # dry and woody, as this rhythm wants it
    n = int(.21 * SR); t = np.arange(n) / SR; body = np.sin(2 * np.pi * np.cumsum(tone * (1 + .7 * np.exp(-t / .008))) / SR) * np.exp(-t / .045) + .5 * np.sin(2 * np.pi * tone * 1.78 * t) * np.exp(-t / .028)
    air = one(rng.standard_normal(n), 'band', (1500, 9000)) * (np.exp(-t / .05) + .5 * np.exp(-t / .009)); return np.tanh((body * .8 + air * .62 * bright) * 1.5) * .6 * env(n, .0005, 9, 1, .03)
def clap():
    n = int(.26 * SR); t = np.arange(n) / SR; out = []
    for c in (0, 1):
        x = np.zeros(n)
        for d, g in ((0, .7), (.0095, .8), (.0195, .75), (.029, 1.)): i = int((d + rng.uniform(0, .0015)) * SR); u = t[:n - i]; x[i:] += rng.standard_normal(n - i) * np.exp(-u / (.004 if g < 1 else .058)) * g
        out.append(one(x, 'band', (850, 5200)) + .22 * one(x, 'high', 6000))
    return np.array(out) * .62 * env(n, .0004, 9, 1, .04)
def shaker(g, long=.05):
    n = int((long * 2.4 + .02) * SR); t = np.arange(n) / SR; return one(rng.standard_normal(n), 'band', (5200, 12500)) * np.minimum(1, t / .012) * np.exp(-np.maximum(0, t - .012) / long) * g * env(n, .001, 9, 1, .01)
def hat(open_=False):
    n = int((.30 if open_ else .06) * SR); t = np.arange(n) / SR; m = sum(np.sign(np.sin(2 * np.pi * f * t + i)) for i, f in enumerate((3170, 4283, 5311, 6421, 7919))) / 5
    return one(.55 * m + .8 * rng.standard_normal(n), 'high', 7200, 3) * np.exp(-t / (.085 if open_ else .014)) * .5 * env(n, .0005, 9, 1, .01)
def drum(f, bend=.35, d=.13):  # a hand drum
    n = int(.4 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(f * (1 + bend * np.exp(-t / .018))) / SR) * np.exp(-t / d) + .3 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t / .04)
    return np.tanh(x + one(rng.standard_normal(n), 'band', (900, 4200)) * np.exp(-t / .006) * .5) * .6 * env(n, .0006, 9, 1, .05)

# ---------------------------------------------------------------- the notes
CHORDS = [(31, [55, 58, 62, 65, 69]), (27, [55, 58, 62, 65, 67]), (34, [53, 58, 60, 62, 65]), (26, [53, 57, 60, 62, 65])]  # Gm9 · Eb maj9 · Bb add9 · Dm7: the bass, and what lies over it
HOOK = [  # bar, sixteenth, how long, note: the question, and its answer that climbs
    (0, 0, 3, 74), (0, 3, 3, 77), (0, 6, 4, 79), (0, 11, 2, 74), (0, 13, 3, 72), (1, 0, 5, 70), (1, 8, 3, 72), (1, 11, 5, 74),
    (2, 0, 3, 77), (2, 3, 3, 74), (2, 6, 2, 72), (2, 8, 5, 74), (2, 14, 2, 70), (3, 0, 4, 69), (3, 4, 2, 72), (3, 6, 8, 74),
    (4, 0, 3, 74), (4, 3, 3, 77), (4, 6, 4, 79), (4, 11, 2, 82), (4, 13, 3, 81), (5, 0, 5, 79), (5, 8, 3, 77), (5, 11, 5, 74),
    (6, 0, 3, 77), (6, 3, 3, 79), (6, 6, 5, 81), (6, 12, 2, 77), (6, 14, 2, 74), (7, 0, 3, 77), (7, 3, 3, 72), (7, 6, 9, 74)]
hits = lambda bar: bar in range(4, 20) or bar in range(24, 36)

def pluck(m, n16, bright=1., wide=1.):  # the bright, dreamy one: five thin saws a hair apart and a bell on top; its light closes as it dies
    n = int((n16 * S16) + .18 * SR); t = np.arange(n) / SR; f = hz(m) * (1 + .0022 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / .25)); out = []
    e = env(n, .003, .30, .20, .16)
    for c in (-1, 1):
        dark = sum(wave(f * 2 ** (c * d * wide / 1200), n, soft, .16 * rng.random()) for d in (-4, 5, 11)) / 3; light = sum(wave(f * 2 ** (c * d * wide / 1200), n, saw, .16 * rng.random()) for d in (-9, -3, 4, 10)) / 4
        out.append(dark * .75 + (light - dark * .4) * np.exp(-t / (.15 + .07 * bright)) * 1.15 * bright)
    bellish = np.sin(2 * np.pi * hz(m) * 2 * t + 1.3 * np.sin(2 * np.pi * hz(m) * 7 * t) * np.exp(-t / .06)) * np.exp(-t / .28) * .20; return (np.array(out) + bellish) * e
def pad(notes, n):
    t = np.arange(n) / SR; out = np.zeros((2, n))
    for i, m in enumerate(notes):
        for c in (0, 1): out[c] += sum(wave(hz(m) * 2 ** (d / 1200) * (1 + .0012 * np.sin(2 * np.pi * (.31 + .07 * i) * t + c * 2 + i)), n, lambda k: .7 / k ** 1.35, rng.random()) for d in ((-8, 6) if c else (-5, 9)))
    return out / len(notes) * env(n, .10, 9, 1, .22)
def bass(m, n, slide=None):
    t = np.arange(n) / SR; f = np.full(n, hz(m)) if slide is None else hz(m) * (hz(slide) / hz(m)) ** np.exp(-t / .03); ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(ph); grit = np.tanh(2.6 * np.sin(ph) + .7 * np.sin(2 * ph)) ; mid = one(grit, 'band', (90, 900)) # what a small speaker can play of it
    return (sub * .80 + mid * .62 + one(wave(f, n, saw), 'band', (160, 1500)) * .55 * np.exp(-t / .11)) * env(n, .005, .9, .55, .03)

VOWEL = {'a': (800, 1250, 2700, 3700), 'e': (520, 1900, 2650, 3700), 'o': (470, 880, 2600, 3500), 'u': (340, 800, 2350, 3400), 'i': (310, 2250, 3000, 3800)}
def voice(m, n16, path, glide=0., breath=.05, shift=1.12, vib=1.):
    """A voice without words: the pulse of a throat through the four resonances of a mouth that moves from one vowel to the next."""
    n = int(n16 * S16 + .08 * SR); t = np.arange(n) / SR; u = t / t[-1]; f = hz(m) * 2 ** (glide * np.exp(-t / .045) / 12) * (1 + .009 * vib * np.sin(2 * np.pi * 5.4 * t + rng.random() * 6) * np.clip((t - .12) / .2, 0, 1)) * (1 + .003 * one(rng.standard_normal(n), 'low', 9, 1) * 12)
    src = wave(f, n, lambda k: 1 / k ** 1.05, rng.random()) + breath * rng.standard_normal(n); w = np.linspace(0, len(path) - 1, 12) if len(path) > 1 else np.zeros(12); out = np.zeros(n); hop = n / 11
    for q in range(4):  # twelve still mouths, one fading into the next
        for j in range(12):
            i = min(int(w[j]), len(path) - 1); k = w[j] - i; F0 = VOWEL[path[i]][q]; F1 = VOWEL[path[min(i + 1, len(path) - 1)]][q]; F = (F0 + (F1 - F0) * k * k * (3 - 2 * k)) * shift; a, b = max(0, int((j - 1) * hop) - 900), min(n, int((j + 1) * hop) + 1); wd = (75, 95, 140, 210)[q]
            r = np.exp(-np.pi * wd / SR); th = 2 * np.pi * F / SR; y = lfilter([1 - r], [1, -2 * r * np.cos(th), r * r], src[a:b]); win = np.clip(1 - np.abs(np.arange(a, b) - j * hop) / hop, 0, 1); out[a:b] += y * win * (1., .75, .42, .26)[q] * np.sin(th) * 6
    out = one(out, 'high', 160); return out / (np.abs(out).max() + 1e-9) * env(n, .014, 9, 1, .06)

# ---------------------------------------------------------------- the song
def song():
    B = {k: np.zeros((2, L)) for k in 'kick snare perc bass pad lead high vox crowd sea fx'.split()}; K = [kick(), kick(.9)]; SN = [snare(), snare(205, .9), snare(184, 1.05)]; CL = [clap() for _ in range(3)]
    kicks = []
    for bar in range(BARS):
        full = hits(bar); drop = 24 <= bar < 32; last = bar in (11, 19, 31, 35)
        if full:
            for s in (0, 4, 8, 12):
                if bar == 19 and s > 8: continue
                kicks.append(at(bar, s)); put(B['kick'], K[s // 4 % 2], at(bar, s))
            for j, s in enumerate((3, 6, 11, 14)):  # the heart of it: three, three, two
                if bar == 19 and s > 8: continue
                i = at(bar, s); put(B['snare'], SN[j % 3], i, .92 if s in (6, 14) else .78, (-.06, .05)[j % 2])
                if s in (6, 14): put(B['snare'], CL[(bar + j) % 3], i + 40, .50 if drop else .36)
            if last and bar != 19:
                for s, f, p in ((9, 262, -.4), (10, 262, -.4), (12, 196, .1), (13, 196, .1), (15, 147, .45)): put(B['perc'], drum(f), at(bar, s), .55, p)
        if bar >= 2 and not 20 <= bar < 22:
            for s in range(16):
                g = (.9, .35, .6, .45)[s % 4] * (.55 if bar < 4 or 20 <= bar < 24 else 1); put(B['perc'], shaker(g * rng.uniform(.85, 1.1), .03 if s % 4 else .05), at(bar, s) + int(rng.normal(0, 60)) + (190 if s % 2 else 0), .30, .35)
        if full and bar >= 8:
            for s in (2, 10): put(B['perc'], hat(True), at(bar, s), .30 if drop else .18, -.25)
            for s in (0, 4, 6, 8, 12, 15): put(B['perc'], hat(), at(bar, s), .20, -.3)
        if full and bar >= 12:
            for s, f, g, p in ((2, 330, .32, -.5), (7, 247, .42, -.35), (10, 330, .26, -.5), (13, 294, .34, .5), (15, 247, .22, .4)): put(B['perc'], drum(f, .2, .09), at(bar, s) + int(rng.normal(0, 90)), g * .7, p)
        root, over = CHORDS[bar % 4]
        soft_ = bar < 4 or 20 <= bar < 24
        if soft_ or drop: put(B['pad'], pad(over, BAR + int(.2 * SR)), at(bar), .55 if drop else .95)
        else:  # short chords between the beats
            for s, k in ((3, 2.2), (6, 2.2), (11, 2), (14, 1.6)): put(B['pad'], pad(over[:4], int(k * S16)), at(bar, s), .85)
        if full:
            up = root + 12 if root < 30 else root
            for s, k, m, sl in ((0, 2.8, up, None), (3, 2.6, up, None), (6, 4.2, up, None), (11, 2.6, up + (7 if bar % 2 else 0), None), (14, 1.8, up + 12, up + 5)):
                if bar == 19 and s > 8: continue
                put(B['bass'], bass(m, int(k * S16), sl), at(bar, s), .9 if s != 14 else .62)
        elif soft_ and bar >= 2: put(B['bass'], one(bass(root + 12, BAR), 'low', 240), at(bar), .30)
    def hook(first, notes, g, shift=0, bright=1., bus='lead', off=0):
        for b, s, k, m in notes: put(B[bus], pluck(m + shift, k * .92, bright), at(first + b, s) + off, g, (-.12, .12)[(s // 3) % 2])
    hook(0, [q for q in HOOK if q[0] < 4], .50, 0, .25); hook(4, HOOK, .92); hook(20, [q for q in HOOK if q[0] < 3], .62, 0, .35); hook(24, HOOK, .95, 0, 1.15); hook(24, HOOK, .34, 12, .8, 'high')
    hook(32, [q for q in HOOK if q[0] < 4 and q[0] % 2 == 0], .55, 0, .45)
    for bar in range(12, 20):  # under the voices only sparks
        for s, m in ((2, 86), (5, 82), (8, 81), (13, 77)): put(B['high'], pluck(m if bar % 4 != 3 else m - 2 if m != 77 else 77, .8, .6), at(bar, s), .17, (-.6, .6)[s % 2])
    # the voices
    call = [(0, 0, 1.6, 74, 'o', 2), (0, 3, 1.4, 74, 'o', 0), (0, 6, 3.6, 77, 'ea', 3), (1, 6, 1.5, 74, 'e', 0), (1, 8, 1.5, 72, 'e', 0), (1, 11, 3.2, 70, 'oa', 2), (2, 0, 1.6, 74, 'o', 2), (2, 3, 1.4, 74, 'o', 0), (2, 6, 3.6, 79, 'ea', 3), (3, 3, 2.4, 77, 'a', -2), (3, 6, 6, 74, 'ao', 3)]
    for first in (12, 16):
        for b, s, k, m, v, gl in call: put(B['vox'], voice(m - 12, k, v, gl), at(first + b, s), .62); put(B['vox'], voice(m, k, v, gl, .09, 1.2), at(first + b, s) + 330, .20, (-.55, .55)[s % 2])
    for first in (24, 28):
        for b, s, k, m, v in ((0, 14, 1.6, 74, 'e'), (1, 14, 1.6, 77, 'e'), (2, 11, 1.3, 74, 'a'), (2, 13, 1.3, 74, 'a'), (3, 8, 5, 74, 'oa')): put(B['vox'], voice(m, k, v, 3, .08, 1.18), at(first + b, s), .40, (-.3, .3)[b % 2])
    for b, m, v in ((1, 74, 'ou'), (3, 77, 'oa'), (21, 74, 'ou'), (22, 79, 'oa')): put(B['vox'], voice(m - 12, 11, v, 2, .12, 1.12), at(b, 2), .42); put(B['vox'], voice(m - 5, 11, v, 2, .12, 1.15), at(b, 2) + 500, .2, .5)
    # people: a few dozen throats that shout together, and a murmur
    def shout(i, v, k, g):
        for _ in range(26): put(B['crowd'], voice(rng.choice([50, 53, 55, 57, 60, 62, 65]) + rng.normal(0, .5), k * rng.uniform(.8, 1.15), v, rng.uniform(1, 5), .25, rng.uniform(.95, 1.25), .4), i + int(abs(rng.normal(0, 900))), g * rng.uniform(.5, 1), rng.uniform(-.9, .9))
    for bar in (7, 15, 27): shout(at(bar, 12), 'e', 1.6, .055)
    for s in (0, 8): shout(at(35, s), 'e', 1.6, .05)
    shout(at(23, 12), 'eo', 3.6, .07); shout(at(24), 'oa', 9, .06); shout(at(4), 'oa', 7, .035)
    t = np.arange(L) / L * 2 * np.pi
    for c in (0, 1):
        n = rng.standard_normal(L); B['sea'][c] = filt(n, 'band', (250, 2600), 1) * (.10 + .9 * np.clip(np.sin(18 * t + c * .5), 0, 1) ** 2) + filt(n, 'high', 3500, 1) * .35 * np.clip(np.sin(18 * t - .7 + c * .5), 0, 1) ** 4
        B['crowd'][c] += filt(rng.standard_normal(L), 'band', (380, 1500)) * (1 + .5 * np.sin(31 * t + c)) * (1 + .4 * np.sin(53 * t + 2 * c)) * .018
    # rising wind into the drop, and a low fall on its first beat
    n = BAR * 2; u = np.arange(n) / n; x = rng.standard_normal((2, n)); up = sum(one(x, 'band', (f, f * 1.7)) * np.clip(1 - np.abs(u * 7 - i) / 1.2, 0, 1) for i, f in enumerate((400, 650, 1000, 1600, 2500, 3900, 6000, 8000))); put(B['fx'], up * u ** 1.8 * env(n, .01, 9, 1, .03), at(22) - at(0, 2), .34)
    for j in range(16): put(B['fx'], snare(200 + 7 * j, .7), at(23) + int(j * S16 * .75), .10 + .02 * j)
    for i in (at(24), at(4)): m = int(2.2 * SR); q = np.arange(m) / SR; put(B['fx'], np.sin(2 * np.pi * np.cumsum(38 + 40 * np.exp(-q / .25)) / SR) * np.exp(-q / .6) * env(m, .004, 9, 1, .2), i, .40); put(B['fx'], np.array([one(rng.standard_normal(m), 'high', 3800) * np.exp(-q / .55) for _ in (0, 1)]) * env(m, .001, 9, 1, .2), i, .20)
    return B, kicks

def mix(B, kicks):
    duck = np.zeros(L); k = np.arange(int(.30 * SR)) / SR; dip = np.exp(-np.maximum(0, k - .035) / .075) * np.minimum(1, k / .002)
    for i in kicks: j = (i - 60 + np.arange(len(k))) % L; duck[j] = np.maximum(duck[j], dip)
    pump = lambda depth: 1 - depth * duck
    lead = filt(B['lead'], 'high', 240); high = filt(B['high'], 'high', 600); padd = filt(B['pad'], 'high', 170); vox = filt(B['vox'], 'high', 170)
    # the pad opens in the intro and in the break, and closes again on the way out
    sweep = lambda x, lo, a, b: x * 1 if a is None else x
    dark = filt(padd, 'low', 900); u = np.zeros(L); u[:at(4)] = np.linspace(.15, .9, at(4)); u[at(4):at(20)] = .55; u[at(20):at(24)] = np.linspace(.2, 1, at(4)); u[at(24):at(32)] = .8; u[at(32):] = np.linspace(.6, .15, at(4)); u = uniform_filter1d(u, 4000, mode='wrap'); padd = dark * (1 - u) + padd * u
    ld = filt(lead, 'low', 1500); v = np.ones(L); v[:at(4)] = np.linspace(.0, .85, at(4)); v[at(20):at(24)] = np.linspace(.1, 1, at(4)); v[at(32):] = np.linspace(.7, 0, at(4)); v = uniform_filter1d(v, 4000, mode='wrap'); lead = ld * (1 - v) + lead * v
    big, small = room(2.3, .9, .022, 3), room(.55, 1., .004, 5); beat = 60 / BPM
    def echo(x, step, fb, n, lo=500, hi=3800):  # from side to side, thinner each time
        y = filt(filt(x, 'high', lo), 'low', hi); out = np.zeros_like(x)
        for i in range(1, n + 1): s = np.roll(y, int(i * step * beat * SR), -1) * fb ** i; out += s[::-1] if i % 2 else s
        return out
    e = np.abs(lead).max(0); e = uniform_filter1d(e, 2600, mode='wrap'); quiet = 1 - .8 * np.clip(e / np.percentile(e, 90), 0, 1)  # the echo waits until the note itself has spoken
    hall_in = lead * .24 + high * .42 + vox * .34 + padd * .20 + B['crowd'] * .5 + B['snare'] * .035 + echo(lead, .75, .45, 4) * quiet * .22; hall = filt(np.array([spin(hall_in[c], big[c]) for c in (0, 1)]), 'high', 260) * pump(.45)
    near_in = B['snare'] * .22 + B['perc'] * .20 + B['kick'] * .02 + vox * .16 + lead * .06; near = filt(np.array([spin(near_in[c], small[c]) for c in (0, 1)]), 'high', 220)
    low = B['bass'] * pump(.72); low = np.tanh(low * 1.25) / 1.1; mid = .5 * (low[0] + low[1]); low = np.array([mid, mid])
    snap = bell(bell(B['snare'], 2600, 3.5, .8), 210, 2); lead = shelf(bell(bell(lead, 720, -3.5, .8), 2400, 2.5, .7), 6000, 2, True); vox = shelf(bell(vox, 640, -3, .8), 5000, 3, True); padd = bell(padd, 340, -4, .7); padd = shelf(padd, 2500, 5, True)
    parts = {'kick': bell(B['kick'], 3000, 5, .7) * .72, 'bass': low * .43, 'snare': snap * .90, 'perc': B['perc'] * .80, 'pad': padd * pump(.6) * .44, 'lead': (lead + echo(lead, .75, .42, 4) * quiet * .42) * pump(.28) * .84, 'high': (high + echo(high, .75, .5, 4) * .6) * pump(.3) * .72,
             'vox': (bell(vox, 3000, 2.5) + echo(vox, .75, .42, 4) * .5) * pump(.25) * .80, 'crowd': B['crowd'] * 1.1, 'sea': B['sea'] * pump(.2) * .055, 'fx': B['fx'] * .62, 'hall': shelf(hall, 3000, 3, True) * .60, 'near': near * .8}
    lift = np.ones(L)  # the break steps back, the drop comes forward: that is what makes it land
    lift[at(20):at(24)] = np.linspace(.72, .86, at(4)); lift[at(24):at(32)] = 1.09; lift[at(32):] = np.linspace(1, .92, at(4)); lift[:at(4)] = np.linspace(.92, 1, at(4)); lift = uniform_filter1d(lift, 900, mode='wrap')
    parts = {k: v * lift for k, v in parts.items()}; return parts, sum(parts.values())

def master(x, target=-13.5):
    m, s = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2; s = filt(s, 'high', 140) * 1.12; x = np.array([m + s, m - s]); x = filt(x, 'high', 28)
    e = np.sqrt(around(lambda y: lfilter([1 - np.exp(-1 / (.045 * SR))], [1, -np.exp(-1 / (.045 * SR))], y), (filt(x, 'high', 150, 1) ** 2).mean(0))); lvl = 20 * np.log10(e + 1e-9); over = np.maximum(0, lvl + 17); g = around(lambda y: lfilter([1 - np.exp(-1 / (.12 * SR))], [1, -np.exp(-1 / (.12 * SR))], y), -over * .38); x = x * db(g)
    g = 1.
    for _ in range(4):
        y = np.tanh(x * g * 1.05) / 1.05; top = db(-2.6); need = np.minimum(1, top / np.maximum(1e-9, np.abs(y).max(0))); w = int(.004 * SR); hold = minimum_filter1d(need, 2 * w + 1, mode='wrap'); y = y * uniform_filter1d(hold, 2 * w + 1, mode='wrap'); now = loud(y); g *= db(target - now)
    return y
def loud(x):  # as loud as people hear it (BS.1770: the K curve, and the quiet parts left out)
    y = around(lambda q: lfilter([1.53512486, -2.69169619, 1.19839281], [1, -1.69065929, .73248077], q), x); y = around(lambda q: lfilter([1, -2, 1], [1, -1.99004745, .99007225], q), y); n = int(.4 * SR); h = n // 4
    p = np.array([(y[:, i:i + n] ** 2).mean(1).sum() for i in range(0, L - n, h)]); p = p[-.691 + 10 * np.log10(p + 1e-12) > -70]; r = -.691 + 10 * np.log10(p.mean()) - 10; return -.691 + 10 * np.log10(p[-.691 + 10 * np.log10(p) > r].mean())

def write(x, wav, mp3=None, rate='112k'):
    y = np.concatenate([x[:, -PAD:], x, x[:, :PAD]], 1); d = (np.clip(y, -1, 1) * 32767 + rng.uniform(-.5, .5, y.shape)).round().astype('<i2').T.tobytes()
    raw = ['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']; subprocess.run(raw + ['-c:a', 'pcm_s16le', str(wav)], input=d, check=True)
    if mp3: subprocess.run(raw + ['-c:a', 'libmp3lame', '-b:a', rate, '-joint_stereo', '1', '-map_metadata', '-1', '-id3v2_version', '0', str(mp3)], input=d, check=True)

if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True); B, kicks = song(); parts, x = mix(B, kicks); y = master(x); write(y, out / 'coral_nights.wav', out / 'coral_nights.mp3')
    if '--parts' in sys.argv: np.savez(out / 'parts.npz', **{k: v.astype('f4') for k, v in parts.items()})
    print('loudness', round(loud(y), 2), 'peak', round(20 * np.log10(np.abs(y).max()), 2), 'bytes', (out / 'coral_nights.mp3').stat().st_size)
