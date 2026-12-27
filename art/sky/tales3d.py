"""WOLKENTUIN - the hidden princesses as real models. In: one standing figure each (glTF, one picture, no bones), made with a 3D generator for this game
and kept outside this repository. Out: web/sky/assets/tales_<who>.pack + .webp + _s.webp in the shape folk_draw.js reads: our own bones, so she walks, runs,
sits, waves and talks as everybody else does, a lid over each eye for a blink and a mouth that opens.
    MESHOPT=<folder of the npm package meshoptimizer> python3 art/sky/tales3d.py <folder with sable.glb ...> [who ...]
Everything below is measured in a picture of the figure that is 760 high: x from the middle, y from the top, z towards you."""
import sys, os, json, struct, io, math, subprocess, colorsys, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'folk_parts')]
from PIL import Image; import tales_head as TH; from folk_bones import NAMES as FB, UP, REST as FR, HUMAN
A = lambda *a: np.array(a, float); HERE = os.path.dirname(os.path.abspath(__file__)); DST = os.path.join(HERE, '../../web/sky/assets'); PX = 760; K = .96 / PX
NEW = ('elowen', 'maud', 'samira', 'una', 'tove') # the second round
TALL = dict(sable=1.66, neris=1.71, shuo=1.72, juno=1.70, eira=1.80, elowen=1.69, maud=1.67, samira=1.70, una=1.74, tove=1.66)
JOINT = dict(
    sable=dict(head=(0, 126, 4), chest=(0, 200, 12), spine=(0, 262, 12), hips=(0, 315, 10), ual=(47, 166, 2), fal=(103, 250, 14), hal=(158, 322, 42), fil=(176, 350, 52), thl=(30, 330, 0), shl=(56, 520, -10), ftl=(84, 700, -20), thr=(-24, 330, 0), shr=(-28, 520, -8), ftr=(-39, 700, -10)),
    neris=dict(head=(0, 128, 52), chest=(0, 195, 66), spine=(0, 250, 66), hips=(0, 300, 60), ual=(55, 166, 46), fal=(105, 262, 46), hal=(165, 335, 48), fil=(188, 365, 54), thl=(28, 330, 50), shl=(42, 520, 42), ftl=(54, 695, 32)),
    shuo=dict(head=(-12, 120, 34), chest=(-20, 195, 42), spine=(-24, 250, 42), hips=(-26, 300, 36), ual=(42, 165, 24), fal=(118, 240, 10), hal=(100, 300, 46), fil=(82, 312, 62), uar=(-76, 165, 24), far=(-124, 250, 20), har=(-172, 345, 42), fir=(-190, 380, 52), thl=(12, 330, 20), shl=(50, 560, 6), ftl=(82, 712, -10), thr=(-52, 330, 20), shr=(-66, 560, 26), ftr=(-84, 712, 26)),
    juno=dict(head=(8, 125, 18), chest=(8, 195, 26), spine=(4, 250, 22), hips=(4, 300, 14), ual=(66, 168, 8), fal=(112, 270, 8), hal=(154, 350, 22), fil=(166, 375, 30), uar=(-60, 168, 8), far=(-104, 270, 8), har=(-146, 350, 22), fir=(-160, 375, 30), thl=(34, 320, 6), shl=(56, 530, 0), ftl=(94, 700, -18), thr=(-28, 320, 6), shr=(-48, 530, 4), ftr=(-68, 700, 0)),
    eira=dict(head=(0, 122, 74), chest=(0, 190, 74), spine=(0, 240, 68), hips=(0, 290, 58), ual=(50, 170, 36), fal=(98, 238, 32), hal=(172, 298, 43), fil=(196, 325, 54), thl=(24, 310, 50), shl=(34, 520, 40), ftl=(40, 715, 30)))
# z None: halfway between the front and the back of her at that place
JOINT.update(
    elowen=dict(head=(0, 130, 24), chest=(0, 197, 34), spine=(0, 248, 36), hips=(0, 296, 30), ual=(48, 168, 22), fal=(106, 250, None), hal=(160, 306, None), fil=(184, 330, None), thl=(22, 330, 18), shl=(24, 520, 10), ftl=(28, 705, 0)),
    maud=dict(head=(0, 108, -12), chest=(0, 185, 6), spine=(0, 238, 8), hips=(0, 290, 4), ual=(56, 156, -8), fal=(112, 256, None), hal=(174, 330, None), fil=(200, 362, None), thl=(26, 330, 2), shl=(56, 530, -4), ftl=(84, 695, -12)),
    samira=dict(head=(2, 110, 22), chest=(2, 180, 26), spine=(0, 235, 26), hips=(0, 290, 20), ual=(56, 162, 16), fal=(112, 252, None), hal=(176, 306, None), fil=(198, 332, None), uar=(-56, 162, 16), far=(-112, 252, None), har=(-176, 306, None), fir=(-198, 332, None), thl=(32, 330, 6), shl=(66, 560, 0), ftl=(82, 700, None), thr=(-28, 330, 6), shr=(-56, 560, 0), ftr=(-52, 700, None)),
    una=dict(head=(-14, 118, 36), chest=(-32, 192, 34), spine=(-34, 248, 34), hips=(-22, 300, 26), ual=(36, 170, 24), fal=(92, 262, None), hal=(124, 326, None), fil=(144, 352, None), uar=(-80, 172, 26), far=(-108, 262, None), har=(-160, 326, None), fir=(-184, 354, None), thl=(18, 330, 10), shl=(56, 560, -8), ftl=(82, 712, -20), thr=(-54, 330, 26), shr=(-68, 560, 44), ftr=(-76, 712, 62)),
    tove=dict(head=(0, 138, 0), chest=(0, 208, 0), spine=(0, 256, 0), hips=(0, 300, -2), ual=(60, 196, 0), fal=(116, 276, None), hal=(166, 346, None), fil=(192, 378, None), thl=(34, 335, -4), shl=(54, 580, -8), ftl=(66, 716, -14)))
EYES = dict(sable=[(-29, 83, 10.5, 8.5), (10, 78, 11, 8)], neris=[(-26, 81, 10.5, 7.5), (15, 76, 10.5, 7.5)], shuo=[(-37, 90, 8, 5.5), (-8, 86, 9, 5.5)], juno=[(-22, 78, 9.5, 7), (14, 73, 9.5, 7)], eira=[(-14, 85.5, 9, 5.5), (14, 85.5, 9, 5.5)],
    elowen=[(-20, 91, 9.5, 4.5), (18, 86.5, 11, 5.5)], maud=[(-15.5, 62, 9.5, 7), (17, 62, 9.5, 7)], samira=[(-14.5, 68.5, 9, 5.5), (18, 64, 9.5, 6.5)], una=[(-39, 73.5, 9, 6), (-7, 68, 10, 6.5)], tove=[(-20, 94, 9.5, 6.5), (15.5, 91.5, 9.5, 6.5)])
MOUTH = dict(sable=(-7, 107.5), neris=(-2, 107.5), shuo=(-20, 112.5), juno=(-2, 103.5), eira=(0, 110), elowen=(1, 111.5), maud=(0, 84.5), samira=(4, 93.5), una=(-20, 97.5), tove=(0, 121))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def read(f):
    b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; T = {5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; C = dict(SCALAR=1, VEC2=2, VEC3=3)
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = C[a['type']]; return np.frombuffer(B, T[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    P = J['meshes'][0]['primitives'][0]; m = J['materials'][P['material']]['pbrMetallicRoughness']['baseColorTexture']['index']; v = J['bufferViews'][J['images'][J['textures'][m]['source']]['bufferView']]; o = v.get('byteOffset', 0)
    return acc(P['attributes']['POSITION']).astype(float), acc(P['indices']).reshape(-1, 3).astype(int), acc(P['attributes']['TEXCOORD_0']).astype(float), Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')
def weld(V): u, inv = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True); return len(u), inv.ravel()
def near(P, a, b): d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)

def bones(who, Q, F, col): # Q: the points in pixels. For every point: how much each bone holds it
    J = {k: A(*v) for k, v in JOINT[who].items()}; W = {b: np.zeros(len(Q)) for b in FB}; X, Y, Z = Q.T; R, G, B = col.T / 255; hsv = np.array([colorsys.rgb_to_hsv(*c) for c in col / 255]); hue, sat, val = hsv[:, 0] * 360, hsv[:, 1], hsv[:, 2]
    m, inv = weld(Q * K); E = np.unique(np.sort(np.concatenate([inv[F][:, [0, 1]], inv[F][:, [1, 2]], inv[F][:, [2, 0]]]), 1), axis=0); import scipy.sparse as sp, scipy.sparse.csgraph as cg
    net = sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (m, m)); net = net + net.T; part = cg.connected_components(net, False)[1][inv]; size = np.bincount(part)[part]
    def box(p): q = Q[part == p]; return q.min(0), q.max(0)
    # the trunk
    hy, cy, sy, py = J['head'][1], J['chest'][1], J['spine'][1], J['hips'][1]; h = step(hy + 7, hy - 6, Y); c = step(cy + 34, cy - 6, Y); s = step(sy + 26, sy - 14, Y); trunk = dict(head=h, chest=(1 - h) * c, spine=(1 - c) * s, hips=1 - s)
    for b, w in trunk.items(): W[b] = w.copy()
    def give(mask, w): # these points belong to other bones: w gives them
        for b in W: W[b] = np.where(mask, w.get(b, 0.), W[b])
    # the arms: who is nearer to an arm than to the trunk
    low = np.stack([J['hips'], J['spine'], J['chest'], J['head']]); dt = np.min([near(Q * [1, 1, .8], a * [1, 1, .8], b * [1, 1, .8]) for a, b in zip(low, low[1:])], 0) / dict(sable=42, neris=44, shuo=54, juno=54, eira=40, elowen=46, maud=52, samira=54, una=48, tove=58)[who]; arms = np.zeros(len(Q))
    for side in 'lr':
        a, e, w, f = J['ua' + side], J['fa' + side], J['ha' + side], J['fi' + side]; da = np.min([near(Q, a, e), near(Q, e, w), near(Q, w, w + (f - w) * 2.6)], 0) / dict(sable=30, neris=28, shuo=34, juno=34, eira=26, elowen=30, maud=34, samira=44, una=30, tove=38)[who]
        m1 = 1 if side == 'l' else -1; k = step(1.12, .88, da / np.maximum(dt, .05)) * step(1.9, 1.35, da) * step(-10, 16, (Q - a) @ ((e - a) / np.linalg.norm(e - a)) + 4) * (m1 * (X - J['chest'][0]) > 18) * (Y < f[1] + 60)
        u = (e - a) / np.linalg.norm(e - a); v = (w - e) / np.linalg.norm(w - e); g = (f - w) / np.linalg.norm(f - w); el = step(-14, 14, (Q - e) @ ((u + v) / np.linalg.norm(u + v))); wr = step(-7, 7, (Q - w) @ ((v + g) / np.linalg.norm(v + g))); fi = step(-5, 8, (Q - f) @ g)
        for b in W: W[b] = W[b] * (1 - k)
        for b, q in (('ua', 1 - el), ('fa', el * (1 - wr)), ('ha', el * wr * (1 - fi)), ('fi', el * wr * fi)): W[b + side] = W[b + side] + k * q
        arms = np.maximum(arms, k)
    # below the belt: legs, or cloth that hangs on four hinges
    side = step(-6, 6, X - np.interp(Y, [J['thl'][1], J['shl'][1], J['ftl'][1]], [(J[b + 'l'][0] + J[b + 'r'][0]) / 2 for b in ('th', 'sh', 'ft')]))
    def legs(mask):
        w = {b: np.zeros(len(Q)) for b in W}; w['hips'] = step(J['thl'][1] + 34, J['thl'][1] - 6, Y)
        for q, l in (('l', side), ('r', 1 - side)): kn = step(J['sh' + q][1] - 18, J['sh' + q][1] + 18, Y); an = step(J['ft' + q][1] - 12, J['ft' + q][1] + 10, Y); w['th' + q] = l * (1 - w['hips']) * (1 - kn); w['sh' + q] = l * kn * (1 - an) * (1 - w['hips']); w['ft' + q] = l * kn * an
        give(mask, w)
    def skirt(mask, top, soft=70):
        t = step(top, top + soft, Y); a = np.arctan2(X - np.interp(Y, [py, 760], [J['hips'][0], 0]), Z - J['hips'][2]); q = [np.maximum(np.cos(a - c), 0) ** 2 for c in (0, math.pi, math.pi / 2, -math.pi / 2)]; s = sum(q); give(mask, dict(hips=1 - t, **{n: t * k / s for n, k in zip(('skf', 'skb', 'skl', 'skr'), q)}))
    def hang(mask, ys, first='head', soft=24): # a row of hair bones from high to low
        t = np.interp(Y, [ys[0] - soft, *ys], [0, 1, 2, 3, 4]); give(mask, {b: np.clip(1 - np.abs(t - i), 0, 1) for i, b in enumerate((first, 'h1', 'h2', 'h3', 'h4'))})
    under = (Y > py + 8) & (arms < .3); fixed = np.zeros(len(Q), bool); hair = np.zeros(len(Q), bool); brown = lambda: (hue < 32) & (sat > .5)
    if who == 'sable':
        skirt(under, py + 4); legs((Y > 622) & (arms < .3)); cloak = (hue < 24) & (sat > .55) & (val < .62) & (R > 1.7 * G) & (Y > 124) & (Y < 460) & ((np.abs(X) > 28) | (Z < 0) | (Y < 190)) & ~((Y > 255) & (Y < 300) & (Z > 8)); fall = step(230, 440, Y) * .75
        shoulder = step(30, 62, np.abs(X)) * step(140, 175, Y) * step(300, 220, Y) * .55; give(cloak, dict(chest=(1 - fall) * (1 - shoulder), skb=fall, ual=(1 - fall) * shoulder * (X > 0), uar=(1 - fall) * shoulder * (X < 0)))
        for p in np.unique(part): # the basket on her belt
            a, b = box(p)
            if a[0] > 38 and b[0] < 118 and a[1] > 270 and b[1] < 392 and b[2] > 60: give(part == p, dict(hips=1.)); fixed |= part == p
        hair |= (val < .22) & (Y < 135)
    if who == 'neris':
        skirt(under, py + 6); grey = (sat < .22) & (Y > 470) & (Y < 690); legs((grey | (Y > 640)) & (arms < .3)); red = (hue < 26) & (sat > .62) & (R > .28) & (G < .52 * R) & (B < .4 * R); hair = red & ~((Y > 262) & (Z > 40) & (np.abs(X) < 90)) & ~((Y < 122) & (Z > 60) & (np.abs(X) < 40)); shell = np.isin(part, [p for p in np.unique(part) if (part == p).sum() < 90 and Y[part == p].mean() < 265 and (hair[part == p].any() or np.abs(X[part == p]).mean() > 38 or Z[part == p].mean() < 30) and arms[part == p].mean() < .5]); hair |= shell
        hang(hair & (Y > 112), (150, 225, 300, 375)); lock = hair & (Z > 62) & (Y > 130); t = step(130, 190, Y) * .7
        for b in W: W[b] = np.where(lock, W[b] * (1 - t) + (t if b == 'chest' else 0), W[b])
    if who == 'shuo':
        skirt(under, py + 20); legs((Y > 560) & (arms < .3) & ~((sat < .3) & (val > .45) & (Y < 600))); blue = (hue > 190) & (hue < 230) & (sat > .4); cape = blue & (Y > 118) & (Z < 34) & ~((Y > 262) & (Y < 300) & (np.abs(X + 24) < 70)); fall = step(230, 480, Y) * .8; give(cape, dict(chest=1 - fall, skb=fall)); give(blue & (Y < 255) & (Z >= 34), dict(chest=1.))
        for p in np.unique(part):
            a, b = box(p); n = (part == p).sum()
            if a[0] > 20 and a[1] > 160 and b[1] < 330 and n > 400: give(part == p, dict(hal=1.)); fixed |= part == p # the helmet, in her left hand
            if n > 120 and a[1] > 270 and b[1] < 510 and b[2] - a[2] > 220: give(part == p, dict(hips=1.)); fixed |= part == p # the sword on her belt
        hair |= (val < .24) & (Y < 125) & (sat < .6)
    if who == 'juno':
        skirt(under, py + 4); dark = brown() & (val < .42) & (Y > 330); legs((dark | (Y > 552)) & (arms < .3)); give((hue > 32) & (hue < 52) & (sat > .4) & (Y < 176) & (np.abs(X) > 14), dict(head=1.)); give((Z < -20) & (Y < 120), dict(head=1.)); hair |= (val < .2) & (Y < 120)
    if who == 'eira':
        skirt(under, py + 2); shoe = np.isin(part, [p for p in np.unique(part) if box(p)[0][1] > 590 and abs(box(p)[0][0]) < 70 and abs(box(p)[1][0]) < 70 and (part == p).sum() > 90]); legs(shoe)
        hair = (sat < .2) & (val > .3) & (Y > 20) & (Y < 300) & (((Z < 30) & (np.abs(X) < 70)) | (Z < 4) | ((np.abs(X) > 34) & (Y < 134)) | ((dt > 1.3) & (arms < .5) & (np.abs(X) > 60) & (Y < 240))) & ~((Z > 30) & (Y > 130) & (np.abs(X) < 60)); hang(hair & (Y > 105), (140, 190, 240, 290)); hair |= (sat < .2) & (Y < 122) & ~((Z > 95) & (np.abs(X) < 28) & (Y > 66))
        for b in W: W[b] = np.where(hair, W[b], W[b])
    def loose(test, bone): # whole pieces that hang on one bone: a bag, a lantern, a roll
        nonlocal fixed
        for p in np.unique(part):
            a, b = box(p)
            if test(a, b, (part == p).sum()): give(part == p, {bone: 1.}); fixed |= part == p
    if who == 'elowen':
        skirt(under, py + 4); legs((Y > 622) & (arms < .3)); grey = (sat < .16) & (val > .3) & (Y > 128) & (Y < 580); fall = step(230, 480, Y) * .8; sh = step(34, 74, np.abs(X)) * step(140, 175, Y) * step(330, 230, Y) * .55
        give(grey & (Y < 600) & ((Z < 20) | (Y < 230)), dict(chest=(1 - fall) * (1 - sh), skb=fall, ual=(1 - fall) * sh * (X > 0), uar=(1 - fall) * sh * (X < 0))); hair = (hue > 30) & (hue < 56) & (sat > .2) & (val > .4) & (Y < 300) & ~((Y > 285) & (X > 20)) & ~((Y > 60) & (Y < 125) & (Z > 58) & (np.abs(X) < 30))
        lock = hair & (Y > 112); t = step(112, 175, Y); give(lock, dict(head=1 - t, chest=t)); give((X > 20) & (X < 92) & (Y > 288) & (Y < 372) & (Z > 66), dict(hips=1.))
    if who == 'maud':
        skirt(under, py + 6); legs((Y > 652) & (arms < .3)); legs((sat < .25) & (Y > 600) & (arms < .3)); hair = (hue < 40) & (val < .34) & (Y < 118) & ~((Z > 0) & (np.abs(X) < 30) & (Y > 40) & (Y < 105)); give(hair, dict(head=1.))
        bag = (Y > 292) & (Y < 424) & (arms < .3) & (((X > 26) & ((Z > 62) | (X > 72))) | ((X < -56) & (Y < 380))); give(bag, dict(hips=1.)); fixed |= bag
    if who == 'samira':
        skirt(under, py + 4); purple = (hue > 235) & (hue < 300) & (sat > .4); legs((Y > 612) & (arms < .3)); inner = purple & (Y > 470) & (np.minimum(near(Q, J['thl'], J['shl']), near(Q, J['thr'], J['shr'])) < 46) & (Z < 34) & (Z > -40); legs(inner)
        cape = (Z < -4) & (Y > 120) & (Y < 540) & (arms < .7) & (purple | (Y < 480)) & ~((Y > 470) & (np.abs(X) < 60)); fall = step(250, 480, Y) * .8; give(cape, dict(chest=1 - fall, skb=fall)); pack = (Z < -26) & (Y > 104) & (Y < 348) & (np.abs(X) < 150) & ~((np.abs(X) > 96) & (Y > 205)); give(pack, dict(chest=1.)); fixed |= pack
        give((Y > 104) & (Y < 205) & (np.abs(X) > 78) & (Z < 24), dict(chest=1.)); lock = (val < .2) & (Y > 104) & (Y < 262) & (X < -24) & (Z > 40); t = step(104, 160, Y); give(lock, dict(head=1 - t, chest=t)); lamp = (X > 26) & (Y > 286) & (Y < 362) & (Z > 76); give(lamp, dict(hips=1.)); hair = lock | ((val < .2) & (Y < 112))
    if who == 'una':
        skirt(under, py + 6); legs((Y > 592) & (arms < .3) & ~((Z < -30) & (hue < 60) & (Y < 640) & (np.abs(X - 82) > 40))); red = (hue < 24) & (sat > .68) & (val > .3); hair = red & (Y < 300) & ~((Y > 60) & (Y < 116) & (Z > 44) & (X > -48) & (X < 8)); plaid = ~hair & (hue < 60) & (sat < .72) & (Y > 130) & (Y < 640) & ((Z < 6) | ((X > 6) & (Y < 270) & (Y > 128))) & (arms < .85); fall = step(240, 520, Y) * .8
        sh = step(20, 60, X) * step(300, 230, Y) * .5; give(plaid, dict(chest=(1 - fall) * (1 - sh), skb=fall, ual=(1 - fall) * sh)); q = (X > 66) & (Y > 60) & (Y < 175) & (Z < 40) & ~red; give(q, dict(chest=1.)); fixed |= q; hang(hair & (Y > 100), (130, 175, 220, 265)); hair |= red & (Y < 100)
    if who == 'tove':
        skirt(under, py + 6); legs((Y > 572) & (arms < .3)); legs((sat < .45) & (val < .4) & (Y > 530) & (arms < .3)); wool = (sat < .3) & (val > .45) & (Y > 118) & (Y < 345) & (arms < .6); give(wool & (Y < 225), dict(chest=1.)); give(wool & (Y >= 225) & (Z > 20), dict(chest=1 - step(260, 340, Y) * .5, hips=step(260, 340, Y) * .5))
        lamp = (X < -60) & (X > -140) & (Y > 322) & (Y < 456) & (Z > 20) & (arms < .4); give(lamp, dict(hips=1.)); fixed |= lamp; hair |= (hue < 50) & (sat < .5) & (val < .5) & (Y < 130) & ~((Z > 30) & (np.abs(X) < 26) & (Y > 70)); give(hair, dict(head=1.))
    # soft from bone to bone, over the net of the shape
    M = np.stack([W[b] for b in FB], 1); cnt = np.bincount(inv, minlength=m)[:, None]; U = np.stack([np.bincount(inv, M[:, i], m) for i in range(len(FB))], 1) / cnt; deg = np.asarray(net.sum(1)); stay = np.zeros(m, bool); stay[inv[fixed | ((Y < hy - 8) & ~hair)]] = True
    for _ in range(5): N = (net @ U) / np.maximum(deg, 1); U = np.where(stay[:, None], U, U * .4 + N * .6)
    M = U[inv]; skin = (hue > 4) & (hue < 34) & (sat > .18) & (sat < .72) & (val > .42 if who != 'juno' else val > .14) & (((Y < hy + 6) & (Z > J['head'][2] + 14)) | (np.sum(M[:, [FB.index(b) for b in ('hal', 'har', 'fil', 'fir')]], 1) > .4) | (who == 'neris') & ((Y > 690) | (arms > .5) & (G > .45)) | (who == 'juno') & (arms > .4)) & ~hair & ~fixed
    return M / M.sum(1, keepdims=True), skin, hair

def shade(V, F, N, dist=.3, strong=.5): # how much sky every point sees: a look from forty sides at the shape, each a small picture of depths
    r = np.random.default_rng(5); a, b = np.sqrt(r.random((2, len(F) * 14))); f = np.tile(F, (14, 1)); b = r.random(len(f)); S = V[f[:, 0]] * (1 - a)[:, None] + V[f[:, 1]] * (a * (1 - b))[:, None] + V[f[:, 2]] * (a * b)[:, None]; S = np.concatenate([S, V]); D = r.normal(size=(40, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); hit = np.zeros(len(V)); al = np.zeros(len(V))
    for d in D:
        x = np.cross(d, [0, 1, .01]); x /= np.linalg.norm(x); y = np.cross(d, x); px = lambda P: ((P @ x + 1.5) * 90).astype(int) * 400 + ((P @ y + 2.2) * 90).astype(int); z = np.full(160000, -9.); np.maximum.at(z, px(S), S @ d); w = np.maximum(N @ d, 0); P = V + N * .012; gap = z[px(P)] - P @ d; hit += w * ((gap > .018) & (gap < dist)) * (1 - np.clip(gap / dist, 0, 1)) ** .5; al += w
    return 1 - strong * hit / np.maximum(al, 1e-6)
def one(src, who):
    V, F, U, tex = read(f'{src}/{who}.glb'); tex = tex.resize((2048, 2048), Image.LANCZOS) if tex.size != (2048, 2048) else tex; Q = np.stack([V[:, 0] / K, (.48 - V[:, 1]) / K, V[:, 2] / K], 1); small = np.asarray(tex.resize((512, 512), Image.BOX), float); ix = np.clip((U * 512).astype(int), 0, 511); col = small[ix[:, 1], ix[:, 0]]; pt = V[F].mean(1); pt = np.stack([pt[:, 0] / K, (.48 - pt[:, 1]) / K, pt[:, 2] / K], 1)
    for k, (x, y, z) in [*JOINT[who].items()]: # an arm that is not mirrored is measured on its own side
        if z is None and k[-1] == 'l': JOINT[who].setdefault(k[:-1] + 'r', (-x, y, None))
    for k, (x, y, z) in [*JOINT[who].items()]:
        if z is None: q = pt[np.hypot(pt[:, 0] - x, pt[:, 1] - y) < 13, 2]; JOINT[who][k] = (x, y, float((np.percentile(q, 8) + np.percentile(q, 92)) / 2))
    J = {k: A(*v) for k, v in JOINT[who].items()}; low = MOUTH[who][1] + 20
    for b in list(J):
        if b.endswith('l') and b[:-1] + 'r' not in J: J[b[:-1] + 'r'] = J[b] * [-1, 1, 1]; JOINT[who][b[:-1] + 'r'] = tuple(J[b[:-1] + 'r'])
    if who == 'juno': # thinner legs under the apron, so they stay under it when she runs
        h = np.array([colorsys.rgb_to_hsv(*c) for c in col / 255]); y = Q[:, 1]; k = .34 * step(330, 360, y) * step(566, 536, y) * ((h[:, 0] * 360 < 32) & (h[:, 1] > .5) & (h[:, 2] < .42)); ax = {q: [np.interp(y, [J[b + q][1] for b in ('th', 'sh', 'ft')], [J[b + q][i] for b in ('th', 'sh', 'ft')]) for i in (0, 2)] for q in 'lr'}
        l = np.abs(Q[:, 0] - ax['l'][0]) < np.abs(Q[:, 0] - ax['r'][0]); cx, cz = np.where(l, ax['l'][0], ax['r'][0]), np.where(l, ax['l'][1], ax['r'][1]); k *= np.abs(Q[:, 0] - cx) < 48; Q[:, 0] += (cx - Q[:, 0]) * k; Q[:, 2] += (cz - Q[:, 2]) * k
    W, skin, hair = bones(who, Q, F, col); made = np.where(skin, .6, np.where(hair, .8, 1.))
    # brows have the colour of her hair and would sway with it, in under the skin: the front of the face belongs to the head
    ex, ey = (EYES[who][0][0] + EYES[who][1][0]) / 2, (EYES[who][0][1] + EYES[who][1][1]) / 2; stiff = (np.abs(Q[:, 0] - ex) < 31) & (Q[:, 1] > ey - 23) & (Q[:, 1] < MOUTH[who][1] + 16) & (Q[:, 2] > J['head'][2] + 10); W[stiff] = np.eye(len(FB))[FB.index('head')]
    # the head gets a picture of its own and is rounded (tales_head.py); the far version keeps the old corners and gets the same picture
    pic, UV, use, D = TH.label(Q, F, U, tex, EYES[who], MOUTH[who], J['head'][2], TH.FIX.get(who), *TH.NEAR.get(who, (.062, .3))); neck = EYES[who][0][1] + 62; carry = np.concatenate([UV, W[F], made[F][..., None], skin[F][..., None], hair[F][..., None], TH.onskin(D, UV, use)[..., None]], 2); parts = []
    for turns in (3, 0):
        q3, f3, c3, _ = TH.split(Q, F, carry, lambda p, q, bend: (np.maximum(p[..., 1], q[..., 1]) < neck) & (np.linalg.norm(p - q, axis=-1) * bend > np.where(np.minimum(p[..., 2], q[..., 2]) > J['head'][2] + 6, 1.2, 3.2)) & (np.linalg.norm(p - q, axis=-1) > 2.6), turns=turns)
        key, first, idx = np.unique(np.c_[f3.reshape(-1, 1), np.round(c3.reshape(-1, c3.shape[2])[:, :2] * 16384), c3.reshape(-1, c3.shape[2])[:, -1] > .5], axis=0, return_index=True, return_inverse=True); at_ = c3.reshape(-1, c3.shape[2])[first]
        parts.append(dress(who, J, low, q3[key[:, 0].astype(int)], idx.reshape(-1, 3), at_[:, :2], at_[:, 2:2 + len(FB)], at_[:, -4], at_[:, -3] > .5, at_[:, -2] > .5, at_[:, -1], pic, turns > 0, D['tone']))
    (near_, rest, at), (far_, *_) = parts; import folk
    folk.write([near_, far_], dict(bones=dict(human=[[b[0], b[1]] for b in HUMAN]), folk={who: dict(rig='human', rest=[[round(float(v), 4) for v in r] for r in rest], face=True, lids=True, wide=round(min(.105, abs(float(at['ftl'][0]))), 3))}), f'{DST}/tales_{who}.pack'); print(who, len(near_['F']), len(far_['F']), 'triangles', os.path.getsize(f'{DST}/tales_{who}.pack') // 1000, 'kB')
    for n, k, ql in ((f'tales_{who}', 1, 84), (f'tales_{who}_s', .75, 80)): pic.resize((int(TH.W * k), int(TH.H * k)), Image.LANCZOS).save(f'{DST}/{n}.webp', 'WEBP', quality=ql, method=6); print(n, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
def dress(who, J, low, Q, F, U, W, made, skin, hair, flesh, tex, fine, tone):
    # a lid over each eye and a mouth that opens: small pieces a hair's breadth before the face
    front = [i for i, f in enumerate(F) if Q[f, 1].mean() < low and Q[f, 1].mean() > 40 and Q[f, 2].mean() > J['head'][2]]; T = F[front]; a, b, c = Q[T[:, 0]], Q[T[:, 1]], Q[T[:, 2]]
    def face(x, y): # the face at this place: how far forward, and where in the picture
        d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); d = np.where(np.abs(d) < 1e-9, 1e-9, d); u = ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / d; v = ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / d; w = 1 - u - v; ok = np.where((u > -.01) & (v > -.01) & (w > -.01))[0]; z = u * a[:, 2] + v * b[:, 2] + w * c[:, 2]; i = ok[np.argmax(z[ok])] if len(ok) else int(np.argmin((np.stack([a, b, c]).mean(0)[:, 0] - x) ** 2 + (np.stack([a, b, c]).mean(0)[:, 1] - y) ** 2)); u[i], v[i], w[i] = (u[i], v[i], w[i]) if len(ok) else (1 / 3, 1 / 3, 1 / 3); z[i] = u[i] * a[i, 2] + v[i] * b[i, 2] + w[i] * c[i, 2]; return z[i], u[i] * U[T[i, 0]] + v[i] * U[T[i, 1]] + w[i] * U[T[i, 2]]
    P, N_, UV, WW, MM, FF = [], [], [], [], [], []; n = len(Q)
    def piece(pts, tris, uv, bone, m): nonlocal n; w = np.zeros((len(pts), len(FB))); w[:, FB.index(bone)] = 1; P.append(np.array(pts)); UV.append(np.broadcast_to(uv, (len(pts), 2))); WW.append(w); MM.append(np.full(len(pts), m)); FF.append(np.array(tris) + n); n += len(pts)
    T_ = np.asarray(tex, float); at_uv = lambda uv: (lambda i, j: T_[max(0, i - 5):i + 6, max(0, j - 5):j + 6].reshape(-1, 3).mean(0))(min(TH.H - 1, int(uv[1] * TH.H)), min(TH.W - 1, int(uv[0] * TH.W))); texel = lambda uv: T_[min(TH.H - 1, int(uv[1] * TH.H)), min(TH.W - 1, int(uv[0] * TH.W))].mean()
    spots = lambda S, X: [face(x + dx, y - h * k)[1] for x, y, w, h in EYES[who] for dx in X for k in S] # one colour for both lids: the skin beside the eye that is most like her cheek; the lash is the darkest line
    lid = min(spots((1.35, 1.6, 1.85, -1.6, -2, -2.4, -3, -3.6), (-6, -3, 0, 3, 6)), key=lambda q: np.abs(at_uv(q) - tone * .95).sum()); lash = min(spots((.7, .85, 1.), (-3, 0, 3)), key=texel)
    for x, y, w, h in EYES[who]:
        n0 = 7; row = []
        for j, t in enumerate(np.linspace(-1, 1, 5)): row.append([(x + w * u, y + h * t * math.sqrt(max(0, 1 - u * u * .94)) + (1.2 if t > 0 else 0) * u * u, 0) for u in np.linspace(-1.08, 1.08, n0)])
        grid = [(px, py, max(face(px, py)[0], face(x, y)[0] - abs(px - x) * .55) + 1.9) for r in row for px, py, _ in r]; tri = [q for j in range(4) for i in range(n0 - 1) for q in ((j * n0 + i, (j + 1) * n0 + i, (j + 1) * n0 + i + 1), (j * n0 + i, (j + 1) * n0 + i + 1, j * n0 + i + 1))]; piece(grid, tri, lid, 'eyes', .6)
        edge = [(px, py + d, max(pz + .8, face(px, py + d * .3)[0] + 2.6)) for d in (-.9, 1.0) for px, py, pz in grid[3 * n0:4 * n0]]; piece([(px, py + h * .30, pz) for px, py, pz in edge], [q for i in range(n0 - 1) for q in ((i, n0 + i, n0 + i + 1), (i, n0 + i + 1, i + 1))], lash, 'eyes', 1.)
    x, y = MOUTH[who]; dark = min((face(ex, ey - eh * s)[1] for ex, ey, _, eh in EYES[who] for s in (.7, .85, 1.)), key=texel); ring = [(x, y, face(x, y)[0] + 1.6)] + [(x + 6.5 * math.cos(q), y + 4.6 * math.sin(q), face(x + 6.5 * math.cos(q), y + 4.6 * math.sin(q))[0] + 1.3) for q in np.linspace(0, 2 * math.pi, 12, endpoint=False)]; piece(ring, [(0, 1 + (i + 1) % 12, 1 + i) for i in range(12)], dark, 'talk', 1.)
    Q0 = np.concatenate([Q, *P]); F0 = np.concatenate([F, *FF]); U0 = np.concatenate([U, *UV]); W0 = np.concatenate([W, *WW]); M0 = np.concatenate([made, *MM])
    # straight: her middle on one line, her feet left and right of it; then metres
    s = TALL[who] * K / .96 / (1 if who not in ('eira', 'shuo') else .985); ys = [J['head'][1], J['chest'][1], J['hips'][1], J['ftl'][1]]; xs = [J['head'][0], J['chest'][0], J['hips'][0], (J['ftl'][0] + J['ftr'][0]) / 2]; mid = lambda y: np.interp(y, ys, xs); zf = lambda y: np.interp(y, [J['head'][1], J['hips'][1], J['ftl'][1]], [J['head'][2] * .5 + J['hips'][2] * .5, J['hips'][2], (J['ftl'][2] + J['ftr'][2]) / 2 + 10])
    metre = lambda q: np.stack([(q[:, 0] - mid(q[:, 1])) * s, (760 - q[:, 1]) * s, (q[:, 2] - zf(q[:, 1])) * s], 1); V0 = metre(Q0); at = {k: metre(v[None])[0] for k, v in J.items()}
    fn = np.cross(V0[F0[:, 1]] - V0[F0[:, 0]], V0[F0[:, 2]] - V0[F0[:, 0]]); m, inv = weld(V0 / 2); N = np.zeros((m, 3)); [np.add.at(N, inv[F0[:, i]], fn) for i in range(3)]; N = N[inv]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    if (fn[len(F):, 2] < 0).mean() > .5: F0[len(F):] = F0[len(F):, ::-1]
    N[len(Q):] = A(0, .15, .99)
    rest = np.zeros((len(FB), 3)); ky = at['hips'][1] / FR[0][1]; e0 = metre(np.array([[(EYES[who][0][0] + EYES[who][1][0]) / 2, (EYES[who][0][1] + EYES[who][1][1]) / 2, face(*EYES[who][1][:2])[0]]]))[0]; m0 = metre(np.array([[*MOUTH[who], ring[0][2]]]))[0]
    hairs = dict(neris=(150, 225, 300, 375), eira=(140, 190, 240, 290), una=(130, 175, 220, 265)).get(who)
    for i, b in enumerate(FB): rest[i] = at[b] if b in at else e0 if b in ('eyes', 'joy', 'brow') else m0 if b in ('smile', 'talk') else rest[UP[i]] + (np.array(FR[i]) - np.array(FR[UP[i]])) * ky
    if hairs:
        for i, y in enumerate(hairs): rest[FB.index(f'h{i + 1}')] = [0, (760 - y) * s, at['head'][2] - .07 - .012 * i]
    C = np.stack([np.ones(len(V0)), np.full(len(V0), .6), np.zeros(len(V0)), M0], 1); g = shade(V0, F0[:len(F)], N); g[len(Q):] = 1; g = np.clip((-.55 + np.sqrt(.3025 + 1.8 * g)) / .9, 0, 1); C[:, 0] = g
    if True: # a face is lit as one round shape: what is painted on it does the rest
        ex = (EYES[who][0][0] + EYES[who][1][0]) / 2; ey = (EYES[who][0][1] + EYES[who][1][1]) / 2; q = Q0[:len(Q)]; jaw = MOUTH[who][1] + 15; axis = J['head'][2]; m = np.clip(flesh, 0, 1) * step(jaw + 60, jaw + 34, q[:, 1]); up = step(jaw + 5, jaw - 3, q[:, 1])[:, None]
        egg = np.stack([(q[:, 0] - ex) / 46, (ey + 8 - q[:, 1]) / 80, np.maximum(q[:, 2] - axis, -10) / 40 + .45], 1); post = np.stack([(q[:, 0] - ex) / 40, np.full(len(q), .1), (q[:, 2] - axis + 16) / 30 + .3], 1); r = [k_ / (np.linalg.norm(k_, axis=1, keepdims=True) + 1e-9) for k_ in (egg, post)]; r = r[0] * up + r[1] * (1 - up)
        k = (m * .96)[:, None]; n1 = N[:len(Q)] * (1 - k) + r * k; N[:len(Q)] = n1 / (np.linalg.norm(n1, axis=1, keepdims=True) + 1e-9); C[:len(Q), 0] = np.maximum(C[:len(Q), 0], m * (.8 + .16 * up[:, 0])); C[:len(Q), 3] = np.where(m > .5, .6, C[:len(Q), 3])
        # hair on the head shines as one round shape too, a lock only partly
        k = (hair & (q[:, 1] < ey + 26)) * (1 - np.clip(flesh, 0, 1)) * dict(shuo=.8, sable=.6).get(who, .4); ball = np.stack([(q[:, 0] - ex) / 50, (ey - 4 - q[:, 1]) / 46, (q[:, 2] - axis + 8) / 50], 1); ball /= np.linalg.norm(ball, axis=1, keepdims=True) + 1e-9; k = (k * np.clip((N[:len(Q)] * ball).sum(1) * 2, 0, 1))[:, None]; n1 = N[:len(Q)] * (1 - k) + ball * k; N[:len(Q)] = n1 / (np.linalg.norm(n1, axis=1, keepdims=True) + 1e-9)
    # fewer triangles where nobody looks: the body, never the face
    hand = W[:, [FB.index(b) for b in ('hal', 'har', 'fil', 'fir')]].sum(1) > .6; ex, ey = (EYES[who][0][0] + EYES[who][1][0]) / 2, EYES[who][0][1]; front_ = (np.abs(Q[:, 0] - ex) < (44 if fine else 34)) & (Q[:, 1] < low) & (Q[:, 1] > ey - (34 if fine else 24)) & (Q[:, 2] > J['head'][2] + (4 if fine else 14)); 
    less = lambda f, lock, n, err, loose: np.array(json.loads(subprocess.run(['node', f'{HERE}/tales_simplify.mjs'], input=json.dumps(dict(V=V0[:len(Q)].round(5).tolist(), A=np.c_[N[:len(Q)], U].round(4).tolist(), F=f.tolist(), lock=lock.astype(int).tolist(), targets=[[n, err]], loose=loose)), stdout=subprocess.PIPE, text=True, check=True).stdout)[0]).reshape(-1, 3)
    if fine: top = Q[:, 1] < ey + 60; n = int(top[F].any(1).sum()); f = less(F, top | hand, n + 3600, .008, False); n = len(f); f = less(f, front_ | ~top | hand, max(9500, n - 9000), .0016, False)
    for e in (.0024, .0034, .0046, .006) if fine else (): f = less(f, (front_ & ~hair) | ~top | hand, 12300, e, False) if len(f) > 12600 else f
    if not fine: f = less(F, front_, 5200, .03, False); f = less(f, front_, 3900, .03, True) if len(f) > 4300 else f
    extra = F0[len(F):]
    import folk; return folk.tidy(dict(V=V0, N=N, U=np.clip(U0, 0, 1), C=C, W=W0, F=np.concatenate([f, extra]) if fine else f)) | dict(name=who if fine else who + '~'), rest, at
if __name__ == '__main__':
    for w in sys.argv[2:] or TALL: one(sys.argv[1], w)
