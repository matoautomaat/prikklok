"""WOLKENTUIN - what the people of the lands have in common: heads, hair, hands, sleeves, legs, shoes. See kit.py. lo = the light one for far away."""
from kit import *
from paint import UV, flat, face_uv
WHITE = lambda n: np.tile(flat('white'), (n, 1))
# ------------------------------------------------------------------ heads
HEADS = dict(f=dict(skull=(.112, .118, .122), jaw=(.088, .104, .086), jy=1.345, chin=(.023, .021, .026), cy=1.246, cheek=.032, nose=(.010, .011, .015)), m=dict(skull=(.113, .119, .123), jaw=(.096, .106, .090), jy=1.342, chin=(.040, .026, .032), cy=1.246, cheek=.036, nose=(.013, .013, .018)),
             k=dict(skull=(.118, .121, .124), jaw=(.102, .100, .090), jy=1.350, chin=(.026, .022, .028), cy=1.262, cheek=.040, nose=(.009, .009, .012)), r=dict(skull=(.120, .118, .124), jaw=(.116, .104, .098), jy=1.335, chin=(.052, .034, .038), cy=1.246, cheek=.050, nose=(.020, .018, .024)))
def skull(P, t, nose=True, up=0.):
    h = HEADS[t]; P = sidey(P); d = ball(P, (0, 1.438, -.014), A(*h['skull']) + up); d = mix(d, ball(P, (0, h['jy'], .020), A(*h['jaw']) + up), .035); d = mix(d, ball(P, (0, h['cy'], .060), A(*h['chin']) + up), .045); d = mix(d, ball(P, (.050, 1.292, .052), h['cheek'] + up), .03)
    if nose: d = mix(d, ball(P, (0, 1.306, .100), h['nose']), .014); d = d + .0045 * np.exp(-(((P[:, 0] - .050) / .026) ** 2 + ((P[:, 1] - 1.35) / .022) ** 2)) * (P[:, 2] > 0)
    return d
def head(p, t, pic, lo, tris=360, ears=True, tone=0, neck=True, bone='head', mist=None):
    ear = lambda P: ball(sidey(P), (.111, 1.340, -.008), (.012, .026, .018)); f = (lambda P: mix(skull(P, t), ear(P), .006)) if ears else (lambda P: skull(P, t)); g = lambda P: skull(P, t, False)
    V, F, N = sculpt(f, (-.14, 1.19, -.16), (.14, 1.58, .15), (100 if lo else tris * .84), 44, sym=True); q = np.abs(V[:, 0]) > .108; N = np.where(q[:, None], N, unit(slope(g, V, .004) + A(0, 0, .15))); c = V[F].mean(1); keep = (c[:, 1] > 1.215) ; F = F[keep]
    uv = face_uv(pic, V); back = V[:, 2] < .0; uv[back] = face_uv(pic, np.c_[np.sign(V[back, 0]) * .115, V[back, 1:]]); p.add(V, F, uv, only(bone), tone, 'skin', N, flag=1., mist=mist)
    if neck: r = .041 if t in 'fk' else .055; V, F, u, v = loft(around([(1.150, r * 1.5, r * 1.3, -r * 1.3), (1.195, r * 1.04, r * 1.04, -r * 1.04), (1.28, r, r, -r)], 6 if lo else 10, 2, -.010)); p.add(V, F, WHITE(len(V)), lambda V: (lambda k: dict(chest=1 - k, head=k))(step(1.17, 1.25, V[:, 1])), tone, 'skin', mist=mist)
    return p
# ------------------------------------------------------------------ heads of the village kit (folk_people.py): a painted face with loose eyes and mouth, hair with strands
import tempfile
made = lambda who: np.load(os.path.join(tempfile.gettempdir(), 'folk_kit', who + '.npy'), allow_pickle=True).item()
def cellv(who, U): return UV('p_' + who, U[:, 0], U[:, 1], 0)
def kithead(p, who, lo, mist=None, keep=None): # keep(V, tone) -> which points stay (what is under a helmet goes)
    q = made('head_' + who)['~' if lo else '']; V, F, C = q['V'], q['F'], q['C'].copy(); W = q['W']; assert W.shape[1] == len(p.names)
    if keep is not None: k = keep(V, np.round(C[:, 1] * 10)); F = F[k[F].any(1)]
    if mist is not None: C[:, 3] = mist
    p.kit = getattr(p, 'kit', []) + [(p.n, p.n + len(V))]; p.L.append((V, F + p.n, cellv(q.get('face') or who, q['U']), W, q['N'], C)); p.n += len(V); return p
# ------------------------------------------------------------------ hair: a cap that leaves the face free, and locks that flow over it
def hair(p, t, L, lo, tris=460, up=.017, open_=((0, 1.315, .135), (.090, .112, .110)), low=1.285, tone=1, n=70, lob=(-.21, 1.0, -.27), hib=(.21, 1.72, .20), extra=None, w=None, mist=None, cap=True):
    def f(P):
        d = skull(P, t, False, up); d = np.maximum(d, -ball(sidey(P), *open_)); d = np.maximum(d, low - P[:, 1] + np.where(P[:, 2] > 0, .06, 0) * 0) if cap else np.full(len(P), 9.)
        for q in L:
            pts, r = np.array(q[0], float), q[1]; k = q[2] if len(q) > 2 else .010
            for m in ((1, -1) if (len(q) > 3 and q[3]) else (1,)): c = curve(pts * A(m, 1, 1), 5 if lo else 8); d = mix(d, rod(P, c, np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(r)), r)), k)
        return d if extra is None else mix(d, extra(P), .008)
    V, F, N = sculpt(f, lob, hib, (100 if lo else tris), 40 if lo else n); a = np.arctan2(V[:, 0], V[:, 2] + .01); u = np.abs((a / math.pi * 1.5) % 2 - 1); p.add(V, F, UV('hair', u, np.clip((1.57 - V[:, 1]) / .50, 0, 1)), w or only('head'), tone, 'shine', N, mist=mist); return p
# ------------------------------------------------------------------ hands: an open hand, a little bent; the thumb forward
def hand_sum(P, big=1., glove=False):
    q = P - W0; a = q @ D; n = q @ PALM; z = q[:, 2]; b = big; P2 = np.stack([a, n, z], 1); d = ball(P2, (.034 * b, .002, .0), (.040 * b, .0155 * b, .031 * b))
    for i, (zz, l) in enumerate(((.022, .062), (.0075, .070), (-.0075, .066), (-.021, .054))): d = mix(d, rod(P2, [(.060 * b, .003, zz * b), (.060 * b + l * .55 * b, .006, zz * 1.08 * b), (.060 * b + l * b, .016 * b, zz * 1.1 * b)], [.0112 * b, .0105 * b, .0080 * b]), .006 if not glove else .010)
    return mix(d, rod(P2, [(.014 * b, .006, .022 * b), (.042 * b, .014 * b, .044 * b), (.066 * b, .018 * b, .050 * b)], [.0125 * b, .0115 * b, .0085 * b]), .010)
def hands(p, lo, tone=0, tris=120, big=1., made='skin', mist=None, long=1.):
    f = lambda P: hand_sum(P if long == 1 else W0 + (P - W0) @ (np.eye(3) + np.outer(D, D) * (1 / long - 1)), big); e = .17 * big * max(1, long); V, F, N = sculpt(f, W0 + D * .06 * long - A(.8, .9, .45) * e * .75, W0 + D * .06 * long + A(.8, .9, .45) * e * .75, 18 if lo else tris * .84, 20 if lo else 46); s = (V - W0) @ D; k = step(.058 * big * long, .085 * big * long, s)
    def side(q, m): X = (V, F, N) if m > 0 else flip(V, F, N); p.add(X[0], X[1], WHITE(len(V)), {'ha' + q: 1 - k, 'fi' + q: k}, tone, made, X[2], mist=mist)
    return p.both(side)
# ------------------------------------------------------------------ sleeves and legs. T: rows (metres along the arm from the shoulder, radius, how far the cloth hangs down)
def arm(p, T, pic, tone, lo, seg=10, sleeve=0., made='cloth', uvs=None, mist=None, cap=True, inside=None):
    T = np.array(T, float); seg = 6 if lo else seg; T = T if not lo or len(T) < 5 else T[[0, len(T) // 2, -1]]; t = np.linspace(0, TAU, seg + 1); up = A(-D[1], D[0], 0) # over the arm
    if T[0][0] < .02: # it begins at the shoulder: a round top, so that nothing sticks up when the arm hangs
        r = T[T[:, 0] < .03].max(0)[1]; T = T[T[:, 0] > r * .5]; T = np.r_[[(-r * .80, r * .42, 0), (r * .05, r * .97, 0)] if lo else [(-r * .88, r * .30, 0), (-r * .60, r * .70, 0), (-r * .10, r * .97, 0)], T]
    R = []
    for a, r, h in T:
        c = S0 + D * a; b = min(1., a / .25); ax = up * (1 - .0 * b); y = np.cos(t); R.append(c + np.outer(np.where(y > 0, y * r, y * r), ax) + np.outer(np.where(y < 0, -y * h, 0), A(0, -1, 0)) + np.outer(np.sin(t) * r, A(0, 0, 1)))
    R = np.stack(R); V, F, u, v = loft(R); w = w_arm('l', sleeve); W = w(V); N = normals(V, F); re = lambda W, q: {(k[:-1] + q if k[:2] in ('ua', 'fa', 'ha', 'sl') else k): z for k, z in W.items()}
    if cap: e = R[-1]; mid = e[:-1].mean(0); C = np.stack([e, mid + (e - mid) * .80 - D * min(.05, .5 * T[-1][1])]); V2, F2, u2, _ = loft(C, (False, True)); V2[-1] = V2[-1] - D * .02; W2 = w(np.r_[C[0], C[0], C[0][:-1].mean(0)[None]]); N2 = normals(V2, F2) # the dark inside
    def side(q, m):
        X = (V, F, N) if m > 0 else flip(V, F, N); p.add(X[0], X[1], UV(pic, u if m > 0 else 1 - u, v) if pic else WHITE(len(V)), re(W, q), tone, made, X[2], mist=mist)
        if cap: X = (V2, F2, N2) if m > 0 else flip(V2, F2, N2); p.add(X[0], X[1], WHITE(len(V2)), re(W2, q), tone, made, X[2], mist=mist, ao=np.where(np.arange(len(V2)) < len(e), .80, .60))
    return p.both(side)
def legs(p, T, pic, tone, lo, seg=10, made='cloth'): # T: rows (height, radius sideways, front, back) from low to high
    T = np.array(T, float); T = T if not lo or len(T) < 5 else T[[0, len(T) // 3, 2 * len(T) // 3, -1]]; c = lambda y: np.array([np.interp(y, [F0[1], K0[1], H0[1]], [F0[i], K0[i], H0[i]]) for i in range(3)]); R = np.stack([ring((c(y)[0], y, c(y)[2]), a, f, b, 6 if lo else seg, 2.1) for y, a, f, b in T]); V, F, u, v = loft(R); N = normals(V, F)
    def side(q, m): X = (V, F, N) if m > 0 else flip(V, F, N); p.add(X[0], X[1], UV(pic, u if m > 0 else 1 - u, 1 - v) if pic else WHITE(len(V)), w_leg(q), tone, made, X[2])
    return p.both(side)
def shoes(p, lo, tone=5, big=1., high=.0, tris=110, sole=6, made='shine', curl=0.):
    x0 = F0[0]
    def f(P): q = P - A(x0, 0, 0); d = mix(ball(q, (0, .045 * big, .045), (.043 * big, .043 * big, .075 * big)), ball(q, (.002, .040 * big, .100 * big), (.044 * big, .036 * big, .055 * big)), .03); d = mix(d, rod(q, [(0, .06, -.018), (0, .10 + high, -.020)], [.046 * big, .050 * big]), .02); d = mix(d, rod(q, [(0, .045, .13 * big), (0, .055 + curl, .185 * big)], [.028, .008]), .02) if curl else d; return np.maximum(d, .003 - q[:, 1])
    V, F, N = sculpt(f, (x0 - .075 * big, -.01, -.11), (x0 + .075 * big, .17 + high, .21 * big), 22 if lo else tris, 34); y = V[:, 1]; k = step(.115, .07, y); W = lambda q: {'ft' + q: k, 'sh' + q: 1 - k}
    def side(q, m): X = (V, F, N) if m > 0 else flip(V, F, N); p.add(X[0], X[1], WHITE(len(V)) if tone != 7 else UV('steel', .5 + (V[:, 0] - x0) * 2.4, np.clip(.94 - (V[:, 2] + .07) * 3.1, .02, .93)), W(q), tone, made, X[2], ao=np.where(y < .014, .55, 1.)) # iron shoes: plates over the toes
    return p.both(side)
# ------------------------------------------------------------------ the trunk and what hangs from it. T: rows (height, half width, front, back)
def trunk(p, T, pic, tone, lo, seg=16, W=None, made='cloth', cap=(False, False), pow_=2.3, flute=None, mist=None, flag=0., fold=1):
    T = np.array(T, float); seg = 8 if lo else seg; T = T if not lo or len(T) < 6 else T[np.unique(np.linspace(0, len(T) - 1, max(3, (len(T) + 1) // 2)).round().astype(int))]; R = around(T, seg, pow_)
    if flute: # folds: how many, how deep, from which height down
        n, dp, y0 = flute; a = np.linspace(0, TAU, seg + 1); y = R[..., 1]; k = np.clip((y0 - y) / max(1e-3, y0 - T[0][0]), 0, 1); g = 1 + dp * k * np.cos(a * n); R[..., 0] *= g; R[..., 2] *= g
    V, F, u, v = loft(R, cap); h = (V[:, 1] - T[0][0]) / (T[-1][0] - T[0][0]); u = np.abs((u * fold) % 2 - 1) if fold > 1 else u; p.add(V, F, UV(pic, u, 1 - h) if pic else WHITE(len(V)), W or w_body, tone, made, mist=mist, flag=flag); return p
def lump(p, f, lob, hib, tris, W, tone, made='cloth', n=40, uv=None, flag=0., mist=None, sides=False, sym=False, own=None):
    """any shape made of sums; sides: also on the other side, W then gets 'l' or 'r'"""
    V, F, N = sculpt(f, lob, hib, tris, n, sym=sym); U = WHITE(len(V)) if uv is None else uv(V) if callable(uv) else np.tile(uv, (len(V), 1)); T = tone(V) if callable(tone) else tone; a = own(V) if own else 1.
    if not sides: p.add(V, F, U, W, T, made, N, flag=flag, mist=mist, ao=a); return p
    def side(q, m): X = (V, F, N) if m > 0 else flip(V, F, N); p.add(X[0], X[1], U, W(q), T, made, X[2], flag=flag, mist=mist, ao=a)
    return p.both(side)
def ribbon(p, path, w, tone, W, lo, n=6, face=(0, 0, 1), pic=None, both_=True, made='cloth', mist=None): # a flat band; both sides are seen
    P = curve(path, 3 if lo else n); T = unit(np.gradient(P, axis=0)); X = unit(np.cross(T, A(*face))); w = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(np.atleast_1d(w))), np.atleast_1d(w)); L, R = P - X * w[:, None] / 2, P + X * w[:, None] / 2; m = len(P); V = np.r_[L, R]; F = np.array([q for i in range(m - 1) for q in ((i, i + m, i + 1), (i + 1, i + m, i + m + 1))]); N = normals(V, F); t = np.tile(np.linspace(0, 1, m), 2); U = UV(pic, np.r_[np.zeros(m), np.ones(m)], t) if pic else WHITE(2 * m); w_ = W(V) if callable(W) else W; p.add(V, F, U, w_, tone, made, N, mist=mist)
    if both_: p.add(V - N * .002, F[:, ::-1], U, w_, tone, made, -N, mist=mist, ao=.86)
    return p
def lionhead(P, c, r, turn=None): # our own small lion of cloud and brass: curls round a broad laughing face. c = middle, r = half width
    q = (P - A(*c)); q = (q @ turn if turn is not None else q) / r; s = sidey(q); d = ball(s, (0, 0, 0), (.72, .70, .42)); d = mix(d, ball(s, (0, -.22, .36), (.40, .26, .26)), .12); d = mix(d, ball(s, (.20, -.20, .52), (.20, .17, .16)), .05); d = mix(d, ball(s, (0, -.02, .60), (.13, .10, .11)), .05); d = mix(d, ball(s, (.30, .24, .36), (.17, .10, .12)), .06); d = cut(d, ball(s, (0, -.50, .52), (.26, .11, .2)), .03)
    for i, (a, b) in enumerate(((.12, .86), (.62, .74), (.92, .32), (.96, -.16), (.72, -.58), (.30, -.82))): d = mix(d, ball(s, (a, b, -.02), (.27, .27, .24)), .05)
    return d * r
