"""The last guest, shot 4 and 11: the skin round Magda's eye, sculpted as heights and painted. Only numpy, scipy, Pillow. The eye itself (ball, iris, the pupil that becomes the eye of a needle)
is worked out by last_eye.js; here is only what does not move by itself: lids, folds, crow's feet, lashes.
    python art/sky/last_guest/eye.py [out folder]      -> eye_skin.webp (colour, and how much of it covers the ball) and eye_form.webp (which way the skin looks, how deep it lies)
Sizes: x -1.7 .. 1.7, y -1.0625 .. 1.0625 (up), 1 = half the width of the eye. The nose is on the left."""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../../web/sky/assets/rose'); W, H, UP = 1024, 640, 2; w, h = W*UP, H*UP
X, Y = np.meshgrid(np.linspace(-1.7, 1.7, w), np.linspace(1.0625, -1.0625, h)); r = np.random.default_rng(5); px = 3.4/w
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); mix = lambda a, b, k: a+(b-a)*k
def noise(size, seed, sx=1., sy=1.):
    n = np.random.default_rng(seed).standard_normal((h//2, w//2)); f = nd.gaussian_filter(n, (size*sy/px/2, size*sx/px/2)); return nd.zoom(f/f.std(), 2, order=1)[:h, :w]
bump = lambda d, s: np.exp(-(d/s)**2)
# ---- the opening: an almond, the outer corner hangs a little, the lid is heavy
def upper(x): u = np.clip((x+1)/2, 0, 1); return -.06*(1-u)-.10*u**2+.50*np.sin(np.pi*u**.86)**.80*(1-.18*u)
def lower(x): u = np.clip((x+1)/2, 0, 1); return -.06*(1-u)-.10*u**2-.30*np.sin(np.pi*u**1.12)**.92
xU, yU, yL = X, upper(X), lower(X); inside = np.minimum(yU-Y, Y-yL)*np.where(np.abs(X) < 1, 1, -1); inside = np.where(np.abs(X) < 1, np.minimum(yU-Y, Y-yL), -1)
mask = inside > 0; far = nd.distance_transform_edt(~mask)*px; deep = nd.distance_transform_edt(mask)*px; sd = nd.gaussian_filter(far-deep, 2.2) # sd > 0: skin
above = Y > (np.interp(X, [-1, 1], [-.06, -.10])+.0)
# ---- heights
Z = np.zeros((h, w)); R2 = X**2+(Y*1.05)**2; Z += .46*np.exp(-(R2/1.35)**1.5)                       # the ball under the lids
Z += .34*ss(.40, 1.25, Y+.10*X)*(1+.1*X)+.22*bump(Y+1.15, .42)*ss(-1.6, -.2, X)                                                  # brow above, cheek below
Z += .42*ss(-.95, -2.0, X)*(1-.3*ss(.3, 1, Y))-.10*bump(np.hypot(X+1.12, Y-.30), .26)                                          # the bridge of the nose, the hollow beside it
Z += .055*ss(.0, .05, sd)*(sd > 0)+.028*bump(sd-.055, .035)*(sd > 0)                                                             # the rim of the lid is thick
def fold(d, depth, width, soft=.05): return depth*(ss(-width, width*.35, d)-1)*bump(np.minimum(d, 0)+0*d, soft*4)                 # a fold: steep on one side, runs out on the other
crease = lambda x, k: upper(np.clip(x, -1, 1)*(.98))+(.17+.11*k)*(1-.25*x)-.10*np.maximum(np.abs(x)-.92, 0)*4
for k, dep in ((0, .085), (1, .055), (2.1, .035)):
    d = Y-crease(X, k)-.014*noise(.22, 40+int(k*3)); Z += dep*np.tanh(d/.034)*bump(d, .16)*ss(-1.06, -.62, X)*ss(1.10, .70, X)
hood = Y-crease(X, 1.35); Z += .070*ss(0, .22, hood)*bump(hood-.18, .26)*ss(-1.0, .5, X)                                         # skin that has come down over the outer half
wr = np.zeros((h, w)) # every line a hundred years of smiling has left
def line(pts, depth, width, wob=.010, seed=0):
    p = np.array(pts, float); t = np.linspace(0, 1, 90); k = np.linspace(0, 1, len(p)); q = np.c_[np.interp(t, k, p[:, 0]), np.interp(t, k, p[:, 1])]; q = nd.gaussian_filter1d(q, 7, axis=0, mode='nearest'); q += nd.gaussian_filter1d(np.random.default_rng(seed).standard_normal((90, 2)), 4, axis=0)*wob
    lo, hi = q.min(0)-.12, q.max(0)+.12; x0, x1 = np.clip(((np.array([lo[0], hi[0]])+1.7)/3.4*w).astype(int), 0, w); y0, y1 = np.clip(((1.0625-np.array([hi[1], lo[1]]))/2.125*h).astype(int), 0, h)
    if x1 <= x0 or y1 <= y0: return
    s = np.s_[y0:y1, x0:x1]; P = np.stack([X[s], Y[s]], -1); best = np.full(P.shape[:2], 9.); at = np.zeros(P.shape[:2])
    for i in range(89): a, b = q[i], q[i+1]; e = b-a; u = np.clip(((P-a) @ e)/max(e @ e, 1e-9), 0, 1); d = np.linalg.norm(P-a-u[..., None]*e, axis=-1); m = d < best; best[m] = d[m]; at[m] = (i+u[m])/89
    wr[s] = np.maximum(wr[s], depth*np.exp(-(best/width)**2)*np.sin(np.pi*np.clip(at*.94+.06, 0, 1))**.6)
for i, a in enumerate(np.linspace(.62, -.78, 9)): l = r.uniform(.42, .72); s = 1.10+.05*r.uniform(); line([(s, -.10+.30*a), (s+l*.5*np.cos(a), -.10+.30*a+l*.5*np.sin(a)), (s+l*np.cos(a*1.15), -.10+.30*a+l*np.sin(a*1.25))], r.uniform(.6, 1.), .017, seed=i)       # crow's feet
for i in range(7): o = .13+.085*i; sh = r.uniform(-.1, .1); line([(x, lower(np.clip(x, -.97, .97))-o*(1-.22*x*x)-.03*i*(x > 0)) for x in np.linspace(-.92+.07*i+sh, .95-.05*i+sh, 9)], [.9, .75, .95, .6, .55, .45, .4][i], .020 if i < 3 else .015, .014, 20+i)  # under the eye
for i in range(5): o = .52+.075*i; line([(x, upper(np.clip(x, -.98, .98))*.55+.20+o*.62+.05*x) for x in np.linspace(-.85+.1*i, 1.05-.04*i, 8)], .42, .014, .014, 40+i)
for i in range(46): x, y = r.uniform(-1.5, 1.6), r.uniform(-1.05, -.52); a = r.uniform(-.35, .5)+.5*(x > .6); l = r.uniform(.12, .30); line([(x, y), (x+l*.5*np.cos(a), y+l*.5*np.sin(a)-.01), (x+l*np.cos(a), y+l*np.sin(a))], .26, .010, .008, 60+i)
skin_ = ss(.02, .09, sd); Z -= nd.gaussian_filter(.034*wr*skin_, 2.5)
Z += (.0006*noise(.010, 1)+.0010*noise(.035, 2, 1.8, .8)+.007*noise(.14, 3))*skin_
Z = np.where(sd > 0, Z, Z-.10*ss(0, .02, -sd)); Z = nd.gaussian_filter(Z, 1.8)
gy, gx = np.gradient(Z, px); nx, ny = -gx, gy; k = 1/np.sqrt(1+nx**2+ny**2); nx, ny, nz = nx*k, ny*k, k
ao = np.clip(1+sum(a*(Z-nd.gaussian_filter(Z, s/px)) for a, s in ((3.2, .02), (2.0, .06), (1.1, .18))), .25, 1.15)
# ---- the paint: thin old skin, warm, blue where it is thinnest, red at the rims
hexa = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.; lerp = lambda a, b, k: a+(b-a)*np.clip(k, 0, 1)[..., None]
C = np.ones((h, w, 3))*hexa('#f0cbb0'); C = lerp(C, hexa('#dfa58a'), .30+.14*noise(.16, 7)); C = lerp(C, hexa('#b9808a'), .62*bump(np.hypot(X*.8+.35, (Y+.52)*1.5), .42)); C = lerp(C, hexa('#a97f8c'), .45*bump(np.hypot((X+1.05)*1.2, Y-.05), .34)); C = lerp(C, hexa('#e79a86'), .55*bump(Y+1.05, .34)*ss(-.6, .5, X))
C = lerp(C, hexa('#a85f50'), .55*wr*skin_); C = lerp(C, hexa('#6d3a34'), .55*np.clip(1-ao, 0, 1)); C = lerp(C, hexa('#c4615c'), .85*bump(sd-.02, .040)*(sd > -.01)); C = lerp(C, hexa('#f3cdb8'), .5*bump(sd-.075, .022))
for x, y, s, a in [(1.22, -.55, .045, .45), (-.52, -.86, .055, .35), (.62, .86, .06, .4), (1.45, .32, .04, .5), (.15, -.95, .035, .4), (-1.3, -.7, .05, .3), (.98, -.82, .028, .5)]: C = lerp(C, hexa('#8a5538'), a*ss(1.2, .5, np.hypot(X-x, (Y-y)*1.2)/s+.25*noise(.02, 9)))
v = np.abs(noise(.16, 12)); C = lerp(C, hexa('#8e7fa6'), .30*ss(.10, .0, v)*bump(np.hypot(X*.7, Y+.45), .5))
A = ss(-.004, .004, sd)
# ---- lashes: few, pale, a little wild; the shadow of the upper ones falls on the ball (last_eye.js)
S = Image.new('RGBA', (w, h), (0, 0, 0, 0)); D = ImageDraw.Draw(S, 'RGBA'); to = lambda x, y: ((x+1.7)/3.4*w, (1.0625-y)/2.125*h)
def lash(x, y, a, l, wide, col, bend):
    p = [(x, y)]; n = 12
    for i in range(n): a += bend/n; p.append((p[-1][0]+l/n*np.cos(a), p[-1][1]+l/n*np.sin(a)))
    for i in range(n): D.line([to(*p[i]), to(*p[i+1])], fill=col, width=max(1, int(wide*(1-i/n)+1)))
for i, x in enumerate(np.sort(r.uniform(-.80, .97, 44))): a = np.pi/2-x*.75-.12+r.normal(0, .10); g = r.uniform(150, 235); lash(x, upper(x)+.02, a, r.uniform(.16, .30)*(1+.25*x), 9, (int(g), int(g*.95), int(g*.90), 235), -.55*np.sign(x+.2)+r.normal(0, .2))
for i, x in enumerate(np.sort(r.uniform(-.55, .93, 24))): a = -np.pi/2+x*.6+r.normal(0, .14); g = r.uniform(150, 220); lash(x, lower(x)-.045, a, r.uniform(.06, .12), 4, (int(g), int(g*.93), int(g*.86), 200), .3*np.sign(x))
for i in range(300): x = r.uniform(-1.5, 1.6); y = .98-.10*(x-.1)**2+r.normal(0, .05); g = r.uniform(170, 245); lash(x, y, .25-.5*(x > .4)*x+r.normal(0, .22), r.uniform(.20, .40), 6, (int(g), int(g*.97), int(g*.94), 215), -.35)      # the brow
B = np.asarray(S, float)/255; a = B[..., 3:]; C = C*(1-a)+B[..., :3]*a; A = np.maximum(A, a[..., 0]); nx, ny = nx*(1-.6*a[..., 0]), ny*(1-.6*a[..., 0])+.25*a[..., 0]
small = lambda q: q.reshape(H, UP, W, UP, -1).mean((1, 3)); byte = lambda q: (np.clip(q, 0, 1)*255+.5).astype(np.uint8)
skin = Image.fromarray(byte(small(np.dstack([C, A]))), 'RGBA'); form = Image.fromarray(byte(small(np.dstack([nx*.5+.5, ny*.5+.5, ao*.8]))), 'RGB'); os.makedirs(OUT, exist_ok=True)
skin.save(f'{OUT}/eye_skin.webp', quality=84, method=6, exact=True); form.save(f'{OUT}/eye_form.webp', quality=86, method=6); print([os.path.getsize(f'{OUT}/{n}.webp') for n in ('eye_skin', 'eye_form')])
if len(sys.argv) > 2: # how it looks in the light of the lamp
    l = np.array([-.55, .15, .6]); l /= np.linalg.norm(l); lit = np.clip(nx*l[0]+ny*l[1]+nz*l[2], 0, 1)**1.0*np.clip(ao, 0, 1); q = small(C*(.16+1.05*lit[..., None])*np.array([1.1, .92, .75]))*small(A[..., None])+(1-small(A[..., None]))*.8; Image.fromarray(byte(q)).save(sys.argv[2])
