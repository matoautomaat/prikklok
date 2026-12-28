"""The sound of the PAINTED film 2 of the Hundred-Year Night (shots: docs/style/film2-key/SHOTS.md): the song exactly as in the game, and under it, very soft, what the pictures show.
   ROSE_LIB=... python3 art/sky/music/rose_painted.py [out.wav]       -> art/sky/music/rose_painted.mp3 (begins .2 s before the picture, rings on 2.4 s after 75)
The song is not touched (only our own drop of the game is left out: its recording begins .12 s before the blow, here it falls to the picture): no gain, no limiter, no duck. Every sound of ours follows it from below: BELOW dB under what the song does at that moment, and deeper while she sings, so that it never stands before a word.
Real recordings only: docs/ROSE-SOUND-SOURCES.md. The moments are in AT, all in seconds of the film."""
import json, sys
from pathlib import Path
sys.dont_write_bytecode = True; HERE = Path(__file__).resolve().parent; sys.path[:0] = [str(HERE), str(HERE.parent / 'rose_sound')]
import numpy as np, soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfilt
from nature import clip, struck
from orchestra import SR, pack
from rose_song import D, PAD, make
AT = json.loads((HERE / 'rose_painted_times.json').read_text())
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
db = lambda v: 10 ** (v / 20)


def curve(points, u):  # [(second, dB), ...] -> gain
    return db(np.interp(u, [p[0] for p in points], [p[1] for p in points], left=-90, right=-90))


def under(song):
    n = song.shape[1]; u = np.arange(n) / SR - PAD; out = np.zeros((2, n)); parts = {}
    level = np.sqrt(gaussian_filter1d((song ** 2).mean(0)[::441], 80)); level = np.interp(np.arange(n), np.arange(len(level)) * 441, level)  # how loud the song is, over about 2 s
    voice = np.zeros(n)
    for a, b, *_ in D['lines']: voice = np.maximum(voice, np.clip((u - a + .35) / .35, 0, 1) * np.clip((b + .35 - u) / .35, 0, 1))
    def put(kind, t, x, below, pan=0., duck=0.):  # below: dB under the song; duck: so much deeper while she sings
        x = np.atleast_2d(x); x = np.vstack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.414 if len(x) == 1 else x
        i = int((t + PAD) * SR); j = max(0, -i); m = min(x.shape[1] - j, n - max(i, 0)); i = max(i, 0); s = slice(i, i + m); q = x[:, j:j + m]; k = int(.25 * SR); loudest = max(rms(q[:, a:a + k]) for a in range(0, max(1, m - k), k // 2))
        y = q / loudest; y = 2.5 * np.tanh(y / 2.5)  # the tip of a splash made round
        y = y * level[s] * (db(below) if np.isscalar(below) else curve(below, u[s])) * db(-duck * voice[s]); out[:, s] += y; parts.setdefault(kind, np.zeros((2, n)))[:, s] += y
    def bed(kind, name, a, b, src, points, pan=0., duck=4., even=.6, **k):  # a long sound, from its own recording, its loud and quiet places brought nearer to each other, looped with a cross fade when it is short
        L = clip(name, **k); L = L if L.ndim == 2 else L[None]; e = np.sqrt(gaussian_filter1d((L ** 2).mean(0)[::441], 60)); e = np.interp(np.arange(L.shape[1]), np.arange(len(e)) * 441, e); L = L / np.maximum(e, e.max() * .05) ** even; f = int(.6 * SR); t = a
        for s0, s1 in src:
            while t < b:
                x = L[:, int(s0 * SR):int(s1 * SR)].copy(); w = np.sin(np.linspace(0, np.pi / 2, f)); x[:, :f] *= w; x[:, -f:] *= w[::-1]; put(kind, t, x, points, pan, duck); t += x.shape[1] / SR - .6
                if (s0, s1) != src[-1]: break
    d = AT['drop']; put('drop', d + .03, struck('crown', cut=(0, 1.1), fade=(.002, .7)), -13); put('drop', d, struck('drop', fade=(.002, .4)), -1); put('drop', d + .004, struck('drop2', rate=.62, fade=(.002, .5), low=1500), -5)
    for i, (dt, v) in enumerate(((.62, -17), (1.18, -20), (1.9, -23))): put('drop', d + dt, clip('touch', cut=(.05 + .2 * i, .45 + .2 * i), fade=(.08, .28), rate=.8), v, (-.4, .4, .1)[i])  # the ring runs out
    w0, blue, run0, run1, full = AT['wind']; W = [(w0, -40), (w0 + 2, -24), (blue, -21), (blue + 1.5, -17), (run0, -17), (run0 + 1.4, -13), (run1, -14), (run1 + 1.5, -18), (28.2, -17), (full - .5, -12), (full + .3, -16), (full + 3, -32)]
    bed('wind', 'wind', w0, full + 3, [(40, 62)], W, high=350, low=3500); bed('wind', 'leaf', w0, full + 3, [(0, 9.3)], [(t, v - 5) for t, v in W], .25, low=4500)
    l0, l1 = AT['through']; air = clip('wind', cut=(45, 45 + l1 - l0 + .3), fade=(.02, .3), high=600, low=5000)  # the lens goes through the morning drop: a breath of air that lands on the accent, and a touch of water
    put('through', l0, air, [(l0, -34), (l0 + .7 * (l1 - l0), -20), (l1 - .03, -13), (l1 + .3, -34)]); put('through', l1, struck('drop2', rate=.8, fade=(.004, .4)), -12); put('through', l1 + .05, clip('touch', cut=(.05, .45), fade=(.03, .3)), -18, .2)
    b0, up, full0, full1 = AT['birds']; B = [(b0 - .1, -40), (b0 + .4, -18), (up, -18), (full0, -14), (full1 + 1, -14), (40.9, -21), (46.6, -24), (52, -21), (61, -24), (69, -24), (70.5, -40)]
    bed('birds', 'birds', b0 - .1, 70.5, [(20, 58)], B, high=1800); put('birds', full1 + .2, clip('thrush', cut=(33.6, 34.5), fade=(.08, .2)), -15, -.5, 3); put('birds', 46.45, clip('thrush', cut=(62, 62.7), fade=(.08, .2)), -21, .5)
    for i in range(16):  # the white birds go up, one after the other: first one, then all, then far away
        t = up + .14 * i + .03 * (i % 3); put('wings', t, clip('wing', rate=.95 + .07 * (i % 4)), float(np.interp(t, [up, full0, full1, full1 + 1], [-24, -16, -16, -27])), -.6 + .4 * (i % 4), 2)
    go, hit = AT['fisher']; put('fisher', go - .02, clip('leaf', cut=(3, 3.45), fade=(.02, .35), high=900), -19, .3)  # the reed swings back
    for i in range(3): put('fisher', go + (hit - go) * i / 3, clip('wing', rate=1.5 + .12 * i, high=700), -15 + i, .25 - .08 * i)
    put('fisher', hit, struck('dive', cut=(.09, 1.7), fade=(.002, .7), high=350), -7, 0.); put('fisher', hit + .45, struck('drop3', fade=(.002, .3)), -15, .2)
    h0, h1, *drops = AT['hand']; H = [(h0 - .1, -20), (h0 + .15, -15), (h1 - .4, -10), (h1, -13), (h1 + .35, -36)]
    bed('hand', 'hand', h0 - .1, h1 + .4, [(16.2, 19.2), (12.0, 14.4), (21.4, 24.4)], H, -.15, 1.5)
    for i, t in enumerate(drops): put('hand', t, struck(('drop', 'drop3', 'drop2')[i], rate=(1.1, 1.25, 1.)[i], fade=(.002, .3)), -9 - 2 * i, -.2 + .15 * i, 2)  # from her fingers
    r = AT['ring']; put('ring', r, struck('drop2', rate=.7, fade=(.004, .5), low=2200), -10, -.1, 2); put('ring', r + .02, struck('crown', cut=(0, .9), fade=(.004, .6)), -19, -.1, 2)  # her fingers go deeper: a soft, low touch
    for i, dt in enumerate((.3, .75)): put('ring', r + dt, clip('touch', cut=(.05 + .2 * i, .45 + .2 * i), fade=(.08, .28), rate=.8), -19 - 3 * i, (-.35, .35)[i], 2)  # the ring runs out; the lilies open without a sound
    return out, parts


if __name__ == '__main__':
    song = make(None, game=False); ours, parts = under(song); x = song + ours; print(f'peak: song {np.abs(song).max():.3f}, together {np.abs(x).max():.3f}')
    hp = lambda x: sosfilt(butter(4, 2500, 'high', fs=SR, output='sos'), x); high = hp(song)  # what a phone and the ear find it by
    for k, p in parts.items():
        q = hp(p)
        s = [i for i in range(0, song.shape[1] - SR, SR // 2) if rms(p[:, i:i + SR // 2]) > 1e-5]; print(k, *(f'{i / SR - PAD:.1f}:{20 * np.log10(rms(p[:, i:i + SR // 2]) / rms(song[:, i:i + SR // 2])):.0f}/{20 * np.log10(rms(q[:, i:i + SR // 2]) / rms(high[:, i:i + SR // 2])):.0f}' for i in s))
    if sys.argv[1:]: sf.write(sys.argv[1], x.T, SR, subtype='FLOAT'); np.save(sys.argv[1] + '.ours.npy', ours.astype('f4')); np.save(sys.argv[1] + '.song.npy', song.astype('f4'))
    assert np.abs(x).max() < .99, 'too loud: lower ours, never the song'; pack(x, str(HERE / 'rose_painted.mp3'), 160)
