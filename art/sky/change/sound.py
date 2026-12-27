# The sound of ELOWEN's change: own notes and own tones (harp, music box, strings, a soft choir of plain tones), with a few of the game's cleared recordings
# (CC0 or Public Domain Mark: docs/CREDITS.md, "Ordinary spells" and the altar bell). Needs numpy and ffmpeg.    python3 art/sky/change/sound.py <out.wav>
import sys, subprocess, os
import numpy as np
SR = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); SP = os.path.join(HERE, '../../../web/sky/assets/spell/')
AT = dict(sleep=0, free=2.2, hand=4.6, arm=6.7, hair=8.1, braid=9.85, eyes=10.6, turn=13.2, dress=16.6, shoe=18.5, empty=20.0, wings=22.0, whole=23.7, wake=28.0, drop=30.3); END = 32.9; N = int((END + .6) * SR)
rng = np.random.default_rng(7); dry = np.zeros((N, 2)); wet = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def n(s): return 12 * (int(s[-1]) + 1) + NOTE[s[0]] + (1 if '#' in s else 0)
def put(x, t, g=1.0, pan=0.0, send=.35):
    i = int(t * SR); x = x[:max(0, N - i)]; a = (pan + 1) * np.pi / 4; st = x if x.ndim == 2 else np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
    dry[i:i + len(st)] += st * g; wet[i:i + len(st)] += st * g * send
def low(x, fc): # one soft pole, twice
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); h = 1 / (1 + (f / fc) ** 2); return np.fft.irfft(X * (h if x.ndim == 1 else h[:, None]), len(x), axis=0)
def band(x, a, b):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (f / a) ** 2 / (1 + (f / a) ** 2) / (1 + (f / b) ** 4), len(x))
def box(m, d=1.8): # music box
    t = np.arange(int(d * SR)) / SR; f = hz(m); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * r) for k, a, r in ((1, 1, 2.6), (2.0, .22, 4), (3.93, .20, 7), (6.8, .08, 13))) * np.minimum(1, t / .002)
def harp(m, d=2.2):
    t = np.arange(int(d * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * k * (1 + 2e-4 * k * k) * t) * np.exp(-t * (1.2 + .55 * k)) / k ** 1.5 * abs(np.sin(k * .9)) for k in range(1, 11)) * np.minimum(1, t / .003)
def strings(m, d, up=.5, off=.8, bright=1800):
    t = np.arange(int((d + off) * SR)) / SR; x = np.zeros((len(t), 2))
    for i, c in enumerate((-9, -4, 3, 8)):
        f = hz(m + c / 100); ph = 2 * np.pi * f * t + 1.6 * np.sin(2 * np.pi * (4.7 + .3 * i) * t + i) * f / 440 * .5 + rng.random() * 6; s = sum(np.sin(ph * k) / k for k in range(1, 12)); x[:, i % 2] += s
    e = np.clip(t / up, 0, 1) ** 1.5 * np.clip((d + off - t) / off, 0, 1) ** 1.3; return low(x, bright) * e[:, None] * .22
def choir(m, d, up=.7, off=1.0):
    t = np.arange(int((d + off) * SR)) / SR; x = np.zeros((len(t), 2))
    for i in range(6):
        f = hz(m + rng.normal(0, .07)); ph = 2 * np.pi * f * t + 2.2 * np.sin(2 * np.pi * (4.9 + .5 * rng.random()) * t + i) * f / 440 * .6 + rng.random() * 6
        for k in range(1, 16):
            F = f * k; a = sum(g * np.exp(-((F - c) / w) ** 2) for c, w, g in ((750, 170, 1), (1150, 190, .55), (2800, 380, .16))) + .05 / k; x[:, i % 2] += a * np.sin(ph * k)
    e = np.clip(t / up, 0, 1) ** 1.4 * np.clip((d + off - t) / off, 0, 1) ** 1.4; return x * e[:, None] * .16
def air(d, a, b, shape): t = np.linspace(0, 1, int(d * SR)); x = band(rng.normal(0, 1, len(t)), a, b); return x / np.abs(x).max() * shape(t)
def rec(name, speed=1.0):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', SP + name + '.mp3', '-ac', '1', '-ar', str(int(SR / speed)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(r, np.float32).astype(float); return x / max(1e-6, np.abs(x).max())
def chord(names, t, d, g=.10, **k): [put(strings(n(s), d, **k), t, g, 0, .5) for s in names]
def roll(names, t, step=.075, g=.20, f=harp): [put(f(n(s)), t + i * step, g * (.75 + .25 * i / len(names)), -.5 + i / max(1, len(names) - 1), .5) for i, s in enumerate(names)]
def song(notes, t0, g=.22, f=box): [put(f(n(s)), t0 + t, g, .15 * np.sin(i * 2.1), .55) for i, (t, s) in enumerate(notes)]

# 1 asleep: a low held fifth, a slow music box, air
chord(['E2', 'B2', 'G3'], 0, 2.2, .085, up=1.0, bright=700); song([(.25, 'B4'), (.95, 'E5'), (1.65, 'F#5')], 0, .15); put(air(2.6, 300, 1500, lambda t: np.sin(np.pi * t) ** 2), 0, .035)
# 2 the branches let go: each one a small wooden tick and a harp note going up
chord(['C2', 'G2', 'E3', 'B3'], 2.2, 2.4, .080, bright=1000)
for i, k in enumerate(sorted([.10, .54, .28, .72, .18, .62, .42])): t = 2.2 + k * 2.4; put(rec('swallow_tick', .8), t, .16, (-1) ** i * .4, .5); put(harp(n(['E4', 'G4', 'B4', 'C5', 'E5', 'G5', 'B5'][i])), t + .12, .19, (-1) ** i * .4, .5)
# 3, 4 the hands: a glitter that climbs, once and once more, higher
chord(['A2', 'E3', 'C4', 'G4'], 4.6, 2.1, .080, bright=1300); roll(['A3', 'C4', 'E4', 'G4', 'B4', 'C5', 'E5', 'G5', 'B5', 'E6'], 5.10, .10, .17); put(rec('ring_draw', .7), 5.1, .16, -.4, .6); put(rec('ring_ping_a'), 6.45, .10, -.3, .7)
chord(['D3', 'A3', 'F#4', 'C5'], 6.7, 1.4, .080, bright=1500); roll(['D4', 'F#4', 'A4', 'C5', 'E5', 'F#5', 'A5', 'D6'], 6.82, .085, .17); put(rec('ring_ping_b'), 7.85, .10, .4, .7)
# 5 her hair: a warm chord, a wide run up and down, five roses are five bells
chord(['B2', 'G3', 'D4', 'B4'], 8.1, 2.5, .090, bright=1700); put(air(1.5, 500, 3200, lambda t: np.sin(np.pi * t) ** 1.5), 8.1, .07, .1); roll(['G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'D6', 'E6', 'G6'], 8.35, .07, .13); song([(.38 + .25 * i, s) for i, s in enumerate(['D5', 'E5', 'G5', 'B5', 'D6'])], 8.1, .17)
# 6 her eyes: nearly still; the melody of the film for the first time
chord(['C3', 'G3', 'D4'], 10.6, 2.6, .060, up=.8, bright=1000); song([(.42, 'E5'), (.80, 'G5'), (1.18, 'D6'), (1.90, 'B5'), (2.22, 'C6')], 10.6, .20); put(rec('altar_bell', 1.5), 11.4, .06, 0, .8)
# 7 the long turn: a pulse, four chords that climb, choir comes in
for i, (t, d, c) in enumerate([(13.2, .9, ['A2', 'E3', 'C4']), (14.1, .85, ['B2', 'F#3', 'D4']), (14.95, .8, ['C3', 'G3', 'E4']), (15.75, .85, ['D3', 'A3', 'F#4', 'C5'])]): chord(c, t, d, .095 + .012 * i, up=.22, off=.4, bright=1500 + 350 * i); put(choir(n(c[-1]) + 12, d, .3, .5), t, .045 + .02 * i, 0, .6)
for i in range(17): t = 13.2 + i * .2; put(harp(n(['A3', 'E4', 'C5', 'E4', 'B3', 'F#4', 'D5', 'F#4', 'C4', 'G4', 'E5', 'G4', 'D4', 'A4', 'F#5', 'A5', 'C6'][i])), t, .13 + .004 * i, .5 * np.sin(i), .45)
put(air(1.7, 700, 6000, lambda t: t ** 2.6 * (1 - np.clip((t - .96) / .04, 0, 1))), 14.95, .16); put(rec('swallow_wings', .55), 14.0, .14, .2, .5)
# 8 light becomes cloth
chord(['G2', 'D3', 'B3', 'G4'], 16.6, 1.9, .110, up=.08, bright=2400); put(rec('sun_gong', .8), 16.6, .13, 0, .7); put(choir(n('D5'), 1.6, .2, .6), 16.6, .06); put(air(1.4, 900, 5000, lambda t: np.sin(np.pi * t ** .6) ** 2), 16.65, .10); roll(['G6', 'E6', 'D6', 'B5', 'A5', 'G5', 'E5', 'D5', 'B4', 'G4'], 16.85, .09, .15); song([(.30, 'G5'), (.75, 'B5'), (1.20, 'D6')], 16.6, .17)
# 9 the first step
chord(['F#2', 'D3', 'A3', 'F#4'], 18.5, 1.4, .090, up=.15, bright=1900); put(rec('cloud_land', .9), 19.2, .28, 0, .4); put(rec('altar_bell', 1.0), 19.24, .15, 0, .7); roll(['D5', 'F#5', 'A5', 'D6', 'F#6'], 19.25, .045, .17, box)
# 10 nobody: hardly anything, then a long breath in
put(choir(n('E5'), 1.5, .9, .6), 20.05, .035); song([(.20, 'B5'), (.62, 'E6'), (1.0, 'G6')], 20.0, .10); put(air(1.98, 500, 8000, lambda t: t ** 3 * (1 - np.clip((t - .985) / .015, 0, 1))), 20.02, .24); [put(box(n('E6') + int(rng.integers(0, 5)) * 2, .8), 20.9 + 1.05 * (i / 26) ** .6, .015 + .05 * i / 26, rng.uniform(-.8, .8), .7) for i in range(26)]
# 11, 12 the one full moment: her wings; then home
chord(['C2', 'G2', 'C3', 'E4', 'G4', 'D5'], 22.0, 1.7, .125, up=.05, off=.5, bright=3000); [put(choir(n(s), 1.6, .08, .6), 22.0, .085, 0, .6) for s in ('G4', 'C5', 'E5', 'G5')]; put(rec('sun_gong', .62), 22.0, .22, 0, .7); put(rec('swallow_wings', .42), 22.02, .30, 0, .5); put(rec('altar_bell', 1.25), 22.0, .14, .2, .8); roll(['C4', 'E4', 'G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'D6', 'E6', 'G6'], 22.0, .055, .18)
chord(['G2', 'D3', 'G3', 'B3', 'D4', 'B4'], 23.7, 2.0, .115, up=.10, off=.6, bright=2700); [put(choir(n(s), 1.9, .2, .7), 23.7, .070, 0, .6) for s in ('D5', 'G5', 'B5')]; song([(.0, 'G5'), (.38, 'B5'), (.76, 'D6'), (1.30, 'E6'), (1.70, 'D6'), (2.10, 'B5')], 23.7, .20); put(rec('swallow_wings', .5), 24.4, .16, -.2, .5); put(rec('cloud_step', .8), 25.75, .20, 0, .4)
chord(['C3', 'G3', 'E4', 'D5'], 25.75, .85, .085, up=.2, off=.4, bright=2000); chord(['G2', 'D3', 'B3', 'G4'], 26.6, .9, .095, up=.2, off=.9, bright=1900); song([(.0, 'C6'), (.42, 'D6'), (.90, 'G6')], 25.8, .19); roll(['G4', 'B4', 'D5', 'G5', 'B5', 'D6'], 26.62, .06, .14); put(choir(n('G5'), .8, .3, .9), 26.6, .045); put(rec('ring_ping_a', .8), 26.55, .12, 0, .8)
# 13 the light goes to sleep, her eyes open: one held breath, two notes of the melody, and it stays open
chord(['E2', 'B2', 'G3', 'F#4'], 28.0, 2.6, .075, up=.7, off=1.4, bright=900); put(air(2.2, 400, 2200, lambda t: np.sin(np.pi * t) ** 2), 28.0, .035); song([(.95, 'E5'), (1.45, 'G5'), (1.95, 'F#5')], 28.0, .17)
# 14 a drop swells on the tip of her wing. One tone, then silence: the next film begins in it
put(choir(n('B4'), 1.0, 1.0, .9), 30.3, .030, 0, .7); put(strings(n('B3'), 1.0, up=.9, off=1.2, bright=800), 30.3, .05, 0, .6); song([(.30, 'B5'), (1.35, 'F#6')], 30.3, .12); put(rec('ring_ping_b', 1.3), 31.9, .05, .1, .8)

M = int(2.6 * SR); t = np.arange(M) / SR; ir = rng.normal(0, 1, (M, 2)) * np.exp(-t * 2.9)[:, None] * np.clip(t / .012, 0, 1)[:, None]; ir = low(ir, 4200); ir /= np.sqrt((ir ** 2).sum(0)); L = N + M
out = dry + .85 * np.fft.irfft(np.fft.rfft(wet, L, axis=0) * np.fft.rfft(ir, L, axis=0), L, axis=0)[:N]; out -= low(out, 25); out = out[:int(END * SR)]; tt = np.arange(len(out)) / SR; out *= (np.clip(tt / .05, 0, 1) * np.clip((END - tt) / .9, 0, 1) ** 1.2)[:, None]
out = np.tanh(out / np.abs(out).max() * 1.35) / np.tanh(1.35) * .84
rms = [round(20 * np.log10(np.sqrt((out[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9), 1) for a, b in zip(AT.values(), list(AT.values())[1:] + [END])]; print(dict(zip(AT, rms)), 'dB; peak', round(float(np.abs(out).max()), 2))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', sys.argv[1]], input=out.astype(np.float32).tobytes(), check=True)
