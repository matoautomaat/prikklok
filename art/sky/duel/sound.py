#!/usr/bin/env python3
"""SIVARRE: the music of the Mirror Court, its breath, its steel and its glass. Own work: every sound is made here by formula; nothing recorded, no melody from anywhere else.

  python3 art/sky/duel/sound.py          needs numpy, scipy, ffmpeg

Writes web/sky/assets/music/mirror_court.mp3 (calm) and mirror_court_high.mp3 (fierce: the same 16 bars, laid over it from the second act), web/sky/assets/say/giant-sivarre.mp3
(all short sounds in one file) and web/sky/combat/duel/sounds.js (where each of them stands). Then: node art/sky/files.mjs"""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, iirpeak, lfilter
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]; sys.path.insert(0, str(HERE.parent / 'music')); import coral_nights as M
WEB = ROOT / 'web' / 'sky'; BPM, BARS = 96, 16; SR = M.SR; LEN = BARS * 4 * 60 / BPM; M.L = L = int(round(LEN * SR)); beat = 60 / BPM * SR
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'])}
hz = lambda s: 440 * 2 ** ((NOTE[s[:-1]] + 12 * (int(s[-1]) + 1) - 69) / 12); at = lambda b: int(round(b * beat)); g = np.random.default_rng(41)
T = lambda d, sr=SR: np.arange(int(d * sr)) / sr

def string(f, d, bright=.5, loud=1.):  # a bow on a low string: it takes hold, trembles a little, lets go
    n = int(d * SR); t = np.arange(n) / SR; v = f * (1 + .0035 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t * 2 - .3, 0, 1)); x = sum(M.wave(v * r, n, lambda k: 1 / k ** (1.9 - bright), p) for r, p in ((1, 0), (1.0035, .37), (.9968, .71))) / 3
    return x * np.minimum(1, t / .035) * np.minimum(1, (n - np.arange(n)) / (.09 * SR)) * (.72 + .28 * np.exp(-t * 7)) * loud
def glass(f, d, a=.5):  # a wet finger round a glass
    n = int(d * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * f * t + .5 * np.sin(2 * np.pi * 4.1 * t) * .2) + .22 * np.sin(2 * np.pi * f * 2.003 * t) + .07 * np.sin(2 * np.pi * f * 3.01 * t); return x * np.minimum(1, t / a) ** 1.4 * np.minimum(1, (d - t) / .8).clip(0) * (.85 + .15 * np.sin(2 * np.pi * .7 * t))
def pluck(f, d=1.6, hard=.5):  # a plucked string (a loop that loses its light)
    n = int(d * SR); p = int(SR / f); buf = g.standard_normal(p); buf = np.convolve(buf, [1 - hard * .5, hard * .5], 'same'); x = np.zeros(n); x[:p] = buf - buf.mean(); return lfilter([1], np.r_[1, np.zeros(p - 1), -.4985, -.4985], x) * np.minimum(1, (n - np.arange(n)) / 2000) * .5
def skin(f, d, k=1.):  # a big drum
    t = T(d); return (np.sin(2 * np.pi * (f * t + f * .55 / 24 * (1 - np.exp(-24 * t)))) * np.exp(-t * 5.2) + .35 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t * 9) + M.one(g.standard_normal(len(t)), 'band', (180, 1400)) * np.exp(-t * 42) * .9) * k

CH = ['D', 'D', 'Bb', 'A', 'D', 'G', 'Bb', 'A', 'G', 'D', 'Bb', 'F', 'G', 'Bb', 'A', 'A']
TRI = {'D': ('D3', 'A3', 'F4'), 'Bb': ('Bb2', 'F3', 'D4'), 'A': ('A2', 'E3', 'C#4'), 'G': ('G2', 'D3', 'Bb3'), 'F': ('F2', 'C3', 'A3')}; ROOTS = {'D': 'D2', 'Bb': 'Bb1', 'A': 'A1', 'G': 'G1', 'F': 'F1'}
TUNE = [(0, 'A4', 1.5), (1.5, 'D5', .5), (2, 'F5', 1.5), (3.5, 'E5', .5), (4, 'D5', 2.5), (6.5, 'C5', .5), (7, 'A4', 1), (8, 'Bb4', 1.5), (9.5, 'D5', .5), (10, 'G5', 2), (12, 'F5', 1), (13, 'E5', 1), (14, 'C#5', 2),
        (16, 'A4', 1.5), (17.5, 'D5', .5), (18, 'A5', 1.5), (19.5, 'G5', .5), (20, 'F5', 1), (21, 'D5', 1), (22, 'Bb4', 2), (24, 'D5', 1.5), (25.5, 'F5', .5), (26, 'E5', 1), (27, 'D5', 1), (28, 'C#5', 3), (31, 'E5', 1),
        (32, 'G5', 2), (34, 'F5', 1), (35, 'D5', 1), (36, 'A5', 3), (39, 'F5', 1), (40, 'D5', 1.5), (41.5, 'F5', .5), (42, 'Bb5', 2), (44, 'A5', 2), (46, 'F5', 1), (47, 'C5', 1), (48, 'D5', 1), (49, 'G5', 1), (50, 'Bb5', 2), (52, 'F5', 1), (53, 'D5', 1), (54, 'G5', 1), (55, 'F5', 1), (56, 'E5', 3), (59, 'C#5', 1), (60, 'A4', 4)]
def music():
    Z = lambda: np.zeros((2, L)); A, B, Ah, Bh = Z(), Z(), Z(), Z(); put = lambda b, x, t, k=1., p=0.: M.put(b, x, at(t), k, p)
    for i, c in enumerate(CH):
        b = i * 4; r = hz(ROOTS[c])
        for j, n in enumerate(TRI[c]): put(Ah, glass(hz(n) * 2, 4.6 * 60 / BPM), b, .075, (-.5, .5, 0)[j])
        for j, (s, k) in enumerate(((0, 1), (1.5, .55), (2, .8), (3, .6), (3.5, .7))): put(A, string(r * 2 if j in (1, 4) else r * (1.5 if j == 3 else 1), .46, .55), b + s, .30 * k, -.15)
        put(A, skin(62, 1.3), b, .55); put(A, skin(62, 1.), b + 2.5, .33); put(A, skin(94, .6, .7), b + 3.5, .22, .3)
        if i % 2: put(A, skin(120, .4, .6), b + 1.75, .16, -.35)
        for s in range(8): n = TRI[c][(0, 1, 2, 1, 2, 1, 0, 1)[s]]; put(Ah, pluck(hz(n) * 2, 1.1, .55), b + s * .5, .055 + .03 * (s % 4 == 0), .35 if s % 2 else -.35)
        # fierce
        for s in range(16): n = TRI[c][(0, 2, 1, 2)[s % 4]]; put(B, string(hz(n) * (2 if s % 8 in (3, 6) else 1), .15, 1.05), b + s * .25, .115 * (1.35 if s % 4 == 0 else .8), .4 if s % 2 else -.1)
        for s, k in ((0, 1), (.75, .6), (1.5, .8), (2, .6), (2.75, .7), (3.25, .5), (3.5, .8), (3.75, .6)): put(B, skin(84 if k > .7 else 128, .5, .9), b + s, .36 * k, .25 if k < .7 else -.1)
        for s in range(8): put(B, M.one(g.standard_normal(int(.05 * SR)), 'high', 6500) * np.exp(-T(.05) * 90), b + s * .5 + .25, .05, .5)
    for b, n, d in TUNE:
        f = hz(n); put(Ah, pluck(f, 2., .35), b, .17, .12); put(Ah, glass(f, d * 60 / BPM + .7, .12), b, .06, .12)
        x = string(f, d * 60 / BPM * .97, .75); put(Bh, x, b, .15, -.25); put(Bh, string(f / 2, d * 60 / BPM * .97, .7), b, .10, .3)
    hall = M.room(2.6, .9, .02, 9); wet = lambda x: np.array([M.spin(x[c], hall[c]) for c in (0, 1)])
    a = A + Ah + M.filt(wet(Ah * .55 + A * .07), 'high', 220); b = B + Bh + M.filt(wet(Bh * .5 + B * .10), 'high', 240); return a, b

# ---------------------------------------------------------------- the short sounds
R = 24000; B_ = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'bandpass', fs=R, output='sos'), x); t_ = lambda d: T(d, R); norm = lambda x, p=.85: x * p / (np.abs(x).max() + 1e-9)
def curve(pts, n): x, y = zip(*pts); return np.interp(np.linspace(0, 1, n), x, y)
def edge(x, a=.004, b=.04): x = x.copy(); i, j = int(a * R), int(b * R); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
def helm(x, long=.5): n = int(long * R); ir = g.standard_normal(n) * np.exp(-np.arange(n) / R * 13); w = fftconvolve(x, B_(ir, 250, 3800)); x = np.concatenate([x, np.zeros(n - 1)]); return norm(x) + .16 * norm(w)
def breath(d, pitch, mouth, voice=.6, air=.5, env=((0, 0), (.12, 1), (.5, .7), (1, 0))):  # somebody behind a mask: half a voice, half air. mouth: [(at, F1, F2, F3)]
    n = int(d * R); f = curve(pitch, n) * (1 + .012 * norm(sosfilt(butter(2, 9, fs=R, output='sos'), g.standard_normal(n)), 1)); ph = np.cumsum(f) / R; u = ph % 1; pulse = np.where(u < .62, np.sin(np.pi * u / .62) ** 2, 0); pulse = np.diff(pulse, prepend=0); pulse = norm(pulse, 1)
    src = voice * pulse + air * g.standard_normal(n) * (.35 + .65 * (u < .55)) * .5; w = np.linspace(0, 1, n); out = np.zeros(n); F = np.array(mouth); K = 6
    for k in range(K):  # the mouth moves: a few fixed mouths, one fading into the next
        c = k / (K - 1); m = np.clip(1 - np.abs(w - c) * (K - 1), 0, 1); y = np.zeros(n)
        for j, (bw, gn) in enumerate(((110, 1), (150, .62), (220, .32))): fr = np.interp(c, F[:, 0], F[:, j + 1]); y += gn * lfilter(*iirpeak(fr, fr / bw, fs=R), src)
        out += y * m
    return helm(edge(norm(np.tanh(1.6 * norm(out + .05 * B_(src, 2500, 7000)))) * curve(env, n)))
def steel(d, f, ring=5., n=7, seed=1): q = np.random.default_rng(seed); t = t_(d); return sum(np.sin(2 * np.pi * f * (1 + .87 * k + .11 * k * k) * (1 + q.uniform(-.01, .01)) * t + q.uniform(0, 6)) * np.exp(-t * ring * (1 + .55 * k)) / (1 + .5 * k) for k in range(n))
def shards(d, count, seed, lo=2100, hi=7600): # a pane that breaks: a crack, and then pieces that each have their own small bell
    q = np.random.default_rng(seed); x = np.zeros(int((d + .4) * R)); m = int(.05 * R); x[:m] += B_(q.standard_normal(m), 1500, 9000) * np.exp(-np.arange(m) / R * 90) * 2.4
    for _ in range(count): i = int(min(d, q.exponential(d * .28)) * R); k = int(q.uniform(.06, .32) * R); u = np.arange(min(k, len(x) - i)) / R; x[i:i + len(u)] += np.sin(2 * np.pi * q.uniform(lo, hi) * u + q.uniform(0, 6)) * np.exp(-u * q.uniform(14, 46)) * q.uniform(.15, .8) * np.exp(-i / R * 1.3)
    return norm(edge(x, .001))
def rush(d, lo, hi, env, seed=3): n = int(d * R); q = np.random.default_rng(seed); a, b = B_(q.standard_normal(n), lo, lo * 3.2), B_(q.standard_normal(n), hi * .5, hi); w = curve(env, n); return norm((a * 1.2 + b * .55 * w) * w)
def both(*p): n = max(int(s * R) + len(x) for x, s, _ in p); o = np.zeros(n); [o.__setitem__(slice(int(s * R), int(s * R) + len(x)), o[int(s * R):int(s * R) + len(x)] + x * k) for x, s, k in p]; return norm(o)
AH, OH, EH = (720, 1180, 2550), (520, 900, 2450), (560, 1700, 2600); m_ = lambda *v: [(i / (len(v) - 1), *q) for i, q in enumerate(v)]
SOUNDS = lambda: {
    'ha1': breath(.34, ((0, 205), (.3, 228), (1, 168)), m_(AH, AH, OH)), 'ha2': breath(.30, ((0, 190), (.25, 240), (1, 180)), m_(EH, AH, AH), .55, .6), 'ha3': breath(.62, ((0, 180), (.35, 262), (1, 150)), m_(OH, AH, AH, OH), .8, .5, ((0, 0), (.08, .8), (.45, 1), (1, 0))),
    'hurt': breath(.36, ((0, 250), (.2, 215), (1, 150)), m_(AH, EH, OH), .6, .6), 'gasp': both((breath(.5, ((0, 190), (1, 260)), m_(EH, AH), .06, 1., ((0, 0), (.6, 1), (1, 0))), 0, .5), (breath(.7, ((0, 196), (1, 128)), m_(AH, OH), .5, .6), .55, 1)),
    'last': breath(2.3, ((0, 168), (.3, 150), (1, 112)), m_(AH, OH, (380, 820, 2300)), .28, .75, ((0, 0), (.12, .9), (.4, .6), (1, 0))),
    'draw': both((rush(.5, 2200, 7000, ((0, 0), (.5, .6), (.9, 1), (1, 0))), 0, .5), (edge(steel(1.9, 1180, 2.2, 6, 4), .03), .32, .8)), 'clash': both((edge(steel(.8, 910, 8, 8, 7), .0008), 0, 1), (rush(.05, 1500, 9000, ((0, 1), (1, 0))), 0, .8), (steel(.5, 236, 13, 3, 2), 0, .5)),
    'glass': both((shards(1.3, 64, 5), 0, 1), (norm(steel(.9, 2093, 4.5, 3, 9)), .01, .25)), 'wave': rush(1.1, 260, 3600, ((0, 0), (.28, 1), (.5, .7), (1, 0)), 8), 'still': both(*[(np.sin(2 * np.pi * f * t_(2.4)) * curve(((0, 0), (.85, 1), (.97, 1), (1, 0)), len(t_(2.4))), 0, k) for f, k in ((293.7, .5), (440, .4), (587.3, .4), (881, .25), (1174.7, .12))]),
    'burst': both((rush(1.5, 120, 3000, ((0, .4), (.06, 1), (.3, .5), (1, 0)), 12), 0, 1), (shards(.9, 30, 6, 1400, 4200), .03, .4), (edge(np.sin(2 * np.pi * (48 * t_(.9) + 5 * (1 - np.exp(-t_(.9) * 14)))) * np.exp(-t_(.9) * 5)), 0, .9)),
}
def main():
    a, b = music(); k = M.master(a, -17.5); h = M.master(b, -18.5); d = WEB / 'assets' / 'music'; M.write(k, '/dev/null' if False else HERE / '_a.wav', d / 'mirror_court.mp3', '80k'); M.write(h, HERE / '_b.wav', d / 'mirror_court_high.mp3', '64k'); [(HERE / f).unlink() for f in ('_a.wav', '_b.wav')]
    S = SOUNDS(); x, where, gap = np.zeros(int(.1 * R)), {}, np.zeros(int(.12 * R))
    for n, s in S.items(): s = norm(s, .82); where[n] = [round(len(x) / R, 3), round(len(s) / R, 3)]; x = np.concatenate([x, s, gap])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', '-map_metadata', '-1', '-id3v2_version', '0', str(WEB / 'assets/say/giant-sivarre.mp3')], input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
    (WEB / 'combat/duel/sounds.js').write_text('// Written by art/sky/duel/sound.py: where each short sound stands in assets/say/giant-sivarre.mp3, [from, how long] in seconds, and how long the music is.\nexport const AT = {\n' + ''.join(f'  {n}: [{p[0]}, {p[1]}],\n' for n, p in where.items()) + '};\nexport const TUNE = { pad: %s, length: %s };\n' % (round(M.PAD / SR, 4), LEN))
    for f in (d / 'mirror_court.mp3', d / 'mirror_court_high.mp3', WEB / 'assets/say/giant-sivarre.mp3'): print(f.name, f.stat().st_size)
    print('loud', round(M.loud(k), 1), round(M.loud(h), 1), 'peak', round(float(np.abs(k).max()), 2)); return k, h, x
if __name__ == '__main__': main()
