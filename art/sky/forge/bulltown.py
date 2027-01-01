"""The town of the Horned Kingdom, 牛角王国: where the herd of Warlord Ashyoke lives, works and eats. Ochre clay between black timbers, roofs of dark red tiles that end in horns, his sign over the
doors, fire behind the paper of the windows. Own design; the same tools, timber, iron and sign as the Horned Gate (horngate.py), so that one herd built it all. Nothing from outside but the scan
in the rust (../paint_forge, CC0).
    python art/sky/forge/bulltown.py --game        -> web/sky/assets/peak/bulltown.pack      (--from paint, --from pack, --fast)

WHAT IS IN THE PACK. Metres, y up, the front looks to +z, 0 = the middle on the ground. Each also as <name>_light, for tier low and far away. Half of what you cannot walk through (x, z):
  house 3.6 2.9     tall 3.5 3.1     barracks 8.2 3.4     forge 4.6 3.4 (open in front)     court 11 6.6 (his hall: steps in front to z 9)
  stall stall2 1.9 1.1 (a roof of cloth, goods)     kitchen 2.4 1.3 (the noodle kitchen: two big pots)     well 1.15     lantern .2     dummy .5     target .8     pile 1.3 .9     trough 1.5 .5
  hay 1.5     anvil .5     table 1.1 .6     fence 2 .12     tower 2.3 2.3 (a watch tower, 11 high)     statue 1.7 (the first bull, on a stone)"""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solid import *
from solid import arr, unit, spin, step
import horngate as H
X, Y, Z = np.eye(3); SIZE, CELL, QUALITY = 1024, .0045, 82
NAMES = ['clay', 'gable', 'brick', 'post', 'board', 'roof', 'ridge', 'door', 'window', 'spike', 'mask', 'awning', 'barrel', 'crate', 'sack', 'pot', 'bowl', 'green', 'lamp', 'fire', 'strap', 'anvil', 'straw', 'wheel', 'bull', 'paper']
HARD = {'clay', 'gable', 'brick', 'board', 'roof', 'ridge', 'door', 'window', 'mask', 'crate', 'strap', 'anvil', 'paper'}
tau = 2*np.pi; turn = lambda R: (lambda u, y: (np.cos(u*tau)*R(y), np.sin(u*tau)*R(y)))

# ------------------------------------------------------------------ the pieces (one unit = 4 metres)
def bricks(P, N, tall=.0625, wide=.125, deep=.006):
    a = np.where(np.abs(N[:, 2]) > np.abs(N[:, 0]), P[:, 0], P[:, 2]+.06); i = np.floor(P[:, 1]/tall); u = a/wide+.5*(i % 2); j = np.floor(u); d = np.minimum(np.minimum(P[:, 1]/tall-i, 1-P[:, 1]/tall+i)*tall, np.minimum(u-j, 1-u+j)*wide); return d, hashes(np.stack([i, j, i*0], -1).astype(int), 3)[..., 0]
def tiles(P):
    """Round tiles in rows down the roof (y = up the slope): how high the skin is there, and how far from the edge of a tile."""
    w, l = .0833, .125; u = P[:, 0]/w; c = np.abs(u-np.floor(u)-.5)*2; v = P[:, 1]/l; r = v-np.floor(v); return .016*np.sqrt(np.clip(1-c**2*1.15, 0, 1))+.008*(1-r), np.minimum(r, 1-r)*l, c
def bull():
    """He stands on all fours, the head low, one hoof forward: cut out of one black stone."""
    b = melt(.035, limb([(0, .46, -.30), (0, .47, 0), (0, .50, .22)], [.145, .155, .175], n=9), ball((0, .60, .12), (.13, .12, .17)), limb([(0, .52, .28), (0, .45, .42), (0, .36, .52)], [.125, .100, .062], n=9), both(limb([(.095, .42, -.32), (.110, .25, -.30), (.105, .13, -.36), (.105, .03, -.33)], [.085, .055, .036, .042], n=9), .01), both(limb([(.105, .42, .20), (.115, .24, .24), (.110, .12, .20), (.110, .03, .24)], [.075, .050, .036, .043], n=9), .01))
    return melt(.008, b, both(limb([(.07, .545, .40), (.19, .585, .42), (.27, .68, .48), (.25, .78, .55)], [.040, .036, .026, .006], n=12), .01), both(limb([(.085, .50, .37), (.18, .475, .35)], [.026, .012], .5, n=5), .01), limb([(0, .55, -.43), (.05, .40, -.50), (.06, .24, -.47)], [.020, .014, .026], n=8))
def shape(s):
    from scenery import Kit; from smithy import normals; K = Kit(s, NAMES); r = np.random.default_rng(5)
    K.bar('clay', 'clay', H.section(.50, .035, .1), [0, .5, 1.], detail=lambda P, N: -.003*dents(P, 9, 2)+.002*fbm(P, 22, 1)-.005*step(.74, .92, ridge(P, 5, 4, 2)), fine=.007, dense=.9)
    K.tube('gable', 'clay', lambda u, y: (np.interp(np.asarray(u) % 1, [0, .25, .5, .75, 1], [.5, -.5, -.5, .5, .5])*(1-.985*y/.5), np.interp(np.asarray(u) % 1, [0, .25, .5, .75, 1], [.03, .03, -.03, -.03, .03])), np.arange(4)/4, [0, .17, .34, .5], detail=lambda P, N: -.003*dents(P, 9, 5)+.002*fbm(P, 22, 3), fine=.007, dense=.8)
    K.bar('brick', 'brick', H.section(.50, .050, .1), [0, .125, .25], detail=lambda P, N: (lambda q: -.007*step(.008, .002, q[0])+.004*(q[1]-.5))(bricks(P, N))*(np.abs(N[:, 1]) < .6)-.002*dents(P, 20, 2), fine=.0055, dense=1.)
    K.bar('post', 'timber', H.section(.040, .040, .22), [0, .33, .66, 1.], H.crooked(.05, 5, 1), detail=lambda P, N: H.axe(P, N, .0035, seed=1), dense=.9)
    K.bar('board', 'board', H.section(.085, .014, .2), [0, .5, 1.], H.crooked(.03, 4, 2), detail=lambda P, N: H.axe(P, N, .0030, (12, 12, 12), 2), dense=.9)
    K.bar('roof', 'tile', H.section(.50, .020, .1), [0, .5, 1.], detail=lambda P, N: (N[:, 2] > .5)*(tiles(P)[0]-.008)-.0016*dents(P, 30, 2), fine=.0055, dense=1.35)
    K.bar('ridge', 'tile', H.section(.045, .050, .4), [0, .5, 1.], detail=lambda P, N: .006*np.abs(np.sin(P[:, 1]*np.pi/.0833))**.5-.002*dents(P, 20, 4), fine=.005, dense=.8)
    K.bar('door', 'door', H.section(.16, .020, .2), [0, .27, .54], detail=lambda P, N: -.006*step(.006, .001, np.abs(((P[:, 0]+.16)/.08+.5) % 1-.5)*.08)+H.rivets(P*[1, 1, 0], [(x, y, 0) for y in (.08, .46) for x in (-.12, -.04, .04, .12)], .011)*(np.abs(N[:, 2]) > .7)+H.axe(P, N, .002, seed=7), fine=.0045, dense=1.3)
    K.bar('window', 'window', H.section(.125, .016, .2), [0, .11, .22], detail=lambda P, N: (np.abs(N[:, 2]) > .7)*.008*bars(P), fine=.004, dense=1.3)
    s.sweep('spike', 'horn', [(0, 0, 0), (.060, .040, .01), (.130, .120, .012), (.150, .225, .006), (.118, .325, 0)], [.040, .038, .030, .019, .003], 7, 7, detail=lambda t, a: .05*np.sin(t*60+np.sin(a))*step(.7, .1, t)); K.end('spike')
    BK = .29; V, F = H.plate(s, H.SIGN*BK, .016); W, T = H.finer(V, F, 5); s.put('mask', 'brass', (W+normals(W, T)*(-.0032*dents(W, 24, 3)-.006*step(.012, -.004, flat_far(H.EYE*BK, W[:, :2]))*(W[:, 2] > .012))[:, None], T), (V, F), dense=1.1); K.end('mask')
    s.cloth('awning', 'awning', lambda u, v: np.c_[(u-.5)*1.0, -.030*np.sin(np.pi*np.minimum(v/.85, 1))-.10*step(.84, 1., v), .62*np.minimum(v, .87)], (40, 40), 150, lambda u: 1-.06*np.abs(np.sin(u*np.pi*6)), folds=lambda u, v: .006*np.sin(u*tau*5), detail=lambda P, N: .0010*fbm(P, 30, 2), dense=1.1); K.end('awning')
    if normals(*K.s.P[-1]['lo'])[:, 1].mean() < 0: [K.s.P[-1].__setitem__(k, (K.s.P[-1][k][0], K.s.P[-1][k][1][:, ::-1])) for k in ('hi', 'lo')]
    K.tube('barrel', 'barrel', turn(lambda y: np.interp(y, [0, .07, .14, .21, .28], [.078, .096, .102, .096, .078])), 10, [0, .07, .14, .21, .28], detail=lambda P, N: -.004*step(.004, .001, np.abs(((np.arctan2(P[:, 2], P[:, 0])/tau*14+.5) % 1)-.5)*.05)+.004*((np.abs(P[:, 1]-.05) < .013)|(np.abs(P[:, 1]-.23) < .013)), fine=.0045, dense=.9)
    s.solid('crate', 'crate', box((0, .10, 0), (.115, .10, .115), .006), 44, lambda P, N: crate(P, N)*.008+H.axe(P, N, .0015, seed=4), cell=.005, dense=1.); K.end('crate')
    s.solid('sack', 'sack', melt(.02, ball((0, .075, 0), (.105, .085, .085)), limb([(0, .13, 0), (.01, .185, 0)], [.050, .024], n=4), ball((.012, .205, 0), (.045, .022, .036))), 110, lambda P, N: .002*fbm(P, 26, 2)-.004*dents(P, 9, 3), cell=.005, dense=.8); K.end('sack')
    K.tube('pot', 'iron', turn(lambda y: np.interp(y, [0, .03, .10, .16, .19, .205], [.060, .105, .140, .140, .128, .142])), 12, [0, .03, .10, .16, .19, .205], detail=lambda P, N: -.003*dents(P, 20, 8), caps=(1, 0), dense=.8)
    K.tube('bowl', 'bowl', turn(lambda y: np.interp(y, [0, .012, .05], [.024, .030, .055])), 9, [0, .012, .05], caps=(1, 1), fine=.003, dense=.6)
    s.solid('green', 'green', melt(.006, *[ball((np.cos(a)*.030, .030+.01*(i % 2), np.sin(a)*.030), (.034, .036, .034)) for i, a in enumerate(np.arange(5)/5*tau)], ball((0, .045, 0), .036)), 60, lambda P, N: .004*ridge(P, 20, 2, 2), cell=.004, dense=.6); K.end('green')
    K.tube('lamp', 'lamp', turn(lambda y: np.interp(y, [0, .02, .05, .09, .12, .14], [.030, .060, .078, .078, .060, .030])), 10, [0, .02, .05, .09, .12, .14], detail=lambda P, N: .0025*np.abs(np.sin(np.arctan2(P[:, 2], P[:, 0])*6)), fine=.004, dense=1.)
    K.bar('fire', 'fire', H.section(.25, .012, .3), [0, .25, .5], fine=.007, dense=.8)
    K.bar('strap', 'iron', H.section(.030, .008, .3), [0, .3, .6], detail=lambda P, N: -.003*dents(P, 26, 2)+H.rivets(P, [(0, y, .008) for y in np.linspace(.04, .56, 7)]), fine=.0035, dense=.7)
    s.solid('anvil', 'iron', melt(.008, box((0, .155, 0), (.10, .028, .042), .006), limb([(.09, .165, 0), (.19, .172, 0)], [.030, .006], n=5), box((0, .10, 0), (.045, .04, .032), .01), box((0, .045, 0), (.085, .022, .060), .01)), 110, lambda P, N: -.0025*dents(P, 26, 3), cell=.0045, dense=.9); K.end('anvil')
    s.solid('straw', 'straw', keep(melt(.02, ball((0, 0, 0), (.25, .17, .25)), ball((.05, .13, -.02), (.16, .12, .16)), ball((-.11, .04, .10), (.14, .12, .13))), box((0, .3, 0), (.6, .3, .6)), .01), 170, lambda P, N: .014*ridge(P*[1, .5, 1]+.06*fbm(P, 5, 2)[:, None], 26, 3, 3), dense=.7); K.end('straw')
    q = np.linspace(0, tau, 15); s.solid('wheel', 'timber', melt(.004, limb(np.c_[np.cos(q)*.135, np.sin(q)*.135, q*0], np.full(15, .017), n=28), ball((0, 0, 0), (.030, .030, .034)), *[limb([(0, 0, 0), (np.cos(a)*.13, np.sin(a)*.13, 0)], [.011, .011], n=3) for a in np.arange(6)/6*tau]), 190, cell=.0045, dense=.7); K.end('wheel')
    s.solid('bull', 'stone', bull(), 620, lambda P, N: -.003*dents(P, 16, 3)-.004*step(.72, .92, ridge(P, 6, 4, 2))+.001*fbm(P, 40, 2), cell=.0055, dense=1.1); K.end('bull')
    K.bar('paper', 'paper', H.section(.05, .006, .2), [0, .16, .32], fine=.004, dense=1.2)   # a sign that hangs in the street: 面 is left to the picture, here a bowl with three lines of steam
def bars(P): x, y = P[:, 0], P[:, 1]-.11; return np.maximum(np.maximum(step(.012, .008, np.abs(np.abs(x)-.113)), step(.012, .008, np.abs(np.abs(y)-.098))), np.maximum(step(.007, .004, np.abs(np.abs(x)-.038)), step(.007, .004, np.abs(y))))
def crate(P, N): a = np.where(np.abs(N[:, 0]) > .6, P[:, 2], P[:, 0]); b = np.where(np.abs(N[:, 1]) > .6, P[:, 2], P[:, 1]-.10); e = np.maximum(np.abs(a)/.115, np.abs(b)/.10); return np.maximum(step(.76, .80, e), step(.020, .014, np.abs(a*.87-b)))-.8*step(.004, .001, np.abs(((a/.046) % 1)-.5)*.046)
def bowl_sign(x, y):
    """A bowl of noodles, in strokes: in how far a place is on it."""
    b = (y < .0)*(np.hypot(x, y*1.25) < .034)*(y > -.030); st = np.max([(np.abs(x-k*.016-.005*np.sin(y*150+k)) < .0035)*(y > .012)*(y < .060) for k in (-1, 0, 1)], 0); return np.maximum(b, st)

# ------------------------------------------------------------------ paint
def paint(B):
    import coat, paint as pt; from coat import hexa, mix, ramp, ss, shut, SCAN
    HARD_ = B.on(*HARD); n = np.where(HARD_[:, None], B.n0, B.n); B.n = n; B.slope = np.clip(((B.fine-n) @ coat.LIGHT)*1.7, -1, 1); P = B.P*B.h; P = P-np.c_[P[:, 0]*0, P[:, 0]*0, 1.3*B.piece]; B.P = P; sl = B.slope; N = len(P); B.hot = np.zeros(N); ids = lambda m: np.nonzero(m)[0]; ember = lambda v: ramp(v, '#8a1a05', '#ec430a', '#ff7618', '#ffa634')
    def grain(cols, seed, fine=(95, 5.5, 95)):
        def f(B, m): g = pt.noise(P[m]*fine, 1, seed)-.5; v = .44+.34*g+.50*(B.fbm(4.5, seed+2, m=m)-.5)+.42*np.clip(sl[m], -1, 1)-.30*B.hollow[m]; c = np.zeros((N, 3)); c[m] = ramp(v, *cols); c = B.strokes(c, .012, 5, .40, along=np.tile([0, 1., 0], (N, 1)), seed=seed, mask=m)[m]; return mix(c, hexa('#b08a62'), B.wear[m]*.5)*shut(B, m, .3)
        return f
    def iron(B, m): r = B.scan(f'{SCAN}/rust.jpg', .30, 3, m=m); v = .42+.55*(B.fbm(14, 6, m=m)-.5)+.15*r+.48*sl[m]-.25*B.hollow[m]; c = ramp(v, '#1b1b1f', '#3f3f44', '#6f7074', '#b9b6b0'); c = mix(c, ramp(.5+.4*r, '#2f1610', '#6b3320', '#a85c34'), .5*ss(.55, .70, B.fbm(11, 9, m=m)+.12*r)); return mix(c, hexa('#d4d0c8'), .65*B.wear[m])*shut(B, m, .32)
    def brass(B, m): v = .50+.50*(B.fbm(8, 3, m=m)-.5)+.52*sl[m]-.25*B.hollow[m]; c = ramp(v, '#33200f', '#7c5020', '#b48238', '#e6c784'); c = mix(c, ramp(.45+.4*sl[m], '#1d352f', '#3b6a5b', '#7fae97'), .45*ss(.56, .72, B.fbm(8, 14, m=m))); return mix(c, hexa('#f4dfa4'), .6*B.wear[m])*shut(B, m, .3)
    def clay(B, m):
        """Ochre clay with straw in it: dark from the smoke under the eaves, damp at the foot; here and there it fell off."""
        x, y = P[m, 0], P[m, 1]; v = .52+.50*(B.fbm(5, 4, m=m)-.5)+.22*(B.fbm(26, 7, m=m)-.5)+.40*sl[m]; c = ramp(v, '#7a5434', '#b88a56', '#dcb480', '#f4dcae'); c = mix(c, hexa('#5a3c2c'), .55*ss(.16, .0, y+.05*(B.fbm(9, 2, m=m)-.5))+.40*ss(.88, 1., y)); st = ss(.86, .93, pt.noise(np.c_[x*30+y*50, y*18-x*26, x*0], 3, 5)); c = mix(c, hexa('#e6cb8c'), .35*st); k = ss(.70, .82, B.fbm(4, 31, m=m)); return mix(c, ramp(.4+.5*(B.fbm(20, 3, m=m)-.5), '#6b4632', '#9a6c4a', '#b98c64'), .55*k)*shut(B, m, .25)
    def brick(B, m): d, h = bricks(P[m], n[m]); v = .30+.42*h+.35*(B.fbm(12, 4, m=m)-.5)+.40*sl[m]; c = ramp(v, '#2a2028', '#4c3a40', '#6f5654', '#9c8276'); return mix(c, hexa('#1a1418'), .6*ss(.007, .003, d)*(np.abs(n[m, 1]) < .6))*shut(B, m, .28)
    def tile(B, m):
        h, e, c_ = tiles(P[m]); k = B.on('roof')[m]; a, b = np.floor(P[m, 0]/.0833), np.floor(P[m, 1]/.125); q = hashes(np.stack([a, b, a*0], -1).astype(int), 7)[..., 0]; v = .34+.30*q*k+.30*(B.fbm(9, 3, m=m)-.5)+.42*sl[m]+.18*(h/.02-.5)*k; c = ramp(v, '#2b1218', '#5c2226', '#8a3a32', '#b4684e'); c = mix(c, hexa('#1c0c12'), .65*k*ss(.72, .95, c_)+.55*k*ss(.012, .004, e)); return mix(c, hexa('#8f7a6a'), .40*ss(.62, .78, B.fbm(7, 12, m=m)))*shut(B, m, .3)
    def door(B, m):
        c = grain(('#1b1210', '#4a2a1e', '#7a4630', '#ab7450'), 6)(B, m); q = P[m]; c = mix(c, hexa('#120b0a'), .8*ss(.0055, .002, np.abs(((q[:, 0]+.16)/.08+.5) % 1-.5)*.08)); w = np.c_[q[:, 0], q[:, 1]-.30]/.088; d, e = H.sign(w); f = (np.abs(n[m, 2]) > .6); return mix(c, hexa('#c39a50'), .85*f*ss(.02, -.03, d)*ss(-.01, .03, e))
    def window(B, m): q = P[m]; f = (np.abs(n[m, 2]) > .7)*(1-ss(.35, .6, bars(q))); c = ramp(.4+.4*sl[m]+.5*(B.fbm(20, 2, m=m)-.5), '#1b1210', '#44271c', '#6e4430'); g = f*(.75+.5*(B.fbm(6, 9, m=m)-.5)); B.hot[ids(m)] = f; return mix(c, ember(.50+.45*g), f)
    def awning(B, m): x, z = P[m, 0], P[m, 2]; k = ss(-.06, .06, np.sin((x+.5)*np.pi*6)); v = .55+.45*(B.fbm(8, 3, m=m)-.5)+.40*sl[m]; c = mix(ramp(v, '#14283c', '#27506c', '#4c8296', '#a2c4c0'), ramp(v, '#8a744e', '#c7ac78', '#e6d3a4', '#fbf0cf'), k); return c*shut(B, m, .25)
    def barrel(B, m): c = grain(('#21140e', '#553520', '#8a5c38', '#bd9060'), 8)(B, m); y = P[m, 1]; return mix(c, ramp(.45+.5*sl[m], '#232326', '#525257', '#8b8a8a'), .95*((np.abs(y-.05) < .013)|(np.abs(y-.23) < .013)))
    def crate_(B, m): c = grain(('#33231a', '#6d4c33', '#9d7650', '#cfa97a'), 9, (30, 30, 30))(B, m); return mix(c, hexa('#20140e'), .45*(crate(P[m], n[m]) < .1))
    def sack(B, m): v = .55+.45*(B.fbm(9, 3, m=m)-.5)+.5*sl[m]-.3*B.hollow[m]+.08*np.sin(P[m, 1]*700)*np.sin(P[m, 0]*700); return mix(ramp(v, '#4a3a28', '#8d7450', '#bda47a', '#e6d5ae'), hexa('#7a2a22'), .8*(np.abs(P[m, 1]-.165) < .010))*shut(B, m, .3)
    def bowl(B, m): y = P[m, 1]; v = .6+.4*sl[m]; c = ramp(v, '#8a8f98', '#d6d6d0', '#f4f1e6'); c = mix(c, hexa('#2c5a80'), .85*ss(.006, .003, np.abs(y-.038))); top = n[m, 1] > .8; q = P[m]; nd = .5+.5*np.sin(np.hypot(q[:, 0]-.01, q[:, 2])*600+2*np.sin(np.arctan2(q[:, 2], q[:, 0])*3)); c = mix(c, ramp(.3+.6*nd, '#8a4a20', '#d9a658', '#f6dc9c'), top*(np.hypot(q[:, 0], q[:, 2]) < .046)); return c
    def green(B, m): v = .45+.5*(B.fbm(20, 3, m=m)-.5)+.5*sl[m]+.3*(P[m, 1]-.03)/.03; return ramp(v, '#1e3a1c', '#3f6f2c', '#7fa848', '#d3dd98')*shut(B, m, .35)
    def lamp(B, m): y = P[m, 1]; f = (y > .016)*(y < .124); a = np.abs(np.sin(np.arctan2(P[m, 2], P[m, 0])*6)); B.hot[ids(m)] = f; return mix(ramp(.4+.4*sl[m], '#2a1a10', '#8c6428', '#d6ac5c'), ember(.40+.35*a*np.sin(np.pi*np.clip(y/.14, 0, 1))), f)
    def fire(B, m): v = B.fbm(9, 3, m=m); B.hot[ids(m)] = 1; return ember(.15+1.5*(v-.22))
    def straw(B, m): a = pt.noise(np.c_[(P[m, 0]+.5*P[m, 2])*150, P[m, 1]*40, (P[m, 2]-.4*P[m, 0])*30], 1, 3)-.5; v = .52+.50*a+.40*sl[m]+.35*(B.fbm(5, 2, m=m)-.5)-.35*B.hollow[m]; return ramp(v, '#4a3216', '#94702e', '#cba551', '#f2dc94')*shut(B, m, .4)
    def stone(B, m): v = .42+.45*(B.fbm(6, 4, m=m)-.5)+.50*sl[m]-.30*B.hollow[m]; c = ramp(v, '#17141b', '#35303c', '#5c525c', '#9a8c88'); return mix(c, hexa('#b3a496'), .6*B.wear[m]+.25*ss(.4, .9, n[m, 1]))*shut(B, m, .3)
    def horn(B, m): t = np.clip(P[m, 1]/.32, 0, 1); v = .06+.98*t**1.25+.42*(B.fbm(6, 2, m=m)-.5)-.34*sl[m]; return ramp(v, '#e9d8ae', '#c4a47a', '#83644c', '#43322d', '#1d1618')*shut(B, m, .34)
    def paper(B, m): x, y = P[m, 0], P[m, 1]; c = ramp(.6+.4*(B.fbm(12, 3, m=m)-.5)+.3*sl[m], '#7c5b38', '#c9a874', '#ecd6a6'); f = np.abs(n[m, 2]) > .7; c = mix(c, hexa('#5a1c1a'), .9*f*((np.abs(x) > .042)|(np.abs(y-.16) > .150))); return mix(c, hexa('#4a1a16'), .92*f*np.maximum(bowl_sign(x, y-.20), bowl_sign(x*1.0, (y-.085))*0+(np.abs(y-.11) < .004)*(np.abs(x) < .026)+(np.abs(y-.085) < .004)*(np.abs(x) < .020)))
    C = B.base(clay=clay, brick=brick, timber=grain(('#1b1516', '#3d2f2d', '#66524a', '#a1836b'), 0), board=grain(('#2a1c16', '#553a2a', '#82604a', '#b8957a'), 4), tile=tile, door=door, window=window, horn=horn, brass=brass, awning=awning, barrel=barrel, crate=crate_, sack=sack, iron=iron, bowl=bowl, green=green, lamp=lamp, fire=fire, straw=straw, stone=stone, paper=paper)
    BK = .29; m = B.on('mask'); q = P[m, :2]/BK; e = flat_far(H.EYE, np.c_[np.abs(q[:, 0]), q[:, 1]]); f = ss(.012, -.02, e)*(n[m, 2] > .5); C[m] = mix(C[m], ember(.45+.5*f), f); B.hot[m] = f
    k = B.hot[:, None]; return C*k+B.lit(C)*(1-k)

# ------------------------------------------------------------------ put together (metres)
rx, ry, rz = (lambda d: spin(X, d)), (lambda d: spin(Y, d)), (lambda d: spin(Z, d)); FLIP = np.diag([-1., 1, 1])
def models(P):
    from scenery import Model; r = np.random.default_rng(3); L = []; new = lambda n, **k: L.append(Model(n, P, **k)) or L[-1]; dull = lambda: r.uniform(.86, 1.08)*arr([1, r.uniform(.96, 1), r.uniform(.94, 1.02)])
    def sign(M, x, y, z, k, a=0): [M.put('mask', (x, y, z), ry(a) @ t, (k, k, 1.), 1.5) for t in (np.eye(3), FLIP)]
    def post(M, a, b, k=1., far=True):
        """A timber from a to b."""
        a, b = arr(a), arr(b); d = b-a; l = np.linalg.norm(d); u = d/l; w = unit(np.cross(u, Z if abs(u[2]) < .9 else X)); M.put('post', a, np.stack([w, u, np.cross(w, u)], 1), (k, l/4, k), dull(), far)
    def wall(M, x0, z0, x1, z1, y, h, foot=True, fill='clay'):
        """Clay between timbers from (x0, z0) to (x1, z1), seen from its right hand side; a foot of brick under it."""
        l = np.hypot(x1-x0, z1-z0); a = np.degrees(np.arctan2(-(z1-z0), x1-x0)); n = max(1, round(l/4)); f = .8 if foot else 0
        for i in range(n): t = (i+.5)/n; c = (x0+(x1-x0)*t, y+f, z0+(z1-z0)*t); M.put(fill, c, ry(a), (l/n/4, (h-f)/4, 1.), dull()); foot and M.put('brick', (c[0], y-.15, c[2]), ry(a), (l/n/4+.01, .95, 1.), dull())
    def frame(M, hx, hz, y, h, k=1.1):
        for x in (-hx, hx):
            for z in (-hz, hz): post(M, (x, y-.1, z), (x, y+h, z), k*1.25)
        for z in (-hz, hz): post(M, (-hx-.3, y+h, z), (hx+.3, y+h, z), k*1.2); post(M, (-hx, y+h*.52, z+.06*np.sign(z)), (hx, y+h*.52, z+.06*np.sign(z)), k*.8, False)
        for x in (-hx, hx): post(M, (x, y+h, -hz-.3), (x, y+h, hz+.3), k*1.2); post(M, (x+.06*np.sign(x), y+h*.52, -hz), (x+.06*np.sign(x), y+h*.52, hz), k*.8, False)
    def gable(M, hx, hz, y, up, out=.9, horns=1.2, side=.7):
        """A roof with its ridge along x, lying on beams of which the top is y. hz: half as deep as the house; out: how far it hangs over in front and behind; side: beside."""
        y = y+.30; run = hz+out; ang = np.degrees(np.arctan2(up, hz)); l = run/np.cos(np.radians(ang)); wide = 2*(hx+side); n = max(1, round(wide/4)); low = up*out/hz
        for s in (-1, 1):
            for i in range(n): M.put('roof', (-wide/2+wide*(i+.5)/n, y-low, s*run), (ry(0) if s > 0 else ry(180)) @ rx(-(90-ang)), (wide/n/4, l/4, 1.), dull())
            post(M, (-wide/2, y-low+.02, s*(run-.12)), (wide/2, y-low+.02, s*(run-.12)), .8, False)
        M.put('ridge', (-wide/2, y+up+.02, 0), rz(-90), (1.2, wide/4, 1.2), dull())
        for t in (-1, 1):
            M.put('spike', (t*(wide/2-.1), y+up-.02, 0), np.diag([t, 1., 1.]), horns*1.15, 1.)
            [post(M, (t*(hx+side-.15), y-low, s*run), (t*(hx+side-.15), y+up, 0), .8, False) for s in (-1, 1)]
            M.put('gable', (t*hx, y-.34, 0), ry(90*t), (hz*2/4, up/2, 1.), dull()); post(M, (t*(hx+.08), y-.3, 0), (t*(hx+.08), y+up*.8, 0), .9, False)
    def window(M, x, y, z, a=0, k=1.): M.put('window', (x, y, z), ry(a), (k*1.1, k*1.1, 1.4), 1.)
    def door(M, x, y, z, a=0, k=1.): M.put('door', (x, y, z), ry(a), (k, k, 1.3), 1.); R = ry(a); [post(M, arr([x, y-.05, z])+R @ arr([s*.72*k, 0, .05]), arr([x, y+2.3*k, z])+R @ arr([s*.72*k, 0, .05]), 1., False) for s in (-1, 1)]; post(M, arr([x, y+2.25*k, z])+R @ arr([-1.*k, 0, .06]), arr([x, y+2.25*k, z])+R @ arr([1.*k, 0, .06]), 1.1, False)
    def lamp(M, x, y, z, k=1.1): M.put('lamp', (x, y-.56*k, z), None, k, 1.); M.put('strap', (x, y-.02, z), None, (.25, .14, .5), .6, False)
    def box4(M, hx, hz, y, h, foot=True): wall(M, -hx, hz, hx, hz, y, h, foot); wall(M, hx, hz, hx, -hz, y, h, foot); wall(M, hx, -hz, -hx, -hz, y, h, foot); wall(M, -hx, -hz, -hx, hz, y, h, foot)
    # ---- a house of one floor
    M = new('house', light=.44); box4(M, 3.4, 2.7, 0, 3.); frame(M, 3.4, 2.7, 0, 3.); gable(M, 3.4, 2.7, 3.05, 2.1); door(M, -1.2, .0, 2.84); window(M, 1.5, 1.35, 2.80); window(M, 3.5, 1.35, .2, 90); window(M, -3.5, 1.35, -.2, -90); sign(M, 0, 3.15, 3.66, .6); lamp(M, .2, 2.5, 3.25); M.put('barrel', (3.0, 0, 3.3), None, .95, dull(), False); M.put('sack', (2.2, 0, 3.25), ry(20), 1., dull(), False)
    # ---- two floors, the upper one hangs over the street
    M = new('tall', light=.44); box4(M, 3.2, 2.7, 0, 3.); frame(M, 3.2, 2.7, 0, 3.); box4(M, 3.5, 3.1, 3.05, 2.7, False); frame(M, 3.5, 3.1, 3.05, 2.7); gable(M, 3.5, 3.1, 5.8, 2.4); door(M, 1.1, 0, 2.84); window(M, -1.4, 1.35, 2.80); [window(M, x, 4.0, 3.2) for x in (-1.9, 1.9)]; window(M, 3.62, 4.0, 0, 90); window(M, -3.62, 4.0, 0, -90); sign(M, 0, 5.85, 4.06, .7); lamp(M, -.3, 2.95, 3.5); M.put('paper', (2.5, 1.55, 3.45), ry(90), 1.25, 1., False); post(M, (2.5, 2.9, 2.9), (2.5, 2.9, 3.9), .6, False)
    # ---- where the knights sleep: long and low, shields over the doors
    M = new('barracks', light=.44); box4(M, 8., 3.2, 0, 3.2); frame(M, 8., 3.2, 0, 3.2, 1.25); gable(M, 8., 3.2, 3.25, 2.5, horns=1.7)
    for x in (-4.6, 4.6): door(M, x, 0, 3.34, 0, 1.1); sign(M, x, 3.35, 4.2, .66)
    for x in (-7., -2.2, 0, 2.2, 7.): window(M, x, 1.5, 3.3)
    for x in (-2.7, 2.7): post(M, (x, 0, 3.3), (x, 3.2, 3.3), 1.2); lamp(M, x*.45, 2.75, 3.9)
    # ---- the forge: three walls, a hearth with a chimney, his anvil; the sparks are made in the game
    M = new('forge', light=.48); wall(M, 4.4, 3.2, 4.4, -3.2, 0, 3.3); wall(M, 4.4, -3.2, -4.4, -3.2, 0, 3.3, True, 'clay'); wall(M, -4.4, -3.2, -4.4, 3.2, 0, 3.3)
    wall(M, -4.25, -3.05, 4.25, -3.05, 0, 3.3); wall(M, 4.25, -3.2, 4.25, 3.2, 0, 3.3); wall(M, -4.25, 3.2, -4.25, -3.2, 0, 3.3)                                                                          # inside
    frame(M, 4.4, 3.2, 0, 3.3, 1.3); gable(M, 4.4, 3.2, 3.35, 2.3, horns=1.5); [post(M, (x, 0, 3.2), (x, 3.3, 3.2), 1.5) for x in (-1.6, 1.6)]
    for i, (w, d, y) in enumerate(((.62, 7.5, -.1), (.62, 7.5, .85), (.55, 6.5, 2.4), (.48, 5.5, 3.35), (.42, 5., 4.3), (.40, 4.8, 5.25), (.38, 4.5, 6.2))): M.put('brick', (-2.2, y, -2.1), None, (w*1.25, 1.02 if i > 1 else 1., d), dull())
    M.put('brick', (-2.2, 1.8, -2.1), None, (.78, .62, 6.), dull()); M.put('fire', (-2.2, .55, -.52), None, (1.0, .62, 1.), 1.); M.put('fire', (-2.2, 1.06, -1.0), rx(-90), (1.0, .5, 1.), 1.); M.put('anvil', (.6, .55, .8), ry(-20), 1.35, 1.); M.put('barrel', (.6, 0, .8), None, (.9, .5, .9), dull()); M.put('barrel', (2.6, 0, .3), None, 1.1, dull()); M.put('crate', (3.3, 0, -1.9), ry(8), 1.3, dull()); [M.put('strap', (1.1+.5*i, 1.3, -2.85), rz(4*i-6), (1., .75, 1.), dull(), False) for i in range(4)]; sign(M, 0, 3.55, 4.18, .85)
    # ---- the court of the bull: on a base of stone, two roofs, horns as high as a house. Its door stays shut: he sits in his yard
    M = new('court', light=.44)
    for s in (-1, 1): [M.put('brick', (-8+4*i, -.1, s*6.2), ry(0 if s > 0 else 180), (1.01, 1.3, 2.4), dull()) for i in range(5)]; [M.put('brick', (s*10.2, -.1, -4+4*i), ry(90*s), (1.01, 1.3, 2.4), dull()) for i in range(3)]
    for i, z in enumerate((8.4, 7.7, 7.0)): M.put('brick', (0, -.55+.4*i, z), None, (1.9, 1., 2.2), dull())
    for k in range(3): [M.put('board', (-9.9+.66*i, 1.2, -6.1+4*k+.05), rx(90), (.99, 1.05, 1.), dull(), False) for i in range(0)]
    M.put('clay', (0, 1.16, 6.2), rx(-90), (5.1, 3.1, .6), .55)
    wall(M, -8.6, 4.2, 8.6, 4.2, 1.2, 4.2, False); wall(M, 8.6, 4.2, 8.6, -4.8, 1.2, 4.2, False); wall(M, 8.6, -4.8, -8.6, -4.8, 1.2, 4.2, False); wall(M, -8.6, -4.8, -8.6, 4.2, 1.2, 4.2, False)
    for x in (-9.4, -5.6, -2.3, 2.3, 5.6, 9.4): post(M, (x, 1.1, 5.7), (x, 5.5, 5.7), 2.2); M.put('brick', (x, 1.1, 5.7), None, (.2, .4, 4.2), dull(), False)
    for x in (-8.6, 8.6): post(M, (x, 1.1, -4.8), (x, 5.4, -4.8), 1.8)
    post(M, (-10, 5.5, 5.7), (10, 5.5, 5.7), 2.); post(M, (-8.6, 3.2, 4.3), (8.6, 3.2, 4.3), 1.2, False)
    for s in (-1, 1):                                                                                                                                                                                    # the lower roof: a skirt round the upper floor
        [M.put('roof', (-9+4.5*i, 5.0, s*7.1+.3), (ry(0) if s > 0 else ry(180)) @ rx(-62), (1.13, 1.0, 1.1), dull()) for i in range(5)]; [M.put('roof', (s*11.2, 5.0, -4.4+4.6*i), ry(90*s) @ rx(-62), (1.15, 1.0, 1.1), dull()) for i in range(3)]
        for t in (-1, 1): M.put('spike', (s*11.0, 5.0, t*6.9+.3), np.diag([s, 1., 1.]), 2.1, 1.)
    box_ = [(-7.4, 3.6, 7.4, 3.6), (7.4, 3.6, 7.4, -3.6), (7.4, -3.6, -7.4, -3.6), (-7.4, -3.6, -7.4, 3.6)]; [wall(M, *q, 6.6, 2.5, False) for q in box_]; frame(M, 7.4, 3.6, 6.6, 2.5, 1.5); gable(M, 7.4, 3.6, 9.1, 3.2, 1.3, 3.4, 1.1)
    for x in (-5.5, -3.3, 3.3, 5.5): window(M, x, 7.3, 3.72, 0, 1.15); window(M, x*1.25, 2.3, 4.32, 0, 1.3)
    door(M, -.78, 1.2, 4.34, 0, 1.45); door(M, .78, 1.2, 4.34, 0, 1.45); sign(M, 0, 9.0, 5.0, 1.5); [lamp(M, x, 5.2, 6.1, 1.9) for x in (-4., 4.)]
    # ---- the market
    def stall(name, goods):
        M = new(name, light=.7)
        for x in (-1.8, 1.8): post(M, (x, 0, -.9), (x, 2.8, -.9), .8); post(M, (x, 0, 1.0), (x, 2.2, 1.0), .8)
        M.put('awning', (0, 2.9, -1.05), rx(12), (1.0, 1., 1.02), 1.); M.put('awning', (0, 2.9, -1.05), rx(12), (1.0, 1., 1.02), .8, False, 0., True); [M.put('board', (-1.8, .95, z), rz(-90) @ ry(90), (.8, .9, 1.4), dull()) for z in (.15, .68)]; M.put('clay', (0, .0, .85), None, (.86, .22, .6), .8); goods(M); return M
    def veg(M): [M.put('green', (x, 1.02, z), ry(40*x), 1.25, dull(), False) for x, z in ((-1.4, .2), (-1.0, .55), (-.6, .2), (-1.3, .75))]; M.put('crate', (.9, 0, 1.5), ry(6), (1., .7, 1.), dull()); [M.put('green', (.9+a, .55, 1.5+b), None, 1.2, dull(), False) for a, b in ((-.2, .1), (.2, -.1))]; M.put('sack', (.5, 1., .3), None, .8, dull()); M.put('sack', (1.25, 1., .35), ry(60), .8, dull())
    def pots(M): [M.put('pot', (x, 1., .3), ry(50*x), k, dull()) for x, k in ((-1.2, .75), (-.1, .6), (.9, .8))]; [M.put('bowl', (x, 1.02, .72), None, 1.1, 1., False) for x in (-1.5, -.9, .3, 1.4)]; M.put('barrel', (-1.5, 0, 1.6), None, .9, dull()); lamp(M, 1.1, 2.3, 1.)
    stall('stall', veg); stall('stall2', pots)
    # the noodle kitchen: a brick stove with two big pots, a counter, a hanging sign
    M = new('kitchen', light=.7)
    for x in (-2.3, 2.3): post(M, (x, 0, -1.1), (x, 3.3, -1.1), 1.); post(M, (x, 0, 1.2), (x, 2.7, 1.2), 1.)
    [M.put('roof', (-1.35+2.7*i, 2.55, 1.75), rx(-72), (.69, .84, 1.), dull()) for i in range(2)]; [M.put('roof', (-1.35+2.7*i, 2.55, 1.75), rx(-72), (.69, .84, 1.), .5, False, 0., True) for i in range(0)]; post(M, (-2.7, 3.35, -1.1), (2.7, 3.35, -1.1), 1.); M.put('brick', (0, -.1, -.55), None, (1., 1., 3.6), dull()); M.put('fire', (-.9, .1, .20), None, (.42, .28, 1.), 1.); M.put('fire', (.9, .1, .20), None, (.42, .28, 1.), 1.); [M.put('pot', (x, .8, -.55), None, 1.25, dull()) for x in (-.9, .9)]
    [M.put('board', (-2.1, 1.0, z), rz(-90) @ ry(90), (.7, 1.05, 1.5), dull()) for z in (.95, 1.4)]; M.put('clay', (0, 0, 1.3), None, (1., .24, .6), .8); [M.put('bowl', (x, 1.07, 1.15+.1*(i % 2)), None, 1.3, 1., False) for i, x in enumerate((-1.6, -1.1, .2, 1.3))]; M.put('paper', (-1.9, 1.2, 1.85), None, 1.2, 1.); M.put('spike', (2.6, 3.3, -1.1), None, 1.2, 1.); M.put('spike', (-2.6, 3.3, -1.1), np.diag([-1., 1, 1]), 1.2, 1.); lamp(M, .0, 2.6, 1.6); lamp(M, 1.6, 2.6, 1.6)
    # ---- small things
    M = new('well', light=.8); [M.put('brick', (np.cos(a)*.95, -.1, np.sin(a)*.95), ry(90-np.degrees(a)), (.20, 1., 1.3), dull()) for a in np.arange(8)/8*tau]; M.put('clay', (0, .35, .8), rx(-90), (.4, .4, .5), arr([.25, .42, .55])); [post(M, (s*1.1, 0, 0), (s*1.1, 2.6, 0), 1.) for s in (-1, 1)]; post(M, (-1.3, 2.2, 0), (1.3, 2.2, 0), .9); [M.put('roof', (0, 2.45, s*.95), (ry(0) if s > 0 else ry(180)) @ rx(-58), (.75, .29, .8), dull()) for s in (-1, 1)]; M.put('barrel', (0, 1.25, 0), None, .45, dull())
    M = new('lantern', light=1.); post(M, (0, 0, 0), (0, 3.3, 0), 1.); post(M, (-.15, 3.1, 0), (.95, 3.1, 0), .7); lamp(M, .75, 3.0, 0, 1.35); M.put('spike', (0, 3.2, 0), ry(180), .8, 1.); M.put('brick', (0, -.1, 0), None, (.14, .35, 2.2), dull())
    M = new('dummy', light=1.); post(M, (0, 0, 0), (0, 2.1, 0), 1.); post(M, (-.85, 1.5, 0), (.85, 1.5, 0), .8); M.put('sack', (0, .75, 0), None, (1.25, 1.35, 1.25), dull()); M.put('sack', (0, 1.72, 0), ry(90), .85, dull()); M.put('strap', (-.3, 1.15, .42), rz(-90), (1.2, .25, 1.), 1., False)
    M = new('target', light=1.); [post(M, (s*.75, 0, -.35), (s*.1, 2.2, 0), .7) for s in (-1, 1)]; post(M, (0, 0, .7*-1.1), (0, 1.9, -.1), .7); M.put('wheel', (0, 1.35, .08), None, 1.35, 1.); M.put('straw', (0, 1.35, -.02), rx(90), (.62, .30, .62), 1.); M.put('lamp', (0, 1.35, .17), rx(90), (.5, .10, .5), arr([.8, .5, .5]))
    M = new('pile', light=.9); M.put('crate', (-.6, 0, 0), ry(5), 1.1, dull()).put('crate', (.5, 0, .1), ry(-9), 1.1, dull()).put('crate', (-.1, .88, 0), ry(20), .95, dull()).put('sack', (-.2, 0, .85), ry(30), 1.1, dull()).put('sack', (.9, 0, .85), ry(100), .95, dull()).put('barrel', (1.15, 0, -.5), None, .95, dull())
    M = new('trough', light=1.); [M.put('board', (-1.5, .42, s*.33), rz(-90), (.75, .75, 1.3), dull()) for s in (-1, 1)]; M.put('board', (-1.5, .2, 0), rz(-90) @ ry(90), (.95, .75, 1.3), dull()); M.put('clay', (0, .5, .30), rx(-90), (.73, .15, .4), arr([.25, .42, .55])); [M.put('board', (s*1.5, .05, 0), ry(90), (1.05, .17, 1.3), dull()) for s in (-1, 1)]
    M = new('hay', light=.9); M.put('straw', (0, 0, 0), None, 1.45, 1.).put('straw', (.9, 0, .7), ry(70), .7, dull()); post(M, (-.9, 0, .9), (-.35, 2.2, .1), .45)
    M = new('anvil', light=1.); M.put('barrel', (0, 0, 0), None, (.95, .5, .95), dull()).put('anvil', (0, .55, 0), None, 1.4, 1.)
    M = new('table', light=1.); [M.put('board', (-1.1, .82, z), rz(-90) @ ry(90), (1., .55, 1.3), dull()) for z in (-.33, .33)]; [post(M, (x, 0, z), (x, .8, z), .6) for x in (-.85, .85) for z in (-.4, .4)]; [M.put('bowl', (x, .88, z), None, 1.2, 1., False) for x, z in ((-.6, .2), (.5, -.2), (.1, .25))]; [M.put('barrel', (x, 0, z), None, (.55, .42, .55), dull()) for x, z in ((-.5, 1.05), (.6, 1.1), (0, -1.1))]
    M = new('fence', light=1.); [post(M, (x, 0, 0), (x, 1.15, 0), .9) for x in (-1.9, 0, 1.9)]; [post(M, (-2, y, .08), (2, y, .08), .65) for y in (.5, .95)]
    M = new('tower', light=.45)
    for x in (-1, 1):
        for z in (-1, 1): post(M, (x*2.1, 0, z*2.1), (x*1.6, 7.4, z*1.6), 1.6)
    for a in range(4): R = ry(90*a); [post(M, R @ arr([-2.0, y, 2.0-.06*y]), R @ arr([2.0, y+2.3, 1.95-.06*y]), .8, False) for y in (.4, 3.2)]; post(M, R @ arr([-1.9, 3., 1.9]), R @ arr([1.9, 3., 1.9]), 1.); wall(M, *(R @ arr([-2., 0, 2.]))[[0, 2]], *(R @ arr([2., 0, 2.]))[[0, 2]], 7.3, 1.2, False); post(M, R @ arr([2., 7.2, 2.]), R @ arr([2., 10., 2.]), 1.)
    M.put('clay', (0, 7.3, 2.), rx(-90), (1., 1., .8), .6); gable(M, 2., 2., 9.9, 1.5, .7, 1.5, .6); lamp(M, 0, 9.5, 1.9, 1.5); sign(M, 0, 7.9, 2.2, .6)
    M = new('statue', light=.7); [M.put('brick', (0, -.1+.95*i, 0), ry(0), (.72-.1*i, 1., 7.5-1.*i), dull()) for i in range(2)]; M.put('bull', (0, 1.75, 0), None, 1.0, 1.7); sign(M, 0, .9, 1.42, .55)
    for M in L: M.done()
    for M in L: M.shade()
    return L, {'about': 'art/sky/forge/bulltown.py', 'at': {}}
if __name__ == '__main__': import scenery; scenery.build(globals(), __file__)
