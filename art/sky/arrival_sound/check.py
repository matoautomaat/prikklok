"""What a person cannot see in a waveform: is every cue heard, also on a phone (only what is above 300 Hz), and is it still at 4.5 s?
Run: python3 check.py     for every piece and cue: when the loudest moment comes after the cue (ms), how loud, and how far it stands above the .25 s before it; the same for a phone. Fails when a title or a boss is not heard."""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make import AT, SR, np, filt, clip_of
bad = []
for id, q in json.load(open(AT + '/cues.json')).items():
    if 'film' in q: q = {**q, 'title': .42, 'pieces': [], 'home': q['film'][-1][1], 'home2': q['end'] - .35, 'bosses': {f'{n} {t}': t for n, t in q['film'] if n != 'title' and n != 'home'}}
    x = clip_of(f'{AT}/{id}.mp3'); print(f'\n{id}  {q["long"]} s')
    ways = [np.sqrt(np.convolve((y ** 2).mean(1), np.ones(960) / 960, 'same') + 1e-12) for y in (x, filt(x, 300, None, 4))]
    cues = [('title', q['title'], 1)] + [(f'piece {i + 1}', t, 0) for i, t in enumerate(q['pieces'])] + [('home', q['home'], 0)] + [(k, t, 1) for k, t in q['bosses'].items()] + [(f'piece {i + 3}', t, 0) for i, t in enumerate(q.get('pieces2', []))] + [('home 2', q['home2'], 0)]
    for n, t, must in cues:
        o = []
        for e in ways: a = e[int((t - .02) * SR):int((t + .55) * SR)]; k = a.argmax(); b = e[int((t - .3) * SR):int((t - .05) * SR)]; o.append((k / SR * 1000 - 20, 20 * np.log10(a[k]), 20 * np.log10(a[k] / np.sqrt((b ** 2).mean()))))
        print(f'  {n:14}{t:6.2f}  ' + '   |  phone '.join(f'{a:4.0f} ms {l:5.0f} dB  +{u:.0f}' for a, l, u in o)); (must and min(o[0][2], o[1][2]) < 5) and bad.append(f'{id} {n}')
    if 'film' in q: continue
    c = [20 * np.log10(e[int(4.46 * SR):int(4.5 * SR)].max() / e[int(1.1 * SR):int(1.5 * SR)].max()) for e in ways]; print(f'  at 4.5 s {c[0]:.0f} dB under the title, phone {c[1]:.0f}'); max(c) > -20 and bad.append(f'{id}: not still at 4.5 s')
print('\nNOT GOOD:' if bad else '\nall heard', bad or ''); sys.exit(bool(bad))
