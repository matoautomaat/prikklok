"""WOLKENTUIN - the face of Eira, painted again: fair, soft and kind, as in the anime film. Shape, hair, crown, gem and dress stay as they are.
    python3 art/sky/eira_face.py [picture.png]       (numpy, scipy, pillow; about 20 seconds; the picture: her head from the front, with every piece)
It begins at the sheet and pack that tales3d.py made (kept in git, BASE), so it can run again and again. What it does:
  1. draws the face seen from the front, in millimetres (paint), and lays it on the head: every point of the label knows which place of her face it is;
  2. gives face, neck and hands one fair skin;
  3. takes away the old lids and the brown oval of the mouth, and puts three small painted skins before the face: closed eyes, a smile, a singing mouth.
     Each is cut out of the same painting, so its border is not seen. folk.js shows them (lids: 3)."""
import gzip, io, json, os, struct, subprocess, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from PIL import Image, ImageDraw; from scipy import ndimage as nd; import tales_head as TH, folk
BASE, DST = '72618df2', os.path.join(HERE, '../../web/sky/assets'); A = lambda *a: np.array(a, float)
W, H, BODY, LAB = TH.W, TH.H, TH.BODY, TH.LAB; EYE, LIP, NOSE = (34., 1621.5), 1563., 1580.
FAIR = A(252, 229, 221); BLUSH, ROSE, LASH = A(244, 172, 166), A(214, 130, 130), A(62, 46, 66)
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
old = lambda f: subprocess.run(['git', 'show', f'{BASE}:web/sky/assets/{f}'], cwd=HERE, stdout=subprocess.PIPE, check=True).stdout

def read(b):
    b = gzip.decompress(b); n = struct.unpack_from('<I', b, 4)[0]; X = json.loads(b[8:8 + n]); at = 8 + n; L = X['parts']; nv, nf = sum(p[1] for p in L), sum(p[2] for p in L); B = np.frombuffer(b, 'u1'); R = []
    for k in (nf * 3, *[nv] * 11, nv * 4, nv * 4): z = B[at:at + k].astype(int) | B[at + k:at + 2 * k].astype(int) << 8; at += 2 * k; R.append(np.where(z & 1, -(z + 1) // 2, z // 2))
    out, v0, f0 = [], 0, 0
    for name, v, f, sc in L:
        r = np.stack([np.cumsum(q[v0:v0 + v]) for q in R[1:12]], 1); x, y = r[:, 3] / 63, r[:, 4] / 63; z = 1 - abs(x) - abs(y); g = lambda a: np.where(a >= 0, 1., -1.); N = np.stack([np.where(z < 0, (1 - abs(y)) * g(x), x), np.where(z < 0, (1 - abs(x)) * g(y), y), z], 1); J, Q = (np.cumsum(R[i][v0 * 4:(v0 + v) * 4].reshape(4, -1).T, 0) for i in (12, 13))
        out.append(dict(name=name, V=r[:, :3] / sc, N=N / np.linalg.norm(N, axis=1, keepdims=True), U=r[:, 5:7] / 4096, C=r[:, 7:11] / 100, J=J, W=Q / 63, F=np.cumsum(R[0][f0 * 3:(f0 + f) * 3]).reshape(-1, 3))); v0 += v; f0 += f
    return X['extras'], out

# ------------------------------------------------------------------ the painting: x to her left (right in the picture), y up, in millimetres; 14 points to one
D, X0, Y0, X1, Y1 = 14, -66, 1534, 66, 1674; PW, PH = (X1 - X0) * D, (Y1 - Y0) * D; YY, XX = np.mgrid[0:PH, 0:PW]; XX = XX / D + X0; YY = Y1 - YY / D
def curve(*p, n=60): # a smooth line through points (x, y, how wide)
    p = A(*p); p = np.concatenate([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]]); o = []
    for i in range(1, len(p) - 2): t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = p[i - 1:i + 3]; o.append(b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))))
    return np.concatenate([*o, p[-2:-1]])
def mask(poly, soft=.12): im = Image.new('L', (PW, PH)); ImageDraw.Draw(im).polygon([((x - X0) * D, (Y1 - y) * D) for x, y in np.asarray(poly)[:, :2]], fill=255); return nd.gaussian_filter(np.asarray(im, float) / 255, soft * D)
def stroke(c, soft=.10): d = np.gradient(c[:, :2], axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1) / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9); w = np.maximum(c[:, 2:3], 0) / 2; return mask(np.concatenate([c[:, :2] + n * w, (c[:, :2] - n * w)[::-1]]), soft)
both = lambda f: sum(f(s) for s in (-1, 1)); blob = lambda x, y, a, b: np.exp(-((XX - x) / a) ** 2 - ((YY - y) / b) ** 2)
def over(im, m, col): return im + (np.asarray(col, float) - im) * np.clip(m, 0, 1)[..., None]
def skin():
    im = np.broadcast_to(FAIR, (PH, PW, 3)).copy(); ex, ey = EYE
    im = over(im, both(lambda s: blob(s * 37, 1597, 17, 8)) * .30, BLUSH); im = over(im, blob(0, NOSE + 5, 13, 6) * .20, BLUSH) # blush: cheeks, and a breath of it over the nose
    im = over(im, both(lambda s: blob(s * 15, ey + 2, 5, 13)) * .22, A(226, 176, 178)); im = over(im, both(lambda s: blob(s * 66, 1580, 13, 40)) * .30, A(232, 184, 186)); im = over(im, both(lambda s: blob(s * ex, ey + 9, 21, 9)) * .30, A(236, 186, 188)) # round the eyes, very light
    im = over(im, blob(0, 1546, 20, 6) * .30, A(238, 190, 186)); im = over(im, blob(0, NOSE + 5.5, 1.7, 2.6) * .75, A(255, 247, 243)) # under the chin; light on the tip of the nose
    for s in (-1, 1): im = over(im, stroke(curve((s * 1.7, NOSE - 2.6, .1), (s * 3.6, NOSE - 2.9, 1.0), (s * 5.2, NOSE - 1.7, .1)), .22) * .62, ROSE)
    return over(im, blob(0, NOSE - 4.6, 5.2, 1.9) * .46, ROSE)
def brows(im):
    for s in (-1, 1): im = over(im, stroke(curve((s * 13, 1638.6, 1.2), (s * 19.5, 1640.2, 3.2), (s * 28, 1641.5, 3.1), (s * 36, 1640.3, 2.0), (s * 42.5, 1637.6, .2)), .22) * .88, A(158, 148, 166))
    return im
SX = lambda x: 16.2 + (x - 17) * .87 # the whole eye and its lashes stay on the fine part of the sheet
TOP = ((17.0, -4.6), (20.5, .2), (26, 4.6), (33.5, 6.7), (41, 6.1), (47.5, 3.0), (52.4, -.6)); LOW = ((52.4, -.6), (47, -5.4), (38.5, -8.2), (29, -8.1), (21.5, -6.6), (17.0, -4.6)) # an eye that is open and rests
def eyes(im):
    ey = EYE[1]
    for s in (-1, 1):
        q = lambda P, w: curve(*[(s * SX(x), ey + y, v) for (x, y), v in zip(P, w)]); up, lo = q(TOP, [0] * 7), q(LOW, [0] * 6); hole = mask(np.concatenate([up, lo]), .12); e = np.broadcast_to(A(253, 251, 254), im.shape).copy(); e = over(e, st(3, 10, YY - ey) * .62, A(196, 186, 214))
        cx, cy = s * SX(34.6), ey + .7; RX, RY = 10.0, 11.9; r = np.hypot((XX - cx) / RX, (YY - cy) / RY); a = (YY - cy) / RY; iris = A(84, 78, 122) * (1 - st(.55, -.75, a))[..., None] + A(188, 194, 232) * st(.55, -.75, a)[..., None]
        ang = np.arctan2(YY - cy, XX - cx); iris *= (1 + .05 * np.sin(ang * 23) * st(.35, .8, r))[..., None]; iris = over(iris, st(.80, .98, r) * .85, A(66, 58, 96)); iris = over(iris, st(.46, .38, r) * .92, A(44, 38, 66)); iris = over(iris, blob(cx, cy - 6.2, 5.6, 2.4) * .55, A(226, 230, 252))
        e = e + (iris - e) * st(1.02, .96, r)[..., None]
        e = over(e, st(2.2, 6.6, YY - ey) * .55, A(74, 60, 96))
        im = im + (e - im) * hole[..., None]
        im = over(im, stroke(q(((20.5, 5.0), (27, 9.7), (34.5, 11.6), (43, 10.4), (51, 6.2)), (.1, .7, .9, .8, .1)), .2) * .55, A(196, 138, 144)) # the fold
        im = over(im, stroke(q(((51.4, -2.2), (46.8, -6.0), (38.5, -8.8), (29, -8.6)), (1.2, .9, .6, .1)), .18) * .62, A(150, 96, 108)) # the lower line, only outside
        im = over(im, stroke(q((*TOP[:-1], (53.2, .4), (58.2, 3.4)), (.6, 1.8, 2.7, 3.2, 3.6, 3.8, 2.8, .1)), .13), LASH)
        for x, y, u, v in ((48.2, 3.4, 53.4, 6.2), (43.6, 6.4, 47.6, 9.4)): im = over(im, stroke(q(((x, y), ((x + u) / 2 + .6, (y + v) / 2 - .3), (u, v)), (1.5, .9, .1)), .13), LASH)
        g = lambda x, y, r_: st(1.12, .88, np.hypot(XX - x, YY - y) / r_); im = over(im, g(cx - 3.4, cy + 2.6, 2.4), A(255, 255, 255)); im = over(im, g(cx + 3.8, cy - 5.0, 1.0) * .8, A(255, 255, 255)) # one clear light, the same side in both
    return im
def shut(im): # closed, as if she listens
    ey = EYE[1] - 5
    for s in (-1, 1):
        q = lambda P, w: curve(*[(s * SX(x), ey + y, v) for (x, y), v in zip(P, w)]); im = over(im, blob(s * 34, ey + 6, 15, 7) * .34, A(238, 178, 180)); im = over(im, stroke(q(((22, 11), (34, 15.5), (47, 11)), (.1, .8, .1)), .2) * .45, A(196, 138, 144))
        im = over(im, stroke(q(((17.8, 1.6), (24, -2.2), (34, -4.0), (44, -2.0), (51.5, 2.8)), (.5, 1.5, 1.9, 2.1, .4)), .14), LASH * 1.12)
        for x, y, u, v in ((50, 1.4, 54.8, -.4), (46.4, -1.2, 50.2, -4.4), (41.6, -2.9, 44, -6.4)): im = over(im, stroke(q(((x, y), ((x + u) / 2 + .3, (y + v) / 2 - .3), (u, v)), (1.3, .8, .1)), .13), LASH * 1.12)
    return im
LINE = A(176, 88, 98)
def lips(im, wide=12.5, up=1.3, dip=-.4, full=1.):
    y = LIP; c = curve((-wide, y + up, .1), (-wide * .55, y + dip + .3, .75), (0, y + dip - .2, .95), (wide * .55, y + dip + .3, .75), (wide, y + up, .1))
    top = curve((-wide * .82, y + up * .6, 0), (-3.4, y + 2.5, 0), (0, y + 1.75, 0), (3.4, y + 2.5, 0), (wide * .82, y + up * .6, 0)); low = curve((wide * .76, y + up * .3, 0), (4.6, y - 4.1 * full, 0), (0, y - 4.8 * full, 0), (-4.6, y - 4.1 * full, 0), (-wide * .76, y + up * .3, 0))
    im = over(im, mask(np.concatenate([top, c[::-1]]), .35) * .62, A(228, 142, 146)); im = over(im, mask(np.concatenate([c, low]), .45) * .66, A(240, 156, 156)); im = over(im, blob(0, y - 2.6, 3.4, .9) * .55, A(255, 226, 222)); im = over(im, stroke(c, .16) * .9, LINE)
    im = over(im, both(lambda s: blob(s * (wide + .5), y + up + .2, 1.3, 1.2)) * .35, LINE); return over(im, blob(0, y - 8.0, 6.4, 1.6) * .42, ROSE)
def sing(im):
    y = LIP; hole = np.concatenate([curve((-8.2, y + .8, 0), (-4, y + 2.7, 0), (0, y + 2.5, 0), (4, y + 2.7, 0), (8.2, y + .8, 0)), curve((8.2, y + .8, 0), (5.2, y - 5.2, 0), (0, y - 7.4, 0), (-5.2, y - 5.2, 0), (-8.2, y + .8, 0))]); m = mask(hole, .16); rim = np.clip(nd.gaussian_filter(m, 1.25 * D) * 2.6, 0, 1)
    im = over(im, rim * .60, A(236, 146, 148)); inside = np.broadcast_to(A(134, 58, 74), im.shape).copy(); inside = over(inside, blob(0, y - 6.6, 5.4, 3.0) * 1.0, A(226, 126, 132)); inside = over(inside, st(y + .6, y + 1.2, YY) * st(6.4, 5.6, abs(XX)), A(252, 246, 246)); return im + (inside - im) * m[..., None]

def main(show=None):
    extras, parts = read(old('tales_eira.pack')); src = np.asarray(Image.open(io.BytesIO(old('tales_eira.webp'))).convert('RGB'), float); names = [b[0] for b in extras['bones']['human']]; rest = A(*extras['folk']['eira']['rest']); near = parts[0]; ix = names.index
    plain = skin(); face = lips(brows(eyes(plain))); closed = brows(shut(plain)); smile = lips(plain, 16, 3.6, -1.1, .92); song = sing(plain)
    at = lambda im, x, y: nd.map_coordinates(im, [(Y1 - y) * D - .5, (x - X0) * D - .5], order=1, mode='nearest'); pick = lambda im, x, y: np.stack([at(nd.gaussian_filter(im[..., c], D / 9), x, y) for c in range(3)], -1)
    # ---- which place of the face every point of the label is
    piece = np.isin(near['J'][:, 0], [ix('eyes'), ix('talk')]); F = near['F'][~piece[near['F']].any(1)]; V = near['V'] * 1000; v = near['U'][:, 1] * H - BODY; lab = F[(v[F].min(1) > -.5) & (v[F].max(1) < LAB + .5)]; h = LAB
    _, who, xy = TH.raster(np.c_[near['U'][:, 0] * W, v, np.hypot(V[:, 0], V[:, 2])], lab, V[:, :2], W, h); _, _, zz = TH.raster(np.c_[near['U'][:, 0] * W, v, np.hypot(V[:, 0], V[:, 2])], lab, V[:, [2, 2]], W, h); x, y, z = xy[..., 0], xy[..., 1], zz[..., 0]; ok = who >= 0
    L = src[BODY:BODY + LAB]; ch = L / (L.sum(2, keepdims=True) + 1); warm = (ch[..., 0] - ch[..., 2] > .035) & (L.sum(2) > 300)
    hair = nd.gaussian_filter(((abs(ch[..., 0] - ch[..., 2]) < .045) & (L.sum(2) > 240) & (y > 1600)).astype(float), 1.5)[..., None]; calm = nd.gaussian_filter(L, (2.2, 2.2, 0)) * .75 + nd.gaussian_filter(L, (9, 9, 0)) * .25; L = L + (calm * .62 + L * .38 - L) * hair; L = L + (255 - (255 - L) * A(.80, .84, .70) - L) * hair # softer locks, a little lighter, a breath of lilac
    # her hairline, a little smoother than it was: inside it all is skin
    line = curve((0, 1676, 0), (13, 1681, 0), (22, 1679, 0), (34, 1667, 0), (45, 1652, 0), (54, 1637.5, 0), (59.5, 1622, 0), (62, 1606, 0), (61, 1590, 0)); inside = (z > 12) & (y > 1536) & (y < 1684) & (abs(x) < np.where(y > 1590, np.interp(-y, -line[:, 1][np.argsort(-line[:, 1])], line[:, 0][np.argsort(-line[:, 1])]), 61))
    gem = (ch[..., 2] > ch[..., 0] + .005) & (abs(x) < 13) & (y > 1654); gem = nd.binary_dilation(nd.binary_opening(gem, iterations=1), iterations=2); under = (y < 1548) & ~warm; flesh = (nd.binary_opening(warm, iterations=1) | inside) & ~gem & ~under & ok; m = nd.gaussian_filter(nd.binary_closing(flesh, iterations=2).astype(float) * ~gem, .8)[..., None]
    new = pick(face, x, np.clip(y, Y0 + 1, Y1 - 1)); new = new * (1 - .10 * st(1664, 1680, y) * st(60, 40, abs(x)))[..., None] # a little shade of the hair on her forehead
    side = st(60, 66, abs(x))[..., None] * (y < 1650)[..., None]; new = new * (1 - side) + side * (FAIR * .985); lab2 = L + (new - L) * m
    # ---- neck and hands on the body: the same skin
    B = src[:BODY]; ch = B / (B.sum(2, keepdims=True) + 1); w = nd.gaussian_filter(nd.binary_opening((ch[..., 0] - ch[..., 2] > .045) & (B.sum(2) > 330), iterations=1).astype(float), .8)[..., None]; lum = B @ A(.3, .59, .11); tone = np.median(B[w[..., 0] > .9], 0); fair = FAIR * .975 * np.clip(lum / (tone @ A(.3, .59, .11)), .70, 1.05)[..., None]; body = B + (fair - B) * w
    lay = F[~((v[F].min(1) > -.5) & (v[F].max(1) < LAB + .5))]; lay = lay[(abs(near['C'][lay][:, :, 3] - .6) < .02).all(1) & (V[lay][:, :, 2].min(1) > 8) & (V[lay][:, :, 1].min(1) > 1536) & (V[lay][:, :, 1].max(1) < 1690) & (abs(V[lay][:, :, 0]).max(1) < 66)]; uv = np.c_[near['U'][:, 0] * W, near['U'][:, 1] * H, np.zeros(len(V))]
    _, wo, xy = TH.raster(uv, lay, V[:, :2], W, BODY); i = nd.distance_transform_edt(wo < 0, return_distances=False, return_indices=True); xy = xy[tuple(i)]; rest_ = near['F'][~np.isin(near['F'], np.unique(lay)).all(1)]; _, w2, _ = TH.raster(uv, rest_[v[rest_].max(1) < 0], V[:, :2], W, BODY); keep = (wo >= 0) | nd.binary_dilation(wo >= 0, iterations=5) & (w2 < 0); clear = pick(plain, xy[..., 0], np.clip(xy[..., 1], Y0 + 1, Y1 - 1)); body = np.where(keep[..., None], clear, body); print(len(lay), 'pieces of her face on the old sheet painted too')
    # ---- three tiles in the empty strip below: what is shown on them, in millimetres
    tiles = dict(eyes=(closed, 0, (10.5, 1606.5, 58.5, 1639.5)), smile=(smile, 352, (-22, 1551.5, 22, 1573.5)), talk=(song, 704, (-22, 1551.5, 22, 1573.5))); tw, th = 304, 240; strip = np.broadcast_to(FAIR, (H - BODY - LAB, W, 3)).copy(); K = {}
    for n, (im, u0, (a, b, c, d)) in tiles.items(): gy, gx = np.mgrid[0:th, 0:tw]; strip[8:8 + th, u0 + 8:u0 + 8 + tw] = pick(im, a + (gx + .5) / tw * (c - a), d - (gy + .5) / th * (d - b)); K[n] = lambda px, py, u0=u0, b_=(a, b, c, d): ((u0 + 8 + (abs(px) - b_[0] if b_[0] > 0 else px - b_[0]) / (b_[2] - b_[0]) * tw) / W, (BODY + LAB + 8 + (b_[3] - py) / (b_[3] - b_[1]) * th) / H)
    sheet = np.concatenate([body, lab2, strip]).clip(0, 255).astype('u1'); pic = Image.fromarray(sheet)
    # ---- the small painted skins, a hair before the face
    out = []
    for p in parts:
        gone = np.isin(p['J'][:, 0], [ix('eyes'), ix('talk')]); F = p['F'][~gone[p['F']].any(1)]; V = p['V'] * 1000; s = 6; f = F[(V[F][:, :, 1].min(1) > 1530) & (V[F][:, :, 2].mean(1) > 10) & (abs(p['C'][F][:, :, 3] - .6) < .02).all(1)]; q = np.c_[(V[:, 0] - X0) * s, (Y1 - V[:, 1]) * s, V[:, 2]]; deep, _, _ = TH.raster(q, f, p['U'], (X1 - X0) * s, (Y1 - Y0) * s); deep = deep[tuple(nd.distance_transform_edt(deep < -999, return_distances=False, return_indices=True))]; front = np.unique(f) # only skin: a lock of hair stays before it
        P = {k: [p[k]] for k in 'VNUCJW'}; T = [F]; n = len(V)
        for name, (_, _, (a, b, c, d)) in tiles.items():
            for side in ((-1, 1) if a > 0 else (1,)):
                nx, ny = (13, 9) if p is near else (5, 4); gx, gy = np.meshgrid(np.linspace(a, c, nx) * side, np.linspace(d, b, ny)); gx, gy = gx.ravel(), gy.ravel(); i, j = ((Y1 - gy) * s).astype(int), ((gx - X0) * s).astype(int); gz = np.max([deep[np.clip(i + di, 0, deep.shape[0] - 1), np.clip(j + dj, 0, deep.shape[1] - 1)] for di in (-3, 0, 3) for dj in (-3, 0, 3)], 0) + (.9 if p is near else 2.2)
                w_ = np.exp(-((V[front, 0][None] - gx[:, None]) ** 2 + (V[front, 1][None] - gy[:, None]) ** 2) / 60) + 1e-9; N = w_ @ p['N'][front]; N /= np.linalg.norm(N, axis=1, keepdims=True); shade_ = (w_ @ p['C'][front, 0]) / w_.sum(1); k = len(gx); J = np.zeros((k, 4), int); J[:, 0] = ix(name); Q = np.zeros((k, 4)); Q[:, 0] = 1
                t = np.array([q for r in range(ny - 1) for o in range(nx - 1) for q in ((r * nx + o, (r + 1) * nx + o, (r + 1) * nx + o + 1), (r * nx + o, (r + 1) * nx + o + 1, r * nx + o + 1))]); t = t[:, ::-1] if side < 0 else t
                for key, val in zip('VNUCJW', (np.c_[gx, gy, gz] / 1000, N, np.stack(K[name](gx, gy), 1), np.c_[shade_, np.full(k, .6), np.zeros(k), np.full(k, .6)], J, Q)): P[key].append(val)
                T.append(t + n); n += k
        r = {k: np.concatenate(v_) for k, v_ in P.items()} | dict(F=np.concatenate(T), name=p['name'])
        sk = (np.isin(r['J'][:, 0], [ix('head')]) & (abs(r['C'][:, 3] - .6) < .02)); use = np.unique(r['F']); m2 = np.full(len(r['V']), -1); m2[use] = np.arange(len(use)); out.append({k: (r[k][use] if k in 'VNUCJW' else r[k]) for k in ('V', 'N', 'U', 'C', 'J', 'W', 'name')} | dict(F=m2[r['F']]))
    extras['folk']['eira'] |= dict(face='fair', fair=True); folk.write(out, extras, f'{DST}/tales_eira.pack')
    for n, k, ql in (('tales_eira', 1, 88), ('tales_eira_s', .75, 86)): pic.resize((int(W * k), int(H * k)), Image.LANCZOS).save(f'{DST}/{n}.webp', 'WEBP', quality=ql, method=6); print(n, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
    if show:
        o = out[0]; V = o['V'] * 1000; b = o['J'][:, 0]; n = 900; rows = []
        for yaw, on in ((0, ()), (.55, ()), (0, ('eyes', 'smile')), (0, ('talk',))):
            hide = np.isin(b, [ix(k) for k in tiles if k not in on]); F = o['F'][~hide[o['F']].any(1)]; F = F[V[F][:, :, 1].min(1) > 1400]; c, s = np.cos(yaw), np.sin(yaw); q = np.c_[((V[:, 0] * c - V[:, 2] * s) / 220 + .5) * n, (.5 - (V[:, 1] - 1605) / 220) * n, (V[:, 2] * c + V[:, 0] * s) * 4]; _, w_, uv = TH.raster(q, F, o['U'], n, n); im = TH.sample(sheet.astype(float), uv); im[w_ < 0] = 60; rows.append(im)
        Image.fromarray(np.concatenate(rows, 1).clip(0, 255).astype('u1')).save(show)
if __name__ == '__main__': main(*sys.argv[1:])
