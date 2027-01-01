"""SIVARRE, THE TIDEGLASS DUELLIST - the whole figure: body, shell armour, coat, plume and the long sabre Moonrazor.
   python3 art/sky/duel/build.py   ->  web/sky/assets/beasts/sivarre.pack
3.6 m from heel to helm, y up, it looks to +z, its own left is +x. Arms hang out at 40 degrees, all bones without a turn: web/sky/combat/duel/body.js turns them.
An original design: a fencing master of a drowned court in mother-of-pearl; a scallop shell stands up behind the closed mask, a sea-silk plume falls from it, the coat ends in heron tails."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..')]
from shape import *; from pack3d import pack
sin, cos, pi = np.sin, np.cos, np.pi
ARM = np.array([sin(np.radians(40)), -cos(np.radians(40)), 0]); UP, FORE = .62, .58
sh = np.array([.37, 2.70, -.02]); el = sh+ARM*UP; wr = el+ARM*FORE
B = [('hips', -1, 0, 1.86, 0), ('spine', 0, 0, 2.06, 0), ('chest', 1, 0, 2.34, -.01), ('neck', 2, 0, 2.84, -.02), ('head', 3, 0, 3.00, .0)]
for s, k in ((1, 'l'), (-1, 'r')):
    i = len(B); B += [('shoulder_'+k, 2, .09*s, 2.72, 0), ('upper_'+k, i, sh[0]*s, sh[1], sh[2]), ('fore_'+k, i+1, el[0]*s, el[1], el[2]), ('hand_'+k, i+2, wr[0]*s, wr[1], wr[2])]
for s, k in ((1, 'l'), (-1, 'r')):
    i = len(B); B += [('thigh_'+k, 0, .185*s, 1.80, 0), ('shin_'+k, i, .185*s, .99, .02), ('foot_'+k, i+1, .185*s, .17, -.03), ('toe_'+k, i+2, .185*s, .05, .20)]
B.append(('sword', [b[0] for b in B].index('hand_r'), 0, 0, 0))
# the coat: six tails round the belt, each of three bones; the plume of four
TAILS = [('a', 30, .74), ('b', 92, 1.12), ('c', 150, 1.52), ('d', 210, 1.52), ('e', 268, 1.12), ('f', 330, .74)] # name, where (degrees from the front to its left), how long
WAIST = lambda a: np.array([.245*sin(a), 1.90, .200*cos(a)-.005])
for k, deg, L in TAILS:
    a = np.radians(deg); p, d = WAIST(a), unit(np.array([.34*sin(a), -1, .34*cos(a)]))
    for j in range(3): q = p+d*L*j/3; B.append((f'coat_{k}{j}', 0 if j == 0 else len(B)-1, *q))
PL = [np.array(p) for p in ((0, 3.40, -.16), (0, 3.44, -.44), (0, 3.28, -.72), (0, 3.02, -.92))]
for j, p in enumerate(PL): B.append((f'plume_{j}', [b[0] for b in B].index('head') if j == 0 else len(B)-1, *p))
M = Mesh(B); at = {b[0]: np.array(b[2:5], float) for b in B}
# ---- colours (as you see them)
PEARL, PEARL2, SHADE = np.array([.93, .92, .90]), np.array([.80, .88, .90]), np.array([.56, .62, .70]); ROSE = np.array([.95, .84, .84]); DEEP, TEAL, FOAM = np.array([.045, .17, .23]), np.array([.07, .33, .40]), np.array([.80, .93, .92]); INK = np.array([.10, .13, .19]); BRASS, BRASS2 = np.array([.80, .67, .40]), np.array([.52, .40, .24]); STEEL, EDGE = np.array([.72, .80, .86]), np.array([.95, .99, 1])
def nacre(u, v, ribs=0, k=.9): # mother of pearl: cool and rosy by turns, the grooves of the shell darker
    c = mix(PEARL, PEARL2, .5+.5*sin(u*7+v*4)); c = mix(c, ROSE, soft(sin(u*5-v*6+1), .2, 1)*.55)
    if ribs: c = mix(c, SHADE, soft(np.abs(((u*ribs) % 1)-.5), .36, .5)*.62)
    return c*(1-(1-k)*soft(v, .6, 1))[:, None]
def solid(name, f, n, m, axis, col, W, thick=.02, rim=BRASS):
    (V, F, u, v), (R, E, ru, rv) = plate(f, n, m, thick); A = np.atleast_2d(np.asarray(axis, float)); F = out(V, F, A)
    M.add(V, F, col(u, v), W(u, v, V) if callable(W) else W); M.add(R, E, np.broadcast_to(rim, (len(R), 3)), W(ru, rv, R) if callable(W) else W)
W = M.weights
def by2(a, b, k): return lambda n: None
flipx = lambda V: V*[-1, 1, 1]

# ------------------------------------------------------------------ the body under the armour
def bodyW(V):
    y = V[:, 1]; h, s, c, n = 1-soft(y, 1.90, 2.12), soft(y, 1.90, 2.12)*(1-soft(y, 2.16, 2.40)), soft(y, 2.16, 2.40)*(1-soft(y, 2.80, 2.92)), soft(y, 2.80, 2.92); return W(len(V), hips=h, spine=s, chest=c, neck=n)
ys = [1.66, 1.76, 1.88, 2.02, 2.14, 2.28, 2.44, 2.60, 2.72, 2.80, 2.90, 3.04]; rx = [.13, .205, .228, .188, .154, .182, .240, .285, .290, .165, .088, .082]; rz = [.11, .16, .172, .146, .124, .145, .18, .188, .150, .115, .090, .088]; oz = [0, -.005, -.005, 0, .005, .005, .0, -.01, -.02, -.02, -.01, 0]
V, F, t, a = loft(np.c_[np.zeros(12), ys, oz], rx, rz, 16, n=17, p=2.2); M.add(V, F, mix(INK, TEAL*.6, .5+.5*cos(a*8)*.5), bodyW(V))
# three waist bands that overlap like a lobster's tail
for j, (y, w, d) in enumerate([(1.985, .200, .158), (2.075, .172, .142), (2.165, .170, .142)]):
    P = np.array([[0, y-.055, .003], [0, y, .003], [0, y+.05, .003]]); V, F, t, a = loft(P, [w+.030, w+.022, w+.004], [d+.030, d+.022, d+.004], 18, cap=(False, False), p=2.1); M.add(V, F, mix(nacre(a/6.28, t), SHADE, soft(t, .25, 0)*.25), bodyW(V))
    V, F, t, a = loft(np.array([[0, y-.066, .003], [0, y-.050, .003]]), [w+.030, w+.033], [d+.030, d+.033], 18, cap=(False, False), p=2.2); M.add(V, F, BRASS, bodyW(V))
# breast and back plate: a keel in the middle, ribs that run together at the waist like a shell
def chest(front):
    def f(u, v):
        s = (u-.5)*2; a = s*(1.42 if front else 1.50)+(0 if front else pi); top = 2.745-.06*(1-np.abs(s))**2 if front else 2.79-.0*s; y = (2.235-(.055*(1-np.abs(s))**1.3 if front else .02))*(1-v)+top*v; k = spline(y, ys, np.c_[rx, rz, oz]); grow = .030+.016*sin(v*pi)+(.022*np.exp(-(s/.16)**2)*sin(v*pi)**.7 if front else .012*np.exp(-(s/.13)**2)); full = (.036*np.exp(-((np.abs(s)-.42)/.3)**2-((v-.60)/.26)**2) if front else 0)
        return np.c_[(k[:, 0]+grow)*sin(a), y, k[:, 2]+(k[:, 1]+grow+full)*cos(a)]
    return f
for front in (1, 0): solid('chest', chest(front), 15, 9, np.c_[np.zeros(9), np.linspace(2.2, 2.8, 9), np.zeros(9)], lambda u, v: nacre(u, 1-v, 8), lambda u, v, V: bodyW(V))
# the gem in the middle of the breast, a small brass fan round it
V, F, u, v = leaf(lambda u, v: np.c_[.052*(u-.5)*2*sin(v*pi)**.6, 2.50+.085*(v-.5)*2, .262+.03*cos((u-.5)*pi)*sin(v*pi)], 5, 5); M.add(V, out(V, F, np.array([[0, 2.5, .1]])), mix(BRASS, [.55, .95, .92], .6), 'chest')
# the collar: a scallop that stands up behind the neck, open in front
def collar(u, v):
    a = (u-.5)*2*2.25+pi; lobes = 1+.055*np.abs(cos(u*pi*9))*v; r = (.150+.115*v**1.2)*lobes; h = 2.765+(.235*v*(.55+.45*soft(np.abs(u-.5), .5, .12)))*lobes; return np.c_[r*1.16*sin(a), h, -.03+r*cos(a)]
solid('collar', collar, 28, 5, [[0, 2.7, -.02], [0, 3.0, -.02]], lambda u, v: nacre(u, 1-v, 9), 'chest', .014); V, F, u, v = leaf(lambda u, v: collar(u, v)*[.97, 1, .97]-[0, .004, 0], 28, 4); F = out(V, F, np.array([[0, 2.7, -.02], [0, 3.0, -.02]]))[:, ::-1]; M.add(V, F, mix(TEAL, DEEP, v), 'chest')

for s in (1, -1):
    def mantle(u, v, s=s): a = .25+2.55*u; r = .15+.20*v*(1+.05*np.abs(cos(u*pi*6))); return np.c_[s*r*1.10*sin(a), 2.815-.085*v**1.5+.012*cos(u*pi*12)*v, -.02+r*.80*cos(a)]
    solid('mantle', mantle, 25, 5, [[s*.12, 2.5, -.02]], lambda u, v: nacre(u, 1-v, 6), lambda u, v, V, s=s: W(len(V), chest=1-.35*v, **{'shoulder_'+('l' if s > 0 else 'r'): .35*v}), .012)
# ------------------------------------------------------------------ the helm: a smooth closed mask, and a scallop shell that stands up behind it
H = at['head']; hy = [2.93, 2.965, 3.02, 3.10, 3.19, 3.28, 3.36, 3.42, 3.455]; hx = [.035, .068, .105, .138, .152, .150, .128, .082, .02]; hz = [.05, .09, .125, .150, .165, .168, .146, .095, .02]; ho = [.07, .06, .045, .025, .012, .0, -.01, -.015, -.02]
V, F, t, a = loft(np.c_[np.zeros(9), hy, ho], hx, hz, 18, n=15); s = sin(a); keel = soft(s, .80, 1)*soft(V[:, 1], 2.93, 3.05)*(1-soft(V[:, 1], 3.26, 3.44)); V[:, 2] += .034*keel; cheek = soft(s, .2, .7)*(1-soft(s, .86, .98))*np.exp(-((V[:, 1]-3.20)/.035)**2); V[:, 2] -= .026*cheek
front = soft(s, .15, .6)*soft(V[:, 1], 2.95, 3.05)*(1-soft(V[:, 1], 3.15, 3.2)); M.add(V, F, mix(mix(nacre(a/6.28, 1-t), SHADE*.45, cheek*.9), SHADE*.9, front*soft(np.abs(((cos(a)*6) % 1)-.5), .3, .5)*.5), 'head')
kl = np.linspace(2.945, 3.262, 12); q = spline(kl, hy, np.c_[hz, ho]); V, F, t, a = loft(np.c_[0*kl, kl, q[:, 0]+q[:, 1]+.034*soft(kl, 2.93, 3.05)*(1-soft(kl, 3.26, 3.44))+.001], .0045+.004*sin(np.linspace(0, pi, 12)), np.full(12, .008), 5); M.add(V, F, BRASS, 'head')
# brow: a brass line that dips to the bridge, like a closed eyelid
def brow(u, v): s = (u-.5)*2; a = s*1.25; y = 3.268-.030*(1-np.abs(s))**2+.022*(v-.5)-.012*np.abs(s)**2; k = spline(y, hy, np.c_[hx, hz, ho]); g = .012+.012*sin(v*pi)+.030*np.exp(-(s/.13)**2); return np.c_[(k[:, 0]+g)*sin(a), y, k[:, 2]+(k[:, 1]+g)*cos(a)]
V, F, u, v = leaf(brow, 15, 4); M.add(V, out(V, F, np.array([[0, 3.25, 0]])), BRASS, 'head')
def fan(back):
    def f(u, v):
        a = (u-.5)*2*1.30; r = (.10+.285*v)*(1+.060*v*np.abs(cos(u*pi*7))-.02*v)*(1-.14*np.abs(u-.5)*2*v); groove = .012*cos(u*pi*14)*v; return np.c_[r*sin(a)*.98, 3.235+r*cos(a)*1.02, -.055-.115*v**1.4+groove-back*.016]
    return f
V, F, u, v = leaf(fan(0), 29, 6); N = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]).sum(0); F = F if N[2] > 0 else F[:, ::-1]; M.add(V, F, nacre(u, 1-v, 7), 'head'); V, F, u, v = leaf(fan(1), 29, 5); N = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]).sum(0); F = F if N[2] < 0 else F[:, ::-1]; M.add(V, F, mix(PEARL2*.8, TEAL, soft(1-v, .2, .9)), 'head')
u = np.linspace(0, 1, 43); e = fan(0)(u, np.ones(43)); V, F, t, a = loft(e+[0, 0, -.008], np.full(43, .0125), np.full(43, .0125), 5); M.add(V, F, BRASS, 'head') # its edge

# ------------------------------------------------------------------ arms: on its left side, then mirrored
def both(make):
    for s, k in ((1, 'l'), (-1, 'r')): make(s, k)
side = lambda V, s: V if s > 0 else flipx(V)
def put(V, F, C, w, s): M.add(side(V, s), F if s > 0 else F[:, ::-1], C, w)
def armW(V, s, k): q = (side(V, s)-[0, 0, 0]); d = (V-sh) @ ARM; a, f = soft(d, -.10, .06), soft(d, UP-.08, UP+.08); h = soft(d, UP+FORE-.04, UP+FORE+.04); return W(len(V), **{'shoulder_'+k: 1-a, 'upper_'+k: a*(1-f), 'fore_'+k: f*(1-h), 'hand_'+k: h})
def arm(s, k):
    P = np.array([sh-ARM*.13-[.05, -.02, 0], sh, sh+ARM*.16, sh+ARM*.34, el-ARM*.07, el, el+ARM*.10, el+ARM*.24, el+ARM*.42, wr]); V, F, t, a = loft(P, [.085, .112, .100, .088, .072, .072, .082, .084, .064, .050], [.095, .115, .104, .092, .074, .074, .084, .082, .060, .042], 10, n=17); put(V, F, mix(TEAL, DEEP, .5+.5*sin(t*46)*.6), armW(V, s, k), s)
    def sleeve(u, v, r0, r1, d0, d1, a0, span, out_=.012, ridge=0): # a plate round the arm; a0: where its middle looks, from forward to the outside
        a = a0+(u-.5)*span; d = d0+(d1-d0)*v; r = r0+(r1-r0)*v+out_*sin(v*pi)+ridge*np.exp(-((u-.5)/.09)**2)*sin(v*pi)**.5; c = el+ARM*d[:, None]; f = np.array([0, 0, 1.]); o = np.cross(f, ARM)*-1; o = o if o[0] > 0 else -o; return c+r[:, None]*(cos(a)[:, None]*f+sin(a)[:, None]*o)
    def add(f, n, m, col, rim=BRASS, th=.014):
        (V, F, u, v), (R, E, ru, rv) = plate(f, n, m, th); ax = np.array([sh, el, wr]); ax = np.concatenate([np.linspace(sh-ARM*.1, el, 12), np.linspace(el, wr+ARM*.05, 12)]); put(V, out(V, F, ax), col(u, v), armW(V, s, k), s); put(R, E, np.broadcast_to(rim, (len(R), 3)), armW(R, s, k), s)
    add(lambda u, v: sleeve(u, v, .108, .088, -.37, -.10, 1.2, 3.0), 9, 4, lambda u, v: nacre(u, v, 3)) # on the upper arm
    add(lambda u, v: sleeve(u, v, .090, .070, .10, .50, 1.5, 4.9, .016, .016), 13, 5, lambda u, v: nacre(u, v, 5)) # the forearm
    add(lambda u, v: sleeve(u, v, .074, .112, .46, .60, 1.5, 4.9, 0), 13, 3, lambda u, v: nacre(u, 1-v, 5)) # the cuff opens like a small shell
    def cop(u, v): a = (u-.5)*2*1.25; r = .03+.105*v*(1+.07*np.abs(cos(u*pi*5))); c = el+np.array([.072, .022, -.045]); n = unit(np.array([.72, .55, -.55])); x = unit(np.cross(n, [0, 0, 1])); y = np.cross(x, n); return c+n*(.030-.055*v[:, None]**2)+r[:, None]*(sin(a)[:, None]*x-cos(a)[:, None]*y)
    add(cop, 15, 4, lambda u, v: nacre(u, 1-v, 5))
    # the hand: a palm, four fingers round the grip and a thumb. The grip runs forward (z) through `g`
    g = wr+ARM*.125; o = np.cross([0, 0, 1.], ARM); o = o if o[0] > 0 else -o; inn = -o # o: the back of the hand looks out
    V, F, t, a = loft(np.array([wr-ARM*.02, wr+ARM*.04, wr+ARM*.10, wr+ARM*.135])+o*.022, [.036, .034, .032, .024], [.044, .064, .070, .066], 8, p=2.6); put(V, F, mix(INK, TEAL, .35), 'hand_'+k, s)
    for j, z in enumerate((.052, .018, -.016, -.048)):
        P = np.array([g+o*.034+ARM*.005, g+o*.030+ARM*.040, g+inn*.006+ARM*.050, g+inn*.038+ARM*.026, g+inn*.040-ARM*.008])+[0, 0, z]; V, F, t, a = loft(P, [.0175, .018, .017, .016, .012], [.0165]*4+[.011], 6, fwd=(0, 0, 1)); put(V, F, mix(INK, TEAL, .2+.25*t), 'hand_'+k, s)
        V, F, u, v = leaf(lambda u, v: g+o*(.056+.010*sin(v*pi)[:, None]-.008*(2*u[:, None]-1)**2)+ARM*(-.035+.07*v)[:, None]+np.array([0, 0, 1.])*(z+(u-.5)*.032)[:, None], 3, 3); put(V, out(V, F, g[None]), nacre(u, v), 'hand_'+k, s)
    P = np.array([wr+ARM*.04+[0, 0, .045], wr+ARM*.075+[0, 0, .082]+inn*.01, g+[0, 0, .088]+inn*.030-ARM*.01, g+[0, 0, .080]+inn*.042+ARM*.018]); V, F, t, a = loft(P, [.022, .021, .018, .012], [.022, .021, .018, .012], 6); put(V, F, mix(INK, TEAL, .4), 'hand_'+k, s)
both(arm)
# the shoulders: great shells on the left (three, over each other), one small on the right
def shell(s, k, c, n, size, curl, lobes, weight, tip=(0, -1, 0)):
    n = unit(np.array(n, float)); y = unit(np.array(tip, float)-n*(n @ np.array(tip, float))); x = np.cross(y, n); c = np.array(c, float)
    def f(u, v): a = (u-.5)*2*1.18; r = size*(.14+.86*v)*(1+.05*v*np.abs(cos(u*pi*lobes))); g = .010*cos(u*pi*2*lobes)*v; return c+r[:, None]*(sin(a)[:, None]*x*1.05+cos(a)[:, None]*y)+n*(size*(.30-curl*(r/size)**2)+g)[:, None]
    (V, F, u, v), (R, E, ru, rv) = plate(f, 2*lobes*2+1, 6, .016); F = out(V, F, (c-n*size)[None]); put(V, F, nacre(u, 1-v, lobes), weight(V, k), s); put(R, E, np.broadcast_to(BRASS, (len(R), 3)), weight(R, k), s)
sw = lambda q: lambda V, k: W(len(V), **{'shoulder_'+k: np.full(len(V), 1-q), 'upper_'+k: np.full(len(V), q)})
shell(1, 'l', sh+[.060, .025, 0], (.86, .50, 0), .315, .62, 6, sw(.75)); shell(1, 'l', sh+[.020, .085, 0], (.62, .78, 0), .30, .66, 6, sw(.45), (.6, -.8, 0)); shell(1, 'l', sh+[-.075, .125, 0], (.30, .95, 0), .25, .62, 5, sw(.2), (1, -.3, 0))
shell(-1, 'r', sh+[.035, .035, 0], (.82, .57, 0), .245, .62, 5, sw(.6)); shell(-1, 'r', sh+[-.045, .095, 0], (.42, .9, 0), .215, .62, 5, sw(.25), (1, -.4, 0))

# ------------------------------------------------------------------ legs
def legW(V, k): y = V[:, 1]; a, b, c, d = soft(y, 1.86, 1.66), soft(y, 1.09, .90), soft(y, .24, .12), soft(V[:, 2], .14, .25)*soft(y, .22, .1); return W(len(V), **{'hips': 1-a, 'thigh_'+k: a*(1-b), 'shin_'+k: b*(1-c)*(1-d), 'foot_'+k: c*(1-d)*b, 'toe_'+k: d*b})
def leg(s, k):
    x = .185; P = np.array([[x-.04, 1.84, -.01], [x-.01, 1.72, -.005], [x, 1.50, .005], [x, 1.25, .01], [x, 1.06, .02], [x, .98, .024], [x, .86, .01], [x, .68, -.025], [x, .42, -.03], [x, .20, -.03]]); V, F, t, a = loft(P, [.125, .138, .126, .102, .080, .075, .077, .082, .056, .046], [.145, .155, .140, .113, .087, .081, .086, .094, .062, .052], 12, n=18); put(V, F, mix(INK, DEEP, .5+.5*sin(a*6)), legW(V, k), s)
    ax = np.concatenate([np.c_[np.full(20, x), np.linspace(1.9, .1, 20), np.zeros(20)]]); rows = P[:, 1][::-1], np.c_[[.125, .138, .126, .102, .080, .075, .077, .082, .056, .046], [.145, .155, .140, .113, .087, .081, .086, .094, .062, .052], P[:, 2]][::-1]
    def round_(u, v, y0, y1, a0, span, g, ridge=0, flare=0, dip=0): a = a0+(u-.5)*span; y = y0+(y1-y0)*v-dip*np.abs(u-.5)**1.5; q = spline(y, *rows); r = g+.012*sin(v*pi)+ridge*np.exp(-((u-.5)/.10)**2)+flare*v**3; return np.c_[x+(q[:, 0]+r)*sin(a), y, q[:, 2]+(q[:, 1]+r)*cos(a)]
    def add(f, n, m, col, th=.016, rim=BRASS): (V, F, u, v), (R, E, ru, rv) = plate(f, n, m, th); put(V, out(V, F, ax), col(u, v), legW(V, k), s); put(R, E, np.broadcast_to(rim, (len(R), 3)), legW(R, k), s)
    add(lambda u, v: round_(u, v, 1.62, 1.12, .35, 2.7, .018, .010, .010, .12), 11, 5, lambda u, v: nacre(u, v, 4)) # thigh
    add(lambda u, v: round_(u, v, .86, .24, 0, 3.5, .016, .022, .020, .05), 13, 6, lambda u, v: nacre(u, v, 4)) # shin
    def knee(u, v): a = (u-.5)*2*1.3; r = (.035+.115*v)*(1+.07*v*np.abs(cos(u*pi*5))); return np.c_[x+r*sin(a), .945+r*cos(a), .165-.07*v**2-.35*(r*sin(a))**2/.1*.5]
    add(knee, 21, 4, lambda u, v: nacre(u, 1-v, 5))
    # the shoe: long, with a ridge, its point a little up
    P = np.array([[x, .075, -.125], [x, .09, -.085], [x, .105, -.02], [x, .082, .08], [x, .058, .17], [x, .042, .25], [x, .040, .315]]); V, F, t, a = loft(P, [.030, .050, .056, .057, .055, .037, .006], [.045, .078, .100, .074, .050, .032, .008], 12, fwd=(0, 1, 0), n=12, p=2.3); V[:, 1] = np.maximum(V[:, 1], .004); put(V, F, mix(nacre(t, t, 5), BRASS, soft(np.abs(((t*5) % 1)-.5), .40, .5)*.8), legW(V, k), s)
both(leg)

# ------------------------------------------------------------------ belt, hip shells, coat and plume
V, F, t, a = loft(np.array([[0, 1.845, -.005], [0, 1.865, -.005], [0, 1.905, -.005], [0, 1.925, -.005]]), [.240, .252, .250, .234], [.190, .202, .200, .186], 22, cap=(False, False), p=2.2); M.add(V, F, mix(BRASS, BRASS2, .5+.5*cos(a*22)), 'hips')
V, F, u, v = leaf(lambda u, v: np.c_[.075*(u-.5)*2*sin(v*pi)**.5, 1.885+.075*(v-.5)*2, .200+.035*cos((u-.5)*pi)*sin(v*pi)**.5], 7, 6); M.add(V, out(V, F, np.array([[0, 1.885, .05]])), nacre(u, v, 5), 'hips')
for s in (1, -1): # a shell on each hip
    def hip(u, v, s=s): a = (u-.5)*2*1.05; r = .06+.255*v*(1+.05*np.abs(cos(u*pi*6))); z = r*sin(a); return np.c_[s*(.245+.10*v**.8-.25*z**2), 1.915-r*cos(a), z*.95]
    solid('hip', hip, 25, 5, [[0, 1.8, 0]], lambda u, v: nacre(u, 1-v, 6), lambda u, v, V, s=s: W(len(V), hips=1-.45*soft(1.85-V[:, 1], 0, .25), **{'thigh_'+('l' if s > 0 else 'r'): .45*soft(1.85-V[:, 1], 0, .25)}))
CHAIN = [(np.radians(d), L, k) for k, d, L in TAILS]
def coat(u, v, a0, a1, inner=0): # a0..a1: from where to where round the belt
    a = a0+(a1-a0)*u; deg = np.degrees(a); L = np.interp(deg, [-28, 28, 60, 92, 122, 152, 176, 184, 208, 238, 268, 300, 332], [.70, .74, .94, 1.14, 1.34, 1.66, 1.06, 1.06, 1.66, 1.34, 1.14, .94, .74]); L = L*(1+.03*np.abs(cos(u*3*pi))*v); r = 1+v*.80*(1+.25*sin(a)**2); fold = 1+.05*v*sin(a*17); drop = v*L
    return np.c_[.243*sin(a)*r*fold-inner*sin(a)*.006, 1.895-drop*.95, .197*cos(a)*r*fold-.005-inner*cos(a)*.006]
def coatW(u, v, a0, a1):
    a = a0+(a1-a0)*u; o = np.zeros((len(u), len(B))); near = np.array([np.abs(np.arctan2(sin(a-c), cos(a-c))) for c, _, _ in CHAIN]); k = np.exp(-(near/.42)**2); first = a0 < pi; k[[3, 4, 5] if first else [0, 1, 2]] = 0; k /= k.sum(0) # the two halves are not sewn together behind
    x = np.clip(v*3, 0, 3); w = np.stack([np.clip(1-np.abs(x-(j+.55)), 0, 1) for j in range(3)], 1); w[:, 2] += np.clip(x-2.55, 0, 1); w[:, 0] += np.clip(.55-x, 0, 1); w /= w.sum(1, keepdims=True); hold = np.clip(1-v*5, 0, 1); o[:, 0] = hold
    for i, (_, _, n) in enumerate(CHAIN):
        for j in range(3): o[:, M.by[f'coat_{n}{j}']] += k[i]*w[:, j]*(1-hold)
    return o
def dye(u, v): c = mix(DEEP, TEAL, soft(v, .05, .75)); c = mix(c, FOAM, soft(v+.05*sin(u*31), .80, .99)*.9); return mix(c, BRASS, soft(np.abs(v-.755), .016, .006)*.9)
for a0, a1 in ((np.radians(12), np.radians(177)), (np.radians(183), np.radians(348))):
    for inner in (0, 1):
        V, F, u, v = leaf(lambda u, v: coat(u, v, a0, a1, inner), 19, 11); F = out(V, F, np.c_[np.zeros(9), np.linspace(.6, 2, 9), np.zeros(9)]); M.add(V, F[:, ::-1] if inner else F, mix(dye(u, v)*.62, INK, .25) if inner else dye(u, v), coatW(u, v, a0, a1))
def plumeW(t): x = np.clip(t*3, 0, 3); return W(len(t), **{f'plume_{j}': np.clip(1-np.abs(x-j), 0, 1) for j in range(4)})
for j, (off, wide, drop) in enumerate([(0, .085, 0), (.06, .06, .07), (-.06, .06, .09), (.11, .035, .20), (-.11, .035, .17)]):
    P = np.array([p+[off*i*.55, -drop*i*.42, .02*i] for i, p in enumerate(PL)]+[PL[3]+[off*1.7, -.30-drop, .0]]); V, F, t, a = loft(P, [wide*.35, wide, wide*1.1, wide*.8, .003], [.018, .030, .030, .022, .003], 6, fwd=(0, .5, 1), n=11); M.add(V, F, mix(FOAM, TEAL*1.3, soft(t, .35, 1)*.75*(1 if j > 0 else .55)), plumeW(np.clip(t*1.08, 0, 1)))

# ------------------------------------------------------------------ Moonrazor. Its own place: the grip at 0, the blade up (+y), the edge to +z
S, glow = Mesh(B), Mesh(B)
bend = lambda y: -.16*(np.clip(y-.15, 0, 3)/2.3)**2 # it leans back a little, as a wave does before it breaks
n = 22; y = np.linspace(.17, 2.48, n); k = (y-.17)/2.31; w = .046*(1-.30*k)*(1-soft(k, .86, 1))+.0005; belly = .018*sin(k*pi)**2; th = .0125*(1-.5*k)*(1-soft(k, .9, 1))+.0005; z = bend(y)
V = np.concatenate([np.c_[0*y, y, z+w+belly], np.c_[th, y, z-.1*w], np.c_[th*.6, y, z-w], np.c_[-th*.6, y, z-w], np.c_[-th, y, z-.1*w]]); I = np.arange(5*n).reshape(5, n); F = np.concatenate([np.r_[np.c_[a[:-1], a[1:], b[:-1]], np.c_[b[:-1], a[1:], b[1:]]] for a, b in zip(I, np.roll(I, -1, 0))]); F = out(V, F, np.c_[0*y, y, z]); C = np.concatenate([np.tile(EDGE, (n, 1)), mix(STEEL, [.45, .66, .74], .5+.5*sin(k*19)), np.tile(STEEL*.7, (n, 1)), np.tile(STEEL*.7, (n, 1)), mix(STEEL, [.45, .66, .74], .5+.5*sin(k*19))]); S.add(V, F, C, 'sword')
V, F, t, a = loft(np.array([[0, -.36, .02], [0, -.30, .012], [0, -.1, 0], [0, .09, 0], [0, .13, 0]]), [.017, .020, .019, .021, .024], [.021, .025, .024, .025, .028], 8, n=12); S.add(V, F, mix(DEEP, BRASS, soft(np.abs(((t*11+a/6.28) % 1)-.5), .34, .46)), 'sword') # the grip, bound crosswise
V, F, t, a = loft(np.array([[0, -.45, .03], [0, -.42, .028], [0, -.385, .024], [0, -.35, .02]]), [.006, .034, .036, .018], [.006, .034, .036, .018], 8); S.add(V, F, mix(BRASS, PEARL, .3), 'sword')
a = np.linspace(-2.05, 2.05, 21); R = .255; P = np.c_[0*a, .175-R*.52*(cos(a)-.25)*1.0+.05, R*sin(a)*.86]; P = np.c_[0*a, .15+.20*(1-cos(a*.78)), .30*sin(a*.62)]; V, F, t, q = loft(P, .010+.016*cos(a*.72), .012+.030*cos(a*.72), 7, fwd=(1, 0, 0)); S.add(V, F, mix(BRASS, PEARL, soft(np.abs(t-.5), .5, .1)*.7), 'sword') # the guard: a thin moon, its horns towards the point
V, F, u, v = leaf(lambda u, v: np.c_[.030*(1-(2*v-1)**2)**.5*1.0+.002, .15+.075*(v-.5)*2*1.3, (u-.5)*2*.085*sin(v*pi)**.5], 7, 5)
for s in (1, -1): q = V*[s, 1, 1]; S.add(q, out(q, F, np.array([[0, .15, 0]])), nacre(u, v, 5), 'sword')
# ------------------------------------------------------------------ what gives light: the two slits of the mask, the line along the blade
for s in (1, -1):
    def eye(u, v): a = s*(.17+1.02*u); yy = 3.196+.030*sin(u*pi*.62)+(v-.5)*.016*sin((u*.94+.05)*pi)**.6; q = spline(yy, hy, np.c_[hx, hz, ho]); g = -.002-.012*sin(u*pi); return np.c_[(q[:, 0]+g)*sin(a), yy, q[:, 2]+(q[:, 1]+g+.004)*cos(a)]
    V, F, u, v = leaf(eye, 9, 3); glow.add(V, out(V, F, np.array([[0, 3.2, 0]])), np.ones(3), 'head')
V = np.concatenate([np.c_[np.full(n, s*.0005)+s*th*1.06, y, z-.1*w+d] for s in (1, -1) for d in (-.008, .008)]); I = np.arange(4*n).reshape(4, n); F = np.concatenate([np.r_[np.c_[a[:-1], a[1:], b[:-1]], np.c_[b[:-1], a[1:], b[1:]]] for a, b in ((I[0], I[1]), (I[2], I[3]))]); glow.add(V, out(V, F, np.c_[0*y, y, z]), np.ones(3), 'sword')

def part(name, m):
    V, N, C, J, w, F = m.done(); print(name, len(V), 'points', len(F), 'triangles', V.min(0).round(2), V.max(0).round(2)); return {'name': name, 'V': V, 'N': N, 'U': np.zeros((len(V), 2)), 'J': J, 'W': w, 'C': np.c_[lin(np.clip(C, 0, 1)), np.ones(len(V))], 'F': F}
# the sword hangs on its bone with the grip at the middle of the hand: its points are moved there
sword = [b[0] for b in B].index('sword'); grip = np.array([0, 1.2, 0]); B[sword] = ('sword', B[sword][1], *grip)
for m in (S, glow): m.parts = [(V+grip if w[0, sword] == 1 else V, N, C, w, F) for V, N, C, w, F in m.parts]
if __name__ == '__main__':
    pack([part('body', M), part('blade', S), part('light', glow)], {'bones': [[b[0], b[1], *(round(float(x), 5) for x in b[2:5])] for b in B]}, os.path.join(HERE, '../../../web/sky/assets/beasts/sivarre.pack'))
