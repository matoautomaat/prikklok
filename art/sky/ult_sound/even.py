"""The last step of the seven films 37, 40, 53, 57, 58, 59 and 61: as loud as all other films (-16 LUFS over the whole track, highest top under -1.5 dB, both measured in the finished mp3).
One gain over the whole film, so nothing in the balance changes; only a top that would still be too high is held back."""
import os, re, subprocess
import numpy as np


def measure(f):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], capture_output=True, text=True).stderr.rsplit('Summary', 1)[1]
    return float(re.search(r'I:\s+(\S+)', e)[1]), float(re.search(r'Peak:\s+(\S+)', e)[1])


def even(x, mp3, options=(), hz=48000, I=-16., top=-1.65):
    """x: samples (n, 2). Writes the mp3 and gives back the samples as they went in"""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    os.makedirs(os.path.dirname(os.path.abspath(mp3)), exist_ok=True); g = 0.; ceil = None
    for _ in range(9):
        y = x * 10 ** (g / 20)
        if ceil is not None: need = np.minimum(1, 10 ** (ceil / 20) / np.maximum(np.abs(y).max(1), 1e-9)); k = int(.004 * hz); y = y * uniform_filter1d(minimum_filter1d(need, 2 * k + 1), k)[:, None]
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(hz), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-map_metadata', '-1', *options, mp3], input=y.astype(np.float32).tobytes(), check=True)
        loud, peak = measure(mp3); d = I - loud
        if abs(d) < .15 and peak <= top + .05: break
        g += d
        if abs(d) < .3 and peak > top + .05: ceil = (20 * np.log10(np.abs(y).max()) if ceil is None else ceil) - (peak - top) - .05
    print(f'{os.path.basename(mp3)}: {loud} LUFS, highest top {peak} dBTP, gain {g:+.1f} dB' + (f', tops held at {ceil:.1f} dB' if ceil is not None else '')); return y
