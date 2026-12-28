"""The recordings: every row of docs/ROSE-SOUND-SOURCES.md by a short name, cut and cleaned. clip(name, cut=(from, to), fade=(in, out), low=, high=, rate=) -> mono, or stereo for a place."""
import functools, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; LIB = os.environ['ROSE_LIB']
SRC = {  # name: file, from, to, high-pass, low-pass
    'wind': ('nat/aporee_37592_43037.mp3', 5, 122, 160, 7000), 'birds': ('nat/aporee_44034_50101.flac', 2, 122, 1100, 12000), 'thrush': ('nat/aporee_54486_62318.flac', 2, 134, 1300, 11000),
    'stream': ('nat/aporee_65196_75293.flac', 8, 185, 220, 12000), 'bees': ('nat/aporee_30059_34570.mp3', 5, 235, 110, 5000),
    'chime': ('fs/388314.wav', 3.0, 14, 120, 12000), 'tower': ('fs/219048.wav', .3, 2.8, 60, 9000), 'tick': ('fs/337163.wav', 0, 9.3, 80, 11000),
    'wheel': ('fs/244951.wav', 2.2, 12.8, 300, 9000), 'snap': ('fs/82802.wav', .85, 1.25, 90, 12000), 'match': ('fs/423809.wav', .08, 1.0, 200, 11000), 'puff': ('fs/406646.wav', 1.2, 1.6, 150, 9000),
    'laugh': ('fs/399089.wav', .3, 2.8, 180, 7000), 'laugh2': ('fs/425403.wav', .1, 2.2, 180, 7000), 'talk': ('fs/260122.wav', 3, 20, 160, 5000),
    'drop': ('fs/386440.wav', 1.95, 2.6, 200, 12000), 'drop2': ('fs/386440.wav', 5.4, 6.2, 200, 12000), 'drop3': ('fs/386440.wav', 3.1, 3.8, 200, 12000), 'crown': ('fs/417752.wav', 0, 3, 250, 12000), 'splash': ('fs/391948.wav', .02, .62, 150, 12000), 'fish': ('fs/391949.wav', .02, .52, 150, 12000),
    'click': ('fs/249931.wav', .6, 1.2, 150, 11000), 'hum': ('fs/413566.wav', .3, 15.7, 45, 1500), 'old': ('fs/414469.wav', 3.19, 3.6, 100, 9000), 'tock': ('fs/414469.wav', 3.67, 4.1, 100, 9000),  # The Last Guest
    'push': ('fs/188204.wav', 0, 26, 90, 8000), 'chair': ('fs/159645.wav', 0, 6.7, 150, 8000), 'board': ('fs/248258.wav', 0, 2.6, 80, 6000), 'drag': ('fs/14186.wav', 0, 3.4, 200, 10000), 'sing': ('fs/27702.wav', 0, 3.4, 300, 9000), 'squeak': ('fs/148949.wav', .4, 3.2, 500, 12000),
    'roll': ('fs/235605.wav', 1.0, 4.1, 120, 8000), 'in1': ('fs/333564.wav', .05, 1.35, 250, 9000), 'in2': ('fs/65621.wav', .1, .85, 250, 9000), 'in3': ('fs/363631.wav', 0, .62, 250, 9000),
    'leaf': ('fs/353953.wav', .1, 9.5, 500, 9000), 'hand': ('fs/431627.wav', 0, 26, 250, 11000), 'touch': ('fs/316584.wav', 0, 1.2, 250, 11000), 'dive': ('fs/391966.wav', .1, 1.9, 200, 12000),  # the painted film 2
    'wing': ('fs/409643.wav', .1, .28, 250, 8000), 'cloth': ('fs/382654.wav', 6.6, 9.4, 160, 4500)}


@functools.lru_cache(None)
def raw(name):
    f, a, b, hp, lp = SRC[name]; o = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-to', str(b), '-i', f'{LIB}/{f}', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(o, '<f4').astype(float).reshape(-1, 2).T; x = sosfilt(butter(4, [hp, lp], 'band', fs=SR, output='sos'), x)
    return x


def clip(name, cut=None, fade=None, low=None, high=None, rate=1.):
    x = raw(name).copy(); wide = x.shape[1] > 11.5 * SR and name not in ('talk', 'push', 'hum')
    if cut: x = x[:, int(cut[0] * SR):int(cut[1] * SR)]
    if not wide: x = x.mean(0, keepdims=True)
    if low: x = sosfilt(butter(2, low, 'low', fs=SR, output='sos'), x)
    if high: x = sosfilt(butter(2, high, 'high', fs=SR, output='sos'), x)
    if rate != 1: q = np.arange(int(x.shape[1] / rate)) * rate; x = np.stack([np.interp(q, np.arange(x.shape[1]), c) for c in x])
    if x.shape[1] > 2 * SR: n = int(.4 * SR); c = np.cumsum(np.insert((x ** 2).mean(0), 0, 0)); r = np.sqrt(np.percentile((c[n:] - c[:-n])[::200] / n, 80)); x = np.clip(x / r * .16, -1, 1) if wide else np.tanh(x / r * .2 / .6) * .6
    else: x = x / np.abs(x).max() * .8
    a, b = fade or (.003, min(.12, x.shape[1] / SR / 3)); u = np.arange(x.shape[1]) / SR; x = x * np.clip(u / a, 0, 1) * np.clip((u[-1] - u) / b, 0, 1) ** 1.5
    return x if wide else x[0]


def struck(name, **k):  # a recording that begins with its blow: the quiet before it cut off
    f = k.pop('fade', (.002, .3)); x = clip(name, fade=(.001, f[1]), **k); i = max(0, int(np.argmax(np.abs(x) > .3 * np.abs(x).max())) - int(.006 * SR)); x = x[i:].copy(); w = int(.004 * SR); x[:w] *= np.linspace(0, 1, w); return x
