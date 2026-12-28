"""What a machine can say of a track that nobody has heard: does every blow lie on its cue, how loud is it there, and what does it look like.   ULT_WORK=... python3 check.py <id> <name in docs/spells> [least weight, 3]
The start of a blow: the steepest rise of the sound (5 ms steps; less than 5 dB is no blow but something that grows) within 0.12 s of the cue (or halfway to the next one), in the finished mp3. Writes <docs/spells/name>/sound.jpg."""
import sys
from nature_kit import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import spectrogram
id, name = sys.argv[1:3]; least = int(sys.argv[3]) if len(sys.argv) > 3 else 3; C = Cues(name); mp3 = f'{OUT}/f{id}.mp3'
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float); m = x.mean(1)
h = 240; e = 20 * np.log10(np.sqrt((filt(x, 60) ** 2).mean(1)[:len(x) // h * h].reshape(-1, h).mean(1)) + 1e-5); up = np.array([e[i:i + 4].mean() - e[max(0, i - 8):max(1, i)].mean() for i in range(len(e))])
at = lambda t: 20 * np.log10(np.sqrt((x[int(t * SR):int((t + .15) * SR)] ** 2).mean()) + 1e-6)
a = lufs(mp3); print(f'{id}: {len(x) / SR:.2f} s of {C.long:.2f}   {a["I"]} LUFS   top {a["peak"]} dBTP   samples at the edge: {int((np.abs(x) > .985).sum())}')
print('   cue  sound   ms   rise  level  what'); worst = 0
for t, w, what in C.all:
    if w < least or t > C.long - .2: continue
    if 'stop' in what: i = int(t * 200); print(f'{t:6.2f}  it stops: {e[i - 40:i].mean():.0f} dB before, {e[i + 8:i + 28].mean():.0f} dB after  {what[:60]}'); continue
    i = int(round(t * 200)); r = min([24] + [int(abs(t - u) * 100) for u, v, _ in C.all if u != t and v >= least]); l = range(max(0, i - r), min(len(up), i + r + 1)); k = max(l, key=lambda j: up[j]); d = (k - t * 200) * 5; soft = up[k] < 5; ok = soft or abs(d) <= 60; worst += not ok
    print(f'{t:6.2f} {k / 200:6.2f} {d:5.0f} {up[k]:5.1f} {at(k / 200):6.1f}  {"(grows, no blow) " if soft else "" if ok else "?? "}{what[:70]}')
print('not on their cue:', worst); fig, (p, q) = plt.subplots(2, 1, figsize=(15, 6.4), sharex=True, height_ratios=(3, 1)); F, U, Z = spectrogram(m, SR, nperseg=2048, noverlap=1792); k = (F > 30) & (F < 16000); Z = 10 * np.log10(Z[k] + 1e-12)
p.pcolormesh(U, F[k], Z, vmin=Z.max() - 75, vmax=Z.max(), cmap='magma', shading='auto', rasterized=True); p.set_yscale('log'); p.set_ylabel('Hz'); p.set_title(f'{id} {name}   {a["I"]} LUFS, top {a["peak"]} dBTP'); y = curve(mp3); q.plot([v[0] for v in y], [v[1] for v in y], lw=1.2); q.plot(np.arange(len(e)) * .005, e, lw=.4, alpha=.6); q.set_ylim(-60, 0); q.set_ylabel('dB'); q.set_xlim(0, C.long)
for t, w, what in C.all:
    for z in (p, q): z.axvline(t, color='#5cf' if w < 4 else '#5f8', lw=.4 + .25 * w, alpha=.75)
    if w >= 3: q.text(t, -58, what[:26], rotation=90, fontsize=6, va='bottom')
plt.tight_layout(); plt.savefig(f'{DOCS}{name}/sound.jpg', dpi=72, pil_kwargs={'quality': 80})
