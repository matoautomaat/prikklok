"""CLOUD GARDEN - how everybody moves. Writes web/sky/assets/moves.pack: only movements, for the skeleton in rig.py.

python moves.py [out.pack] [--check]        (plain numpy, takes some seconds)

A pose is a handful of numbers, written the way you would say it: "thigh 60 degrees up, knee bent 90, arm back".
Everything is in the axes of the body: +X its left, +Y up, +Z where it looks. What belongs to one side (arms, legs) is written
in the axes of the LEFT side for both: x = outwards. A clip is a list of poses in time, or a function of the time; solve()
makes bones of it: two-bone IK for feet and hands that touch something, angles for the rest, so a knee can never bend the wrong way.
"""
import sys, os, json, math, struct, gzip
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import rig
TAU = math.tau; FPS = 30
A = lambda *q: np.array(q, float)
unit = lambda v: v/max(np.linalg.norm(v), 1e-9)
mix = lambda a, b, t: a + (b-a)*t
clamp = lambda x, a, b: min(max(x, a), b)
def sm(a, b, x): x = clamp((x-a)/(b-a), 0., 1.); return x*x*(3-2*x)
s1 = lambda x: math.sin(TAU*x); c1 = lambda x: math.cos(TAU*x)

# ------------------------------------------------------------------ turning
def axis(u, deg):
    u = unit(np.asarray(u, float)); a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y, z = u; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s*K + (1-c)*(K @ K)
RX = lambda d: axis((1, 0, 0), d); RY = lambda d: axis((0, 1, 0), d); RZ = lambda d: axis((0, 0, 1), d)
def E(q): return RY(q[1]) @ RX(q[0]) @ RZ(q[2])                                     # (forward, to the left, over to the right)
def rv(R):                                                                          # a rotation as axis times degrees
    a = math.acos(clamp((np.trace(R)-1)/2, -1, 1))
    if a < 1e-6: return A(0, 0, 0)
    if a > 3.1: w, v = np.linalg.eigh((R+R.T)/2); return v[:, -1]*math.degrees(a)
    return A(R[2, 1]-R[1, 2], R[0, 2]-R[2, 0], R[1, 0]-R[0, 1])/(2*math.sin(a))*math.degrees(a)
def ROT(v): n = np.linalg.norm(v); return axis(v, n) if n > 1e-6 else np.eye(3)
def slerp(P, Q, t): return P if t <= 0 else Q if t >= 1 else P @ ROT(rv(P.T @ Q)*t)
def frame(a, b): a = unit(a); b = unit(b - a*(a @ b)); return np.stack([a, b, np.cross(a, b)], 1)

# ------------------------------------------------------------------ the skeleton
BONES = rig.BONES; NAMES = [b[0] for b in BONES]; PAR = {n: p for n, p, _, _ in BONES}; HD = {n: A(*h) for n, _, h, _ in BONES}
SH, EL, WR = A(*rig.SHOULDER), A(*rig.ELBOW), A(*rig.WRIST); HP, KN, AN, BL = A(*rig.HIP), A(*rig.KNEE), A(*rig.ANKLE), A(*rig.BALL)
UA, FA, L1, L2 = np.linalg.norm(EL-SH), np.linalg.norm(WR-EL), np.linalg.norm(KN-HP), np.linalg.norm(AN-KN)
D = unit(WR-EL); PALM = unit(np.cross(D, A(0, 0, 1)))                                # along the arm; where the palm looks (inwards), also the hinge of the elbow
HEEL = A(AN[0], 0, AN[2]-.046); MIR = np.diag([-1., 1, 1])
# round things on the bones: what touches the floor in a roll, and what the checks look at
PROXY = [('head', (0, .147, .008), .125), ('head', (0, .22, -.02), .11), ('chest', (0, .07, -.045), .075), ('chest', (0, .06, .035), .07), ('spine', (0, .05, 0), .085), ('hips', (0, 0, -.035), .095), ('hips', (0, 0, .02), .085)]
for s_, m_ in (('l', 1), ('r', -1)):
    PROXY += [('upperarm_'+s_, (0, 0, 0), .048), ('forearm_'+s_, (0, 0, 0), .036), ('hand_'+s_, (0, 0, 0), .028), ('hand_'+s_, (.05*m_*D[0], .05*D[1], 0), .026), ('fingers_'+s_, (.05*m_*D[0], .05*D[1], 0), .012), ('thigh_'+s_, (0, 0, 0), .075), ('shin_'+s_, (0, 0, .004), .05), ('foot_'+s_, (0, 0, 0), .04), ('foot_'+s_, (0, -.052, -.036), .03), ('toe_'+s_, (0, .002, 0), .024), ('toe_'+s_, (0, .0, .036), .02)]

# ------------------------------------------------------------------ a pose
def arm(sw, out=12, tw=12, fl=15):
    """swings forward, away from the body, the bent forearm turns in, the elbow bends -> where upper arm and forearm point"""
    R = RX(-sw) @ RZ(out) @ RY(-tw); return np.r_[R @ A(0, -1, 0), R @ RX(-fl) @ A(0, -1, 0)]
def to(u, f): return np.r_[unit(A(*u)), unit(A(*f))]                               # the same, by pointing
REST = arm(3, 13, 16, 16)
BASE = dict(hip=(0, 0, 0), hrot=(0, 0, 0), torso=(0, 0, 0), head=(0, 0, 0), hw=1., body=(0, 0, 0), spin=(0, 0, 0), piv=(0, .93, 0), cs=0.,
            a=REST, h=(6, 0, 6), c=(26, 14), s=(0, 0), i=(0, 0, 0, 0), e=(.5, -.5, -.7), p=(0, -1, 0, 0, 0, 1, 0),
            l=(4, 3, 8, 6), f=(4, 0, 0), t=0., g=(0, 0, 0, 0, 0, 0), w=1., k=(.14, 1))
# side channels: a arm directions, h hand (bends in, to the thumb, turns in), c curl of fingers and thumb, s shoulder (up, forward), i where the wrist is
# (x y z weight), e where the elbow points then, p palm looks / fingers point / weight; l thigh (up, out, knee, turned out), f foot on it, t toes up,
# g the foot on the floor: ball x y z, heel up, turned out, tipped; w weight of g, k where the knee points
SIDE = set('ahcsieplftgwk')
def full(q):
    o = {}
    for k, v in BASE.items():
        if k in SIDE: [o.__setitem__(k+s, np.asarray(v, float)) for s in 'LR']
        else: o[k] = np.asarray(v, float)
    for k, v in q.items():
        if k in SIDE: o[k+'L'] = o[k+'R'] = np.asarray(v, float)
        elif k in o or k in ('qL', 'qR'): o[k] = np.asarray(v, float)
        else: raise KeyError(k)
    return o
def swap(q):
    """The same pose in the mirror."""
    o = {}
    for k, v in q.items():
        v = np.asarray(v, float)
        if k[-1] in 'LR': o[k[:-1] + ('R' if k[-1] == 'L' else 'L')] = v
        elif k in ('hip', 'piv'): o[k] = v*A(-1, 1, 1)
        elif k in ('hrot', 'torso', 'head', 'body', 'spin'): o[k] = v*A(1, -1, -1)
        else: o[k] = v
    return o
def two(j, target, a, b, pole):
    """Two bones from j to target; the joint between them points to pole."""
    d = target-j; L = np.linalg.norm(d); u = d/max(L, 1e-6); L = clamp(L, abs(a-b)+.03, (a+b)*.9985); x = (a*a-b*b+L*L)/(2*L); h = math.sqrt(max(a*a-x*x, 0))
    q = pole - u*(pole @ u); k = u*x + unit(q)*h; return unit(k), unit(u*L-k)
def solve(q):
    """Pose -> a rotation for every bone, and where the hips are."""
    q = full(q); R = {}; Rh = E(q['hrot']); P = HD['hips'] + q['hip']; Rs, Rc = E(q['torso']*.45), E(q['torso']*.55); R['spine'], R['chest'] = Rs, Rc; C = Rh @ Rs @ Rc
    cp = P + Rh @ (HD['spine']-HD['hips']) + Rh @ Rs @ (HD['chest']-HD['spine'])
    H = E(q['head']); v = mix(rv(H), rv(C.T @ H), float(q['hw'])); n = np.linalg.norm(v); v = v*min(1, 82/max(n, 1e-6)); R['neck'] = ROT(v*.42); R['head'] = ROT(v*.58)
    info = {}
    for s, sd, M in (('l', 'L', np.eye(3)), ('r', 'R', MIR)):
        g = lambda k: q[k+sd]
        put = lambda n, X: R.__setitem__(n+'_'+s, M @ X @ M)
        Cm, cm, Hm, Pm = M @ C @ M, M @ cp, M @ Rh @ M, M @ P
        # ---- arm. The shoulder goes along when the arm goes up or forward
        X = slerp(np.eye(3), Cm, float(q['cs'])); u, f = unit(X @ g('a')[:3]), unit(X @ g('a')[3:]); ul = Cm.T @ u
        Rsh = RZ(g('s')[0] + 24*sm(-.25, 1, ul[1])) @ RY(-g('s')[1] - 15*ul[2]*(1-abs(ul[1])*.6)); S = Cm @ Rsh; j = cm + Cm @ (HD['shoulder_l']-HD['chest']) + S @ (SH-HD['shoulder_l'])
        if g('i')[3] > 0: u2, f2 = two(j, g('i')[:3], UA, FA, g('e')); w = float(g('i')[3]); u, f = unit(mix(u, u2, w)), unit(mix(f, f2, w))
        nat = S @ ROT(rv_arc(D, S.T @ u)) @ PALM; hg = np.cross(u, f); sf = np.linalg.norm(hg); hg = hg + nat*max(0, .30-sf)*.6
        W = frame(u, hg) @ frame(D, PALM).T; put('shoulder', Rsh); put('upperarm', S.T @ W); fl = math.degrees(math.acos(clamp(u @ f, -1, 1))); Rf = axis(PALM, fl); tw = float(g('h')[2])
        hand = axis(D, tw) @ axis(-A(0, 0, 1), g('h')[0]) @ axis(PALM, g('h')[1]); pw = float(g('p')[6])
        if pw > 0:                                                                  # the palm lies against something
            n_, d_ = unit(g('p')[:3]), unit(g('p')[3:6]); d_ = unit(d_-n_*(d_ @ n_)); T = np.stack([d_, n_, np.cross(d_, n_)], 1) @ np.stack([D, PALM, np.cross(D, PALM)], 1).T; hand = slerp(hand, (W @ Rf).T @ T, pw)
        v = rv(hand); n = np.linalg.norm(v); tw = 2*math.degrees(math.atan2((v @ D)/max(n, 1e-9)*math.sin(math.radians(n/2)), math.cos(math.radians(n/2)))); tw = clamp(.65*tw, -85, 85); put('forearm', Rf @ axis(D, tw)); put('hand', axis(D, -tw) @ hand) # the forearm takes most of a turned hand
        put('fingers', axis((0, 0, -1), g('c')[0])); put('thumb', axis(D, g('c')[1]))
        # ---- leg
        hj = Pm + Hm @ (HP-HD['hips']); w = float(g('w')); a = g('l'); Tf = RX(-a[0]) @ RZ(a[1]) @ RY(a[3]); Sf = Tf @ RX(a[2]); F = Sf @ RX(g('f')[0]) @ RY(g('f')[1]) @ RZ(g('f')[2]); toe = float(g('t'))
        if 'q'+sd in q or w > 0:
            if 'q'+sd in q: an = g('q')[:3]; F2 = E(g('q')[3:6]); t2 = g('q')[6]; w = 1.
            else:
                b, F2 = g('g'), None; y, F2 = RY(b[4]), RY(b[4]) @ RX(b[3]) @ RZ(b[5]); ball = BL + b[:3]
                an = ball + F2 @ (AN-BL) if b[3] >= 0 else ball + y @ (HEEL-BL) + F2 @ (AN-HEEL); t2 = toe + clamp(b[3], 0, 62)*(1-sm(.03, .07, b[1]))
            d1, d2 = two(hj, an, L1, L2, A(g('k')[0], 0, g('k')[1])); hx = np.cross(d1, d2); hx = unit(hx) if np.linalg.norm(hx) > .02 else unit(np.cross(d1, -A(g('k')[0], 0, g('k')[1])))
            T2 = frame(d1, hx) @ frame(KN-HP, A(1, 0, 0)).T; S2 = frame(d2, hx) @ frame(AN-KN, A(1, 0, 0)).T; info['reach'+sd] = np.linalg.norm(an-hj)/(L1+L2)
            Tf, Sf, F, toe = slerp(Tf, T2, w), slerp(Sf, S2, w), slerp(F, F2, w), mix(toe, t2, w)
        put('thigh', Hm.T @ Tf); put('shin', Tf.T @ Sf); put('foot', Sf.T @ F); put('toe', RX(-toe))
    B = E(q['body']) @ ROT(q['spin']); R['hips'] = B @ Rh; P = q['piv'] + B @ (P-q['piv']); return R, P, info
def rv_arc(a, b):                                                                   # the shortest turn from a to b
    a, b = unit(a), unit(b); c = np.cross(a, b); s = np.linalg.norm(c); return c/s*math.degrees(math.atan2(s, a @ b)) if s > 1e-6 else A(0, 0, 0)
def world(R, P):
    W, X = {}, {}
    for n in NAMES:
        p = PAR[n]; W[n] = R[n] if p is None else W[p] @ R[n]; X[n] = P if p is None else X[p] + W[p] @ (HD[n]-HD[p])
    return W, X
def low(R, P, only=None): W, X = world(R, P); return min((X[b] + W[b] @ np.asarray(o))[1] - r for b, o, r in PROXY if not only or only(b))

# ------------------------------------------------------------------ poses in time
def spline(t, T, V, loop=None):
    """A smooth curve through the keys, without overshoot at the extremes; loop = its period."""
    if len(T) == 1: return V[0]
    if loop and T[-1]-T[0] > loop-1e-6: T, V = T[:-1], V[:-1]                       # the end is the beginning
    if loop: t = t % loop; T = [x-loop for x in T] + T + [x+loop for x in T]; V = V*3
    t = clamp(t, T[0], T[-1]); i = clamp(int(np.searchsorted(T, t, 'right'))-1, 0, len(T)-2)
    def tan(j):
        if j == 0 or j == len(T)-1: return V[0]*0
        h0, h1 = T[j]-T[j-1], T[j+1]-T[j]; a, b = (V[j]-V[j-1])/h0, (V[j+1]-V[j])/h1; m = (a*h1 + b*h0)/(h0+h1)
        return np.where(a*b <= 0, m*.18, np.sign(m)*np.minimum(np.abs(m), 2.6*np.minimum(np.abs(a), np.abs(b))))
    h = T[i+1]-T[i]; x = (t-T[i])/h; return (2*x**3-3*x*x+1)*V[i] + (x**3-2*x*x+x)*h*tan(i) + (3*x*x-2*x**3)*V[i+1] + (x**3-x*x)*h*tan(i+1)
LAG = {'head': .02, 'h': .035, 'c': .045, 'a': .012}                                 # what follows a little later: hands after arms, the head after the body
def keyed(T, keys, loop=False, lag={}, add=None):
    """keys: [(time, {channel: value})]. A channel only has keys where it is written."""
    ch = {}
    for t, q in keys:
        for k, v in q.items():
            for n in ([k+'L', k+'R'] if k in SIDE else [k]): ch.setdefault(n, []).append((t, np.asarray(v, float)))
    for n, l in ch.items(): l.sort(key=lambda e: e[0])
    lg = {**LAG, **lag}
    def f(t):
        q = {}
        for n, l in ch.items():
            d = lg.get(n, lg.get(n[:-1] if n[-1] in 'LR' else n, 0.)); q[n] = spline(t-d if loop else max(0, t-d*sm(0, .06, t)), [e[0] for e in l], [e[1] for e in l], T if loop else None)
        if add: add(t, q)
        return q
    return f
CLIPS = {}
def clip(name, T, f, loop=False, fps=FPS, floor=False, **meta): CLIPS[name] = dict(T=T, f=f, loop=loop, fps=fps, floor=floor, meta=meta)
def keys(name, T, *k, loop=False, lag={}, add=None, **o): clip(name, T, keyed(T, list(k), loop, lag, add), loop, **o)

# ------------------------------------------------------------------ walking and running
# th: thigh (up from hanging straight), kn: knee, pl: foot against the shin (+ = pointed), over the time the foot is in the air.
# On the floor the foot goes back exactly as fast as the runner goes forward (v), so it stands still.
GAIT = {
    'walk':   dict(T=.86, v=1.5, st=.61, front=.345, heel=((0, -19), (.13, -2), (.22, 0), (.52, 2), (.80, 22), (1, 47)), low=-.020, bob=-.013, sway=.020, wide=-.030,
                   air=((.20, 6, 50, 22), (.45, 27, 62, 2), (.70, 34, 34, -4), (.88, 29, 9, -4)), lean=2.5, spine=1.5, yaw=6, drop=3.5, tw=11, arm=(22, -24, 26, 12), out=(9, 12), head=1),
    'jog':    dict(T=.60, v=4.0, st=.275, front=.350, heel=((0, -9), (.16, 0), (.46, 2), (.72, 22), (1, 56)), low=-.040, bob=.026, sway=.013, wide=-.042,
                   air=((.18, -14, 56, 20), (.42, 20, 98, 6), (.66, 44, 78, -4), (.86, 41, 34, -5)), lean=7, spine=4, yaw=8, drop=4, tw=19, arm=(34, -42, 82, 66), out=(12, 17), head=1),
    'run':    dict(T=.52, v=7.0, st=.198, front=.352, heel=((0, -5), (.14, 0), (.40, 2), (.68, 24), (1, 61)), low=-.050, bob=.036, sway=.010, wide=-.052,
                   air=((.16, -20, 58, 24), (.38, 14, 114, 12), (.62, 53, 98, -2), (.82, 52, 50, -5), (.93, 42, 24, -4)), lean=13, spine=8, yaw=10, drop=5, tw=25, arm=(44, -60, 98, 76), out=(11, 19), head=0),
    'sprint': dict(T=.43, v=10.5, st=.166, front=.345, heel=((0, -2), (.12, 2), (.40, 6), (.68, 28), (1, 63)), low=-.062, bob=.034, sway=.008, wide=-.055,
                   air=((.16, -24, 62, 26), (.36, 14, 124, 16), (.60, 66, 116, 0), (.80, 64, 62, -4), (.92, 48, 28, -3)), lean=22, spine=15, yaw=11, drop=5, tw=15, arm=None, out=(0, 0), head=-2)}
def hermite(x, T, V, m0, m1):
    i = clamp(sum(t <= x for t in T)-1, 0, len(T)-2); h = T[i+1]-T[i]; u = (x-T[i])/h; m = lambda j: m0 if j == 0 else m1 if j == len(T)-1 else (V[j+1]-V[j-1])/(T[j+1]-T[j-1])
    return (2*u**3-3*u*u+1)*V[i] + (u**3-2*u*u+u)*h*m(i) + (3*u*u-2*u**3)*V[i+1] + (u**3-u*u)*h*m(i+1)
def gait(name):
    G = GAIT[name]; T, v, st, front, wide = (G[k] for k in ('T', 'v', 'st', 'front', 'wide')); mid = st/2 if G['bob'] > 0 else st/2-.03
    def pelvis(p):
        up = -c1(2*(p-mid)); return A(G['sway']*c1(p-mid), G['low'] + G['bob']*up, .010*s1(2*(p-mid))), A(G['lean'] + 1.5*s1(2*(p-mid)), G['yaw']*c1(p-st-.02), G['drop']*c1(p-mid))
    def joint(p): h, r = pelvis(p); return HD['hips'] + h + E(r) @ (HP-HD['hips'])
    def stand(p):                                                                   # the ankle while the foot is on the floor
        a = float(spline(p/st, [k[0] for k in G['heel']], [A(k[1]) for k in G['heel']])[0]); ball = BL + A(wide, 0, front - BL[2] - v*T*p); F = RY(4) @ RX(a)
        return (ball + F @ (AN-BL) if a >= 0 else ball + RY(4) @ (HEEL-BL) + F @ (AN-HEEL)), a
    def angles(p):
        an, a = stand(p); d = an-joint(p); L = min(math.hypot(d[1], d[2]), (L1+L2)*.998); dg = math.degrees; th = dg(math.atan2(d[2], -d[1])) + dg(math.acos(clamp((L1*L1+L*L-L2*L2)/(2*L1*L), -1, 1)))
        kn = 180 - dg(math.acos(clamp((L1*L1+L2*L2-L*L)/(2*L1*L2), -1, 1))); return A(th, kn, a+th-kn)
    e = .004; end, beg = angles(st), angles(0); ve, vb = (angles(st)-angles(st-e))/e, (angles(e)-angles(0))/e; w = 1-st
    KT = [st] + [st+w*k[0] for k in G['air']] + [1]; KV = [end] + [A(*k[1:]) for k in G['air']] + [beg]
    def leg(p):
        p %= 1
        if p < st: an, a = stand(p); return np.r_[an, a, 4, 0, clamp(a, 0, 58)]
        th, kn, pl = hermite(p, KT, KV, ve*A(.55, .5, .35), vb*A(.6, .3, .3)); f = (p-st)/w; j = joint(p); r = math.radians
        an = j + A(0, -L1*math.cos(r(th)) - L2*math.cos(r(th-kn)), L1*math.sin(r(th)) + L2*math.sin(r(th-kn))); an[0] = AN[0] + wide + .022*math.sin(math.pi*f)
        a = pl-th+kn; an[1] = max(an[1], .030 + (RX(a) @ (AN-BL))[1])               # the toes stay off the floor
        return np.r_[an, a, 4, 0, 58*(1-sm(0, .22, f)) + 6*sm(.5, .9, f)]
    def f(t):
        p = t/T; hip, hr = pelvis(p); fw = c1(p-st-.05); tw = G['tw']; dr = G['drop']*c1(p-mid)       # fw: right knee and left arm in front
        q = dict(hip=hip, hrot=hr, torso=(G['spine'] - 1.2*s1(2*(p-mid)-.08), -(tw+G['yaw'])*c1(p-st-.045), -dr*1.6), head=(G['head'] + 1.5*s1(2*(p-mid)-.16), -tw*.10*c1(p-st-.08), dr*.15), qL=leg(p), qR=leg(p+.5), k=(.05, 1))
        if G['arm']:
            af, ab, ff, fb = G['arm']; o0, o1 = G['out']
            for s, d in (('L', 1), ('R', -1)):
                x = d*c1(p-st-.06); y = d*c1(p-st-.10); u = .5+.5*x; q['a'+s] = arm(mix(ab, af, u), mix(o1, o0, u), 12+26*max(x, 0), mix(fb, ff, .5+.5*y) - 9*(1-y*y)); q['h'+s] = (4-9*d*s1(p-st-.10), 4, 16); q['s'+s] = (1, 5*x)
            q['cs'] = 1.; q['c'] = (62, 34) if name != 'walk' else (30, 16)
        else:                                                                       # the dash: arms trail behind like wings, open hands
            for s, d in (('L', 1), ('R', -1)):
                x = d*c1(p-st-.10); q['a'+s] = arm(-40+9*x, 25+2.5*s1(2*p), 34, 13-4*x); q['h'+s] = (-10-6*x, 0, 24); q['s'+s] = (2, -7+4*x)
            q['cs'] = .8; q['c'] = (12, 4)
        return q
    clip(name, T, f, True, 60, v=v, st=st)
for n_ in GAIT: gait(n_)

# ------------------------------------------------------------------ standing
def stand(t=0, b=0, w=0):
    """Relaxed: the weight on the left leg, the other foot a little out. b breath, w the weight goes over."""
    return dict(hip=(.022+.008*w, -.0075+.0025*b, .004), hrot=(1.5, -6-1.5*w, 4+1.2*w), torso=(-3-1.3*b, 4+1*w, -6-1.6*w), head=(2+.8*b, 3, 2.5+.6*w), aL=arm(1, 13+.9*b, 20, 17+1.5*b), aR=arm(7, 15+.9*b, 22, 25+1.5*b), hL=(8+2*b, 2, 8), hR=(10+2*b, 4, 12),
                cL=(28, 12), cR=(34, 16), s=(1.4*b, 0), gL=(-.012, 0, -.012, 0, 9, 0), gR=(.030, 0, .060, 0, 24, 0), k=(.24, 1), w=1.)
clip('idle', 4.8, lambda t: stand(t, s1(t/2.4), s1(t/4.8-.1)), True, 15)
def broad(t=0, b=0, w=0):
    """Bo: feet apart, chest out, loose fists."""
    return dict(hip=(.010*w, -.024+.003*b, .0), hrot=(1, 4, 1.5*w), torso=(-5-1.5*b, -3, -2*w), head=(3+.8*b, -2+2*w, -1.5-1*w), aL=arm(-1+w, 21+1.3*b, 24, 25+1.5*b), aR=arm(3-w, 21+1.3*b, 24, 29+1.5*b), hL=(6+2*b, 0, 14), hR=(6+2*b, 0, 14), c=(52, 24), s=(1.8*b, -3), gL=(.052, 0, .030, 0, 20, 0), gR=(.048, 0, -.010, 0, 22, 0), k=(.40, 1), w=1.)
clip('idle_bo', 4.4, lambda t: broad(t, s1(t/2.2), s1(t/4.4-.1)), True, 15)
I0 = stand()
keys('idle_look', 5.4, (0, I0), (.12, dict(head=(3, -2, 2))), (.42, dict(head=(-1, 50, -4), torso=(-2, 17, -5), hip=(.024, -.008, .004), hrot=(0, -1, 4))), (1.35, dict(head=(1, 46, -5), torso=(-3, 15, -5))), (1.50, dict(head=(6, 20, 0), hip=(.0, -.020, .002), hrot=(0, -4, 0), torso=(1, 5, 0))),
     (1.78, dict(head=(-9, -44, 5), torso=(-3, -19, 5), hip=(-.024, -.008, .004), hrot=(0, -9, -3.5), aR=arm(8, 14, 22, 26))), (2.55, dict(head=(-7, -40, 6), torso=(-3, -17, 5), aR=arm(8, 14, 22, 30), hR=(10, 4, 10), cR=(34, 16), hip=(-.022, -.008, .004))),
     (3.0, dict(head=(17, -10, 8), torso=(2, -3, 4), aR=np.r_[unit(A(.30, -.93, .22)), unit(A(-.42, .30, .86))], hR=(-8, 0, -62), cR=(10, -8))), (3.3, dict(cR=(46, 10), hR=(4, 0, -66), aR=np.r_[unit(A(.32, -.93, .20)), unit(A(-.42, .36, .84))])), (3.55, dict(cR=(2, -14), hR=(-20, 0, -58))),
     (3.95, dict(hR=(-6, 8, 34), cR=(20, 0), head=(15, -11, 6), aR=np.r_[unit(A(.36, -.92, .22)), unit(A(-.34, .40, .84))])), (4.3, dict(hR=(12, 0, -20), cR=(60, 26), head=(12, -8, 5), aR=np.r_[unit(A(.30, -.94, .20)), unit(A(-.36, .10, .92))])), (4.55, dict(head=(4, -3, 1), torso=(-1, 0, 0), hip=(.004, -.014, .002), hrot=(0, -7, 0))), (5.4, I0), lag={'c': .02})
def step(z, y=.05): return (0, y, z, 12, 9, 0)
keys('skid', .46, (0, dict(hip=(0, -.115, -.13), hrot=(-15, -22, 2), torso=(-2, 14, 4), head=(9, 0, 0), aL=arm(48, 42, 6, 34), aR=arm(-30, 54, 14, 30), h=(-24, 0, 8), c=(2, -8), gL=(-.02, 0, .31, -20, 4, 0), gR=(.03, 0, -.10, 24, 26, 0), k=(.12, 1), w=1., s=(5, 0))),
     (.10, dict(hip=(.0, -.165, -.10), hrot=(-10, -26, 2), torso=(12, 20, 4), head=(10, 0, 0), aL=arm(56, 50, 6, 30), aR=arm(-42, 56, 14, 26), gL=(-.02, 0, .29, 0, 4, 0), gR=(.03, 0, -.09, 30, 26, 0))), (.22, dict(hip=(.0, -.095, -.01), hrot=(4, -16, 0), torso=(15, 12, 0), head=(4, 2, 2), gL=(-.02, .0, .15, 0, 6, 0), gR=(.03, .03, .02, 20, 24, 0), aL=arm(18, 40, 14, 40), aR=arm(-4, 42, 18, 40))),
     (.33, dict(gL=(-.015, .012, .03, 8, 8, 0), hip=(.012, -.008, .006), hrot=(-1, -8, 2), torso=(-5, 6, -4))), (.46, I0))

# ------------------------------------------------------------------ in the air
jump = [(0, dict(hip=(0, -.050, -.01), hrot=(12, -6, 0), torso=(12, 6, 0), head=(-6, 0, 0), aL=arm(-8, 20, 14, 62), aR=arm(16, 20, 14, 70), h=(-6, 0, 10), c=(40, 20), w=0., lL=(-12, 2, 24, 4), fL=(34, 0, 0), tL=30, lR=(48, 4, 92, 4), fR=(8, 0, 0), tR=0, s=(0, 0))),
        (.06, dict(hip=(0, .030, 0), hrot=(1, -10, -2), torso=(-4, 14, 2), head=(-12, 0, 0), aL=arm(110, 16, 14, 48), aR=arm(-38, 24, 14, 50), lL=(-22, 2, 5, 4), fL=(58, 0, 0), tL=26, lR=(88, 5, 108, 4), fR=(18, 0, 0))),
        (.15, dict(hip=(0, .055, .01), hrot=(-3, -10, -3), torso=(-10, 12, 4), head=(-14, 0, -2), aL=arm(152, 20, 0, 22), aR=arm(-40, 38, 14, 34), h=(-14, 0, 6), c=(8, 0), lL=(-28, 3, 8, 6), fL=(64, 0, 0), tL=0, lR=(82, 6, 100, 6), fR=(26, 0, 0), s=(3, 0))),
        (.34, dict(hip=(0, .040, .01), hrot=(2, -8, -2), torso=(-6, 10, 3), head=(-6, 0, -1), aL=arm(132, 30, -8, 30), aR=arm(-26, 50, 10, 34), lL=(-24, 4, 30, 6), fL=(48, 0, 0), lR=(66, 7, 90, 8), fR=(30, 0, 0)))]
keys('jump_l', .34, *jump); keys('jump_r', .34, *[(t, swap(q)) for t, q in jump])
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .038+.004*w, .01), hrot=(3, -8, -2), torso=(-6+1.2*w, 10, 3), head=(-5+1*v, 0, -1), aL=arm(128+5*w, 32+3*v, -8, 32), aR=arm(-24+4*v, 52+4*w, 10, 34), h=(-12+9*w, 0, 6), c=(8+5*v, 0), w=0., lL=(-23+2*w, 4, 32+4*v, 6), fL=(48, 0, 0), lR=(64+2*v, 7, 90+3*w, 8), fR=(30, 0, 0), s=(3, 0))
clip('rise', .8, rise, True, 20)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .045+.004*w, 0), hrot=(7, -4, 0), torso=(3+1.5*w, 5, 0), head=(4, 0, 0), aL=arm(56+4*w, 74+5*v, -14, 34), aR=arm(12+4*v, 78+5*w, -8, 32), h=(-16+10*w, 0, 0), c=(4+5*v, -4), w=0., lL=(4+3*w, 6, 62+4*v, 8), fL=(40, 0, 0), lR=(52+3*v, 8, 84+3*w, 10), fR=(28, 0, 0), s=(8, 0))
clip('apex', .8, apex, True, 20)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .035+.006*w, 0), hrot=(6, 4*v, 2*w), torso=(8+1.5*v, -6*v, -3*w), head=(17, 0, -1.5*w), aL=arm(22+6*v, 112+8*w, -20, 30+5*v), aR=arm(14-6*v, 104+8*s1(f+.35), -20, 34-5*v), h=(-20+16*s1(f+.12), 0, 0), c=(0+6*v, -8), w=0., lL=(-10+5*w, 8, 56+7*v, 8), fL=(38+5*w, 0, 0), lR=(34-5*w, 8, 46+6*v, 10), fR=(18+4*v, 0, 0), s=(14, 0))
clip('fall', .64, fall, True, 24)
def fall_fast(t):
    f = t/.5; w, v = s1(f), s1(f+.25); return dict(hip=(0, .03+.010*s1(2*f), 0), hrot=(16, 8*v, 5*w), torso=(16+2*s1(2*f), -12*v, -7*w), head=(26, 2*v, -3*w), aL=arm(24+20*v, 138+14*w, -10, 34+12*v), aR=arm(24+20*s1(f+.75), 138+14*s1(f+.5), -10, 34+12*s1(f+.75)), h=(-26+24*s1(f+.15), 0, 0), c=(-4, -12), w=0.,
                                                lL=(18+24*w, 11, 64+20*v, 8), fL=(30+12*w, 0, 0), lR=(18-24*w, 11, 64-20*v, 8), fR=(30-12*w, 0, 0), s=(18, 0))
clip('fall_fast', .5, fall_fast, True, 30)
def flip(t):                                                                        # a tucked somersault over a slanting axis: it comes out as a turn with a twist
    u = clamp(t/.46, 0, 1); a = 360*(u*u*(3-2*u)*.55 + u*.45); k = lambda *q: spline(t, [e[0] for e in q], [np.asarray(e[1], float) for e in q]); tk = float(k((0, 0), (.10, 1), (.27, 1), (.43, 0), (.5, 0)))
    ax = unit(A(1, .34, -.30)); o = lambda p, q: mix(np.asarray(p, float), np.asarray(q, float), tk); e = sm(.25, .46, t)
    return dict(spin=ax*a, piv=(0, .95, .03), hip=(0, .045, 0), hrot=o((2, 0, 0), (8, 0, 0)), torso=o((-7, 0, 0), (44, 0, 4)), hw=0., head=o((-6, 0, 0), (30, 0, 0)), aL=o(mix(arm(128, 32, -8, 32), arm(62, 80, -14, 26), e), arm(66, 16, 20, 74)), aR=o(mix(arm(-24, 52, 10, 34), arm(20, 86, -8, 26), e), arm(62, 18, 20, 78)), h=o((-14, 0, 0), (30, 0, 10)), c=o((2, -6), (58, 24)),
                w=0., lL=o(mix(A(-22, 4, 32, 6), A(0, 7, 48, 8), e), (112, 8, 128, 10)), lR=o(mix(A(64, 7, 90, 8), A(48, 9, 78, 10), e), (120, 8, 132, 10)), f=o((44, 0, 0), (34, 0, 0)), s=o((6, 0), (0, 8)))
clip('flip', .5, flip, fps=60)
keys('dive', .7, (0, dict(hip=(0, -.10, -.04), hrot=(34, 0, 0), torso=(14, 0, 0), head=(6, 0, 0), a=arm(30, 34, 10, 74), h=(0, 0, 6), c=(30, 14), w=0., l=(38, 6, 92, 6), f=(30, 0, 0), s=(4, 4))), (.09, dict(hip=(0, -.29, 0), hrot=(66, 0, 0), torso=(-2, 0, 0), head=(16, 0, 0), a=arm(140, 20, 0, 34), lL=(-58, 5, 40, 4), lR=(-40, 5, 56, 4), f=(52, 0, 0))),
     (.20, dict(hip=(0, -.385, .02), hrot=(84, 0, 0), torso=(-14, 0, 0), head=(12, 0, 0), a=np.r_[unit(A(.20, .05, 1)), unit(A(-.10, .03, 1))], h=(-6, 0, 24), c=(0, 0), lL=(-94, 3, 4, 4), lR=(-88, 3, 10, 4), f=(66, 0, 0), s=(12, 12))),
     (.45, dict(hip=(0, -.39, .02), hrot=(82, 0, 0), torso=(-18, 0, 0), head=(9, 0, 0), a=np.r_[unit(A(.24, .08, 1)), unit(A(-.08, .06, 1))], lL=(-90, 4, 10, 4), lR=(-95, 4, 5, 4))), (.7, dict(hrot=(83, 0, 0), torso=(-16, 0, 0), lL=(-94, 4, 6, 4), lR=(-89, 4, 12, 4), a=np.r_[unit(A(.22, .06, 1)), unit(A(-.09, .04, 1))])))
keys('long', .6, (0, dict(hip=(0, -.12, -.05), hrot=(6, 0, 0), torso=(14, 0, 0), head=(-2, 0, 0), a=arm(-50, 22, 10, 24), h=(-8, 0, 6), c=(20, 8), w=0., lL=(-24, 3, 14, 4), fL=(56, 0, 0), lR=(70, 5, 92, 5), fR=(6, 0, 0), s=(0, 0))), (.10, dict(hip=(0, .02, .0), hrot=(-6, 0, 0), torso=(-12, 0, 0), head=(-10, 0, 0), a=arm(96, 32, 0, 30), lL=(-30, 4, 40, 4), fL=(56, 0, 0), lR=(52, 5, 72, 5), s=(6, 0))),
     (.22, dict(hip=(0, .05, .0), hrot=(-8, 0, 0), torso=(-16, 0, 0), head=(-6, 0, 0), a=arm(168, 28, -10, 20), c=(0, -8), lL=(-6, 6, 62, 6), fL=(44, 0, 0), lR=(20, 6, 60, 6), fR=(30, 0, 0), s=(10, 0))), (.40, dict(hip=(0, -.03, -.04), hrot=(-4, 0, 0), torso=(26, 0, 0), head=(4, 0, 0), a=arm(96, 16, 4, 12), h=(-10, 0, 10), lL=(74, 6, 26, 5), fL=(-6, 0, 0), lR=(82, 6, 20, 5), fR=(-8, 0, 0), s=(4, 10))),
     (.6, dict(hip=(0, -.045, -.05), hrot=(-2, 0, 0), torso=(30, 0, 0), head=(6, 0, 0), a=arm(74, 24, 4, 14), lL=(76, 6, 18, 5), lR=(80, 6, 14, 5), f=(-10, 0, 0))))
keys('spring', .46, (0, dict(hip=(0, -.56, .0), hrot=(70, 0, 0), torso=(-26, 0, 0), head=(-6, 0, 0), a=np.r_[unit(A(.55, -.45, .5)), unit(A(-.05, -.75, .65))], h=(-56, 0, 10), c=(4, -6), w=0., l=(-66, 6, 26, 6), f=(56, 0, 0), s=(8, 4))), (.055, dict(hip=(0, -.34, -.02), hrot=(62, 0, 0), torso=(8, 0, 0), head=(-4, 0, 0), a=np.r_[unit(A(.30, -.90, .30)), unit(A(-.02, -.98, .20))], h=(-60, 0, 10), l=(66, 14, 118, 14), f=(20, 0, 0))),
     (.12, dict(hip=(0, -.12, -.03), hrot=(18, 0, 0), torso=(16, 0, 0), head=(-16, 0, 0), a=arm(24, 26, 8, 40), h=(0, 0, 6), l=(46, 12, 74, 12), f=(30, 0, 0))), (.21, dict(hip=(0, .06, .0), hrot=(-8, 0, 0), torso=(-16, 0, 0), head=(-20, 0, 0), a=arm(168, 18, -4, 8), h=(-6, 0, 0), c=(0, -10), lL=(-16, 4, 4, 5), lR=(-6, 4, 6, 5), f=(66, 0, 0), s=(12, 0))),
     (.46, dict(hip=(0, .05, .0), hrot=(-2, -4, 0), torso=(-10, 6, 0), head=(-10, 0, 0), aL=arm(150, 40, -10, 20), aR=arm(120, 62, -14, 24), h=(-14, 0, 0), lL=(-22, 5, 42, 6), lR=(34, 7, 70, 8), f=(44, 0, 0))))

# ------------------------------------------------------------------ down to the ground
keys('land_soft', .36, (0, dict(hip=(0, -.030, 0), hrot=(5, 0, 0), torso=(6, 0, 0), head=(10, 0, 0), aL=arm(24, 84, -14, 30), aR=arm(16, 80, -14, 32), h=(-20, 0, 0), c=(2, -6), gL=(.010, .0, .035, 26, 8, 0), gR=(.030, .0, -.035, 30, 18, 0), k=(.26, 1), w=1., s=(10, 0))), (.055, dict(hip=(0, -.170, -.025), hrot=(12, 0, 0), torso=(20, 0, 0), head=(9, 0, 0), aL=arm(18, 52, 0, 30), aR=arm(8, 50, 0, 32), h=(-32, 0, 4), gL=(.010, 0, .035, 0, 8, 0), gR=(.030, 0, -.035, 2, 18, 0), s=(-2, 0))),
     (.14, dict(hip=(.004, -.105, -.012), torso=(10, 0, -2), hrot=(6, -2, 1), head=(4, 1, 1), aL=arm(4, 28, 14, 32), aR=arm(2, 30, 16, 34), h=(6, 0, 8), c=(16, 6))), (.24, dict(hip=(.016, -.004, -.002), torso=(-4, 3, -4), hrot=(-1, -5, 3), head=(1, 3, 2), aL=arm(4, 16, 18, 20), aR=arm(8, 18, 20, 26), gL=(-.004, 0, .006, 0, 9, 0), gR=(.030, .012, .010, 8, 22, 0))), (.36, I0))
keys('land_hard', .70, (0, dict(hip=(0, -.060, 0), hrot=(8, 0, 0), torso=(8, 0, 0), head=(16, 0, 0), a=arm(20, 96, -14, 30), h=(-20, 0, 0), c=(2, -6), gL=(.04, 0, .13, 14, 14, 0), gR=(.05, 0, -.16, 36, 22, 0), k=(.45, 1), w=1., s=(12, 0), iL=(.20, .30, .34, 0), p=(0, -1, 0, .2, 0, 1, 0))),
     (.07, dict(hip=(-.01, -.475, -.05), hrot=(36, 8, 0), torso=(44, 8, -8), head=(16, 0, 0), aR=arm(-74, 40, 10, 16), hR=(-16, 0, 10), gL=(.04, 0, .13, 0, 14, 0), gR=(.05, 0, -.18, 52, 18, 0), iL=(.17, .070, .33, 1), pL=(0, -1, .1, .55, 0, .8, 1), e=(.8, .1, -.4), s=(4, 0))), (.13, dict(hip=(-.01, -.50, -.04), torso=(47, 8, -8), head=(10, 0, 0))), (.27, dict(hip=(-.01, -.475, -.04), hrot=(35, 8, 0), torso=(44, 8, -8), head=(-6, 0, 0), aR=arm(-68, 40, 10, 22), iL=(.17, .070, .33, 1), pL=(0, -1, .1, .55, 0, .8, 1))),
     (.44, dict(hip=(.0, -.17, -.02), hrot=(16, 0, 0), torso=(18, 2, -2), head=(-2, 0, 0), aR=arm(-14, 30, 14, 34), aL=arm(18, 24, 14, 40), iL=(.16, .40, .26, 0), pL=(0, -1, .15, -.1, 0, 1, 0), gL=(.0, 0, .08, 0, 12, 0), gR=(.04, .035, -.03, 26, 22, 0))), (.56, dict(hip=(.018, .0, -.002), hrot=(0, -5, 3), torso=(-5, 4, -5), gL=(-.01, 0, .01, 0, 9, 0))), (.70, I0))
def roll(t):
    k = lambda *q: spline(t, [e[0] for e in q], [np.asarray(e[1], float) for e in q]); a = float(k((0, 0), (.05, 28), (.14, 128), (.27, 262), (.37, 344), (.42, 360)))
    return dict(body=(a, 0, 0), spin=A(0, 0, 1)*16*math.sin(math.pi*clamp(t/.42, 0, 1)), piv=(0, .62, 0), hip=(0, k((0, -.22), (.10, -.26), (.30, -.28), (.42, -.24)), 0), hrot=(k((0, 18), (.1, 24), (.42, 14)), 0, 0), torso=(k((0, 30), (.08, 56), (.28, 58), (.42, 22)), 0, 0), hw=k((0, 1), (.05, 0), (.34, 0), (.42, 1)), head=(k((0, 16), (.06, 42), (.30, 36), (.42, 2)), 0, 0),
                aL=k((0, arm(78, 20, 14, 26)), (.07, arm(92, 24, 14, 52)), (.16, arm(48, 22, 24, 88)), (.30, arm(44, 24, 20, 80)), (.42, arm(12, 26, 14, 72))), aR=k((0, arm(66, 22, 14, 34)), (.07, arm(86, 26, 14, 62)), (.16, arm(46, 22, 24, 92)), (.30, arm(44, 24, 20, 80)), (.42, arm(-26, 24, 14, 66))), h=k((0, (-46, 0, 10)), (.12, (10, 0, 10)), (.42, (0, 0, 10))), c=(30, 14), w=0.,
                lL=k((0, (56, 6, 98, 6)), (.10, (92, 8, 122, 8)), (.28, (104, 8, 128, 8)), (.42, (74, 6, 82, 6))), lR=k((0, (34, 6, 106, 6)), (.10, (88, 8, 126, 8)), (.28, (98, 8, 130, 8)), (.42, (40, 6, 104, 6))), f=k((0, (12, 0, 0)), (.2, (34, 0, 0)), (.42, (8, 0, 0))), s=(4, 6))
clip('roll', .42, roll, fps=60, floor=True)
def slide(t):
    f = t/.6; w, v = s1(f), s1(f+.25); return dict(hip=(0, -.72, -.10), hrot=(-52+1*w, 10, 4), torso=(24+1.5*v, 8, -6), head=(3, -4, 0), aR=arm(66+5*w, 44+3*v, 0, 34), hR=(-18+6*w, 0, 0), cR=(4, -6), aL=arm(-46, 40, 0, 20), iL=(.33, .065, -.36, 1), pL=(0, -1, 0, .9, 0, -.35, 1), cL=(-4, -10), e=(.3, .2, -.8), w=0.,
                                              lL=(78+1.5*w, 5, 7, 8), fL=(-4, 0, 0), lR=(118+2*v, 7, 100+2*w, 6), fR=(14, 0, 0), sL=(8, -6), sR=(6, 4))
clip('slide', .6, slide, True, 20, floor=True)
def belly(t):
    k = lambda *q: spline(t, [e[0] for e in q], [np.asarray(e[1], float) for e in q]); w = s1(t/.21)*(1-t/.42)
    return dict(hip=(0, -.72, 0), hrot=(k((0, 82), (.06, 88), (.42, 84)), 0, 2*w), torso=(k((0, -14), (.07, -26), (.20, -36), (.42, -32)), 0, 0), head=(k((0, 14), (.08, 10), (.22, -6), (.42, -4)), 0, 0), aL=k((0, np.r_[unit(A(.2, .1, 1)), unit(A(0, 0, 1))]), (.10, np.r_[unit(A(.55, .0, .85)), unit(A(.0, -.12, 1))]), (.42, np.r_[unit(A(.62, -.16, .72)), unit(A(-.10, -.22, 1))])),
                aR=k((0, np.r_[unit(A(.2, .1, 1)), unit(A(0, 0, 1))]), (.10, np.r_[unit(A(.60, .0, .80)), unit(A(.05, -.12, 1))]), (.42, np.r_[unit(A(.66, -.16, .70)), unit(A(-.06, -.22, 1))])), h=(-14, 0, 60), c=(-2, -6), w=0., lL=k((0, (-88, 5, 12, 6)), (.09, (-88, 8, 58, 8)), (.24, (-86, 9, 34, 8)), (.42, (-86, 8, 22, 8))), lR=k((0, (-88, 5, 8, 6)), (.11, (-88, 8, 44, 8)), (.28, (-86, 9, 26, 8)), (.42, (-86, 8, 34, 8))), f=(56, 0, 0), s=(8, 8))
clip('belly', .42, belly, floor=True)

# ------------------------------------------------------------------ walls, edges, ropes, the umbrella, the rail. The wall is at z = -.42 behind you (.42 in front for climb and mantle)
def wall_slide(t):
    f = t/.48; w, v = s1(f), s1(f+.3); return dict(hip=(.0, -.075+.006*w, -.215), hrot=(-15, 14, 4), torso=(-3+1*v, 8, 6), head=(16, -16, 0), aL=arm(-50, 60, 0, 50), iL=(.30, .90+.006*w, -.385, 1), pL=(0, 0, -1, .62, -.78, 0, 1), cL=(-8, -14), e=(.9, .1, .3), aR=arm(30+5*w, 58+4*v, -10, 44), hR=(-14+9*v, 0, 0), cR=(6, -4),
                                                      wL=0., wR=0., lL=(28, 10, 96+1*w, 14), fL=(-2, 0, 0), lR=(36+2*v, 9, 52+2*w, 10), fR=(16, 0, 0), qR=(-.12, .155+.006*v, -.235, 34, -16, 0, 14), qL=(.11, .47+.008*w, -.315, 62, 24, 0, 24), k=(.5, 1), sL=(6, -8), sR=(8, 0))
clip('wall_slide', .48, wall_slide, True, 24)
keys('wall_kick', .46, (0, dict(hip=(0, -.10, -.20), hrot=(24, 6, 0), torso=(20, 0, 0), head=(-12, 0, 0), aL=arm(-52, 40, 8, 50), aR=arm(-30, 46, 8, 56), h=(-10, 0, 6), c=(20, 8), wL=1., wR=0., gL=(.02, .40, -.42, 74, 8, 0), lL=(-14, 4, 96, 5), fL=(10, 0, 0), lR=(62, 6, 112, 6), fR=(14, 0, 0), k=(.2, 1), s=(2, -4))), (.065, dict(hip=(0, .02, -.02), hrot=(26, -4, 0), torso=(-6, 6, 0), head=(-22, 0, 0), aL=arm(80, 26, 6, 52), aR=arm(-46, 30, 10, 40), wL=.4, lL=(-52, 4, 10, 5), fL=(60, 0, 0), lR=(84, 6, 112, 6), tL=10)),
     (.15, dict(hip=(0, .06, .02), hrot=(14, -8, 0), torso=(-14, 14, 0), head=(-20, 0, 0), aL=arm(150, 20, -4, 16), aR=arm(-42, 42, 10, 28), h=(-12, 0, 0), c=(2, -8), wL=0., lL=(-46, 4, 10, 5), fL=(64, 0, 0), tL=0, lR=(80, 7, 104, 7), s=(8, 0))), (.46, dict(hip=(0, .045, .01), hrot=(6, -6, 0), torso=(-6, 10, 2), head=(-6, 0, 0), aL=arm(120, 42, -10, 30), aR=arm(-14, 62, 0, 34), lL=(-24, 5, 40, 6), fL=(46, 0, 0), lR=(62, 8, 88, 9), fR=(28, 0, 0))))
keys('mantle', .36, (0, dict(hip=(0, -.02, .10), hrot=(4, 0, 0), torso=(-2, 0, 0), head=(-20, 0, 0), a=arm(130, 14, 4, 40), i=(.17, 1.12, .33, 1), p=(0, -.75, .5, -.1, .5, .85, 1), c=(38, 20), e=(.8, -.3, -.5), w=0., lL=(20, 5, 66, 5), lR=(-8, 5, 40, 5), f=(30, 0, 0), s=(12, 4))), (.10, dict(hip=(.0, .0, .12), hrot=(22, 0, 0), torso=(20, 0, 0), head=(-6, 0, 0), i=(.19, .78, .36, 1), p=(0, -1, .1, -.2, 0, 1, 1), e=(.9, .2, -.5), lL=(46, 14, 104, 14), lR=(20, 12, 96, 10))),
     (.19, dict(hip=(.05, .05, .08), hrot=(26, -14, -16), torso=(16, 6, 12), head=(4, 0, 0), i=(.19, .52, .34, 1), aL=arm(30, 24, 10, 10), aR=arm(34, 24, 10, 10), lL=(84, 34, 108, 14), lR=(66, -6, 112, 0), f=(26, 0, 0))), (.27, dict(hip=(.02, .0, .02), hrot=(14, -8, -4), torso=(14, 4, 2), head=(2, 0, 0), i=(.24, .60, .18, 0), aL=arm(-6, 40, 10, 34), aR=arm(8, 40, 10, 38), p=(0, -1, .1, -.2, 0, 1, 0), c=(20, 6), lL=(62, 10, 74, 8), lR=(24, 4, 76, 4), f=(14, 0, 0))),
     (.36, dict(hip=(0, -.05, 0), hrot=(10, 0, 0), torso=(8, 0, 0), head=(0, 0, 0), aL=arm(-24, 24, 14, 60), aR=arm(26, 20, 14, 70), h=(0, 0, 10), c=(40, 20), lL=(40, 5, 42, 5), lR=(-12, 4, 56, 4), f=(4, 0, 0), s=(0, 0))))
def climb(t):                                                                       # hand over hand up something upright
    f = t/.52; w = c1(f); hand = lambda s: A(.10, 1.40+.17*s, .30-.05*max(0, 1-abs(s)*1.5), 1); foot = lambda s: A(.115, .40+.13*s + .02, .235-.05*max(0, 1-abs(s)*1.5), 20, 30, 0, 8)
    return dict(hip=(.022*w, .05+.014*c1(2*f), .02), hrot=(4, 0, -7*w), torso=(-6, -7*w, 11*w), head=(-22, 4*c1(f-.08), -4*w), a=arm(130, 20, 0, 40), iL=hand(w), iR=hand(-w), p=(-.55, 0, .85, -.1, .8, .5, 1), c=(66, 40), e=(.9, -.4, -.2), qL=foot(-w), qR=foot(w), k=(.75, 1), sL=(6+8*w, 4), sR=(6-8*w, 4))
clip('climb', .52, climb, True, 30)
# only the arms of this one are used, on top of a jump: a wall is right in front, and the hands are on it already
clip('reach', 1., lambda t: dict(hip=(0, 0, .02), torso=(4, 0, 0), head=(-14, 0, 0), aL=arm(120, 20, 0, 50), aR=arm(104, 22, 0, 60), iL=(.17, 1.46+.008*s1(t), .325, 1), iR=(.19, 1.24-.008*s1(t), .315, 1), p=(0, -.25, 1, .15, 1, .3, 1), c=(14, 4), e=(.75, -.6, -.2), s=(8, 3)), True, 10)
# The umbrella is held high in the right hand; its stick stands upright through the fist: SHAFT, in the axes of the hand at rest.
UMB = dict(iR=(.115, 1.575, .085, 1), pR=(-1, 0, 0, 0, .72, .70, 1), cR=(84, 46), eR=(.75, .1, .45), aR=arm(160, 14, 0, 20))
def glide(t):
    f = t/2.4; w, v = s1(f), s1(f-.12); u = s1(2*f)
    return dict(hip=(-.028+.010*w, .035+.006*u, -.075+.010*v), hrot=(17+2.5*v, -5+2*w, -5+2.5*w), torso=(-9-1.5*v, 6, -5-2.5*w), head=(8+1.5*v, 5, 4-1*w), **UMB, sR=(12, 2), aL=arm(-14+7*v, 62+5*w, -6, 26+4*v), hL=(-22+9*s1(f-.2), 0, 0), cL=(6, -6), sL=(4, 0), w=0., lL=(-22+5*v, 5, 26+7*s1(f-.18), 6), fL=(48, 0, 0), lR=(2+5*v, 6, 58+7*s1(f-.22), 8), fR=(42, 0, 0))
clip('glide', 2.4, glide, True, 15)
g0 = glide(0)
keys('glide_open', .36, (0, dict(hip=(0, .03, 0), hrot=(6, 0, 0), torso=(4, -14, 0), head=(-12, -4, 0), aR=arm(150, 30, 0, 96), iR=(.20, 1.34, -.06, 1), pR=(-1, 0, 0, 0, .8, .4, .35), cR=(80, 44), eR=(.8, .3, .5), sR=(8, -4), aL=arm(30, 66, -8, 40), hL=(-14, 0, 0), cL=(8, 0), sL=(6, 0), w=0., lL=(14, 6, 66, 6), lR=(46, 7, 84, 8), f=(34, 0, 0))), (.09, dict(iR=(.10, 1.585, .08, 1), pR=UMB['pR'], head=(-26, -6, 0), torso=(-4, 0, 0), hip=(0, -.02, 0), aL=arm(4, 92, -10, 30))),
     (.17, dict(hip=(-.02, .055, -.03), hrot=(-6, -3, -2), torso=(-14, 4, -3), head=(-14, 2, 2), lL=(16, 6, 30, 6), lR=(34, 6, 44, 8), aL=arm(-6, 84, -10, 20))), (.36, {k: v for k, v in g0.items() if k not in ('eR',)}))
def rail(t):                                                                        # sideways on the rail like on a wave
    f = t/1.2; w, v, u = s1(f), s1(f-.15), s1(2*f)
    return dict(hip=(.0+.014*w, -.155+.012*u, .01*v), hrot=(4+2*u, -68+3*w, 0), torso=(16+2*u, 26-4*w, 4*w), head=(5, 2, 2*w), aL=np.r_[unit(A(.30+.06*w, .06+.18*v, .95)), unit(A(.10, .22+.16*v, .95))], aR=np.r_[unit(A(.42, .02-.18*v, -.88)), unit(A(.30, .20-.14*v, -.92))], h=(-20+8*v, 0, 10), c=(2, -8), s=(8, 0),
                qL=(.0, .092, .235, 4, 78-90+14, 0, 0) if 0 else (-.02, .088, .27, 2, -56, 0, 0), qR=(-.02, .088, -.25, 2, 98, 0, 0), kL=(-.55, .85), kR=(.95, .10))
clip('rail', 1.2, rail, True, 20)
def hang(t):                                                                        # the rope runs through x = 0, z = 0
    f = t/1.4; w, v = s1(f), s1(f-.14); return dict(hip=(0, -.065, -.13+.012*v), hrot=(-5+5*v, 0, 2*w), torso=(-2-3*v, 0, -2*w), head=(-8, 0, 0), a=arm(168, 4, 0, 14), iL=(.035, 1.625, -.055, 1), iR=(.035, 1.525, -.055, 1), p=(-1, 0, .25, 0, .72, .70, 1), c=(92, 50), e=(.7, -.45, .55), s=(16, 4), w=0.,
                                               lL=(34+13*v, 7, 46+12*s1(f-.22), 10), fL=(40, 0, 0), lR=(8+15*v, 7, 48+14*s1(f-.24), 8), fR=(44, 0, 0))
clip('hang', 1.4, hang, True, 20)

# ------------------------------------------------------------------ a blow, and up again
keys('hit', .22, (0, dict(hip=(0, -.02, -.02), hrot=(-8, 0, 0), torso=(16, -6, 0), head=(24, 0, 0), a=arm(30, 30, 10, 60), h=(20, 0, 0), c=(30, 10), w=0., lL=(24, 8, 30, 8), lR=(6, 8, 40, 8), f=(20, 0, 0), s=(6, 6))), (.06, dict(hip=(0, .02, -.08), hrot=(-24, 10, 5), torso=(48, -8, -4), head=(38, 0, 8), aL=arm(92, 34, 0, 24), aR=arm(84, 40, 0, 30), h=(30, 0, 0), c=(4, -8), lL=(74, 12, 28, 8), lR=(60, 14, 44, 8), f=(30, 0, 0), s=(4, 14))),
     (.22, dict(hip=(0, .04, -.06), hrot=(-40, 16, 12), torso=(10, 8, 6), head=(-14, 10, 10), aL=arm(60, 86, -10, 34), aR=arm(40, 96, -10, 30), h=(-10, 0, 0), lL=(66, 16, 44, 8), lR=(40, 18, 60, 8))))
def tumble(t):
    f = t/.64; w = lambda o: s1(f+o); fl = lambda o: arm(60+52*w(o), 74+34*w(o+.3), -10, 34+22*w(o+.2)); lg = lambda o: (40+34*w(o), 16+6*w(o+.4), 62+34*w(o+.22), 8)
    return dict(spin=unit(A(-1, .18, .30))*360*(f+.02*s1(2*f)), piv=(0, .86, 0), hip=(0, .02, 0), hrot=(0, 8*w(.1), 6*w(.4)), torso=(8+14*w(.15), 12*w(.3), 10*w(.55)), hw=0., head=(4+16*w(.3), 10*w(.5), 12*w(.7)), aL=fl(.0), aR=fl(.45), h=(26*w(.35), 0, 0), c=(8+10*w(.2), -6), w=0., lL=lg(.1), lR=lg(.62), f=(30+16*w(.4), 0, 0), s=(10, 0))
clip('tumble', .64, tumble, True, 30)
keys('getup', .46, (0, dict(hip=(0, -.745, -.36), hrot=(-84, 0, 6), torso=(10, 0, -4), head=(-60, 8, 6), hw=1., aL=np.r_[unit(A(.86, -.18, -.30)), unit(A(.62, -.10, .55))], aR=np.r_[unit(A(.90, -.18, -.10)), unit(A(.5, -.10, -.75))], h=(0, 0, 0), c=(20, 0), wL=1., gL=(.03, 0, .02, 0, 12, 0), wR=0., lR=(93, 12, 6, 14), fR=(30, 0, 0), s=(4, 0), i=(.30, .10, -.62, 0), p=(0, -1, 0, .9, 0, -.4, 0), k=(.3, 1), gR=(.05, 0, .02, 0, 16, 0))),
     (.10, dict(hip=(0, -.735, -.35), hrot=(-52, 0, 4), torso=(34, 0, 0), head=(-10, 0, 0), i=(.32, .065, -.60, 1), p=(0, -1, 0, .9, 0, -.4, 1), e=(.4, .1, -.9), a=arm(-46, 40, 0, 20), wR=1., gL=(.03, 0, .02, 0, 12, 0))), (.21, dict(hip=(0, -.56, -.17), hrot=(6, 0, 0), torso=(44, 0, 0), head=(8, 0, 0), i=(.30, .16, -.36, 0), p=(0, -1, 0, .9, 0, -.4, 0), a=arm(34, 36, 6, 34), h=(-10, 0, 6))),
     (.31, dict(hip=(0, -.16, -.03), hrot=(16, 0, 0), torso=(14, 0, 0), head=(-4, 0, 0), a=arm(18, 40, 8, 40), gL=(.01, 0, .01, 0, 10, 0), gR=(.035, 0, .01, 0, 18, 0))), (.38, dict(hip=(.012, .004, .002), hrot=(0, -3, 2), torso=(-6, 2, -3), aL=arm(4, 22, 16, 22), aR=arm(8, 24, 18, 28))), (.46, I0))

# ------------------------------------------------------------------ joy, and the rest
def beat(t, T): return -c1(t/T)
def cheer(t):                                                                       # a leap with both fists up, one after the other knee high
    u = t % .6; n = 1 if t % 1.2 < .6 else -1; k = lambda *q: spline(u, [e[0] for e in q], [np.asarray(e[1], float) for e in q], .6); air = float(k((0, 0), (.13, 0), (.31, 1), (.49, 0), (.55, 0))); y = .20*air; a = k((0, arm(40, 24, 30, 96)), (.10, arm(18, 30, 30, 104)), (.24, arm(162, 24, -6, 22)), (.36, arm(168, 26, -6, 14)), (.50, arm(100, 30, 10, 70)))
    hi, lo = (0, y+.09*air, -.02, 46*air, 10, 0), (0, y+.02*air, 0, 40*air, 10, 0)
    return dict(hip=(0, float(k((0, -.09), (.10, -.15), (.20, .01), (.31, .225), (.44, .06), (.53, -.10))), 0), hrot=(k((.0, 8), (.10, 12), (.26, -4), (.45, 2)), 8*n*air, 0), torso=(k((0, 10), (.10, 16), (.26, -12), (.45, -4)), -8*n*air, 6*n*air), head=(k((0, 2), (.10, 6), (.28, -16), (.45, -6)), 0, 5*n*air), a=a, h=(10, 0, 0), c=(82, 44), s=(2+8*air, 0), gL=hi if n > 0 else lo, gR=lo if n > 0 else hi, k=(.36, 1), w=1.)
clip('cheer', 1.2, cheer, True, 30)
keys('gong', 1.5, (0, I0), (.16, dict(hip=(-.02, -.06, .02), hrot=(4, 8, 0), torso=(12, 10, 0), head=(2, 0, 0), aR=arm(30, 16, 20, 70), aL=arm(34, 20, 30, 70), c=(86, 46), gL=(0, 0, 0, 0, 10, 0), gR=(.03, 0, .02, 0, 24, 0))), (.44, dict(hip=(-.05, -.045, -.10), hrot=(-6, -34, -4), torso=(-10, -34, -6), head=(-6, 6, 2), aR=np.r_[unit(A(.75, .55, -.45)), unit(A(-.10, .95, -.25))], aL=np.r_[unit(A(-.20, .20, .95)), unit(A(-.85, .45, .05))], h=(-16, 10, 0), gL=(0, .05, .10, 14, 10, 0), gR=(.03, 0, -.10, 0, 44, 0), s=(8, 0))),
     (.56, dict(hip=(-.045, -.055, -.10), torso=(-12, -38, -6), gL=(0, .055, .20, -8, 8, 0))), (.67, dict(hip=(.0, -.09, .14), hrot=(10, 8, 0), torso=(12, 6, 2), head=(2, 0, 0), gL=(0, 0, .30, -4, 6, 0), gR=(.03, 0, -.12, 22, 30, 0))), (.745, dict(hip=(.01, -.10, .19), hrot=(14, 24, 2), torso=(22, 28, 4), head=(-2, 0, 0), aR=np.r_[unit(A(.10, .06, 1)), unit(A(-.35, .10, 1))], aL=np.r_[unit(A(.35, -.25, .9)), unit(A(-.35, .25, 1))], h=(4, 14, 0), gL=(0, 0, .30, 0, 6, 0), gR=(.03, 0, -.12, 40, 26, 0), s=(2, 14))),
     (.82, dict(hip=(.01, -.10, .16), torso=(10, 20, 4), head=(-10, 0, 0), aR=np.r_[unit(A(.30, .20, .95)), unit(A(-.10, .55, .85))], hrot=(6, 20, 2))), (1.0, dict(hip=(.0, -.05, .08), hrot=(-6, 8, 0), torso=(-10, 6, 0), head=(-18, 0, 0), aR=np.r_[unit(A(.70, .20, .60)), unit(A(.10, .95, .35))], aL=np.r_[unit(A(.75, -.40, .45)), unit(A(.25, .35, .85))], gL=(0, 0, .24, 0, 6, 0), gR=(.03, 0, -.06, 18, 26, 0))), (1.28, dict(hip=(.0, -.03, .02), torso=(-6, 2, 0), gL=(-.01, .02, .06, 8, 8, 0), gR=(.03, 0, .04, 0, 24, 0), aR=arm(40, 30, 14, 60), aL=arm(24, 24, 18, 50))), (1.5, I0))
def dance1(t):                                                                      # step and touch, hips one way, rolling arms the other; the second half with the hands up
    T = 2.4; b = t/.6; s = float(spline(t, [0, .14, .6, .74], [A(1), A(1), A(-1), A(-1)], 1.2)[0]); l = float(spline(t-.07, [0, .14, .6, .74], [A(1), A(1), A(-1), A(-1)], 1.2)[0]); bo = -c1(t/.3); up = float(spline(t, [0, 1.0, 1.35, 2.2], [A(0), A(0), A(1), A(1)], T)[0]); r = t/.6*2
    ro = lambda o: np.r_[unit(A(.42, -.72, .50)), unit(A(-.85, .30+.42*s1(r+o), .62+.42*c1(r+o)))]; hi = lambda d: arm(128+14*d, 30+22*d, -10, 34-14*d); fr = max(0, 1-abs(s)); tch = lambda d: (.045+.05*max(0, -d), .045*fr + .02*max(0, -d*bo), .0, 26*max(0, -d), 16, 0)
    return dict(hip=(.075*s, -.052-.020*bo, 0), hrot=(2, 13*s, 9*s), torso=(5+2*bo, -20*s, -14*s), head=(3-3*bo, 8*l, 8*l), aL=mix(ro(0), hi(s), up), aR=mix(ro(.5), hi(-s), up), hL=(8+16*l*up, 0, 10), hR=(8-16*l*up, 0, 10), c=(mix(70, 4, up), mix(36, -8, up)), s=(3+6*up, 0), gL=tch(s), gR=tch(-s), k=(.42, 1))
clip('dance1', 2.4, dance1, True, 20)
def dance2(t):                                                                      # clap and kick to both sides, wind up, a full turn with an open arm, and a pose
    T = 3.0; k = lambda *q: spline(t, [e[0] for e in q], [np.asarray(e[1], float) for e in q], T); yw = 360*sm(1.44, 2.10, t); sp = sm(1.30, 1.50, t)*(1-sm(2.0, 2.2, t)); wind = sm(1.12, 1.34, t)*(1-sm(1.36, 1.56, t)); po = sm(2.04, 2.2, t)*(1-sm(2.74, 2.98, t)); bo = -c1(t/.3)*(1-sp)*(1-po); n = float(k((0, 0), (.18, 1), (.42, 1), (.6, 0), (.78, -1), (1.02, -1), (1.2, 0), (3.0, 0)))
    clap = float(k((0, .2), (.06, 0), (.20, 1), (.44, 1), (.60, 0), (.66, 0), (.80, 1), (1.04, 1), (1.18, .1), (3, .2))); cl = np.r_[unit(A(.42, -.62, .66)), unit(A(-.80, .42, .62))]; op = lambda d: arm(38+16*d, 88+10*d, -30, 34); wi = np.r_[unit(A(-.10, -.25, .95)), unit(A(-.95, .05, .30))]
    aL = mix(cl, op(n), clap); aR = mix(cl, op(-n), clap); aL = mix(mix(aL, wi, wind), arm(160, 14, 0, 10), sp); aR = mix(mix(aR, arm(-20, 70, 0, 40), wind), arm(10, 96, -20, 14), sp); aL = mix(aL, arm(152, 22, -10, 18), po); aR = mix(aR, np.r_[unit(A(.80, -.50, -.10)), unit(A(-.80, -.25, .55))], po)
    kick = lambda d: (.01, .15*max(0, d)*(clap > .3), .22*max(0, d), 0, 10, 0); hop = .09*math.sin(math.pi*sm(1.55, 1.95, t)); lift = math.sin(math.pi*sm(1.42, 2.06, t))
    gL = mix(A(*kick(n)), A(.0, hop, .0, 24, 8, 0), sp); gR = mix(A(*kick(-n)), A(-.02, hop + .16*lift, -.08*lift, 40, 8, 0), sp); gL = mix(gL, A(.0, 0, .0, 0, 14, 0), po); gR = mix(gR, A(.05, 0, .16, -20, 26, 0), po)
    return dict(body=(0, yw, 0), piv=(0, 0, 0), hip=(-.045*n - .03*po, -.045-.018*bo+hop-.045*wind-.02*po, 0), hrot=(0, -26*wind, -5*n-6*po), torso=(4-7*sp-6*po, -30*wind+8*po, 9*n+9*po), head=(2-4*po, -6*wind + 8*po, 7*n-8*po), aL=aL, aR=aR, hL=(mix(4, -20, max(clap, sp)), 0, 0), hR=(mix(4, -20, max(clap, sp)), 0, 0), c=(mix(14, 2, clap), 0), s=(4, 0), gL=gL, gR=gR, k=(.3, 1))
clip('dance2', 3.0, dance2, True, 24)
def wave(t):
    f = t/.48; w, l = s1(f), s1(f-.13); b = s1(t/.96); q = stand(); q.update(hip=(.034, -.009+.004*b, .004), hrot=(0, -4, 6), torso=(-4, 2, -13-1.5*w), head=(0, 4, -5+3*l), aR=np.r_[unit(A(.90, .42, .22)), unit(A(.18+.34*w, .95, .12))], hR=(-6, 14*l, 14), cR=(-4, -12), sR=(8, 0), aL=arm(4, 18, 24, 26)); return q
clip('wave', .96, wave, True, 24)
def laugh(t):                                                                       # holds the belly, bends over, and throws the head back
    h, l = s1(t/.2), s1(t/.2-.2); g = float(spline(t, [0, .45, .95, 1.4], [A(0), A(1), A(1), A(0)], 1.6)[0]); q = stand()
    q.update(hip=(.01, -.045-.02*(1-g)+.007*h, -.02-.03*(1-g)), hrot=(mix(16, -6, g), -4, 2), torso=(mix(26, -14, g)+2.2*h, 2, -3+2*s1(t/1.6)), head=(mix(22, -24, g)+3*l, 2, 5*s1(t/1.6+.1)), aL=np.r_[unit(A(.42, -.86, .10)), unit(A(-.72, .02+.03*h, .70))], aR=np.r_[unit(A(.46, -.84, .16)), unit(A(-.80, -.14+.03*h, .60))], h=(26, 0, 26), c=(28, 12), s=(2+2.5*h, 6), gL=(.01, 0, 0, 0, 12, 0), gR=(.035, 0, .03, 0, 22, 0), k=(.34, 1)); return q
clip('laugh', 1.6, laugh, True, 24)
def sad(t):
    b = s1(t/3); sg = float(spline(t, [0, .9, 1.25, 2.2], [A(0), A(0), A(1), A(0)], 3)[0]); q = stand()
    q.update(hip=(.012*b, -.040+.012*sg, -.012), hrot=(3, 0, 1.5*b), torso=(20-8*sg, 0, -2*b), head=(30-6*sg, 7*b, 5+2*b), aL=arm(8, 5, 10, 8+3*sg), aR=arm(10, 5, 10, 8+3*sg), h=(10, 0, 0), c=(22, 8), s=(-3+7*sg, 10), gL=(-.02, 0, 0, 0, -4, 0), gR=(-.02, 0, .02, 0, -3, 0), k=(.04, 1)); return q
clip('sad', 3., sad, True, 12)
def sit(t):                                                                         # on an edge .42 m high at z = 0; the legs dangle
    b = s1(t/3); w, v = s1(t/1.5), s1(t/1.5+.5); return dict(hip=(0, -.36, -.06), hrot=(-14, 0, 0), torso=(4-1.5*b, 0, 2), head=(-4+b, 10*b, 4), i=(.285, .495, -.17, 1), p=(0, -1, 0, 1, 0, -.05, 1), a=arm(-20, 20, 0, 10), e=(.6, .1, -.6), c=(6, -6), s=(8, -4), w=0., lL=(80, 7, 62+16*w, 7), lR=(82, 8, 62+16*v, 8), f=(14, 0, 0))
clip('sit', 3., sit, True, 15)
# At the end of the road, and in the menu. Lan: light, on her toes, a bow with an open arm. Bo: broad, a fist in the air, hands on the hips.
VL = dict(hip=(.030, -.010, .0), hrot=(0, 14, 6), torso=(-7, -6, -11), head=(-6, -4, 9), aL=np.r_[unit(A(.62, .72, .10)), unit(A(-.12, .98, .10))], hL=(-24, 6, -20), cL=(-2, -14), aR=np.r_[unit(A(.74, -.62, -.20)), unit(A(-.90, -.05, .42))], hR=(24, 0, 30), cR=(20, 8), s=(4, 0), gL=(-.02, 0, 0, 0, 8, 0), gR=(-.02, .035, -.10, 48, 6, 0), k=(.12, 1), w=1.)
VL2 = {**VL, 'hip': (.032, -.004, .002), 'torso': (-9, -7, -12), 'head': (-8, -5, 11)}
keys('victory_lan', 2.6, (0, I0), (.16, dict(hip=(0, -.13, 0), hrot=(8, 24, 0), torso=(20, 20, 0), head=(6, 10, 0), aL=arm(30, 10, 40, 80), aR=arm(24, 12, 40, 76), h=(10, 0, 10), c=(30, 12), g=(.01, 0, 0, 0, 12, 0), k=(.3, 1), w=1., body=(0, 14, 0), piv=(0, 0, 0))), (.22, dict(g=(.0, .0, 0, 30, 10, 0))), (.36, dict(hip=(0, .21, 0), hrot=(0, 0, 0), torso=(-8, -16, 0), head=(-6, -10, 0), aL=arm(134, 30, 0, 20), aR=arm(112, 50, 0, 24), gL=(-.03, .20, -.02, 46, 4, 0), gR=(-.03, .25, -.12, 50, 4, 0), body=(0, -170, 0))),
     (.50, dict(g=(.0, .03, 0, 22, 9, 0))), (.56, dict(hip=(.01, -.09, 0), hrot=(6, 0, 0), torso=(14, 6, 0), head=(4, 0, 0), aL=arm(60, 60, 0, 40), aR=arm(20, 60, 0, 40), gL=(-.02, 0, 0, 0, 8, 0), gR=(.0, 0, -.03, 8, 10, 0), k=(.2, 1), body=(0, -340, 0))), (.70, dict(body=(0, -360, 0))), (.86, VL), (1.7, VL2), (2.6, {**VL, 'body': (0, -360, 0)}))
VB = dict(hip=(.0, -.050, .0), hrot=(0, -10, 0), torso=(-7, 6, 0), head=(-3, 2, -4), aL=np.r_[unit(A(.90, -.42, -.12)), unit(A(-.86, -.42, .30))], hL=(20, 0, 40), cL=(74, 40), aR=np.r_[unit(A(.90, -.42, -.12)), unit(A(-.86, -.42, .30))], hR=(20, 0, 40), cR=(74, 40), s=(3, -4), g=(.075, 0, 0, 0, 24, 0), k=(.5, 1), w=1.)
keys('victory_bo', 2.6, (0, I0), (.18, dict(hip=(-.01, -.17, -.02), hrot=(12, -16, 0), torso=(24, -20, 0), head=(4, 0, 0), aR=arm(-30, 26, 20, 96), aL=arm(40, 26, 40, 90), h=(8, 0, 10), c=(88, 48), g=(.06, 0, 0, 0, 20, 0), k=(.45, 1), w=1.)), (.36, dict(hip=(.0, .17, .02), hrot=(-6, 14, 0), torso=(-14, 16, -4), head=(-18, 0, 0), aR=arm(168, 12, 0, 6), aL=arm(-10, 34, 14, 100), gL=(.05, .20, -.08, 44, 14, 0), gR=(.05, .17, .04, 40, 14, 0), s=(8, 0))),
     (.56, dict(hip=(.0, -.15, .0), hrot=(8, 4, 0), torso=(10, 6, 0), head=(-8, 0, 0), aR=arm(150, 18, 0, 26), aL=arm(10, 40, 14, 90), g=(.075, 0, 0, 0, 24, 0))), (.74, dict(hip=(.0, -.055, .0), torso=(-10, 8, -3), aR=arm(158, 16, 0, 18), head=(-10, 0, 2))), (1.15, dict(aR=arm(152, 18, 0, 26), aL=arm(4, 40, 14, 90), torso=(-9, 6, -2), head=(-8, 2, 1), h=(8, 0, 10))), (1.5, VB), (2.0, dict(torso=(-9, 6, 0), head=(-6, 2, -5))), (2.6, VB))
def menu(t):                                                                        # standing a little turned, one hand at the hip
    b, w = s1(t/2.4), s1(t/4.8); q = stand(t, b, w); q.update(hrot=(0, -16-1.5*w, 5+w), torso=(-3-1.4*b, 10, -8-w), head=(1+.8*b, 8+3*w, 4), hip=(.030+.006*w, -.009+.0025*b, .004), aL=np.r_[unit(A(.84, -.50, -.20)), unit(A(-.84, -.42, .36))], hL=(26, 0, 44), cL=(40, 14), gR=(.045, 0, .085, 0, 28, 0), sL=(3+b, -3)); return q
clip('menu_pose', 4.8, menu, True, 15)
def menu_bo(t):                                                                     # a fist on the hip, the other hand rubs the back of the head
    b, w = s1(t/2.2), s1(t/4.4); r_ = s1(t/.55)*sm(.0, .5, (t/4.4) % 1)*(1-sm(.7, .95, (t/4.4) % 1)); q = broad(t, b, w); q.update(hrot=(0, 12+w, 2), torso=(-6-1.5*b, -6, -4-w), head=(6+b, -10+3*w, -6), aL=np.r_[unit(A(.90, -.42, -.12)), unit(A(-.86, -.42, .30))], hL=(20, 0, 40), cL=(74, 40),
        aR=np.r_[unit(A(.78, .62, .10)), unit(A(-.62, .62+.05*r_, -.48))], hR=(26, 4*r_, 14), cR=(34, 8), sR=(8, 0)); return q
clip('menu_pose_bo', 4.4, menu_bo, True, 20)

# ------------------------------------------------------------------ the file
def quats(R):
    """Rotations (n, 3, 3) to x y z w, without jumps."""
    o = []
    for m in R:
        t = np.trace(m)
        if t > 0: s = math.sqrt(t+1)*2; q = A((m[2, 1]-m[1, 2])/s, (m[0, 2]-m[2, 0])/s, (m[1, 0]-m[0, 1])/s, s/4)
        else: i = int(np.argmax(np.diag(m))); j, k = (i+1) % 3, (i+2) % 3; s = math.sqrt(max(1+m[i, i]-m[j, j]-m[k, k], 1e-12))*2; q = np.zeros(4); q[i] = s/4; q[j] = (m[j, i]+m[i, j])/s; q[k] = (m[k, i]+m[i, k])/s; q[3] = (m[k, j]-m[j, k])/s
        q = q/np.linalg.norm(q); o.append(-q if (o and q @ o[-1] < 0) or (not o and q[3] < 0) else q)
    return np.array(o)
def bake(c):
    n = max(2, int(round(c['T']*c['fps']))+1); F = []
    for i in range(n):
        q = c['f'](0. if c['loop'] and i == n-1 else c['T']*i/(n-1)); R, P, info = solve(q)
        for _ in range(3 if c['floor'] else 0): q = {**q, 'hip': np.asarray(q['hip'], float) - (E(q.get('body', (0, 0, 0))) @ ROT(np.asarray(q.get('spin', (0, 0, 0)), float))).T @ A(0, low(R, P), 0)}; R, P, info = solve(q) # on the floor: the hips move, a hand that stands somewhere stays there
        if c['floor']: P = P - A(0, low(R, P), 0)
        F.append((R, P, info))
    return F
def check(baked):
    """What can be measured: knees and elbows, wrists, through the floor, standing feet that slide, speed of the bones, loops that close."""
    d = lambda R: math.degrees(math.acos(clamp((np.trace(R)-1)/2, -1, 1))); bad = []
    for name, F in baked.items():
        c = CLIPS[name]; n = len(F); dt = c['T']/(n-1); W = [world(R, P) for R, P, _ in F]; say = lambda *a: bad.append((name,) + a)
        for i, (R, P, info) in enumerate(F):
            for s in ('_l', '_r'):
                k, e = rv(R['shin'+s]), rv(R['forearm'+s])
                if k[0] < -1.5 or abs(k[0]) > 150: say('knee', s, i, round(k[0]))
                if d(R['forearm'+s]) > 150: say('elbow', s, i, round(d(R['forearm'+s])))
                if d(R['hand'+s]) > 78: say('wrist', s, i, round(d(R['hand'+s])))
                if d(R['foot'+s]) > 78: say('ankle', s, i, round(d(R['foot'+s])))
                if d(R['thigh'+s]) > 145: say('hip', s, i, round(d(R['thigh'+s])))
            if d(R['neck']) + d(R['head']) > 95: say('neck', i, round(d(R['neck'])+d(R['head'])))
            y = low(R, P, None); y < -.015 and name not in ('sit',) and say('floor', i, round(float(y), 3))
        for b in NAMES:
            w = max(d(F[i][0][b].T @ F[i+1][0][b])/dt for i in range(n-1))
            if w > (1500 if b in ('hips',) else 1700): say('fast', b, round(w))
        if c['loop']:
            g = max(d(F[0][0][b].T @ F[-1][0][b]) for b in NAMES); v = max(np.linalg.norm(rv(F[0][0][b].T @ F[1][0][b]) - rv(F[-2][0][b].T @ F[-1][0][b]))/dt for b in NAMES)
            if g > .5: say('loop open', round(g, 1))
            if v > 260: say('loop jerk', round(v))
        if 'st' in c['meta']:                                                       # the ball of a standing foot goes back at exactly v
            v, st = c['meta']['v'], c['meta']['st']
            for s, o in (('_l', 0), ('_r', .5)):
                q = sorted((p*c['T'], W[i][1]['toe'+s][2]) for i in range(n-1) for p in [(i/(n-1)+o) % 1] if .25*st < p < st*.95)
                print(name, s, 'standing foot against the floor, m/s:', [round(float((q[j+1][1]-q[j][1])/(q[j+1][0]-q[j][0])+v), 2) for j in range(len(q)-1)])
    seen = {}
    for b in bad: seen.setdefault((b[0], b[1], b[2] if isinstance(b[2], str) else ''), []).append(b[-1])
    for k, v in seen.items(): print(*k, len(v), 'worst', max(v, key=abs) if all(isinstance(x, (int, float)) for x in v) else v[0])
def write(baked, dst):
    J = {'asset': {'version': '2.0', 'generator': 'moves.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'moves', 'children': [1]}], 'accessors': [], 'bufferViews': [], 'animations': []}; B = bytearray(); ix = {n: i+1 for i, n in enumerate(NAMES)}
    for n in NAMES:
        p = PAR[n]; J['nodes'].append({'name': n, 'translation': [round(float(x), 5) for x in HD[n]-(HD[p] if p else 0)]})
        if p: J['nodes'][ix[p]].setdefault('children', []).append(ix[n])
    def acc(a, ct, ty, norm=False):
        while len(B) % 4: B.append(0)
        J['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': a.nbytes}); B.extend(a.tobytes()); q = {'bufferView': len(J['bufferViews'])-1, 'componentType': ct, 'count': len(a), 'type': ty}
        if norm: q['normalized'] = True
        if ty == 'SCALAR': q['min'], q['max'] = [float(a.min())], [float(a.max())]
        J['accessors'].append(q); return len(J['accessors'])-1
    for name, F in baked.items():
        c = CLIPS[name]; n = len(F); tm = acc(np.linspace(0, c['T'], n).astype('<f4'), 5126, 'SCALAR'); ch, sp = [], []
        def add(node, path, o): sp.append({'input': tm, 'output': o, 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sp)-1, 'target': {'node': node, 'path': path}})
        for b in NAMES: add(ix[b], 'rotation', acc(np.round(quats(np.array([f[0][b] for f in F]))*4095).astype('<i2')*8, 5122, 'VEC4', True))
        add(1, 'translation', acc((np.round(np.array([f[1] for f in F])*4096)/4096).astype('<f4'), 5126, 'VEC3'))
        J['animations'].append({'name': name, 'channels': ch, 'samplers': sp, 'extras': {'loop': c['loop'], **c['meta']}})
    while len(B) % 4: B.append(0)
    J['buffers'] = [{'byteLength': len(B)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    raw = struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + bytes(B); g = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(g); return len(raw), len(g)
if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if a.endswith('.pack')), os.path.join(HERE, '../../web/sky/assets/moves.pack')); only = [a for a in sys.argv[1:] if a in CLIPS]
    baked = {n: bake(c) for n, c in CLIPS.items() if not only or n in only}
    if '--check' in sys.argv: check(baked)
    print(len(baked), 'clips', sum(len(f) for f in baked.values()), 'poses', 'bytes %d, packed %d' % write(baked, out))
