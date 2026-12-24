"""WOLKENTUIN, the living lion turtle: the loose hair of its mane, the short hair of its chin and its whiskers, as bent ribbons that lie on the body of the
mane (turtle_head.py) in clumps, like roof tiles, and their picture (mane.webp: five strips of hair, then a hanging root, a fern and a vine for the shell)."""
from softbody import *
import turtle_head as H
from turtle_head import C, flow, deep, ramp, mane_, jawed, spin, HINGE, OPEN, INK

def step_out(b, p, e=.35):
    """how far from the skin, and which way is out"""
    K = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); return b.ask(p), unit(sum(b.ask(p + k * e)[:, None] * k for k in K))
ENDS, STEP = [(.0, .0), (.03, .24), (.32, .50), (.60, .79), (.86, .99)], [-9, .30, .60, .84]   # where on the ramp of the mane each strip of hair begins and ends, and from how dark a place on it grows
bell_ = lambda v, w: np.exp(-(v / w) ** 2)
_mean = []
def means():
    """the colour of each strip of hair from root to tip, as it comes out in the picture (light, not numbers)"""
    if not _mean:
        p = picture_of_hair(); n = len(p); w = n // 8
        for s in range(5): q, a = p[:, s * w:(s + 1) * w - (w // 8 if s == 0 else 0), :3] ** 2.2, (p[:, s * w:(s + 1) * w - (w // 8 if s == 0 else 0), 3:] > .5) + 1e-6; m = (q * a).sum(1) / a.sum(1); _mean.append(np.array([m[max(0, i - 40):i + 40].mean(0) for i in np.linspace(60, n - 90, 9).astype(int)]))
    return _mean
TONE = (1.0, 1.35, 1.75)                                                         # how green and blue go along when a hair is lighter or darker (the same three in echo/turtle_body.js)
def tone(strip, u, want):
    """a hair takes the tone of the mane where it lies: how much lighter or darker than its strip, in steps of a sixteenth"""
    m = means()[strip]; h = np.array([np.interp(u, np.linspace(0, 1, 9), m[:, k]) for k in range(3)]); t = np.asarray(want) ** 2.2; e = np.array(TONE); g = (np.log2(t / h) * e).sum() / (e * e).sum(); return float(np.clip(.45 + g * .20, .02, .88) ** 2.2)
class Hair:
    def __init__(s): s.V, s.N, s.U, s.K, s.F = [], [], [], [], []
    def ribbon(s, L, M, wide, strip, u0, u1, jaw, wind, stiff=.8, bend=.18, tint=None, end=.45):
        """L: its middle line, M: the ways out of the body under it. The light on it is that of the body below: one soft mane, no planks"""
        n = len(L) - 1; k0 = len(s.V); base = np.clip((L[0][0] - H.N0[0]) / (H.HJ[0] - H.N0[0]), 0, 1)
        for j in range(n + 1):
            u = j / n; d = unit(L[min(j + 1, n)] - L[max(j - 1, 0)]); m = M[j]; e = unit(np.cross(d, m)); w = wide * (.70 + 1.10 * u - (1.8 - end) * u * u); r_ = jaw if jaw else tone(strip, u, tint[j]) if tint is not None else .45 ** 2.2; own = unit(m - d * (m @ d))
            for g in (-1, 1): s.V.append(L[j] + e * g * w - m * w * bend); s.N.append(unit(m * stiff + own * (1 - stiff) + e * g * .30)); s.U.append(((strip + (u0 if g < 0 else u1)) / 8, .006 + .988 * u)); s.K.append((r_, base, wind * (.02 + .98 * u ** 1.7)))
            if j: a = k0 + 2 * j; s.F += [(a - 2, a - 1, a), (a - 1, a + 1, a)]
    def out(s): return np.array(s.V), np.array(s.N), np.array(s.U), np.array(s.K), np.array(s.F)
def tresses(b, many, segs, seed=5, whiskers=True, wide=1.0):
    """loose hair of one side. many: how many ribbons on the mane"""
    r = np.random.default_rng(seed); X = []
    while len(X) < many * 24:                                                  # places spread evenly over the body of the mane
        x = r.uniform(-30, 7.6, 4000); a = r.uniform(0, PI, 4000); p, N = mane_.on(x, a); J = np.interp(x, np.linspace(mane_.x0, mane_.x1, mane_.n), mane_.R.max(1)) / 24; J *= np.sqrt(1 + (1 / np.maximum(np.abs(np.hypot(N[:, 1], N[:, 2])), .25)) ** 2) / 2.2 * (1 + .9 * sm(1.0, .35, a)); keep = (r.random(4000) < J) & ~((x > 4.6) & (a < 1.9)) & (np.linalg.norm(p - H.EARC - A(1.0, -.6, .7), axis=1) > 4.5); X += list(np.c_[p, N, x, a][keep])
    X = np.array(X); clumps = many // 5; gap = 1.55 * math.sqrt(3300 / many) * .62; pick = []; grid = {}; own = gap * mix(.60, 1.32, sm(.28, .72, deep(X[:, :3])))     # closer together where it is light and you look at it
    for i in range(len(X)):                                                    # not too near each other
        c = tuple(np.floor(X[i, :3] / gap / 2.6).astype(int)); near = [j for d in np.ndindex(3, 3, 3) for j in grid.get(tuple(np.add(c, d) - 1), [])]
        if len(pick) < clumps and all(np.linalg.norm(X[i, :3] - X[j, :3]) > (own[i] + own[j]) * .95 for j in near): pick.append(i); grid.setdefault(c, []).append(i)
    n = len(pick); each = many // n; Q = X[pick][:, :3]; ask = np.repeat(Q, each, 0); rank = np.tile(np.arange(each), n); who = np.repeat(np.arange(n), each); m = len(ask)
    nn = X[pick][:, 3:6][who]; d0 = flow(ask); side = unit(np.cross(d0, nn)); off = ((rank + .5) / each - .5)[:, None] * side * (own[pick][who] * 2.0)[:, None] + r.normal(size=(m, 1)) * d0 * 1.1 + side * r.normal(size=(m, 1)) * .3; p = ask + off
    dk = deep(p); x = p[:, 0]; al = np.arctan2(p[:, 2], p[:, 1] + 1); front = sm(-1.5, 3.8, x); L = mix(mix(9.0, 13.5, sm(.35, .9, dk)), 4.2, front * sm(2.4, 1.9, al)) * (1 - .15 * sm(.8, .3, al)) * mix(1, .80, sm(2.0, 2.8, al)); one = r.uniform(.80, 1.22, n)[who]; L = L * one * r.uniform(.86, 1.12, m); curl = r.normal(size=n)[who] * .16; ph = r.uniform(0, TAU, n)[who]; lift = r.uniform(.2, .75, m) * mix(1, .45, front) + (.9 * sm(.8, .25, al) + .7 * bell_(al - 1.2, .5) * bell_(x + 7, 5)) * r.random(m) + (r.random(m) < .10) * r.uniform(.5, 1.5, m) * (1 - front)
    path, ways = [], []; p = p + C
    for j in range(segs + 1):
        u = j / segs; hgt = -.75 + (lift + .80) * math.sin(min(1, u * 1.5) * PI / 2) - .35 * u * u; d, w = step_out(b, p); k = np.where(d < 1.6, .85, np.where(d < 4, .30, 0)); p = p + w * ((hgt - d) * k)[:, None]; path.append(p.copy()); ways.append(w); q = p - C; f = flow(q); f = f - w * (f * w).sum(1, keepdims=True) * np.where(d < 2.5, .85, .2)[:, None]; s_ = np.cross(f, w); f = unit(f + s_ * (curl * 1.2 * np.cos(u * 4 + ph))[:, None] + A(0, -.14, 0) * u - off * (.10 * u))
        p = p + f * (L / segs)[:, None]; p[:, 2] = np.maximum(p[:, 2], .05)
    for _ in range(2): path = [path[0]] + [.25 * path[j - 1] + .5 * path[j] + .25 * path[j + 1] for j in range(1, segs)] + [path[-1] * .7 + .3 * (2 * path[-2] - path[-3])]    # no kinks
    dk = .72 * dk + .28 * deep(path[segs // 2 + 1] - C); h = Hair(); dk = dk + r.normal(size=n)[who] * .05 + r.normal(size=m) * .03; dk = np.minimum(dk, deep(ask + off) + .07); strip = np.searchsorted(STEP, dk); W = wide * r.uniform(.80, 1.35, m) * mix(.80, 1.18, sm(.28, .72, dk)) * (1 - .30 * front); fl = r.random(m) < .5; ways = np.array([H.soft(q, w, .85) for q, w in zip(path, ways)]); ways = unit(ways + np.array([ways.mean(0)]) * .6)
    own_ = r.normal(size=n)[who] * mix(.035, .075, sm(.45, .8, dk)); light = np.exp(r.normal(size=n)[who] * mix(.07, .15, sm(.45, .8, dk)) + r.normal(size=m) * .05)
    def want(i): return [ramp(deep(q[i:i + 1] - C) + own_[i] + .05 * j / segs)[0] * light[i] * (.90 + .12 * j / segs) for j, q in enumerate(path)]
    order = np.argsort(p[:, 0])
    for i in order: a, c = (.02, .98) if fl[i] else (.98, .02); h.ribbon([q[i] for q in path], ways[:, i], W[i], tint=want(i), strip=strip[i] if strip[i] else 0, u0=a if strip[i] else min(a, .84), u1=c if strip[i] else min(c, .84), jaw=0, wind=mix(.12, .62, sm(.1, .7, dk[i])) * (1 - .5 * front[i]))
    # the seam between face and mane: short hair that starts on the face and lies back over it
    k = 260 if segs > 2 and many > 500 else 30; al = np.linspace(.12, 2.25, k) + r.normal(size=k) * .03; xs = H.START(np.clip(np.cos(al) * 11, -14, 14)) + 3.4 * r.random(k) ** 1.6 * mix(1, .6, sm(.9, 1.6, al)) - .5; q, w = H.face_.on(xs, al); pq = C + q
    for _ in range(3): d, w = step_out(b, pq); pq = pq - w * (d + .12)[:, None]
    lk, mk = [pq.copy()], [w]; l = r.uniform(2.6, 5.4, k)
    for j in range(1, 4):
        f = flow(pq - C); f = unit(f - w * (f * w).sum(1, keepdims=True) * .9 + r.normal(size=(k, 3)) * .07); pq = pq + f * (l / 3)[:, None]; d, w = step_out(b, pq); pq = pq + w * (np.array([.0, .28, .42, .35])[j] - d)[:, None] * .8; lk.append(pq.copy()); mk.append(w)
    def skin_(v, j): v = v[None]; e = H.START(np.clip(v[:, 1], -14, 14)) - v[:, 0]; g = float(sm(-4.6, -.2, e)[0]); top = float(sm(4.5, 9.5, v[:, 1])[0]); return mix(mix(H.CHEEK, H.SAND * [.93, .88, .80], top * .75), ramp(deep(v) + .02)[0], g) * (.88 + .05 * j)
    for i in range(k): a, c = ((.02, .50), (.48, .98))[i % 2]; h.ribbon([v[i] for v in lk], H.soft(np.array([v[i] for v in lk]), np.array([v[i] for v in mk]), .5), (.50 if many > 500 else 1.1) * r.uniform(.7, 1.2), 1, a, c, 0, .08, tint=[skin_(v[i] - C, j) * r.uniform(.93, 1.07) for j, v in enumerate(lk)])
    # the chin: short pale hair that hangs from the jaw; it goes with it
    few = 190 if many > 500 else 22; G = lambda v: HINGE + (v - HINGE) @ spin(-OPEN)
    o = np.stack([16.6 - 6.0 * ((np.arange(few) * .618) % 1), -10.9 + 1.5 * r.random(few) * sm(12, 16, 16.6 - 6.0 * ((np.arange(few) * .618) % 1)), .1 + 3.9 * ((np.arange(few) * .382 + .2) % 1)], 1); o = np.array([G(C + v) for v in o])
    for _ in range(3): d, w = step_out(b, o); o = o - w * (d + .18)[:, None]                                          # on the skin of the chin itself, not in one row under it
    for i in np.argsort(o[:, 0]):
        under = float(sm(-.1, -.7, w[i, 1])); l = r.uniform(.55, 1.05) * mix(1.25, 1.0, under) * mix(.8, 1.1, float(sm(11, 14.5, o[i, 0] - C[0]))); d = unit(A(-.38, -1, .12 * r.normal())); d = unit(d - w[i] * (d @ w[i]) * mix(.97, .35, under)); L_ = [o[i] + d * l * u + w[i] * .20 * math.sin(min(1, u * 1.6) * PI / 2) + A(-.18, 0, 0) * u * u for u in np.linspace(0, 1, 3)]
        h.ribbon(L_, [unit(w[i] + A(.1, .25, 0))] * 3, .27 if many > 500 else .8, 0, *((.02, .44) if i % 2 else (.42, .84)), 1, .06, end=.18)
    # long pale hair out of the bowl of the ear, over its lower edge
    for i in range(26 if many > 500 else 5):
        t = r.uniform(-1.0, 1.0); o = C + H.EARC + A(1.2, -2.6, 1.0) + A(-.58, 0, .81) * t * 2.5 + A(0, abs(t) ** 1.5 * 2.9, 0) + r.normal(size=3) * .15; l = r.uniform(1.7, 2.9); d = unit(A(-.55, .55, -.25) + r.normal(size=3) * .22); L_ = [o + d * l * u + A(-.25, 0, -.1) * l * .35 * u * u for u in np.linspace(0, 1, 4)]
        h.ribbon(L_, [unit(A(.5, .75, .45))] * 4, .30 if many > 500 else .8, 1, *((.02, .5) if i % 2 else (.48, .98)), 0, .10, tint=[mix(H.CHEEK, H.EARB, .15 + .35 * u) * r.uniform(.85, 1.05) for u in np.linspace(0, 1, 4)], end=.2)
    if whiskers:
        for i, (y0, n_) in enumerate(((-3.45, 2), (-4.3, 2), (-5.15, 2))):
            for j in range(n_): o = A(15.4 - j * 1.6, y0, 5.3 + .1 * j); l = r.uniform(5.5, 8); d = unit(A(-.55 - .15 * j, -.08 - .16 * i, .85)); L_ = [C + o + d * l * u + A(-.10, -.22, 0) * l * u * u for u in np.linspace(0, 1, 4)]; h.ribbon(L_, [unit(A(.5, .7, .3))] * 4, .085, 0, .91, .97, 0, .05)
    return h.out()
def picture_of_hair(size=1024):
    """eight strips: five of hair (root above, tips below), a hanging root, a fern and a vine"""
    r = np.random.default_rng(6); w = size // 8; col = np.zeros((size, size, 3), F4); al = np.zeros((size, size), F4); v = (np.arange(size) + .5) / size; X = np.arange(w); one = lambda c: np.array(c)
    for s in range(5):
        a_, b_ = [ramp(np.array([e]))[0] for e in ENDS[s]]; a_, b_ = (hexc('#CFC3A8'), hexc('#E4DBC6')) if s == 0 else (a_, b_); ro = np.zeros((size, w, 3), F4); ra = np.zeros((size, w), F4); full = .86 if s == 0 else 1.0
        many = 170; two = s in (2, 4)
        for k in range(many):
            x0 = r.uniform(.05, .95); lob = (.28 if x0 < .5 else .72) if two else .5; x1 = lob + (x0 - lob) * r.uniform(.05, .72) + r.normal() * .04; on = r.uniform(0, .16) ** 1.0; end = (r.uniform(.50, 1.0) if k > many * .35 else r.uniform(.40, .72)); x = mix(x0, x1, v ** 1.5) + (.045 * np.sin(v * 5.2 + 1.3 * s) + .030 * np.sin(v * r.uniform(3, 6) + r.uniform(0, 6)) + .012 * np.sin(v * r.uniform(9, 16) + k)) * v; th = r.uniform(.008, .017) * np.clip((end - v) / .34, 0, 1) ** .6 * np.clip((v - on) / .10, 0, 1) ** .7; d = np.abs((X[None] + .5) / w - x[:, None]); a = np.clip((th[:, None] - d) * w + .5, 0, 1) * (v < end)[:, None]; tone = r.uniform(.88, 1.13) * mix(.86, 1.05, k / many); c = mix(a_, b_, W1(sm(.05, .95, v + r.normal() * .14)))
            if s in (2, 3, 4) and r.random() < .10: c = mix(c, H.GREY_, .55)
            c = c * tone; c = c[:, None] * (1 - .16 * np.clip(d / np.maximum(th[:, None], 1e-4), 0, 1)[..., None]); ro = mix(ro, c, a[..., None]); ra = np.maximum(ra, a)
        jag = np.interp(X, np.arange(0, w + 4, 3), r.normal(size=len(np.arange(0, w + 4, 3)))); f = (sm(.40, .24, v[:, None] + .05 * jag[None]) * sm(.05, .12, v[:, None] + .022 * jag[::-1][None])) * (np.abs((X[None] + .5) / w - .5) < (.46 - .30 * v)[:, None]); ro = np.where((ra < .5)[..., None], mix(a_, b_, W1(v))[:, None] * .86, ro); ra = np.maximum(ra, (f > .45) * 1.0)          # near the root no holes
        if s == 0: k = int(w * .88); ro[:, k:] = hexc('#EDE6D4'); ra[:, k:] = 0; ra[:, int(w * .895):int(w * .985)] = 1        # one strip of plain pale: whiskers
        col[:, s * w:(s + 1) * w] = ro; al[:, s * w:(s + 1) * w] = ra
    for s in range(5, 8):
        ro = np.zeros((size, w, 3), F4); ra = np.zeros((size, w), F4)
        def dab(cx, cy, rx, ry, a, c):
            x, y = np.meshgrid((X + .5) / w, v * 8); ca, sa = math.cos(a), math.sin(a); dx, dy = x - cx, y - cy; p, q = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry; k = np.clip((1 - p * p - q * q) * min(rx, ry) * w * .6, 0, 1); ro[:] = mix(ro, np.asarray(c) * (1 - .35 * np.exp(-(q / .16) ** 2))[..., None], k[..., None]); ra[:] = np.maximum(ra, k)
        if s == 5:                                                              # roots with moss
            for k in range(12): x0 = r.uniform(.2, .8); end = r.uniform(.3, 1); x = x0 + .05 * np.sin(v * r.uniform(4, 12) + k) + (r.uniform(-.2, .2)) * v; th = .035 * np.clip((end - v) / end, 0, 1) ** .6; d = np.abs((X[None] + .5) / w - x[:, None]); a = np.clip((th[:, None] - d) * w + .5, 0, 1) * (v < end)[:, None]; ro = mix(ro, (mix(hexc('#6B4A33'), hexc('#8FA24E'), r.uniform() ** 1.5) * (r.uniform(.7, 1.1)))[None, None], a[..., None]); ra = np.maximum(ra, a)
        else:
            for j in range(30 if s == 6 else 72):
                y = 8 * (.02 + .95 * j / (30 if s == 6 else 72)); g = mix(hexc('#4F7A38'), hexc('#A8C25A'), r.uniform())
                if s == 6: l = .40 * math.sin(PI * min(1, .25 + .8 * (1 - j / 30))); [dab(.5 + e * l * .5, y + l * .25, l * .55, .075, e * .45, g) for e in (-1, 1)]
                else: dab(.5 + .16 * math.sin(j * .7) + r.uniform(-.24, .24), y, .15, .20, r.uniform(-.8, .8), g)
            x, y = np.meshgrid((X + .5) / w, v); k = np.clip((.014 - np.abs(x - .5 - (.16 * np.sin(y * 44 * .7 / .95) if s == 7 else 0))) * w, 0, 1); ro = mix(ro, hexc('#5B6B34'), (k * (1 - ra))[..., None]); ra = np.maximum(ra, k)
        col[:, s * w:(s + 1) * w] = ro; al[:, s * w:(s + 1) * w] = ra
    from scipy.ndimage import distance_transform_edt as edt
    i = edt(al < .5, return_distances=False, return_indices=True); return np.concatenate([np.where(al[..., None] > .5, col, col[tuple(i)]), al[..., None]], -1)
