"""The last guest, shot 8: Magda's mouth, sculpted as heights and painted, the same way as eye.py. The smile that goes on past the corners, stitch by stitch in red thread, is worked out by last_eye.js
(it is a fold with thread over it, never a wound).
    python art/sky/last_guest/mouth.py [out folder] [preview.png]     -> mouth_skin.webp (colour), mouth_form.webp (which way the skin looks, how deep it lies)
Sizes as in eye.py: x -1.7 .. 1.7, y -1.0625 .. 1.0625. The line of the mouth is LINE(x), all the way to the ears."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../../web/sky/assets/rose'); W, H, UP = 1024, 640, 2; w, h = W*UP, H*UP
X, Y = np.meshgrid(np.linspace(-1.7, 1.7, w), np.linspace(1.0625, -1.0625, h)); r = np.random.default_rng(8); px = 3.4/w; ax = np.abs(X)
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); bump = lambda d, s: np.exp(-(d/s)**2)
def noise(size, seed, sx=1., sy=1.):
    n = np.random.default_rng(seed).standard_normal((h//2, w//2)); f = nd.gaussian_filter(n, (size*sy/px/2, size*sx/px/2)); return nd.zoom(f/f.std(), 2, order=1)[:h, :w]
LINE = lambda x: -.16+.34*np.abs(x)**1.7
MW = .56; d = Y-LINE(X); inn = np.clip(1-(ax/MW)**2, 0, 1); up = .135*inn**.8*(1-.22*bump(X, .07)); lo = .155*inn**.7
# ---- heights: a round face, cheeks lifted by the smile, the folds beside them, the lips, a small chin
Z = .55*np.exp(-((X/1.75)**2+((Y+.1)/1.7)**2)); Z += .24*bump(np.hypot(ax-1.02, (Y-.50)*.95), .50); Z += .30*bump(np.hypot(X*1.0, (Y-1.12)*1.15), .30)+.10*bump(np.hypot(ax-.27, Y-1.02), .13)
Z += .16*bump(np.hypot(X, (Y+.80)*1.2), .32); Z -= .07*bump(Y+.47, .10)*bump(X, .45); Z -= .022*bump(X, .07)*ss(.05, .30, Y)*ss(.75, .45, Y)
fold = ax-(.26+.38*np.clip(1.10-Y, 0, 2)**.75); Z += .060*np.tanh(fold/.055)*bump(fold, .26)*ss(-.42, -.05, Y)*ss(1.0, .62, Y)                       # from the nose past the mouth
fold2 = ax-(.80+.20*np.clip(.35-Y, 0, 2)); Z += .0*np.tanh(fold2/.045)*bump(fold2, .16)*ss(-.70, -.2, Y)*ss(.45, .1, Y)
U_, L_ = np.clip(d/np.maximum(up, 1e-3), 0, 1), np.clip(-d/np.maximum(lo, 1e-3), 0, 1); Z += .075*np.sin(np.pi*U_**.7)*(d > 0)*(ax < MW)*inn**.5+.095*np.sin(np.pi*L_**.62)*(d < 0)*(ax < MW)*inn**.5
Z -= .11*bump(d, .017)*ss(MW+.05, MW-.08, ax); Z -= .09*bump(np.hypot(ax-MW-.02, d), .045)                                                              # where the lips meet, the corners
wr = np.zeros((h, w))
def line(pts, depth, width, wob=.010, seed=0):
    p = np.array(pts, float); t = np.linspace(0, 1, 90); k = np.linspace(0, 1, len(p)); q = np.c_[np.interp(t, k, p[:, 0]), np.interp(t, k, p[:, 1])]; q = nd.gaussian_filter1d(q, 7, axis=0, mode='nearest'); q += nd.gaussian_filter1d(np.random.default_rng(seed).standard_normal((90, 2)), 4, axis=0)*wob
    a0, a1 = q.min(0)-.12, q.max(0)+.12; x0, x1 = np.clip(((np.array([a0[0], a1[0]])+1.7)/3.4*w).astype(int), 0, w); y0, y1 = np.clip(((1.0625-np.array([a1[1], a0[1]]))/2.125*h).astype(int), 0, h)
    if x1 <= x0 or y1 <= y0: return
    s = np.s_[y0:y1, x0:x1]; P = np.stack([X[s], Y[s]], -1); best = np.full(P.shape[:2], 9.); at = np.zeros(P.shape[:2])
    for i in range(89): a, b = q[i], q[i+1]; e = b-a; u = np.clip(((P-a) @ e)/max(e @ e, 1e-9), 0, 1); g = np.linalg.norm(P-a-u[..., None]*e, axis=-1); m = g < best; best[m] = g[m]; at[m] = (i+u[m])/89
    wr[s] = np.maximum(wr[s], depth*np.exp(-(best/width)**2)*np.sin(np.pi*np.clip(at*.94+.06, 0, 1))**.6)
for i, x in enumerate(np.linspace(-.46, .46, 19)): x += r.normal(0, .008); y = LINE(x)+.10*(1-(x/MW)**2); line([(x*1.0, y-.02), (x*1.05, y+.10), (x*1.13, y+r.uniform(.17, .30))], r.uniform(.25, .75), .0125, .006, i)       # the lines of a mouth that has kept something in for a hundred years
for i, x in enumerate(np.linspace(-.40, .40, 13)): x += r.normal(0, .01); y = LINE(x)-.15; line([(x, y+.03), (x*1.04, y-.06), (x*1.1, y-r.uniform(.12, .20))], r.uniform(.35, .7), .012, .006, 30+i)
for sgn in (-1, 1): # the lines a smile leaves: round the corners of the mouth, one behind the other, further and further apart
    for i, o in enumerate((.10, .19, .47, .62, .80, .98)): a0, a1 = (.62, -.55) if i < 2 else (.50-.05*i, -.95+.08*i); line([(sgn*(.56+o+.10*np.cos(a*1.4)-.05*i*(a < 0)*a*a), LINE(.56)+.02+(.36+.30*o)*np.sin(a)-.10*o) for a in np.linspace(a0, a1, 9)], [.95, .6, .8, .5, .55, .35][i]*r.uniform(.8, 1.1), .018, .016, 50+i+9*(sgn > 0))
    for i in range(3): line([(sgn*(.50-.05*i+.03*k), -.30-.07*k-.05*i) for k in range(5)], [.8, .5, .35][i], .017, .012, 90+i+9*(sgn > 0))
lips = np.where(d > 0, ss(1.02, .86, d/np.maximum(up, 1e-3)), ss(1.02, .86, -d/np.maximum(lo, 1e-3)))*ss(MW, MW-.06, ax); Z -= nd.gaussian_filter(.032*wr, 2.5); Z -= .012*lips*(np.abs(noise(.02, 15, .5, 4)) < .35)
Z += .0006*noise(.010, 1)+.0010*noise(.035, 2, 1, 1)+.007*noise(.14, 3); Z = nd.gaussian_filter(Z, 1.8)
gy, gx = np.gradient(Z, px); nx, ny = -gx, gy; k = 1/np.sqrt(1+nx**2+ny**2); nx, ny, nz = nx*k, ny*k, k
ao = np.clip(1+sum(a*(Z-nd.gaussian_filter(Z, s/px)) for a, s in ((3.2, .02), (2.0, .06), (1.0, .18))), .2, 1.15)
hexa = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.; lerp = lambda a, b, k: a+(b-a)*np.clip(k, 0, 1)[..., None]
C = np.ones((h, w, 3))*hexa('#f0cbb0'); C = lerp(C, hexa('#dfa58a'), .30+.14*noise(.16, 7)); C = lerp(C, hexa('#e88f7c'), .60*bump(np.hypot(ax-1.0, Y-.52), .42)); C = lerp(C, hexa('#d98a78'), .5*bump(np.hypot(X, Y-1.05), .30)); C = lerp(C, hexa('#b98a86'), .35*bump(np.hypot(X, Y+.42), .4))
C = lerp(C, hexa('#a85f50'), .55*wr); C = lerp(C, hexa('#6d3a34'), .55*np.clip(1-ao, 0, 1)); C = lerp(C, hexa('#b0494a'), .80*lips); C = lerp(C, hexa('#8a2f38'), .5*lips*bump(d, .05)); C = lerp(C, hexa('#3a1418'), .92*bump(d, .011)*ss(MW+.04, MW-.04, ax))
for x, y, s, a in [(1.22, -.35, .045, .4), (-.82, -.76, .055, .35), (-1.32, .22, .05, .35), (.72, -.86, .05, .4), (-.98, .12, .028, .45), (1.5, .3, .04, .4), (-.45, .52, .024, .4)]: C = lerp(C, hexa('#8a5538'), a*ss(1.2, .5, np.hypot(X-x, (Y-y)*1.2)/s+.25*noise(.02, 9)))
small = lambda q: q.reshape(H, UP, W, UP, -1).mean((1, 3)); byte = lambda q: (np.clip(q, 0, 1)*255+.5).astype(np.uint8); os.makedirs(OUT, exist_ok=True)
Image.fromarray(byte(small(C)), 'RGB').save(f'{OUT}/mouth_skin.webp', quality=84, method=6); Image.fromarray(byte(small(np.dstack([nx*.5+.5, ny*.5+.5, ao*.8]))), 'RGB').save(f'{OUT}/mouth_form.webp', quality=86, method=6); print([os.path.getsize(f'{OUT}/{n}.webp') for n in ('mouth_skin', 'mouth_form')])
if len(sys.argv) > 2: l = np.array([-.62, -.02, .62]); l /= np.linalg.norm(l); lit = np.clip(nx*l[0]+ny*l[1]+nz*l[2], 0, 1)**1.4*np.clip(ao, 0, 1); Image.fromarray(byte(small(C*(.10+1.05*lit[..., None])*np.array([1.1, .92, .75])))).save(sys.argv[2])
