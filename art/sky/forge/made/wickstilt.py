"""The Cage Stilter of the Demon Castle: a starved body in rags, tied to two iron poles as long as itself, a third pole in its right hand. It has no head: a cage of
iron with the fire still in it hangs on its bent neck. Two thin lines and a burning ball: nothing else in the game looks like that from far away.
Rules: web/sky/combat/rt_castle.js."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 7, .0046, 1024
SK = dict(hips=(0, .520, -.020), waist=(0, .572, -.022), chest=(0, .660, -.024), neck=(0, .742, -.004), head=(0, .790, .060), shoulder=(.082, .716, -.022), elbow=(.150, .610, -.040), wrist=(.172, .500, .010), hand=(.176, .452, .030),
          hip=(.034, .508, -.018), knee=(.066, .400, .024), ankle=(.074, .285, -.012), toe=(.080, .262, .030))
FOOT, CAGE, R = arr([.092, .012, -.002]), arr([0, .872, .070]), .092
GRIP = arr([-.176, .452, .034]); POLE = unit(arr([-.10, 1, .10]))
t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v)); K_ = {k: arr(v) for k, v in SK.items()}
PACK = dict(tall=3.3, near=2400, middle=1350, far=800, size=512, quality=74, bones=f"""
    hips - {t(SK['hips'])}\nspine hips {t(SK['waist'])}\nchest spine {t(SK['chest'])}\nneck chest {t(SK['neck'])}\nhead neck 0 .800 .064 > 0 .950 .072
    pl1 chest {t(SK['shoulder'])}\npl2 pl1 {t(SK['elbow'])}\npl3 pl2 {t(SK['wrist'])} > {t(SK['hand'])}
    hl1 hips {t(SK['hip'])}\nhl2 hl1 {t(SK['knee'])}\nhl3 hl2 {t(SK['ankle'])} > {t(FOOT)}
    x_club pr3 {t(GRIP)} > {t(GRIP+POLE*.2)}\nx_rag hips 0 .470 -.110 > 0 .330 -.125\nx_chain pl3 {t(K_['hand'])} > {t(K_['hand']-[0, .16, 0])}""")
def rough(P, N): return .0016*fbm(P, 40, 3)-.0016*ridge(P, 34, 8)
def shape(s):
    flesh, claws, K = human(SK, bulk=.60, gaunt=1., hands=dict(claw=.024, bend=.65, long=1.25), feet=None)
    flesh = melt(.008, flesh, limb([[0, .735, -.012], [0, .775, .022], [0, .800, .062]], [.026, .019, .017], n=9), both(limb([K['ankle']+[0, .03, 0], K['ankle'], K['toe']], [.013, .012, .008], n=8)))
    s.solid('body', 'skin', flesh, 520, rough, hold=lambda P: step(.09, .12, np.abs(P[:, 0]))); s.solid('claws', 'horn', claws, 90, cell=.0030, crumbs=8)
    # the poles: tied to the shins, from the knee to the floor, with an iron shoe
    kn = K['knee']+arr([.014, .020, .008]); s.sweep('pole', 'iron', [kn, (kn+FOOT)/2+[.003, 0, .004], FOOT+[0, .03, 0], FOOT-[0, .012, 0]], [.0100, .0104, .0110, .0040], 5, 5, bone='hl3', both=True, middle=[0, 3, 4], far=[0, 3], detail=lambda t_, a: .10*np.sin(t_*60))
    s.sweep('shoe', 'iron', [FOOT+[0, .052, 0], FOOT+[0, .040, 0], FOOT+[0, .010, 0], FOOT-[0, .012, 0]], [.012, .023, .019, .004], 5, 4, bone='hl3', both=True, far=[1, 3])
    ties = melt(.001, *[both(ring((K['knee']*(1-u)+K['ankle']*u)+arr([.008, 0, .004]), .021-.004*u, .0052, (0, 1, .1), 1.4), 0) for u in (.12, .45, .85)]); s.solid('ties', 'leather', ties, 150, cell=.0038, crumbs=10)
    # the cage: a ring below, a ring round the middle, six bars, a lid with a spike; the fire sits in it
    bar = lambda a: [CAGE+arr([np.sin(a)*r*R, h*R, np.cos(a)*r*R]) for r, h in ((.55, -.86), (.98, -.40), (1.04, .12), (.80, .66), (.18, 1.00))]
    for i in range(6): s.sweep(f'bar{i}', 'iron', bar(np.pi/6+i*np.pi/3), [.0085, .0078, .0078, .0078, .0085], 4, 5, bone='head', same='bar', far=[0, 2, 4])
    s.solid('rings', 'iron', melt(.001, ring(CAGE+[0, .05*R, 0], 1.03*R, .0072, (0, 1, 0), 1.3), ring(CAGE-[0, .86*R, 0], .56*R, .0098, (0, 1, 0), 1.2)), 170, cell=.0040, bone='head', crumbs=10)
    s.wheel('lid', 'iron', [(0, .52), (.10, .30), (.17, .26), (.50, .06), (.56, -.02), (.40, -.02)], CAGE+[0, .86*R, 0], (0, 1, 0), R, 8, bone='head', far=(5, [0, 1, 4]))
    s.solid('fire', 'ember', melt(.010, ball(CAGE-[0, .28*R, 0], (.50*R, .42*R, .50*R)), ball(CAGE+[.05*R, .22*R, 0], (.30*R, .52*R, .30*R)), ball(CAGE+[-.22*R, .02*R, .12*R], (.18*R, .36*R, .18*R))), 110, lambda P, N: .004*fbm(P, 40, 2), cell=.0045, bone='head', crumbs=8)
    # a mask of iron in front of the fire, with two slits: a face that is no face
    mask = cut(crust(ball(CAGE, 1.05*R), box(CAGE+arr([0, -.05, 1.0])*R, arr([.46, .56, .5])*R, .010), .001, .008, .002, .006), both(limb([CAGE+arr([.12, .06, 1.1])*R, CAGE+arr([.36, .20, 1.0])*R], [.075*R, .060*R], n=4), 0), .002); s.solid('mask', 'iron', mask, 150, lambda P, N: -.0012*dents(P, 60, 4), cell=.0036, bone='head', hold=lambda P: np.ones(len(P))*.5, crumbs=10)
    # the third pole, in its right hand: a boat hook, taller than its shoulder
    a, b = GRIP-POLE*.44, GRIP+POLE*.36; s.sweep('staff', 'iron', [a, GRIP-POLE*.2, GRIP, GRIP+POLE*.2, b], [.0025, .0085, .0088, .0085, .0080], 5, 6, bone='x_club', middle=[0, 2, 5], far=[1, 4])
    f = unit(arr([.05, 0, 1])); s.sweep('hook', 'iron', [b-POLE*.02, b+POLE*.030+f*.012, b+POLE*.040+f*.045, b+POLE*.004+f*.066, b-POLE*.030+f*.056], [.0110, .0105, .0090, .0065, .0012], 5, 7, bone='x_club', far=[0, 2, 4]); s.sweep('spike', 'iron', [b, b+POLE*.045, b+POLE*.105], [.0100, .0080, .0010], 5, 3, bone='x_club', far=True)
    # a robe of rags, closed all round, from the shoulders to over the knees; a collar of the same cloth
    r = np.random.default_rng(3); teeth = r.uniform(.62, 1., 15); hem = lambda u: np.interp(u*14, np.arange(15), teeth)
    def robe(u, v): a = 2*np.pi*u*1.02+np.pi; w = np.sin(np.pi*np.minimum(v*1.6, 1))*.010; return np.c_[np.sin(a)*(.066+.052*v+w), .742-.440*v-.014*np.cos(a)*(1-v), np.cos(a)*(.050+.062*v+w)-.016-.020*v]
    s.cloth('robe', 'cloth', robe, (80, 46), 560, hem, folds=lambda u, v: .012*np.sin(u*2*np.pi*9+1.3*np.sin(v*3))*step(.02, .5, v), detail=lambda P, N: .0008*noise(P, 80, 2))
    s.solid('collar', 'cloth', limb([[-.060, .742, -.030], [0, .752, -.062], [.060, .742, -.030], [.040, .738, .034], [0, .728, .050], [-.040, .738, .034], [-.060, .742, -.030]], [.019, .022, .019, .017, .017, .017, .019], n=26), 130, lambda P, N: .004*fbm(P, 45, 3), cell=.0040, bone='chest')
    s.sweep('rope', 'leather', [[np.sin(a)*.098, .548+.006*np.cos(a*2), np.cos(a)*.084-.024] for a in np.linspace(0, 6.4, 10)], [.0075]*10, 4, 10, bone='hips', tip=False, middle=[0, 2, 4, 6, 8, 9], far=())
    H_ = K['hand']; links = [ring(H_-[0, .018+.024*i, 0], .0105, .0040, (1, 0, 0) if i % 2 else (0, 0, 1)) for i in range(6)]; s.solid('links', 'iron', melt(.0004, *links), 160, cell=.0030, bone='x_chain', crumbs=8)
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h
    def ember(B, m): d = np.linalg.norm((P[m]-(CAGE-[0, .2*R, 0]))/R, axis=1); return ramp(1.05-.75*d+.5*(B.fbm(26, 4, m=m)-.5), '#c22f0a', '#ff7a1c', '#ffc04a', '#fff0b8')
    C = B.base(ember=ember, skin=dict(cols=('#241317', '#4b2a2a', '#80574a', '#bb9678'), low='#1a0f14'), iron=dict(cols=('#141216', '#2f2a2c', '#5c514b', '#a4968a')), cloth=dict(cols=('#120d12', '#2f161b', '#5a2422', '#8e4f3c')), leather={}, horn={}, seed=6)
    # the light of the cage: iron near it is warm on the inside, its breast and shoulders catch it
    near = np.exp(-(np.maximum(np.linalg.norm(P-CAGE, axis=1)-R, 0)/.075)**2); inner = ss(.2, -.3, ((P-CAGE)*B.n).sum(1)/R)
    m = B.on('bar0', 'bar1', 'bar2', 'bar3', 'bar4', 'bar5', 'rings', 'lid', 'mask'); C[m] = mix(C[m], hexa('#ff7a22'), .75*inner[m]); B.glow[m] = .7*inner[m]; m = B.on('body', 'robe', 'collar'); C[m] = C[m]+hexa('#8a3510')*(.55*near[m]*ss(-.2, .6, B.n[m, 1]))[:, None]
    tip = ss(.33, .43, (P-GRIP) @ POLE)*B.on('hook', 'spike'); C = mix(C, hexa('#ff6a1e'), .7*tip); B.glow[:] = np.maximum(B.glow, .8*tip); B.glow[B.on('ember')] = 1; B.shine[B.on('iron')] = .35; return B.lit(C)
