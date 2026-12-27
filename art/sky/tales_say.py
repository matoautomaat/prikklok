"""WOLKENTUIN - the speaking mouth of the hidden princesses and heroes: their own lips, opened. Their faces stay exactly as they are.
    python3 art/sky/tales_say.py [who ...]       (numpy, scipy, pillow; a few seconds each)
The mouth is looked at from in front, in millimetres from the bone 'talk'. Along the line between the lips (LINE, read from that picture) everything below goes down a little, most in the
middle, and nothing at the corners; what comes free is the inside of a mouth. So the upper lip, the corners, the skin round it and its border are her own picture, and no seam is seen.
Out: the same pack with another piece on the bone 'talk' and, in its head, one small picture (say: where it lies, webp in base64). The large pictures are not touched:
web/sky/echo/tales/mouth.js lays the small one in a corner of hers where nothing looks. It begins at the packs of BASE, so it can run again and again."""
import base64, io, os, subprocess, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, 'folk_parts')]
from PIL import Image; from scipy import ndimage as nd; from scipy.interpolate import PchipInterpolator as Smooth; import tales_head as TH, folk
from eira_face import read
BASE, DST = '76b0ef91', os.path.join(HERE, '../../web/sky/assets'); A = lambda *a: np.array(a, float); D = 12; TW, TH_, PAD = 160, 112, 8 # the small picture and its border
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
old = lambda f: subprocess.run(['git', 'show', f'{BASE}:web/sky/assets/{f}'], cwd=HERE, stdout=subprocess.PIPE, check=True).stdout
# the line between the lips (under the teeth, when they are seen already), where it opens (left, right), how far, and whether teeth are painted
LINE = dict(
    sable=([(-24, -1.5), (-20, -2.5), (-10, -2.8), (-3, -3.2), (3, -2.8), (10, -.7), (15, 1), (20, 3)], -19, 15, 7.0, 1),
    neris=([(-25, -1.7), (-20, -2.7), (-10, -3.0), (-5, -2), (0, -1.8), (8, -.2), (15, 2), (20, 4), (25, 6.5)], -19, 19, 7.4, 1),
    juno=([(-26, .5), (-23, -.6), (-17, -3.4), (-10, -4.9), (0, -5), (10, -3.2), (20, .6), (30, 7.4)], -21, 26, 5.6, 0),
    una=([(-14, -1.4), (-11.5, -2.2), (-5, -2.2), (0, -1.3), (5, .4), (10, 3.2)], -12, 9, 5.2, 0),
    elowen=([(-9, -2.4), (-6, -3.3), (-3, -4.0), (0, -4.2), (4, -3.8), (6, -3.1), (9, -1.6)], -6.6, 6.6, 4.4, 0),
    maud=([(-22, .7), (-15, 0), (-8, -.6), (-2, -1), (5, -.5), (10, -.3), (15, 0), (22, 1)], -18, 18, 6.8, 1),
    samira=([(-20, 2.4), (-17, 2), (-10, 0), (-5, -.6), (0, -.6), (5, 0), (10, 2), (15, 4), (20, 6)], -14, 17, 6.4, 1),
    tove=([(-22, -1.3), (-15, 0), (-10, .3), (-5, .7), (0, 1), (5, 1.5), (10, 1.3), (20, 1)], -17, 16, 6.6, 1),
    shuo=([(-15, -1), (-13, -.8), (-8, 0), (0, 1), (5, 2), (10, 3), (15, 3.3)], -11, 11, 5.4, 1))
LIP, REACH = 6, 21 # so far below the line the lip goes down as it is; at the end of the reach nothing moves

def one(who, show=None):
    extras, parts = read(old(f'tales_{who}.pack')); near = parts[0]; ix = [b[0] for b in extras['bones']['human']].index; rest = A(*extras['folk'][who]['rest'][ix('talk')]) * 1000; sheet = np.asarray(Image.open(io.BytesIO(old(f'tales_{who}.webp'))).convert('RGB'), float)
    V = near['V'] * 1000 - rest; b = near['J'][:, 0]; F = near['F'][~np.isin(b, [ix('eyes'), ix('talk')])[near['F']].any(1)]; line, l, r, deep, teeth = LINE[who]; f_ = np.linspace(line[0][0], line[-1][0], 400); g_ = nd.gaussian_filter1d(Smooth(*A(*line).T)(f_), 18, mode='nearest'); L = lambda x: np.interp(x, f_, g_)
    xs = np.linspace(l, r, 60); x0, x1, y1, y0 = l - 1.5, r + 1.5, L(xs).max() + 1.5, L(xs).min() - REACH - 1; gx_, gy_ = (x1 - x0) / (TW - 2 * PAD), (y1 - y0) / (TH_ - 2 * PAD); X0, Y1 = x0 - PAD * gx_, y1 + PAD * gy_
    # her face from in front, finely
    W, H, M = int((x1 - x0 + 24) * D), int((y1 - y0 + 24) * D), 12; q = np.c_[(V[:, 0] - x0 + M) * D, (y1 + M - V[:, 1]) * D, V[:, 2]]; z, _, uv = TH.raster(q, F[V[F][:, :, 2].max(1) > -60], near['U'], W, H); face = TH.sample(sheet, uv); at = lambda im, x, y: nd.map_coordinates(im, [(y1 + M - y) * D - .5, (x - x0 + M) * D - .5], order=1, mode='nearest')
    s = 4; xx, yy = np.meshgrid(X0 + (np.arange(TW * s) + .5) * gx_ / s, Y1 - (np.arange(TH_ * s) + .5) * gy_ / s); u = np.clip((xx - (l + r) / 2) / ((r - l) / 2), -1, 1); o = deep * (1 - u * u) ** .75; top = L(xx); low = top - o; d = low - yy # d: how far under the edge of the lower lip
    src = np.where(yy >= top, yy, np.where(d <= LIP, yy + o, top - LIP - (d - LIP) * (REACH - LIP) / np.maximum(REACH - LIP - o, 1))); src = np.where(yy < top - REACH, yy, src); im = np.stack([at(face[..., c], xx, src) for c in range(3)], -1)
    # the inside: dark and warm out of the colour of her own line, a row of teeth that follows the upper lip, the tongue below
    mid = np.linspace(l + 2, r - 2, 80); own = np.stack([at(face[..., c], mid, L(mid)) for c in range(3)], -1); own = own[own.sum(1) < np.median(own.sum(1)) + 1].mean(0); dark = own * .35 + A(96, 28, 36) * .65; t = (top - yy) / np.maximum(o, .01); inside = np.broadcast_to(dark, im.shape).copy()
    over = lambda a, m, c: a + (A(*c) - a) * np.clip(m, 0, 1)[..., None]; inside = over(inside, st(.45, 1.0, t) * st(1, .5, abs(u)) * .75, own * .35 + A(214, 104, 108) * .65)
    if teeth: inside = over(inside, st(.44, .36, t) * st(.90, .78, abs(u)), (250, 243, 237)); inside = over(inside, st(.16, 0, t) * .5, dark)
    hole = np.clip(np.minimum(top - yy, yy - low) / .35 + .5, 0, 1) * (o > .05); im = im + (inside - im) * hole[..., None]
    rim = np.exp(-((yy - low) / .5) ** 2) * st(.4, 2, o) * .55; im = over(im, rim, dark) if teeth else im # a thin line on the edge of the lower lip, as between closed lips
    tile = Image.fromarray(im.clip(0, 255).astype('u1')).resize((TW, TH_), Image.BOX); f = io.BytesIO(); tile.save(f, 'WEBP', quality=93, method=6)
    # a place in her large picture where nothing looks (nor the closed eyes of smile.js)
    used = np.zeros(sheet.shape[:2], bool)
    for p in parts: _, w, _ = TH.raster(np.c_[p['U'][:, 0] * sheet.shape[1], p['U'][:, 1] * sheet.shape[0], np.zeros(len(p['V']))], p['F'], p['U'], sheet.shape[1], sheet.shape[0]); used |= w >= 0
    used = nd.binary_dilation(used, iterations=4); x, y = dict(shuo=(72, 1448), una=(368, 1584)).get(who, (-999, 0))
    if x >= 0: used[y - 4:y + 100, x - 4:x + 260] = True
    sums = np.pad(used.cumsum(0).cumsum(1), ((1, 0), (1, 0))); n = sums[TH_:, TW:] - sums[:-TH_, TW:] - sums[TH_:, :-TW] + sums[:-TH_, :-TW]; ok = np.argwhere(n[::8, ::8] == 0) * 8; assert len(ok), who; ty, tx = (int(k) for k in ok[-1])
    # the piece itself: a net a hair before her face, lit as the skin round it
    nx, ny = 11, 8; gx, gy = (g.ravel() for g in np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y1, y0, ny))); fill = z.copy(); fill[z < -900] = -900; hx, hy = (x1 - x0) / (nx - 1) / 2, (y1 - y0) / (ny - 1) / 2
    gz = np.max([at(fill, gx + a * hx, gy + c * hy) for a in np.linspace(-1, 1, 5) for c in np.linspace(-1, 1, 5)], 0); gz = np.minimum(gz, at(fill, gx, gy) + 1.2) + .7
    skin = np.unique(F[(abs(near['C'][F][:, :, 3] - .6) < .02).all(1)]); skin = skin[(V[skin, 2] > gz.min() - 12) & (abs(V[skin, 0]) < 50) & (abs(V[skin, 1]) < 45)]; k = np.exp(-((V[skin, 0][None] - gx[:, None]) ** 2 + (V[skin, 1][None] - gy[:, None]) ** 2) / 30) + 1e-9; N = k @ near['N'][skin]; N /= np.linalg.norm(N, axis=1, keepdims=True); C = k @ near['C'][skin] / k.sum(1, keepdims=True); C[:, 3] = .6
    m = len(gx); J, Q = np.zeros((m, 4), int), np.zeros((m, 4)); J[:, 0] = ix('talk'); Q[:, 0] = 1; U = np.c_[(tx + (gx - X0) / gx_) / sheet.shape[1], (ty + (Y1 - gy) / gy_) / sheet.shape[0]]
    t = np.array([q for a in range(ny - 1) for c in range(nx - 1) for q in ((a * nx + c, (a + 1) * nx + c, (a + 1) * nx + c + 1), (a * nx + c, (a + 1) * nx + c + 1, a * nx + c + 1))])
    own_z = at(fill, gx, gy); off = own_z < nd.maximum_filter(own_z.reshape(ny, nx), 3).ravel() - 14; t = t[~off[t].any(1)] # beside her jaw there is no face: no net there either (nothing moves at that border)
    out = []
    for p in parts:
        gone = p['J'][:, 0] == ix('talk'); assert not gone.any() or gone[-13:].all() and gone.sum() == 13; keep = ~gone; F_ = p['F'][~gone[p['F']].any(1)]; G = dict(V=np.c_[gx, gy, gz] / 1000 + rest / 1000, N=N, U=U, C=C, J=J, W=Q)
        out.append({a: np.concatenate([p[a][keep], G[a]]) if gone.any() else p[a] for a in 'VNUCJW'} | dict(name=p['name'], F=np.concatenate([F_, t + keep.sum()]) if gone.any() else p['F']))
    extras['folk'][who]['say'] = dict(at=[tx, ty, TW, TH_], of=sheet.shape[1], pic=base64.b64encode(f.getvalue()).decode()); folk.write(out, extras, f'{DST}/tales_{who}.pack')
    # nothing else has changed: the same numbers for every other point
    for p, q in zip(parts, read(open(f'{DST}/tales_{who}.pack', 'rb').read())[1]): n = (p['J'][:, 0] != ix('talk')).sum(); assert all(np.array_equal(p[a][:n], q[a][:n]) for a in 'VNUCJW') and np.array_equal(p['F'][(p['F'] < n).all(1)], q['F'][(q['F'] < n).all(1)]), who
    print(who, 'at', tx, ty, len(f.getvalue()), 'bytes; triangles', len(near['F']), '->', len(out[0]['F'])); return tile
if __name__ == '__main__':
    for w in sys.argv[1:] or LINE: one(w).save(f"{os.environ['SHOW']}/say_{w}.png") if os.environ.get('SHOW') else one(w)
