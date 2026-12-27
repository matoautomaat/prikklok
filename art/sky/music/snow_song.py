"""《雪会认得我》 "The Snow Will Know Me": the song of the snow quest, made ready for the game.
   python3 art/sky/music/snow_song.py [out folder]      needs numpy, scipy, soundfile, ffmpeg
The song itself (snow_song_original.mp3: own words, made for this game with a paid music generator) stays as it is, voice and melody untouched. This script
 - cuts the silence before it, so that its bars fall on the bars of the film: T = place in the original - 1.55 s; the file begins .2 s before T = 0;
 - lays our own soft strings, low brass, choir and drums under the last chorus (75-87) and ends on a clear chord at 90 where the original fades away from 87."""
import sys, subprocess
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).parent))
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
import coral_nights as K
HERE = Path(__file__).parent; SR = 44100; BEAT = .75; START, PAD, END = 1.55, .2, 96.; NN = int((END + PAD) * SR); K.L = NN; hz, one, db = K.hz, K.one, K.db
rng = np.random.default_rng(80); new = lambda: np.zeros((2, NN)); tt = lambda d: np.arange(int(d * SR)) / SR; low = lambda x, f: one(x, 'low', f)
def add(bus, x, T, g=1., pan=0.):  # x begins at T
    x = np.atleast_2d(x); a = (pan + 1) * np.pi / 4; x = np.vstack([x[0] * np.cos(a), x[-1] * np.sin(a)]) * 1.414 * g; i = int(round((T + PAD) * SR)); k = min(x.shape[1], NN - i); bus[:, i:i + k] += x[:, :k]
def strings(ms, d, a=.22, bright=3600, n=5):  # n players a voice, each a little beside the others
    t = tt(d + .7); o = np.zeros((2, len(t)))
    for m in ms:
        for u in range(n):
            f = hz(m) * 2 ** (rng.normal(0, 7) / 1200) * (1 + .003 * np.sin(2 * np.pi * rng.uniform(4.6, 5.8) * t + rng.uniform(0, 6)) * np.clip(t / .6, 0, 1)); x = K.wave(f, len(t), lambda k: .6 / k ** 1.12 * (1 + .6 * np.exp(-((k - 4) / 2.) ** 2)), rng.random()); p = rng.uniform(.15, .85); o += np.vstack([x * (1 - p), x * p])
    return low(one(o, 'high', 110), bright) * np.clip(t / a, 0, 1) ** 1.3 * np.clip((d + .7 - t) / .7, 0, 1) ** 1.4 / np.sqrt(len(ms) * n) * .8
def brass(ms, d, v=1.):  # low and warm: it opens as it swells
    t = tt(d + .4); e = np.clip(t / .16, 0, 1) * (.75 + .25 * np.sin(np.pi * np.clip(t / d, 0, 1))) * np.clip((d + .4 - t) / .4, 0, 1); o = np.zeros((2, len(t)))
    for m in ms:
        for c in (0, 1):
            f = hz(m) * 2 ** (rng.normal(0, 4) / 1200) * (1 - .012 * np.exp(-t / .04)); x = K.wave(f, len(t), lambda k: .7 / k ** 1.25 * np.exp(-k / 11), rng.random()); o[c] += low(x, 520) * .6 + low(x, 1500) * .5 * e ** 2
    return np.tanh(o * e * 1.1) * v / np.sqrt(len(ms))
def ice(m, v=1., d=1.8):  # a clear knock on ice, in the chord
    t = tt(d); return (sum(g * np.sin(2 * np.pi * hz(m) * r * t + r) * np.exp(-t / q) for r, g, q in ((1, 1, .7), (2.32, .4, .28), (3.87, .25, .14), (5.9, .14, .07))) + one(rng.standard_normal(len(t)), 'high', 5000) * np.exp(-t / .006) * .5) * np.minimum(1, t / .0008) * v * .5
def piano(m, d, v=.6):  # felt piano, for the last chord
    t = tt(d); f = hz(m); o = np.zeros((2, len(t))); D = 3.4 * 2 ** (-(m - 48) / 18)
    for k in range(1, 15):
        fk = f * k * np.sqrt(1 + .00035 * k * k)
        if fk < 9000: o += np.array([np.sin(2 * np.pi * fk * (1 + c) * t + rng.random() * 6) for c in (-.0003, .0004)]) * v ** (1 + .1 * k) / k ** 1.25 * np.exp(-t / D * (1 + .42 * k))
    return o * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .4) * .5
def rise(T0, T1, a, b): t = np.arange(NN) / SR - PAD; return a + (b - a) * np.clip((t - T0) / (T1 - T0), 0, 1) ** 1.3
AB, DB, EB = (44, (60, 63, 68)), (37, (56, 61, 63)), (39, (58, 63, 67))
def under():  # the chords are those of the recording: E flat, D flat, E flat, A flat
    st, br, ch, dr, end = new(), new(), new(), new(), new()
    for T, (lo, c), d in ((75, EB, 3), (78, DB, 3), (81, EB, 3), (84, AB, 3), (87, AB, 3)):
        add(st, strings((lo + 12,) + c, d, .5, 3000), T, .8); add(st, strings((c[1] + 12, c[2] + 12), d, .6, 4600, 4), T, .35)
        if T >= 78: add(br, brass((lo, lo + 7), d - .1), T, .5)
        if T >= 78:
            for j, m in enumerate(c): x = K.voice(m, d / K.S16 * SR * .97, 'a'); add(ch, x, T, .4, (-.6, .5, .1)[j])
        if 78 <= T < 90:
            for q, g in ((0, 1), (1.5, .5), (2, .7), (3.5, .45)): add(dr, K.drum(72, .3, .2), T + q * BEAT, g)
            for i in range(8): add(dr, K.drum(132, .3, .09), T + i * BEAT / 2, .16 + .10 * (i % 2 == 0), .3 * (-1) ** i)
    for i in range(12): add(dr, K.drum(96 + 3 * i, .3, .12), 88.5 + i * .125, .12 + .035 * i, .25 * (-1) ** i)  # a small roll into the last chord
    for m, v in ((32, .9), (44, .8), (51, .6), (56, .6), (60, .55), (63, .5), (68, .55), (72, .4)): add(end, piano(m, 5.9, v), 90 + .012 * (m - 32) / 8, .5, (m - 54) / 60)
    add(end, strings((44, 51, 56, 60, 63, 68), 3.2, .08, 3400), 90, .7); add(end, strings((72, 75, 80), 3.0, .12, 5200, 4), 90, .35); add(end, brass((32, 44, 51), 3.0), 90, .5); add(end, K.drum(60, .4, .3), 90, 1.2)
    for i, m in enumerate((80, 84, 87, 92, 96)): add(end, ice(m, .6, 3.), 90 + .11 * i, .3, .4 * (-1) ** i)
    return st, br, ch, dr, end
def original():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(HERE / 'snow_song_original.mp3'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; x = np.frombuffer(raw, 'f4').reshape(-1, 2).T.astype(float); i = int(round((START - PAD) * SR)); o = new(); y = x[:, i:i + NN]; o[:, :y.shape[1]] = y; return o
def loudness(x, a=-PAD, b=END):
    y = x[:, int((a + PAD) * SR):int((b + PAD) * SR)]; K.L = y.shape[1]; v = K.loud(y); K.L = NN; return v
def make(gain=1.):
    o = original(); st, br, ch, dr, end = under(); g = rise(75, 86, .35, 1.); rms = lambda x: np.sqrt((x[:, int((78 + PAD) * SR):int((87 + PAD) * SR)] ** 2).mean()) + 1e-9; ref = rms(o)
    bed = sum(x / rms(x) * ref * v for x, v in ((K.bell(st, 2600, -3, .7), .52), (br, .30), (one(ch, 'high', 200), .20), (dr, .34))) * g
    end = end / np.sqrt((end[:, int((90 + PAD) * SR):int((92 + PAD) * SR)] ** 2).mean()) * ref * 1.15; hall = K.room(2.0, 1., .02, 7); mix = bed + end; wet = np.array([fftconvolve(mix[c], hall[c])[:NN] for c in (0, 1)]); mine = (mix + .28 * wet) * gain; out = o + mine
    f = int(.9 * SR); out[:, -f:] *= np.linspace(1, 0, f) ** 1.5; return o, out
def finish(x, path, lift):  # one gain for the whole song and a soft ceiling, nothing else
    global TOUCH; x = x * db(lift); pk = np.abs(x).max(0); q = K.uniform_filter1d(K.minimum_filter1d(np.minimum(1, db(-2.) / np.maximum(pk, 1e-9)), 353), 353); TOUCH = ((q < .995).mean() * 100, 20 * np.log10(q.min())); x = x * q; sf.write(path, x.T, SR, subtype='PCM_24'); return x
if __name__ == '__main__':
    to = Path(sys.argv[1] if len(sys.argv) > 1 else '.'); to.mkdir(parents=True, exist_ok=True); o, x = make(); lift = -16 - loudness(x)
    a, b = finish(o, to / 'snow_song_plain.wav', lift), finish(x, to / 'snow_song.wav', lift); print('gain %.1f dB, all of it now %.1f' % (lift, loudness(b)), 'touched by the ceiling: %.2f %% of the time, at most %.1f dB' % TOUCH)
    for t in range(45, 96, 3): print(f'{t:3d}  as it was {loudness(a, t, t + 3):6.1f}   now {loudness(b, t, t + 3):6.1f}')
    for n in ('snow_song_plain', 'snow_song'): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(to / f'{n}.wav'), '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', '-joint_stereo', '1', str(to / f'{n}.mp3')], check=True)
