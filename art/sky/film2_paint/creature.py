# Film 2, painted: animals. A body is built of soft round pieces that flow into each other (a field of distances); on its skin lie thousands of brush marks that follow the hair. Import it after kit.start.
#   c = Creature(); c.limb([(x, y, z, r), ...], tag) ...; layer = c.paint(n, size, colour(P, N, tag) -> (n, 3))
from kit import *
class Creature:
    def __init__(s, soft=.03): s.a, s.b, s.ra, s.rb, s.t, s.k = [], [], [], [], [], soft
    def limb(s, pts, tag=0, flat=None):  # a row of balls (place and half size) with skin drawn over them
        for p, q in zip(pts, pts[1:]): s.a.append(p[:3]); s.b.append(q[:3]); s.ra.append(p[3]); s.rb.append(q[3]); s.t.append(tag)
        return s
    def field(s, P, tags=False):
        A, B, ra, rb = (np.asarray(v, np.float64) for v in (s.a, s.b, s.ra, s.rb)); d = np.empty((len(P), len(A)))
        for i in range(len(A)): v = B[i] - A[i]; w = P - A[i]; h = np.clip(w @ v / max(v @ v, 1e-9), 0, 1); d[:, i] = np.linalg.norm(w - h[:, None] * v, axis=1) - (ra[i] + (rb[i] - ra[i]) * h)
        k = np.minimum(s.k, np.minimum(ra, rb) * .9 + .002); m = d.min(1); e = np.exp(-np.clip((d - m[:, None]) / k, 0, 40)); f = m - (np.log(e.sum(1)) * (e * k).sum(1) / e.sum(1)); return (f, np.asarray(s.t)[d.argmin(1)]) if tags else f
    def skin(s, n, like=None):  # places on the skin, the way it faces, and which piece
        A, B, ra, rb = (np.asarray(v, np.float64) for v in (s.a, s.b, s.ra, s.rb)); L = (np.linalg.norm(B - A, axis=1) + ra + rb) * (ra + rb) if like is None else like; i = G.choice(len(A), n, p=L / L.sum()); h = G.random((n, 1)); D = G.normal(size=(n, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; P = A[i] + (B[i] - A[i]) * h + D * (ra[i] + (rb[i] - ra[i]) * h[:, 0])[:, None] * 1.02
        def grad(P): e = 1e-4; g = np.stack([s.field(P + np.eye(3)[j] * e) - s.field(P - np.eye(3)[j] * e) for j in range(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]
        for _ in range(4): P = P - grad(P) * s.field(P)[:, None]
        return P, grad(P), s.field(P, True)[1]
    def weigh(s): A, B, ra, rb = (np.asarray(v, np.float64) for v in (s.a, s.b, s.ra, s.rb)); return (np.linalg.norm(B - A, axis=1) + ra + rb) * (ra + rb)  # how many marks go to which piece. An animal that moves: take this once, of its rest, and give it to paint as `like`, else marks jump
    def paint(s, n, size, colour, flow=(1, -.25, 0), long=2.2, im=None, brush='dab', like=None, move=None):
        l = canvas() if im is None else im; P, N, t = s.skin(n, like); R_ = P;  # move: P, N -> P, N; the whole animal moves as one, the colours are chosen as it sat
        if move is not None: P, N = move(P, N)
        E = EYE0 - P; E /= np.linalg.norm(E, axis=1)[:, None]; front = (N * E).sum(1) > -.05; F = np.broadcast_to(np.asarray(flow(R_, t) if callable(flow) else flow, float), P.shape); F = F if move is None else move(R_ + F, N)[0] - P; F = F - N * (F * N).sum(1)[:, None]; F = F + G.normal(0, .12, F.shape); x, y, _ = see(P); x2, y2, _ = see(P + F / np.maximum(np.linalg.norm(F, axis=1), 1e-6)[:, None] * .01); an = np.arctan2(y2 - y, x2 - x); c = colour(R_, N, t); sz = size(P, t) if callable(size) else np.full(n, size); sz = sz * G.uniform(.7, 1.25, n)
        br.lay(l, marks(P[front], sz[front], c[front], brush, an[front], long, 1, .8)); return l
def twotone(P, N, dark, mid, light, rim, sd=None, wob=.06, thin=.48, turn=(.05, .42)):  # shade, middle, light and the burning edge of a low sun behind it
    d = unit(SUN if sd is None else sd); E = EYE0 - P; E /= np.linalg.norm(E, axis=1)[:, None]; nv = (N * E).sum(1); s = N @ unit(d * [2.4, 1, .55] + np.array([0, .55, .10])) + G.normal(0, wob, len(P)); c = np.where((s > turn[0])[:, None], mid, dark); c = np.where((s > turn[1])[:, None], light, c); return np.where(((s > .10) & (nv < thin + G.normal(0, .05, len(P))))[:, None], rim, c)
