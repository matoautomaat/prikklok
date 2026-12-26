"""WOLKENTUIN - the head of a princess, with care. tales3d.py calls this for every figure.
The generator gives a beautiful painted face on a shape with few triangles, and only a hundred pixels of the picture are face. So here
  1. the head is unrolled as a label from a jar: a picture of its own, five pixels where there was one and a half, and sharpened as ink;
  2. the shadow that was painted on cheek, jaw and neck is taken out again, the light of the game does that;
  3. every long edge of the head is cut in two and its middle is laid on the round: no corners in cheek, jaw and hair.
Everything is measured as in tales3d.py: a picture of the figure 760 high, x from the middle, y from the top, z towards you."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H, BODY, LAB, WIDE, HIGH = 1024, 1792, 1024, 512, 2.15, 100. # the picture: the body above, the head below, then a strip for what a lock of hair covers (at the height of the eyes); how far round (radians to each side) and how much of the figure the label shows
def sample(img, uv):
    h, w = img.shape[:2]; x, y = np.clip(uv[..., 0] * w - .5, 0, w - 1.001), np.clip(uv[..., 1] * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[..., None], (y - j)[..., None]
    return (img[j, i] * (1 - a) + img[j, i + 1] * a) * (1 - b) + (img[j + 1, i] * (1 - a) + img[j + 1, i + 1] * a) * b
def raster(P, F, U, w, h): # P: x, y in pixels and how far out; what lies outermost wins
    z = np.full((h, w), -1e9); who = np.full((h, w), -1); uv = np.zeros((h, w, 2)); t = P[F]; lo, hi = t[:, :, :2].min(1), t[:, :, :2].max(1)
    for i in np.where((hi[:, 0] > 0) & (hi[:, 1] > 0) & (lo[:, 0] < w) & (lo[:, 1] < h))[0]:
        a, b, c = t[i]; x0, y0 = max(int(lo[i, 0]), 0), max(int(lo[i, 1]), 0); x1, y1 = min(int(hi[i, 0]) + 2, w), min(int(hi[i, 1]) + 2, h); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); u = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d; v = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / d; k = 1 - u - v; r = u * a[2] + v * b[2] + k * c[2]
        s = np.s_[y0:y1, x0:x1]; m = (u >= -1e-6) & (v >= -1e-6) & (k >= -1e-6) & (r > z[s]); z[s][m] = r[m]; who[s][m] = i; uv[s][m] = (u[..., None] * U[F[i, 0]] + v[..., None] * U[F[i, 1]] + k[..., None] * U[F[i, 2]])[m]
    return z, who, uv
def ink(im, n=16, k=.4, s=3.2, r=9): # the steps of the old pixels become flowing lines: every pixel looks across the line it lies on and walks to its own side (coherent shock filter)
    a = im.copy(); L = np.array([.3, .59, .11])
    for t in range(n):
        if t % 4 == 0: # which way the lines run
            g = nd.gaussian_filter(a @ L, s); gx, gy = nd.sobel(g, 1) / 8, nd.sobel(g, 0) / 8; xx, yy, xy = (nd.gaussian_filter(q, r) for q in (gx * gx, gy * gy, gx * gy)); th = .5 * np.arctan2(2 * xy, xx - yy); c, d = np.cos(th), np.sin(th); f = np.clip(np.sqrt(np.hypot(xx - yy, 2 * xy)) / 1.6 - .15, 0, 1)[..., None]
        g = nd.gaussian_filter(a @ L, s); h = c * c * nd.gaussian_filter(g, 1, (0, 2)) + d * d * nd.gaussian_filter(g, 1, (2, 0)) + 2 * c * d * nd.gaussian_filter(g, 1, (1, 1)); v = np.tanh(h * 3)[..., None]; a = a + k * f * np.where(v < 0, (nd.maximum_filter(a, (3, 3, 1)) - a) * -v, -(a - nd.minimum_filter(a, (3, 3, 1))) * v)
    return nd.gaussian_filter(a, (.9, .9, 0))
blur = lambda a, s, m: nd.gaussian_filter(a * m[..., None], (s, s, 0)) / (nd.gaussian_filter(m, s)[..., None] + 1e-4)
def label(Q, F, U, tex, eyes, mouth, axis, fix=None, near=.062, low=.3):
    """-> the picture (body and head), and for every triangle where its corners are in it"""
    ex, ey = (eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2; top = ey - 46; S = 2; w, h = W * S, LAB * S; a = np.arctan2(Q[:, 0] - ex, Q[:, 2] - axis); P = np.stack([(a / WIDE + 1) / 2 * w, (Q[:, 1] - top) / HIGH * h, np.hypot(Q[:, 0] - ex, Q[:, 2] - axis)], 1)
    t = P[F]; ok = (np.ptp(t[:, :, 0], 1) < w * .3) & (t[:, :, 0].min(1) > 3) & (t[:, :, 0].max(1) < w - 3) & (t[:, :, 1].min(1) > 3) & (t[:, :, 1].max(1) < h - 3); big = np.asarray(tex.resize((4096, 4096), Image.LANCZOS), float); fo = F[ok]; ids = np.where(ok)[0]
    z, who, uv = raster(P, fo, U, w, h); im = sample(big, uv); miss = who < 0; im = im[tuple(nd.distance_transform_edt(miss, return_distances=False, return_indices=True))]
    out_ = z
    def paint(im, miss, tone=None, z=z):
        # skin: what has the colour of her cheeks
        px = lambda x, y, r: (int((np.arctan2(x - ex, r) / WIDE + 1) / 2 * w), int((y - top) / HIGH * h)); yy, xx = np.mgrid[0:h, 0:w]; fy = top + yy / h * HIGH; fx = np.sin((xx / w * 2 - 1) * WIDE) * 40; mid = (np.abs(fx) < 22) & (fy > ey + 9) & (fy < mouth[1] - 7); lum = im @ np.array([.3, .59, .11]); q = im[mid]; ql = lum[mid]; tone = np.median(q[(ql > np.percentile(ql, 55)) & (ql < np.percentile(ql, 90))], 0) if tone is None else tone; L0 = tone @ np.array([.3, .59, .11]); ch = im / (im.sum(2, keepdims=True) + 1); c0 = tone / tone.sum()
        inmost = np.hypot(fx / 27, (fy - ey - 12) / 27) < 1; skin = (np.abs(ch - c0).max(2) < np.minimum(np.where(inmost, .062, near), .55 * np.abs(c0 - 1 / 3).max())) & (lum > L0 * max(.42, low)) & (lum < L0 * 1.35) & ~miss & (fy > ey - 45); skin = nd.binary_opening(skin, iterations=2); lab, n = nd.label(nd.binary_dilation(skin, iterations=3)); keep = np.bincount(lab[skin], minlength=n + 1) > (900 * S if z is out_ else 40); keep[0] = False; face = np.zeros(n + 1, bool); face[np.unique(lab[skin & mid])] = True; skin &= keep[lab] & (face[lab] | (fy > ey - 4)); m = nd.gaussian_filter(nd.binary_erosion(skin, iterations=2).astype(float), 3)
        inner = np.clip(1.25 - np.hypot(fx / 30, (fy - ey - 10) / 33), 0, 1); inner = nd.gaussian_filter(np.clip(inner * 4, 0, 1), 14); plain = skin & (lum > L0 * .6); wide = blur(im, 60 * S, plain.astype(float)); tight = blur(im, 12 * S, skin.astype(float))
        soft = im + (tone - wide) * .9; out = im + (tone * np.array([1.0, .985, .98]) - tight) * .94; even = soft * inner[..., None] + out * (1 - inner[..., None]); im = im + (even - im) * m[..., None]
        for s in (-1, 1): q = np.exp(-(((fx - s * 21) / 11) ** 2 + ((fy - (ey + mouth[1]) / 2 - 1.5) / 8) ** 2)) * m * .34 * (np.abs(xx / w - .5) < .3); im = im * (1 - q[..., None] * (1 - np.array([1.02, .86, .84]))) # a soft blush
        top_ = skin & (fy < ey - 13) & (np.abs(fx) < 24); q = nd.gaussian_filter(nd.binary_erosion(top_, iterations=3).astype(float), 3)[..., None] * .85; im = im + (blur(im, 9, top_.astype(float)) - im) * q # a forehead is smooth
        if fix: im = fix(im, dict(fx=fx, fy=fy, ex=ex, ey=ey, tone=tone, skin=skin, miss=miss, X=ex + np.sin((xx / w * 2 - 1) * WIDE) * np.maximum(z, 0), x=xx / w * 2 - 1))
        sharp = np.clip(nd.gaussian_filter(np.clip(1.5 - np.hypot(fx / 32, (fy - ey - 6) / 34), 0, 1), 9) * 3, .42, 1)[..., None]; im = np.clip(im, 0, 255); im = im + (ink(im) - im) * sharp
        return np.clip(im, 0, 255), skin, tone, c0, L0
    im, skin, tone, c0, L0 = paint(im, miss)
    # which triangles are wholly seen on the label (a lock before the ear hides the ear: that one keeps its old place)
    c = t[ok]; seen = np.ones(len(fo), bool)
    for q in ((1/3, 1/3, 1/3), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8), (.46, .46, .08), (.08, .46, .46), (.46, .08, .46)): p = np.tensordot(c, np.array(q), (1, 0)); i, j = np.clip(p[:, 0].astype(int), 0, w - 1), np.clip(p[:, 1].astype(int), 0, h - 1); seen &= z[j, i] < p[:, 2] + 1.2
    turn = (c[:, 1, 0] - c[:, 0, 0]) * (c[:, 2, 1] - c[:, 0, 1]) - (c[:, 2, 0] - c[:, 0, 0]) * (c[:, 1, 1] - c[:, 0, 1]); flat = np.linalg.norm(np.cross(Q[fo[:, 1]] - Q[fo[:, 0]], Q[fo[:, 2]] - Q[fo[:, 0]]), axis=1); front = np.median(np.sign(turn[(np.abs(c[:, :, 2].mean(1)) > 20)])); seen &= (turn * front > 0) & (np.abs(turn) / (h / HIGH) ** 2 > flat * .22); use = np.zeros(len(F), bool); use[ids[seen]] = True
    # the strip: pieces of face under a lock of hair
    y0, y1 = (ey - 16 - top) / HIGH * h, (ey + 34 - top) / HIGH * h; far = P[fo][:, :, 2].mean(1); hid = ~seen & (turn * front > 0) & (np.abs(turn) / (h / HIGH) ** 2 > flat * .3) & (np.abs(c[:, :, 0].mean(1) / w - .5) < .26) & (c[:, :, 1].min(1) > y0 + 3) & (c[:, :, 1].max(1) < y1 - 3); col = sample(np.asarray(tex, float), U[fo].mean(1)[None])[0]; hid &= (np.abs(col / (col.sum(1, keepdims=True) + 1) - c0).max(1) < min(.11, near * (1.8 if near > .03 else 1.15))) & (col @ np.array([.3, .59, .11]) > L0 * low); strip = np.zeros((h, w, 3)); hide = np.zeros(len(F), bool); hide[ids[hid]] = True
    if hid.any(): z2, w2, uv2 = raster(P, fo[hid], U, w, h); m2 = w2 < 0; i2 = sample(big, uv2); i2 = i2[tuple(nd.distance_transform_edt(m2, return_distances=False, return_indices=True))]; strip = paint(i2, m2, tone, z2)[0]
    small = lambda a, hh: Image.fromarray(np.clip(a, 0, 255).astype('u1')).resize((W, hh), Image.LANCZOS); hs = H - BODY - LAB
    old = np.asarray(tex, float).copy(); under = ~use & (Q[F].mean(1)[:, 1] > ey - 44) & (Q[F].mean(1)[:, 1] < top + HIGH + 14) & (np.abs(Q[F].mean(1)[:, 0] - ex) < np.where(Q[F].mean(1)[:, 1] > ey - 6, 48, 20)); _, wo, _ = raster(np.c_[U * 2048, np.zeros(len(U))], F[under], U, 2048, 2048); q = nd.binary_dilation(wo >= 0, iterations=2); ch = old / (old.sum(2, keepdims=True) + 1); q &= (np.abs(ch - c0).max(2) < min(near * (1.8 if near > .055 else 1.15 if near < .03 else 1), .75 * np.abs(c0 - 1 / 3).max())) & (old @ np.array([.3, .59, .11]) > L0 * low) & (old @ np.array([.3, .59, .11]) < L0 * 1.3); fit = under & (Q[F].mean(1)[:, 1] < ey - 8); _, wf, _ = raster(np.c_[U * 2048, np.zeros(len(U))], F[fit], U, 2048, 2048); brow = nd.binary_dilation(wf >= 0, iterations=2)
    q |= brow & nd.binary_closing(q, iterations=7) & (old @ np.array([.3, .59, .11]) > L0 * .95) # white specks, never a brow
    zone = skin.copy(); zone[int((ey - 14 - top) / HIGH * h):] = False; zone[:, :int(w * .42)] = False; zone[:, int(w * .58):] = False; high = np.median(im[zone], 0) if zone.sum() > 400 else tone # the forehead has its own light
    old = np.where(q[..., None], np.where(brow[..., None], high, tone * [.985, .965, .955]) + (old - blur(old, 5, q.astype(float))) * np.where(brow, .1, .4)[..., None], old); tex = Image.fromarray(np.clip(old, 0, 255).astype('u1'))
    pic = Image.new('RGB', (W, H)); pic.paste(tex.resize((W, BODY), Image.LANCZOS), (0, 0)); pic.paste(small(im, LAB), (0, BODY)); pic.paste(small(strip[int(round(y0)):int(round(y0)) + hs * S], hs), (0, BODY + LAB)); UV = U[F] * [1, BODY / H]; UV[use] = np.stack([P[F[use]][:, :, 0] / w, (BODY + P[F[use]][:, :, 1] / S) / H], 2)
    UV[hide] = np.stack([P[F[hide]][:, :, 0] / w, (BODY + LAB + (P[F[hide]][:, :, 1] - round(y0)) / S) / H], 2)
    return pic, UV, use, dict(near=near, low=low, pic=np.asarray(pic, float), ahead=(np.abs(Q[F].mean(1)[:, 0] - ex) < 40) & (Q[F].mean(1)[:, 1] < mouth[1] + 30), inmost=(np.abs(Q[F][..., 0] - ex) < 25) & (Q[F][..., 1] > ey - 5) & (Q[F][..., 1] < mouth[1] + 16) & (Q[F][..., 2] > axis + 8), clean=q & brow, hide=hide, skin=skin, im=im, tone=tone, c0=c0, L0=L0, old=np.asarray(tex, float))
def onskin(D, UV, use): # for every corner of every triangle: is it her skin (face, ears, neck)?
    h, w = D['skin'].shape; face = nd.binary_closing(D['skin'], iterations=14); yy, xx = np.mgrid[0:h, 0:w]; fy = yy / h * HIGH - 46; band = (fy > -21) & (fy < -4) & (np.abs(xx / w - .5) < .16); face |= band & nd.binary_closing(D['skin'], iterations=42) # brows are face, not hair
    soft = nd.gaussian_filter(face.astype(float), 3); a = sample(soft[..., None], np.stack([UV[..., 0], (UV[..., 1] * H - BODY) / LAB], -1))[..., 0]
    c = sample(D['im'], np.stack([UV[..., 0], (UV[..., 1] * H - BODY) / LAB], -1)); ch = c / (c.sum(-1, keepdims=True) + 1); l = c @ np.array([.3, .59, .11]); a = np.maximum(a, (np.abs(ch - D['c0']).max(-1) < np.minimum(np.where(D['inmost'], .085, D['near']), .5 * np.abs(D['c0'] - 1 / 3).max() + .04 * D['inmost'])) & (l > D['L0'] * .62) & (UV[..., 0] > .3) & (UV[..., 0] < .7))
    c = sample(D['old'], UV * [1, H / BODY]); ch = c / (c.sum(-1, keepdims=True) + 1); b = (np.abs(ch - D['c0']).max(-1) < np.where(D['inmost'], .085, min(D['near'], .5 * np.abs(D['c0'] - 1 / 3).max()))) & (c @ np.array([.3, .59, .11]) > D['L0'] * .6) | (sample(D['clean'][..., None].astype(float), UV * [1, H / BODY])[..., 0] > .5); r = np.clip(np.where(use[:, None], a, np.where(D['hide'][:, None], 1., b)), 0, 1)
    P = D['pic']; share = 0 # a triangle is skin or it is not: gloss of the hair may not run out over her forehead
    for q in ((.34, .33, .33), (.7, .15, .15), (.15, .7, .15), (.15, .15, .7), (.45, .45, .1), (.1, .45, .45), (.45, .1, .45)): c = sample(P, np.tensordot(UV, np.array(q), (1, 0))); ch = c / (c.sum(-1, keepdims=True) + 1); share = share + ((np.abs(ch - D['c0']).max(-1) < np.where(D['inmost'].all(1), .085, min(D['near'], .5 * np.abs(D['c0'] - 1 / 3).max()))) & (c @ np.array([.3, .59, .11]) > D['L0'] * max(.55, D['low']))) / 7
    r[(share > .5) & D['ahead']] = 1; r[D['inmost'].all(1) & use] = 1; return r
def split(Q, F, C, long, most=.9, turns=3):
    """Cut the edges for which long(a, b, angle) holds; the new point lies on the round. C: what every corner of every triangle carries (n, 3, k). -> Q, F, C, and from which two points each point came"""
    Q = Q.copy(); own = [(i, i) for i in range(len(Q))]; own = np.array(own)
    for _ in range(turns):
        key = np.round(Q * 200).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); n = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); N = np.zeros((inv.max() + 1, 3)); [np.add.at(N, inv[F[:, i]], n) for i in range(3)]; tot = np.zeros(len(N)); [np.add.at(tot, inv[F[:, i]], np.linalg.norm(n, axis=1)) for i in range(3)]; firm = np.linalg.norm(N, axis=1) / (tot + 1e-9); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        E = np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); a, b = inv[E[..., 0]], inv[E[..., 1]]; bend = np.arccos(np.clip((N[a] * N[b]).sum(-1), -1, 1)); cut = long(Q[E[..., 0]], Q[E[..., 1]], bend)
        f = np.minimum(firm[a], firm[b]); f = np.clip((f - .72) / .2, 0, 1) * np.clip((1.75 - bend) / .5, 0, 1); pa, pb = Q[E[..., 0]], Q[E[..., 1]]; mid = (pa + pb) / 2; da, db = ((mid - pa) * N[a]).sum(-1, keepdims=True) * N[a], ((mid - pb) * N[b]).sum(-1, keepdims=True) * N[b]; new = mid - (da + db) * .25 * f[..., None] * most
        base = len(Q); ids = np.full(cut.shape, -1); uniq = {}; pts, src = [], []
        for t, e in zip(*np.where(cut)):
            k = tuple(sorted(map(int, E[t, e])));
            if k not in uniq: uniq[k] = base + len(pts); pts.append(new[t, e]); src.append(k)
            ids[t, e] = uniq[k]
        if not pts: break
        F2, C2 = [], []
        for t in range(len(F)):
            p, c, k = F[t], C[t], ids[t]; m = [i for i in range(3) if k[i] >= 0]
            if not m: F2.append(p); C2.append(c); continue
            q = [(c[i] + c[(i + 1) % 3]) / 2 for i in range(3)]
            if len(m) == 3: T = [(0, 3, 5), (3, 1, 4), (5, 4, 2), (3, 4, 5)]
            elif len(m) == 1: i = m[0]; T = [(i, 3 + i, (i + 2) % 3), (3 + i, (i + 1) % 3, (i + 2) % 3)]
            else: i = [j for j in range(3) if k[j] < 0][0]; x, y, o = i, (i + 1) % 3, (i + 2) % 3; T = [(3 + y, o, 3 + o), (x, y, 3 + y), (x, 3 + y, 3 + o)]
            al, ac = [*p, *k], [*c, *q]
            for v in T: F2.append([al[v[0]], al[v[1]], al[v[2]]]); C2.append(np.array([ac[v[0]], ac[v[1]], ac[v[2]]]))
        Q = np.concatenate([Q, pts]); own = np.concatenate([own, src]); F = np.array(F2); C = np.array(C2)
    return Q, F, C, own
def hairline(im, o, keep=None): # grey mist between painted hairs: either hair or skin
    eye = np.zeros(im.shape[:2], bool)
    for s in (-1, 1): eye |= np.hypot((o['fx'] - s * 15) / 13, (o['fy'] - o['ey'] - 1) / 8) < 1
    l = im @ np.array([.3, .59, .11]); L0 = o['tone'] @ np.array([.3, .59, .11]); t = 1 / (1 + np.exp(-(nd.gaussian_filter(l, 3) / L0 - .52) * 22)); m = (~eye & (o['fy'] < o['ey'] + 34) & (l < L0 * 1.2)).astype(float) * (np.abs(o['x']) < .8) * ~((np.abs(o['fx']) < 24) & (o['fy'] > o['ey'] + 8)); m = m * ~keep(o) if keep else m; dark = np.median(im[(l < L0 * .16) & ~o['miss']], 0); m = nd.gaussian_filter(m, 4)[..., None]
    return im + (dark * (1 - t[..., None]) + o['tone'] * t[..., None] - im) * m * (np.abs(l - L0)[..., None] > L0 * .12)
def brown_eyes(im, o): # the model came with one grey eye and paint that ran down: her own brown, twice the same
    X, Y = o['X'], o['fy']; st = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1)
    for cx, cy in ((-15.3, 61.4), (16.0, 61.6)):
        run = st(3.4, 2.4, np.abs(X - cx)) * st(66.6, 67.4, Y) * st(73.6, 72.8, Y); im = im * (1 - run[..., None]) + o['tone'] * [1, .93, .91] * run[..., None]
        d = np.hypot(X - cx, Y - cy); up = st(-5.4, 5.4, Y - cy)[..., None]; iris = np.array([70, 38, 22]) * (1 - up) + np.array([150, 92, 48]) * up; iris = iris * (1 - .62 * st(4.5, 5.5, d)[..., None]); iris = iris * (1 - st(2.9, 2.3, d)[..., None]) + np.array([20, 12, 12]) * st(2.9, 2.3, d)[..., None]
        shine = np.maximum(st(1.35, .95, np.hypot(X - cx + 1.7, Y - cy + 2.1)), .55 * st(.8, .5, np.hypot(X - cx - 1.9, Y - cy - 2.2)))[..., None]; iris = iris * (1 - shine) + 252 * shine; m = (st(5.75, 5.3, d) * st(cy - 5.6, cy - 4.8, Y))[..., None]; im = im * (1 - m) + iris * m
    return im
NEAR = dict(elowen=(.021, .3), tove=(.05, .62)) # whose hair has almost the colour of her skin: how far that may differ, how dark it may be
FIX = dict(maud=brown_eyes, shuo=hairline, sable=lambda im, o: hairline(im, o, lambda o: (o['fy'] < o['ey'] - 4) & (o['fx'] > 12))) # who -> what only her head needs
