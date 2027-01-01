"""Listens with numbers: how loud each bar is, whether the tune is the strongest voice in its own octave, and whether there are cracks.   ROSE_LIB=... python3 listen.py file.wav bar_seconds pad"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
x, sr = sf.read(sys.argv[1]); BAR, PAD = float(sys.argv[2]), float(sys.argv[3]); m = x.mean(1); N = 'C C# D Eb E F F# G G# A Bb B'.split()
for b in range(int((len(m) / sr - PAD) / BAR)):
    s = m[int((PAD + b * BAR) * sr):int((PAD + (b + 1) * BAR) * sr)]; rms = 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); S = np.abs(np.fft.rfft(s * np.hanning(len(s)), 1 << 17)); f = np.fft.rfftfreq(1 << 17, 1 / sr); tot = (S ** 2).sum()
    band = [round(100 * (S[(f >= a) & (f < c)] ** 2).sum() / tot) for a, c in ((20, 120), (120, 500), (500, 2000), (2000, 6000), (6000, 16000))]
    ch = np.zeros(12); k = (f > 110) & (f < 2500); np.add.at(ch, np.round(69 + 12 * np.log2(f[k] / 440)).astype(int) % 12, S[k] ** 2); top = np.argsort(-ch)[:4]
    side = x[int((PAD + b * BAR) * sr):int((PAD + (b + 1) * BAR) * sr)]; w = np.corrcoef(side[:, 0], side[:, 1])[0, 1]
    print(f'{b:3d} {b * BAR:6.2f}s {rms:6.1f} dB', '#' * max(0, int(rms + 50)), band, [N[i] for i in top], f'lr {w:.2f}')
d = np.abs(np.diff(m)); print('largest step', d.max().round(3), 'at', round(d.argmax() / sr - PAD, 2), ' peak', np.abs(x).max().round(3))
