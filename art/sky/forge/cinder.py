"""The ground of the long road to Ashyoke: ash, cinder and cracks that glow in places. One picture that repeats every 9 m.
   python cinder.py  ->  web/sky/assets/peak/cinder.webp (512 square). What is redder than blue glows in the game (echo/peak_ground.js)."""
import os, numpy as np
from PIL import Image
N = 512; HERE = os.path.dirname(os.path.abspath(__file__)); r = np.random.default_rng(41)
V, U = np.meshgrid((np.arange(N)+.5)/N, (np.arange(N)+.5)/N, indexing='ij')
soft = lambda t: t*t*(3-2*t)
def noise(f, u=U, v=V):                                                  # repeats, 0..1
    g = r.random((f, f)); x, y = u*f % f, v*f % f; i, j = x.astype(int) % f, y.astype(int) % f; a, b = soft(x-np.floor(x)), soft(y-np.floor(y)); k, l = (i+1) % f, (j+1) % f
    return (g[j, i]*(1-a)+g[j, k]*a)*(1-b)+(g[l, i]*(1-a)+g[l, k]*a)*b
def cells(f, u, v):                                                      # distance to the edge between two cells, repeats
    p = r.random((f, f, 2))*.8+.1; tone = r.random((f, f)); x, y = u*f, v*f; i, j = np.floor(x).astype(int), np.floor(y).astype(int); d1 = np.full(x.shape, 9.); d2 = d1.copy(); t = np.zeros(x.shape)
    for a in range(-2, 3):
        for b in range(-2, 3):
            q = p[(j+b) % f, (i+a) % f]; d = np.hypot(i+a+q[..., 0]-x, j+b+q[..., 1]-y); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); t = np.where(near, tone[(j+b) % f, (i+a) % f], t); d1 = np.where(near, d, d1)
    return d2-d1, t
wu, wv = U+.035*(noise(9)-.5)+.012*(noise(26)-.5), V+.035*(noise(9)-.5)+.012*(noise(26)-.5)
big, tone = cells(5, wu, wv); small, grit = cells(21, wu, wv)
ash = .55*noise(4)+.3*noise(11)+.15*noise(37); grain = r.random((N, N))
g = .66+.20*(tone-.5)+.30*(ash-.5)+.10*(grit-.5)+.07*(grain-.5)
g -= .17*np.exp(-(small/.05)**2)*np.clip(noise(6)*2.2-.6, 0, 1)            # hair cracks, in places
g += .10*np.clip((.22-big)/.22, 0, 1)*np.clip((big-.06)/.05, 0, 1)         # the lip of a crack catches light
edge = np.exp(-(big/.040)**2); g = g*(1-.72*np.exp(-(big/.055)**2))
hot = edge*np.clip(noise(3)*2.6-1.05, 0, 1)*(.65+.35*noise(30)); core = np.clip(hot*1.5-.6, 0, 1)
C = np.stack([g*1.02, g*.985, g*1.0], -1); fire = np.stack([.95+.05*core, .30+.42*core, .06+.12*core], -1); h = np.clip(hot, 0, 1)[..., None]; C = C*(1-h)+fire*h
P = Image.fromarray((np.clip(C, 0, 1)*255).astype('uint8')); P.save(os.path.join(HERE, '../../../web/sky/assets/peak/cinder.webp'), quality=78, method=6)
print('cinder.webp', os.path.getsize(os.path.join(HERE, '../../../web/sky/assets/peak/cinder.webp')))
