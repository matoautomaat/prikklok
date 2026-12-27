"""The music and the sounds of the film in which the forest wakes: 75.0 s, 60 bars of 1.25 s. The clock is web/sky/echo/rose/cues.js.
   From the repository: ROSE_LIB=/path python3 art/sky/rose_sound/waltz.py [out.wav]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orchestra import *; from theme import *; from nature import clip
END, BAR, BEAT, PAD = 75., 1.25, 1.25 / 3, .2
O = Orchestra(END + PAD + 3); at = lambda bar, beat=0: PAD + bar * BAR + beat * BEAT; J = lambda s=.008: float(rng.normal(0, s))
K0, K1 = 60, 62  # the colour comes in C, the sun in D
VQ, VL, AQ, AL, CQ, CL = 'ViolinEnsSusVib-Quiet', 'ViolinEnsSusVib', 'ViolaEnsSusVib-Quiet', 'ViolaEnsSusVib', 'CelloEnsSusVib-Quiet', 'CelloEnsSusVib'

def sing(who, tune, bar, key, vol, pan=0., att=.05, rel=.22, over=.06, wet=.35, hard=None, rise=0):
    for i, line in enumerate(tune):
        for b, d, n in line: O.play(who, key + n, at(bar + i, b) + J() - att * .45, d * BEAT + over, vol * (1.08 if b == 0 else .94) * (1 + rise * i / len(tune)), pan, wet, att, rel, hard)
def box(tune, bar, key, vol, pan=.12):
    for i, line in enumerate(tune):
        for b, d, n in line: O.box(key + n, at(bar + i, b) + J(.004), .36 * vol * (1 if b == 0 else .8), pan)
def harp(ch, bar, key, vol, roll=True):  # one up, and down again
    for i, (r, up) in enumerate(ch):
        O.play('Harp', key - 12 + r, at(bar + i), 2.2, vol, -.35, .35, rel=.8)
        for j, n in enumerate((up[0], up[1], up[2], up[1] + 12, up[2])[:5 if roll else 3]): O.play('Harp', key + n, at(bar + i, .5 + j * .5) + J(), 1.1, vol * (.62 - .04 * j), -.3, .35, rel=.6)
def oom(ch, bar, key, vol, low='ContrabassPizz', hi=('ViolaEnsPizz', 'ViolinEnsPizz')):  # one - two three; the two a little early, as it is danced
    for i, (r, up) in enumerate(ch):
        m = key - 24 + r; m += 12 if m < 28 else 0; O.play(low, m, at(bar + i) + J(), 1.1, vol * 1.25, .3, .25); O.play('CelloEnsPizz', m + 12, at(bar + i) + J(), .9, vol * .6, .25, .25)
        for b, e in ((1, -.022), (2, 0)):
            for n, w, p in ((up[0], hi[0], .15), (up[1], hi[0], .1), (up[2], hi[1], -.2)): O.play(w, key + n, at(bar + i, b) + e + J(), .5, vol * (.62 if b == 1 else .5), p, .3)
def pad(ch, bar, key, vol, loud_=False, swell=(.8, 1, .85), high=False):
    for i, (r, up) in enumerate(ch):
        t = at(bar + i) - .06; q = dict(att=.16, rel=.3, wet=.4, swell=swell); O.play(CL if loud_ else CQ, key - 12 + r if key - 12 + r > 36 else key + r, t, BAR + .06, vol, .28, **q)
        for n, p in zip(up, (.12, .05, -.15)): O.play(AL if loud_ else AQ, key + n - (12 if n > 9 else 0), t, BAR + .05, vol * .62, p, **q)
        if high: O.play(VL if loud_ else VQ, key + up[1] + 12, t, BAR + .05, vol * .4, -.3, **q)
def gliss(t, lo, hi, sec, vol, key, down=False):
    s = [m for m in range(lo, hi + 1) if (m - key) % 12 in (0, 2, 4, 7, 9)]; s = s[::-1] if down else s
    for i, m in enumerate(s): O.play('Harp', m, t + sec * (i / len(s)) ** .9, 1.2, vol * (.5 + .5 * i / len(s)), -.35 + .5 * i / len(s), .45, rel=.7)
def nat(name, t, vol, pan=0., **k): x = clip(name, **k); O.put(x, PAD + t, vol, pan, .12)

# ---- 0: a dead leaf on black water. 3.75: the drop lets go: ONE tone. 7.50: it touches
nat('wind', 0, .17, cut=(28, 42), fade=(1.6, 5), low=1500)
O.box(K0 + 28, at(3), .20, 0, .9); O.play('Glockenspiel', K0 + 16, at(3), 3.2, .05, 0, .9, rel=1.2)
O.play('SViolinVib-Quiet', K0 + 28, at(3) + .5, 3.2, .035, -.1, .9, 2.2, .35, swell=(.2, .6, 1))
O.one('suscymb1-cresc-short', at(6) - 1.35, .05, .1, .5, cut=1.6)
nat('drop', 7.5, .40); nat('crown', 7.5, .24); nat('crown', 7.62, .11, .4, rate=1.35)
O.play('ContrabassPizz', K0 - 24, at(6), 2, .34, 0, .5, rel=1); O.play('Harp', K0 - 12, at(6), 3, .34, -.2, .5, rel=1)
gliss(at(6) + .05, 72, 100, 1.1, .12, K0); O.one('belltree_stroke1', at(6) + .05, .05, .2, .6, cut=2.5, rel=1.5)
# ---- 7.50 the music box begins; 17.50 the harp comes under it
box(A, 6, K0 + 12, .42); pad(CA[4:], 10, K0, .035)
nat('fish', 11.9, .13, .3); nat('wind', 14.9, .34, cut=(60, 63.6), fade=(1.1, 2.0), high=420)
box(B[:6], 14, K0 + 12, .34); harp(CB[:6], 14, K0, .30); pad(CB[:6], 14, K0, .055)
for i, (t, p) in enumerate(((21.8, -.25), (22.9, .3), (25., 0))): gliss(PAD + t, 76, 96, .55, .13 + .03 * i, K0); O.one('triangle3-hit_v1', PAD + t, .02, p, .5, cut=1.6, rel=1)
# ---- 25.00 the second rose; 27.50 bark and moss: flute and soft strings; 32.50 the cloth
box(B[6:], 20, K0 + 12, .30); harp(CB[6:], 20, K0, .32); pad(CB[6:], 20, K0, .07); O.play('FluteSusVib', K0 + 12, at(21), 1.3, .05, .2, .4, .3, .4)
sing('FluteSusVib', A, 22, K0 + 12, .125, .22, .05, .16, .02); harp(CA[:7], 22, K0, .27); pad(CA[:4], 22, K0, .10, high=True); oom(CA[:7], 22, K0, .085)
sing('ClarinetSus', [[(0, 3, 7)], [(0, 3, 4)], [(0, 3, 9)], [(0, 3, 7)], [(0, 3, 5)], [(0, 3, 5)], [(0, 3, 7)]], 22, K0, .055, .3, .15)
pad(CA[4:7], 26, K0, .16, True, (.7, .9, 1), True); sing(VQ, A[4:7], 26, K0, .20, -.3, rise=.8)
nat('cloth', 32.4, .20, -.1, fade=(.8, 1.2)); nat('cloth', 34.4, .20, .2, fade=(.6, 1.6), rate=.8); nat('wind', 32.3, .40, cut=(70, 75.6), fade=(2.4, 2.6), high=300)
pad([(9, (4, 7, 13))], 29, K0, .24, True, (.6, .9, 1.25), True); gliss(at(29), 64, 98, 1.2, .26, K1); O.one('suscymb1-cresc-median', at(30) - 2.62, .13, .1, .4, cut=2.75, rel=.2); O.play('TimpaniRolls', 45, at(29), 1.15, .14, 0, .4, .5, .15, swell=(.3, .7, 1.2))
# ---- 37.50 the first sunbeam: the violins take the tune, in D. 40.00 flowers up the hill. 45.00 life
def full(tune, ch, bar, v, horn=True, top=False):  # everybody: the violins sing, the cellos an octave under them
    sing(VL, tune, bar, K1, .40 * v, -.38, .06, .2, .07); sing(VQ, tune, bar, K1, .22 * v, -.2, .06, .2, .07); sing(CL, tune, bar, K1 - 12, .20 * v, .3, .06, .2, .05)
    if top: sing(VL, tune, bar, K1 + 12, .30 * v, -.45, .06, .2, .05); sing('FluteSusVib', tune, bar, K1 + 12, .13 * v, .15)
    pad(ch, bar, K1, .16 * v, True); oom(ch, bar, K1, .24 * v); harp(ch, bar, K1, .24 * v)
    if horn: sing('FHornSus', [[(0, 3, (u[0] if u[0] > 2 else u[1]) - 12)] for _, u in ch], bar, K1, .17 * v, .05, .12, .3, .05, hard=.6)
full(A, CA, 30, 1.18); O.one('cymbal-crash1_mp', at(30), .10, .1, .5, cut=3, rel=2); O.play('Timpani', 50, at(30), 1.5, .22, 0, .3)
box(A[:4], 34, K1 + 24, .0)
for b in range(32, 38): O.one('triangle3-hitfm_v1', at(b, 1), .018, .4, .4, cut=.8); O.one('triangle3-hitfm_v1', at(b, 2), .014, .4, .4, cut=.8)
nat('birds', 38.4, .15, 0, cut=(20, 58), fade=(3, 4)); nat('stream', 40, .05, 0, cut=(30, 65), fade=(4, 5))
full(B[:4], CB[:4], 38, 1.05); sing('OboeSusVib', B[:4], 38, K1, .14, .25)
nat('wing', 48.9, .30, .2); nat('splash', 50.0, .36, .1); nat('drop', 50.03, .24, .1); nat('splash', 51.05, .15, -.05, rate=1.3)
gliss(at(40) + .06, 74, 98, .6, .16, K1)
sing(VL, B[4:6], 42, K1, .36, -.38); sing('ClarinetSus', [[(0, 3, 9)], [(0, 3, 8)], [(0, 3, 7)], [(0, 3, 7)]], 42, K1, .10, .3, .12); pad(CB[4:], 42, K1, .12, True); oom(CB[4:], 42, K1, .15); harp(CB[4:], 42, K1, .24)
sing(VQ, B[6:], 44, K1, .34, -.38); box(B[4:], 42, K1 + 12, .22); nat('laugh', 53.1, .15, .3); nat('laugh', 54.7, .11, -.35, rate=1.12)
# ---- 57.50 Elowen, low over the pond: harp and one violin. 61.25 the held breath
sing('SViolinVib-Quiet', [[(0, 2, 16), (2, 1, 4)], [(0, 2, 9), (2, 1, 0)], [(0, 3, 16)]], 46, K1, .24, -.12, .1, .35, .1, .5); harp([C, Am, F], 46, K1, .26)
for b in (47, 48): O.play('Glockenspiel', K1 + 16 + 12 * (b - 47), at(b), 1.5, .035, .3, .7, rel=.8)
O.play('Harp', K1 - 5 - 12, at(49), 1.2, .10, -.2, .5, rel=.5); O.box(K1 + 26, at(49), .07, .1, .9); O.one('suscymb1-cresc-short', at(50) - .62, .16, .1, .5, cut=.7, rel=.1); O.play('TimpaniRolls', 45, at(49, 1.6), .55, .14, 0, .4, .3, .2, swell=(.1, .5, 1.4)); gliss(at(49, 1.7), 62, 98, .53, .26, K1)
# ---- 62.50 everything. 65.00 the light at its highest
last = [A[0], A[1], [(0, 3, 16)], [(0, 1, 17), (1, 1, 16), (2, 1, 14)], [(0, 2, 11), (2, 1, 14)]]; cl = [C, Am, F, (5, (5, 8, 14)), G7]
full(last, cl, 50, 1.45, top=True); O.one('cymbal-crash1_mf', at(50), .20, .1, .5, cut=3.5, rel=2.5); O.one('cymbal-crash1_f', at(52), .24, -.1, .5, cut=4, rel=3); O.one('bdrumnewhit_v5', at(50), .30, 0, .3); O.one('bdrumnewhit_v5', at(52), .32, 0, .3)
for b, m in ((50, 50), (52, 45), (54, 45), (55, 50)): O.play('Timpani', m, at(b), 1.6, .26, 0, .3)
sing('FHornSus', [[(0, 3, 16)], [(0, 3, 12)], [(0, 3, 9)], [(0, 3, 8)], [(0, 3, 7)]], 50, K1 - 12, .30, .1, .1, .3, .05, hard=.9); sing('OboeSusVib', last, 50, K1, .16, .3)
q = dict(att=.05, rel=1.6, wet=.5, swell=(1, .8, .3))
for w, n, v, p in ((VL, 24, .16, -.35), (VL, 16, .16, -.3), (AL, 7, .13, .1), (AL, 4, .13, .1), (CL, 0, .16, .3), (CL, -12, .18, .3), ('FHornSus', 4, .08, 0), ('FluteSusVib', 24, .05, .2)): O.play(w, K1 + n, at(55), 1.7, v, p, **q)
O.play('ContrabassPizz', K1 - 24, at(55), 1.6, .3, .2, .4); gliss(at(55), 62, 98, .8, .20, K1); O.one('cymbal-crash1_pp', at(55), .10, 0, .5, cut=3, rel=2)
# ---- 70.00 the music box alone; the last tone is the first one
for t, n, v in ((56, 16, .36), (56 + 2 / 3, 4, .26), (57, 9, .32), (57 + 2 / 3, 0, .25), (58, 11, .24), (58 + 1 / 3, 14, .22), (59, 16, .34)): O.box(K1 + 12 + n, PAD + t * BAR + max(0, t - 57) * .03, v * .42, .1, .6)
O.box(K1 + 28, at(59) + .06, .06, 0, .9); O.play('Harp', K1, at(59) + .06, 2, .16, -.2, .6, rel=1)
nat('birds', 63, .12, 0, cut=(62, 78), fade=(5, 3.2))

x = O.mix(2.8); t = np.arange(x.shape[1]) / SR; x = filt(x, 'high', 32); x *= np.clip((END + PAD + 2.4 - t) / 3.6, 0, 1); x = loud(x, -16)
if __name__ == '__main__':
    if len(sys.argv) > 1: sf.write(sys.argv[1], x.T, SR)
    os.makedirs('web/sky/assets/rose', exist_ok=True); pack(x, 'web/sky/assets/rose/wake.mp3', 96)
