"""WOLKENTUIN, the shell of the great lion turtle: one curved shell, as an old giant tortoise has it. Five large plates and twelve rim plates on each side,
with grooves between them (no gaps), rings of growth round an old middle, a worn edge that hangs low between the legs and lifts over legs, neck and tail.
The land lies on its dome; where the land ends a mantle of earth and moss hangs over the plates, and runs down in the grooves.

    lip(th) -> y, d      edge(th, d)      face(th, s) -> points      near() -> the net      far(tone) -> a light one      sheet() -> colour, normal map
th: 0 = head, 1.57 = side, 3.14 = tail (the other half is the mirror). s: 0 at the edge of the land, 1 at the lip. d: metres out from the oval of the land.
scute.py writes it all to shellnear.pack and scute*.webp; turtle.py takes far(), turtle_limbs.py hangs the trunk under it.
"""
import math, numpy as np
from scipy.interpolate import PchipInterpolator as PC
from turtle import A, PI, TAU, unit, sm, mix, hexc, HX, HZ
import softbody as L
from softbody import grain
W = lambda a: np.asarray(a)[..., None]
# ------------------------------------------------------------------ the form
_T = [0, .52, .80, 1.05, 1.57, 2.09, 2.30, 2.62, PI]
_Y, _D = PC(_T, [-4.5, -6.9, -9, -12.3, -19, -12.2, -10, -8.9, -8]), PC(_T, [14, 16.7, 17, 15.8, 12, 16, 17, 16.9, 16])
def lip(th): t = np.abs(np.asarray(th, float)); return _Y(t), _D(t)
def edge(th, d):
    c, s = np.cos(th), np.sin(th); n = unit(np.stack([c / HX, 0 * c, s / HZ], -1)); return np.stack([HX * c, 0 * c, HZ * s], -1) + n * np.asarray(d)[..., None] if np.ndim(d) else np.stack([HX * c, 0 * c, HZ * s], -1) + n * d
_S = [0, .12, .30, .52, .72, .90, 1.0]; SEAM = .52
_PD, _PS, _PF = PC(_S, [0, .15, .35, .62, .80, .94, 1]), PC(_S, [0, .05, .19, .43, .655, .875, 1]), PC(_S, [0, .08, .27, .60, .81, .94, 1])
BIG, RIMS = np.array([0, .63, 1.26, 1.88, 2.51, PI]), np.arange(13) * PI / 12
_u = np.linspace(0, PI, 4001); _l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(edge(_u, .55 * lip(_u)[1]), axis=0), axis=1))]; LONG = _l[-1]     # how long half the shell is, half way down
along = lambda th: np.interp(th, _u, _l)                                         # metres from the head
back = lambda m: np.interp(m, _l, _u)
def wob(x, k, f): return grain(np.asarray(x, float) * f + 31 * k, k * 3.7 + 0 * np.asarray(x, float), 0.0, 2)
def seams(th, s):
    """where a point lies in the pattern: metres to the nearest groove, to the nearest standing groove, below the long groove (0..1), the number of its plate, and its place in the plate (-1..1 both ways)"""
    th, s = np.asarray(th, float), np.asarray(s, float); m = along(th); ln = 21.0
    i = np.clip(np.searchsorted(BIG, th + .010 * wob(s, 2, 6.) * (s < .6), 'right') - 1, 0, 4); xb = (th - BIG[i]) / (BIG[i + 1] - BIG[i]) * 2 - 1; hs = SEAM - .035 + .065 * (1 - np.abs(xb) ** 2.4) + .010 * wob(m, 5, .35); low = s > hs
    tb = th + .016 * wob(s * 3, 7, 1.) + .004 * wob(s * 40, 9, 1.); tr = th + .012 * (s - .75) * 3 + .004 * wob(s * 34, 11, 1.); sharp = lambda t, B: (lambda k: (k, np.minimum(np.abs(t - B[k]), np.abs(B[k + 1] - t)), (t - B[k]) / (B[k + 1] - B[k]) * 2 - 1))(np.clip(np.searchsorted(B, t, 'right') - 1, 0, len(B) - 2))
    kb, db, ub = sharp(tb, BIG); kr, dr, ur = sharp(tr, RIMS); per = LONG / PI * 1.02; up = np.where(low, dr, db) * per; lie = np.abs(s - hs) * ln; plate = np.where(low, 5 + kr, kb); x = np.where(low, ur, ub); y = np.where(low, (s - hs) / np.maximum(1 - hs, .1) * 2 - 1, (s + .30) / (hs + .30) * 2 - 1)
    return np.minimum(up, lie), up, low, plate, x, y, hs
def earth(th, s, up):
    """how deep the earth of the land lies on the shell here (m): uneven, and further down in the grooves"""
    m = along(th); reach = 2.3 + 1.9 * wob(m, 21, .11) + 1.0 * wob(m, 23, .37) + .45 * wob(m, 25, 1.3) + 3.8 * np.exp(-(np.asarray(up) / 1.25) ** 2) * (.7 + .6 * wob(m, 27, .2)); return np.clip(reach, .9, 9) - np.asarray(s) * 21.0
def base(th, s):
    th, s = np.broadcast_arrays(np.asarray(th, float), np.asarray(s, float)); y1, d1 = lip(th); k = sm(.95, 1.38, th) * sm(2.22, 1.80, th); q = np.clip(s, 0, 1); y = y1 * mix(_PF(q), _PS(q), k) + .9 * sm(.13, 0, q); return edge(th, d1 * _PD(q)) + np.stack([0 * y, y, 0 * y], -1)
def out_of(th, s, e=.004):
    a = base(th + e, s) - base(th - e, s); b = base(th, np.clip(s + e, 0, 1)) - base(th, np.clip(s - e, 0, 1)); n = unit(np.cross(a, b)); return n * np.sign((n * [1, 1.2, 1] * (edge(th, 1.) - edge(th, 0.) + A(0, .4, 0))).sum(-1, keepdims=True))
def swell(th, s, fine=False):
    """how far the plates stand out (m): a soft bulge over the whole height, each plate a little round, the grooves, the earth on top"""
    d, up, low, plate, x, y, hs = seams(th, s); m = along(th); o = 1.2 * np.sin(PI * np.clip(s, 0, 1)) ** .8 + .62 * sm(0, 5.5, d) - .52 * np.exp(-(d / .42) ** 2) + .35 * wob(m, 41, .06) * np.sin(PI * np.clip(s, 0, 1)); o = o + low * .30 * (1 - x * x) * sm(.7, 1, s) - low * .22 * sm(.86, 1, np.abs(x)) * sm(.85, 1, s)
    ea = earth(th, s, up); return o + .85 * sm(-.05, 1.1, ea) + (.10 * grain(m * .8, np.asarray(s) * 17, 3., 2) * sm(0, .6, ea) if fine else 0)
def face(th, s, fine=False):
    P = base(th, s) + out_of(th, s) * W(swell(th, s, fine) * sm(-.001, .10, np.asarray(s, float) + 0 * np.asarray(th))); chip = np.clip(wob(along(th), 51, .55) - .42, 0, 1) * 1.6 + np.clip(wob(along(th), 53, .16) - .55, 0, 1) * 2.4; return P + (edge(th, 0.) - edge(th, 1.)) * W(chip * sm(.90, 1, s)) + A(0, 1, 0) * W(chip * .4 * sm(.90, 1, s))
TURN = .90                                                                      # what of the height of its strip in the picture is the plate; the rest is the lip and what is under it
def ring_row(th, k):
    """the lip and what lies under it: k 0 the lower edge of the lip, 1 and 2 under it, on the way in"""
    y1, d1 = lip(th); P = face(th, 1 + 0 * th); n = edge(th, 1.) - edge(th, 0.); q = [(-.30, -1.05), (-1.5, -1.25), (-.30 * d1, -.2), (-.55 * d1, 1.2)][k]; return P + n * (W(q[0] + 0 * th)) + A(0, 1, 0) * W(q[1] + 0 * th)
# ------------------------------------------------------------------ the net seen from near
def columns():
    c = [0, PI]
    per = PI / LONG
    for t in np.r_[RIMS, BIG[1:-1]]: c += [t + o * per for o in (-2.6, -.62, 0, .62, 2.6)]
    c += list((RIMS[:-1] + RIMS[1:]) / 2); c = np.unique(np.round(np.clip(c, 0, PI), 5)); k = [c[0]]
    for q in c[1:]:
        if q - k[-1] > .42 * per: k.append(q)
    k[-1] = PI; return np.array(k)
STRIPS, STRIP_H, BLEED = 4, 448 / 2048, 5 / 2048
def place(m, v):
    """the place in the picture of (metres from the head, 0..1 down); the strip is picked by the caller through m"""
    k = np.clip(np.floor(m / (LONG / STRIPS)), 0, STRIPS - 1); return k, np.stack([(m / (LONG / STRIPS) - k) * (1 - 2 * BLEED) + BLEED, (k + v * (1 - 4 * BLEED / STRIP_H / 2) + BLEED / STRIP_H) * STRIP_H], -1)
def near():
    """points, ways out, picture places, colours, triangles of both sides"""
    c = columns(); cut = back(np.arange(1, STRIPS) * LONG / STRIPS); c = np.unique(np.r_[[q for q in c if np.abs(q - cut).min() > .006], cut]); hs = seams(c, 0 * c + .5)[6]
    fr = [0, .055, .12, .21, .32]; rows = [np.full(len(c), f) for f in fr] + [hs + o / 21. for o in (-2.4, -.62, 0, .62, 2.4)] + [mix(hs, 1, f) for f in (.42, .62, .80, .93, 1.0)]
    G = [np.stack([edge(c, -6.), ], 0)[0] + A(0, -4.5, 0), edge(c, -2.4) + A(0, -2.4, 0)] + [face(c, r) for r in rows] + [ring_row(c, k) for k in range(4)]; V = [0 * c, 0 * c] + [r * TURN for r in rows] + [0 * c + q for q in (.925, .95, .98, 1.0)]
    P = np.array(G); V = np.array(V); P[:, 0, 2] = P[:, -1, 2] = 0; n = len(c); m = len(P); X = P.reshape(-1, 3); q = np.zeros_like(P); a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); N = unit(np.cross(a, b)); mid = N[8]; N *= np.sign((mid * (edge(c, 1.) - edge(c, 0.))).sum()); N[:, [0, -1], 2] = 0; N = unit(N); N[0] = A(0, 1, 0)
    I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); w = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); NN = N.reshape(-1, 3); t = np.where((np.einsum('ij,ij->i', w, NN[t].sum(1)) < 0)[:, None], t[:, ::-1], t); t = t[np.linalg.norm(np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]), axis=1) > 1e-3]
    col = np.tile(np.arange(n), m); M = along(c)[col]; k = np.clip(np.floor(M[t].mean(1) / (LONG / STRIPS)), 0, STRIPS - 1); i = t.reshape(-1); kk = np.repeat(k, 3); u = M[i] / (LONG / STRIPS) - kk; v = V.reshape(-1)[i]; U = np.stack([np.clip(u, 0, 1) * (1 - 2 * BLEED) + BLEED, (kk + BLEED / STRIP_H + v * (1 - 2 * BLEED / STRIP_H)) * STRIP_H], 1); row = np.repeat(np.arange(m), n)[i]
    deep = np.interp(row, [0, 1, 2, 3, m - 5, m - 4, m - 3, m - 2, m - 1], [.4, .5, .9, 1, 1, .92, .74, .48, .34]); out = []
    for s in (1, -1):
        tone = 1 + .05 * wob(M[i], 61 if s > 0 else 67, .05) * 1.4; C = np.repeat((np.clip(deep * tone * .97, 0, 1))[:, None], 3, 1); f = np.arange(len(i)).reshape(-1, 3); out.append((X[i] * [1, 1, s], NN[i] * [1, 1, s], U, C, f if s > 0 else f[:, ::-1]))
    o = len(i); return [np.concatenate([out[0][j], out[1][j]]) for j in range(4)] + [np.r_[out[0][4], out[1][4] + o]]
# ------------------------------------------------------------------ the paint: for places on the shell their colour, and how high the skin is there (m)
HORN, PALE, CREAM, SLATE, GROOVE, UMBER, SOIL, SOIL2, MOSS, MOSS2, LIME, LICH = [hexc(s) for s in ('#8E7B62', '#B49E82', '#CFC2A8', '#6C686B', '#443A38', '#75583F', '#4C3B2C', '#7A6248', '#4C5A2B', '#6C7838', '#8F9A50', '#C9CDB2')]
def paint(th, s, under=None):
    th, s = np.asarray(th, float), np.asarray(s, float); q = np.clip(s, 0, 1); P = base(th, q).astype('f4'); d, up, low, plate, x, y, hs = seams(th, q); m = along(th); dn = q * 21.; g = lambda f, o=0, n=1: grain(P[..., 0] * f + o, P[..., 1] * f + o * .7, P[..., 2] * f, n); n0, n1, n2, n3, n4 = g(.045, 4, 2), g(.16, 9, 3), g(.6, 15, 2), g(1.9, 21, 2), g(4.6, 33, 1)
    R = L.DICE; pt = R[plate & 63, 11, 7]; pu = R[plate & 63, 23, 41]; cx = np.where(low, .25 * pt, .26 * pu); cy = np.where(low, .35 + .2 * pu, -.42 + .15 * pt); ex, ey = (x - cx) / np.where(x > cx, 1 - cx, 1 + cx), (y - cy) / np.where(y > cy, 1 - cy, 1 + cy); rho = (np.abs(ex) ** 4.2 + np.abs(ey) ** 4.2) ** (1 / 4.2) + .035 * n1 + .012 * n2
    many = np.where(low, 7.0, 9.0) + pt; rg = many * np.clip(rho, 0, 1.4) ** 1.25; k = np.floor(rg); f = rg - k; rt = R[k.astype(int) & 63, (plate * 5) & 63, 3]; keep = sm(-.75, .05, n1 + .55 * n2 + .5 * rho); step = sm(0, .16, f) * sm(1.0, .80, f); line = (1 - step) * keep * sm(.12, .3, rho)
    c = mix(HORN, PALE, W(np.clip(.34 + .42 * n1 + .26 * rt + .22 * (rho - .5), 0, 1))); c = mix(c, SLATE, W(sm(-.18, .62, n0 + .55 * (.62 - rho) + .3 * n1) * .72)); c = mix(c, UMBER, W(sm(.05, .8, g(.11, 51, 2) + .25 * (q - .5)) * .42)); c = c * W(1 + .10 * n2 + .055 * n3 + .05 * n4 + .07 * pt)
    a = np.arctan2(ey, ex); ray = grain(np.cos(a) * 9 + plate * 7, np.sin(a) * 9, rho * 1.1, 2); c = c * W(1 + .10 * ray * sm(.15, .5, rho)); c = mix(c, GROOVE * 1.25, W(line * .55)); c = mix(c, CREAM, W(sm(.18, .50, f) * sm(.85, .5, f) * keep * sm(.0, .7, n2 + .6 * n1) * .28))
    # worn places: the horn is polished pale, and full of thin scratches; flakes that came off
    worn = sm(.22, .62, g(.085, 71, 2) + .28 * n2); sc = sm(.60, .80, grain(m * .55 + dn * .35, dn * 3.6 - m * .5, 5., 2)) + sm(.62, .82, grain(m * 3.4 + dn * .6, dn * .42, 8., 2)); c = mix(c, CREAM * .96, W(np.clip(sc, 0, 1) * mix(.10, .52, worn))); c = mix(c, CREAM * .92, W(worn * .24)); fl = sm(.42, .50, g(.33, 81, 3) + .3 * worn); c = mix(c, PALE * .84, W(fl * .5))
    h = .15 * step * keep + .05 * n2 + .035 * n3 + .02 * ray - .05 * fl - .03 * np.clip(sc, 0, 1) * worn
    # an old crack that healed, and small ones from the grooves
    cr = np.abs(m - 137.5 - 1.7 * wob(dn, 91, .7) - .42 * (dn - 13)); crk = np.exp(-(cr / .16) ** 2) * sm(9.5, 11, dn); ec, _, _ = L.cells(m * .20 + .8 * n1, dn * .20 + .6 * n1, 7); crk = np.maximum(crk, sm(.030, .008, ec) * sm(.18, .5, g(.10, 95, 2)) * .8); c = mix(c, GROOVE * .7, W(crk * .8)); c = mix(c, PALE, W(np.exp(-((cr - .38) / .2) ** 2) * sm(9.5, 11, dn) * .35)); h = h - .16 * crk
    gr = np.exp(-(d / .34) ** 2); by = sm(2.2, .3, d); c = mix(c, c * hexc('#B9A596'), W(by * .55)); c = mix(c, GROOVE * W(.80 + .2 * n3), W(gr * .92)); c = mix(c, CREAM * .95, W(np.exp(-((d - .85) / .28) ** 2) * sm(-.3, .5, n2 + n1) * .34)); h = h - .30 * gr + .06 * np.exp(-((d - .9) / .35) ** 2)
    lic = np.maximum(sm(.50, .60, g(.55, 101, 2) + .22 * n0), sm(.56, .64, g(1.1, 111, 2) + .2 * n0)) * sm(1, .7, by); c = mix(c, mix(LICH, LIME, W(sm(.1, .5, n1) * .55)) * W(.88 + .18 * n4), W(lic * .52)); h = h + .03 * lic
    ea = earth(th, q, up); run = sm(.12, .62, grain(m * .55, dn * .035, 3., 2) + .15 * n2) * sm(.4, -2.5, ea) * sm(17, 5, dn); c = mix(c, c * hexc('#77705F'), W(run * .62)); c = mix(c, mix(MOSS, MOSS2, W(sm(-.4, .5, n3))), W(run * sm(.1, .7, n2) * .34))                                # dark tracks of water, a little green in them
    lipw = sm(.93, .995, q); c = mix(c, mix(PALE, CREAM, W(sm(-.2, .5, n2))) * W(1 + .08 * n3), W(lipw * .50)); fit = np.exp(-(up / .8) ** 2) * sm(.30, .75, n2 + .5 + .3 * n1) * sm(16, 7, dn) + np.exp(-(((q - hs) * 21 + .1) / .55) ** 2) * sm(.0, .6, n1 + .25 * n2)
    # the earth of the land: moss and roots on top, bare earth at its broken edge, moss in the grooves
    bl = .5 + .5 * np.clip(.55 * grain(m * 1.5, dn * 1.5, 7., 2) + .75 * grain(m * 5.2, dn * 5.2, 11., 2), -1, 1); mo = mix(mix(MOSS * .72, MOSS2, W(sm(.2, .75, bl))), LIME, W(sm(.72, 1.0, bl + .16 * n1) * .75)); mo = mix(mo, SOIL2, W(sm(.25, .7, g(.5, 121, 2)) * .35)); c = mix(c, mo * W(.72 + .3 * bl), W(np.clip(fit, 0, 1) * .80)); h = h + .16 * bl * np.clip(fit, 0, 1)
    b0 = ea + .28 * n3 + .18 * n4; e1 = sm(-.02, .22, b0); peb, pt2, pm = L.cells(m * 1.15, dn * 1.15, 5); so = mix(SOIL * .8, SOIL2, W(np.clip(.4 + .45 * n2 + .3 * n4, 0, 1))); stone = sm(.40, .30, pm) * (pt2 > .42); so = mix(so, mix(PALE, SLATE, W(.5 + .5 * n1)) * .95, W(stone * .8)); rt2 = sm(.10, .03, np.abs(grain(m * .5 + 2, dn * .13, 13., 2))) + sm(.07, .02, np.abs(grain(m * .9 + 9, dn * .22, 17., 2))); so = mix(so, hexc('#9A8262') * W(.85 + .2 * n4), W(np.clip(rt2, 0, 1) * .6))
    top = sm(.35, 1.15, b0 - .5 * n1 - .35 * n2 + .35 * (bl - .5)); so = mix(so, mo * W(.66 + .42 * bl), W(top)); c = mix(c, so, W(e1)); c = c * W(1 - .42 * sm(-.9, -.02, b0) * (1 - e1)); h = mix(h, .10 * n4 + .18 * stone + .12 * np.clip(rt2, 0, 1) * (1 - top) + top * (.10 + .30 * bl), e1) + .22 * e1
    if under is not None:                                                        # the lip and its under side: thick old horn in layers, darker inward
        ly = .5 + .5 * np.sin(under * 60 + 2.2 * n2 + 1.2 * n1); cu = mix(PALE, UMBER, W(sm(.05, .8, under + .2 * n1))) * W(.72 + .22 * ly + .08 * n3); u1 = sm(0, .08, under); c = mix(c, cu, W(u1)); h = mix(h, .09 * ly + .05 * n3, u1)
    return np.clip(c, 0, 1), h
def patches(w, h_):
    """at the foot of the sheet, side by side: two kinds of stone, the bark of a root, and mossy earth"""
    v, u = np.meshgrid((np.arange(h_) + .5) / h_, (np.arange(w) + .5) / w, indexing='ij'); C, H = [], []
    for k in range(4):
        X, Y = u * 9 + 40 * k, v * 9; n1, n2, n3 = grain(X * .5, Y * .5, 3. + k, 3), grain(X * 1.6, Y * 1.6, 5. + k, 2), grain(X * 5, Y * 5, 9. + k, 2)
        if k < 2: e, t, _ = L.cells(X * .55 + .6 * n1, Y * .55 + .5 * n1, 3 + k); c = mix(hexc('#77706A') if k else hexc('#8D8070'), hexc('#B5A88F'), W(np.clip(.45 + .5 * n1 + .2 * t, 0, 1))) * W(1 + .12 * n2 + .10 * n3); cr = sm(.05, .012, e) * sm(-.1, .4, n1); c = mix(c, GROOVE, W(cr * .7)); li = sm(.35, .5, grain(X * 1.1, Y * 1.1, 20. + k, 2)); c = mix(c, LICH if k else MOSS2, W(li * .5)); h = .2 * n1 + .08 * n2 + .05 * n3 - .15 * cr
        elif k == 2: r = grain(X * 2.6, Y * .34, 7., 3); r2 = grain(X * 8, Y * 1.0, 8., 2); c = mix(hexc('#54402E'), hexc('#A58C6A'), W(np.clip(.5 + .6 * r + .28 * r2, 0, 1))) * W(1 + .08 * n3); c = mix(c, MOSS2, W(sm(.3, .7, n1 + .3 * n2) * .55)); h = .16 * r + .08 * r2
        else: bl = np.clip(.5 + .3 * n2 + .45 * n3, 0, 1); c = mix(SOIL, SOIL2, W(np.clip(.5 + .5 * n2, 0, 1))) * W(1 + .15 * n3); mo = mix(MOSS * .75, LIME, W(bl ** 1.6)); c = mix(c, mo, W(sm(-.35, .1, n1))); h = .22 * bl
        C.append(c); H.append(h)
    return np.concatenate(C, 1), np.concatenate(H, 1)
def sheet(size=2048):
    from scipy.ndimage import gaussian_filter as blur
    sh = int(STRIP_H * size); col, H = np.zeros((size, size, 3)), np.zeros((size, size)); nm = np.zeros((size, size, 3)); one = LONG / STRIPS; bl = max(1, round(BLEED * size)); mu, mv = one / (size - 2 * bl), 21. / TURN / (sh - 2 * bl)
    def norm(h, a, b): return unit(np.stack([-np.clip(np.gradient(h, axis=1) / a, -1.6, 1.6) * .85, -np.clip(np.gradient(h, axis=0) / b, -1.6, 1.6) * .85, np.ones_like(h)], -1))
    for k in range(STRIPS):
        u = np.clip((np.arange(size) + .5 - bl) / (size - 2 * bl), -.004, 1.004); v = np.clip((np.arange(sh) + .5 - bl) / (sh - 2 * bl), 0, 1); V, M = np.meshgrid(v, (k + u) * one, indexing='ij'); M = np.where(M < 0, -M, np.where(M > LONG, 2 * LONG - M, M)); c, h = paint(back(M), V / TURN, np.clip((V - TURN) / (1 - TURN), 0, 1)); cav = h - blur(h, (5, 7)); c = np.clip(c * W(1 + np.clip(cav * 2.0, -.34, .24)), 0, 1); y = slice(k * sh, (k + 1) * sh); col[y] = c; nm[y] = norm(h, mu, mv); print('strip', k, c.mean((0, 1)).round(2), flush=True)
    r = size - 4 * sh; c, h = patches(size // 4, r); cav = h - blur(h, 6); col[4 * sh:] = np.clip(c * W(1 + np.clip(cav * 2, -.34, .24)), 0, 1); nm[4 * sh:] = norm(h, 9 / (size // 4), 9 / r); return col, nm
PATCH = (4 * STRIP_H, 1 - 4 * STRIP_H)                                           # where the patches begin, and how high they are
_fit = [i for i in range(1, 11) if int(along(RIMS[i]) // (LONG / STRIPS)) == int((along(RIMS[i + 1]) - .3) // (LONG / STRIPS))]
def tile(i, x, y):
    """one whole rim plate of the sheet, for a shell that is laid with other plates (homeshell.py): x, y from -1 to 1, the grooves are at the border"""
    i = _fit[i % len(_fit)]; a, b = RIMS[i], RIMS[i + 1]; th = a + (b - a) * (np.clip(x, -1, 1) + 1) / 2; m = along(th); k = np.clip(np.floor((along((a + b) / 2)) / (LONG / STRIPS)), 0, STRIPS - 1); hs = seams(th, 0 * th + .5)[6]; s = hs + (.985 - hs) * (np.clip(y, -1, 1) + 1) / 2
    return np.stack([np.clip(m / (LONG / STRIPS) - k, 0, 1) * (1 - 2 * BLEED) + BLEED, (k + BLEED / STRIP_H + s * TURN * (1 - 2 * BLEED / STRIP_H)) * STRIP_H], -1)
# ------------------------------------------------------------------ far away: the same shell in few pieces, plates and grooves in the colours of its points
def far(tone):
    per = PI / LONG; c = np.unique(np.round(np.clip(np.concatenate([[t - 1.5 * per, t + 1.5 * per] for t in RIMS[1:-1]] + [[0, 1.4 * per, PI - 1.4 * per, PI]]), 0, PI), 5)); hs = seams(c, 0 * c + .5)[6]; rows = [0 * c, 0 * c + .17, hs - .055, hs + .045, 0 * c + 1.0]; P = [face(c, r) for r in rows] + [ring_row(c, 2)]; P = np.array(P); P[:, 0, 2] = P[:, -1, 2] = 0; m, n = P.shape[:2]; N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); N *= np.sign((N[3] * (edge(c, 1.) - edge(c, 0.))).sum()); N[:, [0, -1], 2] = 0; N = unit(N); X, NN = P.reshape(-1, 3), N.reshape(-1, 3)
    th = np.tile(c, m); s = np.concatenate(rows + [0 * c + 1]); C, _ = paint(th, np.clip(s, 0, 1)); d, up, low, plate, x, y, _ = seams(th, s); mid = grain(plate * 3.3, plate * 1.7, 0.) * .5; row = np.repeat(np.arange(m), n)[:, None]; C = mix(HORN, PALE, W(np.clip(.55 + .5 * mid, 0, 1))) * W(.95 + .1 * grain(X[:, 0] * .1, X[:, 1] * .1, X[:, 2] * .1)); C = mix(C, SLATE, W(sm(0, .7, grain(X[:, 0] * .05, 3 + 0 * th, X[:, 2] * .05)) * .5)); C = mix(C, tone, .22); C = np.where(row == 0, mix(MOSS2, tone, .4), C); C = np.where(row == 1, mix(C, MOSS, .35 + .3 * sm(-.3, .5, grain(X[:, 0] * .12, 0., X[:, 2] * .12))[:, None]), C); C = np.where(row == 5, C * .42, C); C = np.where((row == 3), C * .86, C)
    I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); w = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, NN[t].sum(1)) < 0)[:, None], t[:, ::-1], t)
    narrow = np.diff(c)[np.tile(np.arange(n - 1), m - 1)] < 3.4 * per; dark = np.tile(narrow, 2); r0 = np.tile(np.repeat(np.arange(m - 1), n - 1), 2); i = t.reshape(-1); D = np.where(np.repeat((dark & (r0 == 3)) | (r0 == 2), 3), .50, 1.0)[:, None]; f = np.arange(len(i)).reshape(-1, 3); o = len(i)   # the narrow pieces between the plates are the grooves
    return [np.r_[X[i], X[i] * [1, 1, -1]], np.r_[NN[i], NN[i] * [1, 1, -1]], None, np.r_[C[i] * D, C[i] * D], np.r_[f, f[:, ::-1] + o]]
