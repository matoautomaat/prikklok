"""CHEN'S GARDEN, the rooms inside: entrance, front room, south room, veranda, bar room and the passage to the kitchen, made from the plan (resto_plan.js).

    <python with bpy numpy scipy pillow> resto_in.py [quick] [paint]     -> web/sky/assets/resto_in.pack, resto_in.webp, resto_in_s.webp, resto_light.webp
resto_in_kit.py = the kit, resto_in_tex.py = the painted sheet, resto_in_cast.py = statues and dishes, resto_in_light.py = the light.
What a point of a PILE carries as colour: red = how open it lies, green = daylight, blue = lamps; alpha: below a half = how it shines, above a half = the light it
gives itself. What a point of a SHELL carries: red = which picture of the sheet, green and blue = where the pattern starts and how wide it is, alpha the same.
Meshes: shell_* and room_* (per part of the house), hang (what hangs and sways), glass, chair, armchair, napkin, plate_<kind>, food_<kind>, far_<kind>."""
from resto_in_kit import *
from PIL import Image
from pack3d import pack
W, D, I, RM = P['WINDOWS'], P['DOORS'], P['INNER'], {k: v['box'] for k, v in P['ROOMS'].items()}
fN, fS, fB, fV, hang, gl = pile('room_north'), pile('room_south'), pile('room_bar'), pile('room_veranda'), pile('hang'), pile('glass')
sN, sS, sB, sV = shell_of('shell_north'), shell_of('shell_south'), shell_of('shell_bar'), shell_of('shell_veranda')
MX, WW = RM['front'][0], P['WALL_W']; eN, eS = RM['entry'][1], RM['entry'][3]; z0, z1 = RM['front'][1], RM['south'][3]; bz = RM['bar'][1]; vz0, vz1, vx0 = RM['veranda'][1], RM['veranda'][3], RM['veranda'][0]; BX = RM['bar'][0]; SY = 1.05
sv = D['service']; b0, b1 = P['BAR']['box'], P['BAR']['h']+F; BKX = P['BAR']['back'][0]-.11                                    # BKX: the wall behind the bar
hole = lambda q, k: [min(q[k], q[k+2]), max(q[k], q[k+2]), q[4] if len(q) > 5 and not isinstance(q[5], str) else F, q[5] if not isinstance(q[5], str) else F+q[4]]
hx = lambda q: hole(q, 0); hz = lambda q: hole(q, 1)

# ------------------------------------------------------------------ holes: their inner sides, frames, blinds, sills
def jamb(p, axis, at, a, b, lo, hi, w=TH, r='white', sill=None, dado=True, trim=None):
    f = lambda u, y, k: (at+k, y, u) if axis == 'x' else (u, y, at+k); wood = r in ('wood', 'cherryd')
    def face(u, sg):
        for y0, y1, q, g in ([(lo, DADO, 'wood', shiny(.4)), (DADO, hi, r, 0.)] if dado and lo < DADO else [(lo, hi, r, shiny(.4) if wood else 0.)]): o, e = f(u, y0, -w*sg), f(u, y0, w*sg); quad(p, o, A3(*e)-o, (0, y1-y0, 0), q, g, 1, max(1, round((y1-y0)/.8)))
    s = 1 if axis == 'x' else -1; face(a, s); face(b, -s); o = A3(*f(a, hi, w*s)); quad(p, o, A3(*f(b, hi, w*s))-o, A3(*f(a, hi, -w*s))-o, r, shiny(.4) if wood else 0, max(1, round((b-a)/.9)), 1)
    if sill: m = A3(*f((a+b)/2, lo, 0)); h = (sill[1], .025, (b-a)/2+.03) if axis == 'x' else ((b-a)/2+.03, .025, sill[1]); box(p, m, h, sill[0], shiny(.7), faces='xXyYzZ')
    if trim:                                                     # a frame round the hole on both sides: flat wood with a round edge
        c, t = trim
        for k in (-1, 1):
            for u in (a-t/2, b+t/2): m = A3(*f(u, (lo+hi+t)/2, k*(w+.012))); box(p, m, (.022, (hi-lo+t)/2, t/2) if axis == 'x' else (t/2, (hi-lo+t)/2, .022), c, shiny(.45))
            m = A3(*f((a+b)/2, hi+t/2, k*(w+.012))); box(p, m, (.022, t/2, (b-a)/2) if axis == 'x' else ((b-a)/2, t/2, .022), c, shiny(.45))
            if lo > F+.1: m = A3(*f((a+b)/2, lo-t/2, k*(w+.012))); box(p, m, (.022, t/2, (b-a)/2+t) if axis == 'x' else ((b-a)/2+t, t/2, .022), c, shiny(.45))
def window(p, key, lo, hi, x0, z0, x1, z1, blind=.62):           # frame and blinds, the posts where the house has them; same direction as the wall it is in
    d = A3(x1-x0, 0, z1-z0); L = np.linalg.norm(d); d /= L; nn = A3(-d[2], 0, d[0]); o = A3(x0, 0, z0)-nn*.07; yaw = np.arctan2(-d[2], d[0]); T_ = sorted(sorted(float((A3(q[k], 0, q[k+1])-A3(x0, 0, z0))@d) for k in (0, 2)) for q in PANES[key]); ends = [0]+[e for q in T_ for e in q]+[L]
    for a, b in zip(ends[::2], ends[1::2]): a, b = (a, b) if b-a > .07 else ((a, a+.07) if a < .01 else (b-.07, b) if b > L-.01 else ((a+b)/2-.045, (a+b)/2+.045)); box(p, o+d*(a+b)/2+A3(0, (lo+hi)/2, 0), ((b-a)/2, (hi-lo)/2, .045), 'frame', shiny(.35), yaw, 'xXZ')
    for y, h in ((lo+.04, .04), (hi-.035, .035)): box(p, o+d*L/2+A3(0, y, 0), (L/2, h, .038), 'frame', shiny(.35), yaw, 'YyZ')
    for q, w in ((A3(*o), 1), (A3(*o)+d*L, -1)): quad(p, q+A3(0, lo, 0) if w > 0 else q+nn*.07+A3(0, lo, 0), nn*.07*w, (0, hi-lo, 0), 'white')
    quad(p, o+A3(0, hi, 0)+nn*.07, d*L, -nn*.07, 'white')
    for k in (0, 1): box(p, o+d*(L*k+(-.045 if not k else .045))+nn*.085+A3(0, (lo+hi)/2+.02, 0), (.045, (hi-lo)/2+.06, .014), 'frame', shiny(.35), yaw, 'xXZ')   # white frame on the wall
    box(p, o+d*L/2+nn*.085+A3(0, hi+.045, 0), (L/2+.09, .045, .014), 'frame', shiny(.35), yaw, 'ZyY')
    for a, b in T_: # roller blind, a little uneven; the daylight comes through it
        a, b = a-.02, b+.02; e = o+nn*.055+d*a+A3(0, hi-blind, 0); quad(p, e, d*(b-a), (0, blind, 0), 'blind', .001, 2, 1); box(p, e+d*(b-a)/2, ((b-a)/2, .013, .012), 'white', 0, yaw, 'ZYy'); tube(p, [e+A3(0, blind-.04, 0)+nn*.02, e+A3(0, blind-.04, 0)+nn*.02+d*(b-a)], .036, 6, 'white'); c = e+d*(b-a)*.5+nn*.014; tube(p, [c, c-A3(0, .10, 0)], .003, 3, 'frame'); lathe(p, [(.009, -.02), (.012, 0), (0, .012)], 5, c-A3(0, .11, 0), 'frame')
def win(p, key, back=False, **o): a = W[key]; window(p, key, a[4], a[5], *(a[2:4]+a[:2] if back else a[:4]), **o)
def sill(p, x0, za, x1, zb, y=SY):                               # white marble with a wooden edge
    along = abs(zb-za) > abs(x1-x0); L = max(abs(zb-za), abs(x1-x0)); n = max(1, round(L/1.2)); w = min(abs(zb-za), abs(x1-x0)); xa, xb, zc, zd = min(x0, x1), max(x0, x1), min(za, zb), max(za, zb); quad(p, (xa, y, zd), (xb-xa, 0, 0), (0, 0, zc-zd), 'front', shiny(.85), 1 if along else n, n if along else 1, s=(0, .4) if along else (0, 1), t=(0, 1) if along else (0, .3)); box(p, ((xa+xb)/2, y-.03, (zc+zd)/2), ((xb-xa)/2, .0295, (zd-zc)/2), 'wood', shiny(.5), faces='xXzZy')
def radiator(p, x, z, L, yaw=0.):                                # white, with ribs
    M = turn(yaw); at = A3(x, 0, z); n = max(3, round(L/.13)); box(p, at+A3(0, F+.42, 0), (L/2, .26, .03), 'frame', shiny(.2), yaw, 'xXZ'); box(p, at+A3(0, F+.70, 0)+M@A3(0, 0, .01), (L/2+.01, .012, .055), 'frame', shiny(.3), yaw, 'xXYZ')
    for i in range(n): c = at+M@A3(-L/2+(i+.5)*L/n, 0, .03); V = [c+M@A3(s*.034, y, k) for y in (F+.17, F+.68) for s, k in ((-1, 0), (0, .034), (1, 0))]; p.add(V, [M@A3(s, 0, k) for _ in (0, 1) for s, k in ((-.8, .6), (0, 1), (.8, .6))], uvs('white', [.5]*6, [.5]*6), [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]], shiny(.25))

# ------------------------------------------------------------------ the walls
wall(sN, MX+TH, z0, -.9, z0, [hx(W['north'])]); wall(sN, -.9, z0, 0, z0+.9, [[-.88, -.02, W['corner'][4], W['corner'][5]]]); wall(sN, 0, z0+.9, 0, eN-TH, [hz(W['eastN'])]); wall(sN, 0, eN-TH, MX+TH, eN-TH, [hx(D['north']), hx(I['goldN'])], 'woodwall', dado=False); wall(sN, MX+TH, eN-TH, MX+TH, z0, [hz(D['archN'])])
wall(sN, MX+TH, eN+TH, 0, eN+TH, [hx(D['north']), hx(I['goldN'])], 'woodwall', dado=False); wall(sN, 0, eN+TH, 0, eS-TH, [hz(D['street'])], 'woodwall', dado=False); wall(sN, 0, eS-TH, MX+TH, eS-TH, [hx(I['hall'])], 'woodwall', dado=False); wall(sN, MX+TH, eS-TH, MX+TH, eN+TH, [hz(I['hero'])], 'woodwall', dado=False)
wall(sS, MX+TH, eS+TH, 0, eS+TH, [hx(I['hall'])], 'woodwall', dado=False); wall(sS, 0, eS+TH, 0, z1, [hz(W['eastS'])]); wall(sS, 0, z1, MX+TH, z1, [hx(W['south'])]); wall(sS, MX+TH, z1, MX+TH, eS+TH, [hz(D['archS']), hz(I['ledge'])])
wall(sV, vx0, vz0+TH, MX-TH, vz0+TH, [hx(D['stone'])], 'stone', dado=False, crown=False); wall(sV, MX-TH, vz0+TH, MX-TH, vz1, [hz(D['archS'])], crown=False); wall(sV, MX-TH, vz1, vx0, vz1, [hx(W['gardenE']), hx(D['garden']), hx(W['gardenW'])], crown=False); wall(sV, vx0, vz1, vx0, vz0+TH, [hz(W['west'])], crown=False)
NB = (-7.25, -6.25, F, F+2.3); NW = (-13.75, -12.95, F, F+2.25)                                                                 # the wooden door in the north wall of the bar room, the dark doorway in its corner
wall(sB, BX, bz, MX-TH, bz, [NB, NW]); wall(sB, MX-TH, bz, MX-TH, vz0-TH, [hz(D['archN']), hz(I['hero']), hz(I['ledge'])]); wall(sB, MX-TH, vz0-TH, WW, vz0-TH, [hx(D['stone'])]); SD = (3.42, 4.92); wall(sB, WW, vz0-TH, WW, sv[3], [[*SD, F, F+2.35]]); wall(sB, BX, b0[1]-.06, BX, bz, [], 'plaster')
wall(sB, WW, sv[3]-.06, WW, sv[1], [[sv[1], sv[3], F, F+sv[4]]], 'woodwall', dado=False)                                          # above the service opening
wall(sB, WW-.02, sv[3], D['kitchen'][0], sv[3], [], 'woodwall', dado=False, crown=False); wall(sB, D['kitchen'][0], sv[1]+.02, BX-.02, sv[1]+.02, [], 'woodwall', dado=False, crown=False); wall(sB, D['kitchen'][0]+.012, sv[3], D['kitchen'][0]+.012, sv[1], [[sv[1], sv[3], F, F+D['kitchen'][4]]], 'plaster', dado=False, crown=False)   # the passage; the swing door is the kitchen's
wall(sB, BX-.02, sv[1]-.03, BKX, sv[1]-.03, [], 'woodwall', dado=False, crown=False); wall(sB, BKX, b0[1], BX, b0[1], [], 'woodwall', dado=False, crown=False); flatp(sB, (BX-.02, F, sv[1]+.02), (0, 0, -.05), (0, C-F, 0), 'woodwall', shiny(.4))
def moonwall(): # the wall behind the bar: open at the round window and at the hatch of the kitchen
    za, zb = sv[1]-.03, b0[1]; m = I['moon']; h = hz(I['hatch']); zc, yc, r = (m[1]+m[3])/2, (m[4]+m[5])/2, abs(m[3]-m[1])/2; zl, zr, yl, yh = zc-r-.06, zc+r+.06, yc-r-.06, yc+r+.06; rc = rect(za-zb, C-F); lo = lambda z, y: (za-z, y-F)
    def cell(z_0, z_1, y_0, y_1): piece(sB, [(BKX, y_0, z_1), (BKX, y_0, z_0), (BKX, y_1, z_0), (BKX, y_1, z_1)], (1, 0, 0), [[0, 1, 2], [0, 2, 3]], 'woodwall', rc, [lo(z_1, y_0), lo(z_0, y_0), lo(z_0, y_1), lo(z_1, y_1)], shiny(.4))
    for z_0, z_1, y_0, y_1 in ((zb, zl, F, C), (zl, zr, F, yl), (zl, zr, yh, C), (zr, h[0], F, C), (h[0], h[1], F, h[2]), (h[0], h[1], h[3], C), (h[1], za, F, C)): cell(z_0, z_1, y_0, y_1)
    n = 32; w = (np.arange(n)+.5)/n*TAU; V = [];
    for k in w: c, s_ = np.cos(k), np.sin(k); q = (r+.06)/max(abs(c), abs(s_)); V += [(zc+c*r, yc+s_*r), (zc+c*q, yc+s_*q)]
    for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1)): V.append((zc+a*(r+.06), yc+b*(r+.06)))
    F_ = []; k = 0
    for i in range(n):
        j = (i+1) % n; F_ += [[2*i, 2*j, 2*j+1], [2*i, 2*j+1, 2*i+1]]; a_, b_ = V[2*i+1], V[2*j+1]
        if abs(a_[0]-b_[0]) > 1e-6 and abs(a_[1]-b_[1]) > 1e-6: F_.append([2*i+1, 2*j+1, 2*n+k]); k += 1
    V = np.array(V); P3 = np.c_[np.full(len(V), BKX), V[:, 1], V[:, 0]]; F_ = np.array(F_); nn = np.cross(P3[F_[:, 1]]-P3[F_[:, 0]], P3[F_[:, 2]]-P3[F_[:, 0]])[:, 0]; F_[nn < 0] = F_[nn < 0][:, ::-1]; piece(sB, P3, (1, 0, 0), F_, 'woodwall', rc, [lo(z, y) for z, y in V], shiny(.4))
moonwall()
for q, pl, ax in ((D['north'], fN, 'z'), (D['archN'], fN, 'x'), (D['archS'], fV, 'x'), (D['stone'], fV, 'z')): h = hx(q) if ax == 'z' else hz(q); wood = q is D['north']; jamb(pl, ax, q[1] if ax == 'z' else MX, h[0], h[1], h[2], h[3], TH, 'wood' if wood else 'white', dado=not wood, trim=('rail', .09) if wood else None)
for q, pl, ax in ((I['goldN'], fN, 'z'), (I['hall'], fS, 'z'), (I['ledge'], fB, 'x'), (I['hero'], fB, 'x')): h = hx(q) if ax == 'z' else hz(q); jamb(pl, ax, q[1] if ax == 'z' else MX, h[0], h[1], h[2], h[3], TH, 'wood' if pl is not fB else 'white', sill=('front', .22) if q is I['ledge'] else (('wood', .12) if q is not I['hero'] else ('wood', .27)), dado=False, trim=('rail', .08) if pl is not fB else None)
win(fN, 'north'); window(fN, 'corner', *W['corner'][4:], -.9, z0, 0, z0+.9); win(fN, 'eastN'); win(fS, 'eastS'); win(fS, 'south', True, blind=1.35); win(fV, 'gardenE', True, blind=.42); win(fV, 'gardenW', True, blind=.42); win(fV, 'west', True, blind=.4)
gE, gW, ww = W['gardenE'], W['gardenW'], W['west']; sill(fN, -.36, z0+.8, -.02, eN-TH-.02); sill(fS, -.36, eS+TH+.02, -.02, z1-.02); sill(fN, W['north'][0]-.1, z0+.02, -.95, z0+.24); sill(fS, W['south'][0]-.1, z1-.24, -.36, z1-.02); sill(fV, gE[0]-.05, vz1-.28, gE[2]+.1, vz1-.02); sill(fV, vx0+.02, ww[1]-.1, vx0+.26, ww[3]+.1, ww[4])
for z in (-2.0, -4.6, -7.2, -9.3): radiator(fN, -.07, z, 1.7 if z > -9 else 1.1, -np.pi/2)
for z in (4.2, 6.9, 9.6): radiator(fS, -.07, z, 1.7, -np.pi/2)
for x in (-7.6, -10.4): radiator(fV, x, vz1-.07, 1.6, np.pi)
radiator(fB, -11.9, bz+.06, .9, 0)

# ------------------------------------------------------------------ floors and ceilings
def floor(s, r, x0, z0_, x1, z1_, y=F, g=.98): flatp(s, (x0, y, z1_), (x1-x0, 0, 0), (0, 0, z0_-z1_), r, shiny(g), 22 if QUICK else 36)   # the light of a floor is finer (sun, shade under the tables), that of a ceiling coarser
def ceil(s, x0, z0_, x1, z1_, y=C): flatp(s, (x0, y, z0_), (x1-x0, 0, 0), (0, 0, z1_-z0_), 'ceil', dens=8 if QUICK else 14)
floor(sN, 'white', MX, z0, 0, eS); floor(sS, 'white', MX, eS, 0, z1); floor(sV, 'white', vx0, vz0, MX, vz1); floor(sB, 'marble', BX-.75, bz, MX, vz0); floor(sB, 'tile', D['kitchen'][0], sv[1], WW+.02, sv[3], F+.004, .7)
def tray(s, x0, z0_, x1, z1_, w=.62, h=.13):                     # a lower edge round the ceiling with a moulding; the middle lies higher and gets light from behind the edge
    y = C-.001; a, b, c, d = x0+w, z0_+w, x1-w, z1_-w; ceil(s, x0, z0_, x1, b, y-h); ceil(s, x0, d, x1, z1_, y-h); ceil(s, x0, b, a, d, y-h); ceil(s, c, b, x1, d, y-h); ceil(s, a-.1, b-.1, c+.1, d+.1, y)
    for xa, za, xb, zb in ((c, d, a, d), (c, b, c, d), (a, b, c, b), (a, d, a, b)): # moulding: two steps, seen from the middle of the room
        l = A3(xb-xa, 0, zb-za); n = np.cross(l, (0, 1, 0)); n /= -np.linalg.norm(n); r2 = rect(np.linalg.norm(l), .2); flatp(s, A3(xa, y-h, za)-n*.0, l, (0, .05, 0), 'ceil', rc=r2); flatp(s, A3(xa, y-h+.05, za), l, A3(0, .03, 0)-n*.03, 'ceil', rc=r2, at=(0, .06)); flatp(s, A3(xa, y-h+.08, za)-n*.03, l, (0, h-.08, 0), 'ceil', rc=r2, at=(0, .12))
tray(sN, MX, z0, 0, eN); tray(sS, MX, eS, 0, z1); ceil(sN, MX, eN, 0, eS)
slope = lambda z: 3.58-(z-vz0)/(vz1-vz0)*.46                       # the ceiling of the veranda leans to the garden, white with white beams
flatp(sV, (vx0, slope(vz0), vz0), (MX-vx0, 0, 0), (0, slope(vz1)-slope(vz0), vz1-vz0), 'ceil')
for x in np.linspace(vx0+.02, MX-.10, 8):
    for k, (u, n) in enumerate((((.10, 0, 0), None), ((0, 0, 0), 1), ((0, 0, 0), -1))):
        a, b = A3(x, slope(vz0)-.13, vz0+TH), A3(x, slope(vz1)-.13, vz1); l = b-a
        if k == 0: flatp(sV, a-A3(.05, 0, 0), (.10, 0, 0), l, 'ceil')
        else: quad(fV, a-A3(.05, 0, 0) if n > 0 else b+A3(.05, 0, 0), l if n > 0 else -l, (0, .13, 0), 'white', 0, 6, 1); 
box(fV, ((vx0+MX)/2, slope((vz0+vz1)/2)-.17, (vz0+vz1)/2), ((MX-vx0)/2, .05, .06), 'white', 0, faces='yzZ')
HANG = []                                                        # where the cloth is held up: the small spots hang there
def cloth(p, x0, z0_, x1, z1_, inn=2.0, long=4, short=2, yw=2.98, y=C-.05, ns=5, nt=7): # white cloth: from points in the middle of the ceiling every sail hangs down to the wall, hollow between two points
    ix0, ix1, iz0, iz1 = x0+inn, x1-inn, z0_+inn, z1_-inn; L = lambda a, b, n: [a+(b-a)*k/n for k in range(n+1)]; ring = lambda X0, Z0, X1, Z1: [(X1, z) for z in L(Z0, Z1, long)]+[(x, Z1) for x in L(X1, X0, short)[1:]]+[(X0, z) for z in L(Z1, Z0, long)[1:]]+[(x, Z0) for x in L(X0, X1, short)[1:-1]]
    I_, O = [np.array(q) for q in (ring(ix0, iz0, ix1, iz1), ring(x0, z0_, x1, z1_))]; n = len(I_); HANG.extend(map(tuple, I_)); s_, t_ = np.meshgrid(np.linspace(0, 1, ns+1), np.linspace(0, 1, nt+1)); q = 4*t_*(1-t_)
    for k in range(n):
        a, b, c, d = I_[k], I_[(k+1) % n], O[k], O[(k+1) % n]; s2 = s_+(1-s_)*q*.34; P_ = ((a*(1-t_[..., None])+b*t_[..., None])*(1-s2[..., None])+(c*(1-t_[..., None])+d*t_[..., None])*s2[..., None]); yy = y+(yw-y)*s_**1.15-q*(.025+.13*np.sin(np.pi*np.clip(s_, 0, 1))**.9*(1-.25*s_)); V = np.stack([P_[..., 0], yy, P_[..., 1]], -1)
        N_ = np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0)); N_ /= np.linalg.norm(N_, axis=-1, keepdims=True); N_ *= -np.sign(N_[..., 1:2]+1e-9); g = np.arange((ns+1)*(nt+1)).reshape(nt+1, ns+1); F_ = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3); W_ = V.reshape(-1, 3)
        if np.cross(W_[F_[0, 1]]-W_[F_[0, 0]], W_[F_[0, 2]]-W_[F_[0, 0]])[1] > 0: F_ = F_[:, ::-1]
        p.add(W_, N_.reshape(-1, 3), uvs('cloth', s_.ravel(), t_.ravel(), 14), F_, glow(.05))
CX = b0[0]+.12; cloth(pile('room_cloth'), CX, bz+.02, MX-TH, vz0-TH-.01); ceil(sB, D['kitchen'][0], bz, MX, vz0)
def spot(p, x, z, y=C): lathe(p, [(.045, y-.02), (.076, y-.002)], 9, (x, 0, z), 'frame', shiny(.6)); lathe(p, [(0, y-.016), (.046, y-.019)], 9, (x, 0, z), 'glow', glow(1)); LAMPS.append((x, y-.05, z, .55, 's'))
LAMPS = []                                                       # what gives light in the evening: x, y, z, how much, kind (p = ball, s = down)
for p, l in ((fN, [(-1.7, -2.4), (-1.7, -5.2), (-1.7, -8.4), (-3.7, -3.8), (-3.7, -6.9), (-3.7, -9.3)]), (fS, [(-1.7, 4.6), (-1.7, 7.0), (-1.7, 9.3), (-3.7, 4.3), (-3.7, 6.4), (-3.7, 9.2)]), (fN, [(-1.3, .5), (-1.3, 2.0), (-3.6, .5), (-3.6, 2.0)])): [spot(p, x, z) for x, z in l]
for x in (-6.9, -9.7, -12.6, -15.2):
    for z in (6.9, 9.6): spot(fV, x, z, slope(z)-.002)
for x, z, r in ((-2.6, -6.2, .10), (-2.6, 7.7, .10), (-8.9, .1, .13)): lathe(fN if z < 0 else fS if x > -5 else fB, [(0, C-.03), (r*.8, C-.028), (r, C-.012), (r, C-.002)], 14, (x, 0, z), 'frame', shiny(.3)); lathe(fN if z < 0 else fS if x > -5 else fB, [(r*.35, C-.034), (r*.72, C-.031)], 14, (x, 0, z), 'grey')   # a loudspeaker, a round vent

# ------------------------------------------------------------------ furniture
ROOM = dict(front=(fN, sN), south=(fS, sS), veranda=(fV, sV), bar=(fB, sB))
def edge_ring(p, c, M, w, h, y0, y1, r=.035, reg='rail'):        # the round edge of a square table top: soft corners
    pts = []; k = 2
    for sx, sz, a0 in ((1, 1, 0), (1, -1, 1), (-1, -1, 2), (-1, 1, 3)): pts += [(sx*(w-r)+r*np.sin(a0*np.pi/2+q), sz*(h-r)+r*np.cos(a0*np.pi/2+q), a0*np.pi/2+q) for q in np.linspace(0, np.pi/2, k)]
    n = len(pts); V, N_, U = [], [], []; prof = ((-.028, y0, -.6), (0, y0+.016, -.1), (0, y1-.012, .15), (-.012, y1, .9))
    for o, y, up in prof:
        for i, (a, b, q) in enumerate(pts): V.append(c+M@A3(a+np.sin(q)*o, 0, b+np.cos(q)*o)+A3(0, y, 0)); nn = A3(np.sin(q), up, np.cos(q)); N_.append(M@(nn/np.linalg.norm(nn))); U.append((i/n, (y-y0)/(y1-y0)))
    F_ = []
    for j in range(len(prof)-1):
        for i in range(n): o, e = j*n+i, j*n+(i+1) % n; F_ += [[o, e, e+n], [o, e+n, o+n]]
    U = np.array(U); p.add(V, N_, uvs(reg, U[:, 0], U[:, 1]), F_, shiny(.7)); return [(a+np.sin(q)*-.012, b+np.cos(q)*-.012) for a, b, q in pts]
def feet(p, at, M, reach, rad, n=4, seg=6):                      # a turned column on curved feet, as in the photographs: a vase in the middle, feet that curl up at their ends
    name = f'foot{n}_{round(reach*100)}'
    def make(q_):
        lathe(q_, [(rad*1.75, .17), (rad*.80, .27), (rad*1.4, .45), (rad*.75, .58), (rad*2.1, TOP-F-.045)], seg, (0, 0, 0), 'cherryd', shiny(.7))
        for i in range(n): a = (i+.5)*TAU/4 if n == 4 else (0 if i else np.pi); d = A3(np.sin(a), 0, np.cos(a)); q = lambda r, y: (d[0]*r, y, d[2]*r); tube(q_, [q(rad*.5, .20), q(reach*.55, .160), q(reach*.88, .040), q(reach*1.13, .034)], [.042, .036, .026, .016], 4, 'cherryd', shiny(.65))
    proto(name, make); copy(name, p.name, at[0], F, at[2], float(np.arctan2(M[0, 2], M[0, 0])))
def table(p, s, kind, x, z, yaw):
    K = P['KINDS'][kind]; M = turn(yaw); at = A3(x, 0, z); y = TOP
    if 'r' in K:
        r = K['r']; n = 32 if r > .7 else 26; lathe(p, [(r-.045, y-.052), (r-.006, y-.040), (r, y-.026), (r-.004, y-.010), (r-.016, y)], n, (x, 0, z), 'rail', shiny(.8), v=[0, .3, .5, .8, 1]); disc(s, x, y, z, r-.016, 'table', shiny(.94), n, 44)
        if r > .7: lathe(p, [(.44, y), (.452, y+.010), (.452, y+.024), (.44, y+.032)], 28, (x, 0, z), 'rail', shiny(.8)); disc(s, x, y+.032, z, .44, 'table', shiny(.94), 28, 44)
        feet(p, at, M, .46 if r > .7 else .36, .085 if r > .7 else .07); return
    hx_, hz_ = K['hx'], K['hz']; n = 2 if hx_ > 1 else 1
    for i in range(n): # a long table is two tables side by side
        c = at+M@A3((i-(n-1)/2)*2*hx_/n, 0, 0); w = hx_/n-.003; ring = np.array(edge_ring(p, c, M, w, hz_, y-.05, y)); V = c+np.c_[ring[:, 0], np.zeros(len(ring)), ring[:, 1]]@M.T+A3(0, y, 0); m = len(V); piece(s, np.r_[V, [c+A3(0, y, 0)]], (0, 1, 0), [[m, i_, (i_+1) % m] for i_ in range(m)], 'table', rect(2*w, 2*hz_, 44), np.r_[ring+(w, hz_), [[w, hz_]]], shiny(.94))
        box(p, c+A3(0, y-.085, 0), (w-.09, .036, hz_-.09), 'cherryd', shiny(.4), yaw, 'xXzZ')
        for e in ((-w*.58, w*.58) if kind == 'four' or n > 1 else (0,)): feet(p, c+M@A3(e if kind == 'four' or n > 1 else 0, 0, 0), M, .30, .05, 2 if kind == 'four' or n > 1 else 4)
def pad(p, w, h, prof, M, at, r, cr=.05, k=3, bend=0., a=shiny(.30), flip=False, u=(0, 1), v=(0, 1), taper=0.): # a cushion: rings of a square with round corners. prof: [how far in from the edge, depth, direction outwards 0..1 (0 = flat front)]
    V, N_, U, F_ = [], [], [], []; n = 0
    for j, (ins, dep, out) in enumerate(prof):
        ww_, hh = w-ins, h-ins; c = min(max(cr-ins*.5, .006), ww_*.95, hh*.95); ring = []
        for sx, sy, a0 in ((1, 1, 0), (1, -1, 1), (-1, -1, 2), (-1, 1, 3)): ring += [(sx*(ww_-c)+c*np.sin(a0*np.pi/2+q), sy*(hh-c)+c*np.cos(a0*np.pi/2+q), a0*np.pi/2+q) for q in np.linspace(0, np.pi/2, k)]
        n = len(ring)
        for x, y, q in ring:
            t = y/h; x *= 1-taper*(t*.5+.5); V.append((x, y, dep+bend*t*t*np.sign(1))); s_ = np.sqrt(max(0., 1-out*out)); N_.append((np.sin(q)*out, np.cos(q)*out-2*bend*t/h*s_*np.sign(prof[-1][1]-prof[0][1]+1e-9)*0, s_*(1 if dep >= 0 else -1))); U.append((u[0]+(.5+.5*x/w)*(u[1]-u[0]), v[0]+(.5+.5*y/h)*(v[1]-v[0])))
    for j in range(len(prof)-1):
        for i in range(n): o, e = j*n+i, j*n+(i+1) % n; F_ += [[o, e, e+n], [o, e+n, o+n]]
    o = len(V)-n; F_ += [[o, o+i, o+i+1] for i in range(1, n-1)]; V, N_, U, F_ = np.array(V), np.array(N_), np.array(U), np.array(F_); N_ /= np.linalg.norm(N_, axis=1, keepdims=True)
    if flip: F_ = F_[:, ::-1]
    p.add(V@M.T+A3(*at), N_@M.T, uvs(r, U[:, 0], U[:, 1]), F_, a)
def rotx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def cushion(p, O, prof, warp, regs, split, a=shiny(.22)):            # something upholstered: the outline O (x, y) from the back over the edge to the front. prof: [how far in from the edge, depth]; warp bends it; regs: paint of the back and of the front, they meet at ring split
    O = np.array(O, float); e = np.roll(O, -1, 0)-O; e /= np.linalg.norm(e, axis=1, keepdims=True); m = e+np.roll(e, 1, 0); m = np.c_[m[:, 1], -m[:, 0]]; m /= np.maximum((m*m).sum(1)/2, .9)[:, None]; area = (O[:, 0]*np.roll(O[:, 1], -1)-np.roll(O[:, 0], -1)*O[:, 1]).sum(); m *= np.sign(area); n, k = len(O), len(prof)
    R2 = [O-m*ins for ins, _ in prof]; P2 = np.concatenate(R2+[[R2[0].mean(0)], [R2[-1].mean(0)]]); D_ = np.r_[np.repeat([d for _, d in prof], n), prof[0][1]*1.06, prof[-1][1]*1.06]; V = np.array([warp(x, y, d) for (x, y), d in zip(P2, D_)]); F_ = []
    for r in range(k-1):
        for q in range(n): o, u = r*n+q, r*n+(q+1) % n; F_ += [[o, u, u+n], [o, u+n, o+n]]
    F_ += [[k*n, (q+1) % n, q] for q in range(n)]+[[k*n+1, (k-1)*n+q, (k-1)*n+(q+1) % n] for q in range(n)]; F_ = np.array(F_); F_ = F_ if area > 0 else F_[:, ::-1]
    c = np.cross(V[F_[:, 1]]-V[F_[:, 0]], V[F_[:, 2]]-V[F_[:, 0]]); N_ = np.zeros_like(V); [np.add.at(N_, F_[:, q], c) for q in range(3)]; N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); lo, hi = O.min(0), O.max(0); U = (P2-lo)/(hi-lo)*.92+.04; ring = np.where(np.arange(len(V)) < k*n, np.arange(len(V))//n, np.where(np.arange(len(V)) == k*n, 0, k)); low = ring[F_].min(1) < split
    for side, reg_ in ((low, regs[0]), (~low, regs[1])): u, inv = np.unique(F_[side], return_inverse=True); p.add(V[u], N_[u], uvs(reg_, U[u, 0], U[u, 1]), inv.reshape(-1, 3), a)
def arc(cx, cy, r, a0, a1, n): return [(cx+r*np.cos(q), cy+r*np.sin(q)) for q in np.linspace(a0, a1, n)]
def chair(p, arms, far=False):                                   # cream leather over soft cushions: a back with a round top that leans and bends round you, dark tapered legs. It looks to +z, 0,0 is where you sit
    H = P['SEAT_H']; w = .240 if arms else .218; q = np.pi/2; r = .095; top, low = H+.475, H-.075; k = 3 if far else 5   # the front side of the back lies .21 behind the middle at the height of the seat
    out = arc(w-r, top-r, r, 0, q, k)+([] if far else [(0, top+.012)])+arc(-w+r, top-r, r, q, 2*q, k)+([(-w+.002, H+.10)] if not far else [])+[(-w+.016, low+.03), (-w+.04, low), (w-.04, low), (w-.016, low+.03)][1 if far else 0:3 if far else 4]+([(w-.002, H+.10)] if not far else [])
    def warp(x, y, d): t = (y-low)/(top-low); s_ = y-H; return (x, y, -.250+d*(1.12-.32*t)-.13*s_-.12*max(s_, 0)**2+.026*(x/w)**2*np.clip(t*2.2, 0, 1))
    cushion(p, out, [(.030, -.040), (0, -.004), (.026, .036)] if far else [(.075, -.050), (.020, -.041), (0, -.010), (.004, .014), (.034, .036)], warp, ('rear', 'back'), 1 if far else 2)
    sq = lambda W_, D_, c, n_: arc(W_-c, D_-c, c, 0, q, n_)+arc(-W_+c, D_-c, c, q, 2*q, n_)+arc(-W_+c, -D_+c, c, 2*q, 3*q, n_)+arc(W_-c, -D_+c, c, 3*q, 4*q, n_)
    cushion(p, sq(w+.004, .232, .055, 2 if far else 3), [(.012, -.095), (.012, .016)] if far else [(.012, -.095), (0, -.060), (.004, -.004), (.045, .024)], lambda x, y, d: (x, H-.012+d-.05*max(0, y-.10)**1.5, -y+.012), ('side', 'seat'), 0 if far else 2)
    if arms: # the arm rests run down from the back to the front
        side_ = [(-.235, H-.10), (.215, H-.10)]+arc(.170, H+.120, .058, 0, q, 2 if far else 4)+[(-.05, H+.205), (-.235, H+.255)]
        for s in (-1, 1): cushion(p, [(z_, y) for z_, y in side_], [(.010, -.028), (.008, .028)] if far else [(.022, -.034), (0, -.018), (0, .018), (.022, .034)], (lambda s: lambda z_, y, d: (s*(w+.030+d+.012*(z_/.23)), y, z_))(s), ('arm', 'arm'), 0)
    for sx in (-1, 1): tube(p, [(sx*(w-.030), H-.10, .185), (sx*(w-.022), 0, .205)], [.024, .014], 3 if far else 4, 'leg', shiny(.5)); tube(p, [(sx*(w-.032), H-.10, -.215), (sx*(w-.028), .16, -.235), (sx*(w-.022), 0, -.275)][::2 if far else 1], [.024, .020, .014][::2 if far else 1], 3 if far else 4, 'leg', shiny(.5))
chair(pile('chair'), 0); chair(pile('armchair'), 1); chair(pile('chair_s'), 0, True); chair(pile('armchair_s'), 1, True); n0 = pile('napkin')
for y, s, r in ((.0, 1., 0), (.0075, .93, .03), (.015, .86, .0)): box(n0, (r*.1, y+.0045, r*.05), (.052*s, .0042, .100*s), 'white', 0, r, 'xXYzZ', rs={'Y': 'napkin'})
def wineglass(x, y, z): # thin, stands in the glass mesh
    proto('wine', lambda p: (lathe(p, [(.033, .003), (.004, .014), (.004, .105)], 4, (0, 0, 0), 'glass', [.22, .3, .45]), lathe(p, [(.004, .105), (.041, .150), (.031, .23)], 7, (0, 0, 0), 'glass', [.5, .34, .85]))); copy('wine', 'glass', x, y, z)
def cruet(p, x, z, yaw, y=TOP):                                  # blue and white: a scalloped dish with oil, vinegar, salt and pepper, and a small glass with green
    def make(p):
        q = lambda a, b: (a, 0, b); lathe(p, [(.05, .002), (.088, .017), (0, .009)], 9, q(0, 0), 'porcelain', shiny(.7), squash=(1.25, .8)); lathe(p, [(.0885, .016), (.083, .0185)], 9, q(0, 0), 'blue', shiny(.7), squash=(1.25, .8))
        for a, h, c in ((-.045, .085, 'porcelain'), (.0, .098, 'porcelain'), (.045, .08, 'blue')): lathe(p, [(.021, .012), (.022, .034), (.012, h*.72)], 5, q(a, 0), 'porcelain', shiny(.7)); lathe(p, [(.0238, .025), (.0238, .043)], 5, q(a, 0), 'blue', shiny(.7)); lathe(p, [(.014, h*.70), (.0, h*1.03)], 5, q(a, 0), c, shiny(.7))
        lathe(p, [(.026, .002), (.030, .055)], 6, q(.125, .02), 'ice', shiny(.9)); g_ = A3(*q(.125, .02))
        for i in range(5): e = A3(np.cos(i*1.35), 0, np.sin(i*1.35)); w = A3(-e[2], 0, e[0])*.017; a_, b_, t_ = g_+A3(0, .05, 0)-w, g_+A3(0, .05, 0)+w, g_+e*.050+A3(0, .11+.025*(i % 2), 0); p.add([a_+e*.012, b_+e*.012, t_], [(e[0], .6, e[2])]*3, uvs('leaf', [0, 0, 1], [0, 1, .5]), [[0, 1, 2], [1, 0, 2]], 0)
    proto('cruet', make); copy('cruet', p.name, x, y, z, yaw)
ARMS = {'round', 'round4'}; seats, SPOT = [], {}
for id_, room, x, z, t, kind in P['TABLES']: p, s = ROOM[room]; table(p, s, kind, x, z, t); SPOT[id_] = (p, x, z, t, kind)
def placemat(p, m, r, f, w=.205, h=.15):                          # thick beige mat with a bound edge, cutlery painted on it
    def make(p):
        quad(p, (-w, .006, h), (2*w, 0, 0), (0, 0, -2*h), 'mat', shiny(.1)); a = [(-w, .0062, h), (w, .0062, h), (w, .0062, -h), (-w, .0062, -h)]; b = [(q[0]*1.018, .0004, q[2]*1.025) for q in a]
        p.add(b+a, [(q[0]*3, .5, q[2]*4) for q in a]*2, uvs('mat', [.5]*8, [.45]*8), [[i, (i+1) % 4, (i+1) % 4+4] for i in range(4)]+[[i, (i+1) % 4+4, i+4] for i in range(4)], 0)
    proto('mat', make); copy('mat', p.name, m[0], TOP, m[2], float(np.arctan2(f[0], f[2]))+np.pi)
for s in P['SEATS']:
    p, x, z, t, kind = SPOT[s['table']]; seats.append((s['x'], s['z'], s['yaw'], kind in ARMS)); yaw = s['yaw']; f = A3(np.sin(yaw), 0, np.cos(yaw)); r = A3(-f[2], 0, f[0]); K = P['KINDS'][kind]; hz_ = np.hypot(s['x']-x, s['z']-z)-K['r'] if 'r' in K else .72-K['hz']; m = A3(s['x'], 0, s['z'])+f*(hz_+.045+.15); placemat(p, m, r, f); s_ = m+r*.165+f*.155; wineglass(s_[0], TOP+.002, s_[2])
for id_, (p, x, z, t, kind) in SPOT.items():                     # the cruet stands at the wall end, on the turning plate, or in the middle
    M = turn(t); K = P['KINDS'][kind]
    if 'r' in K: cruet(p, x+.05, z, .4, TOP+(.032 if kind == 'round' else 0))
    else: e = (1 if x > -2 or id_ == 'b4' else -1)*(K['hx']-.12) if abs(np.sin(t)) < .5 else (1 if z > 8 else -1 if id_ in ('v3', 'v5') else 0)*(-(K['hx']-.12)); c = M@A3(e if kind != 'small' else 0, 0, 0); cruet(p, x+c[0], z+c[2], t+np.pi/2)
_, x, z, *_ = SPOT['b1']; lathe(fB, [(.03, TOP+.034), (.075, TOP+.06), (.085, TOP+.10), (.04, TOP+.15), (.05, TOP+.17)], 16, (x-.18, 0, z-.1), 'jade', shiny(.9))   # the green glass vase on the turning plate
def cooler(p, x, z):                                             # brass wine cooler: a real bucket with a rolled edge and two rings, on a turned stand with three feet
    def make(p):
        lathe(p, [(.030, .10), (.042, .12), (.018, .17), (.030, .36), (.017, .43), (.045, .595), (.080, .605), (.108, .80), (.117, .855), (.129, .868), (.112, .874), (.100, .72), (0, .70)], 12, (0, 0, 0), 'brass', shiny(1))
        for i in range(3): a = i*TAU/3+.4; d = A3(np.sin(a), 0, np.cos(a)); tube(p, [A3(0, .13, 0)+d*.02, A3(0, .09, 0)+d*.09, A3(0, .012, 0)+d*.16], [.014, .012, .014], 4, 'brass', shiny(1))
        for s in (-1, 1): c = A3(s*.122, .80, 0); tube(p, [c+A3(s*.012*np.sin(q*.5), -.034+.034*np.cos(q), .034*np.sin(q)) for q in np.linspace(0, TAU, 8)], .0055, 3, 'brass', shiny(1))
    proto('cooler', make); copy('cooler', p.name, x, F, z, x*3)
for x, z in P['COOLERS']: cooler((fN if z < 0 else fS) if x > MX else fV if z > vz0 else fB, x, z)

# ------------------------------------------------------------------ lamps
FADE = []                                                        # boxes round every loose thing, so it can fade when it stands before the lens: x, z, hx, hz, yaw, from, to
def hatlamp(x, z, y=1.86, top=C):                                # small hanging lamp with a bamboo hat, on a wooden rose
    def make(p):
        m = C-.87; lathe(p, [(0, .825), (.10, .838), (.11, .868)], 10, (0, 0, 0), 'wood', shiny(.4)); lathe(p, [(.236, y+.158-m), (.225, y+.176-m), (.13, y+.245-m), (.040, y+.340-m), (0, y+.375-m)], 15, (0, 0, 0), 'hat', shiny(.25)); lathe(p, [(.03, y+.30-m), (.234, y+.158-m)], 12, (0, 0, 0), 'hat', [glow(.34), glow(.08)]); lathe(p, [(0, y-.004-m), (.062, y+.006-m), (.070, y+.10-m), (.066, y+.19-m)], 10, (0, 0, 0), 'shade', [glow(1), glow(1), glow(.92), glow(.62)], v=[0, .08, .55, 1]); tube(p, [(0, .83, 0), (0, y+.35-m, 0)], .006, 3, 'dark')
    proto('hatlamp', make); copy('hatlamp', 'hang', x, top-.87, z, x*2+z); yy = y+top-C; LAMPS.append((x, yy+.08, z, .9, 'h')); FADE.append((x, z, .25, .25, 0, yy-.02, top))
TB = {t[0]: t for t in P['TABLES']}
for k in ('f1', 'f2', 'f3', 's1', 's2', 's3'): hatlamp(-1.05, TB[k][3])
for k in ('v1', 'v2'): hatlamp(TB[k][2], TB[k][3], top=slope(TB[k][3]))
for z in (6.35, 7.75): hatlamp(TB['v3'][2], z, top=slope(z))
hatlamp(TB['v5'][2], TB['v5'][3], top=slope(TB['v5'][3]))
def drum(p, x, y, z, on, r=.088, h=.24, e=.8): lathe(p, [(0, y), (r*.96, y+.006), (r, y+h*.5), (r*.97, y+h)], 9, (x, 0, z), 'shade', [glow(on*e), glow(on*e), glow(on*e*.95), glow(on*e*.7)] if on > .3 else [glow(.16)]*4, v=[0, .06, .5, 1]); lathe(p, [(r*1.05, y+h-.03), (r*1.24, y+h-.01), (0, y+h+.05)], 9, (x, 0, z), 'dark', shiny(.4))
def biglamp(x, z, k=1.22):                                       # carved beams with nine drums and four carved boxes
    p = fB; y = C-.72; b = lambda cx, cz, hx_, hz_, yy=y+.33, hy=.034: box(p, (x+cx*k, yy, z+cz*k), (hx_*k, hy, hz_*k), 'beam', shiny(.4), faces='xXyYzZ')
    for q in (-.62, 0, .62): b(q, 0, .030, .82); b(0, q*1.1, .74, .030, y+.36)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box(p, (x+sx*.31*k, y+.225, z+sz*.35*k), (.21*k, .10, .23*k), 'carve', shiny(.45), faces='xXyzZ'); box(p, (x+sx*.31*k, y+.095, z+sz*.35*k), (.165*k, .035, .18*k), 'carve', shiny(.45), faces='xXyzZ'); quad(p, (x+(sx*.31-.12)*k, y+.058, z+(sz*.35-.13)*k), (.24*k, 0, 0), (0, 0, .26*k), 'shade', glow(.30), s=(.2, .8), t=(.4, .6))
        for q in (-.52, .52): tube(p, [(x+sx*.52*k, y+.36, z+q*k), (x+sx*.52*k, C, z+q*k)], .012, 4, 'dark', shiny(.4))
    lathe(p, [(.20, C-.05), (.22, C-.03), (.22, C)], 16, (x, 0, z), 'dark', shiny(.4)); lathe(p, [(0, C-.052), (.20, C-.05)], 16, (x, 0, z), 'dark'); ons = [1, .2, .9, .2, 1, .2, .2, 1, .2]
    for i, (dx, dz) in enumerate((a, b_) for a in (-.62, 0, .62) for b_ in (-.68, 0, .68)): yy = y-.02 if (dx or dz) else y-.10; drum(p, x+dx*k, yy, z+dz*k, ons[i], .105, .27); LAMPS.append((x+dx*k, yy+.08, z+dz*k, 1.25, 'p')) if ons[i] > .3 else None
BL = [(-8.9, -3.5), (-8.9, 2.0)]; [biglamp(*q) for q in BL]; LAMPS += [(x, C-.62, z, 1.0, 'u') for x, z in BL]; FADE += [(x, z, .95, 1.05, 0, C-.86, C) for x, z in BL]
lg = I['ledge']; lz0, lz1 = lg[1], lg[3]; lm = (lz0+lz1)/2; box(fB, (MX, lg[5]-.17, lm), (.03, .055, (lz1-lz0)/2-.04), 'beam', shiny(.4), faces='xXyYzZ')                                       # the ledge with its four yellow lamps on a carved beam
for i in range(4): z = lz0+.28+i*(lz1-lz0-.56)/3; drum(fB, MX, 2.12, z, 1, .066, .21); tube(fB, [(MX, 2.36, z), (MX, lg[5]-.22, z)], .006, 4, 'dark'); LAMPS.append((MX, 2.2, z, .45, 'p'))
for x, z in HANG: tube(fB, [(x, C-.03, z), (x, C-.30, z)], .007, 3, 'steel', shiny(1)); lathe(fB, [(.034, C-.385), (.030, C-.32), (0, C-.288)], 7, (x, 0, z), 'steel', shiny(1)); lathe(fB, [(0, C-.378), (.033, C-.384)], 7, (x, 0, z), 'glow', glow(1)); LAMPS.append((x, C-.42, z, .8, 's'))

# ------------------------------------------------------------------ the bar
bx0, bz0, bx1, bz1 = b0; y = b1; L = bz1-bz0; mz = (bz0+bz1)/2
flatp(sB, (bx1, F, bz1), (0, 0, -L), (0, y-.40-F, 0), 'front', shiny(.6), 44); flatp(sB, (bx1+.09, y-.38, bz1+.02), (0, 0, -L-.04), (0, .33, 0), 'front', shiny(.7), 44); box(fB, (bx1-.01, y-.215, mz), (.10, .165, L/2+.02), 'front', shiny(.7), faces='zZ'); quad(fB, (bx1-.0, y-.382, bz1), (0, 0, -L), (.088, 0, 0), 'glow', glow(1), 5, 1); box(fB, (bx1+.075, y-.392, mz), (.014, .012, L/2+.02), 'front', shiny(.5), faces='XxyzZ')   # the light under the top
box(fB, (bx1+.012, F+.05, mz), (.014, .05, L/2+.02), 'steel', shiny(.9), faces='XYzZ')
for i in range(5): # frames of plaster: a large one with a small one in it
    a, b = bz0+.09+i*L/5, bz0-.09+(i+1)*L/5; m = (a+b)/2; q = .22
    for yy, h, za, zb in ((F+.15, .016, a, b), (y-.46, .016, a, b), (F+.27, .010, m-q, m+q), (y-.58, .010, m-q, m+q)): box(fB, (bx1+.012, yy, (za+zb)/2), (.016, h, (zb-za)/2), 'white', shiny(.3), faces='XyY')
    for zz, ya, yb, h in ((a, F+.15, y-.46, .016), (b, F+.15, y-.46, .016), (m-q, F+.27, y-.58, .010), (m+q, F+.27, y-.58, .010)): box(fB, (bx1+.012, (ya+yb)/2, zz), (.016, (yb-ya)/2, h), 'white', shiny(.3), faces='XzZ')
tw_ = (bx1-bx0)/2+.13; flatp(sB, ((bx0+bx1)/2+.03-tw_, y, bz1+.07), (2*tw_, 0, 0), (0, 0, -L-.12), 'table', shiny(.95), 44); box(fB, ((bx0+bx1)/2+.03, y-.026, mz+.005), (tw_, .026, L/2+.065), 'rail', shiny(.8), faces='xXyzZ')
box(fB, ((bx0+bx1)/2, (F+y)/2-.03, bz1), ((bx1-bx0)/2, (y-F)/2-.03, .01), 'front', shiny(.6), faces='Z'); quad(fB, (bx0, F, bz0), (0, 0, L), (0, y-F-.05, 0), 'wood', shiny(.3), 4, 1)
flatp(sB, (BX, F, bz0-.06), (bx1+.12-BX, 0, 0), (0, 3.26-F, 0), 'woodwall', shiny(.4)) if False else None
box(fB, ((BX+bx1+.12)/2, (F+3.3)/2, bz0-.03), ((bx1+.12-BX)/2, (3.3-F)/2, .03), 'woodwall', shiny(.45), faces='XzZ')               # the wooden end of the bar in the north
# behind the bar: low cupboards with a steel top; bottles left and right of the round window and the hatch
flatp(sB, (BKX+.52, F, bz1-.02), (0, 0, -L+.02), (0, .88, 0), 'dado', shiny(.42), fit=fits(L, 2.16, 2)); flatp(sB, (BKX, F+.92, bz1-.02), (.55, 0, 0), (0, 0, -L+.02), 'ceil', shiny(.9)); box(fB, (BKX+.275, F+.90, mz), (.28, .02, L/2), 'steel', shiny(1), faces='XyzZ')
def bottle(p, x, y, z, h, w, k, seg=6): # 8 kinds beside each other on the sheet; high and wide in steps, so there are few shapes
    name = 'bottle' if seg < 8 else 'bottle_n'
    def make(p):
        if seg < 8: lathe(p, [(.035, 0), (.035, .165), (.014, .215), (.0135, .29), (0, .30)], 6, (0, 0, 0), 'bottle', shiny(.93), s=(.004, .121), v=[0, .52, .68, .98, 1], start=-1.2)
        else: lathe(p, [(.034, 0), (.036, .02), (.035, .165), (.0145, .215), (.0125, .275), (.015, .28), (.014, .30), (0, .30)], 10, (0, 0, 0), 'bottle', shiny(.93), s=(.004, .121), v=[0, .06, .52, .66, .88, .9, .98, 1], start=-1.2)
    proto(name, make); copy(name, p.name, x, y, z, x*7+z*3 if seg < 8 else .3, h/.30, k*64)
def shelf(za, zb, yy, d=.24, n=0, h0=.22, h1=.32):
    box(fB, (BKX+d/2, yy-.012, (za+zb)/2), (d/2, .012, (zb-za)/2), 'rail', shiny(.6), faces='XYyzZ'); quad(fB, (BKX+.012, yy-.03, zb-.02), (0, 0, za-zb+.04), (0, .012, 0), 'glow', glow(.7))
    for i in range(n): bottle(fB, BKX+d*.5+rng.uniform(-.03, .03), yy, za+.06+i*(zb-za-.12)/max(1, n-1), rng.uniform(h0, h1), .034*rng.uniform(.85, 1.2), int(rng.integers(8)), 7)
mo, ha = I['moon'], hz(I['hatch']); m0, m1 = min(mo[1], mo[3])-.16, max(mo[1], mo[3])+.12; k0, k1 = ha[0]-.10, ha[1]+.12
for yy in (F+1.32, F+1.74, F+2.16): shelf(bz0+.03, m0, yy, n=11)
for yy in (F+1.32, F+1.74, F+2.16): shelf(m1, k0, yy, n=3)
shelf(k0, k1, ha[3]+.16, n=9); LAMPS += [(BKX+.12, F+1.70, (bz0+m0)/2, .35, 'p'), (BKX+.12, F+2.12, (m1+k0)/2, .22, 'p'), (BKX+.3, F+2.9, -3.2, .7, 'p')]
# coffee machine, taps, crates and glasses on the low cupboard
cm = A3(BKX+.29, F+.92, bz0+.42); box(fB, cm+A3(0, .17, 0), (.20, .17, .27), 'steel', shiny(1), faces='xXYzZ'); box(fB, cm+A3(.205, .22, 0), (.012, .07, .25), 'black', shiny(.8), faces='XyYzZ'); [tube(fB, [cm+A3(.21, .14, s), cm+A3(.27, .13, s), cm+A3(.33, .12, s)], [.022, .02, .012], 6, 'black', shiny(.6)) for s in (-.11, .11)]; box(fB, cm+A3(.21, .025, 0), (.07, .012, .22), 'steeld', shiny(.9), faces='XYzZ'); [lathe(fB, [(.020, cm[1]+.345), (.034, cm[1]+.395), (0, cm[1]+.36)], 8, (cm[0]-.06+.11*(i % 3), 0, cm[2]-.16+.11*(i//3)), 'porcelain', shiny(.7)) for i in range(9)]
for i in range(8): lathe(gl, [(.030, F+.93), (.036, F+1.03)], 7, (BKX+.16+.09*(i % 2), 0, -2.45+.10*(i//2)), 'glass', [.5, .85])
box(fB, (BKX+.27, F+1.01, -.42), (.2, .09, .1), 'wood', shiny(.3), faces='xXYzZ')
# the cupboard above the bar: under a wooden cornice, five bays with bottles behind a thin steel rail, white light posts between them, one of them green; glasses hang below it
cy0, cy1 = 2.46, 3.02; cx = bx0-.24; cd = .19; ez = sv[3]+.10
quad(fB, (cx-cd+.012, cy0, bz1), (0, 0, -L), (0, cy1-cy0, 0), 'panelwood', shiny(.35), 5, 1); box(fB, (cx, cy0-.02, mz), (cd, .02, L/2), 'rail', shiny(.6), faces='XxyYzZ'); quad(fB, (cx-cd, cy0-.02, bz0), (0, 0, L), (0, C-cy0, 0), 'wood', shiny(.3), 5, 2)
for y0_, h, o in ((cy1, .05, .02), (cy1+.05, .055, .055), (cy1+.105, .07, .10), (cy1+.175, .045, .135)): box(fB, (cx+o/2, y0_+h/2, (bz0-.06+ez)/2), (cd+o/2, h/2, (ez-bz0+.06)/2+o), 'rail', shiny(.55), faces='XyYzZ')
quad(fB, (cx+cd, cy1+.22, ez), (0, 0, bz0-.06-ez), (0, C-cy1-.22, 0), 'white', 0, 5, 1)
for i in range(6):
    zz = bz0+.03+i*(L-.06)/5; box(fB, (cx, (cy0+cy1)/2, zz), (cd-.01, (cy1-cy0)/2, .018), 'wood', shiny(.4), faces='XzZ'); box(fB, (cx+cd, (cy0+cy1)/2, zz), (.014, (cy1-cy0)/2, .026), 'green' if i == 4 else 'ice', glow(1 if i == 4 else .62), faces='XzZ'); LAMPS.append((cx+cd+.05, 2.74, zz, .10, 'p'))
    if i < 5:
        n = 6 if i % 2 else 7
        for k in range(n): bottle(fB, cx+rng.uniform(-.04, .06), cy0, zz+.11+k*((L-.06)/5-.2)/(n-1), rng.uniform(.27, .40), .036*rng.uniform(.9, 1.25), int(rng.integers(8)))
        tube(fB, [(cx+cd-.015, cy0+.12, zz), (cx+cd-.015, cy0+.12, zz+(L-.06)/5)], .006, 4, 'steel', shiny(1))
for i in range(26):
    zz = bz0+.2+i*(L-.4)/25; yy = cy0-.26
    if not m0-.05 < zz < m1+.05: (proto('hung', lambda p: lathe(p, [(.030, 0), (.043, .055), (.005, .115), (.005, .20), (.033, .215)], 6, (0, 0, 0), 'glass', [.85, .42, .5, .5, .6])), copy('hung', 'glass', cx+.08, yy, zz))
tube(fB, [(cx+.08, cy0-.045, bz0+.1), (cx+.08, cy0-.045, bz1-.1)], .008, 4, 'brass', shiny(1))
# the wooden post at the south end with the lit fretwork lamp, the wide frame of the service opening with a light line and a wavy valance
box(fB, ((cx-cd+WW)/2, (F+cy1)/2, sv[1]-.03), ((WW-cx+cd)/2, (cy1-F)/2, .05), 'woodwall', shiny(.45), faces='xXzZ')
for u in (sv[1]-.07, sv[3]+.07): box(fB, (WW+.03, (F+cy1)/2, u), (.04, (cy1-F)/2, .09), 'woodwall', shiny(.5), faces='XzZ'); box(fB, (WW+.074, (F+cy1)/2-.05, u), (.006, (cy1-F)/2-.12, .012), 'rail', shiny(.6), faces='XzZ')
box(fB, (WW+.03, F+sv[4]+.09, (sv[1]+sv[3])/2), (.04, .09, (sv[3]-sv[1])/2), 'woodwall', shiny(.5), faces='Xy')
n = 24; vz = np.linspace(sv[1]+.02, sv[3]-.02, n+1); vy = F+sv[4]-.06-.05*np.abs(np.sin(np.linspace(0, np.pi*4, n+1))); V = np.r_[np.c_[np.full(n+1, WW+.02), vy, vz], np.c_[np.full(n+1, WW+.02), np.full(n+1, F+sv[4]), vz]]; fB.add(V, np.tile(A3(1, 0, 0), (len(V), 1)), uvs('rail', np.r_[vz, vz]*.3 % 1, np.r_[vz*0+.3, vz*0+.7]), [[[i+1, i, i+n+1], [i+1, i+n+1, i+n+2]] for i in range(n)], shiny(.5))
box(fB, (bx1-.02, 2.14, bz1-.06), (.085, .17, .085), 'shade', glow(.85), faces='xXzZy'); [box(fB, (bx1-.02+a*.088, 2.14, bz1-.06+b*.088), (.010, .19, .010), 'dark', shiny(.5), faces='xXzZ') for a in (-1, 1) for b in (-1, 1)]; [box(fB, (bx1-.02, yy, bz1-.06), (.102, .014, .102), 'dark', shiny(.5)) for yy in (1.965, 2.09, 2.19, 2.325)]; tube(fB, [(bx1-.02, 2.33, bz1-.06), (bx1-.02, cy1+.08, bz1-.06)], .008, 4, 'dark'); LAMPS.append((bx1-.02, 2.14, bz1-.06, .5, 'p'))
# what stands on the bar, from left (south) to right: card machine, piggy, cup with sticks, tray with bottles, bowls with napkins, plates, lemons, big wine bottles and wooden boxes
ax = bx1-.26; box(fB, (ax, y+.03, bz1-.20), (.045, .022, .085), 'black', shiny(.7), .3); box(fB, (ax+.004, y+.054, bz1-.225), (.032, .004, .035), 'ice', glow(.25), .3, 'Y')
pg = A3(ax, y+.078, bz1-.46); plump(fB, pg, (.075, .062, .09), 'porcelain', shiny(.8), e=2.3, nx=11, ny=6); plump(fB, pg+A3(0, .0, .092), (.028, .024, .02), 'pink', shiny(.7), e=2.6, nx=8, ny=3); [plump(fB, pg+A3(s*.036, .058, .045), (.018, .024, .010), 'porcelain', shiny(.7), e=2, nx=6, ny=3) for s in (-1, 1)]; [lathe(fB, [(.016, y), (.02, y+.03)], 6, (pg[0]+a*.04, 0, pg[2]+b*.045), 'porcelain', shiny(.7)) for a in (-1, 1) for b in (-1, 1)]
for a in range(14): t = a/14*1.7-.85; d = A3(np.sin(a*2.4)*np.sqrt(1-t*t), t, np.cos(a*2.4)*np.sqrt(1-t*t)); plump(fB, pg+d*A3(.071, .059, .085), (.011, .011, .011), ['red', 'blue', 'green', 'orange', 'pink'][a % 5], shiny(.6), e=2, nx=5, ny=2)
lathe(fB, [(.032, y), (.036, y+.10), (.033, y+.10), (.030, y+.02)], 12, (ax+.02, 0, bz1-.68), 'steel', shiny(1)); [tube(fB, [(ax+.02+.012*np.sin(i*2.4), y+.02, bz1-.68+.012*np.cos(i*2.4)), (ax+.02+.03*np.sin(i*2.4), y+.21, bz1-.68+.03*np.cos(i*2.4))], .0028, 3, 'cream') for i in range(9)]
lathe(fB, [(.19, y+.002), (.20, y+.022), (.192, y+.022), (.186, y+.010), (0, y+.010)], 22, (ax-.04, 0, bz1-1.05), 'steel', shiny(1)); [bottle(fB, ax-.04+.115*np.sin(a), y+.012, bz1-1.05+.115*np.cos(a), h, .037, k, 9) for a, k, h in ((0, 0, .29), (1.25, 2, .26), (2.5, 4, .31), (3.75, 6, .28), (5.0, 7, .25))]
for i in range(5): zz = bz1-1.48-i*.235; xx = ax-.02-.07*(i % 2); lathe(fB, [(.05, y), (.10, y+.058), (.106, y+.064), (.094, y+.056), (0, y+.018)], 11, (xx, 0, zz), 'yellow', shiny(.55)); [plump(fB, (xx+.018*np.sin(k*2.1+i), y+.060+.013*k, zz+.018*np.cos(k*2.1+i)), (.066-.008*k, .010, .060-.008*k), 'white', 0, turn(k*.5+i), e=5, nx=6, ny=2) for k in range(3)]
for i in range(7): lathe(fB, [(.075, y+i*.012), (.125, y+.013+i*.012)], 15, (ax-.04, 0, bz0+1.72), 'black' if i % 2 else 'steeld', shiny(.7)); 
lathe(fB, [(0, y+.095), (.118, y+.098)], 18, (ax-.04, 0, bz0+1.72), 'black', shiny(.7))
for k in range(16): a = k*TAU/16; tube(fB, [(ax-.02+.07*np.sin(a), y+.004, bz0+1.34+.07*np.cos(a)), (ax-.02+.125*np.sin(a), y+.10, bz0+1.34+.125*np.cos(a))], .003, 3, 'steel', shiny(1))
tube(fB, [(ax-.02+.126*np.sin(a), y+.10, bz0+1.34+.126*np.cos(a)) for a in np.linspace(0, TAU, 19)], .0055, 4, 'steel', shiny(1)); [plump(fB, (ax-.02+.055*np.sqrt(i)*np.sin(i*2.4)*.9, y+.045+.034*(i < 4), bz0+1.34+.055*np.sqrt(i)*np.cos(i*2.4)*.9), (.036, .028, .028), 'gold', shiny(.55), turn(i*1.7), e=2.1, nx=6, ny=4) for i in range(8)]
for i, (h, k) in enumerate(((.42, 1), (.50, 5), (.40, 3))): bottle(fB, bx0+.24, y, bz0+.95-.13*i, h, .054, k, 11)
for i in range(3): box(fB, (bx0+.30, y+.055+.112*i, bz0+.32+.02*(i % 2)), (.17, .054, .20-.012*i), 'wood', shiny(.25), .04*(i-1), rs={'Y': 'yellow', 'X': 'yellow', 'Z': 'yellow'})
for zz in (bz0+2.25, bz0+2.45): # beer taps: a brass column with a handle
    lathe(fB, [(.055, y), (.058, y+.012), (.032, y+.035), (.028, y+.29), (.038, y+.32), (.034, y+.35), (0, y+.37)], 12, (bx0+.20, 0, zz), 'brass', shiny(1)); tube(fB, [(bx0+.20, y+.26, zz), (bx0+.10, y+.27, zz), (bx0+.085, y+.20, zz)], .012, 5, 'steel', shiny(1)); tube(fB, [(bx0+.20, y+.34, zz), (bx0+.23, y+.49, zz)], [.010, .019], 7, 'red', shiny(.85))
bl = P['THINGS']['bell']; lathe(fB, [(.055, y), (.055, y+.012), (.05, y+.016), (.045, y+.04), (.02, y+.058), (.006, y+.062), (.006, y+.074), (.011, y+.08), (0, y+.086)], 16, (bl[0], 0, bl[1]), 'brass', shiny(1))
LAMPS += [(bx1+.06, y-.43, bz0+.4+i*(L-.8)/5, .16, 'p') for i in range(6)]

# ------------------------------------------------------------------ doors and what hangs on the walls
quad(fB, (NB[0], F, bz-.05), (NB[1]-NB[0], 0, 0), (0, NB[3]-F, 0), 'woodwall', shiny(.5), s=(.35, .65), t=(0, .8)); jamb(fB, 'z', bz-.03, *NB, .03, 'wood', dado=False); xm = (NB[0]+NB[1])/2; quad(fB, (xm-.24, F+1.05, bz-.045), (.48, 0, 0), (0, .95, 0), 'black', shiny(1))      # wood with a dark pane
for a, b, h, k in ((xm-.26, F+1.52, .50, .018), (xm+.26, F+1.52, .50, .018)): box(fB, (a, b, bz-.04), (k, h, .012), 'rail', shiny(.5), faces='xXZ')
for b in (F+1.03, F+2.02): box(fB, (xm, b, bz-.04), (.28, .018, .012), 'rail', shiny(.5), faces='yYZ')
box(fB, (NB[1]-.09, F+1.04, bz-.01), (.055, .010, .012), 'brass', shiny(1), faces='XxYyZ')
def doorframe(p, a, b, hi, zz, r='rail'): [box(p, (q, (F+hi)/2+.04, zz+.02), (.05, (hi-F)/2+.04, .022), r, shiny(.5), faces='xXZ') for q in (a-.05, b+.05)]; box(p, ((a+b)/2, hi+.05, zz+.02), ((b-a)/2+.10, .05, .024), r, shiny(.5), faces='xXyYZ')
doorframe(fB, NB[0], NB[1], NB[3], bz); doorframe(fB, NW[0], NW[1], NW[3], bz); quad(fB, (NW[0], F, bz-.10), (NW[1]-NW[0], 0, 0), (0, NW[3]-F, 0), 'panelwood', shiny(.5)); jamb(fB, 'z', bz-.05, *NW, .05, 'cherryd', dado=False)
px, pw, ph_ = -9.6, .95, .46; quad(fB, (px-pw, F+1.42, bz+.044), (2*pw, 0, 0), (0, 2*ph_, 0), 'paint', shiny(.06), 3, 2); box(fB, (px, F+1.42+ph_, bz+.022), (pw, ph_, .022), 'white', 0, faces='xXyY'); box(fB, (-8.1, F+1.62, bz+.012), (.055, .055, .006), 'white', .0, 0, 'Z')
def sliding(z_, w, x): quad(fB, (x, F+.02, z_+w), (0, 0, -w), (0, 2.31, 0), 'panelwood', shiny(.7)); quad(fB, (x+.006, F+.16, z_+w-.09), (0, 0, -w+.18), (0, 1.95, 0), 'ice', shiny(.8), 2, 3); [box(fB, (x+.012, F+.16+1.95*k/3, z_+w/2), (.008, .010, w/2-.09), 'dark', shiny(.6), faces='XyY') for k in (1, 2)]; box(fB, (x+.012, F+1.13, z_+w/2), (.008, .97, .010), 'dark', shiny(.6), faces='XzZ')
sliding(SD[0], .78, WW-.09); sliding(SD[0]+.74, .76, WW-.05); jamb(fB, 'x', WW-.06, SD[0], SD[1], F, F+2.35, .07, 'dark', dado=False); box(fB, (WW+.02, F+2.41, sum(SD)/2), (.035, .07, (SD[1]-SD[0])/2+.10), 'panelwood', shiny(.6), faces='XyYzZ'); [box(fB, (WW+.02, (F+F+2.35)/2, q), (.03, 1.175, .05), 'panelwood', shiny(.6), faces='XzZ') for q in (SD[0]-.05, SD[1]+.05)]; [box(fB, (WW-.03, F+1.05, q), (.012, .17, .012), 'brass', shiny(1), faces='XzZ') for q in (SD[0]+.68, SD[0]+.84)]
bx_ = MX-TH
for z, w in ((-.92, .52), (2.44, .52), (5.12, .16)): box(fB, (bx_-.022, F+1.72, z), (.026, .60, w/2+.05), 'frame', shiny(.35), faces='xyYzZ'); quad(fB, (bx_-.050, F+1.17, z-w/2), (0, 0, w), (0, 1.10, 0), 'panel', glow(.80)); LAMPS.append((bx_-.35, F+1.9, z, .30, 'r'))    # red and white light panels
def aircon(p, x, y, z, yaw): M = turn(yaw); at = A3(x, y, z); pad(p, .46, .155, [(0, 0, 1), (0, .14, 1), (.012, .185, .75), (.05, .205, .25)], M, at, 'white', .05, 3, a=shiny(.35)); quad(p, at+M@A3(-.40, -.128, .168), M@A3(.80, 0, 0), M@A3(0, .035, .030), 'steeld', shiny(.3)); quad(p, at+M@A3(-.40, -.09, .204), M@A3(.80, 0, 0), M@A3(0, .006, 0), 'grey'); box(p, at+M@A3(.34, .02, .206), (.03, .008, .002), 'green', glow(.6), yaw, 'Z')
aircon(fN, MX+TH, 2.72, -8.3, np.pi/2); aircon(fS, MX+TH, 3.12, lm, np.pi/2); aircon(fB, -11.4, 2.72, vz0-TH, np.pi); aircon(fV, -12.2, 2.72, vz0+TH, 0)
vd = (-14.55, -13.6); quad(fV, (vd[0], F, vz0+TH+.014), (vd[1]-vd[0], 0, 0), (0, 2.2, 0), 'panelwood', shiny(.6)); doorframe(fV, *vd, F+2.2, vz0+TH, 'cherryd'); [box(fV, (sum(vd)/2, F+q, vz0+TH+.018), (.33, h, .010), 'cherryd', shiny(.5), faces='xXyYZ') for q, h in ((.55, .36), (1.55, .46))]; box(fV, (vd[1]-.09, F+1.04, vz0+TH+.05), (.055, .010, .012), 'brass', shiny(1), faces='XxYyZ')
def exitsign(p, x, y, z, yaw): box(p, (x, y, z), (.17, .085, .025), 'white', 0, yaw, 'xXyYzZ'); M = turn(yaw); quad(p, A3(x, y-.08, z)+M@A3(-.16, 0, .027), M@A3(.32, 0, 0), (0, .16, 0), 'exit', glow(.75))
exitsign(fB, bx_-.03, F+2.95, (I['hero'][1]+I['hero'][3])/2, -np.pi/2); exitsign(fN, -3.4, F+3.02, eN-TH-.03, np.pi); exitsign(fN, -.03, F+2.98, 1.5, -np.pi/2)
box(fN, (-2.42, F+1.5, eN+TH+.02), (.05, .05, .02), 'red', shiny(.5), faces='xXyYZ'); box(fN, (-2.42, F+1.5, eN+TH+.041), (.028, .028, .003), 'white', 0, 0, 'Z')                                            # the red button
# the open inner door of the entrance: glass with frosted flowers and a long brass handle, turned against the wall
dq = D['north']; dx, dz = dq[0]+.03, eN-TH-.03; dh = D['north'][4]-.06; dw = abs(dq[2]-dq[0])-.1
for f_ in (0, 1): quad(gl, (dx+.001*f_, F+.03, dz-dw*f_), (0, 0, -dw if not f_ else dw), (0, dh, 0), 'etch2', 0., s=(0, .55))
for yy, zz, h, w in ((F+.05, dz-dw/2, .045, dw/2), (F+dh, dz-dw/2, .035, dw/2)): box(fN, (dx, yy, zz), (.018, h, w), 'brass', shiny(1), faces='xXyYzZ')
for zz in (dz-.02, dz-dw+.0): box(fN, (dx, F+dh/2+.03, zz), (.018, dh/2, .022), 'brass', shiny(1), faces='xXzZ')
for s in (-1, 1): lathe(fN, [(.013, F+.62), (.024, F+.66), (.014, F+.74), (.017, F+1.0), (.026, F+1.05), (.017, F+1.10), (.014, F+1.36), (.024, F+1.44), (.013, F+1.48)], 8, (dx+s*.055, 0, dz-dw+.11), 'brass', shiny(1)); [box(fN, (dx+s*.03, F+q, dz-dw+.11), (.028, .010, .010), 'brass', shiny(1)) for q in (.70, 1.40)]
def pane(q, ax, r, a, s=(0, 1)): # glass in a hole: two sides
    if ax == 'z': o, u = A3(q[0], q[4], q[1]), A3(q[2]-q[0], 0, 0)
    else: o, u = A3(MX+.05, q[4], q[3]), A3(0, 0, q[1]-q[3])
    h = q[5]-q[4]; quad(gl, o, u, (0, h, 0), r, a, s=s); quad(gl, o+u, -u, (0, h, 0), r, a, s=s[::-1])
pane(I['goldN'], 'z', 'etch', glow(.30), (0, .52)); pane(I['hero'], 'x', 'etch', glow(.30), (.5, 1)); pane(I['hall'], 'z', 'etch2', 0.); LAMPS.append((MX-.28, 2.62, .75, .55, 's'))
th = P['THINGS']['hero']; box(fB, (bx_-.16, F+.44, th[1]), (.17, .40, .62), 'drawers', shiny(.55), faces='xzZ', rs={'z': 'panelwood', 'Z': 'panelwood'}) if P['BUFFET']['box'][3] < th[1] else None

# ------------------------------------------------------------------ small things
def orchid(p, x, y, z, yaw=0., c=1): proto('orchid', lambda q: orchid_(q, 0, 0, 0)); copy('orchid', p.name, x, y, z, yaw)
def orchid_(p, x, y, z, yaw=0.):
    lathe(p, [(.050, y), (.072, y+.09), (.078, y+.105), (.060, y+.100), (0, y+.088)], 10, (x, 0, z), 'porcelain', shiny(.7)); d = lambda a, r, h: (x+np.sin(a+yaw)*r, y+h, z+np.cos(a+yaw)*r)
    for i in range(6): # thick leaves with a keel
        a = i*1.1; w = A3(np.cos(a+yaw), 0, -np.sin(a+yaw))*.026; b, m, e = A3(*d(a, .01, .09)), A3(*d(a, .11, .17)), A3(*d(a, .22, .09)); g = A3(0, -.012, 0); V = [b-w*.6, b+g, b+w*.6, m-w, m+g, m+w, e]; N_ = [A3(np.sin(a+yaw)*.3, 1, np.cos(a+yaw)*.3)+k*w*14 for k in (-1, 0, 1)]*2+[A3(0, 1, 0)]; N_ = [q/np.linalg.norm(q) for q in N_]; F_ = [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [3, 4, 6], [4, 5, 6]]; p.add(V, N_, uvs('leaf', [0, 0, 0, .55, .55, .55, 1], [0, .5, 1, 0, .5, 1, .5]), F_+[f[::-1] for f in F_], shiny(.35))
    for s in (0, 1):
        st = [d(s*2.6, .0, .09), d(s*2.6, .02, .28), d(s*2.6, .07, .43), d(s*2.6, .17, .49), d(s*2.6, .26, .45)]; tube(p, st, .0045, 3, 'stem')
        for i in range(5): # every flower: five petals round a yellow heart
            q = A3(*d(s*2.6, .05+.050*i, .44+.03*np.sin(i*1.1)-.012*i)); a = i*1.9+yaw+s; f = A3(np.sin(a), .25, np.cos(a)); f /= np.linalg.norm(f); u = np.cross((0, 1, 0), f); u /= np.linalg.norm(u); v = np.cross(f, u); V, N_, U_ = [q+f*.006], [f], [(.5, .5)]
            for k in range(10): t = k*TAU/10; r = .036 if k % 2 else .017; V.append(q+(u*np.sin(t)+v*np.cos(t))*r-f*.006*(k % 2)); N_.append(f); U_.append((.5+.5*np.sin(t)*(1 if k % 2 else .4), .5+.5*np.cos(t)*(1 if k % 2 else .4)))
            F_ = [[0, 1+k, 1+(k+1) % 10] for k in range(10)]; U_ = np.array(U_); p.add(V, N_, uvs('petal', U_[:, 0], U_[:, 1]), F_+[g[::-1] for g in F_], glow(.05)); u, v = u*.0075, v*.0075; p.add([q+f*.011-u-v, q+f*.011+u-v, q+f*.011+v*1.3], [f]*3, uvs('gold', [.5]*3, [.5]*3), [[0, 1, 2], [2, 1, 0]], glow(.1))
for x in (gE[0]+1.0, -9.62, gE[2]-.75): orchid(fV, x, SY, vz1-.16, x)
orchid(fN, -2.0, SY, z0+.13, .5); orchid(fS, -3.6, SY, z1-.13, 2.)
def vase(p, x, y, z, s=1., r='porcelain', b='blue'):
    def make(p): lathe(p, [(.05, 0), (.058, .02), (.10, .12), (.105, .18), (.07, .26), (.034, .30), (.052, .37), (.044, .368)], 14, (0, 0, 0), r, shiny(.85)); [lathe(p, [(q, h), (q2, h2)], 14, (0, 0, 0), b, shiny(.85)) for q, h, q2, h2 in ((.0605, .022, .073, .052), (.1025, .115, .1070, .18), (.076, .255, .060, .275))]
    proto('vase_'+r, make); copy('vase_'+r, p.name, x, y, z, x+z, s)
for i, z in enumerate((ww[1]+.7, (ww[1]+ww[3])/2, ww[3]-.7)): vase(fV, vx0+.14, ww[4], z, (.95, 1.2, .8)[i])
for x in (-3.5, -1.5): plump(fN, (x, SY+.065, z0+.13), (.12, .07, .055), 'mud', shiny(.3), turn(x), e=2.2, nx=10, ny=5)
fx, fz = -2.4, z1-.15; lathe(fS, [(.085, SY), (.09, SY+.015), (.03, SY+.03), (.012, SY+.05), (.012, SY+.20)], 12, (fx, 0, fz), 'white', shiny(.4)); lathe(fS, [(0, -.02), (.03, -.018), (.03, .02), (0, .022)], 10, (fx, SY+.32, fz-.02), 'white', shiny(.4), M=rotx(np.pi/2)); [tube(fS, [(fx+r*np.sin(a), SY+.32+r*np.cos(a), fz-.05) for a in np.linspace(0, TAU, 17)], .004, 3, 'steel', shiny(.9)) for r in (.15, .10, .05)]   # the fan on the sill
tx, tz, _ = P['THINGS']['trolley']; Y = 'yellow'; g = shiny(.5)                                                                # the yellow trolley with its roof: plates, slates, bottles with red bows
box(fB, (tx, F+.46, tz), (.36, .32, .56), Y, g); box(fB, (tx, F+.81, tz), (.42, .035, .64), 'rail', shiny(.6)); box(fB, (tx, F+.85, tz), (.33, .012, .54), 'steel', shiny(1), faces='Y'); box(fB, (tx+.41, F+.66, tz), (.02, .10, .64), Y, g); box(fB, (tx+.367, F+.44, tz-.27), (.008, .22, .22), 'rail', shiny(.5), faces='XyYzZ'); box(fB, (tx+.367, F+.44, tz+.27), (.008, .22, .22), 'rail', shiny(.5), faces='XyYzZ'); [box(fB, (tx+.374, F+.44, tz+q), (.004, .18, .18), 'yellow', g, faces='X') for q in (-.27, .27)]; [lathe(fB, [(0, -.012), (.014, -.008), (.014, .008), (0, .012)], 7, (tx+.39, F+.46, tz+q), 'brass', shiny(1)) for q in (-.09, .09)]
for s in (-1, 1): [tube(fB, [(tx+k*.27, F+.84, tz+s*.52), (tx+k*.27, F+1.34, tz+s*.52)], .016, 7, 'steel', shiny(1)) for k in (-1, 1)]; box(fB, (tx, F+1.33, tz+s*.60), (.32, .050, .02), Y, g); [lathe(fB, [(0, F), (.045, F+.01), (.045, F+.09), (0, F+.10)], 8, (tx+k*.28, 0, tz+s*.45), 'black', shiny(.4)) for k in (-1, 1)]
quad(fB, (tx, F+1.44, tz+.64), (.38, -.12, 0), (0, 0, -1.28), Y, g, 2, 4); quad(fB, (tx-.38, F+1.32, tz+.64), (.38, .12, 0), (0, 0, -1.28), Y, g, 2, 4); quad(fB, (tx-.38, F+1.315, tz-.64), (.76, .0, 0), (0, 0, 1.28), Y, glow(.12), 2, 4); box(fB, (tx+.385, F+1.305, tz), (.012, .03, .65), 'rail', shiny(.5), faces='XyYzZ')
for i in range(8): lathe(fB, [(.075, F+.865+i*.012), (.128, F+.878+i*.012)]+([(.12, F+.880+i*.012), (0, F+.872+i*.012)] if i == 7 else []), 14, (tx+.02, 0, tz-.10), 'porcelain' if i % 3 else 'blue', shiny(.7))
for i in range(6): box(fB, (tx+.05, F+.872+i*.014, tz+.33+.008*(i % 3)), (.17, .007, .12), 'steeld' if i % 2 else 'black', .15, .05*(i % 3))
for i in range(5): box(fB, (tx, F+.870+i*.008, tz-.38+.006*(i % 2)), (.20, .004, .11), 'mat' if i % 2 else 'cream', 0, .03*(i % 3))
for k, c in ((-.13, 0), (0, 4), (.13, 2)): bottle(fB, tx+.0, F+1.44, tz-.2+k, .30, .034, c, 9); [plump(fB, (tx+.034, F+1.62, tz-.2+k+s*.028), (.010, .018, .026), 'red', shiny(.6), rotx(s*.5), e=2.2, nx=6, ny=3) for s in (-1, 1)]; plump(fB, (tx+.040, F+1.62, tz-.2+k), (.010, .011, .010), 'red', shiny(.6), e=2.2, nx=6, ny=3)
B = P['BUFFET']; bx, by, bw = (B['box'][0]+B['box'][2])/2, F+B['h'], (B['box'][3]-B['box'][1])/2; bm = (B['box'][1]+B['box'][3])/2; hw = (B['box'][2]-B['box'][0])/2   # the buffet: grey cloth in folds to the floor, a thick edge, steel pans with half a lid, food in it, plates with ladles before it
def skirt():                                                     # the cloth hangs in folds, wider at the bottom, round the two free corners
    x0, x1, za, zb = B['box'][0]-.01, B['box'][2], B['box'][1]-.01, B['box'][3]+.01; path = [(x1, za), (x0, za), (x0, zb), (x1, zb)]; pts = []
    for (ax_, az), (cx_, cz) in zip(path[:-1], path[1:]): L_ = np.hypot(cx_-ax_, cz-az); m = round(L_/.055); d = A3(cx_-ax_, 0, cz-az)/L_; o = A3(-d[2], 0, d[0]); pts += [(ax_+(cx_-ax_)*i/m, az+(cz-az)*i/m, o) for i in range(m)]
    s_ = np.arange(len(pts))*.055; V, N_, U_ = [], [], []; rows = ((by-.012, 0.), (by-.05, .25), (F+.42, .8), (F+.012, 1.15))
    for yy, k in rows:
        for (x, z, o), a in zip(pts, s_): f = np.sin(a*TAU/.30+.8*np.sin(a*2.1)); f2 = np.cos(a*TAU/.30+.8*np.sin(a*2.1)); t = np.cross(o, (0, 1, 0)); V.append(A3(x, yy, z)+o*(.012+k*(.020+.026*f))); n = o+t*f2*.55*min(1, k*1.6); N_.append(n/np.linalg.norm(n)); U_.append((a/1.0 % 1, (yy-F)/(by-F)))
    m = len(pts); F_ = [[[j*m+i, (j+1)*m+i, (j+1)*m+i+1], [j*m+i, (j+1)*m+i+1, j*m+i+1]] for j in range(len(rows)-1) for i in range(m-1)]; U_ = np.array(U_); V = np.array(V); F_ = np.array(F_).reshape(-1, 3); nn = np.cross(V[F_[0, 1]]-V[F_[0, 0]], V[F_[0, 2]]-V[F_[0, 0]]); F_ = F_ if nn@N_[F_[0, 0]] > 0 else F_[:, ::-1]; fB.add(V, N_, uvs('linen', np.abs((U_[:, 0]*2) % 2-1), U_[:, 1]), F_, 0)
skirt(); flatp(sB, (B['box'][0]-.012, by, B['box'][3]+.012), (2*hw+.012, 0, 0), (0, 0, -2*bw-.024), 'linen', 0, 40); box(fB, (bx-.006, by-.007, bm), (hw+.008, .0065, bw+.014), 'grey', 0, faces='xzZ')
FOODS = ['noodle', 'curry', 'rice', 'wok', 'babi', 'crisp', 'broth', 'duck']
for i in range(B['pans']):
    zc = B['box'][1]+.38+i*(2*bw-.76)/(B['pans']-1); xc = bx+.12; pad(fB, .24, .27, [(.02, -.055, .9), (0, -.02, 1), (0, .045, 1), (.012, .055, .3)], rotx(-np.pi/2), (xc, by+.165, zc), 'steel', .05, 3, a=shiny(1)); lathe(fB, [(0, by+.01), (.03, by+.012), (.03, by+.05), (0, by+.055)], 8, (xc, 0, zc), 'blue', glow(.4))
    for sx in (-1, 1):
        for sz in (-1, 1): tube(fB, [(xc+sx*.20, by+.13, zc+sz*.23), (xc+sx*.215, by+.05, zc+sz*.245), (xc+sx*.235, by+.004, zc+sz*.255)], [.012, .010, .014], 5, 'steel', shiny(1))
    for s in (-1, 1): # two dishes in every pan, with a little hill of food
        nn = 6; q = np.linspace(-1, 1, nn+1); X, Z = np.meshgrid(q, q); r_ = np.random.default_rng(i*2+s+3); h = .038*(1-X**2)*(1-Z**2)+.014*r_.uniform(-1, 1, X.shape)*(np.abs(X) < .9)*(np.abs(Z) < .9); V = np.stack([xc+X*.185, by+.207+h, zc+s*.128+Z*.108], -1).reshape(-1, 3); k = np.arange((nn+1)**2).reshape(nn+1, nn+1)
        fB.add(V, np.stack([(X*.3).ravel(), np.ones(X.size), (Z*.3).ravel()], -1)/1.05, uvs(FOODS[(i*2+(s > 0)) % 8], X.ravel()*.42+.5, (-Z.ravel())*.3+.5), np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3), shiny(.45))
    for x0_, w, zz in ((xc-.2, .02, zc), (xc+.2, .02, zc)): box(fB, (x0_, by+.224, zz), (w, .006, .25), 'steel', shiny(1), faces='XxYzZ')
    for zz in (zc-.243, zc, zc+.243): box(fB, (xc, by+.224, zz), (.22, .006, .012), 'steel', shiny(1), faces='zZY')
    w = np.linspace(-.1, 1.75, 9); cap = [(xc+.055+.165*np.cos(t), by+.227+.165*np.sin(t), zc+s*.255) for t in w for s in (-1, 1)]; V = np.array(cap); N_ = np.array([(np.cos(t), np.sin(t), 0) for t in w for s in (-1, 1)]); F_ = np.array([[[2*k, 2*k+2, 2*k+3], [2*k, 2*k+3, 2*k+1]] for k in range(8)]).reshape(-1, 3); F_ = np.r_[F_, F_[:, ::-1]]; fB.add(V, N_, uvs('steel', V[:, 0]*0+.5, V[:, 0]*0+.5), F_, shiny(1)) # the lid, rolled open to the wall
    for s in (0, 1): c_ = [A3(xc+.055, by+.227, zc+(-.255, .255)[s])]+[A3(*cap[2*k+s]) for k in range(9)]; f_ = [[0, k, k+1] for k in range(1, 9)]; fB.add(c_, [(0, 0, (-1, 1)[s])]*10, uvs('steel', [.5]*10, [.5]*10), f_+[q[::-1] for q in f_], shiny(1))
    tube(fB, [(xc+.025, by+.387, zc-.06), (xc+.0, by+.432, zc-.05), (xc+.0, by+.432, zc+.05), (xc+.025, by+.387, zc+.06)], .009, 5, 'steel', shiny(1)); lathe(fB, [(.05, by+.004), (.09, by+.016), (.085, by+.014), (0, by+.008)], 14, (bx-.27, 0, zc), 'plate', shiny(.7), plan=.18); plump(fB, (bx-.27, by+.022, zc+.03), (.034, .010, .030), 'steel', shiny(1), e=2.2, nx=8, ny=3); tube(fB, [(bx-.27, by+.026, zc+.01), (bx-.30, by+.05, zc-.08), (bx-.31, by+.055, zc-.15)], [.006, .005, .008], 5, 'steel', shiny(1))
mt = P['THINGS']['menutable']; lathe(fB, [(.24, F), (.235, F+.02), (.10, F+.05), (.05, F+.09), (.045, F+.30), (.075, F+.42), (.045, F+.54), (.06, F+.66), (.16, F+.705), (.30, F+.715), (.312, F+.728), (.305, F+.745)], 18, (mt[0], 0, mt[1]), 'table', shiny(.85)); disc(sB, mt[0], F+.745, mt[1], .305, 'table', shiny(.94), 20, 44); lathe(fB, [(.06, F+.747), (.12, F+.785), (.112, F+.782), (.05, F+.755), (0, F+.755)], 16, (mt[0]-.05, 0, mt[1]-.08), 'porcelain', shiny(.8))
for i in range(16): a = i*2.4; r = .024*np.sqrt(i); plump(fB, (mt[0]-.05+r*np.sin(a), F+.780+.014*(i < 8), mt[1]-.08+r*np.cos(a)), (.017, .010, .012), ['red', 'blue', 'green', 'gold', 'pink', 'orange', 'white'][i % 7], shiny(.6), turn(a), e=2.4, nx=5, ny=2)
for i, c in enumerate(('red', 'cream', 'blue')): box(fB, (mt[0]+.04+i*.035, F+.85, mt[1]+.15), (.004, .105, .075), c, .1, .3, faces='xXYzZ')
lathe(fB, [(.028, F+.745), (.030, F+.86), (.012, F+.875), (.010, F+.90), (0, F+.905)], 9, (mt[0]-.17, 0, mt[1]+.12), 'ice', shiny(.8)); tube(fB, [(mt[0]-.17, F+.90, mt[1]+.12), (mt[0]-.13, F+.905, mt[1]+.12)], .005, 4, 'blue')
ws = P['THINGS']['wardrobe']; q = A3(ws[0], 0, ws[1])                                                                             # the carved lamp stand: a bent post with fretwork and a lantern
box(fN, q+A3(0, F+.04, 0), (.14, .04, .14), 'carve', shiny(.5)); tube(fN, [q+A3(-.05, F+.06, 0), q+A3(-.05, F+1.35, 0), q+A3(-.05, F+1.62, 0), q+A3(-.10, F+1.74, 0), q+A3(-.22, F+1.82, 0)], [.026, .024, .024, .022, .016], 7, 'cherryd', shiny(.6)); tube(fN, [q+A3(.09, F+.06, 0), q+A3(.10, F+.8, 0), q+A3(.12, F+1.0, 0), q+A3(.12, F+1.35, 0), q+A3(.05, F+1.47, 0), q+A3(-.05, F+1.46, 0)], .018, 6, 'cherryd', shiny(.6))
for a, b, h in ((-.05, .10, .25), (-.05, .10, .42), (-.05, .10, .60), (-.05, .10, .80), (-.05, .08, 1.0), (0, .12, 1.10), (-.05, .06, 1.20), (0, .12, 1.30)): box(fN, q+A3((a+b)/2, F+h, 0), (abs(b-a)/2, .011, .012), 'cherryd', shiny(.5), faces='yYzZ')
for x, a, b in ((.02, 1.0, 1.12), (.06, 1.08, 1.2), (.02, 1.18, 1.32), (.07, 1.22, 1.3)): box(fN, q+A3(x, F+(a+b)/2, 0), (.011, (b-a)/2, .012), 'cherryd', shiny(.5), faces='xXzZ')
tube(fN, [q+A3(-.21, F+1.81, 0), q+A3(-.21, F+1.70, 0)], .005, 3, 'dark'); drum(fN, ws[0]-.21+.0, F+1.40, ws[1], 1, .068, .26); LAMPS.append((ws[0]-.21, F+1.5, ws[1], .6, 'p'))
ch = A3(-1.35, 0, eN+TH+.23); box(fN, ch+A3(0, F+.10, 0), (.60, .10, .20), 'panelwood', shiny(.5)); box(fN, ch+A3(0, F+.46, 0), (.62, .27, .215), 'red', shiny(.8), faces='xXzZ'); box(fN, ch+A3(0, F+.75, 0), (.65, .025, .235), 'panelwood', shiny(.6)); [box(fN, ch+A3(a, F+.46, .218), (.26, .22, .006), 'carve', shiny(.6), faces='xXyYZ') for a in (-.31, .31)]; lathe(fN, [(0, -.006), (.045, -.004), (.045, .004), (0, .006)], 14, ch+A3(0, F+.46, .226), 'brass', shiny(1), M=rotx(np.pi/2)); vase(fN, ch[0]-.32, F+.775, ch[2], .75, 'red', 'gold'); vase(fN, ch[0]+.34, F+.775, ch[2], .6)   # the dark red chest in the entrance
def rug(p, x0, z0_, x1, z1_, h=.014):                            # a ribbed door mat: a dark edge and flat ribs in two tones
    b, n = .055, max(4, round((x1-x0-.11)/.075)); w = (x1-x0-2*b)/n; f = lambda a0, c0, a1, c1, r: quad(p, (a0, F+h, c1), (a1-a0, 0, 0), (0, 0, c0-c1), r, 0, 1, 3 if c1-c0 > .3 else 1)
    f(x0, z0_, x1, z0_+b, 'dark'); f(x0, z1_-b, x1, z1_, 'dark'); f(x0, z0_+b, x0+b, z1_-b, 'dark'); f(x1-b, z0_+b, x1, z1_-b, 'dark'); [f(x0+b+i*w, z0_+b, x0+b+(i+1)*w, z1_-b, 'claym' if i % 2 else 'clay') for i in range(n)]
    [quad(p, A3(*o), A3(*u), A3(0, h-.001, 0), 'dark') for o, u in (((x0, F+.001, z1_), (x1-x0, 0, 0)), ((x1, F+.001, z1_), (0, 0, z0_-z1_)), ((x1, F+.001, z0_), (x0-x1, 0, 0)), ((x0, F+.001, z0_), (0, 0, z1_-z0_)))]
rug(fN, -1.75, .55, -.18, 2.45); rug(fB, D['stone'][0]+.2, vz0-1.25, D['stone'][2]-.2, vz0-.18); rug(fB, WW+.12, sv[1]+.12, WW+1.0, sv[3]-.12)
# the passage is empty: whoever carries plates needs it; one small light in its ceiling
spot(fB, -14.0, .64); LAMPS.append((-14.0, 2.9, .64, 1.0, 'p'))
FADE += [(x, z, .16, .16, 0, F, F+.9) for x, z in P['COOLERS']]+[(tx, tz, .45, .66, 0, F, F+1.8), (mt[0], mt[1], .32, .32, 0, F, F+1.0), (ws[0], ws[1], .26, .16, 0, F, F+1.9), (P['THINGS']['warrior'][0], P['THINGS']['warrior'][1], .36, .36, 0, F, F+1.95)]

import resto_in_cast                                              # the statues and the dishes
if __name__ == '__main__': import resto_in_light; resto_in_light.write(seats, LAMPS, FADE, BL)
