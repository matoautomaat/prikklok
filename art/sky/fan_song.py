"""Big Fan, the song of the dance of that name (web/sky/echo/dance_fan.js). Tune, beat and every sound are worked out here as numbers, with the tools of kite_song.py:
no recording, no sample, no other song. A street at night: a big drum with a skin, claps, wood, a deep bass, a plucked lute with a bend in it and a zither that runs.
   python3 art/sky/fan_song.py [out.wav]       writes web/sky/assets/song/fan.mp3 (needs ffmpeg), and the bare loop as wav if you ask for it
32 beats of 130 a minute, 14.77 s, and it feels half as fast: the great blows and the bass carry it. The blows of the drum are where the fists come down, and the great one is where the fan opens (beat 28)."""
import sys
import numpy as np
import kite_song as K
from kite_song import SR, tt, lp, hp, bp, hz, ring, hall, echo, clap, tick, save, write

K.BPM = 130; K.N = N = round(SR * 60 * 32 / K.BPM); K.BEAT = BEAT = SR * 60 / K.BPM; K.rng = rng = np.random.default_rng(112); K.swing = lambda b: b + (0.03 if abs(b * 4 % 2 - 1) < 1e-6 else 0)
sec = lambda b: b * 60 / K.BPM

def lute(m, d, bend=0.0, hard=1.0):  # a plucked string with a nail on it; bend: from so many half tones below up to the note
    t = tt(d + .35); f = hz(m - bend * np.exp(-t / .045) + .10 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .16) / .15, 0, 1)); ph = 2 * np.pi * np.cumsum(f) / SR; w = np.zeros(len(t))
    for k in range(1, 22):
        if hz(m) * k * 1.03 < 11000: w += abs(np.sin(np.pi * k * .13)) / k ** .75 * np.sin(ph * k * (1 + .00012 * k * k) + k * 1.3) * np.exp(-t * (3.2 + .62 * k / hard))
    nail = bp(rng.standard_normal(len(t)), 1800, 6000) * np.exp(-t * 320) * .7 * hard
    return (w + nail) * np.minimum(1, t / .0015) * np.clip((d + .35 - t) / .2, 0, 1)
def trill(m, d, per=15):  # the same string again and again, faster than you can count
    o = np.zeros(int((d + .5) * SR)); n = int(d * per)
    for i in range(n): q = lute(m, .06, 0, .8); j = int(i / per * SR); q = q[:len(o) - j]; o[j:j + len(q)] += q * (.55 + .45 * i / max(1, n - 1))
    return o
def big(p=64, long=.9, skin=1.0): t = tt(long); f = p * (1 + .9 * np.exp(-t / .022) + .12 * np.exp(-t / .12)); ph = 2 * np.pi * np.cumsum(f) / SR; return np.tanh(1.5 * (np.sin(ph) * np.exp(-t * 5.5) + .42 * np.sin(ph * 1.59) * np.exp(-t * 9) + .26 * np.sin(ph * 2.14) * np.exp(-t * 12) + skin * .5 * lp(rng.standard_normal(len(t)), 1500) * np.exp(-t * 60))) * np.clip((long - t) / .1, 0, 1)
def rim(): t = tt(.09); return (np.sin(2 * np.pi * 1130 * t) + .7 * np.sin(2 * np.pi * 1710 * t) + .4 * rng.standard_normal(len(t))) * np.exp(-t * 85)
def wood(f): t = tt(.12); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-t * 55) * np.minimum(1, t / .001)
def gong(m, up): t = tt(1.5); f = hz(m + up * (1 - np.exp(-t / .12))); ph = 2 * np.pi * np.cumsum(f) / SR; return sum(a * np.sin(ph * r) * np.exp(-t * k) for r, a, k in ((1, 1, 2.8), (1.51, .5, 3.6), (2.03, .55, 4), (2.74, .35, 5.5), (3.9, .25, 8), (5.3, .15, 11))) * np.minimum(1, t / .004)
def shaker(): t = tt(.07); return hp(rng.standard_normal(len(t)), 5500) * np.minimum(1, t / .008) * np.exp(-t * 60)
def deep(m, d, slide=0): t = tt(d + .08); f = hz(m + slide * np.exp(-t / .05)); ph = 2 * np.pi * np.cumsum(f) / SR; return np.tanh(1.8 * (.75 * np.sin(ph) + .55 * np.sin(2 * ph) + .30 * np.sin(3 * ph) + .14 * np.sin(4 * ph))) * np.minimum(1, t / .005) * np.exp(-t * 1.6) * np.clip((d + .08 - t) / .08, 0, 1)
def crowd(v='e', m=57, d=.2):  # some people who call "hey"
    o = np.zeros(int((d * 1.1 + .2) * SR))
    for up, long, g in ((0, 1, 1), (.35, 1.08, .8), (-.4, .95, .8), (7.2, 1, .45), (-11.8, 1.1, .7)): q = K.voice(m + up, d * long, v, 'a', scoop=-3, fall=-3, breath=.12); o[:len(q)] += q * g
    return o

# in A, on five notes: A C D E G. beat, note, how long, bend
A = [(0, 69, .4, 0), (.75, 69, .2, 0), (1, 72, .4, 1), (1.75, 69, .2, 0), (2, 67, .4, 0), (2.5, 69, .4, 0), (3, 64, .3, 0), (3.5, 67, .3, 0), (4, 69, .7, 2), (5, 76, .3, 0), (5.25, 74, .2, 0), (5.5, 72, .3, 0), (6, 74, .7, 2), (7, 72, .2, 0), (7.25, 69, .2, 0), (7.5, 67, .3, 0), (7.75, 64, .2, 0)]
C = [(8, 69, .6, 2), (9, 57, .3, 0), (9.5, 60, .3, 0), (10.75, 81, .2, 0), (11, 79, .3, 0), (11.5, 76, .3, 0), (12.75, 76, .2, 0), (13, 74, .3, 0), (13.5, 72, .3, 0), (14, 69, .3, 0), (14.25, 72, .2, 0), (14.5, 74, .3, 0), (15, 76, .25, 0), (15.5, 76, .25, 0)]
D = [(16, 57, .3, 1), (16.5, 57, .15, 0), (16.75, 60, .2, 0), (17.25, 62, .3, 1), (17.75, 60, .2, 0), (18, 57, .3, 0), (18.5, 57, .15, 0), (18.75, 64, .2, 0), (19.25, 62, .3, 1), (19.75, 60, .2, 0), (20, 57, .5, 0), (20.5, 81, .2, 0), (20.75, 79, .2, 0), (21, 81, .5, 2), (21.75, 76, .2, 0), (22, 79, .6, 2), (22.75, 74, .2, 0), (23, 76, .4, 2), (23.5, 72, .2, 0), (23.75, 74, .2, 0)]
F = [(28, 69, .9, 0), (28, 76, .9, 0), (28, 81, .9, 0), (29.25, 84, .2, 0), (29.5, 81, .2, 0), (29.75, 79, .2, 0), (30, 81, .7, 2), (30, 69, .7, 2), (31, 76, .2, 0), (31.25, 74, .2, 0), (31.5, 72, .2, 0), (31.75, 67, .2, 0)]
DRUM = [(0, 1), (1, .85), (2, .85), (3, .85), (3.5, .7), (4, 1), (5, .9), (6, .9), (7, .8), (7.25, .55), (7.5, .95), (9, 1), (10, .75), (11, 1), (12, .75), (13, .9), (14.5, .5), (14.75, .5), (16, .9), (17.5, .6), (18, .85), (19.5, .6), (20, .9), (21.5, .6), (22, .85), (23.5, .6), (24, .9), (28, 1.25), (30, 1), (31.25, .5), (31.5, .6), (31.75, .7)] + [(24.5 + i / 4, .38 + .05 * i) for i in range(11)]
LOW = [(0, 33, .7, 0), (1.5, 33, .3, 0), (2.5, 33, .4, 0), (3.5, 31, .3, 0), (4, 33, .7, 0), (5.5, 36, .3, 0), (6, 38, .7, 0), (7.5, 31, .4, 0), (8, 33, .8, 0), (9.5, 33, .3, 0), (10, 29, 1.2, 5), (12, 31, 1.2, 5), (14, 33, .4, 0), (15, 33, .2, 0), (15.5, 33, .2, 0)] + [(16 + 2 * i + a, m, d, 0) for i, r in enumerate((33, 33, 29, 31)) for a, m, d in ((0, r, .4), (.75, r, .2), (1.25, r + 12, .15), (1.5, r, .35))] + [(24, 33, .8, 0), (25, 36, .8, 0), (26, 38, .9, 0), (28, 33, 1.7, 7), (30, 33, .9, 0), (31.5, 31, .4, 0)]

def song():
    B = {k: K.Bus() for k in ('lute', 'run', 'low', 'drum', 'clap', 'top', 'gong', 'crowd')}; quiet = lambda q: 27 <= q % 32 < 28
    for part in (A, C, D, F):
        for b, m, d, u in part: B['lute'].add(lute(m, sec(d), u, 1.1), b, .20 if m > 62 else .27, -.12 + .1 * np.sin(m)); (b >= 28 or b < 8) and B['lute'].add(lute(m - 12, sec(d), u, .7), b, .11, .25)
    for b, m in ((10, 76), (12, 74)): B['lute'].add(trill(m, sec(.72)), b, .19, -.2); B['lute'].add(trill(m - 7, sec(.72)), b, .10, .25)
    five = [45 + 12 * o + s for o in range(5) for s in (0, 3, 5, 7, 10)]; run = lambda at, notes, each, v, pan: [B['run'].add(lute(m, .5, 0, .75), at + i * each, v * (.6 + .4 * i / len(notes)), pan * (1 - 2 * i / len(notes))) for i, m in enumerate(notes)]  # the zither: a hand over all its strings
    run(27.98, five[5:21], .045, .085, .6); run(15.55, five[14:4:-1], .045, .055, -.5); run(23.5, five[8:16], .06, .055, .5); run(20.9, five[16:9:-1], .06, .04, -.4)
    for i in range(8): B['run'].add(lute((57, 60, 62, 64, 67, 69, 72, 74)[i], .25, 0, .8), 24.5 + i * .3, .06 + .008 * i, .3)
    for b, m, d, s in LOW: B['low'].add(deep(m if m > 28 else m + 12, sec(d), s), b, .30)
    for b, v in DRUM: B['drum'].add(big(62 if v > .7 else 78, .9 if v > .7 else .5), b, .52 * v, 0 if v > .7 else -.15)
    for b in (3.75, 5.5, 6.75, 8.5, 13.5, 14, 17, 19, 21, 23, 29, 29.5): B['drum'].add(rim(), b, .10, .3)
    for b in [q for q in range(1, 27, 2)] + [15.5, 28, 29, 30, 31]: B['clap'].add(clap(), b, .62 if b < 16 else .78); 
    for i in range(16): B['clap'].add(clap(), 29.9 + 1.5 * (i + rng.random()) / 16, .16 * (1 - i / 22), rng.uniform(-.7, .7))  # they clap for themselves
    for q in range(128):
        b = q / 4; 
        if quiet(b): continue
        B['top'].add(shaker(), b, (.10, .05, .15, .06)[q % 4] * (1.2 if 16 <= b < 27 else 1), .3)
        if q % 4 == 2 and 8 <= b < 27: B['top'].add(tick(), b, .14, -.25)
        if 16 <= b < 24 and q % 8 in (0, 3, 6): B['top'].add(wood((820, 1040, 690)[q % 3]), b, .11, -.4)
    for b, m, u, v in ((4, 74, 2.2, .07), (16, 74, 2.2, .06), (28, 62, -1.2, .15), (30, 74, 2.2, .07)): B['gong'].add(gong(m, u), b, v, .2)
    for b, v, d in ((4, .055, .2), (15, .05, .14), (15.5, .06, .16), (24, .045, .16), (28, .095, .42), (30, .07, .22)): B['crowd'].add(crowd('e', 57, d), b, v)
    a = {k: v.a for k, v in B.items()}; a['low'] = a['low'] - .45 * lp(a['low'], 75); a['drum'] = a['drum'] - .30 * lp(a['drum'], 80) + .5 * bp(a['drum'], 130, 420); a['lute'] = 1.35 * hp(lp(a['lute'], 8500), 110); a['run'] = 1.3 * hp(lp(a['run'], 7500), 180); a['crowd'] = 1.4 * hp(a['crowd'], 220)
    duck = np.ones(N); e = 1 - .4 * np.exp(-tt(.35) / .1)
    for b, v in DRUM:
        if v > .7: j = (int(b * BEAT) + np.arange(len(e))) % N; duck[j] = np.minimum(duck[j], e)
    a['low'] = a['low'] * duck; x = sum(a.values()); street = hall(1.3, 4200, .02); near = hall(.4, 6500, .004)
    x = x + ring(.22 * a['lute'] + .30 * a['run'] + .5 * a['crowd'] + .28 * a['gong'] + .16 * a['clap'] + .10 * a['drum'], street) * .55 + ring(.5 * a['clap'] + .2 * a['lute'] + .3 * a['top'], near) * .3 + ring(.20 * a['lute'] + .2 * a['run'], echo(.75, .35, 3500))
    x = np.stack([np.real(np.fft.ifft(np.fft.fft(c) / np.sqrt(1 + (32 / np.maximum(np.abs(np.fft.fftfreq(N, 1 / SR)), 1e-3)) ** 6))) for c in x]); x = x + .35 * bp(x, 1100, 6000)
    x = x / np.sqrt((x ** 2).mean()) * .15; return np.tanh(x * 1.15) / 1.15, a

if __name__ == '__main__':
    x, a = song()
    if len(sys.argv) > 1: save(sys.argv[1], x)
    print(N / SR, 's, peak', round(float(np.abs(x).max()), 3), {k: round(20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9), 1) for k, v in a.items()}, write(x, 'fan'), 'bytes')
