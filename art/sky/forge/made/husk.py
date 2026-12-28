"""The husk: a practice dummy that uses every figure tool once (body from a skeleton, own head, claws, plates, a sweep horn, a library horn, mane, skirt with
folds). It is a test and a starting point, not a finished design. Copy it, then change the skeleton and the head first."""
import os, numpy as np
from solid import *
SEED, CELL, SIZE = 5, .0042, 1024
SK = dict(head=(0, .905, .030), neck=(0, .828, -.004), shoulder=(.122, .790, -.010), elbow=(.196, .640, -.030), wrist=(.246, .500, .020), hand=(.262, .440, .042), ankle=(.084, .052, -.022), knee=(.076, .280, .012), toe=(.108, .014, .075))
PACK = dict(tall=1.9, near=8200, middle=3600, far=1300, size=512, bones=bones_of(SK)+'\nx_skirt hips 0 .50 .07\nx_skirt2 x_skirt 0 .36 .10 > 0 .28 .11')
HEAD, H = arr([0, .912, .034]), .150
def rough(P, N): return .0011*fbm(P, 55, 3)-.0010*ridge(P, 38, 8)*step(-.2, .5, fbm(P, 9, 2))
def shape(s):
    flesh, claws, K = human(SK, bulk=1.02, gaunt=.7, hands=dict(claw=.030, bend=.42, long=1.15), feet=dict(claw=.016))
    head = skull(HEAD, H, jaw=1.12, brow=1.35, snout=.25, cheek=1.1, open=9); hold = lambda P: np.maximum(step(.84, .88, P[:, 1]), .8*step(.22, .25, np.abs(P[:, 0])))
    s.solid('body', 'skin', melt(.014, flesh, head), 4300, rough, hold=hold); s.solid('claws', 'horn', claws, 420, cell=.0026, crumbs=20)
    e, r = eyes_at(HEAD, H); s.solid('eyes', 'gem', both(ball(e, r), 0), 120, cell=.003, bone='head', crumbs=20)
    teeth = [limb([HEAD+arr([x, -.305, .335+.05*(1-abs(x)*4)])*H, HEAD+arr([x*1.1, -.20, .41])*H], [.028*H, .004*H], n=5) for x in (-.11, .11)]; s.solid('teeth', 'tooth', melt(.0005, *teeth), 80, cell=.0024, bone='head', crumbs=10)
    # one horn of our own; the other comes from the library when it is there, changed: longer, thinner, twisted back
    root = HEAD+arr([.055, .055, .0]); ring = lambda t, a: .10*np.sin(t*70)*(1-t)+.03*np.sin(a*3)
    way = [root-[.012, .02, 0], root+[.030, .020, -.004], root+[.074, .030, -.022], root+[.100, .072, -.030], root+[.092, .125, -.006]]; s.sweep('horn', 'horn', way, [.021, .020, .0165, .011, .002], 9, 10, detail=ring, bone='head')
    if os.environ.get('FORGE_PARTS'): m = arr([-1, 1, 1]); s.library('horn2', 'horn', 'horn_bull', at=(root-[.010, .012, 0])*m, k=.8, right=True, tris=260, bone='head')
    else: s.sweep('horn2', 'horn', [arr(p)*[-1, 1, 1] for p in way[:4]], [.021, .020, .0165, .012], 9, 7, detail=ring, bone='head')
    # plates that follow the body: a shoulder on one side only, a belt
    S = K['shoulder']; cap = crust(flesh, ball(S+[.012, .012, .0], (.058, .044, .062)), .005, .012, .004, .012); s.solid('pauldron', 'bronze', cap, 420, lambda P, N: -.0010*dents(P, 60, 4), bone='al1')
    belt = crust(flesh, box((0, .530, 0), (.135, .016, .2), .004), .007, .009, .003, .008); s.solid('belt', 'leather', belt, 420, lambda P, N: .0006*fbm(P, 80, 1), hold=lambda P: step(.02, .06, P[:, 2]))
    # the skirt hangs from the belt, all round but closed but for a slit on its left; it falls on the thighs
    r = np.random.default_rng(8); teeth = r.uniform(.72, 1., 16); hem = lambda u: np.interp(u*15, np.arange(16), teeth)
    def round_(u, v): a = np.radians(84-346*u); return np.c_[np.sin(a)*(.112+.055*v), .535-.235*v, np.cos(a)*(.094+.060*v)+.004]
    s.cloth('skirt', 'cloth', round_, (90, 34), 900, hem, folds=lambda u, v: .013*np.sin(u*2*np.pi*11+1.2*np.sin(v*3))*step(0, .35, v), detail=lambda P, N: .0007*noise(P, 80, 2), sim=dict(pin=lambda u, v: np.where(v < .08, 1, 0.), hit=[flesh], frames=30, stiff=1.6))
    # a mane down the neck
    a = r.uniform(-1, 1, 46); t = r.uniform(0, 1, 46); roots = np.c_[a*(.050-.012*t), HEAD[1]+.058-.105*t-.022*np.abs(a), HEAD[2]-.046-.034*t+.022*np.abs(a)]; ways = np.c_[a*.55, .30-.5*t, -np.ones(46)]
    s.mane('mane', 'hair', roots, ways, size=.0125, long=.115, fall=.75, wave=.18, sides=4, rows=5, seed=3)
def paint(B):
    from coat import hexa, mix, ss, np; e, r = eyes_at(HEAD, H)
    def gem(B, m): q = (B.P[m]-e*np.c_[np.sign(B.P[m, 0]), np.ones(m.sum()), np.ones(m.sum())])/r; d = np.hypot(q[:, 0], q[:, 1]); return mix(np.tile(hexa('#f0a32e'), (m.sum(), 1)), hexa('#1a0d08'), ss(.30, .22, np.hypot(q[:, 0]*1.9, q[:, 1])))*(1-.5*ss(.55, .95, d))[:, None]
    C = B.base(gem=gem, cloth=dict(cols=('#141c26', '#2c3d4c', '#536b78', '#93a6a6')), seed=3); m = B.on('gem'); B.glow[m] = .5; B.shine[B.on('bronze')] = .4; return B.lit(C)
