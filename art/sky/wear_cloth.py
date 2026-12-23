"""Two cloths you find, for everybody: 6 = waves, 7 = plum blossom. The folds and seams of the six colours stay; the dye and the
drawing are new. The drawing is laid round the body in metres (round the trunk, round every arm), so it runs on over the seams of the picture.
python art/sky/wear_cloth.py [who ...] [--see dir]      Out: web/sky/assets/people/<who>_6.webp, _6s, _6f, _7, _7s, _7f"""
import os, sys, ctypes, numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import wear, wear_see
from wear_see import f4, ptr
OUT = wear.A_ + 'people/'; TAU = 2 * np.pi
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float); lin = lambda c: (np.asarray(c, 'f4') / 255) ** 2.2; back = lambda a: np.clip(a, 0, 1) ** (1 / 2.2) * 255
# what the cloth of everybody is dyed with in the colours they have already: first the main cloth (the drawing comes on that), then the rest
C = {
    'lan': (dict(main=['#EBDABC', (196, 212, 234), (244, 200, 190), (186, 218, 198), (84, 98, 134), (242, 206, 132)], trim=['#64A68C', (196, 92, 86), (142, 96, 160), (222, 158, 70), (236, 196, 120), (72, 118, 158)], legs=['#2B4A47', (52, 56, 86), (66, 54, 82), (44, 72, 66), (40, 42, 62), (62, 58, 66)]),
            {6: dict(main='#2D6F95', trim='#F1E4C8', legs='#22384F', ink='#F4FBFB', ink2='#9CD0DC'), 7: dict(main='#FBF1E8', trim='#C6506C', legs='#5B3549', ink='#E8738C', ink2='#FFD0D3')}),
    'bo': (dict(main=['#3C5B78', (132, 52, 50), (54, 112, 94), (92, 70, 128), (66, 68, 80), (206, 190, 160)], trim=['#CA3828', (236, 178, 74), (226, 120, 52), (64, 158, 150), (206, 62, 42), (58, 96, 152)], legs=['#BCA274', (168, 146, 124), (178, 158, 118), (160, 146, 136), (150, 140, 126), (116, 96, 78)]),
           {6: dict(main='#EFE8D6', trim='#2C6E9E', legs='#46586E', ink='#2F74A6', ink2='#8FBFD6'), 7: dict(main='#43304A', trim='#EE93A4', legs='#A08C98', ink='#F7A9B5', ink2='#FFE3E0')}),
    'xin': (dict(main=[(46, 39, 38), (124, 46, 60), (47, 93, 80), (52, 70, 110), (185, 138, 74), (106, 90, 134)], trim=[(68, 59, 57), (169, 196, 220), (238, 232, 216), (242, 240, 236), (64, 62, 72), (217, 211, 230)], legs=[(56, 49, 48), (172, 128, 76), (104, 90, 76), (64, 68, 86), (56, 54, 62), (74, 68, 86)]),
            {6: dict(main='#20537A', trim='#EDF1EE', legs='#2C3C52', ink='#F2F8F6', ink2='#8CC3D6'), 7: dict(main='#7E2944', trim='#FBF0EA', legs='#41343C', ink='#F9B7C0', ink2='#FFE8E2')}),
    'asami': (dict(main=[(196, 26, 44)], trim=[(104, 10, 24)]), {6: dict(main='#1B5C84', trim='#0F3550', ink='#F0D08A', ink2='#7FBBD2'), 7: dict(main='#FBE9E6', trim='#EFC3C8', ink='#E05C78', ink2='#F9C4CB')}),
    'masker': (dict(main=[(78, 34, 78), (34, 48, 98), (122, 24, 32), (44, 42, 50), (196, 186, 176), (186, 122, 40)], trim=[(134, 20, 30), (146, 92, 30), (44, 40, 52), (132, 22, 30), (88, 36, 84), (110, 20, 34)]), {6: dict(main='#1F4A6E', trim='#0E2A44', ink='#E6C98C', ink2='#6FA6C4'), 7: dict(main='#4A2038', trim='#8E2440', ink='#F0A6B4', ink2='#FFDCD8')}),
}
PX = 2000 / TAU; FINE = 2 # the drawing: once round = 2000 dots, whatever the thickness
def waves(circ, high, n): # rows of round waves, once round = n of them; two layers: [thick lines, thin lines]
    k = 2000 / circ; W, H = 2000, int(high * k); r = 2000 / n / 2 * 1.14; m = [Image.new('L', (W, H)) for _ in range(2)]; d = [ImageDraw.Draw(q) for q in m]; step = r * .50; w = max(2, int(r * .10))
    for j in range(int(H / step) + 3, -3, -1):
        y = H - j * step
        for i in range(-1, n + 1):
            x = (i + .5 * (j % 2)) * 2000 / n + 1000 / n; [q.ellipse((x - r, y - r, x + r, y + r), fill=0) for q in d]
            for z, l in ((1, 0), (.70, 1), (.42, 1)): d[l].ellipse((x - r * z, y - r * z, x + r * z, y + r * z), outline=255, width=w if l == 0 else max(2, int(w * .75)))
    return m
def bloom(circ, high, seed, n, size): # branches of plum with open flowers, buds and loose leaves; layers: [branch, petals, light petals, heart]
    k = 2000 / circ; W, H = 2000, int(high * k); r = np.random.RandomState(seed); m = [Image.new('L', (W, H)) for _ in range(4)]; d = [ImageDraw.Draw(q) for q in m]; done = []
    def round_(f): [f(o) for o in (-W, 0, W)]
    def flower(x, y, s, light):
        a0 = r.rand() * 6; done.append((x, y, s)); P = []
        for i in range(5): a = a0 + i / 5 * TAU; P.append((np.cos(a) * s * .56, np.sin(a) * s * .56))
        def go(o):
            for q in P: [m_.ellipse((o + x + q[0] - s * .47, y + q[1] - s * .47, o + x + q[0] + s * .47, y + q[1] + s * .47), fill=v) for m_, v in ((d[1], 0 if light else 255), (d[2], 255 if light else 0), (d[0], 0))]
            for q in P: d[2 if light else 1].line([(o + x, y), (o + x + q[0] * 1.35, y + q[1] * 1.35)], fill=150, width=max(1, int(s * .07)))
            d[3].ellipse((o + x - s * .16, y - s * .16, o + x + s * .16, y + s * .16), fill=255)
            for i in range(9): a = a0 + i * .7; d[3].line([(o + x, y), (o + x + np.cos(a) * s * .40, y + np.sin(a) * s * .40)], fill=255, width=max(1, int(s * .05))); d[3].ellipse((o + x + np.cos(a) * s * .42 - s * .05, y + np.sin(a) * s * .42 - s * .05, o + x + np.cos(a) * s * .42 + s * .05, y + np.sin(a) * s * .42 + s * .05), fill=255)
        round_(go)
    free = lambda x, y, s: all(min(abs(x - a), W - abs(x - a)) ** 2 + (y - b) ** 2 > ((s + c) * 1.02) ** 2 for a, b, c in done); s0 = size * k; todo = []
    def branch(x, y, a, l, w, deep=0):
        for i in range(l):
            x2, y2 = x + np.cos(a) * s0 * .42, y - np.sin(a) * s0 * .42; round_(lambda o: d[0].line([(o + x, y), (o + x2, y2)], fill=255, width=max(2, int(w * (1 - .7 * i / l))))); x, y = x2, y2; a += r.normal() * .26 + (.02 if a < 1.5 else -.02)
            if deep < 2 and i in (l // 3, 2 * l // 3): branch(x, y, a + r.choice((-1, 1)) * r.uniform(.6, 1.0), int(l * .55), w * .6, deep + 1)
            if r.rand() < .55: todo.append((x % W, y, s0 * r.uniform(.55, 1.05)))
        todo.append((x % W, y, s0 * r.uniform(.6, 1.)))
    for i in range(n): branch((i + r.uniform(.2, .8)) / n * W, H * (.98 - .52 * ((i * .618) % 1)), 1.57 + r.uniform(-.8, .8), 14, s0 * .15)
    for x, y, s in todo:
        if free(x, y, s): flower(x, y, s, r.rand() < .42)
    for i in range(int(high * circ * 190)): # leaves on the wind
        x, y, s, a = r.rand() * W, r.rand() * H, s0 * r.uniform(.20, .32), r.rand() * 6
        if free(x, y, s): round_(lambda o: d[2 if i % 2 else 1].polygon([(o + x + np.cos(t) * s * np.cos(a) - np.sin(t) * s * .55 * np.sin(a), y + np.cos(t) * s * np.sin(a) + np.sin(t) * s * .55 * np.cos(a)) for t in np.linspace(0, TAU, 14)], fill=255))
    return m
def sample(im, u, v, circ): # u: 0..1 round, v: metres from the foot of the drawing
    a = np.asarray(im, 'f4') / 255; H, W = a.shape; x = (u % 1) * W; y = np.clip(H - 1 - v * W / circ, 0, H - 2); x0 = x.astype(int) % W; y0 = y.astype(int); fx, fy = x - np.floor(x), y - y0; x1 = (x0 + 1) % W; return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x1] * fx) * fy
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def lay(who, far, S): # place and part of the body of every dot
    g, e = wear.read(wear.A_ + wear.PACKS[who]); bones = e[who]['bones']; at = {b[0]: np.array(b[2:5]) for b in bones}; arm = [i for i, b in enumerate(bones) if b[0].split('_')[0] in ('upperarm', 'forearm', 'hand', 'fingers', 'thumb')]; L = wear_see.lib(); out = np.zeros((S * S, 4), 'f4'); on = np.zeros(S * S, 'u1')
    for k in (('far',) if far else ('body',)): o = g[f'{who}_{k}']; a = (np.isin(o['J'], arm) * o['W']).sum(1); F = np.ascontiguousarray(o['F'], '<i4'); U, A = f4(o['U']), f4(np.c_[o['V'], a]); L.bake(len(F), ptr(F), ptr(U), ptr(A), 4, S, S, ptr(out), ptr(on))
    X, a = out[:, :3], out[:, 3]; sgn = np.where(X[:, 0] > 0, 'l', 'r'); reg = []
    trunk = (np.arctan2(X[:, 0], X[:, 2] + .012) / TAU + .5, X[:, 1])
    U_, V_ = np.zeros(S * S), np.zeros(S * S)
    for s in 'lr':
        p, q = at['upperarm_' + s], at['hand_' + s]; t = (q - p) / np.linalg.norm(q - p); w = np.cross(t, [0, 0, 1]); w /= np.linalg.norm(w); z = np.cross(w, t); d = X - p; i = sgn == s; U_[i] = (np.arctan2(d @ w, d @ z) / TAU + .5)[i]; V_[i] = np.linalg.norm(q - p) - (d @ t)[i]
    return X, on > 0, trunk, a > .5, (U_, V_)
IM = {}
def drawn(n):
    if n not in IM: IM[n] = ((waves(.94, 1.5, 11), waves(.36, .75, 5)) if n == 6 else (bloom(.94, 1.5, 3, 15, .034), bloom(.36, .75, 8, 6, .028)))
    return IM[n]
def dye(who, far, n):
    sig, new = C[who]; new = new[n]; pal = [i for i in range(6) if os.path.exists(OUT + f'{who}_{i}{"f" if far else ""}.webp')][:len(sig['main'])]; ims = [np.asarray(Image.open(OUT + f'{who}_{i}{"f" if far else ""}.webp').convert('RGBA')) for i in pal]; S = ims[0].shape[0]; al = ims[0][..., 3].ravel(); P = np.concatenate([lin(a[..., :3]).reshape(-1, 3) for a in ims], 1)
    best, who_, sh = np.full(S * S, 9., 'f4'), np.full(S * S, -1), np.zeros(S * S, 'f4'); size = np.linalg.norm(P, axis=1) + 1e-5
    for i, k in enumerate(sig): s = np.concatenate([lin(hexa(q) if isinstance(q, str) else np.array(q, float)) for q in [sig[k][j] for j in pal]]).astype('f4'); f = P @ s / (s @ s); r = np.linalg.norm(P - f[:, None] * s, axis=1) / size; b = r < best; best[b] = r[b]; who_[b] = i; sh[b] = f[b]
    same = (np.abs(P[:, :3] - P[:, 3:6]).max(1) < .012) if len(pal) > 1 else np.zeros(S * S, bool); on = smooth(.46, .30, best) if len(pal) > 1 else smooth(.34, .20, best); on = np.where(same | (al < 240), 0, on); X, body, trunk, arm, sleeve = lay(who, far, S); M, A = drawn(n); O = np.zeros((S * S, 3), 'f4'); main = who_ == 0; hem = X[main & body & (on > .5) & ~arm, 1]; y0, y1 = np.percentile(hem, [1, 99]); cuff = sleeve[1][main & body & (on > .5) & arm]; c0 = np.percentile(cuff, 2) if len(cuff) > 200 else 0
    for i, k in enumerate(sig):
        base = lin(hexa(new[k])).astype('f4'); col = np.broadcast_to(base, (S * S, 3)).copy(); f = np.clip(sh, 0, 1.6); lumn = base.mean(); f = np.where(f < 1, f ** (1.0 if lumn < .35 else .92), 1 + (f - 1) * .6)
        if i == 0 or (who == 'xin' and i == 1):
            layer = [np.where(arm, sample(a, sleeve[0], sleeve[1] - c0 + .02, .36), sample(m, trunk[0], trunk[1] - .20, .94)) for m, a in zip(M, A)]; k1, k2 = lin(hexa(new['ink'])), lin(hexa(new['ink2'])); q = 1. if i == 0 else .30
            if n == 6: fade = np.where(arm, smooth(.30, .10, sleeve[1] - c0), smooth(y1 + .02, y0 + (y1 - y0) * .42, trunk[1])); fade = fade * q; col += (k1 - col) * (layer[0] * fade * .92)[:, None]; col += (k2 - col) * (layer[1] * fade * .70)[:, None]
            else:
                wood = lin(hexa('#6A4238' if lumn > .3 else '#B98A6A')); col += (wood - col) * (layer[0] * q * .85)[:, None]; col += (k1 - col) * (layer[1] * q * .95)[:, None]; col += (k2 - col) * (layer[2] * q * .95)[:, None]; col += (lin(hexa('#F0B84A')) - col) * (layer[3] * q * .95)[:, None]
        b = who_ == i; O[b] = (col * f[:, None])[b]
    a0 = lin(ims[0][..., :3]).reshape(-1, 3); O = a0 + (O - a0) * on[:, None]; o = np.c_[back(O), al].reshape(S, S, 4).astype('u1'); return Image.fromarray(o, 'RGBA')
def look(who, n, big, far, dst, L=wear_see): # the figure from four sides
    g, _ = wear.read(wear.A_ + wear.PACKS[who]); lib = L.lib(); px = 420; T = Image.new('RGB', (px * 5, px * 2)); face = Image.open(OUT + f'face_{who}.webp'); w, h = face.size; face = L.pic(face.crop((0, 0, w // 4, h // 2))); p = L.pic(big); pf = L.pic(far)
    for k, yaw in enumerate((0, 90, 180, 270, 20)):
        c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw)); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); W, H = px, px * 2; buf = np.empty((H, W, 3), '<f4'); buf[:] = np.array((.62, .74, .80)) ** 2.2; Z = np.full((H, W), -99., '<f4')
        for part in (('body', 'hair', 'head') if k < 4 else ('far',)): o = g[f'{who}_{part}']; q = o['V'] @ R.T; P = f4(np.c_[(q[:, 0] / .85 + .5) * W, (.5 - (q[:, 1] - .82) / 1.7) * H, q[:, 2]]); F = np.ascontiguousarray(o['F'], '<i4'); t = face if part == 'head' else pf if part == 'far' else p; lib.tris(len(F), ptr(F), ptr(P), ptr(f4(o['N'] @ R.T)), ptr(f4(o['U'])), ptr(f4(np.ones((len(q), 3)))), ptr(t), t.shape[1], t.shape[0], 0, W, H, ptr(Z), ptr(buf))
        T.paste(Image.fromarray(back(buf).astype('u1')), (k * px, 0))
    T.save(dst)
if __name__ == '__main__':
    see = sys.argv[sys.argv.index('--see') + 1] if '--see' in sys.argv else None; names = [a for a in sys.argv[1:] if a in C] or list(C)
    for who in names:
        for n in (6, 7):
            big, far = dye(who, False, n), dye(who, True, n); s = big.size[0]; big.save(OUT + f'{who}_{n}.webp', quality=70, method=4, exact=True); big.resize((s // 2, s // 2), Image.LANCZOS).save(OUT + f'{who}_{n}s.webp', quality=76, method=4, exact=True); far.save(OUT + f'{who}_{n}f.webp', quality=82, method=6, exact=True); print(who, n, [os.path.getsize(OUT + f'{who}_{n}{x}.webp') for x in ('', 's', 'f')], flush=True)
            if see: look(who, n, big, far, f'{see}/cloth_{who}_{n}.png')
