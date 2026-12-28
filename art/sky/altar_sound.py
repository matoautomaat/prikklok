"""The sound of film 65, Altar of Still Water: one track from second 0, made of real recordings only.
    python3 art/sky/altar_sound.py <folder with the recordings> <out.wav>
All recordings: BigSoundBank.com, Joseph Sardin, CC0 1.0 (https://bigsoundbank.com/licenses.html). The files are https://bigsoundbank.com/UPLOAD/mp3/<number>.mp3 , saved as b<number>.mp3:
    0135 church bell · 1110 bronze bowl, struck · 2553 bowl, struck · 1384 drops of water · 0580 a tombstone is opened · 0128 sword through the air · 2574 knife blade · 1341 petrol catches fire · 0987 big fire · 0218 heart
Times: T65 in web/sky/combat/finale_65.js. Nothing sounds between the freezing and the cut, and in the second before it falls apart: that is meant."""
import subprocess, sys, wave
import numpy as np
SR, LONG = 44100, 27.2
src, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(63)
def load(n, a=0, b=None):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/b{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float); return x[int(a * SR):None if b is None else int(b * SR)]
def norm(x, p=1.): return x / (np.abs(x).max() + 1e-9) * p
def slow(x, k): return np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x)          # k .5: twice as long, an octave down
def edge(x, a=.004, b=.05):
    x = x.copy(); n, m = max(1, int(a * SR)), max(1, int(b * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def band(x, lo=0, hi=22050, soft=.25):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-3; g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / f) ** 4)
    if hi < 22050: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(F * g, len(x))
def lift(x, at=300, much=1.):                                                                    # more of what a phone can play: the low end down, the crackle up
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * (np.clip(f, 40, 5000) / at) ** much, len(x))
def onset(x, level=.25): return max(0, int(np.argmax(np.abs(x) > level * np.abs(x).max())) - int(.004 * SR))
def swell(x, pts): return x * np.interp(np.arange(len(x)) / SR, *zip(*pts))
def grown(x, sec, over=.6):                                                                    # longer than the recording: pieces of it laid over one another
    n, m = int(sec * SR), int(over * SR); y = np.zeros(n + len(x)); step = len(x) - m; w = np.ones(len(x)); w[:m] = np.sqrt(np.linspace(0, 1, m)); w[-m:] = np.sqrt(np.linspace(1, 0, m)); i = 0
    while i < n: y[i:i + len(x)] += x * w; i += step
    return y[:n]
N = int(LONG * SR); dry, wet = np.zeros((N, 2)), np.zeros((N, 2))
def put(x, t, g=1., pan=0., send=.3):
    i = int(t * SR); x = x[:max(0, N - i)]; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); s = np.stack([x * l, x * r], 1) * g; dry[i:i + len(x)] += s; wet[i:i + len(x)] += s * send

CLOSE, SIGN, MEET, VOID, DROP, HERE, CANDLES, EYES, FACE, STILL, FRONT, LINE, SLIDE, HE, SNAP, WALL, SINK, BACK = 2.3, 4.5, 5.5, 6.6, 7.5, 9.4, 11.9, 13.75, 16.2, 17.2, 17.7, 18.1, 19.2, 20.9, 21.75, 22.35, 25.1, 26.0
# the bell: the last stroke of the church bell (it rings out by itself), an octave and a bit lower, and in it the long clean tail of the bronze bowl
stroke = load('0135', 9.9); stroke = stroke[onset(stroke):]; bowl = load('1110'); bowl = bowl[onset(bowl):]
def bell(k, bright=5200):
    a, b, c = norm(slow(stroke, k)), norm(slow(bowl, k * .52)), norm(slow(bowl, k * .345)); n = max(len(a), len(b), len(c)); y = np.zeros(n); y[:len(a)] += edge(a, .002, 2.5); y[:len(b)] += .34 * edge(b, .03, 3); y[:len(c)] += .30 * edge(c, .08, 3); return norm(band(y, 38, bright))
# 0 .. the hands: the loud world: fire and wind, taken away bit by bit
fire = load('0987'); catch0 = load('1341'); loud = np.tanh(norm(band(grown(fire[int(2 * SR):int(20 * SR)], 7), 150, 5200)) * 5) + .5 * np.tanh(norm(band(grown(slow(catch0[int(4 * SR):int(20 * SR)], .8), 7), 110, 1800)) * 4); put(swell(np.tanh(norm(lift(loud)) * 5), [(0, 0), (.25, .55), (CLOSE, .5), (SIGN, .22), (MEET, .06), (MEET + .25, 0), (7, 0)]), 0, .62, 0, .1)
stone = load('0580'); rumble = band(slow(stone[:int(6 * SR)], .42), 25, 260); put(edge(norm(rumble)[:int(5.6 * SR)], .8, .5), 0, .10, 0, .1)
# the hands meet: a soft clap of cloth and skin, made of the air of a blade, and a low breath
air = load('0128'); put(edge(norm(band(slow(air, .45), 80, 1500)), .05, .2), SIGN + .35, .13, -.3, .3); put(edge(norm(band(slow(air, .4), 80, 1300)), .05, .2), SIGN + .5, .13, .3, .3)
heart = load('0218'); hb = heart[onset(heart, .5):][:int(.42 * SR)]; thump = edge(norm(np.tanh(norm(slow(hb, .8)) * 3)), .003, .12); put(thump, MEET, .42, 0, .5)
low = edge(norm(slow(bowl, .22))[:int(3.2 * SR)], .5, 1.6); put(low, MEET + .02, .12, 0, .5)
# one drop, one bell. After the bell nothing for a while
drops = load('1384'); hit = drops[onset(drops, .5):][:int(.45 * SR)]; put(edge(norm(hit), .001, .2), DROP, .62, 0, 1.3); put(edge(norm(slow(hit, .5)), .001, .3), DROP + .01, .22, 0, 1.2)
B = bell(.50); put(B, DROP + .24, .92, 0, .55)
# the altar comes: stone upon stone far below, candles that catch, a small bell for every roof
st = edge(norm(band(slow(stone[int(6 * SR):int(12 * SR)], .5), 30, 900)), .6, 1.2); put(st[:int(4.2 * SR)], HERE + .6, .10, -.2, .6); put(edge(norm(band(slow(stone[int(12.2 * SR):int(16 * SR)], .55), 30, 1500)), .2, .8), CANDLES - .1, .24, 0, .6)
catch = load('1341'); poof = edge(norm(band(catch[onset(catch, .3):][:int(.55 * SR)], 120, 5000)), .004, .35)
for i in range(13): u = i / 12; put(slow(poof, 1.5 + .5 * u + .1 * rng.random()), CANDLES + .2 + 1.4 * u, .055 + .02 * rng.random(), (-1) ** i * (.7 - .4 * u), .7)
b2 = load('2553'); b2 = b2[onset(b2):]
for i in range(5): put(edge(norm(slow(b2, .62 + .17 * i)), .002, 1.) [:int(3.4 * SR)], CANDLES + .4 + .3 * i, .055, (-1) ** i * .5, .8)
# the eyes: in the water, then above
gaze = edge(norm(slow(bowl, .17))[:int(3 * SR)], .25, 1.6); put(gaze, EYES, .20, 0, .6); put(edge(norm(slow(bowl, .255))[:int(2.6 * SR)], .15, 1.4), EYES + .4, .24, 0, .6); put(edge(norm(band(slow(stone[int(18.5 * SR):int(20 * SR)], .6), 30, 1200)), .05, .5), EYES + .4, .22, 0, .5)
# fear: it trembles, two beats of a heart, and then none
trem = band(slow(stone[int(1 * SR):int(4 * SR)], .7), 40, 420); tt = np.arange(len(trem)) / SR; put(swell(norm(trem) * (.6 + .4 * np.sin(tt * 63)), [(0, 0), (.9, .7), (3.1, 1), (3.34, 0), (9, 0)]), EYES + .1, .17, 0, .2); put(thump, FACE + .1, .8, 0, .15); put(thump, FACE + .62, .62, 0, .15)
# the bell and everything else is gone the moment it stands still
gate = np.interp(np.arange(N) / SR, [0, STILL - .12, STILL + .02, LONG], [1, 1, 0, 0])
dry *= gate[:, None]; wetgate = np.interp(np.arange(N) / SR, [0, STILL - .1, STILL + .12, LONG], [1, 1, 0, 0])
D1, W1 = dry.copy(), wet * gate[:, None]; dry[:], wet[:] = 0, 0
# the cut: the air, and one high thin tone. It stops; one second of nothing
put(edge(norm(band(slow(air, 1.15), 900)), .002, .1), LINE - .01, .5, .1, .15); tone = norm(band(slow(b2, 2.6), 1500)); put(swell(tone, [(0, 0), (.006, 1), (.12, .5), (.38, 0), (9, 0)]), LINE + .03, .4, .2, .15); knife = load('2574'); put(edge(norm(band(knife[onset(knife, .3):][:int(.4 * SR)], 1500)), .002, .3), LINE + .02, .10, -.2, .1)
# it slides apart: glass and stone; he goes past
sl = edge(norm(band(slow(stone[int(8 * SR):int(11 * SR)], .8), 45, 3800)), .03, 1.0); put(sl[:int(2.3 * SR)], SLIDE, .40, 0, .45); put(edge(norm(band(slow(stone[int(18.6 * SR):int(20.5 * SR)], .5), 25, 300)), .01, 1.), SLIDE + .05, .42, 0, .3)
for i in range(9): put(edge(norm(slow(b2, 2.1 + 1.6 * rng.random())), .001, .4)[:int(.9 * SR)], SLIDE + .1 + 1.5 * rng.random(), .045, rng.uniform(-.8, .8), .6)
# two fingers, and the fire: a breath in, the low blow, the big warm fire
snap = load('1384'); sn = edge(norm(band(knife[onset(knife, .3):][:int(.05 * SR)], 900, 7000)), .0005, .035); put(sn, SNAP, .75, -.2, .7); put(edge(norm(poof), .002, .2), SNAP + .08, .20, 0, .4)
whoosh = catch[onset(catch, .3):][:int(2.6 * SR)]; put(edge(norm(band(slow(whoosh, .5), 28, 2600)), .15, 2.), SNAP + .3, .42, 0, .3); put(edge(norm(band(slow(whoosh, .33), 25, 700)), .02, 2.), WALL, .42, 0, .3); put(edge(norm(band(slow(whoosh, .8), 60, 6000)), .004, 1.4), WALL, .6, 0, .3)
body = norm(np.tanh(norm(band(grown(slow(catch[int(4 * SR):int(24 * SR)], .62), 5), 75, 3600)) * 3)); body2 = norm(np.tanh(norm(band(grown(fire[int(1 * SR):int(12 * SR)], 5), 150, 7000)) * 3))
env = [(0, 0), (.5, .5), (1., 1), (SINK - SNAP - .3, .9), (SINK - SNAP + .35, 0), (9, 0)]; body = norm(body + 1.3 * norm(lift(body))); put(swell(body, env), SNAP, .42, -.35, .2); put(swell(np.roll(body, SR), env), SNAP, .42, .35, .2); put(swell(norm(lift(body2, 300, .8)), env), SNAP, .8, .1, .2)
# it sinks. Far away the bell once more, and that is the end
put(edge(norm(band(slow(stone[int(12.2 * SR):int(15 * SR)], .5), 25, 420)), .3, .7)[:int(1.5 * SR)], SINK - .1, .26, 0, .4); put(edge(norm(hit), .001, .2), BACK - .02, .22, 0, 1.4); put(bell(.62, 1500)[:int(3 * SR)], BACK + .12, .13, 0, 1.3)
# the hall: one echo without a shape, dark, four seconds
n = int(4.2 * SR); t = np.arange(n) / SR; ir = np.stack([band(rng.standard_normal(n) * np.exp(-t * 1.55), 90, 3400) for _ in 'lr'], 1); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
def hall(w): m = N + n; return np.stack([np.fft.irfft(np.fft.rfft(w[:, c], m) * np.fft.rfft(ir[:, c], m), m)[:N] for c in (0, 1)], 1)
quiet2 = np.interp(np.arange(N) / SR, [0, LINE + .40, LINE + .5, SLIDE - .012, SLIDE, LONG], [1, 1, 0, 0, 1, 1])
mix = D1 + hall(W1) * .55 * wetgate[:, None] + (dry + hall(wet) * .55) * quiet2[:, None]
mix[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]; mix /= np.abs(mix).max()
# the loudest points down a little, softly and without a click, so that all the rest may be louder on a phone
b_ = SR // 500; pk = np.abs(mix).max(1); pk = np.pad(pk, (0, -len(pk) % b_)).reshape(-1, b_).max(1); need = np.minimum(1, .55 / (pk + 1e-9)); need = np.min([np.roll(need, z) for z in range(-4, 5)], 0); w_ = np.hanning(9)[1:-1]; need = np.minimum(np.convolve(np.pad(need, 3, 'edge'), w_ / w_.sum(), 'valid'), 1)
mix *= np.interp(np.arange(N) / b_ - .5, np.arange(len(need)), need)[:, None]; mix *= .81 / np.abs(mix).max()
with wave.open(out, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix * 32767).astype('<i2').tobytes())
r = lambda a, b: round(float(20 * np.log10(np.sqrt((mix[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-6)), 1)
for name, a, b in [('world', .3, 4), ('hands', 4.5, 5.45), ('before the drop', 6.6, 7.45), ('drop', 7.5, 7.7), ('bell', 7.75, 9.4), ('bell later', 9.4, 11.8), ('candles', 11.9, 13.7), ('eyes', 13.8, 16.1), ('hearts', 16.2, 17), ('still', 17.35, 18.04), ('cut', 18.1, 18.4), ('nothing', 18.62, 19.18), ('apart', 19.2, 20.9), ('fingers', 21.75, 21.9), ('fire', 22.4, 25), ('sinks', 25.2, 25.9), ('end', 26.1, 27)]: print(f'{name:16}{r(a, b):7} dB')
