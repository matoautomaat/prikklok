"""The last guest, shots 7 and 11: seven guests of a ball of a hundred years ago, and Magda when she is afraid. Every one is a sculpted relief that looks into the lens: heights and paint, layer over layer
(gown or tailcoat, neck, collar, head, hair, hat), as eye.py and mouth.py. Only numpy, scipy, Pillow. The balls of the eyes are left open: last_guests.js fills them in, wet, and they look at you.
    python art/sky/last_guest/guests.py [out folder] [preview.png] [which ...]    -> guests_skin.webp (colour, outline), guests_form.webp (which way it looks, how deep, where an eye is)
A cell: x -1 .. 1, y -1.2 .. 2.0; four beside each other, two rows. Eyes at (+-EX, EY)."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator as Curve
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../../web/sky/assets/rose'); W, H, UP = 512, 820, int(os.environ.get('UP', 2)); w, h = W*UP, H*UP; px = 2/w
X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(2.0, -1.2, h)); ax = np.abs(X); Xg, Yg = X, Y; EX, EY = .168, .325
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); bump = lambda d, s: np.exp(-(d/s)**2); hyp = np.hypot
hexa = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.; lerp = lambda a, b, k: a+(b-a)*np.clip(k, 0, 1)[..., None]
def noise(size, seed, sx=1., sy=1.):
    n = np.random.default_rng(seed).standard_normal((h//2, w//2)); f = nd.gaussian_filter(n, (size*sy/px/2, size*sx/px/2)); return nd.zoom(f/f.std(), 2, order=1)[:h, :w]
def warp1(q, freq, seed): # strands: noise along one coordinate
    t = np.random.default_rng(seed).standard_normal(4096); t = nd.gaussian_filter1d(t, 1.2, mode='wrap'); t /= t.std(); i = (q*freq) % 4096; a = np.floor(i).astype(int); f = i-a; return t[a % 4096]*(1-f)+t[(a+1) % 4096]*f
class Guest:
    def __init__(s): s.C = np.zeros((h, w, 3)); s.N = np.zeros((h, w, 2)); s.A = np.zeros((h, w)); s.O = np.ones((h, w)); s.I = np.zeros((h, w)); s.Z = np.zeros((h, w))
    def lay(s, mask, Z, C, drop=.6, soft=.05, fine=1.4): # one layer over what is there; it throws a soft shadow on it
        Z = nd.gaussian_filter(Z, fine); gy, gx = np.gradient(Z, px); nx, ny = -gx, gy; k = 1/np.sqrt(1+nx**2+ny**2); ao = np.clip(1+sum(a*(Z-nd.gaussian_filter(Z, q/px)) for a, q in ((4.0, .012), (2.6, .035), (1.4, .09))), .15, 1.15)
        s.O *= 1-drop*nd.gaussian_filter(np.roll(mask, int(.02/px), 0), soft/px)*(1-mask); m = mask[..., None]; s.C = s.C*(1-m)+C*m; s.N = s.N*(1-m)+np.dstack([nx*k, ny*k])*m; s.O = s.O*(1-mask)+ao*mask; s.I *= 1-mask; s.Z = s.Z*(1-mask)+Z*mask; s.A = np.maximum(s.A, mask)
edge = lambda d, q=.006: ss(q, -q, d)
def round_(x, xs, ys): # a smooth line through the points, no corners
    from scipy.interpolate import CubicSpline; return CubicSpline(xs, ys, bc_type='natural')(np.clip(x, xs[0], xs[-1]))
def lines(wr, pts, depth, width):
    p = np.array(pts, float); t = np.linspace(0, 1, 40); k = np.linspace(0, 1, len(p)); q = np.c_[np.interp(t, k, p[:, 0]), np.interp(t, k, p[:, 1])]; q = nd.gaussian_filter1d(q, 3, axis=0, mode='nearest'); lo, hi = q.min(0)-width*4, q.max(0)+width*4
    x0, x1 = np.clip(((np.array([lo[0], hi[0]])+1)/2*w).astype(int), 0, w); y0, y1 = np.clip(((2.0-np.array([hi[1], lo[1]]))/3.2*h).astype(int), 0, h)
    if x1 <= x0 or y1 <= y0: return
    g = np.s_[y0:y1, x0:x1]; P = np.stack([X[g], Y[g]], -1); best = np.full(P.shape[:2], 9.); at = np.zeros(P.shape[:2])
    for i in range(39): a, b = q[i], q[i+1]; e = b-a; u = np.clip(((P-a) @ e)/max(e @ e, 1e-9), 0, 1); d = np.linalg.norm(P-a-u[..., None]*e, axis=-1); m = d < best; best[m] = d[m]; at[m] = (i+u[m])/39
    wr[g] = np.maximum(wr[g], depth*np.exp(-(best/width)**2)*np.sin(np.pi*np.clip(at*.94+.06, 0, 1))**.6)
def hat(G, n, o):
    X, Y = Xg, Yg; wx = o.get('wide', 1.)
    # ---- the hat: a paper cone that has stood in the damp for a hundred years
    sl = o.get('slip', 0.); sx, sy = sl*.30, -abs(sl)*.10; X, Y = (Xg-sx)*np.cos(sl)-(Yg-.765-sy)*np.sin(sl), .765+(Xg-sx)*np.sin(sl)+(Yg-.765-sy)*np.cos(sl)
    lean, hb0, ht = o['lean'], .765, .80+.10*o.get('high', 0); t = np.clip((Y-hb0)/ht, 0, 1); dent = o.get('dent', .5); cx = lean*(.12*t+.34*t**2.2)+.03*dent*np.sin(t*9+n)*t; wd = (.265*wx)*(1-t)**.93*(1+.10*dent*np.sin(t*15+n*2)*(1-t))+.012; q = (X-cx)/wd; m = edge(np.abs(q)-1, .02)*edge(hb0-.045*(1-np.clip(q, -1, 1)**2)-Y+.0)*edge(Y-hb0-ht); cr = noise(.045, 60+n, 1.6, .7); crs = np.abs(noise(.07, 61+n)); Zh = .24*np.sqrt(np.clip(1-np.clip(np.abs(q), 0, 1)**2, 0, 1))*(1-.8*t)+.005*cr*dent-.012*ss(.12, 0, crs)*dent+.0012*noise(.006, 62+n); Zh -= .055*dent*bump(hyp((q-.25)*wd, Y-hb0-.30*ht), .08)
    a_, b_ = hexa(o['hat']), hexa(o['hat2']); stp = ss(-.12, .12, np.sin((np.arcsin(np.clip(q, -1, 1))*.9+t*7.0)*2.0)+.10*noise(.02, 63+n)); Ch = lerp(np.ones((h, w, 3))*a_, b_, stp); Ch = Ch*(1+.09*noise(.05, 64+n)-.25*ss(.10, 0, crs))[..., None]; Ch = lerp(Ch, hexa('#4b4034'), .45*ss(.6, 1.8, noise(.11, 65+n))+.35*ss(.18, 0, t)); G.lay(m, Zh, Ch, .8, .04)
    by_ = hb0-.045*(1-np.clip((X-cx)/(.285*wx), -1, 1)**2); fr = .012*warp1(X, 220, 66+n); m = edge(np.abs(Y-by_)-.021-fr, .006)*edge(np.abs(X)-.285*wx, .008); G.lay(m, .26*np.sqrt(np.clip(1-(X/(.30*wx))**2, 0, 1))+.012*warp1(X+.1*Y, 200, 67+n), np.ones((h, w, 3))*hexa('#6a5f4c')*(1+.2*warp1(X, 260, 68+n))[..., None], .7, .03)
    tx, ty = lean*.46+.03*dent*np.sin(9+n), hb0+ht; q = hyp(X-tx, Y-ty)/.045+.16*warp1(np.arctan2(Y-ty, X-tx), 30, 69+n)*.5; G.lay(edge(q-1, .25), .05*np.sqrt(np.clip(1-q**2, 0, 1))+.01*noise(.008, 70+n), np.ones((h, w, 3))*hexa('#77684a'), .4, .02); G.tip = (tx*np.cos(sl)+(ty+.03-.765)*np.sin(sl)+sx, .765+sy-tx*np.sin(sl)+(ty+.03-.765)*np.cos(sl))
def only_hat(n, o): G = Guest(); hat(G, n, o); return G
def make(n, o):
    X, Y = Xg, Yg
    G = Guest(); r = np.random.default_rng(100+n); man, age, thin, magda = o['man'], o['age'], o['thin'], o.get('magda'); wx = o.get('wide', 1.)
    dust = hexa(o['cloth']); dust2 = hexa(o['cloth2']); hair = hexa(o['hair'])
    # ---- the body: stiff, straight, both shoulders at the same height
    sh = Curve([-1.3, -.95, -.74, -.60, -.50, -.42, -.34, -.20], [.80, .82, .80, .70, .50, .30, .20, .17])(Y)*(1.04 if man else .92); body = edge(ax-sh)*edge(Y+.24, .01); u = np.clip(ax/np.maximum(sh, .05), 0, 1); Z = .42*np.sqrt(1-u**2.6)-.12*np.clip(-.5-Y, 0, 1)
    if man:
        Z += .012*noise(.10, 200+n, .5, 2)+.0006*noise(.007, 210+n); C = np.ones((h, w, 3))*dust*(1+.06*noise(.05, 220+n)+.03*noise(.006, 221+n))[..., None]; G.lay(body, Z, C)
        vee = .19*np.clip((Y+1.12)/.72, 0, 1)**.8+.012; shirt = edge(ax-vee)*body; ply = np.sin(ax*150); G.lay(shirt, .43-.2*ax**2+.0035*ply*(ax < .10), np.ones((h, w, 3))*hexa('#a9a18c')*(1+.05*noise(.04, 230+n))[..., None], .3)
        wa = edge(ax-vee*1.02)*edge(Y+.80+.9*ax, .006)*body; G.lay(wa, .44-.2*ax**2+.006*noise(.05, 231+n, .4, 2), np.ones((h, w, 3))*dust2*(1+.08*warp1(X, 90, 3))[..., None], .4); 
        for k in range(3): G.lay(edge(hyp(X, Y+.88+.12*k)-.017), .50+.03*np.sqrt(np.clip(1-(hyp(X, Y+.88+.12*k)/.018)**2, 0, 1)), np.ones((h, w, 3))*hexa('#7d6a45'), .5, .015)
        lw = .15*np.sin(np.pi*np.clip((Y+1.15)/.82, 0, 1))**.7*(1-.25*ss(-.62, -.60, Y)*ss(-.56, -.58, Y)); la = edge(np.abs(ax-vee-lw*.5)-lw*.5)*body*edge(Y+.40, .01); G.lay(la, .47-.30*np.abs(ax-vee-lw*.3)+.0005*noise(.006, 233+n), np.ones((h, w, 3))*dust*.72, .55, .03)
    else:
        pl = warp1(X/np.maximum(sh, .2)+.02*Y, 46, 5+n); Z += .010*pl*ss(-.45, -.62, Y)+.018*noise(.09, 200+n, .4, 2.2); C = np.ones((h, w, 3))*dust*(1+.07*noise(.05, 220+n)+.05*pl)[..., None]
        puff = hyp((ax-.66)/.26, (Y+.68)/.22); Z += .16*np.sqrt(np.clip(1-puff**2, 0, 1))*(1+.10*warp1(np.arctan2(Y+.68, ax-.66), 14, 9+n)); G.lay(body, Z, C)
        yoke = edge(ax-(.34+.12*np.clip((Y+.95)/.5, 0, 1)))*edge(Y+.40+.0*X, .02)*body*edge(-(Y+.98)+.10*np.cos(X*9), .01); lace = np.sin(X*95)*np.sin(Y*95); G.lay(yoke, .46-.3*ax**2+.004*lace, np.ones((h, w, 3))*dust2*(1+.12*lace)[..., None], .4, .03)
        for k in range(6): G.lay(edge(hyp(X, Y+.50+.095*k)-.013), .50+.02*np.sqrt(np.clip(1-(hyp(X, Y+.50+.095*k)/.014)**2, 0, 1)), np.ones((h, w, 3))*hexa('#8c8468'), .5, .012)
    skin0 = hexa(o.get('skin', '#b3ab9c')); grey = hexa('#7f7a80')
    nw = (.150 if man else .118)*wx; neck = edge(ax-nw-.03*ss(-.22, -.40, Y))*edge(Y-.05)*edge(-Y-.52); Zn = .24*np.sqrt(np.clip(1-(ax/(nw+.03))**2, 0, 1))+.02*bump(ax-.05-.10*(Y+.40), .018); G.lay(neck, Zn, np.ones((h, w, 3))*skin0*.72, .5)
    ch = (.215 if man else .165)*wx # the high collar
    if man: 
        co = edge(ax-ch-.03*ss(-.25, -.45, Y))*edge(Y+.235-.10*ax/ch*1.0+.0)*edge(-Y-.47); G.lay(co*edge(-(ax-.012-.10*np.clip(Y+.36, 0, 1)), .004), .34*np.sqrt(np.clip(1-(ax/.27)**2, 0, 1)), np.ones((h, w, 3))*hexa('#b7ae97')*(1+.05*noise(.03, 240+n))[..., None], .6, .03)
        cr = edge(np.abs(X)-.15+.35*np.abs(Y+.44))*edge(np.abs(Y+.44)-.075); kn = edge(hyp(X/.042, (Y+.44)/.055)-1, .1); G.lay(np.maximum(cr, edge(np.abs(X)-.05-.10*np.clip(-.46-Y, 0, 1))*edge(Y+.44)*edge(-Y-.72)), .42-.4*ax**2+.014*warp1(np.arctan2(Y+.44, ax+.02), 9, 7+n), np.ones((h, w, 3))*dust2*.8, .6, .03); G.lay(kn, .50-6*(X**2+(Y+.44)**2), np.ones((h, w, 3))*dust2*.9, .5, .02)
    else:
        rf = np.sin(np.arctan2(X, .30)*46); co = edge(ax-ch-.02*ss(-.30, -.45, Y))*edge(Y+.215+.012*rf-.06*(ax/ch)**2)*edge(-Y-.47); lace = np.sin(X*130)*np.sin(Y*130)*(.35 if magda and o.get('bare') else 1); G.lay(co, .30*np.sqrt(np.clip(1-(ax/.24)**2, 0, 1))+.008*rf*ss(-.36, -.24, Y)+.0025*lace, np.ones((h, w, 3))*lerp(np.ones((h, w, 3))*dust2, hexa('#aaa28c'), .5+0*X)*(1+.10*lace)[..., None], .6, .03)
        if not magda: q = hyp(X/.040, (Y+.40)/.050); G.lay(edge(q-1, .08), .40+.05*np.sqrt(np.clip(1-q**2, 0, 1)), np.ones((h, w, 3))*hexa('#3a2a30'), .6, .02)
    # ---- hair behind, ears
    hw = Curve([-.225, -.205, -.15, -.07, .05, .18, .32, .50, .70, .84, .925], [0, .10 if not man else .13, .17 if not man else .205, .235 if not man else .275, .30 if not man else .325, .345, .365, .372, .335, .235, 0])(np.clip(Y, -.225, .925))*wx*(1-.05*thin*bump(Y-.02, .13)); hw = np.where((Y < -.225) | (Y > .925), 0, hw)
    st = o['style']; sr = np.arctan2(X, Y-.30)
    part = o.get('part')
    if part == 'body': m = nd.gaussian_filter(np.roll(edge(ax-hw)*(hw > .004), int(.045/px), 0), .045/px); G.O *= 1-.72*m; return G # the head is a layer of its own in the film; its shadow falls on the neck
    if part == 'head': G = Guest()
    if st in ('bun', 'curls', 'loose', 'old'):
        vol = {'bun': .06, 'curls': .10, 'loose': .07, 'old': .09}[st]; q = hyp(X/(.40*wx+vol), (Y-.50)/(.46+vol)); q2 = hyp((ax-.37*wx)/(.10 if st != 'bun' else .05), (Y-.12)/(.30 if st == 'curls' else .20)); bh = np.maximum(edge(q-1, .02), edge(q2-1, .06)*(st != 'bun')); sb = sr+.3*Y+.05*noise(.12, 3); fin = magda and o.get('bare')
        if fin: # the locks at her jaw hang down in thin uneven strands, they are no shells
            u2 = (ax-.365*wx)/(.030+.052*np.sqrt(np.clip(1-((Y-.14)/.26)**2, 0, 1))); s2 = u2*.16+.03*noise(.06, 71)*.3+.05*np.sin(Y*13); low = .035-.125*np.clip(.5+.45*warp1(s2+3*(X > 0), 34, 72), 0, 1)**1.3-.035*np.clip(warp1(s2+3*(X > 0), 190, 73), -1, 1)-.05*(1-np.clip(np.abs(u2), 0, 1)); q2 = np.abs(u2)+.20*warp1(Y*.2+5*(X > 0), 30, 74); lk = edge(q2-1, .10)*ss(low-.012, low+.040, Y)*edge(Y-.42, .05); bh = np.maximum(edge(q-1+.004*warp1(sr, 300, 75), .022), lk); own = lk*ss(.30, .20, Y); sb = np.where(own < .5, sb, s2*1.6+9)
        G.lay(bh, .16*np.sqrt(np.clip(1-q**2, 0, 1))+(.009*warp1(sb, 15, 21+n)+.0012*warp1(sb, 260, 23+n) if fin else .007*warp1(sr+.3*Y+.04*noise(.1, 3), 60, 21+n)), np.ones((h, w, 3))*hair*.55*(1+(.16*warp1(sb, 15, 21+n)+.16*warp1(sb, 260, 23+n) if fin else .16*warp1(sr+.3*Y, 90, 22+n)))[..., None], .5)
    q = hyp((ax-.375*wx)/.045, (Y-.24)/.095); G.lay(edge(q-1, .08), .10*np.sqrt(np.clip(1-q**2, 0, 1))-.05*bump(hyp((ax-.37*wx)/.6, Y-.25), .035), np.ones((h, w, 3))*skin0*.80, .4, .03)
    # ---- the head
    head = edge(ax-hw, .005)*(hw > .004); u = np.clip(ax/np.maximum(hw, .02), 0, 1); Z = .40*np.sqrt(np.clip(1-u**2.5, 0, 1))*(.55+.45*np.sqrt(np.clip(1-((Y-.35)/.60)**2, 0, 1))); ey = hyp((ax-EX)/1.05, Y-EY)
    Z += .035*bump(ax-.15, .12)*bump(Y-.435, .050)-.075*bump(ey, .110)-.030*bump(hyp(ax-.075, (Y-.33)*.8), .05)+.052*bump(ey, .072)                                             # brow, socket, the ball under the lid
    Z += (.040*bump(hyp((ax-.250)*1.0, (Y-.165)*1.2), .125) if magda and o.get('bare') else .050*bump(hyp((ax-.250)*1.0, (Y-.165)*1.3), .085))-(.030+.050*thin)*bump(hyp((ax-.235)*1.1, (Y+.005)*.9), .095)-.030*bump(hyp(ax-.355, Y-.45), .10)                       # cheekbone, hollow, temple
    ny_ = np.clip((.40-Y)/.30, 0, 1); br = o.get('nose', 1.); Z += br*(.030+.095*ny_**1.4)*bump(ax, (.040 if o.get('bare') else .030)+.026*ny_)*ss(.055, .10, Y)*ss(.46, .36, Y)+.055*bump(hyp(X, (Y-.105)*1.15), .044)+.036*bump(hyp(ax-.052, Y-.088), .024)-.05*bump(hyp(ax-.028, (Y-.066)*1.6), .015)
    kind, alive = o.get('kind'), o.get('alive'); smile = 0 if magda else 1; my = -.052; ML = (lambda x: my+(1.05*np.abs(x)**1.75 if smile else (.95*np.abs(x)**1.6 if kind else -.75*np.abs(x)**1.9))); mw = .108; d = Y-ML(X); inn = np.clip(1-(ax/mw)**2, 0, 1); Z += .040*bump(hyp(X, (Y+.045)*1.0), .13)+.045*bump(hyp(X, (Y+.165)*1.1), .070)-.020*bump(Y+.105, .022)*bump(X, .08)-.010*bump(X, .012)*ss(-.03, .0, Y)*ss(.06, .04, Y)
    lu, ll = .026*inn**.8, .032*inn**.7; U_, L_ = np.clip(d/np.maximum(lu, 1e-3), 0, 1), np.clip(-d/np.maximum(ll, 1e-3), 0, 1); Z += .016*np.sin(np.pi*U_**.7)*(d > 0)*(ax < mw)*inn**.5+.021*np.sin(np.pi*L_**.62)*(d < 0)*(ax < mw)*inn**.5-.016*bump(d, .006)*ss(mw+.02, mw-.02, ax)
    fo = ax-(.062+.62*np.clip(.115-Y, 0, 1)**.82); Z += (.010+.012*age)*(.50 if o.get('bare') else 1)*np.tanh(fo/(.024 if o.get('bare') else .014))*bump(fo, .055)*ss(-.13, -.05, Y)*ss(.13, .07, Y)
    if smile and alive: Z += .016*bump(hyp(ax-.20, Y-.06), .060)-.012*bump(hyp(ax-.118, Y-ML(.112)), .012)
    elif smile: Z += .030*bump(hyp(ax-.255, Y-.075), .055)-.022*bump(d, .010)*ss(.10, .13, ax)*ss(.262, .235, ax)+.010*bump(np.abs(d)-.020, .010)*ss(.10, .13, ax)*ss(.262, .235, ax)                       # pulled up, further than a face can
    # the eyes: too wide open, the lids heavy with a hundred years
    ex = (ax-EX)/.094; un = np.clip((ex+1)/2, 0, 1); op = o.get('open', 1.28); up_ = -.008+.004*un+.050*op*np.sin(np.pi*un**.90)**.85; lo_ = -.008+.004*un-.036*op*np.sin(np.pi*un**1.08)**.9; yy = Y-EY; ins = np.where(np.abs(ex) < 1, np.minimum(up_-yy, yy-lo_), -.02-.05*(np.abs(ex)-1)); ball = edge(-ins, .0025); sd = nd.distance_transform_edt(ins < 0)*px; out = ins < 0
    Z += .010*bump(sd-.010, .008)*out; fy = yy-((round_ if o.get('bare') else np.interp)(ex, [-1.4, -1, -.5, 0, .5, 1, 1.4], [-.004, .012, .058, .073, .064, .026, -.01])*op**.5); Z += .017*np.tanh(fy/.007)*bump(fy, .035)*ss(1.35, 1.0, np.abs(ex)); by = yy-(round_ if o.get('bare') else np.interp)(ex, [-1.2, -.6, 0, .6, 1.3], [-.022, -.062, -.074, -.062, -.020]); Z += .012*np.tanh(-by/.008)*bump(by, .032)*ss(1.4, .9, np.abs(ex)) # the fold over the lid, the bag under it
    wr = np.zeros((h, w))
    for g in (-1, 1):
        for i in range(int(3+5*age)): a = .55-.24*i+r.normal(0, .04); l = r.uniform(.05, .09); lines(wr, [(g*(EX+.108), EY-.01+.03*a), (g*(EX+.108+l*.5), EY-.01+.03*a+l*.5*a), (g*(EX+.108+l), EY-.01+.03*a+l*a*1.2)], r.uniform(.4, .9)*(.4+.6*age), .0042)
        for i in range(int(2+4*age)): lines(wr, [(g*(EX+x), EY-.070-.017*i+.30*x*x) for x in np.linspace(-.07+.01*i, .10-.012*i, 6)], r.uniform(.3, .7)*(.4+.6*age)*(.42 if o.get('bare') else 1), .0066 if o.get('bare') else .0040)
        for i in range(int(5*age)): lines(wr, [(g*(.275+.026*i+.02*np.cos(a)), .02+.115*np.sin(a)) for a in np.linspace(.9, -1.1, 6)], r.uniform(.3, .8), .0045)
        for i in range(int(1+2*age)): lines(wr, [(g*(.018+.013*i), .40), (g*(.020+.014*i), .445), (g*(.028+.016*i), .475)], r.uniform(.5, .9)*(.6 if o.get('bare') else 1), .0060 if o.get('bare') else .0048)
    for i in range(int(2+4*age)): y = .535+.045*i; lines(wr, [(x, y+.016*np.cos(x*9)+r.normal(0, .003)) for x in np.linspace(-.24+.02*i, .24-.02*i, 9)], r.uniform(.35, .8)*(.35+.65*age), .0052)
    for i in range(0 if alive else int(3+4*age) if o.get('bare') and magda else int(4+9*age)): x = r.uniform(-.10, .10); lines(wr, [(x, ML(x)+.024), (x*1.1, ML(x)+.045), (x*1.2, ML(x)+r.uniform(.05, .075))], r.uniform(.3, .7)*(.3+.7*age), .0034); x = r.uniform(-.09, .09); lines(wr, [(x, ML(x)-.028), (x*1.08, ML(x)-.05), (x*1.15, ML(x)-.066)], r.uniform(.2, .6)*(.3+.7*age), .0034)
    Z -= nd.gaussian_filter(.012*wr, 1.6)*out; Z += (.00022*noise(.0045, 300+n)+.0005*noise(.012, 301+n)+.0016*noise(.04, 302+n)+(.00016*noise(.0022, 303+n)+.0022*noise(.09, 304+n) if UP > 2 else 0))*out
    lips = np.where(d > 0, ss(1.05, .80, d/np.maximum(lu, 1e-3)), ss(1.05, .80, -d/np.maximum(ll, 1e-3)))*ss(mw, mw-.015, ax)
    C = np.ones((h, w, 3))*skin0; C = lerp(C, skin0*np.array([.90, .86, .84]), .35+.25*noise(.05, 310+n)); C = lerp(C, hexa('#6f6470'), .70*bump(ey, .098)); C = lerp(C, hexa('#5a4048'), .55*bump(hyp((ax-EX), (yy+.050)*1.3), .058)); C = lerp(C, grey, .45*bump(hyp(ax-.24, Y+.01), .10)); C = lerp(C, hexa('#9b8078'), .30*bump(hyp(X, Y-.09), .06)+.25*bump(hyp(ax-.24, Y-.13), .06)); C = lerp(C, grey*.95, .4*ss(-.10, -.20, Y)+.35*ss(.55, .75, Y))
    if alive or kind: C = lerp(C, skin0*np.array([1.05, .80, .70]), .55*bump(hyp(ax-.225, Y-.145), .085)+.30*bump(hyp(X, Y-.10), .05)); C = lerp(C, skin0, .35)
    if kind: Z += .010*bump(hyp((ax-.225), (Y-.150)*1.3), .11)
    vn = np.abs(noise(.045, 320+n)); C = lerp(C, hexa('#62657c'), (.05 if alive else .22)*ss(.10, 0, vn)*ss(.22, .34, ax)); C = lerp(C, hexa('#54403e'), .60*wr); C = lerp(C, hexa('#8a4e4c'), .75*bump(sd-.003, .0055)*out); C = lerp(C, hexa('#9a5c55' if alive else '#7a6663' if not magda else '#9a5f58'), .75*lips); C = lerp(C, hexa('#2c1a1c'), .9*bump(d, .0035)*ss(mw+.012, mw-.01, ax)); C = lerp(C, hexa('#2a1f22'), .8*bump(hyp(ax-.028, (Y-.066)*1.6), .011))
    bw = yy-(.098+.030*(1-ex**2)*(1 if not magda else .8 if kind else .4)+(.022*(-ex) if magda and not kind else -.004*ex if kind else .010*ex)); hb = ss(.016, .004, np.abs(bw)+.006*warp1(ax*3+Y*2, 160, 31+n))*ss(1.35, .9, np.abs(ex-.05)); 
    if magda and o.get('bare'): # her brows are nearly gone: a few fine hairs
        bh_ = np.zeros((h, w)); q1 = np.random.default_rng(91)
        for i in range(120): g = 1 if i % 2 else -1; e_ = q1.uniform(-1.15, 1.1); y0 = EY+.098+.030*(1-e_**2)*(.8 if kind else .4)+(.022*(-e_) if not kind else -.004*e_)+q1.normal(0, .0065); l = q1.uniform(.014, .030); x0 = EX+.094*e_; lines(bh_, [(g*x0, y0), (g*(x0+l*.6), y0+.004), (g*(x0+l), y0-.001)], q1.uniform(.5, 1), .0021)
        hb = np.clip(bh_, 0, 1); C = lerp(C, hair*.80, .75*hb); Z += .0022*hb; hb = 0*hb
    C = lerp(C, hair*.7, (.85 if man else .60)*hb); Z += .006*hb
    if o.get('spots', age > .6):
        for i in range(12): x, y, q = r.uniform(-.3, .3), r.uniform(.45, .8) if i % 2 else r.uniform(-.1, .2), r.uniform(.006, .016); C = lerp(C, hexa('#6e5443'), .45*ss(1.2, .6, hyp(X-x, Y-y)/q+.2*noise(.006, 9)))
    G.lay(head, Z, C, .75, .05); G.I = np.maximum(G.I, ball*head); G.C = lerp(G.C, hexa('#77706a'), ball); G.N *= (1-ball)[..., None]
    if smile and not alive: # the thread: fine, dark red, through the line of the smile; the skin is drawn together, nothing is open
        for g in (-1, 1):
            for i in range(11): x = g*(.012+.0238*i+.003*r.normal()); y = ML(x); sl = g*1.8375*abs(x)**.75; k = 1/np.hypot(1, sl); hh = .0190+.007*r.uniform(); le = .0060*r.normal(); a = np.array([x+sl*k*hh-le, y-k*hh]); b = np.array([x-sl*k*hh+le, y+k*hh]); e = b-a; t = np.clip(((X-a[0])*e[0]+(Y-a[1])*e[1])/(e @ e), 0, 1); dd = hyp(X-a[0]-t*e[0], Y-a[1]-t*e[1]); G.lay(edge(dd-.0034, .0013), .012*np.sqrt(np.clip(1-(dd/.0040)**2, 0, 1)), np.ones((h, w, 3))*hexa('#4a0a12'), .75, .008, .7)
    if o.get('beard'): # a moustache with waxed ends, or side whiskers
        if 'm' in o['beard']: q = Y-(.022+.07*ax-.9*(ax-.02)**2+1.5*np.clip(ax-.12, 0, 1)**1.2); m = edge(np.abs(q)-.021*np.clip(1-ax/.21, 0, 1)**.6)*(ax < .21); G.lay(m, .05*np.clip(1-(q/.024)**2, 0, 1)+.004*warp1(q*2+ax*.6, 190, 40+n), np.ones((h, w, 3))*hair*(.9+.2*warp1(q*2+ax*.6, 220, 41+n))[..., None], .5, .02)
        if 'w' in o['beard']: q = hyp((ax-.315*wx)/.055, (Y-.03)/.18); m = ss(1.15, .55, q+.10*noise(.012, 8))*.9; G.lay(m, .04*np.sqrt(np.clip(1-q**2, 0, 1))+.0022*warp1(ax*1.6-Y*.5, 160, 42+n), np.ones((h, w, 3))*hair*(.75+.12*warp1(ax*1.6-Y*.5, 200, 43+n))[..., None], .2, .03)
    # ---- hair over the forehead
    hl = {'bun': .70-.9*ax**1.5*0+.0*X-.55*np.clip(ax-.10, 0, 1), 'curls': .66-.35*ax, 'loose': .73-.95*np.clip(ax-.02, 0, 1), 'old': .70-.70*np.clip(ax-.12, 0, 1), 'part': .69-.30*np.clip(X+.10, 0, 1)-.95*np.clip(ax-.24, 0, 1)*2, 'back': .72-.9*np.clip(ax-.20, 0, 1)*2.2, 'bald': .80-2.2*np.clip(ax-.26, 0, 1)**.9*1.6}[st]
    if st == 'curls': hl = hl+.022*np.cos(X*60)
    cap = edge(ax-hw-(.018 if man else .035)*ss(.1, .4, Y), .008)*edge(hl-Y+.006*noise(.008, 50+n), .010)*(Y < (.922 if o.get('bare') and man else 1.02)); sq = {'part': X*1.3+.55*Y+.8*X*Y, 'back': X/np.maximum(.55+.5*(Y-.6), .2), 'bald': X*.4+1.1*Y}.get(st, X/np.maximum(.42+.6*(Y-.60), .16)); sq = sq+.010*noise(.05, 51+n); zz = .13*np.sqrt(np.clip(1-(ax/(.42*wx))**2, 0, 1))+.0045*warp1(sq, 105, 52+n)+.0018*warp1(sq, 300, 53+n)
    if st == 'curls': zz += .02*np.cos(X*60)*bump(Y-hl-.03, .05)
    if magda and o.get('bare'): # thin old hair, combed back: uneven locks, fine strands, grey under white, and some that came loose
        sq = sq+.030*noise(.16, 60)+.006*noise(.03, 61); lo = np.clip(.5+.5*warp1(sq+.25*(Y-.7), 17, 62), 0, 1); fi = .5*warp1(sq, 210, 63)+.5*warp1(sq, 430, 64); tone = .66+.28*lo+.13*fi+.10*noise(.10, 67)
        # they grow OUT of the skin: no edge. Each hair begins at a height of its own, thin at first and close to the skin; the crown goes over into the hair behind it
        d = hl-.035-Y+.022*warp1(sq, 34, 65); inn = -d; root = np.clip(.5+.5*warp1(sq, 330, 66), 0, 1)*.60+np.clip(.5+.5*warp1(sq, 760, 69), 0, 1)*.40; far = ss(.0, .085, inn); hairy = ss(root-.18, root+.18, far*1.40-.18)
        cap = hairy*ss(.110, .035, nd.distance_transform_edt(ax > hw)*px+.016*(fi+warp1(sq, 90, 70))); full = .125*np.sqrt(np.clip(1-(ax/(.42*wx))**2, 0, 1))+.012*np.sqrt(lo); skin_ = np.where(G.A > .5, G.Z, full); rise = ss(.03, .16, inn); zz = (skin_+.0015)*(1-rise)+(nd.gaussian_filter(skin_, .035/px)+.018+.010*np.sqrt(lo))*rise+.0014*fi*far
        G.lay(cap, zz, np.ones((h, w, 3))*hair*tone[..., None]*lerp(np.ones((h, w, 3)), np.array([1.03, .97, .88]), np.clip(.5+.5*warp1(sq, 40, 68), 0, 1)), .10, .03)
        ls = np.zeros((h, w)); q0 = np.random.default_rng(77)
        for i in range(46):
            g = 1 if i % 2 else -1; kd = i % 3; x = q0.uniform(.03, .33); b_ = q0.normal(0, .02)
            if kd == 0: pts = [(g*x, .74-.45*max(0, x-.12)), (g*(x+.03), .66-.5*max(0, x-.12)), (g*(x+.055+b_), .575-.5*max(0, x-.12)), (g*(x+.06+2*b_), .52-.5*max(0, x-.12)+b_)]
            elif kd == 1: y0 = q0.uniform(.40, .66); pts = [(g*.36, y0), (g*(.375+b_), y0-.08), (g*(.355+b_), y0-.17), (g*(.375+1.5*b_), y0-.25+b_)]
            else: a_ = q0.uniform(.25, 1.35); pts = [(g*(.40*np.cos(a_)), .52+.44*np.sin(a_)), (g*(.455*np.cos(a_+.10)), .52+.505*np.sin(a_+.10)), (g*(.475*np.cos(a_+.24)), .52+.50*np.sin(a_+.24)+b_*.5)]
            lines(ls, pts, .75, .0026)
        lm = np.clip(ls*1.5, 0, 1)*.85; G.lay(lm*(lm > .12), np.where(G.A > .5, G.Z, .05)+.003, np.ones((h, w, 3))*hair*.95, .20, .006)
    else: G.lay(cap, zz, np.ones((h, w, 3))*hair*(1+.13*warp1(sq, 130, 54+n)+.09*warp1(sq, 330, 55+n))[..., None]*.80, .6, .025)
    if not o.get('bare'): hat(G, n, o)
    return G
P = [dict(man=0, age=.35, thin=.9, cloth='#5b5562', cloth2='#8d8672', hair='#4a4038', style='bun', lean=.5, hat='#7a4a44', hat2='#a3967a', dent=.6), dict(man=1, age=1.7, thin=1.15, open=1.12, cloth='#3e3d42', cloth2='#6d6250', hair='#b3aea4', style='bald', beard='w', lean=-.4, hat='#5c5a63', hat2='#9a8f76', nose=1.25, dent=.9, wide=1.02),
     dict(man=0, age=.85, thin=.6, cloth='#6b5a55', cloth2='#97907c', hair='#8e8a86', style='curls', lean=-.6, hat='#6b5a42', hat2='#a59a80', dent=.8, wide=1.05), dict(man=1, age=.45, thin=1., cloth='#4a4642', cloth2='#7a6f58', hair='#3b332e', style='part', beard='m', lean=.35, hat='#7d4b45', hat2='#a09379', dent=.5, wide=.95),
     dict(man=0, age=.30, thin=1., cloth='#5a6058', cloth2='#8a8470', hair='#5d4b3a', style='loose', lean=.2, hat='#56606a', hat2='#a3987e', dent=.9, wide=.95), dict(man=1, age=.65, thin=.7, cloth='#4b4350', cloth2='#6a5c50', hair='#5f574e', style='back', beard='mw', lean=-.55, hat='#745046', hat2='#998d72', dent=.7, wide=1.04, nose=1.1),
     dict(man=1, age=.30, thin=.95, cloth='#45484a', cloth2='#7c735e', hair='#45392f', style='back', lean=.6, slip=.42, hat='#5f584a', hat2='#a2967c', dent=1.), dict(man=0, magda=1, age=1., thin=.45, cloth='#77684a', cloth2='#8a5a3a', hair='#cfc9c0', style='old', lean=.3, hat='#8e3a3a', hat2='#c0ae86', skin='#cda88e', dent=.5, wide=1.08, open=1.42, nose=1.15)]
def hand(n): # an old hand laid over a shoulder from behind: x -1 .. 1, y -1.2 .. 2.0 in the same cell, half as big again as life so that it is cut out finely; the fingers hang down. From the knuckles on it bends away over the shoulder, to the one who stands behind
    Y = np.where(Yg > .42, .42+(Yg-.42)*2.3, Yg); back = np.clip(Yg-.36, 0, 1); up = lambda y: y if y < .42 else .42+(y-.42)/2.3
    r = np.random.default_rng(n); Z = np.full((h, w), -9.); wr = np.zeros((h, w)); nail = np.zeros((h, w)); smooth = lambda a, b, k: np.logaddexp(a*k, b*k)/k
    def bone(p, q, ra, rb, z=0.): e = np.array(q)-np.array(p); t = np.clip(((X-p[0])*e[0]+(Y-p[1])*e[1])/(e @ e), 0, 1); rad = ra+(rb-ra)*t; d = hyp(X-p[0]-t*e[0], Y-p[1]-t*e[1])/rad; return np.where(d < 1.25, z+rad*np.sqrt(np.clip(1-d**2, 0, 1)), -9.)
    Z = np.maximum(bone((.02, .55), (.0, 1.5), .30, .24, -.08), bone((-.16, .45), (.18, .50), .22, .22, -.05))
    for i, (x, l, sp) in enumerate([(-.33, .80, -.17), (-.11, 1.0, -.05), (.12, .98, .05), (.33, .76, .16)]):
        a = np.array([x, .40]); b = a+np.array([sp*.5, -.50*l]); c = b+np.array([sp*.25, -.41*l]); d = c+np.array([-sp*.05, -.30*l])
        for p, q, ra, rb in ((a, b, .116, .098), (b, c, .099, .084), (c, d, .084, .064)): Z = np.maximum(Z, bone(p, q, ra, rb, .02))
        for p, ra in ((a, .122), (b, .102), (c, .086)): Z = np.maximum(Z, .03+ra*np.sqrt(np.clip(1-(hyp(X-p[0], (Y-p[1])*.9)/ra)**2, 0, 1))-(hyp(X-p[0], Y-p[1]) > ra)*9)
        nail = np.maximum(nail, edge(hyp((X-d[0])/.034, (Y-d[1]-.012)/.062)-1, .12)); lines(wr, [(x*.55, up(1.0)), (x*.8, up(.7)), (x, .42)], .9, .020)
        for p in (b, c):
            for k in (-1, 0, 1): lines(wr, [(p[0]-.06, p[1]+.026*k), (p[0], p[1]+.026*k+.008), (p[0]+.06, p[1]+.026*k)], .8, .008)
    Z = np.maximum(Z, bone((-.36, .60), (-.62, .22), .115, .085, -.03)); Z = np.maximum(Z, bone((-.62, .22), (-.66, -.08), .082, .055, -.03)); nail = np.maximum(nail, edge(hyp((X+.66)/.036, (Y+.06)/.058)-1, .12)); m = nd.gaussian_filter((Z > -.2).astype(float), 1.0); Z = np.where(Z < -.2, -.2, Z); Z = nd.gaussian_filter(Z, 8)+.009*nd.gaussian_filter(wr*(Y > .4), 6)-.012*nd.gaussian_filter(wr*(Y <= .4), 2)+.0010*noise(.02, 5)-1.1*back**1.6
    C = np.ones((h, w, 3))*hexa('#948b7f'); C = lerp(C, hexa('#6f6470'), .25+.2*noise(.08, 6)); C = lerp(C, hexa('#66647a'), .22*wr*(Y > .4)); C = lerp(C, hexa('#5d4c48'), .5*wr*(Y <= .4)); C = lerp(C, hexa('#8d8272'), .9*nail); C = lerp(C, hexa('#4a3a34'), .6*np.clip(nd.gaussian_filter(nail, 5)-nail, 0, 1))
    G = Guest(); G.lay(m, Z, C, .5); cu = edge(np.abs(X-.01)-.36-.05*np.clip(Y-.95, 0, 1))*edge(.92+.02*np.sin(X*40)-Y); G.lay(cu, -1.1*back**1.6+.30*np.sqrt(np.clip(1-(X/.45)**2, 0, 1))+.012*np.sin(X*40), np.ones((h, w, 3))*hexa('#8d8670'), .7, .04); aw = .40+.20*np.clip((Yg-.62)/.9, 0, 1); q = (X-.01-.10*np.clip(Yg-.62, 0, 2))/aw; co = edge(np.abs(q)-1, .02)*edge(.645+.030*q**2-Yg); fold = .030*np.sin(Yg*17+3*q+1.5*noise(.12, 7))*np.exp(-(Yg-.62)*1.2)
    G.lay(co, .40*np.sqrt(np.clip(1-q**2, 0, 1))+fold+.012*noise(.05, 7)-.10*(Yg-.62), np.ones((h, w, 3))*hexa('#5a5360')*(1+.05*noise(.02, 8))[..., None], .8, .05); return G
def job(q): kind, n, o = q; return {'make': make, 'hat': only_hat}[kind](n, o)
def write(q): # one figure of the film: skin.png (colour, outline), form.png (normal, how deep, where an eye is), hi.png (its height, -0.25 .. 0.75), at full size
    out, name, kind, n, o = q; byte = lambda q: (np.clip(q, 0, 1)*255+.5).astype(np.uint8)
    for part in ('head', 'body') if kind == 'make' else (None,):
        G = job((kind, n, {**o, 'part': part})); f = f'{out}/{name}_' + (part+'_' if part else '')
        Image.fromarray(byte(np.dstack([G.C, G.A])), 'RGBA').save(f+'skin.png', compress_level=2); Image.fromarray(byte(np.dstack([G.N[..., 0]*.5+.5, G.N[..., 1]*.5+.5, np.clip(G.O, 0, 1.25)*.8, 1-G.I*.8])), 'RGBA').save(f+'form.png', compress_level=2)
        near = nd.distance_transform_edt(G.A < .5, return_distances=False, return_indices=True); Image.fromarray(byte(nd.gaussian_filter(G.Z[tuple(near)], UP)+.25)).resize((512, 820), Image.BILINEAR).save(f+'hi.png')
    return name
def film(out, which): # what only the moving film needs, too large for the repository: the seven when they still lived, the seven with the thread, every hat alone, Magda kind and Magda afraid, a hand. UP=4 for Magda: she fills the picture
    from concurrent.futures import ProcessPoolExecutor
    os.makedirs(out, exist_ok=True); SK = ['#c79a7c', '#bd8f74', '#c89c82', '#b98a6c', '#cda184', '#b8876a', '#c39576']; M = {**P[7], 'bare': 1}
    CL = [('#6d5a86', '#c9b98c'), ('#3b3f58', '#8a7448'), ('#8a4a50', '#d0c09a'), ('#5a4232', '#a88a50'), ('#4d7462', '#c4b27e'), ('#503a62', '#96744e'), ('#39505c', '#a88c54')]; HA = ['#57402e', '#a39a90', '#a49a92', '#3c2c22', '#7a5530', '#6a5a4a', '#4a3626'] # every gown in the colour it had before the dust
    jobs = [(out, f'alive{i}', 'make', i, {**P[i], 'bare': 1, 'alive': 1, 'age': P[i]['age']*(1. if i in (1, 2) else .5), 'thin': P[i]['thin']*.55, 'open': 1.02, 'skin': SK[i], 'cloth': CL[i][0], 'cloth2': CL[i][1], 'hair': HA[i]}) for i in range(7)]+[(out, f'sewn{i}', 'make', i, {**P[i], 'bare': 1}) for i in range(7)]+[(out, f'hat{i}', 'hat', i, {**P[i], 'slip': 0}) for i in range(8)]+[(out, 'magda_afraid', 'make', 7, M), (out, 'magda_kind', 'make', 7, {**M, 'kind': 1, 'open': 1.06, 'age': .9})]
    with ProcessPoolExecutor(3 if UP < 4 else 2) as pool:
        for n in pool.map(write, [j for j in jobs if any(j[1].startswith(k) for k in which)]): print(n, flush=True)
if __name__ == '__main__' and sys.argv[2:3] == ['film']: film(OUT, sys.argv[3:] or ['']); sys.exit()
if __name__ == '__main__':
    which = [int(a) for a in sys.argv[3:]] or list(range(8)); small = lambda q: q.reshape(H, UP, W, UP, -1).mean((1, 3)); byte = lambda q: (np.clip(q, 0, 1)*255+.5).astype(np.uint8); S, F, V, tips = np.zeros((H*2, W*4, 4)), np.zeros((H*2, W*4, 4)), [], []
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as pool: L = list(pool.map(make, [i for i in which if i < 8], [P[i] for i in which if i < 8]))+([hand(4)] if len(which) == 8 or 8 in which else [])
    if len(which) == 8: which = range(9)
    for i, G in zip(which, L):
        if i == 8: HS, HF = small(np.dstack([G.C, G.A])), small(np.dstack([G.N[..., 0]*.5+.5, G.N[..., 1]*.5+.5, np.clip(G.O, 0, 1.25)*.8])); G.tip = (0, 0)
        a, b = i//4*H, i % 4*W
        if i < 8: S[a:a+H, b:b+W] = small(np.dstack([G.C, G.A]))
        if i < 8: F[a:a+H, b:b+W] = small(np.dstack([G.N[..., 0]*.5+.5, G.N[..., 1]*.5+.5, np.clip(G.O, 0, 1.25)*.8, 1-G.I*.8]))
        tips.append([round(q, 3) for q in G.tip])
        l = np.array([-.55, -.30, .55]); l /= np.linalg.norm(l); nz = np.sqrt(np.clip(1-(G.N**2).sum(-1), .02, 1)); lit = np.clip(G.N[..., 0]*l[0]+G.N[..., 1]*l[1]+nz*l[2], 0, 1)**1.3*np.clip(G.O, 0, 1.1); V.append(small(G.C**1.6*(.05+1.5*lit[..., None])*np.array([1.15, .92, .70])*G.A[..., None])**.7)
    print('tips', tips)
    if len(sys.argv) > 2 and sys.argv[2] != '-': Image.fromarray(byte(np.concatenate(V, 1))).save(sys.argv[2])
    if len(L) == 9: Image.fromarray(byte(HS), 'RGBA').save(f'{OUT}/hand_skin.webp', quality=82, method=6, exact=True); Image.fromarray(byte(HF), 'RGB').save(f'{OUT}/hand_form.webp', quality=86, method=6); os.makedirs(OUT, exist_ok=True); Image.fromarray(byte(S), 'RGBA').save(f'{OUT}/guests_skin.webp', quality=82, method=6, exact=True); Image.fromarray(byte(F), 'RGBA').save(f'{OUT}/guests_form.webp', quality=86, method=6, exact=True); print([os.path.getsize(f'{OUT}/{q}.webp') for q in ('guests_skin', 'guests_form')])
