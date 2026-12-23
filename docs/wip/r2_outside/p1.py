p='/home/user/prikklok-r2/art/sky/resto_house.py'; t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)>=1,('missing',a[:120]); assert n==0 or t.count(a)==n,(t.count(a),a[:120]); t=t.replace(a,b)
# --- walls: doors with their own height
r("D = sorted(sorted(np.dot(np.asarray(q)-a, d) for q in o) for o in doors)","D = sorted((*sorted(np.dot(np.asarray(q)-a, d) for q in o[:2]), o[2]) for o in doors)")
r("cut = [0]+[v for o in D for v in o]+[L]","cut = [0]+[v for o in D for v in o[:2]]+[L]")
r("[v for o in D for v in o]) if W else []","[v for o in D for v in o[:2]]) if W else []")
r("for s, e in D: # over a door, and its frame\n            c = '#4A3830' if street else TRIM; sheet('shell', (s, 2.35, .0), (e-s, 0, 0), (0, h-2.35, 0), rgb(WHITEP)); [box('shell', (x-.05, .0, -.12), (x+.05, 2.38, .04), c) for x in (s, e)]; box('shell', (s, 2.33, -.12), (e, 2.41, .04), c)",
"for s, e, u in D: # over a door, and its frame\n            c = '#33241E' if street else TRIM; sheet('shell', (s, u, .0), (e-s, 0, 0), (0, h-u, 0), rgb(WHITEP)); [box('shell', (x-.05, .0, -.12), (x+.05, u+.03, .05), c) for x in (s, e)]; box('shell', (s, u-.02, -.12), (e, u+.07, .05), c); street and box('shell', (s-.12, u+.07, -.02), (e+.12, u+.13, .10), WHITEP)")
r("h, [((st[0], st[1]), (st[2], st[3]))])","h, [((st[0], st[1]), (st[2], st[3]), st[4])])"); r("VE[4], [((ga[0], ga[1]), (ga[2], ga[3]))], pots=False)","VE[4], [((ga[0], ga[1]), (ga[2], ga[3]), ga[4])], pots=False)")
r("wall((MA[0], MA[1]), (MA[0], MA[3]), MA[4]);","wall((MA[0], MA[1]), (MA[0], WI[1]), MA[4]); wall((MA[0], WI[3]), (MA[0], MA[3]), MA[4]);")
r("(st[0]-.08, st[3]-.06, 3.1416, 1.35), (ga[0]+.06, ga[1]-.08, 1.571, .85)","(st[0]-.08, st[3]-.06, 3.1416, 1.45), (ga[0]+.06, ga[1]-.08, 1.571, 1.0)")
r("box('yard', (0, .16, -.025), (w, 2.3, .025), '#3A2620', faces='XxYy'); card('yard', (0, .16, .025), (w, 0, 0), (0, 2.14, 0), 'door'); card('yard', (w, .16, -.025), (-w, 0, 0), (0, 2.14, 0), 'door', flip=True)","box('yard', (0, .16, -.025), (w, 2.66, .025), '#2E1F1A', faces='XxYy'); card('yard', (0, .16, .025), (w, 0, 0), (0, 2.5, 0), 'door'); card('yard', (w, .16, -.025), (-w, 0, 0), (0, 2.5, 0), 'door', flip=True)")
r("box('yard', (.02, 1.42, st[1]-.20), (.045, 1.68, st[1]-.02), '#BFDDEC', faces='XZzYy'); box('yard', (.045, 1.60, st[1]-.18), (.047, 1.64, st[1]-.04), '#3F7FA8', faces='X')","box('yard', (.04, 1.50, st[1]-.32), (.065, 1.80, st[1]-.08), '#CFE4EF', faces='XZzYy'); box('yard', (.065, 1.70, st[1]-.29), (.067, 1.76, st[1]-.11), '#3F7FA8', faces='X'); box('yard', (.04, 1.36, st[1]-.44), (.13, 1.62, st[1]-.34), '#F2F3F1', faces='XZzYy')")
r("(0, 2.55, 0), 'room')","(0, P['CEIL']-.15, 0), 'room')"); r("(a, 2.72, b), (c-a","(a, P['CEIL'], b), (c-a")
r("for x in (1.6, 7.6): box('shell', (x, 1.15, 0), (x+1.5, 2.3, .05), WHITEP, faces='XxZYy'); [box('shell', (x+q, 1.23, .05), (x+q+.62, 2.22, .055), '#66808F', faces='Z') for q in (.08, .80)]; box('shell', (x-.06, 1.08, 0), (x+1.56, 1.15, .11), TRIM, faces='XxZYy')",
"for x in (1.8, 9.0): box('shell', (x, 1.35, 0), (x+1.7, 2.75, .05), WHITEP, faces='XxZYy'); [box('shell', (x+q, 1.44, .05), (x+q+.72, 2.66, .055), '#66808F', faces='Z') for q in (.09, .89)]; box('shell', (x-.06, 1.27, 0), (x+1.76, 1.35, .12), TRIM, faces='XxZYy')")
r("box('shell', (4.6, .0, 0), (5.7, 2.25, .06), WHITEP, faces='XxZY'); box('shell', (4.7, .1, .06), (5.6, 2.15, .065), '#8B9AA0', faces='Z'); tube('shell', [(10.5, 0, .09), (10.5, 2.95, .09)], .045, 8, '#C3C8CB'); box('lit', (5.05, 2.42, 0), (5.25, 2.56, .1), '#FFE2A6')",
"box('shell', (5.6, .0, 0), (6.8, 2.6, .06), WHITEP, faces='XxZY'); box('shell', (5.7, .1, .06), (6.7, 2.5, .065), '#8B9AA0', faces='Z'); tube('shell', [(12.9, 0, .09), (12.9, 3.6, .09)], .045, 8, '#C3C8CB'); box('lit', (6.1, 2.78, 0), (6.3, 2.92, .1), '#FFE2A6')")
# --- wing and annex
a=t.index("def wing():"); b=t.index("RIDGE = (-9.4, 8.6)")
t=t[:a]+'''def wing(): # kitchen and stores. Where the kitchen is you walk in: a hole for its back door and for the window over the herb garden (their frames and glass belong to the kitchen)
    B, K = DO['back'], P['WINDOWS'].get('herb'); holes = [(B[0], B[2], 0, B[4])]+([(K[0], K[2], K[4], K[5])] if K else [])
    for x0, z0, x1, z1, h in (WI, AN):
        for side, (a, b) in enumerate((((x0, z1), (x1, z1)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1)), ((x1, z1), (x1, z0)))):
            if h == WI[4] and x0 == WI[0] and side == 3: continue                # the wing goes on into the house
            L = math.dist(a, b); d = (np.array(b)-a)/L; yaw = math.atan2(-d[1], d[0]); O = [(p-x0, q-x0, l, u) for p, q, l, u in holes] if side == 0 and x0 == WI[0] else []; tint = rgb('#F4F0E8')
            with at(a[0], 0, a[1], yaw):
                X = sorted({0, L, *(v for o in O for v in o[:2])})
                for s, e in zip(X, X[1:]):
                    q = [o for o in O if o[0] <= s+.01 and o[1] >= e-.01]; lo, up = (q[0][2], q[0][3]) if q else (0, 0)
                    if not q or lo > .3: sheet('shell', (s, 0, .02), (e-s, 0, 0), (0, .3, 0), None, 'plinth')
                    if q: lo and sheet('shell', (s, .3, 0), (e-s, 0, 0), (0, lo-.3, 0), tint, 'plaster', step=2); sheet('shell', (s, up, 0), (e-s, 0, 0), (0, h-up, 0), tint, 'plaster', step=2)
                    else: sheet('shell', (s, .3, 0), (e-s, 0, 0), (0, h-.3, 0), tint, 'plaster', step=2)
                for i in range(int(L/3.7)): # windows that are only painted, a door
                    x = 1.1+i*3.7
                    if any(x < o[1]+.3 and x+1.4 > o[0]-.3 for o in O): continue
                    if i == 1 and side < 2: box('shell', (x, 0, 0), (x+1.1, 2.5, .05), '#C9CED2', faces='XxZY'); box('shell', (x+.09, .1, .05), (x+1.01, 2.4, .055), '#AEB6BC', faces='Z')
                    else: box('shell', (x, 1.45, 0), (x+1.4, 2.65, .05), WHITEP, faces='XxZYy'); box('shell', (x+.08, 1.53, .05), (x+.66, 2.57, .052), '#6E8796', faces='Z'); box('shell', (x+.74, 1.53, .05), (x+1.32, 2.57, .052), '#7C96A4', faces='Z'); box('shell', (x-.05, 1.38, 0), (x+1.45, 1.45, .10), TRIM, faces='XxZYy')
    x0, z0, x1, z1, h = WI; box('top', (x0-.1, h, z0-.1), (x1, h+.16, z1+.1), '#59606B', faces='XxZzy'); sheet('top', (x0-.1, h+.16, z1+.1), (x1-x0+.1, 0, 0), (0, 0, z0-z1-.2), rgb('#6E7682')); [box('top', (x, h+.16, z0), (x+.05, h+.2, z1), '#7E8794', faces='XxY') for x in np.arange(x0+1, x1, 1.6)]
    for u0, w0, u1, w1, n in ((x1-6.6, z0+.3, x1-1.4, z0+3.9, 3), (x1-14.5, z0+.4, x1-8.2, z0+2.0, 4)): # the glass roofs with white bars over the kitchen
        y = h+.16; box('top', (u0, y, w0), (u1, y+.42, w1), WHITEP, faces='XxZz'); sheet('top', (u0+.06, y+.42, w1-.06), (u1-u0-.12, 0, 0), (0, 0, w0-w1+.12), rgb('#A9C0CC')); [box('top', (v-.05, y+.42, w0), (v+.05, y+.48, w1), WHITEP, faces='XxY') for v in np.linspace(u0+.05, u1-.05, n+1)]; [box('top', (u0, y+.42, v-.05), (u1, y+.48, v+.05), WHITEP, faces='ZzY') for v in (w0+.05, (w0+w1)/2, w1-.05)]
    x, z = x0+8.5, z1-1.5; tube('top', [(x, h, z), (x, h+1.4, z)], .24, 10, '#AEB5BB'); tube('top', [(x, h+1.4, z), (x, h+1.58, z)], .34, 10, '#9AA1A8'); box('top', (x-4, h+.1, z-.5), (x-2.8, h+.9, z+.5), '#B9BFC4')
    x0, z0, x1, z1, h = AN; box('top', (x0-.1, h, z0-.1), (x1+.1, h+.2, z1+.1), '#F1EFE8', faces='XxZzYy'); box('shell', (x0+.4, 0, z1), (x1-.2, WI[4]-.25, WI[1]), '#8C9299', faces='XxY')   # between the two a low flat roof
    [box('yard', (-29.2+i*1.1, 0, z0-1.05), (-28.3+i*1.1, 1.15, z0-.25), c) for i, c in enumerate(('#4C5B4A', '#3F4A58', '#4C5B4A'))]; [box('yard', (-29.24+i*1.1, 1.15, z0-1.1), (-28.26+i*1.1, 1.22, z0-.2), '#2F3640') for i in range(3)]
'''+t[b:]
r("RIDGE = (-9.4, 8.6); EAVE = (-3.95, 3.16);","RIDGE, EAVE = tuple(P['RIDGE']), tuple(P['EAVE']); DORM = (MA[3]-2.35, -1.95, MA[1]+3.35); DY, DS = (5.15, 7.4), 1.18 # where the dormers stand, how high, how much bigger than the first ones\n")
# --- roofs
r("y0, y1 = 3.0, 3.26\n","y0, y1 = h, h+.26\n")
r("n = 116; z = np","n = 112; z = np"); r("y = y0+.025*np.sign(np.sin(np.arange(n*4+1)*math.pi/2+.01))*1; w = y0+.028*np","w = y0+.040*np"); r("w-.012, z], 1), np.stack([np.full_like(z, e+.03), w+.022, z], 1)","w-.02, z], 1), np.stack([np.full_like(z, e+.03), w+.035, z], 1)")
r("None, rgb('#5C5E63'))","None, rgb('#474A50'))"); r("rgb('#A9A59B'))\n","rgb('#8E8D88'))\n")
r("(x1-.02, 2.82, z0+CUT), (x1+.06, 2.98, z1+.1)","(x1-.02, h-.20, z0+CUT), (x1+.06, h-.02, z1+.1)"); r("(x1, 2.90, z0-.1)","(x1, h-.10, z0-.1)")
r("g = [(e+.0, 2.99), (e-.005, 2.90), (e+.05, 2.865), (e+.11, 2.875), (e+.135, 2.99)]","g = [(e+.0, h-.03), (e-.005, h-.12), (e+.05, h-.165), (e+.11, h-.155), (e+.145, h-.03)]")
r("[4, 6, 7]], None, rgb('#C4C9CC'), None)","[4, 6, 7]], None, rgb('#B4BCC2'), None)")
r("box('top', (e-.01, 2.855, zz-.02), (e+.145, 2.995, zz+.02), '#A9AFB3', faces='XZzy')","box('top', (e-.01, h-.175, zz-.02), (e+.155, h-.025, zz+.02), '#98A0A6', faces='XZzy')"); r("(e-.01, 2.87, zz), (e+.135, 2.99, zz+.02)","(e-.01, h-.16, zz), (e+.145, h-.03, zz+.02)")
r("(x1+.09, 2.7, z1-.06), (e+.06, 2.88, z1-.06)","(x1+.09, h-.34, z1-.06), (e+.06, h-.15, z1-.06)")
r("enumerate((MA[3]-2.7, (MA[1]+MA[3])/2, MA[1]+2.7))","enumerate(DORM)",2)
r("y0, y1, w = 4.32, 6.0, 1.02; xf","y0, y1, w = *DY, 1.02*DS; xf"); r("with at(xf, y0, zc, 1.5708): # its front: the case of the shutter, the shutter, below it the window\n                    hh = y1-y0-.20;","with at(xf, y0, zc, 1.5708, DS): # its front: the case of the shutter, the shutter, below it the window\n                    w = 1.02; hh = (y1-y0-.20)/DS;")
r("(0.0, .52, .60)[j]*hh","(0.0, .42, .30)[j]*hh")
r("ya = 6.72; tilt = (.42, .30, 0)[j]","ya = 8.75; tilt = (.42, .30, 0)[j]"); r("up = d*.86; W = V3(0, 0, -.5)","up = d*1.05; W = V3(0, 0, -.62)")
r("math.sin(tilt); hinge = A+up*.93+n*.07; dv = -(d*c-n*s)*.80","math.sin(tilt); hinge = A+up*.93+n*.07; dv = -(d*c-n*s)*.98")
r("ya, yb = 3.36, 2.86; zb","ya, yb = h+.56, h+.06; zb"); r("np.linspace(x0-.12, x1-.05, 10)","np.linspace(x0-.12, x1-.05, 11)"); r("for t in (.33, .66): z = zb","for t in (.25, .5, .75): z = zb")
# --- signs
r("hgt = .62\n","hgt = L['high']; tl = .20\n"); r("b*hgt+(a/w)*.10)","b*hgt+(a/w)*tl)")
r("for y in (.02, .34): tube('top', [(-L['knots']-.05, y, -.16), (L['knots']+.05, y+.10, -.16)], .022, 5, '#C9CED1')","for y in (.03, .42): tube('top', [(-L['knots']-.05, y, -.16), (L['knots']+.05, y+tl, -.16)], .024, 5, '#C9CED1')")
r("t = .10*(x/L['knots']+1)/2; tube('top', [(x, -.52, -.16), (x, .42+t, -.16)], .02, 5, '#C2C7CB'); tube('top', [(x, .30+t, -.16), (x, -.44, -.80)], .017, 5, '#B4BABE')","t = tl*(x/L['knots']+1)/2; tube('top', [(x, -.82, -.16), (x, .50+t, -.16)], .022, 5, '#C2C7CB'); tube('top', [(x, .36+t, -.16), (x, -.72, -1.0)], .018, 5, '#B4BABE')")
r("card('knots', (x-.40, -.34+.05*s, -.06), (.80, 0, 0), (0, 1.30, 0), 'knot'); card('knots', (x+.40, -.34+.05*s, -.09), (-.80, 0, 0), (0, 1.30, 0), 'knot', flip=True)","card('knots', (x-.50, -.42+tl/2*(1+s), -.06), (1.0, 0, 0), (0, 1.60, 0), 'knot'); card('knots', (x+.50, -.42+tl/2*(1+s), -.09), (-1.0, 0, 0), (0, 1.60, 0), 'knot', flip=True)")
r("box('yard', (-.05, .1, -D), (.05, Ht, D), K); box('yard', (-W","box('yard', (-.44, .1, -D), (-.34, Ht, D), K); box('yard', (-W")
r("for s, n in ((1, 'mach1'), (-1, 'mach2')): c = s*W/2; card('lit', (c-W/2+.05, .1, D-.10), (W-.10, 0, 0), (0, 2.02, 0), n); box('yard', (c-W/2+.05, 2.12, D-.14), (c+W/2-.05, Ht+.1, D-.10), K, faces='Z'); box('yard', (c-W/2+.05, .1, D-.10), (c+W/2-.05, .16, D-.04), '#464D59', faces='ZY')","for u0, u1, n in ((-W+.05, -.44, 'mach1'), (-.34, W-.05, 'mach2')): card('lit', (u0, .1, D-.10), (u1-u0, 0, 0), (0, 2.02, 0), n); box('yard', (u0, 2.12, D-.14), (u1, Ht+.1, D-.10), K, faces='Z'); box('yard', (u0, .1, D-.10), (u1, .16, D-.04), '#464D59', faces='ZY') # drinks on the left, narrow; warm meals on the right")
r("x = P['SIGNS']['old'][0]-1.2; z = -22.8\n","x, z, _ = P['SIGNS']['old']\n"); r("with at(P['SIGNS']['old'][0]-1.2, 0, -22.8):","with at(P['SIGNS']['old'][0], 0, P['SIGNS']['old'][1]):")
# --- ground
a=t.index("def ground():"); b=t.index("def bush(sec")
t=t[:a]+'''SOFT = [(R.uniform(.05, .5), R.uniform(0, TAU), R.uniform(0, TAU)) for _ in range(9)]
def wear(x, z):
    """how light the tar is at a place: driven smooth and pale where cars go, dark where they stand, old patches"""
    v = sum(math.sin(x*f*math.cos(a)+z*f*math.sin(a)+b)*(.05/(1+f*2)) for f, a, b in SOFT); v += .06*math.exp(-((x-7.6)/1.3)**2)*(z > -14)+.05*math.exp(-((z+14.6)/1.5)**2); v -= .07*math.exp(-((x-4.2)/1.1)**2)*(abs(z) < 11)*(.6+.4*math.sin(z*1.96)); return V3(1.0, .995, .985)*(.96+v)
def tarmac(x0, z0, x1, z1, y, k=1., step=2.0):
    tw, th = SIZE['tar']; yy, hh = T.ROWS['tar']; n = max(1, math.ceil((x1-x0)/step)); z = z1; i = 0
    while z > z0+1e-6:
        e = max(z0, z-th); X = np.linspace(x0, x1, n+1); V = np.array([(x, y, q) for q in (z, e) for x in X]); u = X/tw+i*.37; u -= math.floor(u.min()); M.add('yard', V, grid(n, 1), np.stack([np.r_[u, u], np.r_[np.full(n+1, (yy+hh-1.5)/T.S), np.full(n+1, (yy+hh-1.5-(z-e)/th*(hh-3))/T.S)]], 1), np.array([wear(v[0], v[2])*k for v in V])); z = e; i += 1
def ground():
    for q in P['GROUND']['tar']: tarmac(*q, .02)
    x0, z0, x1, z1 = P['GROUND']['road']; tarmac(x0+.25, z0, x1, z1, .03, .84); box('yard', (x0-.05, 0, z0), (x0+.25, .07, z1), '#C9C7C0', faces='XxY', step=2); [strip(x1-.55, z, x1-.55, z+1.6, .14, .045) for z in np.arange(z0+1, z1-1, 3.6)]
    c, s = .81, -.59
    for z in (-9.4, -6.2, -3.0, -.2, 3.6, 6.8): strip(4.3-1.8*c, z-1.8*s, 4.3+1.8*c, z+1.8*s)
    for z in np.arange(-15.4, 11, 2.8): strip(9.6, z+.25, 14.2, z-.3)
    for x in np.arange(-31.55, 11, 3.05): strip(x-1.0, -21.6, x+1.2, -17.7)
    for a in ((1.1, 9.6, .7, 14.2), (4.5, 11.9, 4.1, 14.2), (4.5, 11.9, 11.2, 11.9), (11.2, 11.9, 11.5, 14.2)): strip(*a)
    t = np.linspace(0, TAU, 21); q = np.stack([4.1+np.cos(t)*.85, 1.5+np.sin(t)*.85], 1); [strip(*q[i], *q[i+1], .09) for i in range(20)]; strip(4.1-.6, 1.5-.6, 4.1+.6, 1.5+.6, .09)
    card('leaves', (4.8, .04, -1.2), (0, 0, -1.0), (-1.0, 0, 0), 'chair')
'''+t[b:]
r("n=11, m=4):","n=9, m=3):"); r("for a in np.arange(x0, x1-1.5, 1.95)]","for a in np.arange(x0, x1-1.5, 2.1)]"); r("np.arange(x0+.2, x1-.2, .42)], .50, .32","np.arange(x0+.2, x1-.2, .55)], .55, .34"); r("for x in np.arange(-6, 11, .62)]","for x in np.arange(-34, 11, .95)]")
r("x, z = P['POLE']; T2 = (10.2, 13.6); top = 8.6","x, z = P['POLE']; T2 = tuple(P['POLE2']); top = 8.6"); r("wire((x, top-.6, z), (-3.95, 3.7, -8.9), .5)","wire((x, top-.6, z), (EAVE[0]-.4, EAVE[1]+1.0, MA[1]-.2), .5)"); r("(16.8, 7.4, 22.8)","(16.8, 7.4, 25)")
r("with at(12.6, 0, 9.4, .2):","with at(P['LANTERN'][0], 0, P['LANTERN'][1], .2):")
r("K = ('suv', 'small', 'wagon', 'van', 'small')","K = ('suv', 'small', 'wagon', 'small', 'small', 'suv')"); r("('#23262B', '#5C6672', '#6B5F58', '#C9CFD3', '#A8443A'), K)","('#202329', '#59636F', '#4B4F55', '#D9DDDF', '#8E3A34', '#2A3038'), K)")
r("('#33373D', '#66707C', '#75695F', '#C9CFD3', '#A8443A')","('#2E3238', '#626C78', '#565A60', '#D9DDDF', '#8E3A34', '#343A42')")
# --- far
r("b([x0, z0, x1, z1], 2.5, 3.0, '#F1F1EC'); b([x0, z0, x1-.10, z1-.1], 1.0, 2.5, '#4D5760', 'XZz')","b([x0, z0, x1, z1], 3.1, h, '#F1F1EC'); b([x0, z0, x1-.10, z1-.1], 1.0, 3.1, '#4D5760', 'XZz')")
r("(x1-.04, 1.05, w[3]-.06), (0, 0, w[1]-w[3]+.12), (0, .95, 0)","(x1-.04, 1.05, w[3]-.06), (0, 0, w[1]-w[3]+.12), (0, 1.4, 0)"); r("(x1-.03, 2.0, w[3]-.06), (0, 0, w[1]-w[3]+.12), (0, .5, 0)","(x1-.03, 2.45, w[3]-.06), (0, 0, w[1]-w[3]+.12), (0, .65, 0)")
r("b([x1-.05, z-.09, x1+.02, z+.09], 1.0, 2.5,","b([x1-.05, z-.09, x1+.02, z+.09], 1.0, 3.1,"); r("b([-.06, .4, .02, 2.0], .1, 2.3, '#4A2F26', 'X'); [b([x1-.12, z-.35, x1+.0, z+.35], 1.0, 2.5, '#D8D8D3', 'XZz') for z in (.05, 2.3)]; box(F, (.0, 0, .4), (2.2, .12, 2.0)","st = DO['street']; b([-.06, st[1], .02, st[3]], .1, st[4], '#33241E', 'X'); [b([x1-.12, z-.5, x1+.0, z+.5], 1.0, 3.1, '#D8D8D3', 'XZz') for z in (st[1]-.5, st[3]+.3)]; box(F, (.0, 0, st[1]), (2.2, .12, st[3])")
r("(e, 3.03, z1+.12), (0, 0, z0-z1-.24), (x0-e, .26, 0)","(e, h+.03, z1+.12), (0, 0, z0-z1-.24), (x0-e, .26, 0)"); r("b([e-.05, z0-.12, e, z1+.12], 2.88, 3.06, '#77797D', 'XZz'); sheet(F, (x0, 2.95, z1+.12), (e-x0, 0, 0), (0, .12, 0), rgb('#8D8F93')); sheet(F, (e, 2.95, z0-.12)","b([e-.05, z0-.12, e, z1+.12], h-.12, h+.06, '#77797D', 'XZz'); sheet(F, (x0, h-.05, z1+.12), (e-x0, 0, 0), (0, .12, 0), rgb('#8D8F93')); sheet(F, (e, h-.05, z0-.12)")
r("b([on(6)-.2, zc-1.02, on(4.32)+.1, zc+1.02], 4.3, 5.95, '#E9EAE8', 'XZz', top='#434850'); b([on(4.32)+.08, zc-.86, on(4.32)+.13, zc+.86], 4.42, (4.5, 5.1, 5.3)[j], '#8FA9B8', 'X', G); b([on(7.4)-.05, zc-.45, on(6.75)+.06, zc+.45], 6.72, 7.35, '#3B322E', 'XZzY')","ya, yb = DY; b([on(yb)-.2, zc-1.2, on(ya)+.1, zc+1.2], ya, yb, '#E9EAE8', 'XZz', top='#434850'); b([on(ya)+.08, zc-1, on(ya)+.13, zc+1], ya+.1, ya+(.2, 1.0, .75)[j], '#8FA9B8', 'X', G); b([on(9.5)-.05, zc-.6, on(8.75)+.06, zc+.6], 8.72, 9.5, '#3B322E', 'XZzY')")
r("b([v[0]+.05, v[1], v[2], v[3]-.05], 1.0, 2.45, '#596670', 'xZ'); b(v[:4], 2.45, 2.75, '#F1F1EC', 'xZ'); [b([x-.08, v[3]-.08, x+.08, v[3]+.01], 1.0, 2.5, '#F6F6F3', 'xXZ') for x in (-13, -12.5, -10.5, -9.17, -7.7, -6.23, -4.9)]; sheet(F, (v[0]-.15, 2.86, v[3]+.25), (v[2]-v[0]+.15, 0, 0), (0, .5, v[1]-v[3]-.25), rgb('#A9BDC7'), step=30); b([v[0]-.15, v[3]+.2, v[2], v[3]+.28], 2.72, 2.9, '#F6F6F3', 'xXZ')",
"b([v[0]+.05, v[1], v[2], v[3]-.05], 1.0, 2.95, '#596670', 'xZ'); b(v[:4], 2.95, v[4], '#F1F1EC', 'xZ'); [b([x-.08, v[3]-.08, x+.08, v[3]+.01], 1.0, 2.95, '#F6F6F3', 'xXZ') for x in sorted({round(q, 2) for k in ('gardenE', 'gardenW') for w in P['PANES'][k] for q in (w[0], w[2])})]; sheet(F, (v[0]-.15, v[4]+.06, v[3]+.25), (v[2]-v[0]+.15, 0, 0), (0, .5, v[1]-v[3]-.25), rgb('#A9BDC7'), step=30); b([v[0]-.15, v[3]+.2, v[2], v[3]+.28], v[4]-.08, v[4]+.1, '#F6F6F3', 'xXZ')")
r("[((q-w/2)*k, r*.62) for q, r in g]","[((q-w/2)*k, r*L['high']+(q/w)*.2) for q, r in g]")
r("for x, z in (P['POLE'], (10.2, 13.6)): tube","for x, z in (P['POLE'], P['POLE2']): tube")
r("for z in np.arange(-7.5, 9, 2.5): flat([8.8, z, 13.6, z+.14]","for z in np.arange(-15.4, 11, 2.8): flat([9.4, z, 14.2, z+.14]"); r("np.arange(-40, 6, 2.6)","np.arange(-31.5, 11, 3.05)")
r("flat([14.8, -24, 15.05, 23], .07","flat([14.8, -24, 15.05, 25.5], .07")
r("if kind == 'conifer' or kind == 'column': [tube","if kind in ('conifer', 'column', 'poplar'): [tube"); r("((0, 0, 1, .75),))]","((0, 0, 1, .75 if kind == 'column' else 1.5),))]"); r("g = h*(.36 if kind == 'round' else .38); lo = h*.42 if kind == 'round' else h*.72","big = kind != 'palm'; g = h*(.36 if big else .38); lo = h*.3 if big else h*.72"); r("'#5C8F42' if kind == 'round' else '#6B9A48'","'#5C8F42' if big else '#6B9A48'")
open(p,'w').write(t)
