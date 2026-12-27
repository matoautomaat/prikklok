# Closed eyes for a painted face, out of her own skin: python3 art/sky/tales_lids.py [who ...]  ->  web/sky/assets/tales/lid_<who>.webp (256 x 96: her left eye, her right eye)
# Nothing in the picture or the shape of the princess is touched. The face is looked at from in front, the skin round the eye is grown over it, and a line of lashes
# in the colour of her own is painted where the edges meet. The game lays it in an empty corner of her picture (web/sky/echo/tales/smile.js), and only the lids look there.
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', '..', 'web', 'sky'); W, H, PAD = 128, 96, .06
# a lid that is fuller than the first one, for eyes with long corners: half its width, its upper and lower edge, in half sizes of the first lid (tales_lids.mjs has the same three and makes its shape);
# and for each eye the line under the brow (height in the middle, slope): over it nothing is painted
FULL = dict(shuo=(1.10, 1.20, 1.18), una=(1.10, 1.20, 1.18), sable=(1.08, 1.20, 1.18)); BROW = dict(shuo=((1.40, .625), (1.04, 0)), una=((1.29, .68), (1.06, 0)), sable=((1.40, 0), (1.40, 0)))
READ = """import fs from 'node:fs';import zlib from 'node:zlib';const {read}=await import(process.argv[1]+'/echo/folk_draw.js');let b=fs.readFileSync(process.argv[1]+'/assets/tales_'+process.argv[2]+'.pack');if(b[0]===31)b=zlib.gunzipSync(b);
const {parts,extras}=read(new Uint8Array(b)),p=parts[process.argv[2]],a=x=>Array.from(x);process.stdout.write(JSON.stringify({B:extras.bones.human.map(b=>b[0]),P:a(p.P),U:a(p.U),J:a(p.J),I:a(p.I)}))"""
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def one(who):
    d = json.loads(subprocess.run(['node', '--input-type=module', '-e', READ, os.path.abspath(WEB), who], stdout=subprocess.PIPE, check=True).stdout); P = np.array(d['P']).reshape(-1, 3); U = np.array(d['U']).reshape(-1, 2) / 65535; J = np.array(d['J']).reshape(-1, 4)[:, 0]; I = np.array(d['I']).reshape(-1, 3)
    im = np.asarray(Image.open(f'{WEB}/assets/tales_{who}.webp').convert('RGB'), float); lid = J == d['B'].index('eyes'); mid = P[lid, 0].mean(); F = I[~lid[I].any(1) & (J[I[:, 0]] == d['B'].index('head'))]; out = np.zeros((H, 2 * W, 3))
    for k in (0, 1):
        q = P[lid & ((P[:, 0] > mid) == (k == 0))]; lo, hi = q.min(0), q.max(0); cx, hx = (lo + hi) / 2, (hi - lo) / 2; full_ = FULL.get(who); lo_, hi_ = (cx + hx * A(-full_[0], -full_[2], 0), cx + hx * A(full_[0], full_[1], 0)) if full_ else (lo, hi); g = (hi_ - lo_) * PAD; M = 40; px = (hi_[0] - lo_[0] + 2 * g[0]) / W; py = (hi_[1] - lo_[1] + 2 * g[1]) / H # a wide border round it, to see the skin
        X = lo_[0] - g[0] + (np.arange(W + 2 * M) - M + .5) * px; Y = hi_[1] + g[1] - (np.arange(H + 2 * M) - M + .5) * py; Z = np.full((len(Y), len(X)), -9.); C = np.zeros((len(Y), len(X), 3)); gx, gy = np.meshgrid(X, Y)
        for t in F:
            a, b, c = P[t]
            if max(a[0], b[0], c[0]) < X[0] or min(a[0], b[0], c[0]) > X[-1] or max(a[1], b[1], c[1]) < Y[-1] or min(a[1], b[1], c[1]) > Y[0] or min(a[2], b[2], c[2]) < q[:, 2].min() - .06: continue
            i0, i1 = np.searchsorted(X, [min(a[0], b[0], c[0]), max(a[0], b[0], c[0])]); j0, j1 = np.searchsorted(-Y, [-max(a[1], b[1], c[1]), -min(a[1], b[1], c[1])]); s = np.s_[max(0, j0 - 1):j1 + 1, max(0, i0 - 1):i1 + 1]; D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if D <= 1e-12: continue
            u = ((b[1] - c[1]) * (gx[s] - c[0]) + (c[0] - b[0]) * (gy[s] - c[1])) / D; v = ((c[1] - a[1]) * (gx[s] - c[0]) + (a[0] - c[0]) * (gy[s] - c[1])) / D; w = 1 - u - v; z = u * a[2] + v * b[2] + w * c[2]; ok = (u > -.01) & (v > -.01) & (w > -.01) & (z > Z[s])
            if not ok.any(): continue
            uv = u[..., None] * U[t[0]] + v[..., None] * U[t[1]] + w[..., None] * U[t[2]]; n = np.stack([nd.map_coordinates(im[..., j], [uv[..., 1] * im.shape[0] - .5, uv[..., 0] * im.shape[1] - .5], order=1, mode='nearest') for j in range(3)], -1); C[s][ok] = n[ok]; Z[s] = np.where(ok, z, Z[s])
        ex = (gx - (lo[0] + hi[0]) / 2) / ((hi[0] - lo[0]) / 2); ey = (gy - (lo[1] + hi[1]) / 2) / ((hi[1] - lo[1]) / 2); r = np.hypot(ex, ey)
        ring = (r > 1.0) & (r < 1.9) & (Z > -9) & (ey < 1.5); L = C @ [.3, .59, .11]; tone = np.median(C[ring & (L > np.percentile(L[ring], 45))], 0); skin = ring & (np.abs(C - tone).max(-1) < 34) # skin: near her own tone, no lash, brow or hair
        skin = nd.binary_erosion(skin, iterations=1); near = np.zeros_like(C); full = np.zeros(C.shape[:2])
        for s in (4, 8, 16, 32): # first what is close, then further
            w = nd.gaussian_filter(skin.astype(float), s); c = np.stack([nd.gaussian_filter(C[..., j] * skin, s) for j in range(3)], -1) / (w[..., None] + 1e-6); a = (1 - full) * step(.02, .16, w); near += c * a[..., None]; full += a
        S = (near + tone * (1e-4)) / (full[..., None] + 1e-4); clean = nd.gaussian_filter(skin.astype(float), 1.6); 
        if full_: # everything of the eye goes, corners and lashes too, and what lies round it stays as it is
            m, up = BROW[who][k]; own = step(1.12, .98, (np.abs(ex) ** 4 + np.abs(np.where(ey > 0, ey / full_[1], ey / full_[2] * 1.04)) ** 4) ** .25) * step(m, m - .10, ey - up * ex); clean = 1 - own
        S = S * (1 - clean[..., None]) + C * clean[..., None]
        dark = C[(r < 1.05) & (L < np.percentile(L[r < 1.05], 8))].mean(0); fine = lambda y, th: np.exp(-(y / th) ** 2)
        S = S * (1 - .10 * np.clip(1 - r, 0, 1)[..., None] ** .6 * A(.7, 1.0, .9)); inside = step(1.02, .86, np.abs(ex))
        crease = fine(ey - (.62 - .30 * ex ** 2), .055) * inside * .22; S = S * (1 - crease[..., None]) + (tone * .55 + dark * .45) * crease[..., None]
        out_ = ex * (1 if k == 0 else -1); y0 = -.62 + .46 * np.abs(ex) ** 2.2 + .06 * out_; th = .085 * (1 - .75 * np.abs(ex) ** 3) * (1 + .35 * out_); line = np.exp(-np.maximum(np.abs(ey - y0) / th, 0) ** 3) * inside
        for e, l in ((.42, .16), (.60, .20), (.77, .22)): t = np.clip((y0 - ey) / l, 0, 1); line = np.maximum(line, np.exp(-((out_ - e - t * .10) / .022) ** 2) * step(1.0, .55, t) * (ey < y0) * .8)
        S = S * (1 - .92 * line[..., None]) + dark * .92 * line[..., None]; out[:, k * W:k * W + W] = S[M:-M, M:-M]
    f = f'{WEB}/assets/tales/lid_{who}.webp'; Image.fromarray(np.clip(out + .5, 0, 255).astype('u1')).save(f, quality=94, method=6); print(f, os.path.getsize(f), 'bytes')
A = lambda *v: np.array(v, float)
if __name__ == '__main__':
    for w in sys.argv[1:] or ('shuo', 'una', 'sable'): one(w)
