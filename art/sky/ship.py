"""WOLKENTUIN, the great travel ship: a wooden sky ship with a carved crane for a bow, three painted paper sails, two paper wings and lanterns,
and what belongs to it at every harbour: the quay with its gangway, the gate, the posts for the signs, and a light ship for far away.
All of it our own design, made here with numbers.

    python ship.py <assets folder> [--fast] [--tex]     (python with bpy: only its ray tree, for soft shade in the corners; --tex: also paint the two pictures)
Ship: x to starboard, y up, the bow at -z; y = 0 is the main deck. Real size. The walkable outline here is the one in web/sky/echo/ship.js (HULL).
Quay: y = 0 the planks, +z towards the ship, x along it. The pack has the format of garden.py / pieces.js.
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from turtle import A, PI, TAU, unit, sm, mix, hexc, box, turn, stick
WOOD, PALE, DARK, TEAL, DEEP, CREAM, CORAL, GOLD, RED, WHITE = [hexc(c) for c in ('#C08250', '#DDA970', '#74473A', '#3E9C96', '#23646A', '#FFF1D4', '#EE7F5E', '#F0B84C', '#CC4F3C', '#FFFBF0')]
BOW, STERN, WIDE, UP2 = 10.6, 9.6, 3.0, .70                    # ship.js has the same four
GATE = (3.0, 4.8)                                             # the opening in the rail, starboard
FAST = '--fast' in sys.argv
def width(z): z = np.asarray(z, float); return WIDE * np.maximum(0, 1 - np.abs(np.minimum(z, 0) / BOW) ** 2.4) ** .5 - .8 * np.maximum(z, 0) ** 2 / STERN ** 2
OUT = {}
def put(name, kind, q, tile=2.0, uv=None):
    P, N, C, T = q; P, N, T = np.asarray(P, float), np.asarray(N, float), np.asarray(T, int); C = np.clip(np.broadcast_to(np.asarray(C, float), P.shape), 0, 1)
    if uv is None:
        g = np.abs(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); ax = np.argmax(g * [1, 1.1, 1], 1); i = T.reshape(-1); a = np.repeat(ax, 3); q = P[i]; U = np.stack([np.where(a == 0, q[:, 2], q[:, 0]), np.where(a == 1, q[:, 2], -q[:, 1])], 1) / tile
        a1 = a == 1; U[a1] = np.stack([q[a1, 2], q[a1, 0]], 1) / tile; P, N, C, T = q, N[i], C[i], np.arange(len(i)).reshape(-1, 3)      # planks along the ship on whatever lies flat
        U = U - np.floor(U.min(0))
        if U[:, 1].max() > 7.7: U = U * 7.7 / U[:, 1].max()                       # the pack counts to 7.8
    else: U = np.asarray(uv, float)
    o = OUT.setdefault(name, {}); q = o.get(kind); new = [P, N, U, C, T]
    o[kind] = new if q is None else [np.r_[q[i], new[i]] for i in range(4)] + [np.r_[q[4], new[4] + len(q[0])]]
def net2(P, C, to=None, N=None):
    """a net of points; to: where its front looks (a point it looks away from, or a function)"""
    k, l = P.shape[:2]; N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)) + 1e-12); c = to if to is not None else P.mean((0, 1)); N = N * np.where((N * (P - c)).sum(-1, keepdims=True) < 0, -1, 1)
    I = np.arange(k * l).reshape(k, l); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); X = P.reshape(-1, 3); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); keep = np.linalg.norm(g, axis=1) > 1e-7; T = np.where((np.einsum('ij,ij->i', g, N.reshape(-1, 3)[T].sum(1)) < 0)[:, None], T[:, ::-1], T)[keep]; return X, N.reshape(-1, 3), np.broadcast_to(C, P.shape).reshape(-1, 3), T
def tube(pts, r, col, seg=8, squash=1.0, up=(1, 0, 0)):
    """a round stick along a line of points, r and col for each"""
    P = np.asarray(pts, float); r = np.broadcast_to(r, len(P)); D = unit(np.gradient(P, axis=0)); s = unit(np.cross(D, A(*up)) + 1e-9); u = unit(np.cross(s, D)); th = np.linspace(0, TAU, seg + 1); n = s[:, None] * np.cos(th)[None, :, None] + u[:, None] * np.sin(th)[None, :, None] * squash; X = P[:, None] + n * r[:, None, None]
    N = unit(n); I = np.arange(X.shape[0] * (seg + 1)).reshape(-1, seg + 1); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); X = X.reshape(-1, 3); N = N.reshape(-1, 3); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); keep = np.linalg.norm(g, axis=1) > 1e-8; T = np.where((np.einsum('ij,ij->i', g, N[T].sum(1)) < 0)[:, None], T[:, ::-1], T)[keep]; col = np.asarray(col, float); C = np.repeat(col[:, None], seg + 1, 1).reshape(-1, 3) if col.ndim == 2 else np.tile(col, (len(X), 1)); return X, N, C, T
def grain(pts, seg=8, r=.2):
    """where the picture of the planks lies on such a stick: along it"""
    P = np.asarray(pts, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return np.stack(np.broadcast_arrays(l[:, None] / 2.4, np.linspace(0, max(.25, round(r * 3) / 4), seg + 1)[None]), -1).reshape(-1, 2)
def spline(pts, n):
    P = np.asarray(pts, float); P = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; t = np.linspace(0, len(P) - 3 - 1e-6, n); i = t.astype(int); u = (t - i)[:, None]; a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
def lamp(name, r, h, at, seg=12, k=13, cap=True):
    """a paper lantern hanging with its top at `at`"""
    x, y, z = at; u = np.linspace(0, 1, k); c = np.sin(PI * u); put(name, 'glow', turn([(max(.0, r * (.42 + .58 * c[i] ** .7) - (.05 * r if i % 2 else 0)), -h + h * u[i]) for i in range(k)], at, np.array([mix(hexc('#D0602E'), hexc('#F7BC58'), c[i] ** 1.2) * (.92 if i % 2 else 1) for i in range(k)]), seg))
    if cap:
        for y0, s in ((-h, -.18 * r), (0, .18 * r)): put(name, 'paint', turn([(0, y0), (r * .46, y0), (r * .4, y0 + s), (0, y0 + s)], at, GOLD, 8))
        put(name, 'paint', stick((x, y - h, z), (x, y - h - r * 1.1, z), r * .10, RED, 4))
# ------------------------------------------------------------------ the ship
def rim(z): z = np.asarray(z, float); return .62 + 1.75 * np.clip(-z / BOW, 0, 1) ** 3.4 + (UP2 + .02) * sm(5.0, 5.9, z) + .28 * np.clip(z / STERN, 0, 1) ** 6
def keel(z): z = np.asarray(z, float); u = np.where(z < 0, -z / BOW, z / STERN); return -3.05 + np.where(z < 0, 3.7 * np.clip(u, 0, 1) ** 3.4, 1.75 * np.clip(u, 0, 1) ** 3)
def girth(t): return np.maximum(0, 1 - t ** 2.7) ** .62          # t 0 at the rim, 1 at the keel
def hull(name, rows, zs, far=False):
    t = np.linspace(0, 1, rows); w = width(zs)
    for s in (1, -1):
        y0 = rim(zs).copy()
        if s > 0 and not far: y0[(zs > GATE[0] - .01) & (zs < GATE[1] + .01)] = 0
        Y = y0[:, None] + (keel(zs) - y0)[:, None] * t[None]; dy = Y - keel(zs)[:, None]; q = np.clip(1 - dy / (rim(zs) - keel(zs))[:, None], 0, 1); X = s * w[:, None] * girth(q) * (1 + .03 * (1 - q)); Z = zs[:, None] * np.ones((1, rows)); P = np.stack([X, Y, Z], -1)
        # the paint: a teal belt under the rail, a gold line, warm planks, a dark foot
        d = Y; C = np.where((d > -.16)[..., None], TEAL, WOOD); C = np.where((d < -1.75)[..., None], mix(WOOD, DARK, .55), C); C = C * (.80 + .20 * sm(-3, .2, d))[..., None]
        L = np.cumsum(np.r_[np.zeros((len(zs), 1)), ][:, :1], 0) if False else 0; v = np.concatenate([np.zeros((len(zs), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1), 1)], 1); U = np.stack([Z / 2.0 + 6, v / 2.0], -1).reshape(-1, 2)
        q = net2(P, C, to=np.stack([X * 0, np.maximum(Y, -1.2), Z * .82], -1)); put(name, 'wood', q, uv=U)
def ship():
    n = 'ship'; g0, g1 = GATE; zs = np.unique(np.round(np.r_[-BOW + .02, -10.3, -9.9, np.linspace(-9.4, STERN, 22 if FAST else 40), g0 - .02, g0, g1, g1 + .02], 3)); hull(n, 9 if FAST else 13, zs); w = width(zs)
    # the inside of the rail, the deck, the cap on the rail
    floor = np.where(zs > 5.5, UP2, 0.0)
    for s in (1, -1):
        gap = (zs > g0 - .01) & (zs < g1 + .01) & (s > 0); top = np.where(gap, 0, rim(zs)); X = s * np.maximum(0, w * .985 - .14)
        P = np.stack([np.stack([X, top, zs], -1), np.stack([X * .995, np.minimum(top, floor - .02), zs], -1)], 1); put(n, 'wood', net2(P, np.stack([np.tile(PALE * .92, (len(zs), 1)), np.tile(PALE * .66, (len(zs), 1))], 1), to=np.stack([X * 3, top, zs], -1)[:, None].repeat(2, 1)), uv=np.stack([np.stack([zs / 2 + 6, zs * 0], -1), np.stack([zs / 2 + 6, zs * 0 + .4], -1)], 1).reshape(-1, 2))
        run = []                                                                                 # the cap: a flat band, broken at the gangway
        for i, z in enumerate(zs):
            if gap[i]: 
                if len(run) > 1: cap(n, run, s)
                run = []; continue
            run.append(z)
        cap(n, run, s)
    for z0, z1, y in ((-BOW + .5, 5.5, 0), (5.5, STERN - .05, UP2)):
        zz = np.unique(np.r_[z0, zs[(zs > z0) & (zs < z1)], z1]); ww = np.maximum(0, width(zz) - .10); k = 9; P = np.stack([np.linspace(-1, 1, k)[None] * ww[:, None], np.full((len(zz), k), float(y)), zz[:, None] * np.ones((1, k))], -1); edge = np.abs(np.linspace(-1, 1, k)) ** 5; put(n, 'wood', net2(P, PALE * (1.04 - .30 * edge)[None, :, None], to=A(0, -9, 0)), uv=np.stack([P[..., 2] / 2 + 6, P[..., 0] / 2 + 2], -1).reshape(-1, 2))
    put(n, 'wood', box((-width(5.2) + .12, -.02, 5.0), (width(5.2) - .12, UP2 / 2, 5.52), PALE * .98)); put(n, 'paint', box((-2.72, UP2 / 2, 5.46), (2.72, UP2 + .004, 5.55), TEAL * .9))
    # the stern: a rounded wall with three round windows, a carved shell above them
    y = np.linspace(0, 1, 9); wS = width(STERN); k = 13; u = np.linspace(-1, 1, k); kS = keel(STERN); rS = rim(STERN); Y = rS + (kS - rS) * y; wd = wS * girth(y) * (1 + .03 * (1 - y)); P = np.stack([u[None] * wd[:, None], Y[:, None] * np.ones((1, k)), STERN + .42 * (1 - u[None] ** 2) * np.cos(y[:, None] * 1.3)], -1); put(n, 'wood', net2(P, np.where((P[..., 1:2] > -.16), TEAL, WOOD * .92), to=A(0, 0, 0)))
    for i in range(-1, 2):
        c = A(i * .80, -.42 + .06 * abs(i), STERN + .43 - .07 * abs(i)); put(n, 'glow', disc(c, .22, hexc('#F9C468'), 12)); put(n, 'paint', ring(c + A(0, 0, .02), .26, .06, GOLD, 14))
    for i in range(7): a = (i - 3) / 3 * 1.15; put(n, 'paint', tube(spline([(0, .34, STERN + .40), (math.sin(a) * .58, .36 + math.cos(a) * .58, STERN + .42), (math.sin(a) * 1.0, .34 + math.cos(a) * .98, STERN + .28)], 6), np.linspace(.07, .15, 6), [mix(GOLD, CREAM, j / 5) for j in range(6)], 6, .55, (0, 0, 1)))
    # two belts along the hull, and a line of carved clouds between them
    for y0, r, c in ((-.18, .075, GOLD), (-1.72, .085, DARK), (.02, .0, None)):
        if c is None: continue
        zz = np.linspace(-9.6 if y0 > -1 else -8.2, STERN, 15 if FAST else 30); q = np.clip(1 - (y0 - keel(zz)) / (rim(zz) - keel(zz)), 0, 1); xx = width(zz) * girth(q) * (1 + .03 * (1 - q)) + .02
        for s in (1, -1): put(n, 'paint', tube(np.stack([s * xx, y0 + .5 * np.clip(-zz / BOW, 0, 1) ** 4, zz], -1), r, c, 6))
    for s in (1, -1):
        for z in np.arange(-6.6, 8.6, 2.15):
            f = lambda dz, yy: A(s * (width(z + dz) * girth(np.clip(1 - (yy - keel(z + dz)) / (rim(z + dz) - keel(z + dz)), 0, 1)) * 1.02 + .03), yy, z + dz)
            th = np.linspace(.2, 4.9, 12); sp = [f(.42 - .36 * math.cos(a) * (1 - a / 7.2), -.95 + .30 * math.sin(a) * (1 - a / 7.2)) for a in th[::-1]]; put(n, 'paint', tube(np.array(sp + [f(.95, -1.22), f(1.45, -1.18)]), np.r_[np.linspace(.035, .075, 12), .06, .02], CREAM, 5))
    # the crane: a long neck that rises out of the bow, feathers where it leaves the wood, a red crown, and a lantern in its bill
    neck = spline([(0, -.35, -9.0), (0, 1.0, -10.2), (0, 2.55, -11.15), (0, 4.05, -11.35), (0, 5.2, -10.75), (0, 5.72, -10.85), (0, 5.78, -11.35)], 15 if FAST else 26); u = np.linspace(0, 1, len(neck)); r = .62 * (1 - u) ** 1.25 + .19 + .15 * np.exp(-((u - .93) / .075) ** 2); r[-1] = .10
    put(n, 'paint', tube(neck, r, [mix(mix(WHITE, hexc('#DDE6E4'), .5 * (1 - v)), DEEP * .75, sm(.50, .60, v) * (1 - sm(.80, .86, v))) for v in u], 12)); put(n, 'paint', turn([(0, .20), (.15, .15), (.23, .02), (.20, -.05), (0, -.05)], (0, 5.97, -11.02), RED, 9))
    for s in (1, -1): put(n, 'paint', turn([(0, .062), (.055, .03), (.062, -.02), (0, -.06)], (s * .30, 5.80, -11.22), hexc('#2A2430'), 7))
    put(n, 'paint', tube(spline([(0, 5.76, -11.5), (0, 5.72, -11.9), (0, 5.58, -12.45)], 5), [.15, .10, .075, .05, .012], GOLD, 7)); put(n, 'paint', stick((0, 5.62, -12.18), (0, 5.12, -12.18), .022, DARK, 4)); lamp(n, .36, .80, (0, 5.12, -12.18))
    for ro, (cnt, y0, zz, le) in enumerate(((7, 1.55, -10.55, 1.15), (9, .85, -10.05, 1.3))):                       # feathers like scales round the foot of the neck
        for i in range(cnt):
            a = (i / (cnt - 1) - .5) * 2.7; c = A(math.sin(a) * (.62 + ro * .22), y0, zz + .1 - math.cos(a) * (.42 + ro * .10)); d = unit(A(math.sin(a) * .55, -.75, .55)); put(n, 'paint', tube(np.array([c, c + d * le * .35, c + d * le * .75, c + d * le]), [.12, .24, .20, .03], [WHITE, WHITE, CREAM, CORAL], 7, .30, (0, 0, 1)))
    # masts, their foot and top
    for x, z, y0, h, r in MASTS:
        q = np.array([(x, y0 + v * h, z) for v in np.linspace(0, 1, 5)]); put(n, 'wood', tube(q, np.linspace(r, r * .55, 5), WOOD * .92, 9), uv=grain(q, 9, .34)); put(n, 'paint', turn([(r + .16, 0), (r + .18, .10), (r + .06, .22), (r, .26)], (x, y0, z), GOLD, 10)); put(n, 'paint', turn([(r * 1.35, 0), (r * 1.35, .22)], (x, y0 + h * .16, z), RED, 9)); put(n, 'paint', turn([(0, 0), (r * 1.15, .10), (r * 1.3, .28), (r * .5, .46), (0, .62)], (x, y0 + h - .05, z), GOLD, 9))
    # a pennant on every mast, two tails
    for (x, z, y0, h, r), c in zip(MASTS, (TEAL, RED, TEAL)): L = 1.9 if h > 12 else 1.3; q = np.array([[A(x + .10 * math.sin(v * 5 + j), y0 + h + .28 - j * .42 * (1 - .75 * v) - .12 * v, z + .1 + v * L) for j in (0, .5, 1)] for v in np.linspace(0, 1, 7)]); [put(n, 'paint', (X + N * .008, N, C, T)) for X, N, C, T in (net2(q, c, to=A(s * 50, y0 + h, z)) for s in (1, -1))]
    # stays with lanterns: bow - fore - main - aft
    def rope(a, b, sag, lamps, r=.028):
        a, b = A(*a), A(*b); P = np.array([a + (b - a) * v - A(0, sag * math.sin(PI * v), 0) for v in np.linspace(0, 1, 11)]); put(n, 'paint', tube(P, r, hexc('#8A5A40'), 4))
        for v in lamps: p = a + (b - a) * v - A(0, sag * math.sin(PI * v), 0); lamp(n, .19, .40, tuple(p - A(0, .06, 0)), 8, 7, False)
    f, m, z3 = MASTS; rope((0, 5.4, -10.9), (0, f[2] + f[3] - .5, f[1]), .5, (.36, .68)); rope((0, f[2] + f[3] - .3, f[1]), (0, m[2] + m[3] - .9, m[1]), .5, ()); rope((0, m[2] + m[3] - .9, m[1]), (0, z3[2] + z3[3] - .2, z3[1]), .9, (.30, .55, .80))
    for x, z, y0, h, r in MASTS[:2]:
        for s in (1, -1):
            e = A(s * (width(z + .9) - .06), rim(z + .9), z + .9); put(n, 'paint', stick((x, y0 + h * .82, z), tuple(e), .024, hexc('#8A5A40'), 4)); e = A(s * (width(z - .5) - .06), rim(z - .5), z - .5); put(n, 'paint', stick((x, y0 + h * .82, z), tuple(e), .024, hexc('#8A5A40'), 4))
    # the big lanterns at the stern, small ones on the rail
    for s in (1, -1):
        x = s * 1.75; put(n, 'wood', tube(spline([(x, rS - .2, STERN - .15), (x, rS + 1.0, STERN + .1), (x, rS + 1.55, STERN + .55), (x, rS + 1.45, STERN + .85)], 8), .065, DARK, 6)); lamp(n, .42, .86, (x, rS + 1.40, STERN + .85)); put(n, 'paint', turn([(.50, 0), (.30, .16), (0, .34)], (x, rS + 1.40, STERN + .85), TEAL, 8))
        for z in (-7.4, -3.0, .9): X = s * (width(z) - .07); y = float(rim(z)); put(n, 'paint', stick((X, y, z), (X, y + .22, z), .05, GOLD, 5)); lamp(n, .17, .34, (X, y + .56, z), 8, 7)
    for z in GATE: X = width(z) - .06; zz = z + (-.10 if z < 4 else .10); put(n, 'wood', stick((X, -.3, zz), (X, 1.05, zz), .10, DARK, 7)); put(n, 'paint', turn([(.13, 0), (.15, .08), (0, .22)], (X, 1.05, zz), GOLD, 7))
    # what stands on deck: a hatch of paper light, coils of rope, two jars. Low, against the masts: nothing to get stuck at
    put(n, 'wood', box((-.85, 0, -4.1), (.85, .30, -2.5), DARK)); put(n, 'glow', box((-.70, .28, -3.95), (.70, .335, -2.65), hexc('#E9A24A'))); [put(n, 'paint', box((x - .03, .33, -3.97), (x + .03, .36, -2.63), DARK)) for x in (-.36, 0, .36)]; put(n, 'paint', box((-.72, .33, -3.33), (.72, .36, -3.27), DARK))
    for x, z in ((-2.15, -4.9), (2.1, -1.9)): [put(n, 'paint', ring(A(x, .06 + j * .09, z), .28 - j * .03, .055, hexc('#D8B888'), 12, (0, 1, 0))) for j in range(3)]
    # the stand of the wheel
    put(n, 'wood', box((-.20, UP2, WHEEL[2] - .34), (.20, UP2 + .78, WHEEL[2] - .06), DARK, taper=.8)); put(n, 'paint', stick((0, WHEEL[1], WHEEL[2] - .30), (0, WHEEL[1], WHEEL[2] + .07), .075, GOLD, 8)); put(n, 'wood', stick((0, UP2 + .5, WHEEL[2] - .2), (0, WHEEL[1] + .05, WHEEL[2] - .2), .12, DARK, 7))
MASTS = ((0, -5.7, 0, 10.6, .19), (0, -.6, 0, 14.6, .24), (0, 8.95, UP2, 6.6, .13))
WHEEL = (0, UP2 + 1.05, 6.55)
def cap(n, run, s):
    if len(run) < 2: return
    z = np.array(run); w = width(z); y = rim(z); a, b = s * (w + .10), s * np.maximum(0, w - .22); P = np.stack([np.stack([a, y - .10, z], -1), np.stack([a, y + .03, z], -1), np.stack([b, y + .03, z], -1), np.stack([b, y - .10, z], -1)], 1); put(n, 'paint', net2(P, DARK * 1.18, to=np.stack([s * (w - .06), y - .04, z], -1)[:, None].repeat(4, 1)))
def disc(c, r, col, seg):
    th = np.linspace(0, TAU, seg, endpoint=False); P = np.r_[[c], c + np.stack([np.cos(th) * r, np.sin(th) * r, 0 * th], -1)]; return P, np.tile(A(0, 0, 1), (len(P), 1)), col, np.array([[0, i + 1, (i + 1) % seg + 1] for i in range(seg)])
def ring(c, r, t, col, seg, up=(0, 0, 1)):
    th = np.linspace(0, TAU, seg + 1); P = np.stack([np.cos(th), np.sin(th), 0 * th], -1) if up[2] else np.stack([np.cos(th), 0 * th, np.sin(th)], -1); D = np.roll(P, 1, 1) * 0; e = A(*up); a = np.linspace(0, TAU, 6); X = c + P[:, None] * (r + t * np.cos(a))[None, :, None] + e * (t * np.sin(a))[None, :, None]; return net2(X, col, to=(c + P * r)[:, None].repeat(6, 1))
# ------------------------------------------------------------------ paper sails with ribs, a fan that opens upwards. The picture: ship_sail.webp (regions in the unit square)
AREA = dict(main=(0, 0, .5, 1), fore=(.5, 0, .82, .60), mizzen=(.82, 0, 1, .36), wing=(.5, .62, 1, 1))
def sail(name, mast, foot, chord, ahead, high, fan, belly, area, yaw=0, ribs=6, fine=(8, 3), wood=True):
    """foot: height above the deck of its mast; chord: how long at the foot; ahead: the part before the mast; fan: how far the top rib leans"""
    x0, z0, y0 = mast[0], mast[1], mast[2]; m, k = fine; rows = ribs * k + 1; u = np.linspace(0, 1, m + 1); P = np.zeros((rows, m + 1, 3)); c, s = math.cos(yaw), math.sin(yaw)
    for j in range(rows):
        t = j / (rows - 1); q = (j % k) / k; a = fan * t ** 1.3; L = chord * (1 - .20 * t - .16 * t ** 3); lz = (u - ahead) * L; b = belly * (np.sin(PI * u) ** .8) * (.75 + .25 * math.sin(PI * t)) + .16 * math.sin(PI * q) * np.sin(PI * u) ** .5; yy = foot + high * t + np.maximum(lz, 0) * math.sin(a) + np.minimum(lz, 0) * math.sin(a) * .8 + .02 * L * np.sin(PI * u) * 0; zz = lz * math.cos(a); P[j] = np.stack([x0 + .13 + b * c + zz * s, y0 + yy, z0 + zz * c - b * s], -1)
    x, y, x1, y1 = AREA[area]; U = np.stack([np.broadcast_to(x + .008 + (x1 - x - .016) * u, (rows, m + 1)), np.broadcast_to((y1 - .008 - (y1 - y - .016) * np.linspace(0, 1, rows))[:, None], (rows, m + 1))], -1).reshape(-1, 2); mid = P.mean((0, 1))
    for q in (1, -1): X, N, C, T = net2(P, WHITE, to=P - A(c, 0, -s) * q); put(name, 'sail', (X + N * .012, N, C * (1 if q > 0 else .97), T), uv=U)
    if wood:
        for j in range(0, rows, k):
            e = P[j]; put(name, 'rib', tube(np.r_[[e[0] + (e[0] - e[1]) * .12], e, [e[-1] + (e[-1] - e[-2]) * .12]][::2 if j not in (0, rows - 1) else 1], .055 if j in (0, rows - 1) else .036, DARK if j in (0, rows - 1) else WOOD * .9, 5))
    return P
SAILS = (dict(mast=MASTS[0], foot=3.1, chord=5.0, ahead=.30, high=6.2, fan=.42, belly=.62, area='fore', yaw=.42, ribs=5), dict(mast=MASTS[1], foot=3.3, chord=7.6, ahead=.26, high=9.2, fan=.46, belly=.90, area='main', yaw=.36, ribs=7), dict(mast=MASTS[2], foot=2.9, chord=3.5, ahead=.34, high=3.1, fan=.40, belly=.36, area='mizzen', yaw=.40, ribs=4))
def sails():
    for q in SAILS: sail('ship_sails', **q, fine=(5, 2) if FAST else (8, 3))
def wing(name='ship_wing', m=7, fine=3):
    """one paper wing, folded out: from its hinge at the origin it goes along +x (away from the hull) and back; ship.js folds it against the hull"""
    rows, k = 9 if fine > 2 else 5, m * fine // 3 * 2; th = np.linspace(-.10, 1.12, k + 1); r = np.linspace(.35, 1, rows); R = 6.2 * (1 - .30 * np.linspace(0, 1, k + 1) ** 1.5); P = np.array([[A(math.cos(t) * R[i] * q, .16 * (1 if i % 2 else -1) * q + .5 * q * q * math.cos(t), math.sin(t) * R[i] * q) for i, t in enumerate(th)] for q in r]); x, y, x1, y1 = AREA['wing']; U = np.stack([np.broadcast_to(x + .01 + (x1 - x - .02) * np.linspace(0, 1, k + 1), (rows, k + 1)), np.broadcast_to((y1 - .01 - (y1 - y - .02) * np.linspace(0, 1, rows))[:, None], (rows, k + 1))], -1).reshape(-1, 2)
    for q in (1, -1): X, N, C, T = net2(P, WHITE, to=P - A(0, q, 0)); put(name, 'sail', (X + N * .012, N, C, T), uv=U)
    for i in (0, k): put(name, 'rib', tube(np.r_[[A(0, 0, 0)], P[:, i]][::2], np.linspace(.07, .03, len(P[::2]) + (rows % 2 == 0)), DARK, 5))
def wheel():
    """origin on its axle; it stands across the ship and turns round z"""
    n = 'ship_wheel'; put(n, 'paint', ring(A(0, 0, 0), .46, .045, WOOD * .95, 24)); put(n, 'paint', ring(A(0, 0, .0), .36, .022, GOLD, 20)); put(n, 'paint', turn([(0, .09), (.10, .07), (.12, 0), (.10, -.07), (0, -.09)], (0, 0, 0), GOLD, 10))
    for i in range(8): a = i / 8 * TAU; d = A(math.cos(a), math.sin(a), 0); put(n, 'paint', tube(np.array([d * .08, d * .28, d * .45, d * .52, d * .60, d * .67]), [.028, .034, .03, .026, .038, .02], RED if i == 0 else DARK, 6))
# ------------------------------------------------------------------ the light ship for far away
def far():
    n = 'ship_far'; hull(n, 6, np.array([-10.5, -9.6, -7.5, -4, 0, 4, 7, STERN]), True); zz = np.array([-9.8, -7, -3, 1, 5, STERN]); ww = width(zz) - .1; P = np.stack([np.linspace(-1, 1, 3)[None] * ww[:, None], np.full((6, 3), .1), zz[:, None] * np.ones((1, 3))], -1); put(n, 'wood', net2(P, PALE, to=A(0, -9, 0))); put(n, 'wood', box((-2.1, -1.4, STERN - .1), (2.1, 1.5, STERN + .1), TEAL))
    neck = spline([(0, -.35, -9.0), (0, 2.55, -11.15), (0, 5.2, -10.75), (0, 5.78, -11.35)], 7); put(n, 'wood', tube(neck, [.8, .62, .42, .3, .24, .34, .1], [WHITE, WHITE, WHITE, WHITE, DEEP, WHITE, WHITE], 5), uv=np.zeros((7 * 6, 2)) + .03); put(n, 'glow', turn([(0, -.8), (.4, -.4), (0, 0)], (0, 5.1, -12.1), hexc('#F7BC58'), 5))
    for x, z, y0, h, r in MASTS: put(n, 'wood', stick((x, y0, z), (x, y0 + h, z), r * .9, WOOD, 4))
    for q in SAILS: sail(n, **{**q, 'ribs': 3}, fine=(3, 1), wood=False)
    for s in (1, -1): put(n, 'glow', turn([(0, -.9), (.46, -.45), (0, 0)], (s * 1.75, 2.8, STERN + .8), hexc('#F7BC58'), 5)); put(n, 'glow', turn([(0, -.7), (.34, -.3), (0, 0)], (s * 2.6, 1.6, -3), hexc('#F7BC58'), 4)); put(n, 'glow', turn([(0, -.7), (.34, -.3), (0, 0)], (s * 2.8, 1.6, 2), hexc('#F7BC58'), 4))
    put(n, 'glow', turn([(0, -.8), (.34, -.4), (0, 0)], (0, 7.2, 4.0), hexc('#F7BC58'), 4)); put(n, 'glow', turn([(0, -.8), (.34, -.4), (0, 0)], (0, 8.6, -8.4), hexc('#F7BC58'), 4))
# ------------------------------------------------------------------ the quay: planks, posts with rope at the ends, two lamps; the gangway rises to the deck
QUAY = (-2.2, 5.0, -1.5, 1.5); RUN, RISE = 2.35, .90             # ship.js has the same: from x to x, from z to z; the gangway: how far, how high
def quay():
    n = 'ship_quay'; x0, x1, z0, z1 = QUAY; r = np.random.default_rng(6); N = 18
    for i in range(N): a = x0 + (x1 - x0) * i / N; put(n, 'wood', box((a + .015, -.13, z0 + r.uniform(-.09, .05)), (a + (x1 - x0) / N - .015, r.uniform(-.012, .012), z1 + r.uniform(-.03, .06)), PALE * r.uniform(.84, 1.08)))
    for z in (z0 + .35, z1 - .3): put(n, 'wood', box((x0, -.36, z - .1), (x1, -.12, z + .1), DARK))
    for x in (x0 + .15, 1.2, x1 - .15): q = np.array([(x, .02, z1 - .25), (x, -1.6, z1 - .5), (x, -3.6, z0 - .8)]); put(n, 'wood', tube(q, [.14, .13, .10], DARK, 7), uv=grain(q, 7))
    for x in (x0 + .12, x1 - .12):                                                                # posts with a rope: only where there is no way
        ps = [(x, z1 - .12), (x, 0.25)]
        for px, pz in ps: put(n, 'wood', stick((px, -.5, pz), (px, .95, pz), .095, DARK, 7)); put(n, 'paint', turn([(.13, 0), (.15, .07), (0, .20)], (px, .95, pz), GOLD, 7))
        (a, b), (c, d) = ps; put(n, 'paint', tube(np.array([(a + (c - a) * u, .78 - .16 * math.sin(PI * u), b + (d - b) * u) for u in np.linspace(0, 1, 6)]), .032, hexc('#D8B888'), 4))
    for xa, xb in ((x0 + .12, -1.05), (1.05, 3.0), (3.0, x1 - .12)):
        put(n, 'paint', tube(np.array([(xa + (xb - xa) * u, .78 - .14 * math.sin(PI * u), z1 - .12) for u in np.linspace(0, 1, 6)]), .032, hexc('#D8B888'), 4))
    for x in (-1.05, 1.05, 3.0): put(n, 'wood', stick((x, -.5, z1 - .12), (x, .95, z1 - .12), .095, DARK, 7)); put(n, 'paint', turn([(.13, 0), (.15, .07), (0, .20)], (x, .95, z1 - .12), GOLD, 7))
    for x in (-1.05, 1.05): s = np.sign(x); put(n, 'wood', tube(spline([(x, .9, z1 - .12), (x, 2.3, z1 - .12), (x + s * .25, 2.75, z1 - .12), (x + s * .62, 2.72, z1 - .12)], 8), .06, DARK, 6)); lamp(n, .27, .56, (x + s * .60, 2.70, z1 - .12), 10, 9); put(n, 'paint', turn([(.33, 0), (.2, .11), (0, .22)], (x + s * .60, 2.70, z1 - .12), TEAL, 8))
    k = 9
    for i in range(k): u0, u1 = i / k, (i + .9) / k; zc = z1 + RUN * (u0 + u1) / 2; yc = RISE * (u0 + u1) / 2; X, Nn, C, T = box((-.86, -.045, -RUN / k * .47), (.86, .045, RUN / k * .47), PALE * r.uniform(.88, 1.06)); q = math.atan2(RISE, RUN); R = np.array([[1, 0, 0], [0, math.cos(q), math.sin(q)], [0, -math.sin(q), math.cos(q)]]); put(n, 'wood', (X @ R.T + A(0, yc - .03, zc), Nn @ R.T, C, T))
    for s in (1, -1): put(n, 'wood', stick((s * .78, -.13, z1 - .1), (s * .78, RISE - .12, z1 + RUN + .1), .07, DARK, 5)); put(n, 'paint', tube(np.array([(s * .98, .80 + RISE * u - .15 * math.sin(PI * u), z1 - .1 + (RUN + .05) * u) for u in np.linspace(0, 1, 7)]), .032, hexc('#D8B888'), 4))
def gate():
    """over the way to the quay: two posts, a curved roof beam and a board for the picture; origin on the ground, the face to +z (who comes sees it)"""
    n = 'ship_gate'
    for s in (1, -1):
        put(n, 'paint', tube(np.array([(s * 1.75, -.4, 0), (s * 1.75, 1.8, 0), (s * 1.70, 3.7, 0)]), [.17, .155, .13], RED, 9)); put(n, 'paint', turn([(.27, 0), (.29, .22), (.20, .34), (.17, .36)], (s * 1.75, 0, 0), hexc('#8E8A86'), 9)); put(n, 'paint', stick((s * 1.72, 2.95, 0), (s * 1.05, 3.45, 0), .06, DARK, 5)); lamp(n, .24, .50, (s * 2.35, 3.36, 0), 9, 9); put(n, 'paint', stick((s * 1.7, 3.45, 0), (s * 2.42, 3.45, 0), .055, DARK, 5))
    put(n, 'paint', box((-1.95, 2.74, -.07), (1.95, 2.90, .07), DARK)); put(n, 'wood', box((-1.36, 2.92, -.05), (1.36, 3.72, .05), PALE * .8))
    P = np.array([[A(x, 3.80 + .34 * abs(x / 2.7) ** 2.4 + d, z) for d, z in ((0, .30), (.17, .24), (.30, 0), (.17, -.24), (0, -.30), (-.02, 0), (0, .30))] for x in np.linspace(-2.7, 2.7, 15)]); put(n, 'paint', net2(P, TEAL, to=P.mean(1, keepdims=True).repeat(7, 1)))
    for s in (1, -1): put(n, 'paint', turn([(0, -.16), (.17, -.05), (.17, .06), (0, .2)], (s * 2.72, 4.24, 0), GOLD, 7))
def posts():
    """what carries the painted boards; the pictures themselves are drawn in the browser (two languages). Origin on the ground, the face to +z"""
    n = 'ship_post'; q = np.array([(0, -.4, 0), (0, 1.3, 0), (0, 2.55, 0)]); put(n, 'wood', tube(q, [.10, .09, .08], DARK, 7), uv=grain(q, 7)); put(n, 'paint', turn([(.13, 0), (.16, .08), (.05, .20), (0, .30)], (0, 2.52, 0), GOLD, 8)); put(n, 'paint', turn([(.24, -.05), (.22, .12), (.13, .2)], (0, 0, 0), hexc('#8E8A86'), 8))   # a signpost: boards from the browser at 1.95
    n = 'ship_plate'; put(n, 'wood', stick((0, -.12, 0), (0, 1.0, 0), .06, DARK, 6)); put(n, 'wood', box((-.50, .86, -.045), (.50, 1.72, .025), DARK)); P = np.array([[A(x, 1.74 + .10 * abs(x / .62) ** 2 + d, z) for d, z in ((0, .13), (.09, .10), (.14, 0), (.09, -.10), (0, -.13), (0, .13))] for x in np.linspace(-.62, .62, 7)]); put(n, 'paint', net2(P, TEAL, to=P.mean(1, keepdims=True).repeat(6, 1)))
# ------------------------------------------------------------------ soft shade where things meet
def shade(names, rays=20, reach=3.0):
    import bpy; from mathutils.bvhtree import BVHTree
    r = np.random.default_rng(3); D = unit(r.normal(size=(rays, 3)))
    for n in names:
        o = OUT[n]; V = np.concatenate([o[k][0] for k in o]); of = np.cumsum([0] + [len(o[k][0]) for k in o]); T = np.concatenate([o[k][4] + of[i] for i, k in enumerate(o)]); tree = BVHTree.FromPolygons(V.tolist(), T.tolist()); seen = {}
        for k in o:
            if k in ('glow', 'sail'): continue
            P, N, U, C, _ = o[k]; f = np.ones(len(P))
            for i in range(len(P)):
                key = (*np.round(P[i], 2), *np.round(N[i], 1)); a = seen.get(key)
                if a is None:
                    d = D * np.sign(D @ N[i])[:, None]; w = d @ N[i]; p = P[i] + N[i] * .03; s = 0
                    for j in range(rays):
                        h = tree.ray_cast(p.tolist(), d[j].tolist(), reach)[3]; s += w[j] * (1 if h is None else min(1, h / reach) ** .7)
                    a = seen[key] = s / w.sum()
                f[i] = a
            C *= mix(A(.50, .44, .52), A(1, 1, 1), np.clip(f, 0, 1)[:, None] ** 1.0)
# ------------------------------------------------------------------ the two pictures
def paint(folder):
    from PIL import Image, ImageDraw, ImageFilter
    r = np.random.default_rng(5); S = 256; im = np.ones((S, S, 3)); yy, xx = np.mgrid[0:S, 0:S]                                                        # planks: four to a picture, they go along u; it repeats
    for i in range(4):
        a, b = i * 64, i * 64 + 64; t = r.uniform(.93, 1.03); g = np.zeros((64, S))
        for k in range(26): y = r.uniform(3, 61); am = r.uniform(.2, .8); f = r.integers(1, 4); ph = r.uniform(0, TAU); L = y + 2.2 * np.sin(xx[0] / S * TAU * f + ph); g -= am * np.exp(-((np.arange(64)[:, None] - L[None]) / r.uniform(.5, 1.3)) ** 2) * (.55 + .45 * np.sin(xx[0] / S * TAU * r.integers(1, 3) + ph))[None]
        im[a:b] *= (t + .075 * g)[..., None]; im[a:a + 3] *= A(.62, .55, .55); im[a + 3:a + 6] *= 1.06; s = r.integers(0, S); im[a:b, s:s + 3] *= A(.66, .6, .6)
        for d in (6, S - 10): q = (s + d) % S; [im.__setitem__((slice(a + yq, a + yq + 4), slice(q, q + 4)), im[a + yq:a + yq + 4, q:q + 4] * .6) for yq in (12, 48)]
    save(Image.fromarray((np.clip(im, 0, 1) * 250).astype('u1')), folder, 'ship_wood', 62)
    Z, W = 3, 1024; c = lambda s: tuple(int(v * 255) for v in hexc(s)); big = Image.new('RGB', (W * Z, W * Z), c('#FFF1D4')); d = ImageDraw.Draw(big)
    def region(n): x, y, x1, y1 = [v * W * Z for v in AREA[n]]; return x, y, x1 - x, y1 - y
    def wash(n, top, low, edge):
        x, y, w, h = [int(v) for v in region(n)]; t = np.linspace(0, 1, h)[:, None, None]; g = mix(hexc(top), hexc(low), sm(.25, 1.0, t)) * np.ones((h, w, 3)); rr = np.random.default_rng(len(n)); 
        for _ in range(60): cx, cy, q = rr.uniform(0, w), rr.uniform(0, h), rr.uniform(.05, .22) * w; Y, X = np.ogrid[0:h, 0:w]; g += (rr.uniform(-.022, .022) * np.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / q ** 2))[..., None]
        big.paste(Image.fromarray((np.clip(g, 0, 1) * 255).astype('u1')), (x, y)); e = int(w * .035) if w < h else int(h * .035); d.rectangle((x, y, x + w - 1, y + h - 1), outline=c(edge), width=e); d.rectangle((x + e * 1.5, y + e * 1.5, x + w - e * 1.5, y + h - e * 1.5), outline=c('#F0B84C'), width=max(3, e // 4))
    def cloud(cx, cy, s, col, line, flip=1):                                                                                                                # our own cloud: three curls on a long foot
        for ox, oy, q in ((-1.05, .10, .46), (0, -.22, .66), (1.0, .06, .50)): d.ellipse((cx + (ox * flip - q) * s, cy + (oy - q) * s, cx + (ox * flip + q) * s, cy + (oy + q) * s), fill=col)
        d.rounded_rectangle((cx - 1.9 * s, cy + .12 * s, cx + 1.9 * s, cy + .56 * s), .22 * s, fill=col); d.rounded_rectangle((cx - (2.6 if flip > 0 else 1.0) * s, cy + .40 * s, cx + (1.0 if flip > 0 else 2.6) * s, cy + .70 * s), .15 * s, fill=col)
        for ox, oy, q in ((-1.05, .10, .30), (0, -.22, .45), (1.0, .06, .33)): p = [(cx + (ox * flip + q * (1 - a / 7.5) * math.cos(a) * flip) * s, cy + (oy - q * (1 - a / 7.5) * math.sin(a)) * s) for a in np.linspace(-.5, 5.6, 40)]; d.line(p, fill=line, width=max(3, int(s * .085)), joint='curve')
    def crane(cx, cy, s, f=1):                                                                                                                              # a flying crane, wings up, neck stretched out
        P = lambda l: [(cx + x * s * f, cy + y * s) for x, y in l]; curve = lambda l, n=40: [(cx + x * s * f, cy + y * s) for x, y, _ in spline([(a, b, 0) for a, b in l], n)]; W_, K = c('#FFFDF6'), c('#2B4A58')
        for w in ([(-.1, .05), (.10, -.55), (.62, -1.35), (1.25, -1.75), (1.05, -1.15), (.75, -.55), (.45, -.02)], [(-.25, .02), (-.55, -.65), (-.75, -1.45), (-.60, -2.05), (-.20, -1.40), (.10, -.70), (.22, -.05)]): d.polygon(curve(w), fill=W_)
        for a, b in (((1.25, -1.75), (.80, -.95)), ((1.12, -1.35), (.68, -.70)), ((.98, -.98), (.55, -.42)), ((-.60, -2.05), (-.45, -1.15)), ((-.36, -1.72), (-.22, -.95)), ((-.14, -1.25), (-.02, -.68))): d.line(P([a, b]), fill=K, width=int(s * .10))
        d.polygon(curve([(-.95, .30), (-.45, .06), (.25, -.02), (.85, .08), (.45, .30), (-.25, .38)]), fill=W_); d.polygon(P([(-.75, .16), (-1.35, .30), (-1.25, .48), (-.55, .36)]), fill=K); d.line(curve([(.70, .08), (1.15, .02), (1.55, -.22), (1.95, -.30)]), fill=W_, width=int(s * .15), joint='curve'); d.line(curve([(1.05, .04), (1.35, -.10), (1.65, -.25)]), fill=K, width=int(s * .13), joint='curve'); d.ellipse((cx + (1.95 * f - .13) * s, cy - .43 * s, cx + (1.95 * f + .13) * s, cy - .17 * s), fill=W_); d.chord((cx + (1.95 * f - .13) * s, cy - .45 * s, cx + (1.95 * f + .12) * s, cy - .22 * s), 180, 360, fill=c('#D8432F')); d.polygon(P([(2.05, -.36), (2.55, -.24), (2.05, -.24)]), fill=c('#E8A53C')); d.line(P([(-.70, .30), (-1.75, .62)]), fill=K, width=int(s * .05)); d.line(P([(-.62, .34), (-1.68, .74)]), fill=K, width=int(s * .05))
    def sun(cx, cy, q): d.ellipse((cx - q * 1.13, cy - q * 1.13, cx + q * 1.13, cy + q * 1.13), fill=c('#FBD58A')); d.ellipse((cx - q, cy - q, cx + q, cy + q), fill=c('#EF6B4C')); d.ellipse((cx - q * .86, cy - q * .9, cx + q * .7, cy + q * .7), fill=c('#F4805C'))
    def hills(n, y0, cols):
        x, y, w, h = region(n); rr = np.random.default_rng(9)
        for i, k in enumerate(cols): q = np.linspace(0, 1, 60); yy = y + h * (y0 + i * .07 - .035 * np.sin(q * (6 + i) + i * 2) - .025 * np.sin(q * 13 + i)); d.polygon([(x, y + h)] + [(x + w * a, b) for a, b in zip(q, yy)] + [(x + w, y + h)], fill=c(k))
    for n, top, low in (('main', '#FFF4DC', '#F6B08A'), ('fore', '#FFF2D8', '#F3A07E'), ('mizzen', '#F6E9CC', '#8FC8BE'), ('wing', '#FFFBEE', '#F2997A')):
        x, y, w, h = region(n); x, y = int(x), int(y); t = np.linspace(0, 1, int(h))[:, None, None]; big.paste(Image.fromarray((np.clip(mix(hexc(top), hexc(low), sm(.2, 1.0, t)) * np.ones((int(h), int(w), 3)), 0, 1) * 255).astype('u1')), (x, y))
    x, y, w, h = region('main'); sun(x + w * .60, y + h * .30, w * .25); hills('main', .80, ('#EE8C6C', '#DE6D55', '#B9493F')); T, L = c('#5DB3AA'), c('#FFF4DC'); cloud(x + w * .30, y + h * .43, w * .12, L, c('#E58A68')); cloud(x + w * .76, y + h * .52, w * .10, T, L, -1); crane(x + w * .42, y + h * .64, w * .165); cloud(x + w * .28, y + h * .83, w * .12, c('#3E9C96'), L); cloud(x + w * .74, y + h * .90, w * .13, T, L, -1); cloud(x + w * .26, y + h * .13, w * .07, c('#F7C6A4'), L)
    x, y, w, h = region('fore'); sun(x + w * .42, y + h * .28, w * .17); hills('fore', .84, ('#E77C60', '#C2503F')); cloud(x + w * .62, y + h * .38, w * .13, L, c('#E58A68'), -1); crane(x + w * .50, y + h * .63, w * .15, -1); cloud(x + w * .34, y + h * .84, w * .15, T, L); cloud(x + w * .74, y + h * .90, w * .12, c('#3E9C96'), L, -1)
    x, y, w, h = region('mizzen'); sun(x + w * .5, y + h * .36, w * .20); cloud(x + w * .46, y + h * .58, w * .17, L, c('#3E9C96')); cloud(x + w * .58, y + h * .82, w * .18, c('#3E9C96'), L, -1)
    x, y, w, h = region('wing'); m = 14                                                                                                                      # feathers: white, a teal band, dark tips
    for j, (y0, y1, a, b) in enumerate(((.0, .46, '#2F5D6B', '#234653'), (.34, .70, '#5DB3AA', '#4AA097'), (.60, 1.0, '#FFFBEE', '#F3E6CB'))):
        for i in range(m): x0 = x + w * (i / m); d.polygon([(x0, y + h), (x0, y + h * (y0 + .07)), (x0 + w / m * .5, y + h * (y0 + .012)), (x0 + w / m, y + h * (y0 + .07)), (x0 + w / m, y + h)], fill=c(a if i % 2 else b))
    d.rectangle((x, y + h * .955, x + w, y + h), fill=c('#F0B84C'))
    for n, ribs in (('main', 7), ('fore', 5), ('mizzen', 4)):                                                                                                 # the seams at the ribs, the hem
        x, y, w, h = region(n); e = w * .030; [d.line((x, y + h * i / ribs, x + w, y + h * i / ribs), fill=c('#C9875E'), width=5) for i in range(1, ribs)]; d.rectangle((x, y, x + w - 1, y + h - 1), outline=c('#C9503E'), width=int(e)); d.rectangle((x + e, y + e, x + w - e, y + h - e), outline=c('#F0B84C'), width=max(4, int(e / 3)))
    im = np.asarray(big.resize((W, W), Image.LANCZOS)).astype(float); im *= (1 + .02 * np.random.default_rng(2).normal(size=(W // 4, W // 4)).repeat(4, 0).repeat(4, 1))[..., None]; save(Image.fromarray(np.clip(im, 0, 255).astype('u1')).filter(ImageFilter.UnsharpMask(1.2, 40)), folder, 'ship_sail', 66)
def save(im, folder, n, q):
    from PIL import Image
    for f, k in ((n, 1), (n + '_s', 2)): (im if k == 1 else im.resize((im.width // k, im.height // k), Image.LANCZOS)).save(f'{folder}/{f}.webp', 'WEBP', quality=q, method=6); print(f, os.path.getsize(f'{folder}/{f}.webp') // 1000, 'kB')
def write(dst):
    import garden as G
    for n, o in OUT.items():
        for k, v in o.items(): assert v[2][:, 1].max() < 7.8 and v[2][:, 0].max() < 15.6 and v[2].min() > -7, (n, k, v[2].min(0), v[2].max(0))
    items = [(n, {k: tuple(v) for k, v in o.items()}) for n, o in OUT.items()]; g = gzip.compress(G.glb(items, {}), 9, mtime=0); open(dst, 'wb').write(g); print(dst, len(g) // 1000, 'kB', {n: {k: len(v[4]) for k, v in o.items()} for n, o in OUT.items()})
if __name__ == '__main__':
    dst = [a for a in sys.argv[1:] if not a.startswith('--')][0]
    if '--tex' in sys.argv: paint(dst)
    ship(); sails(); wing(); wheel(); far(); quay(); gate(); posts()
    if not FAST: shade(('ship', 'ship_quay', 'ship_gate', 'ship_plate', 'ship_wheel'))
    write(f'{dst}/ship.pack')
