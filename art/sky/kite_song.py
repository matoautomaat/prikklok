"""Kite Weather, the song of the dance of that name (web/sky/echo/dance_kite.js). Everything in it is worked out here: melody, chords, drums and the
wordless voice are written as numbers and made with numpy. No recording, no sample, no other song.
   python3 art/sky/kite_song.py [out.wav]      writes web/sky/assets/song/kite.mp3 (needs ffmpeg), and the bare loop as wav if you ask for it
32 beats of 108 a minute are exactly 784000 samples of 44100. Every tail and echo that runs over the end comes in again at the beginning, so the loop has no
seam. The mp3 gets a bit of its own end before it and of its own beginning after it (echo/dance_song.js repeats the middle), so what a decoder adds is never heard."""
import os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR, BPM, BEATS = 44100, 108, 32
N = SR * 60 * BEATS // BPM; BEAT = SR * 60 / BPM; LEAD = 0.25  # seconds of its own end before it, and of its beginning after it
rng = np.random.default_rng(108)
hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
tt = lambda s: np.arange(int(s * SR)) / SR
lp = lambda x, f, o=2: sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
hp = lambda x, f, o=2: sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
bp = lambda x, a, b, o=1: sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
swing = lambda b: b + (0.055 if abs(b * 4 % 2 - 1) < 1e-6 else 0)  # every second sixteenth comes a little late: that is the ease in it

class Bus:
    def __init__(s): s.a = np.zeros((2, N))
    def add(s, x, beat, vol=1.0, pan=0.0):  # beat: where; what runs over the end begins again at the front
        i = (int(round(swing(beat) * BEAT)) + np.arange(len(x))) % N; th = (pan + 1) * np.pi / 4
        np.add.at(s.a[0], i, x * vol * np.cos(th) * 1.414); np.add.at(s.a[1], i, x * vol * np.sin(th) * 1.414)
def ring(x, h): return np.stack([np.real(np.fft.ifft(np.fft.fft(c) * np.fft.fft(k, N))) for c, k in zip(x, h)])  # an echo that goes round
def hall(sec, dark, pre=0.012):
    t = tt(sec); h = np.stack([lp(rng.standard_normal(len(t)), dark) * np.exp(-t * 6.9 / sec) * np.minimum(1, t / 0.006) for _ in range(2)]); h = np.pad(h, ((0, 0), (int(pre * SR), 0)))
    return hp(h, 260) / np.sqrt((h ** 2).sum(1, keepdims=True))
def echo(beats, fb, dark, n=6):  # left, right, left
    h = np.zeros((2, N)); 
    for k in range(1, n + 1): h[k % 2, int(k * beats * BEAT) % N] += fb ** k; h[(k + 1) % 2, int(k * beats * BEAT) % N] += 0.35 * fb ** k
    return lp(h, dark)

# ---- the instruments
def pluck(m, d, bright=1.0):  # a soft thumb piano with a string in it
    t = tt(d + 0.5); f = hz(m); w = np.zeros(len(t))
    for det in (-0.0022, 0.0019): 
        for k in range(1, 13):
            if f * k < 9000: w += np.sin(2 * np.pi * f * k * (1 + det) * t + k) / k ** 1.25 * np.exp(-t * (2.6 + 2.1 * k / bright))
    w = 0.42 * w + 0.7 * np.sin(2 * np.pi * f * t) * np.exp(-t * 4) + 0.16 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 26)
    return w * np.minimum(1, t / 0.003) * np.clip((d + 0.5 - t) / 0.25, 0, 1)
def keys(m, d):  # an electric piano, warm
    t = tt(d + 0.35); f = hz(m); mod = 0.9 * np.exp(-t * 5) + 0.28
    w = np.sin(2 * np.pi * f * t + mod * np.sin(2 * np.pi * f * t)) + 0.10 * np.exp(-t * 14) * np.sin(2 * np.pi * f * 7 * t) + 0.35 * np.sin(2 * np.pi * f * 1.003 * t)
    return w * np.minimum(1, t / 0.012) * np.exp(-t * 0.9) * np.clip((d + 0.35 - t) / 0.35, 0, 1) ** 1.5
def bass(m, d, frm=None):
    t = tt(d + 0.06); f = hz(m) * (2 ** (((frm or m) - m) / 12 * np.exp(-t / 0.028))); ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.tanh(1.5 * (np.sin(ph) + 0.30 * np.sin(2 * ph) * np.exp(-t * 4) + 0.10 * np.sin(3 * ph) * np.exp(-t * 7)))
    return w * np.minimum(1, t / 0.007) * (0.72 + 0.28 * np.exp(-t * 6)) * np.clip((d + 0.06 - t) / 0.06, 0, 1)
FORM = {'a': (860, 1420, 2900, 3900), 'o': (560, 960, 2800, 3700), 'u': (390, 880, 2650, 3600), 'e': (560, 2150, 2950, 3900), 'i': (340, 2650, 3200, 4000)}
def voice(m, d, v='a', to=None, scoop=-1.6, fall=0.0, breath=0.05):  # somebody who sings without words: a throat (a bright tone) through a mouth (four hollows that move)
    t = tt(d + 0.12); u = np.clip(t / d, 0, 1); out = np.zeros(len(t))
    for det, lag, g in ((0, 0, 1), (0.055, 0.011, 0.55), (-0.06, 0.017, 0.55)):
        mm = m + scoop * np.exp(-t / 0.035) + fall * np.clip((u - 0.6) / 0.4, 0, 1) ** 2 + det + 0.16 * np.sin(2 * np.pi * 5.3 * t + lag * 90) * np.clip((t - 0.22) / 0.25, 0, 1)
        f = hz(mm); ph = 2 * np.pi * np.cumsum(f) / SR; A = np.array(FORM[v]); B = np.array(FORM[to or v]); w = np.zeros(len(t))
        fo = A[:, None] + (B - A)[:, None] * (np.clip((u - 0.15) / 0.5, 0, 1) ** 1.3)[None]; bw = np.array([95, 120, 190, 260]); amp = np.array([1.0, 0.62, 0.30, 0.16])
        for k in range(1, 26):
            fk = f * k
            if fk.min() > 7000: break
            r = sum(a / np.sqrt(1 + ((fk - F) / b) ** 2) for a, F, b in zip(amp, fo, bw)); w += np.sin(ph * k + 0.3 * k) * r * k ** -0.55
        w = np.roll(w, int(lag * SR)); w[:int(lag * SR)] = 0; out += g * w
    air = bp(rng.standard_normal(len(t)), 1800, 7000) * breath * (1 + 3 * np.exp(-t / 0.03))
    return (out + air) * np.minimum(1, t / 0.022) * np.clip((d + 0.12 - t) / 0.12, 0, 1) ** 1.4
def kick(): t = tt(0.32); return np.tanh(1.7 * np.sin(2 * np.pi * (50 * t + 60 * 0.028 * (1 - np.exp(-t / 0.028)))) * np.exp(-t * 11)) + 0.12 * lp(rng.standard_normal(len(t)), 3500) * np.exp(-t * 260)
def clap(): t = tt(0.3); n = bp(rng.standard_normal(len(t)), 900, 4200); e = sum(np.where(t >= a, np.exp(-(t - a) * 170), 0) for a in (0, 0.011, 0.021)) * 0.6 + np.where(t >= 0.03, np.exp(-(t - 0.03) * 24), 0); return n * e
def snap(): t = tt(0.12); return bp(rng.standard_normal(len(t)), 1700, 3600) * np.exp(-t * 62) * 1.4 + 0.35 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 95)
def shake(d=0.05): t = tt(0.11); return hp(rng.standard_normal(len(t)), 5200) * np.minimum(1, t / 0.012) * np.exp(-np.maximum(0, t - 0.012) / d * 2.2)
def tick(): t = tt(0.05); return hp(rng.standard_normal(len(t)), 7500) * np.exp(-t * 110)
def drop(m): t = tt(0.22); return np.sin(2 * np.pi * hz(m) * (t + 0.05 * (np.exp(-t / 0.05) * -0.4))) * np.exp(-t * 24) * np.minimum(1, t / 0.002)  # a little wooden drop
def glass(m): t = tt(1.4); return sum(a * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 3.4), (2.76, 0.4, 6), (5.4, 0.16, 11))) * np.minimum(1, t / 0.002)

# ---- the song. In F: four bars of ease, two that climb, two with the kite
CH = [(41, (57, 60, 64, 67)), (38, (57, 60, 64, 65)), (46, (57, 60, 62, 65)), (36, (55, 58, 62, 65)), (45, (55, 60, 64, 67)), (43, (58, 62, 65, 69)), (46, (57, 62, 65, 69)), (36, (58, 62, 65, 67))]
LINE = [  # beat, note, how long. The low answer of every bar comes back a little otherwise
    (0, 72, .7), (.75, 69, .4), (1.5, 67, .9), (2.75, 65, .3), (3, 67, .4), (3.5, 69, .6), (4.5, 65, .4), (5, 64, .4), (5.5, 60, 1.2), (7, 62, .3), (7.25, 64, .3), (7.5, 65, .6),
    (8, 74, .7), (8.75, 72, .4), (9.5, 69, .9), (10.75, 67, .3), (11, 69, .4), (11.5, 65, .8), (13, 67, .4), (13.5, 70, .4), (14, 69, .4), (14.75, 67, .8),
    (16, 64, .4), (16.5, 67, .4), (17.25, 72, .6), (18, 64, .4), (18.5, 67, .4), (19.25, 74, .6), (20, 65, .4), (20.5, 70, .4), (21, 74, .4), (21.5, 77, .5), (22, 76, .4),
    (26.5, 81, .4), (26.75, 79, .4), (27.25, 77, .7), (28.5, 74, .3), (28.75, 77, .3), (29.25, 72, .9), (30.75, 67, .3), (31, 69, .3), (31.5, 70, .5)]
VOX = [  # beat, note, how long (beats), mouth from, to, falls
    (2, 72, .45, 'u', 'a', 0), (2.5, 69, .55, 'a', None, -2), (6, 76, .4, 'u', 'a', 0), (6.5, 72, .8, 'a', 'o', -1),
    (10, 74, .45, 'u', 'a', 0), (10.5, 72, .4, 'a', None, 0), (11, 69, .7, 'e', 'i', -2), (14.5, 77, .35, 'u', 'a', 0), (15, 74, .9, 'a', 'o', -1),
    (17.5, 72, .4, 'e', None, 0), (19.5, 74, .4, 'e', None, 0), (21.5, 77, .4, 'e', None, 0), (22.5, 79, .3, 'a', None, 0), (23, 81, .8, 'o', 'a', 0),
    (24, 77, .5, 'e', 'i', -2), (25, 77, .5, 'e', 'i', -2), (26, 74, .35, 'u', None, 0), (26.5, 81, 1.4, 'u', 'a', 0), (28, 77, .4, 'a', None, 0), (28.5, 74, .4, 'a', None, 0), (29, 72, .9, 'o', 'u', -1), (30, 69, .3, 'e', None, 0), (30.5, 69, .3, 'e', None, 0)]
BASS = {0: [(0, 0, .6), (.75, 0, .2), (1.5, 12, .35), (2.5, 7, .4), (3.25, 0, .5)], 1: [(0, 0, .8), (1.5, 0, .35), (2, 12, .3), (2.75, 7, .3), (3.5, 5, .4)]}

def song(gain=None):
    B = {k: Bus() for k in ('pluck', 'keys', 'bass', 'vox', 'kick', 'clap', 'hat', 'fx')}
    for i, (root, notes) in enumerate(CH):
        b = i * 4; sig = i == 6
        for at, d, v in ([(0, .8, 1), (1, .8, 1), (2, 2, .85)] if sig else [(0, 1.3, 1), (1.75, .5, .55), (2.5, 1.4, .8)] if i < 4 else [(q, .4, .6 + .08 * q) for q in (0, .75, 1.5, 2.25, 3)] if i < 6 else [(0, 1.8, .9), (2, .4, .8), (2.5, .4, .8), (3, 1, .6)]):
            if i == 5 and at > 2.4: continue
            for j, m in enumerate(notes): B['keys'].add(keys(m, d * 60 / BPM), b + at + j * 0.012, .17 * v, (-.35, .3, -.12, .4)[j])
        if i == 5: pat = [(0, 0, .4), (.75, 0, .3), (1.5, 0, .3), (2, 12, .35)]
        elif i == 4: pat = [(0, 0, .4), (.75, 0, .3), (1.5, 0, .4), (2.25, 0, .3), (3, 0, .4)]
        elif sig: pat = [(0, 0, .55), (1, 0, .55), (2, 0, .7), (2.75, 12, .3), (3.5, 7, .4)]
        else: pat = BASS[i % 2]
        last = None
        for at, up, d in pat: m = root + up; m = m if m > 35 else m + 12; B['bass'].add(bass(m, d * 60 / BPM, last), b + at, .40); last = m
        gap = lambda q: i == 5 and q >= 2.5  # the breath before the kite
        for at in ((0, 1.75, 2.5) if i < 4 else (0, 1, 2, 3) if i < 6 else (0, 1, 2, 2.75)): 
            if not gap(at): B['kick'].add(kick(), b + at, .72 if at in (0, 1, 2) else .5)
        for at in (1, 3):
            if not gap(at): B['clap'].add(clap(), b + at, .85); B['clap'].add(snap(), b + at, .32, .25)
        for q in range(16):
            at = q / 4
            if gap(at): continue
            B['hat'].add(shake(.05 if q % 4 == 2 else .03), b + at, (.14, .07, .20, .085)[q % 4] * (1 if i < 4 else 1.25), .3)
            if q % 4 == 2: B['hat'].add(tick(), b + at, .17, -.25)
        if i in (1, 3): 
            for at, m in ((3.25, 74), (3.5, 69), (3.75, 77)): B['hat'].add(drop(m), b + at, .13, -.45)
    for b, m, d in LINE: B['pluck'].add(pluck(m, d * 60 / BPM, 1.0 + .5 * (16 <= b < 23)), b, .30, -.12 + .24 * np.sin(b * 1.7)); 
    for b, m, d in LINE: 
        if 16 <= b < 23 or b >= 26: B['pluck'].add(pluck(m + 12, d * 60 / BPM * .7, .8), b, .07, .35)
    for b, m, d, v, to, fall in VOX:
        B['vox'].add(voice(m, d * 60 / BPM, v, to, fall=fall), b, .125, .08); 
        if b >= 22.5 and b < 30: B['vox'].add(voice(m - (4 if m in (77, 81) else 3), d * 60 / BPM, v, to, fall=fall), b, .062, -.4)
    for at in (30, 30.5): B['clap'].add(snap(), at, .42, -.2 if at == 30 else .25)
    t = tt(2.3 * 60 / BPM); u = t / t[-1]; r = rng.standard_normal(len(t)); r = sum(bp(r, f, f * 1.7) * np.exp(-((u - c) / .2) ** 2) for f, c in ((700, .1), (1300, .35), (2400, .6), (4200, .85), (6500, 1.02))); B['fx'].add(r * u ** 1.6 * np.clip((1 - u) / .02, 0, 1), 21.7, .11)  # wind that rises
    for at, m in ((26.5, 89), (26.75, 93), (27, 96), (0, 84)): B['fx'].add(glass(m), at, .06, .3 if m % 2 else -.35)
    a = {k: v.a for k, v in B.items()}
    a['pluck'] = lp(a['pluck'], 6500); a['keys'] = hp(lp(a['keys'], 3800), 150); a['vox'] = hp(a['vox'], 260)
    duck = np.ones(N); e = 1 - .34 * np.exp(-tt(.4) / .11) * np.minimum(1, tt(.4) / .004)  # the chords and the bass make room for the kick
    for i in range(8):
        for at in ((0, 1.75, 2.5) if i < 4 else (0, 1, 2, 3) if i < 6 else (0, 1, 2)):
            if i == 5 and at >= 2.5: continue
            j = (int(swing(i * 4 + at) * BEAT) + np.arange(len(e))) % N; duck[j] = np.minimum(duck[j], e)
    a['keys'] = a['keys'] * duck; a['bass'] = a['bass'] * (0.4 + 0.6 * duck)
    dry = sum(a.values()); far = hall(1.7, 5200); near = hall(.55, 6500, .004)
    wet = ring(.30 * a['vox'] + .16 * a['pluck'] + .16 * a['keys'] + .30 * a['fx'] + .10 * a['clap'], far) * .55 + ring(.5 * a['clap'] + .25 * a['pluck'] + .4 * a['hat'], near) * .35
    ec = ring(.34 * a['pluck'] + .42 * a['vox'], echo(.75, .42, 3200)); x = dry + wet + ec
    x = np.stack([np.real(np.fft.ifft(np.fft.fft(c) * (lambda f: 1 / np.sqrt(1 + (28 / np.maximum(f, 1e-3)) ** 6))(np.abs(np.fft.fftfreq(N, 1 / SR))))) for c in x])
    x = x + .38 * (bp(x, 1100, 6000))  # a telephone has a small mouth: a little more where it speaks
    x = x / np.sqrt((x ** 2).mean()) * .145; return np.tanh(x * 1.12) / 1.12, a  # warm, never a hard edge

def save(path, x):
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes())
def write(x, name):  # the loop with a bit of its end before it and of its beginning after it, as mp3
    L = int(LEAD * SR); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/sky/assets/song'); os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        save(d + '/k.wav', np.concatenate([x[:, -L:], x, x[:, :L]], 1))
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', d + '/k.wav', '-c:a', 'libmp3lame', '-b:a', '80k', '-ar', '44100', '-cutoff', '15000', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', out + f'/{name}.mp3'], check=True)
    return os.path.getsize(out + f'/{name}.mp3')
if __name__ == '__main__':
    x, a = song()
    if len(sys.argv) > 1: save(sys.argv[1], x)
    r = {k: round(20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9), 1) for k, v in a.items()}
    print(N / SR, 's, peak', round(float(np.abs(x).max()), 3), r, write(x, 'kite'), 'bytes')
