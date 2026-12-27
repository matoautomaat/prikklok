"""Does her mouth move with the song? Measures a finished clip: the dark of her open mouth in every picture against the loudness of the voice in the sound of that same clip.
    python3 art/sky/rose_her/lips.py clip.mp4 61.6 [x0,y0,x1,y1]     61.6: the second of the song at which the clip begins; the box round her mouth as parts of the picture, over the whole clip
Prints per picture: second, voice in dB, how far the mouth is open in the picture and in words.js (0..9), and at the end how many pictures the mouth comes too early (-) or too late (+)."""
import re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import label
from scipy.signal import butter, sosfiltfilt
ROOT = Path(__file__).resolve().parents[3]; R, FPS = 16000, 24


def run(*a): return subprocess.run(['ffmpeg', '-v', 'error', *a], capture_output=True, check=True).stdout


def voice(clip, n):  # the voice stands in the middle of the sound, most of the orchestra at the sides
    x = np.frombuffer(run('-i', clip, '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'), np.float32).reshape(-1, 2); f = butter(4, [300, 3400], 'band', fs=R, output='sos'); m, s = sosfiltfilt(f, x.sum(1) / 2), sosfiltfilt(f, (x[:, 0] - x[:, 1]) / 2); o = []
    for i in range(n): c = int((i + .5) / FPS * R); q = slice(max(0, c - 600), c + 600); o.append(10 * np.log10(max((m[q] ** 2).mean() - (s[q] ** 2).mean(), 1e-6)))
    return np.array(o)


def pictures(clip, box, w=960, h=444):
    v = np.frombuffer(run('-i', clip, '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'), np.uint8).reshape(-1, h, w, 3).astype(np.float32); x0, y0, x1, y1 = (int(b * (w, h)[i % 2]) for i, b in enumerate(box)); q = v[:, y0:y1, x0:x1]
    r, g, b = q[..., 0], q[..., 1], q[..., 2]; k = np.clip((165 - g) / 80, 0, 1) * (r > b * 1.05) * (r > g * 1.25); o = []  # inside her mouth it is dark and red
    for i in k:  # her collar is dark and red too: only spots that do not touch the edge of the box
        l, n = label(i > .45); edge = set(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]])); o.append(max([i[l == j].sum() for j in range(1, n + 1) if j not in edge], default=0))
    return len(v), np.array(o)


def best(a, b, most=8):  # the shift of b, in pictures, that fits a best
    c = []
    for k in range(-most, most + 1): i, j = max(0, -k), max(0, k); n = len(a) - abs(k); c.append(np.corrcoef(a[i:i + n], b[j:j + n])[0, 1])
    k = int(np.argmax(c)); return k - most, c[k], c[most]


if __name__ == '__main__':
    clip, t0 = sys.argv[1], float(sys.argv[2]); box = [float(q) for q in sys.argv[3].split(',')] if len(sys.argv) > 3 else (.46, .35, .58, .47); n, dark = pictures(clip, box); L = voice(clip, n); t = t0 + np.arange(n) / FPS
    M = re.search(r"const M = '(\d+)'", (ROOT / 'web/sky/echo/rose/words.js').read_text())[1]; want = np.interp(t, np.arange(len(M)) / 10, [int(c) for c in M]); d = 9 * (dark - np.percentile(dark, 2)) / max(1, np.percentile(dark, 98) - np.percentile(dark, 2))
    if '-q' not in sys.argv: print('\n'.join(f'{a:.2f}  voice {b:6.1f} dB  seen {c:4.1f}  words.js {e:3.1f}' for a, b, c, e in zip(t, L, d, want)))
    for name, a, b in (('picture against words.js', want, d), ('picture against the voice', L, d), ('words.js against the voice', L, want)): k, c, now = best(a, b); print(f'{name}: best fit {c:.2f} at {k:+d} pictures, as it is {now:.2f}')
