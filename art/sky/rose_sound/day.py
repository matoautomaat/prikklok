"""The day the forest is awake: the quiet music (90 s, 48 bars of 1.875 s, in the key the film ends in) and four recordings that go round: birds, water, wind, bees.
Every loop has a bit of its own end before it and of its own beginning after it (PAD s), so what a decoder adds is never heard.   ROSE_LIB=... python3 art/sky/rose_sound/day.py [folder for wavs]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orchestra import *; from theme import *; from nature import clip
BAR, BEAT, PAD, K = 1.875, .625, .25, 62; out = sys.argv[1] if len(sys.argv) > 1 else None; os.makedirs('web/sky/assets/rose', exist_ok=True)

def loop(x, name, lufs, kbps, rate):
    x = loud(x, lufs, .9); n = int(PAD * SR); x = np.concatenate([x[:, -n:], x, x[:, :n]], 1)
    if out: sf.write(f'{out}/{name}.wav', x.T, SR)
    pack(x, f'web/sky/assets/rose/{name}.mp3', kbps, rate)

def music():
    O = Orchestra(48 * BAR, True); at = lambda bar, beat=0: bar * BAR + beat * BEAT; J = lambda s=.012: float(rng.normal(0, s))
    def sing(who, tune, bar, key, vol, pan=0., att=.09, rel=.4, wet=.5):
        for i, line in enumerate(tune):
            for b, d, n in line: O.play(who, key + n, at(bar + i, b) + J() - att * .4, d * BEAT + .05, vol * (1 if b == 0 else .88), pan, wet, att, rel)
    def box(tune, bar, key, vol):
        for i, line in enumerate(tune):
            for b, d, n in line: O.box(key + n, at(bar + i, b) + J(.006), vol * (1 if b == 0 else .8), .15, .6)
    def harp(ch, bar, vol):
        for i, (r, up) in enumerate(ch):
            O.play('Harp', K - 12 + r, at(bar + i) + J(), 3, vol, -.3, .4, rel=1.2); O.play('Harp', K + up[0], at(bar + i, 1) + J(), 1.8, vol * .55, -.25, .4, rel=.9); O.play('Harp', K + up[1], at(bar + i, 1.5) + J(), 1.5, vol * .42, -.2, .4, rel=.9); O.play('Harp', K + up[2], at(bar + i, 2) + J(), 1.5, vol * .5, -.15, .4, rel=.9)
    def pad(ch, bar, vol):
        for i, (r, up) in enumerate(ch):
            q = dict(att=.5, rel=.8, wet=.55, swell=(.7, 1, .75)); O.play('CelloEnsSusVib-Quiet', K - 12 + r, at(bar + i) - .2, BAR + .1, vol, .3, **q)
            for n, p in zip(up, (.15, 0, -.2)): O.play('ViolaEnsSusVib-Quiet', K + n - (12 if n > 9 else 0), at(bar + i) - .2, BAR + .1, vol * .6, p, **q)
    harp(CA, 0, .20); box(A, 0, K + 12, .12); pad(CA, 0, .035)
    harp(CB, 8, .20); sing('FluteSusVib', B, 8, K, .15, .2); pad(CB, 8, .05)
    walk = [C, Em, F, C, Dm, Am, F, G7]; harp(walk, 16, .17); pad(walk, 16, .06)  # nobody sings: room for the birds
    for b, n in ((17, 16), (17.67, 19), (19, 12), (21, 9), (21.67, 12), (23, 14)): O.box(K + 12 + n, b * BAR, .07, .2, .8)
    harp(CA, 24, .19); sing('SViolinVib-Quiet', A, 24, K, .15, -.2, .14); pad(CA, 24, .065); sing('ClarinetSus', [[(0, 3, u[0])] for _, u in CA], 24, K, .055, .3, .3)
    harp(CB, 32, .20); sing('OboeSusVib', B[:4], 32, K, .12, .25); sing('SViolinVib-Quiet', B[4:], 36, K, .15, -.2, .14); pad(CB, 32, .07)
    harp(walk[:6] + [G, G7], 40, .16); pad(walk[:6] + [G, G7], 40, .045)
    for i, (n, b) in enumerate(((16, 40), (4, 40.67), (9, 41), (0, 41.67), (16, 42), (14, 44), (7, 45), (11, 46.5))): O.box(K + 12 + n, b * BAR, .10, .1, .8)
    loop(filt(O.mix(3.2, 4200), 'high', 40), 'day', -21, 80, 32000)

def place(name, a, sec, lufs, kbps, rate=32000, over=2.5, extra=None):  # the last seconds melt into the first
    x = clip(name, cut=(a, a + sec + over), fade=(.001, .001)); n, k = int(sec * SR), int(over * SR); u = np.linspace(0, np.pi / 2, k); y = x[:, :n].copy(); y[:, :k] = y[:, :k] * np.sin(u) + x[:, n:n + k] * np.cos(u)
    if extra is not None: y += extra(n)
    loop(y, name, lufs, kbps, rate)
def thrush(n):  # the song thrush sings over the others, not all the time
    y = np.zeros((2, n))
    for t, a, d, p, v in ((3, 5.2, 4.4, .5, .22), (13, 33.5, 5, .35, .2), (24, 62, 4, .6, .18)):
        c = clip('thrush', cut=(a, a + d), fade=(.4, .8)).mean(0); i = int(t * SR) + np.arange(len(c)); y[0, i] += c * v * (1 - p); y[1, i] += c * v * (1 + p) * .8
    return y
if __name__ == '__main__':
    music(); place('birds', 12, 34, -25, 64, 32000, 3, thrush); place('stream', 40, 14, -25, 56); place('wind', 30, 22, -27, 48, 24000, 4); place('bees', 40, 12, -27, 40, 22050)
