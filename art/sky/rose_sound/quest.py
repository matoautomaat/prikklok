"""The short sounds of the Hundred-Year Night in one file, and the table of where each stands (web/sky/echo/rose/sound_table.js).   ROSE_LIB=... python3 art/sky/rose_sound/quest.py [out.wav]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orchestra import *; from nature import clip
from scipy.signal import fftconvolve
def hall(x, sec, amount, dark=3000):
    h = filt(rng.standard_normal(int(sec * SR)), 'low', dark) * np.exp(-6.9 * tt(sec) / sec) * np.minimum(1, tt(sec) / .02); h /= np.sqrt((h ** 2).sum()); w = fftconvolve(x, h); y = np.zeros(len(w)); y[:len(x)] = x; return y + amount * w
def end(x, sec, out=.3): x = np.pad(x, (0, max(0, int(sec * SR) - len(x))))[:int(sec * SR)]; u = tt(sec)[:len(x)]; return x * np.clip((sec - u) / out, 0, 1) ** 1.4
def add(*l): y = np.zeros(max(int(t * SR) + len(x) for t, x in l)); [y.__setitem__(slice(int(t * SR), int(t * SR) + len(x)), y[int(t * SR):int(t * SR) + len(x)] + x) for t, x in l]; return y
def string(f, d, bend=0.): u = tt(d); w = 2 * np.pi * np.cumsum(f * (1 + bend * np.exp(-u / .05))) / SR; return sum(np.sin(w * k * (1 + 2e-4 * k * k)) / k ** 1.1 * np.exp(-u * (2.5 + 2.2 * k)) for k in range(1, 14)) * np.minimum(1, u / .001)
def ghost(x, r=1., seed=0): return hall(filt(filt(x, 'high', 260), 'low', 3200), 2.2, 1.1, 2400)  # from another room
w = clip('wheel', cut=(0, 10.4), fade=(.001, .001)); n, k = int(4 * SR), int(.8 * SR); spin = w[int(4.5 * SR):int(4.5 * SR) + n + k].copy(); u = np.linspace(0, np.pi / 2, k); lead = spin[n:] * np.cos(u); spin = spin[:n]; spin[:k] = spin[:k] * np.sin(u) + lead
la, lb, lc = clip('laugh', rate=.94), clip('laugh2', rate=1.08), clip('laugh', cut=(1.1, 2.5), rate=1.22)
ta, tb = clip('talk', cut=(1, 7), rate=.9, fade=(.8, .8)), clip('talk', cut=(8, 14), rate=1.1, fade=(.8, .8))[::-1]  # forwards and backwards at once: nobody's words can be heard
S = {
    'chime': (end(clip('chime', cut=(0, 5.5)), 5, 2.5), .55), 'tower': (end(hall(clip('tower'), 2.5, .35), 4.2, 2), .7), 'tick': (end(clip('tick', cut=(0, .60)), .58, .05), .3), 'tock': (end(clip('tick', cut=(.60, 1.2)), .58, .05), .3),
    'spin': (spin, .3), 'snap': (end(hall(add((0, clip('snap') * .7), (.004, string(233, 1.2, .5) * .22), (.03, string(622, .8, .9) * .10)), 1.2, .3), 1.7), .75),
    'candle': (end(hall(add((0, filt(clip('match'), 'low', 5200) * .6), (.35, sum(g * np.sin(2 * np.pi * f * tt(1.3)) * np.exp(-tt(1.3) / d) for f, g, d in ((1175, .10, .35), (1760, .07, .28), (2349, .04, .2))) * np.minimum(1, tt(1.3) / .05))), 1.1, .25), 1.9, .5), .75), 'puff': (end(clip('puff'), .5, .1), .35),
    'murmur': (end(ghost(add((0, ta), (.3, tb * .8))), 7.6, 1.6), .7), 'laugh': (end(ghost(add((0, la), (.5, lb * .8))), 4.2, 1.4), .45), 'giggle': (end(ghost(lc), 2.6, 1), .35),
    'drop': (end(hall(add((0, clip('drop')), (.004, np.sin(2 * np.pi * 1319 * tt(1.6)) * np.exp(-tt(1.6) / .4) * .12)), 1.6, .4, 6000), 2.2, 1), .5),
    'crown': (end(hall(add((0, clip('crown', cut=(0, 1.6)) * .8), (.02, clip('drop2') * .5), (.32, clip('drop3') * .3), (.0, sum(g * np.sin(2 * np.pi * f * tt(2)) * np.exp(-tt(2) / .5) for f, g in ((1319, .10), (1976, .06), (2637, .04))))), 1.8, .35, 6000), 2.6, 1.2), .6),
    'needle': (end(hall(add((0, clip('snap', cut=(0, .12)) * .25), (.002, string(2794, .5, .15) * .22), (.05, string(196, 1.1, .3) * .10)), 1.4, .4), 1.6, .7), .5),  # a small prick, and the thread that hums after it
    'bud': (end(hall(add(*[(.07 * i, sum(g * np.sin(2 * np.pi * f * r * tt(1.2)) * np.exp(-tt(1.2) / d) for r, g, d in ((1, .2, .4), (3.93, .05, .1))) * np.minimum(1, tt(1.2) / .003)) for i, f in enumerate((587, 740, 880, 1175, 1480))]), 1.6, .5), 2.2, 1), .45),  # five notes of the music box, up: a bud opens
    'splash': (end(hall(add((0, clip('splash')), (.03, clip('drop') * .4)), 1.2, .25, 6000), 1.6, .7), .55)}
if __name__ == '__main__':
    x, t, T = [], .1, {}; x.append(np.zeros(int(.1 * SR)))
    for name, (y, g) in S.items(): y = y / np.abs(y).max() * g; T[name] = [round(t, 3), round(len(y) / SR, 3)]; x += [y, np.zeros(int(.12 * SR))]; t += len(y) / SR + int(.12 * SR) / SR
    x = np.concatenate(x); os.makedirs('web/sky/echo/rose', exist_ok=True); pack(np.stack([x]), 'web/sky/assets/rose/quest.mp3', 64, 32000)
    if len(sys.argv) > 1: sf.write(sys.argv[1], x, SR)
    open('web/sky/echo/rose/sound_table.js', 'w').write('// Written by art/sky/rose_sound/quest.py, not by hand: where each sound begins in assets/rose/quest.mp3 and how long it is, in seconds.\nexport const AT = {\n' + ''.join(f"  {k}: {v},\n" for k, v in T.items()) + '};\n')
