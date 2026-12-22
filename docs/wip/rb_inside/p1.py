import re
p='resto_in.py'; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1, a[:80]
    s=s.replace(a,b) if n==0 else s.replace(a,b,n)
# bake places: a little inside of every flat piece
R("""self.V, self.N, self.U, self.F, self.A, self.n = name, [], [], [], [], [], 0""","""self.V, self.N, self.U, self.F, self.A, self.B, self.n = name, [], [], [], [], [], [], 0""")
R("def add(self, V, N, U, F_, a=0.):","def add(self, V, N, U, F_, a=0., B=None):")
R("self.V.append(V); self.N","self.V.append(V); self.B.append(V if B is None else B); self.N")
R("N=np.concatenate(self.N), U=","N=np.concatenate(self.N), B=np.concatenate(self.B), U=")
R("""    k = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3); p.add(V, np.tile(n, (len(V), 1)), uvs(r, s[0]+i*(s[1]-s[0]), t[0]+j*(t[1]-t[0])), q, a)""","""    k = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3); e = [min(.4, .13/max(np.linalg.norm(w), 1e-6)) for w in (u, v)]; B = o+np.clip(i, e[0], 1-e[0])[:, None]*u+np.clip(j, e[1], 1-e[1])[:, None]*v   # the light is measured a little away from the edge, so a corner does not throw a dark flag over the whole piece
    p.add(V, np.tile(n, (len(V), 1)), uvs(r, s[0]+i*(s[1]-s[0]), t[0]+j*(t[1]-t[0])), q, a, B)""")
R("bake(q['V'], q['N'])","bake(q['B'], q['N'])")
# soft -> round
i=s.index("def soft("); j=s.index("def plump("); s=s[:i]+'''def round_(p, c, h, b, r, a=0., M=np.eye(3), lean=0., omit=(), curve=0.):  # a box with round edges, 24 points: every flat side keeps its own direction, the edge between them looks round
    h = A3(*h); S = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]); V = np.array([[s_[k]*(h[k]-(0 if k == ax else b)) for k in range(3)] for s_ in S for ax in range(3)]); N_ = np.array([[s_[k]*(1. if k == ax else .0) for k in range(3)] for s_ in S for ax in range(3)]); at = lambda s_, ax: int((s_[0] > 0)*4+(s_[1] > 0)*2+(s_[2] > 0))*3+ax; F_ = []
    def poly(ids, out): q = V[ids]; n = np.cross(q[1]-q[0], q[2]-q[0]); ids = ids if n@out > 0 else ids[::-1]; F_.extend([[ids[0], ids[k], ids[k+1]] for k in range(1, len(ids)-1)])
    for ax in range(3):
        for sg in (-1, 1):
            u, v = [k for k in range(3) if k != ax]; o = np.zeros(3); o[ax] = sg; k4 = []
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = o.copy(); q[u], q[v] = x, y; k4.append(at(q, ax))
            if (ax, sg) not in omit: poly(k4, o)
        u, v = [k for k in range(3) if k != ax]
        for x in (-1, 1):
            for y in (-1, 1): q0 = np.zeros(3); q0[u], q0[v] = x, y; q1 = q0.copy(); q0[ax], q1[ax] = -1, 1; o = q0+q1; poly([at(q0, u), at(q1, u), at(q1, v), at(q0, v)], o) if (u, x) not in omit and (v, y) not in omit else None
    for s_ in S: poly([at(s_, 0), at(s_, 1), at(s_, 2)], s_) if not any((k, int(s_[k])) in omit for k in range(3)) else None
    U = uvs(r, .5+V[:, 0]/h[0]*.45, .5+V[:, 1]/h[1]*.45); V[:, 2] += lean*(V[:, 1]+h[1])+curve*(V[:, 1]/h[1])**2; V[:, 0] *= 1-.04*(V[:, 1]/h[1]); p.add(V@M.T+A3(*c), N_@M.T, U, F_, a)
'''+s[j:]
# chairs
i=s.index("    plump(p, (0, .405, .0)"); j=s.index("chair(pile('chair'), 0)"); s=s[:i]+'''    w = .245 if arms else .225; round_(p, (0, .398, .005), (w, .072, .235), .028, 'cream', shiny(.22), omit=((1, -1),)); round_(p, (0, .635, -.222), (w, .315, .036), .024, 'cream', shiny(.22), lean=-.12, omit=((1, -1),))
    if arms:
        for s in (-1, 1): round_(p, (s*.275, .495, -.01), (.034, .165, .235), .022, 'cream', shiny(.22), omit=((1, -1),))
    for sx in (-1, 1):
        for sz in (-1, 1): tube(p, [(sx*.195, .345, sz*.195), (sx*.205, 0, sz*.225)], [.026, .017], 4 if arms else 3, 'leg', shiny(.35))
'''+s[j:]
R("n0 = pile('napkin'); plump(n0, (0, .016, 0), (.052, .016, .105), 'napkin', e=7, nx=8, ny=2)","n0 = pile('napkin'); box(n0, (0, .008, 0), (.052, .009, .105), 'napkin', faces='xXYzZ'); box(n0, (.006, .022, .002), (.044, .006, .103), 'napkin', faces='xXYzZ')")
R("lathe(gl, [(.034*s, y+.003), (.005, y+.014), (.005, y+.095*s), (.033*s, y+.125*s), (.041*s, y+.165*s), (.031*s, y+.23*s)], 6, (x, 0, z), 'glass', [.5, .55, .4, .35, .4, .8], start=.3)","lathe(gl, [(.034*s, y+.003), (.004, y+.015), (.005, y+.10*s), (.041*s, y+.155*s), (.031*s, y+.23*s)], 6, (x, 0, z), 'glass', [.5, .55, .4, .36, .8], start=.3)")
# cruet
i=s.index("lathe(p, [(.05, y+.002), (.085, y+.016)"); j=s.index("ARMS = {'round'"); s=s[:i]+'''lathe(p, [(.05, y+.002), (.088, y+.017), (0, y+.009)], 9, q(0, 0), 'porcelain', shiny(.6), squash=(1.25, .8), M=M)
    for a, h, c in ((-.045, .085, 'porcelain'), (.0, .098, 'porcelain'), (.045, .08, 'blue')): lathe(p, [(.017, y+.012), (.022, y+.032), (.012, y+h*.72), (0, y+h)], 5, q(a, 0), 'porcelain', shiny(.6)); lathe(p, [(.014, y+h*.70), (.0, y+h*1.03)], 5, q(a, 0), c, shiny(.6))
    lathe(gl, [(.024, y+.002), (.031, y+.035), (.022, y+.075)], 5, q(.115, .02), 'glass', .5); lathe(p, [(.004, y+.01), (.03, y+.11), (0, y+.12)], 5, q(.115, .02), 'dkgreen')
'''+s[j:]
# coolers
R("lathe(p, [(.15, F), (.14, F+.03), (.05, F+.06), (.025, F+.10), (.03, F+.30), (.022, F+.36), (.032, F+.50), (.025, F+.60), (.09, F+.63), (.10, F+.68), (.112, F+.86), (.125, F+.87), (.118, F+.875), (.10, F+.72)], 10,","lathe(p, [(.15, F), (.14, F+.03), (.03, F+.08), (.026, F+.34), (.034, F+.42), (.024, F+.60), (.092, F+.64), (.112, F+.86), (.126, F+.872), (.10, F+.70)], 9,")
R("tube(p, [(x+s*.108, F+.72, z), (x+s*.155, F+.75, z), (x+s*.155, F+.81, z), (x+s*.115, F+.83, z)], .009, 3, 'brassd', shiny(.8))","tube(p, [(x+s*.10, F+.73, z), (x+s*.155, F+.77, z), (x+s*.112, F+.83, z)], .009, 3, 'brass', shiny(1))")
# lamps
i=s.index("    lathe(p, [(.10, C-.035), (.10, C-.005)]"); j=s.index("for x, z, p in ((-1.0, -1.75, fN)"); s=s[:i]+'''    lathe(p, [(0, C-.036), (.10, C-.035), (.10, C-.005)], 8, (x, 0, z), 'mud', shiny(.3)); tube(p, [(x, C-.03, z), (x, y+.33, z)], .006, 3, 'dark')
    lathe(p, [(.215, y+.17), (.10, y+.265), (0, y+.355)], 12, (x, 0, z), 'hat', shiny(.2)); lathe(p, [(.05, y+.24), (.213, y+.168)], 8, (x, 0, z), 'hat', glow(.12)); lathe(p, [(0, y), (.060, y+.004), (.064, y+.18)], 8, (x, 0, z), 'shade', [glow(1), glow(.95), glow(.66)]); LAMPS.append((x, y+.05, z, .55))
'''+s[j:]
i=s.index("def drum("); j=s.index("def biglamp("); s=s[:i]+'''def drum(p, x, y, z, on, r=.088, h=.24, e=.8): lathe(p, [(0, y), (r, y+.012), (r, y+h)], 9, (x, 0, z), 'shade', [glow(on*e), glow(on*e), glow(on*e*.75)] if on > .3 else [glow(.18)]*3, v=[0, .04, 1]); lathe(p, [(r*1.22, y+h-.025), (r*1.24, y+h+.03), (0, y+h+.035)], 9, (x, 0, z), 'dark', shiny(.3))
'''+s[j:]
R("def spot(x, z, y=C): lathe(cl, [(0, y-.004), (.045, y-.006), (.06, y-.012), (.062, y-.001)][::-1], 8, (x, 0, z), 'steel', [0, 0, glow(.9), glow(1)][::1])","def spot(x, z, y=C): lathe(cl, [(0, y-.008), (.062, y-.004)], 8, (x, 0, z), 'steel', shiny(.6)); lathe(cl, [(0, y-.012), (.036, y-.011)], 6, (x, 0, z), 'glow', glow(1))")
# the cloth
i=s.index("def vault("); j=s.index("def spot("); s=s[:i]+'''HANG = []                                                        # where the cloth is held up: the small spots hang there
def cloth(x0, z0_, x1, z1_, inn=1.55, long=3, short=2, yw=2.52, y=C-.05, ns=5, nt=7): # white cloth: from points in the middle of the ceiling every sail hangs down to the wall, with a hollow edge between two points
    ix0, ix1, iz0, iz1 = x0+inn, x1-inn, z0_+inn, z1_-inn; L = lambda a, b, n: [a+(b-a)*k/n for k in range(n+1)]; ring = lambda X0, Z0, X1, Z1: [(X1, z) for z in L(Z0, Z1, long)]+[(x, Z1) for x in L(X1, X0, short)[1:]]+[(X0, z) for z in L(Z1, Z0, long)[1:]]+[(x, Z0) for x in L(X0, X1, short)[1:-1]]
    I_, O = [np.array(q) for q in (ring(ix0, iz0, ix1, iz1), ring(x0, z0_, x1, z1_))]; n = len(I_); HANG.extend(map(tuple, I_)); s_, t_ = np.meshgrid(np.linspace(0, 1, ns+1), np.linspace(0, 1, nt+1)); q = 4*t_*(1-t_)
    for k in range(n):
        a, b, c, d = I_[k], I_[(k+1) % n], O[k], O[(k+1) % n]; s2 = s_+(1-s_)*q*.34; P_ = ((a*(1-t_[..., None])+b*t_[..., None])*(1-s2[..., None])+(c*(1-t_[..., None])+d*t_[..., None])*s2[..., None]); yy = y+(yw-y)*s_**1.15-q*(.03+.20*np.sin(np.pi*np.clip(s_, 0, 1))**.9*(1-.25*s_)); V = np.stack([P_[..., 0], yy, P_[..., 1]], -1)
        N_ = np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0)); N_ /= np.linalg.norm(N_, axis=-1, keepdims=True); N_ *= -np.sign(N_[..., 1:2]+1e-9); g = np.arange((ns+1)*(nt+1)).reshape(nt+1, ns+1); F_ = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3); W_ = V.reshape(-1, 3)
        if np.cross(W_[F_[0, 1]]-W_[F_[0, 0]], W_[F_[0, 2]]-W_[F_[0, 0]])[1] > 0: F_ = F_[:, ::-1]
        cl.add(W_, N_.reshape(-1, 3), uvs('white', s_.ravel(), t_.ravel()), F_)
cloth(WW-.05, bz, MX, vz0); ceil(WW-.1, bz, MX, vz0, C, 1.6); ceil(-11.6, bz, WW-.1, vz0, C-.02)
'''+s[j:]
R("for x, z in ((-5.5, .2), (-5.5, -2.0), (-8.9, .2), (-8.9, 3.0), (-5.6, 3.2), (-8.9, -2.6)): tube(fB, [(x, C-.3, z), (x, C-.62, z)], .006, 3, 'steel'); lathe(fB, [(0, C-.70), (.028, C-.698), (.022, C-.62), (0, C-.61)], 6, (x, 0, z), 'steel', [glow(1), glow(1), 0, 0]); LAMPS.append((x, C-.7, z, .35))",
"for x, z in HANG: tube(fB, [(x, C-.03, z), (x, C-.40, z)], .006, 3, 'steel', shiny(1)); lathe(fB, [(0, C-.485), (.028, C-.483)], 6, (x, 0, z), 'glow', glow(1)); lathe(fB, [(.029, C-.485), (.022, C-.40), (0, C-.39)], 6, (x, 0, z), 'steel', shiny(1)); LAMPS.append((x, C-.5, z, .3))")
# street orchids are HOUSE's
i=s.index("for p, z in ((fN, -2.7), (fN, -5.3)"); j=s.index("for x in (-5.0, -7.35, -9.9): orchid"); s=s[:i]+s[j:]
R("for i in range(26): a = i*2.4; r = .018*np.sqrt(i); plump(fB, (mt[0]-.05+r*np.sin(a), F+.785+.012*(i < 9), mt[1]-.08+r*np.cos(a)), (.013, .009, .010)","for i in range(16): a = i*2.4; r = .022*np.sqrt(i); plump(fB, (mt[0]-.05+r*np.sin(a), F+.785+.012*(i < 6), mt[1]-.08+r*np.cos(a)), (.016, .010, .012)")
R("shiny(.5), e=2.4, nx=5, ny=2)\nfor i, c in","shiny(.5), e=2.4, nx=4, ny=2)\nfor i, c in")
# bar: frames of white marble
R("(.016, h, (zb-za)/2), 'marble', shiny(.4)","(.016, h, (zb-za)/2), 'front', shiny(.4)"); R("(.016, (yb-ya)/2, .016), 'marble', shiny(.4)","(.016, (yb-ya)/2, .016), 'front', shiny(.4)")
R("(abs(x1-x0)/2, .03, abs(zb-za)/2), 'marble', shiny(.8)","(abs(x1-x0)/2, .03, abs(zb-za)/2), 'front', shiny(.8)"); R("sill=('marble', .20)","sill=('front', .20)")
# the cloth of the buffet
R("za = bm+bw-i*2*bw/n; k = .02*(i % 2); quad(fB, (B['box'][0]-.0-k, F+.01, za), (-.02+.04*(i % 2), 0, -2*bw/n), (k, by-F-.02, 0), 'grey', 0)","za = bm-bw+i*2*bw/n; k = .03*(i % 2); quad(fB, (B['box'][0]-k, F+.01, za), (-.03+.06*(i % 2), 0, 2*bw/n), (k, by-F-.02, 0), 'grey', 0)")
# windows: the panes of the house
i=s.index("def window("); j=s.index("W, D, I, RM = P['WINDOWS']"); s=s[:i]+'''PANES = json.loads(subprocess.check_output(['node', '-e', f"import('{WEB}/places/resto_front.js').then(m=>console.log(JSON.stringify(m.PANES)))"]))
def window(p, key, lo, hi, x0, z0, x1, z1, blind=.42):          # frame and blinds, the posts where the house has them; same direction as the wall it is in
    d = A3(x1-x0, 0, z1-z0); L = np.linalg.norm(d); d /= L; nn = A3(-d[2], 0, d[0]); o = A3(x0, 0, z0)-nn*.07; yaw = np.arctan2(-d[2], d[0]); T_ = sorted(sorted(float((A3(q[k], 0, q[k+1])-A3(x0, 0, z0))@d) for k in (0, 2)) for q in PANES[key]); ends = [0]+[e for q in T_ for e in q]+[L]
    for a, b in zip(ends[::2], ends[1::2]): a, b = (a, b) if b-a > .07 else ((a, a+.07) if a < .01 else (b-.07, b) if b > L-.01 else ((a+b)/2-.04, (a+b)/2+.04)); box(p, o+d*(a+b)/2+A3(0, (lo+hi)/2, 0), ((b-a)/2, (hi-lo)/2, .04), 'frame', shiny(.3), yaw, 'xXZ')
    for y in (lo+.04, hi-.03): box(p, o+d*L/2+A3(0, y, 0), (L/2, .04, .035), 'frame', shiny(.3), yaw, 'YyZ')
    for q, w in ((A3(*o), 1), (A3(*o)+d*L, -1)): quad(p, q+A3(0, lo, 0) if w > 0 else q+nn*.07+A3(0, lo, 0), nn*.07*w, (0, hi-lo, 0), 'white')
    quad(p, o+A3(0, hi, 0)+nn*.07, d*L, -nn*.07, 'white')
    for a, b in T_: a, b = a-.02, b+.02; e = o+nn*.05+d*a+A3(0, hi-blind, 0); quad(p, e, d*(b-a), (0, blind, 0), 'blind', .001); box(p, e+d*(b-a)/2, ((b-a)/2, .012, .012), 'white', 0, yaw, 'Z'); box(p, e+d*(b-a)/2+A3(0, blind, 0), ((b-a)/2, .035, .035), 'white', 0, yaw, 'Zy') # roller blind; the daylight comes through it
'''+s[j:]
i=s.index("window(fN, *W['north'][:4]"); j=s.index("def sill("); s=s[:i]+'''def win(p, key, back=False, **o): a = W[key]; window(p, key, a[4], a[5], *(a[2:4]+a[:2] if back else a[:4]), **o)
win(fN, 'north'); window(fN, 'corner', *W['corner'][4:], -.9, z0, 0, z0+.9); win(fN, 'eastN'); win(fS, 'eastS'); win(fS, 'south', True, blind=.95); win(fV, 'gardenE', True); win(fV, 'gardenW', True); win(fV, 'west', True, blind=.3)
'''+s[j:]
R("quad(p, A3(x, F+.17, z)+c-M@A3(.018, 0, 0), M@A3(.036, 0, 0), (0, .50, 0), 'grey', 0)","quad(p, A3(x, F+.17, z)+c-M@A3(.010, 0, 0), M@A3(.020, 0, 0), (0, .50, 0), 'steel', 0)")
R("q['L'] = tone(bake(q['B'], q['N']))","q['L'] = tone(bake(q['B'], q['N'])); thin = np.isclose(q['A'], .001); q['L'][thin, 1] = .8; q['A'][thin] = 0; bad = np.linalg.norm(q['N'], axis=1) < .5; q['N'][bad] = (0, 1, 0); print(k, 'points without a direction:', bad.sum()) if bad.any() else None")
R("1300 if QUICK else 2600","1300 if QUICK else 2000"); R("1400 if QUICK else 2800","1400 if QUICK else 2200")
open(p,'w').write(s)
# ---- the sheet
p='resto_in_tex.py'; s=open(p).read()
R("out = np.zeros((h, w, 3)); y = 0; cols = ['#CDBE9F', '#BFB6A3', '#D8CFBB', '#B9A684', '#A9A294', '#C8B08A', '#DDD6C6', '#B7B2A6', '#C9A878', '#9F9C94']","out = np.zeros((h, w, 3)); y = 0; cols = ['#DDD3BF', '#CFC8B8', '#E6DFD0', '#CDBFA3', '#BDB8AC', '#D9C9AC', '#EAE5DA', '#C6C2B8', '#D6BF9C', '#B4B1A9', '#E2DACA', '#D3CCBD']")
R("[11, 14, 17, 21, 25]","[7, 8, 10, 11, 13]"); R("h-y-q < 8","h-y-q < 6"); R("[50, 70, 95, 130, 170]","[34, 50, 70, 95, 130]"); R("out[y+q-2:y+q, a:b] *= .42","out[y+q-1:y+q, a:b] *= .50; out[y+q-2:y+q-1, a:b] *= .84"); R("max(a, b-2):b] *= .5; lift","max(a, b-1):b] *= .62; lift")
R("out*(1-warm*.25)+out*srgb('#F0C88E')*warm*.35","out*(1-warm*.12)+out*srgb('#F0C88E')*warm*.15")
R("'#3B1A12', '#5E2A1B', '#7C3D26', '#97583A'","'#452419', '#5B2F20', '#6E3B27', '#824B32'"); R("*.55+srgb('#C89A78')*v[..., None]*.55","*.40+srgb('#B98A68')*v[..., None]*.40"); R("(1-v[..., None]*.55)","(1-v[..., None]*.40)")if "(1-v[..., None]*.55)" in s else None
R("a = np.ones((h, w, 3))*srgb('#C9B791')","a = np.ones((h, w, 3))*srgb('#CFC4AA')"); R("(.93+.10*sq)","(.965+.05*sq)")
R("'#FFD9CF', '#FFB4A4', '#FF7A66', '#F0402F', '#D92A20'","'#F3DAD2', '#F2C6BC', '#EFA598', '#EC8274', '#E86A5C'")
open(p,'w').write(s)
