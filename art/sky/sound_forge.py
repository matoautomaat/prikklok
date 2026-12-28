#!/usr/bin/env python3
"""WOLKENTUIN: our own sound workshop. Every sound is worked out here from numbers: no recordings, no generator, nothing downloaded.
    python3 art/sky/sound_forge.py hot <folder>       makes the sounds of a set as mp3 (56 kbit/s, mono, 44.1 kHz, like assets/spell/) and prints what was measured
    python3 art/sky/sound_forge.py measure <file ...>  the same numbers for any sound file, to lay a new sound next to an old one
Needs numpy and ffmpeg. The same seed gives the same sound. art/sky/voice_forge.py uses the room and the finish from here.

How a sound is built: LAYERS that each do one job, laid over each other, then one room and one finish.
    crack   the first few milliseconds: says "now" (click, tear)            | body   noise that moves through the spectrum: air, flame, stone
    tone    what the thing is made of: struck metal, wire, glass (modes)    | throat a pulse train through formants: growls and roars
    weight  a falling low tone, always with a layer near 200-500 Hz: a phone cannot play what is under 200 Hz
    embers  many tiny grains, few loud ones                                 | room   a made echo: early walls, then a tail that gets darker
"""
import re, subprocess, sys
from pathlib import Path
import numpy as np

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng


# ---- tools -----------------------------------------------------------------------------------------------------------------------------
def T(d): return np.arange(int(d * SR)) / SR
def db(x): return 10 ** (x / 20)


def put(out, x, at=0.0, g=1.0):
    """lay x over out, from `at` seconds; what does not fit falls off"""
    i = int(at * SR); n = min(len(x), len(out) - i)
    if n > 0: out[i:i + n] += g * x[:n]
    return out


def curve(t, *pts):
    """a line through points (seconds, value); straight in the logarithm if all values are above 0"""
    a, b = zip(*pts)
    return np.exp(np.interp(t, a, np.log(b))) if min(b) > 0 else np.interp(t, a, b)


def env(t, a, k, hold=0.0):
    """up in a seconds, stays, then falls: after 1/k seconds a third is left"""
    return np.minimum(1, t / max(a, 1e-4)) ** 1.5 * np.exp(-np.maximum(0, t - a - hold) * k)


def spectral(x, gain):
    """a filter given as gain(frequency)"""
    n = 1 << int(np.ceil(np.log2(len(x) + 4096)))
    return np.fft.irfft(np.fft.rfft(x, n) * gain(np.fft.rfftfreq(n, 1 / SR)), n)[:len(x)]


def band(x, lo, hi, steep=3):
    return spectral(x, lambda f: 1 / np.sqrt((1 + (lo / np.maximum(f, 1)) ** (2 * steep)) * (1 + (f / hi) ** (2 * steep))))


def unit(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-12)


# ---- layers ----------------------------------------------------------------------------------------------------------------------------
def body(t, freq, wide, seed):
    """noise round a frequency that may move (freq: curve or number); wide = its width in Hz"""
    r = rng(seed); n = len(t)
    z = band(r.standard_normal(n), 1, wide / 2, 2) + 1j * band(r.standard_normal(n), 1, wide / 2, 2)
    return unit(np.real(z * np.exp(1j * TAU * np.cumsum(np.broadcast_to(freq, n)) / SR)))


def tone(t, freq, partials=((1, 1),), phase=0.0):
    p = TAU * np.cumsum(np.broadcast_to(freq, len(t))) / SR + phase
    return sum(a * np.sin(p * k) for k, a in partials)


BAR = (1, 2.756, 5.404, 8.933, 13.34)            # a struck bar: blades, tubes
PLATE = (1, 1.52, 2.03, 2.71, 3.36, 4.19, 5.13, 6.48, 7.9)  # a hanging plate: gongs, big doors
GLASS = (1, 2.32, 4.25, 6.63, 9.38)              # a glass
def WIRE(n=12, stiff=0.0012): return tuple(k * np.sqrt(1 + stiff * k * k) for k in range(1, n + 1))  # a tight steel wire


def struck(t, f, modes, ring, seed, bright=0.7, damp=0.6, beat=0.0015):
    """a thing that is hit: every mode dies in its own time, the high ones first; each is double and beats a little, as real metal does"""
    r = rng(seed); o = np.zeros(len(t))
    for i, m in enumerate(modes):
        q = f * m
        if q > 17000: break
        a = bright ** i * r.uniform(.7, 1.15); k = (1 + damp * i) / ring
        for d in (-beat, beat): o += .5 * a * np.exp(-t * k) * np.sin(TAU * q * (1 + d * r.uniform(.5, 1.4)) * t + r.uniform(0, .6))
    return o


def crack(d=.004, lo=1500, hi=12000, seed=0):
    t = T(d * 6); return band(rng(seed).standard_normal(len(t)) * np.exp(-t / d), lo, hi, 2) * np.minimum(1, t / .0004)


def weight(t, f0, f1, fast, k):
    """the blow in the stomach: a tone that falls from f0 to f1"""
    return tone(t, f1 + (f0 - f1) * np.exp(-t * fast)) * np.exp(-t * k) * np.minimum(1, t / .002)


def embers(t, rate, seed, lo=1800, hi=9000, short=.0025, long=.012, ring=False):
    """crackle: grains at random moments (rate per second, may be a curve), few loud ones; ring: each grain has a pitch, like a falling spark"""
    r = rng(seed); n = len(t); o = np.zeros(n)
    for i in np.where(r.random(n) < np.broadcast_to(rate, n) / SR)[0]:
        d = r.uniform(short, long); g = T(d * 5); f = np.exp(r.uniform(np.log(lo), np.log(hi))); loud = min(4, (1 - r.random()) ** -.55 - .6)
        s = np.sin(TAU * f * (1 - (.12 if ring else 0) * g / g[-1]) * g + r.uniform(0, TAU)) if ring else r.standard_normal(len(g)) * np.sin(TAU * f * g)
        put(o, s * np.exp(-g / d) * np.minimum(1, g / .0003), i / SR, loud)
    return o


def throat(t, pitch, vowels, seed, rough=.25, breath=.15):
    """a throat: pulses (pitch: curve in Hz) that are never quite even, through formants. vowels: ((seconds, ((Hz, width, loud), ...)), ...)"""
    r = rng(seed); n = len(t); wob = 1 + rough * .12 * band(r.standard_normal(n), 2, 28, 1) / .04 * .1
    p = np.cumsum(np.broadcast_to(pitch, n) * np.clip(wob, .7, 1.4)) / SR; saw = (p % 1)
    x = np.where(saw < .6, 3 * (saw / .6) ** 2 - 2 * (saw / .6) ** 3, np.maximum(0, 1 - ((saw - .6) / .16) ** 2)); x = np.diff(x, prepend=x[0])
    x = x * (1 - rough * (np.floor(p) % 2)) * (1 + rough * np.sin(TAU * p / 3))  # every second pulse weaker: a growl under the voice
    x = unit(x) + breath * unit(r.standard_normal(n)) * (.4 + .6 * (saw < .6))
    done = [spectral(x, lambda f, v=v: sum(a / np.sqrt(1 + ((f - c) / (w / 2)) ** 2) for c, w, a in v)) for _, v in vowels]
    at = [a for a, _ in vowels]; return sum(np.interp(t, at, np.eye(len(at))[i]) * d for i, d in enumerate(done))


def room(x, size=.5, tail=.6, wet=.2, dark=5000, seed=77):
    """a made echo behind the sound; size in tenths of a second to the walls, tail: seconds until it is gone"""
    r = rng(seed); t = T(tail * 1.3); h = np.zeros(len(t))
    for q, top in ((1, 500), (.8, 2000), (.45, dark)): h += band(r.standard_normal(len(t)), top / 4, top) * np.exp(-6.9 * t / (tail * q))
    h *= np.minimum(1, t / (size * .04)); h = unit(h) * .02
    for i in range(6): put(h, np.array([1.0]), size * .02 * (1 + i) * r.uniform(.8, 1.3), .5 * (-.72) ** i)
    n = 1 << int(np.ceil(np.log2(len(x) + len(h)))); y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[:len(x)]
    return x + wet * y * np.sqrt(np.sum(x ** 2) / (np.sum(y ** 2) + 1e-12))


# ---- measure and finish ----------------------------------------------------------------------------------------------------------------
def heard(x, sr=SR):
    """loudness in LUFS (ITU-R BS.1770: ear filter, blocks of 0.4 s, silence left out)"""
    x = np.concatenate([np.zeros(int(.2 * sr)), x, np.zeros(int(.4 * sr))]); n = len(x); z = np.exp(-1j * TAU * np.fft.rfftfreq(n, 1 / sr) / sr)
    k = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + .73248077421585 * z * z) * (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + .99007225036621 * z * z)
    y = np.fft.irfft(np.fft.rfft(x) * k, n) ** 2; w = int(.4 * sr); c = np.cumsum(np.insert(y, 0, 0)); p = (c[w::w // 4] - c[:-w][:len(c[w::w // 4]) * (w // 4):w // 4]) / w
    p = p[p > 10 ** -6.93]
    if not len(p): return -99.0
    p = p[p > p.mean() / 10]; return -.691 + 10 * np.log10(p.mean())


def limit(x, top):
    """turns down round the peaks, softly, instead of cutting them off"""
    n = int(.004 * SR); a = np.abs(x); p = np.lib.stride_tricks.sliding_window_view(np.pad(a, n), 2 * n + 1).max(1); g = np.minimum(1, top / np.maximum(p, 1e-9))
    w = np.hanning(2 * n + 1); w /= w.sum(); return x * np.convolve(np.pad(g, n, mode='edge'), w, 'valid')


def finish(x, loud=-15.5, drive=1.0, top=-2.0, fade=.06, low=32):
    """warm (a little overdrive glues the layers), as loud as asked but never over `top`, a soft end"""
    x = band(x, low, 16500, 2); x = x / np.max(np.abs(x)); x = np.tanh(x * drive) / np.tanh(drive) if drive > 0 else x
    for _ in range(6): x = limit(x * min(db(8), db(loud - heard(x))), db(top))
    if fade: n = min(len(x), int(fade * SR)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def save(x, f):
    f = Path(f); f.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', '-ar', '44100', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', str(f)], input=x.astype('<f4').tobytes(), check=True)


def load(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)


BANDS = (0, 120, 400, 1500, 4000, 9000, 22050)
def measure(x):
    P = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); e = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same')); on = np.where(e > e.max() * .03)[0]
    return dict(long=len(x) / SR, heard=(on[-1] - on[0]) / SR, peak=20 * np.log10(np.abs(x).max()), lufs=heard(x), phone=heard(band(x, 280, 12000, 4)),
                centre=float((P * f).sum() / P.sum()), bands=[round(100 * P[(f >= a) & (f < b)].sum() / P.sum()) for a, b in zip(BANDS, BANDS[1:])], top=float(e.argmax() / SR))


def tell(name, x, size=0):
    m = measure(x); print(f"{name:16s} {m['long']:5.2f} s (heard {m['heard']:4.2f}) peak {m['peak']:5.1f} dB  {m['lufs']:6.1f} LUFS, on a phone {m['phone']:6.1f}  centre {m['centre']:5.0f} Hz  loudest at {m['top']:4.2f} s  bands {m['bands']} {size or ''}")


# ---- HOT LINES -------------------------------------------------------------------------------------------------------------------------
# White-hot strokes hang in the air like glowing wire and drip sparks; the sword goes home; they snap one after another, the last the heaviest.
# One material holds the set together: a steel wire in D (the game's own music is in D), always the same modes; hot = a buzzing current in it.
D = 146.83
STEPS = (1, 1.1225, 1.3348, 1.4983, 1.6818, 2)  # D E G A B D: neighbours always sound well together


def hot_stroke(i=0):
    """one white-hot stroke: the air tears open along the blade, the line catches fire behind it and stays buzzing"""
    t = T(.72); s = 100 + i * 7; f = STEPS[(0, 2, 3)[i]]; q = (.17, .15, .19)[i]
    air = body(t, curve(t, (0, 700), (q * .55, 5200 * f ** .3), (q, 3000), (.72, 1500)), 1900, s) * env(t, q * .5, 13, .015)
    tear = body(t, curve(t, (0, 2400), (q * .6, 7400), (.72, 4200)), 3600, s + 1) * env(t, q * .55, 16)
    lit = t - q * .5; on = lit > 0
    hum = tone(t, 2 * D * f * (1 + .012 * np.sin(TAU * 31 * t)), ((1, .8), (2, .7), (3, .5), (5, .35), (7, .22), (9, .12))) * (.72 + .28 * np.sign(np.sin(TAU * 98 * t))) * np.where(on, env(np.maximum(0, lit), .02, 6.5), 0)
    wire = np.zeros(len(t)); put(wire, struck(T(.6), 4 * D * f, WIRE(9), .22, s + 2, .74, .35), q * .5)
    whoomp = body(t, 330, 300, s + 3) * env(t, .05, 15) + .8 * tone(t, curve(t, (0, 210), (.2, 105), (.72, 80))) * env(t, .02, 14)
    x = 1.0 * air + .42 * tear + .34 * hum + .30 * wire + .55 * whoomp + .5 * embers(t, curve(t, (0, 10), (q, 150), (.72, 25)), s + 4) * env(t, q, 4)
    return finish(room(x, .5, .5, .16), -16, 1.6, -2.5, .12)


LOOP, LEAD, REST = 3.0, .15, .20  # the piece that goes round, what stands before and after it in the file (mp3 adds or takes a few ms at the ends)
def hot_hang():
    """the lines hang: current in the wire, a thin hiss, embers, now and then a drop that falls. Goes round without a seam: repeat exactly 3 s somewhere inside (from .1 to 3.1)"""
    n = int(LOOP * SR); t = np.arange(3 * n) / SR; one = np.arange(n) / SR
    turn = lambda x: x[:n] * np.sin(np.linspace(0, np.pi / 2, n)) ** 2 + x[n:2 * n] * np.cos(np.linspace(0, np.pi / 2, n)) ** 2  # its end flows into its begin
    whole = lambda f: round(f * LOOP) / LOOP  # tones that fit a whole number of times
    hiss = turn(body(t, 6200, 4200, 201)[:2 * n]) * (.75 + .25 * np.sin(TAU * one * 2 / LOOP)) + .5 * turn(body(t, 2600, 1300, 202)[:2 * n])
    hum = sum(a * np.sin(TAU * whole(f) * one + p) for f, a, p in ((D, .5, 0), (D * 1.004, .14, 1), (2 * D, .6, 2), (2 * D * 1.0035, .2, .4), (3 * D, .35, 1), (4 * D * 1.002, .3, 0), (6 * D, .16, 2), (9 * D, .08, 1))) * (1 + .3 * np.sin(TAU * whole(98) * one))
    fire = turn(embers(t[:2 * n], 34, 203, 1500, 8000)); drops = np.zeros(n); r = rng(204)
    for k in range(7):
        g = T(.24); f = r.uniform(2300, 3900); d = tone(g, f * np.exp(-g * 2.2)) * env(g, .004, 20) * .5 + .35 * body(g, f * 1.6, 1800, 205 + k) * env(g, .03, 26)
        i = int((k + r.uniform(.1, .8)) / 7 * n); d = d * r.uniform(.5, 1.1); m = min(len(d), n - i); drops[i:i + m] += d[:m]; drops[:len(d) - m] += d[m:]
    x = .30 * hiss + .34 * hum + .55 * fire + .55 * drops; m = n
    long = np.concatenate([x, x, x])[int(n - LEAD * SR):int(2 * n + REST * SR)]
    return finish(long, -23, 0, -8, 0)  # lies under everything else: far softer


def snap(i=0, big=0.0):
    """one line breaks: it cracks, whips away downwards, the cold end rings"""
    s = 300 + i * 11; f = STEPS[i % 6] * (1 if i < 6 else 2); t = T(.42 + .25 * big); o = np.zeros(len(t))
    put(o, crack(.0022, 2200, 12000, s), 0, 1.7); put(o, crack(.006, 900, 5000, s + 1), .001, 1.2)
    whip = body(t, 700 + 5200 * np.exp(-t * 34), 1500, s + 2) * env(t, .002, 27); zap = tone(t, 160 * f + 2600 * np.exp(-t * 60), ((1, 1), (2, .5), (3, .3))) * env(t, .001, 38)
    o += .9 * whip + .5 * zap + .62 * struck(t, 4 * D * f, WIRE(11), .13 + .1 * big, s + 3, .82, .22) + .16 * struck(t, 16 * D * f, GLASS, .16, s + 4, .6)
    o += (.8 + .5 * big) * weight(t, 260, 95, 40, 24) + .5 * body(t, 420, 380, s + 5) * env(t, .002, 34) + .35 * embers(t, 120 * np.exp(-t * 9), s + 6)
    return o


def hot_snap(i=0): return finish(room(snap((0, 2, 4)[i]), .5, .45, .16), -15.5, 1.8, -2, .1)


GAPS = (.105, .098, .09, .082, .074, .067, .06, .054)  # seconds between nine lines: faster and faster
def hot_ripple():
    """nine lines in a row, faster, higher and louder: ends just before the last blow. Then a held breath: play hot_last .16 s after the ninth"""
    x = np.zeros(int(1.25 * SR)); at = .012
    for i in range(9): put(x, snap(i), at, .5 + .5 * i / 8); at += GAPS[min(i, 7)]
    t = T(1.25); x += .28 * body(t, curve(t, (0, 900), (.65, 4200), (1.25, 1800)), 1600, 390) * curve(t, (0, .1), (.6, .9), (.72, .5), (1.25, .02))
    return finish(room(x, .5, .55, .2), -14.5, 1.7, -2.5, .25)


def hot_last():
    """the last line, the heaviest: the wire goes, the ground answers, a big plate keeps ringing while glowing bits rain down"""
    d = 2.9; t = T(d); x = np.zeros(len(t)); s = 500; h = .035
    x += .5 * body(t, curve(t, (0, 2500), (h, 7000), (d, 7000)), 3000, s) * np.where(t < h, (t / h) ** 2, 0)  # a gasp first
    put(x, crack(.004, 1500, 12000, s + 1), h, 2.6); put(x, crack(.016, 500, 4000, s + 2), h + .001, 2.2); put(x, snap(0, 1), h, 1.1)
    u = T(d - h)
    put(x, 2.1 * weight(u, 150, 42, 13, 3.6), h); put(x, 1.35 * np.tanh(2.2 * weight(u, 420, 118, 16, 6.5)), h)  # the second one is what a phone plays
    put(x, 1.25 * body(u, 200 + 1500 * np.exp(-u * 9), 700, s + 3) * env(u, .003, 6.5), h); put(x, .75 * body(u, 900 + 4200 * np.exp(-u * 7), 2600, s + 4) * env(u, .002, 6), h)
    put(x, .60 * struck(u, D / 2 * 1.4983, PLATE, 1.1, s + 5, .86, .28, .003), h); put(x, .30 * struck(u, 2 * D, WIRE(10), .7, s + 6, .8, .3, .002), h)
    put(x, .55 * embers(u, curve(u, (0, 220), (.5, 120), (d, 4)), s + 7, 1500, 8500, .003, .016) * curve(u, (0, 1), (d, .15)), h)
    y = T(d - .28); put(x, .22 * embers(y, curve(y, (0, 26), (d, 2)), s + 8, 2200, 5200, .012, .05, True) * np.exp(-y * 1.1), .28)
    return finish(room(x, 1.1, 1.5, .3, 4200), -14.2, 2.1, -2.8, .5)


def hot_cool():
    """what is left cools: the hiss sinks and dies, thin metal ticks as it shrinks, one low tone goes out"""
    d = 2.6; t = T(d); s = 600; r = rng(s)
    x = .8 * body(t, curve(t, (0, 6800), (.5, 4300), (d, 1300)), 3000, s + 1) * env(t, .05, 2.1) * (.8 + .2 * band(r.standard_normal(len(t)), 3, 14, 1) / .03 * .3)
    x += .45 * body(t, curve(t, (0, 1500), (d, 420)), 600, s + 2) * env(t, .08, 2.4) + .24 * tone(t, curve(t, (0, 2 * D), (d, 1.7 * D)), ((1, 1), (2, .5), (3, .25))) * env(t, .03, 2.6)
    at = .22
    for k in range(9): put(x, struck(T(.3), r.uniform(1500, 3600), BAR, r.uniform(.02, .06), s + 10 + k, .6), at, r.uniform(.3, .85) * np.exp(-at * .5)); put(x, crack(.0015, 2500, 9000, s + 30 + k), at, .4 * np.exp(-at * .5)); at += r.uniform(.1, .2) * (1 + .35 * k)
    x += .35 * embers(t, curve(t, (0, 70), (d, 3)), s + 50)
    return finish(room(x, .7, .9, .2), -19, 1.2, -4, .6)


def hot_home():
    """the sword goes home: a slide along the mouth of the sheath, then the guard clicks shut. After the click it must be still"""
    t = T(.62); s = 700; c = .27; x = .5 * body(t, curve(t, (0, 2600), (c, 5600), (.62, 5600)), 1500, s) * np.where(t < c, (t / c) ** .7 * (1 - .4 * t / c), 0)
    x += .18 * struck(t, 3100, BAR, .5, s + 1, .5) * np.where(t < c, t / c, np.exp(-(np.maximum(0, t - c)) * 60))
    put(x, crack(.002, 1800, 9000, s + 2), c, 2.2); put(x, struck(T(.34), 8 * D, BAR, .07, s + 3, .7), c, .9); put(x, weight(T(.3), 320, 170, 50, 34), c + .001, 1.2); put(x, crack(.0018, 1200, 6000, s + 4), c + .028, 1.1)
    return finish(room(x, .5, .5, .18), -18, 1.5, -2.5, .15)


# ---- A THROAT --------------------------------------------------------------------------------------------------------------------------
# Proof that the workshop can also growl: lengths, bands and loudness laid next to assets/spell/hound_growl and hound_roar. Not in the game.
def beast_growl():
    d = 2.0; t = T(d); s = 800; p = curve(t, (0, 40), (.3, 62), (.7, 52), (1.2, 40), (d, 24)); v = ((260, 160, .3), (620, 160, 1), (1200, 260, 1), (2500, 700, .3)); w = ((340, 170, .3), (820, 180, 1.2), (1500, 300, 1), (2700, 700, .3))
    up = curve(t, (0, 0), (.1, .7), (.3, 1), (.55, .5), (d * .75, .28), (d, 0)); q = np.cumsum(p) / SR  # bursts first, then single slow pulses: air that bubbles in a big throat
    x = throat(t, p, ((0, v), (.35, w), (d, v)), s, .9, .5) * up * (.35 + .65 * np.exp(-4 * (q / 2 % 1))) + .12 * tone(t, p, ((1, .4), (2, 1))) * up
    return finish(room(x, .8, .7, .15, 2500), -16.5, 2, -2, .2)


def beast_roar():
    d = 2.3; t = T(d); s = 820; p = curve(t, (0, 70), (.25, 165), (.7, 150), (1.5, 96), (d, 52)); shut, wide = ((280, 160, 1), (650, 260, .5), (1700, 700, .12)), ((520, 220, 1), (980, 320, .95), (2100, 800, .35), (3300, 1100, .12))
    say = ((0, shut), (.3, wide), (1.3, wide), (d, shut)); x = throat(t, p, say, s, .7, .45) + .6 * throat(t, p * .503, say, s + 1, .9, .3) + .3 * body(t, 1300, 1500, s + 2)
    x = x * curve(t, (0, 0), (.12, .6), (.35, 1), (1.3, .8), (d, 0)); x += .8 * tone(t, p * .5, ((1, 1), (2, .6))) * curve(t, (0, 0), (.3, 1), (d, 0))
    return finish(room(x, 1, 1.1, .22, 3500), -13, 2.4, -2, .25)


SETS = {'beast': {'beast_growl': beast_growl, 'beast_roar': beast_roar},
        'hot': {'hot_stroke1': lambda: hot_stroke(0), 'hot_stroke2': lambda: hot_stroke(1), 'hot_stroke3': lambda: hot_stroke(2), 'hot_hang': hot_hang, 'hot_home': hot_home,
                'hot_snap1': lambda: hot_snap(0), 'hot_snap2': lambda: hot_snap(1), 'hot_snap3': lambda: hot_snap(2), 'hot_ripple': hot_ripple, 'hot_last': hot_last, 'hot_cool': hot_cool}}


def hot_scene(s):
    """all of it in order, only to judge the whole: not a file for the game"""
    x = np.zeros(int(8.6 * SR)); at = .1
    for i in range(7): put(x, s[f'hot_stroke{i % 3 + 1}'], at, .85); at += .24
    h = s['hot_hang'][int(.1 * SR):int(3.1 * SR)]; n = len(h); g = np.minimum(1, np.arange(n) / SR / .8); put(x, h * g, .3); put(x, h[:int(.55 * SR)] * np.linspace(1, .6, int(.55 * SR)), 3.3)
    put(x, s['hot_home'], 2.75); put(x, s['hot_ripple'], 3.55); last = 3.55 + .012 + sum(GAPS) + .16; put(x, s['hot_last'], last); put(x, s['hot_cool'], last + 1.1, .9)
    return limit(x, db(-1.5))


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'measure':
        for f in sys.argv[2:]: tell(Path(f).stem, load(f), Path(f).stat().st_size)
    elif len(sys.argv) > 2 and sys.argv[1] in SETS:
        out, made = Path(sys.argv[2]), {}
        for name, make in SETS[sys.argv[1]].items(): made[name] = make(); save(made[name], out / f'{name}.mp3'); tell(name, load(out / f'{name}.mp3'), (out / f'{name}.mp3').stat().st_size)
        if sys.argv[1] == 'hot': save(hot_scene(made), out / 'preview' / 'hot_scene.mp3')
    else: sys.exit(__doc__)
