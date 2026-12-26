"""What can be measured of a track: python3 art/sky/music/listen.py coral_nights.mp3 [parts.npz]. Sections, spectrum, a phone speaker, mono, the seam, and a picture of it all beside it."""
import subprocess, sys, re
import numpy as np
from scipy.signal import stft, butter, sosfilt
from pathlib import Path
SR, BAR, BARS = 44100, 110250, 36; f = sys.argv[1]; L = BAR * BARS; PAD = SR // 5
raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True).stdout, '<f4').reshape(-1, 2).T.astype(float); x = raw[:, PAD:PAD + L]
db = lambda v: 20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9); band = lambda v, a, b: sosfilt(butter(4, (a, b), 'band', fs=SR, output='sos'), v)
print('length', raw.shape[1] / SR, 'peak', round(20 * np.log10(np.abs(raw).max()), 2)); print(*re.findall(r'(?:I|LRA|Peak):\s+[-\d.]+ \w+', subprocess.run(['ffmpeg', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr[-700:]), sep=' · ')
BANDS = [(30, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 15000)]
print('section  all   phone mono-loss side/mid |', *[f'{a}' for a, _ in BANDS])
for n, a, b in (('intro', 0, 4), ('hook', 4, 12), ('groove', 12, 20), ('break', 20, 24), ('drop', 24, 32), ('out', 32, 36), ('ALL', 0, 36)):
    y = x[:, a * BAR:b * BAR]; m, s = y.mean(0), (y[0] - y[1]) / 2; ph = sosfilt(butter(3, 320, 'high', fs=SR, output='sos'), m)
    print(f'{n:7}', f'{db(y):6.1f} {db(ph):6.1f} {db(m) - db(y):6.1f} {db(s) - db(m):6.1f}   |', *[f'{db(band(y, *q)) - db(y):6.1f}' for q in BANDS])
t = np.concatenate([x[:, -SR // 2:], x[:, :SR // 2]], 1); d = np.abs(np.diff(t)).max(0); print('seam: step', round(d[SR // 2 - 1], 4), 'usual', round(np.percentile(d, 99), 4), '| 0.2 s before', round(db(t[:, SR // 2 - SR // 5:SR // 2]), 1), 'after', round(db(t[:, SR // 2:SR // 2 + SR // 5]), 1))
print('same music on both sides of the loop', [round(float(np.corrcoef(raw[0, o:o + 6000], raw[0, L + o:L + o + 6000])[0, 1]), 4) for o in (1500, 5000, 9000)])
if len(sys.argv) > 2:
    P = np.load(sys.argv[2])
    for n, a, b in (('hook', 4, 12), ('groove', 12, 20), ('break', 20, 24), ('drop', 24, 32)): print(f'{n:7}', *[f'{k} {db(P[k][:, a * BAR:b * BAR]):.0f}' for k in P])
try:
    from PIL import Image
    F, T, Z = stft(x.mean(0), SR, nperseg=4096, noverlap=2048); Z = 20 * np.log10(np.abs(Z) + 1e-7); rows = np.geomspace(35, 15000, 420); pic = np.array([Z[int(r / SR * 4096)] for r in rows[::-1]]); pic = pic[:, ::max(1, pic.shape[1] // 1500)]; pic = np.clip((pic + 95) / 70, 0, 1); Image.fromarray((np.stack([pic, pic ** 2, pic ** .5 * .45], -1) * 255).astype('u1')).save(Path(f).with_suffix('.png'))
except ImportError: pass
