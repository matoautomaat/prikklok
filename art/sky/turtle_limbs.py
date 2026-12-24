"""WOLKENTUIN, the living lion turtle: the parts of its body that are a tortoise. Four thick legs with overlapping scales, loose folds at elbow and wrist,
a round foot with a pale sole and five blunt nails; the tail with its hard point; and the trunk under the shell (loose skin round the legs, the bridge at the
side, the pale plates of the belly). Shapes and paint only: lion.py asks for them and puts them on the same skin and sheet as the head.

    B.limb() B.tail()      soft bodies              B.trunk(), B.trunk_way(P)     a net, and the ways out for fewer points
    B.paint(name, P, N, D, O) -> colour, height     for 'limb', 'tail', 'trunk'; None for all else
Metres; a limb lies along x: shoulder 0, elbow 14, wrist 27, toes 35, y up. Its front and outer side is up and -z: there are the large scales.
"""
import math, numpy as np
import turtle as T
import carapace as K
from turtle import A, PI, TAU, unit, sm, mix, hexc, HX, HZ
import softbody as L
F4 = np.float32
def use(m): pass                                                                # the kit is softbody.py now
W1 = lambda a: np.asarray(a, F4)[:, None]
SKIN, FOLD, WORN, PALE, DUST, MOSS, NAIL, TIP, SOLE, HORN, HORN2, DEEP = [hexc(s) for s in ('#7E766C', '#544B44', '#A79E92', '#BDB3A2', '#91846F', '#69733F', '#40372F', '#A6967A', '#B9A78B', '#C6B491', '#A08D6C', '#4B4038')]

def pebbles(u, v, n, seed=0, jig=.34):
    """a field of scales that closes after n of them in v: how far to the border, a tone, how far to its middle, and how far along it (-.5 behind ... .5 before)"""
    u, v = np.asarray(u, float), np.asarray(v, float); iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); d1 = np.full(u.shape, 9.); d2 = d1.copy(); tone = np.zeros(u.shape); al = np.zeros(u.shape); R = L.DICE
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = iu + a, iv + b; w = (q % n) & 63; x = p + .5 + jig * R[(p + seed) & 63, w, 3]; y = q + .5 + jig * R[p & 63, (w + seed) & 63, 9]; d = np.hypot(x - u, y - v); near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d)); tone = np.where(near, R[p & 63, w, 17 + seed % 9], tone); al = np.where(near, u - x, al); d1 = np.where(near, d, d1)
    return d2 - d1, tone, d1, al
def creases(s, at, w, deep, warp):
    """loose skin round a joint: a few deep folds that lie next to each other"""
    k = np.exp(-((s - at) / (w * 1.25)) ** 2); return k * deep * (np.abs(np.sin((s - at) / w * PI * 1.55 + warp)) ** .62 - .75), k

# ------------------------------------------------------------------ a leg
def _limb(P):
    """for points near the leg: how much the skin stands out there (m), and what kind of skin it is"""
    P = np.asarray(P, float); x, y, z = P[..., 0], P[..., 1] + .03 * np.clip(P[..., 0], 0, 40), P[..., 2]; a = np.arctan2(z, y); g = lambda f, o=0, n=1: L.grain(x * f + o, y * f, z * f, n)
    n1, n2 = g(.13, 3, 2), g(.45, 9); front = (np.cos(a) * .62 - np.sin(a) * .80); big = sm(-.42, .10, front + .30 * n1 + .35 * sm(26, 33, x)) * sm(1.5, 7.5, x + 2.5 * n1)
    joint = np.exp(-((x - 13.6) / 3.2) ** 2) + np.exp(-((x - 27) / 2.3) ** 2); big = big * (1 - .75 * np.clip(joint, 0, 1) * sm(.75, .1, front))
    warp = .9 * L.grain(x * .06, y * .16, z * .16) + .35 * L.grain(x * .2, y * .5, z * .5)
    s = np.where(x > 32, 32 + 7.6 * np.arctan2(x - 32, np.hypot(y + 1.4, z) + .4), x)                                                       # along the skin, also over the front of the foot
    e, t, m, al = pebbles(s / 1.95 + .14 * n2, a / TAU * 22 + .30 * n1, 22, 4, .42); s1 = sm(.02, .20, e) * (.62 + .30 * sm(.62, .05, m) + .20 * al)                                       # the large ones: a dome, higher at its far end like a roof tile
    f, u, q, _ = pebbles(s / 1.0 + .30 * n2, a / TAU * 44 + .5 * n1 + .25 * n2, 44, 11, .46); s2 = sm(.02, .24, f) * (.55 + .45 * sm(.6, .1, q))
    fr = x > 35.6 + .5 * n2                                                        # the front of the foot is looked at straight on: scales by height and width there, not round the leg
    if fr.any(): f_, u_, q_, _ = pebbles(z / 1.75 + 20 + .2 * n2, y / 1.55 + 220 + .2 * n1, 1000, 41, .36); f, u, q = np.where(fr, f_, f), np.where(fr, u_, u), np.where(fr, q_, q); s2 = np.where(fr, sm(.02, .24, f_) * (.75 + .6 * sm(.6, .1, q_)), s2); big = big * np.where(fr, .0, 1.)
    c1, k1 = creases(x + .10 * y, 13.6, 2.5, .95, warp); c2, k2 = creases(x, 27.2, 1.9, .72, warp * .8); c0 = sm(6, -3, x) * .8 * (np.abs(np.sin(x / 3.1 * PI + 1.6 * warp)) ** .6 - .7); inner = mix(1, .38, big)
    return dict(big=big, e=e, t=t, m=m, f=f, u=u, folds=(c1 + c2) * inner + c0, crease=np.clip(k1 + k2, 0, 1), n1=n1, n2=n2, front=front, out=mix(.13 * s2, .44 * s1, big) + (c1 + c2) * inner + c0 + .22 * n1)
TOES = (-6.0, -3.2, 0, 3.2, 6.0)
def _nail(z): o = abs(z); q = A(37.0 - .080 * o * o, -2.9 - .012 * o * o, z); d = unit(A(1, -.72, z * .05)); return q, q + d * 4.0 * (1 - .03 * o), d
NAILS = [_nail(z) for z in TOES]
def L_nail(i): q, e, d = NAILS[i]; s = 1 - .03 * abs(TOES[i]); return L.cone(q + A(-1.0, .2, 0), q + d * 2.2 * s, 1.80 * s, 1.72 * s, .2, 'nail'), L.cone(q + d * 2.0 * s, e, 1.70 * s, 1.15 * s, .5, 'nail')
def L_Body(bits): b = L.Body(); b.add(*bits); return b
def limb(nails=True):
    b = L.Body()
    def disp(P, d, soft=False):
        o = np.zeros(len(P)); k = np.abs(d) < 3
        if k.any(): Q = P[k]; q = _limb(Q); o[k] = ((q['folds'] * .55 + .32 * q['big'] + .22 * q['n1'] - .95 * np.exp(-((Q[:, 0] + .1 * Q[:, 1] - 12.6) / 1.2) ** 2) - .75 * np.exp(-((Q[:, 0] - 26.6) / 1.0) ** 2)) if soft else q['out']) * sm(3, 1.5, np.abs(d[k])) * sm(38.4, 35.6, Q[:, 0] - .25 * Q[:, 1] + .05 * Q[:, 2] ** 2)
        return o
    b.disp = disp; cone, ell = L.cone, L.ell
    b.add(cone((-10, 1.2, 0), (3, .8, 0), 9.6, 9.3, 1, 'arm'), cone((3, .8, 0), (14, .1, .4), 9.0, 6.9, 3, 'arm'), cone((14, .1, .4), (26, -.8, 0), 6.7, 5.7, 3, 'arm'))
    b.add(ell((7.5, 1.2, 2.2), (8.5, 7.8, 8.4), 3, 'arm'), ell((18.8, .4, -1.2), (7.6, 6.2, 7.6), 3, 'arm'), ell((13.2, -1.0, 5.6), (3.6, 3.6, 3.0), 2.2, 'arm'))                  # upper arm, forearm, the point of the elbow
    b.add(cone((26, -.8, 0), (31, -1.2, 0), 5.7, 6.0, 2.2, 'arm'), ell((33.2, -1.6, 0), (5.6, 5.6, 7.0), 2.4, 'foot'))
    n = unit(A(.62, -.785, 0)); c = A(37.2, -4.9, 0); b.add(L.Bit(lambda P: -((P - c) @ n), c, 16, 1.3, 'cut'))                                                                 # the sole: flat, on the ground when it walks
    for i, z in enumerate(TOES):
        q, e, d = NAILS[i]; b.add(ell(q + A(-1.7, 1.0, 0), (3.1, 2.7, 1.95), .55, 'toe'))
        if nails: b.add(*L_nail(i))
    return b

# ------------------------------------------------------------------ the tail: rings of scales, larger on the back, and a horn point
def _tail(P):
    P = np.asarray(P, float); x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(z, y); n1 = L.grain(x * .2, y * .2, z * .2, 2); w = 1.35 + .045 * np.clip(x + 30, 0, 40); s = np.interp(x, np.linspace(-34, 10, 45), np.r_[0, np.cumsum(1 / (1.35 + .045 * np.clip(np.linspace(-34, 10, 45)[1:] + 30, 0, 40)))])
    e, t, m, al = pebbles(s + .12 * n1, a / TAU * 12, 12, 23, .33); up = sm(-.5, .4, np.cos(a) + .2 * n1); f = np.abs(np.sin(x / 2.6 * PI + 1.4 * L.grain(x * .1, y * .2, z * .2))) ** .6 - .7
    return dict(e=e, t=t, m=m, up=up, n1=n1, out=(sm(.02, .22, e) * (.30 + .22 * sm(.6, .1, m) - .16 * al) * mix(.5, 1, up) + .22 * sm(.35, 0, np.abs(a)) * up) * sm(-32, -26, x) * mix(.6, 1, sm(-30, -8, x)) + .35 * f * sm(-6, 4, x))
def tail():
    b = L.Body(); b.disp = lambda P, d: np.where(np.abs(d) < 2, _tail(P)['out'] * sm(2, 1, np.abs(d)), 0); cone, ell = L.cone, L.ell
    b.add(cone((10, .3, 0), (-4, 0, 0), 6.6, 4.9, 1, 'arm'), cone((-4, 0, 0), (-14, -.2, 0), 4.7, 3.3, 3, 'arm'), cone((-14, -.2, 0), (-24, -.2, 0), 3.2, 2.0, 2, 'arm'), cone((-24, -.2, 0), (-29.5, .1, 0), 1.9, 1.4, 1.5, 'arm'), cone((-28.8, .1, 0), (-34, .5, 0), 1.28, .45, .25, 'nail'), ell((3, -2.4, 0), (7, 3.4, 4.6), 2.5, 'arm')); return b

# ------------------------------------------------------------------ the nets of leg and tail: rings, laid round the soft body by rays from its middle. Near, phone and far are the same
#                                                                    rings with fewer of them, and all three share ONE place on the picture: nothing is thinned out, so nothing gets facets or is pulled along
def _slerp(a, b, k):
    """turn from way a to way b"""
    w = np.arccos(np.clip((a * b).sum(-1), -1, 1))[..., None]; k = np.asarray(k)[..., None]; return unit(np.sin((1 - k) * w) * a + np.sin(k * w) * b)
def _hit(b, C, D, far=17.):
    """from the middle C along D: where the skin is"""
    sh = C.shape[:-1]; C, D = C.reshape(-1, 3), D.reshape(-1, 3); r = np.arange(.15, far, .45); lo = np.full(len(C), r[0]); hi = np.full(len(C), far); on = np.ones(len(C), bool)
    for q in r[1:]:
        i = np.nonzero(on)[0]
        if not len(i): break
        out = b.ask(C[i] + D[i] * q) > 0; hi[i[out]] = q; lo[i[~out]] = q; on[i[out]] = False
    for _ in range(11): m = (lo + hi) / 2; o = b.ask(C + D * m[:, None]) > 0; hi = np.where(o, m, hi); lo = np.where(o, lo, m)
    return (C + D * lo[:, None]).reshape(*sh, 3)
def _out(b, P, e):
    K_ = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); return unit(sum(b.ask(P + k * e)[:, None] * k for k in K_))
def _tube(b, mids, ways, n, lo, wide, e, seam):
    """mids: per ring its middle; ways(a) -> per ring a way out; lo: where the ring lies along the picture (m). The first and the last ring are one point"""
    a = seam + np.linspace(0, TAU, n + 1); m = len(mids); C = np.repeat(mids[:, None], n + 1, 1); D = ways(a); P = _hit(b, C, D); P[:, -1] = P[:, 0]; N = _out(b, P.reshape(-1, 3), e).reshape(m, n + 1, 3); U = np.stack(np.meshgrid(lo, np.linspace(0, wide, n + 1), indexing='ij'), -1); I = np.arange(m * (n + 1)).reshape(m, n + 1)
    t = np.concatenate([np.stack([I[:-1, :-1], I[1:, 1:], I[1:, :-1]], -1)[:-1].reshape(-1, 3), np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:]], -1)[1:].reshape(-1, 3)]); P, N, U = P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = t if (w * N[t].sum(1)).sum() > 0 else t[:, ::-1]; return P, N, t, U[t]
def _joined(L):
    P, N, t, U, o = [], [], [], [], 0
    for p, n, f, u in L: P.append(p); N.append(n); t.append(f + o); U.append(u); o += len(p)
    return np.concatenate(P), np.concatenate(N), np.concatenate(t), np.concatenate(U)
def _spread(n, lo, hi, thick):
    """n places from lo to hi, closer together where thick(x) is large"""
    x = np.linspace(lo, hi, 800); c = np.r_[0, np.cumsum((thick(x[1:]) + thick(x[:-1])) / 2)]; return np.interp(np.linspace(0, c[-1], n), c, x)
WIDE = dict(limb=43., tail=22.)
def piece(name, u):
    """which triangles are leg (0) and which are nail (1): two places on the picture"""
    return (u[:, :, 1].min(1) > WIDE[name] + .5).astype(int)
def rings(name):
    """{'h', 'm', 'f': P, N, t, uv (m, per corner)}"""
    R = {}
    for lv in 'hmf':
        if name == 'limb':
            b = limb(nails=False); sole = unit(A(.62, -.785, 0)); F0, F1 = A(-9, 1.2, 0), A(32.6, -1.5, 0); n, k, cap, end = dict(h=(48, 31, 4, 12), m=(20, 17, 2, 7), f=(8, 6, 1, 3))[lv]
            if lv != 'h': b.disp = (lambda f: lambda P, d: f(P, d, True))(b.disp)
            x = _spread(k, F0[0], F1[0], lambda x: 1 + 1.3 * np.exp(-((x - 13.6) / 3.) ** 2) + 1.3 * np.exp(-((x - 27) / 2.2) ** 2)); mid = np.stack([np.interp(x, (-10, 3, 14, 26, 32.6), q) for q in ((-10, 3, 14, 26, 32.6), (1.2, .8, .1, -.8, -1.5), (0, 0, .4, 0, 0))], 1)
            back, fr = np.linspace(1, 0, cap + 1)[:-1], np.linspace(0, 1, end + 1)[1:]; C = np.concatenate([np.tile(mid[:1], (cap, 1)), mid, np.tile(mid[-1:], (end, 1))]); lo = np.r_[-9 - back * 9, x, 32.6 + fr * 11.5]
            def ways(a): r = np.stack([0 * a, np.cos(a), np.sin(a)], -1); g = lambda v, k_: _slerp(np.tile(r, (len(k_), 1, 1)), np.broadcast_to(v, (len(k_), len(a), 3)), np.repeat(np.minimum(k_, .9999)[:, None], len(a), 1)); return np.concatenate([g(A(-1, 0, .001), back), np.tile(r, (len(x), 1, 1)), g(sole, fr)])
            L = [_tube(b, C, ways, n, lo, WIDE[name], dict(h=.3, m=.7, f=1.6)[lv], 2.23)]; q, w = dict(h=(8, 5), m=(6, 3), f=(4, 2))[lv]
            for i in range(5):                                                       # the nails: each a small horn of its own, all with one picture
                a0, a1, d = NAILS[i]; nb = L_Body(L_nail(i)); s = np.linspace(0, 1, w); c = a0 + (a1 - a0) * (s * .86)[:, None]; e1 = unit(np.cross(d, A(0, 1, 0))); e2 = np.cross(e1, d); C2 = np.concatenate([c, c[-1:], c[-1:]] if lv != 'f' else [c, c[-1:]]); fr2 = A(.5, 1) if lv != 'f' else A(1.); lo2 = np.r_[s * 3.6, 3.6 + fr2 * 1.4]
                def ways2(a, e1=e1, e2=e2, d=d): r = np.cos(a)[:, None] * e2 + np.sin(a)[:, None] * e1; return np.concatenate([np.tile(r, (w, 1, 1)), _slerp(np.tile(r, (len(fr2), 1, 1)), np.broadcast_to(d, (len(fr2), len(a), 3)), np.repeat(np.minimum(fr2, .9999)[:, None], len(a), 1))])
                p, m_, t_, u_ = _tube(nb, C2, ways2, q, lo2, 8.6, .12, PI); p[:q + 1] = a0 - d * 1.2 + (p[:q + 1] - a0) * .45; L.append((p, m_, t_, u_ + A(0, WIDE[name] + 1.2)))
            R[lv] = _joined(L)
        else:
            b = tail(); n, k, cap = dict(h=(28, 36, 3), m=(16, 20, 2), f=(6, 8, 1))[lv]
            if lv != 'h': b.disp = None
            x = _spread(k, 10, -33.4, lambda x: 1 + .8 * sm(-20, -33, x)); back = np.linspace(1, 0, cap + 1)[:-1]; C = np.concatenate([np.tile([[10., .3, 0]], (cap, 1)), np.stack([x, np.interp(x, (-34, -29, -14, 10), (.5, .1, -.2, .3)), 0 * x], 1), [[-33.4, .45, 0]]]); lo = np.r_[-10 - back * 6, -x, 34.4]
            def ways(a): r = np.stack([0 * a, np.cos(a), np.sin(a)], -1); g = lambda v, k_: _slerp(np.tile(r, (len(k_), 1, 1)), np.broadcast_to(v, (len(k_), len(a), 3)), np.repeat(np.minimum(k_, .9999)[:, None], len(a), 1)); return np.concatenate([g(A(1, 0, .001), back), np.tile(r, (len(x), 1, 1)), g(A(-1, 0, .001), A(1.))])
            R[lv] = _tube(b, C, ways, n, lo, WIDE[name], dict(h=.25, m=.5, f=1.)[lv], PI)
    return R

# ------------------------------------------------------------------ the trunk (half, z >= 0). It starts under the shell; at the side the bridge joins the shell to the belly, round legs, neck and tail there is loose skin
def side_of(th):
    """how much bridge there is: 1 in the middle of the side, 0 at the legs, the neck and the tail"""
    return sm(1.02, 1.32, th) * sm(2.10, 1.80, th)
def trunk():
    n = 51; th = np.r_[np.linspace(0, 1.0, 17)[:-1], np.linspace(1.0, 2.15, 18)[:-1], np.linspace(2.15, PI, 18)]; k = side_of(th); y1, d1 = K.lip(th); P = []; e = lambda d: K.edge(th, d)
    #        pocket: d, y (shares of the way from the rim to the belly)      bridge
    rows = (((.55, 0), (.60, 0)), ((.42, .00), (.84, .005)), ((.24, .16), (.80, .16)), ((.10, .34), (.70, .34)), ((.00, .52), (.52, .54)), ((-.10, .70), (.25, .74)), ((-.42, .86), (-.18, .88)))
    for i, ((a, u), (c, v)) in enumerate(rows):
        d = mix(a * d1, c * d1, k); y = mix(mix(y1, -36.2, u), mix(y1, -36.2, v), k); y = y + 1.5 * (i == 0); fold = (1 - k) * (i in (1, 2, 3, 4)); d = d + fold * .9 * np.sin(th * 31 + i * 1.1) + fold * .5 * np.sin(th * 53 - i); P.append(e(d) + np.stack([0 * th, y, 0 * th], 1))
    q = P[-1] * [1, 0, 1]
    for s, y in ((.72, -36.6), (.36, -37.2), (0, -37.3)): P.append(q * s + A(0, y, 0))
    P = np.array(P); P[:, 0, 2] = P[:, -1, 2] = 0; m = len(P); a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); N = np.cross(a, b); N[-1] = (0, -1, 0); N = unit(N); N = N * np.sign((N[2] * P[2] * [1, 0, 1]).sum()); N[-1] = (0, -1, 0); N[:, [0, -1], 2] = 0; N = unit(N); I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3)
    w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); t = t[np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1) > 1e-3]; return P, N, t
def trunk_way(p):
    n = unit(np.stack([p[:, 0] / HX ** 2, 0 * p[:, 0], p[:, 2] / HZ ** 2], 1)); k = sm(-20, -34, p[:, 1])[:, None]; return unit(n * (1 - k) + A(0, -1, 0) * k)

# ------------------------------------------------------------------ the paint
def hide(big, e, t, m, f, u, n1, n2, up, crease):
    """old tortoise skin: large worn scales with dark grooves, small ones between them, dust in the hollows"""
    s = mix(mix(SKIN * .92, SKIN * 1.10, W1(.5 + .5 * t)), WORN, W1(sm(.46, .05, m + .16 * n2) * (.30 + .3 * t))); s = mix(s, DUST, W1(sm(-.1, .8, n1) * .34)); s = mix(FOLD * .74, s, W1(sm(-.02, .13, e)))
    r = mix(SKIN * .84, SKIN * 1.04, W1(.5 + .5 * u)); r = mix(FOLD * .92, r, W1(sm(-.04, .20, f))); c = mix(r, s, W1(sm(.35, .65, big))); return mix(c, FOLD, W1(crease * .30))
def paint(name, P, N, D, O):
    n1, n2 = L.grain(P[:, 0] * .55, P[:, 1] * .55, P[:, 2] * .55, 2), L.grain(P[:, 0] * .14 + 3, P[:, 1] * .14, P[:, 2] * .14, 2); up = N[:, 1]; fine = L.grain(P[:, 0] * 2.6, P[:, 1] * 2.6, P[:, 2] * 2.6, 2)
    if name == 'limb':
        k = _limb(P); arm, foot, toe, nail = L.shares(D, [('arm',), ('foot',), ('toe',), ('nail',)], 5.); c = hide(k['big'], k['e'], k['t'], k['m'], k['f'], k['u'], n2, n1, up, k['crease']) * W1(mix(.74, 1.10, sm(-.45, .55, k['out'])) * (1 + .17 * n2 + .07 * fine)); x = P[:, 0]
        so = sm(.45, .72, N @ unit(A(.62, -.785, 0))) * sm(33, 35, x) * (1 - nail); crk = np.abs(L.grain(P[:, 0] * .8, P[:, 1] * .8, P[:, 2] * .8, 2)); sole = mix(SOLE * .55, SOLE, W1(sm(.0, .16, crk))) * W1(1 + .12 * n1); c = mix(c, sole, W1(so))
        c = mix(c, c * hexc('#D8D6DE') * 1.0, W1(sm(.0, -.8, up) * .5)); c = mix(c, MOSS * W1(.85 + .35 * n1), W1(sm(.55, .95, up + .35 * n2) * sm(-.05, .5, n1 + .2) * sm(20, 6, x) * .50)); mud = sm(29, 36, x + 2 * n1); c = mix(c, c * hexc('#C2B4A0'), W1(mud * .5))
        d = np.clip((x - 37.4 + .080 * P[:, 2] ** 2) / 4.4, 0, 1); line = .5 + .5 * np.sin(P[:, 0] * 5.5 + 1.2 * n1); nc = mix(NAIL, TIP, W1(sm(.35, 1.0, d + .16 * n1))) * W1(.86 + .16 * line + .10 * fine); c = mix(c, nc, W1(sm(.35, .7, nail))); h = .05 * fine * (1 - nail) + .035 * line * nail - .10 * so * sm(.16, .0, crk)
    elif name == 'tail':
        k = _tail(P); nail, arm = L.shares(D, [('nail',), ('arm',)], 6.); c = hide(np.ones(len(P)), k['e'], k['t'], k['m'], k['e'], k['t'], n2, n1, up, 0 * up) * W1(mix(.70, 1.04, sm(-.25, .55, k['out']))); c = mix(c, PALE * .80, W1(sm(-.2, -.9, up) * .5)); c = mix(c, MOSS * W1(.85 + .35 * n1), W1(sm(.55, .95, up + .35 * n2) * sm(0, .5, n1) * sm(-14, 0, P[:, 0]) * .5)); c = mix(c, mix(NAIL, TIP, W1(sm(-30, -34, P[:, 0]))), W1(sm(.35, .7, nail))); h = .045 * fine
    elif name == 'trunk':
        r = np.hypot(P[:, 0] / HX, P[:, 2] / HZ); th = np.arctan2(np.abs(P[:, 2]) / HZ, P[:, 0] / HX); k = side_of(th); y = P[:, 1]; run = th * 66; s = (y + 37) / 20
        f, u, q, _ = pebbles(run / 1.15 + .4 * n1, y / 1.15 + 200, 1000, 31, .44); wr = np.abs(np.sin((run + 2.6 * n2 + 1.1 * n1 + .16 * y) / 4.6 * PI)) ** .8; wr = mix(.8, wr, sm(-.35, .45, L.grain(run * .11, y * .10, 7., 2))); skin = mix(SKIN * .90, SKIN * 1.10, W1(.5 + .5 * u)); skin = mix(FOLD * .95, skin, W1(sm(-.05, .20, f))) * W1(mix(.84, 1.08, wr) * (1 + .16 * n2)); hs = .16 * sm(0, .24, f) + .42 * wr   # loose skin in folds that run down
        px = P[:, 0] + 1.6 * n2 + .02 * P[:, 2] ** 2 / 10 * np.sign(P[:, 0]); cut = np.array([-74, -50, -27, 1, 27, 50, 74.]); gx = np.min(np.abs(px[:, None] - cut[None]), 1); gz = np.abs(P[:, 2] + .7 * n1); g = np.minimum(gx, gz); i = np.searchsorted(cut, px); mid = (np.r_[-86, cut] + np.r_[cut, 86]) / 2; hw = (np.r_[cut, 86] - np.r_[-86, cut]) / 2
        q2 = np.maximum(np.abs(px - mid[i]) / hw[i], np.abs(np.abs(P[:, 2]) - 20) / 34); ring = q2 * 9 + .5 * n2; ring = ring - np.floor(ring); bel = mix(HORN, HORN2, W1(np.clip(.45 + .45 * n2 + .20 * L.DICE[(i * 5) & 63, 3, 8], 0, 1))) * W1(.90 + .10 * n1); bel = bel * W1(mix(.84, 1.03, sm(.0, .22, ring))); bel = mix(bel, DEEP, W1(sm(.55, .10, g) * .80)); bel = mix(bel, DUST * .8, W1(sm(.1, .8, L.grain(P[:, 0] * .35, y * .08, P[:, 2] * .35, 2)) * .45)); hb = .10 * sm(0, .2, ring) + .5 * sm(.1, .8, g)
        plate = np.clip(np.maximum(sm(-32.0, -34.0, y + .8 * n1), k), 0, 1); c = mix(skin, bel, W1(plate)); h = mix(hs, hb, plate); y1, _ = K.lip(th); O = mix(.42, 1.0, sm(-1.0, -9.0, y - y1 * 1.0))
    else: return None
    return np.clip(c * W1(mix(.40, 1.08, O) if name != 'trunk' else O), 0, 1), np.asarray(h, F4)
