p='/home/user/prikklok-r2/art/sky/resto_garden.py'; t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)>=1,('missing',a[:140]); assert n==0 or t.count(a)==n,(t.count(a),a[:140]); t=t.replace(a,b)
r("far (all of it in few triangles)","cast (few boxes: they throw the shadow, nobody sees them; they lie at the end of east), far (all of it in few triangles)")
r("OAK, DARK, GOLD, PALE, INK, GREY, STEEL = '#d6cfc4', '#80604f'","OAK, DARK, GOLD, PALE, INK, GREY, STEEL = '#cbc7bf', '#5d4940'")
# --- parasol: cloth that hangs between its ribs, a border with round flaps, the light under it
a=t.index("def parasol("); b=t.index("def pole(p")
t=t[:a]+'''def parasol(p, x, z, s=1.62, h=2.95, seg=8):
    """a big square one, black, with a loose border of round flaps and nothing written on it. p: the part for the cloth"""
    rows = 3; fall = .66; low = h-fall; tt = np.linspace(-1, 1, seg+1); vv = np.linspace(0, 1, rows+1)
    def cloth(t, v): # t along the edge, v from the top to the edge; between the ribs it hangs a little
        k = np.maximum(v, .03); q = np.abs(np.sin(t*pi)); return np.stack([t*s*k, h-fall*v**.92-.055*q*v+.04*np.abs(t)**3*v*0, s*k-.03*q*v], -1)
    tg, vg = np.meshgrid(tt, vv, indexing='xy'); A = cloth(tg, vg); e = 1e-3; N = unit(np.cross(cloth(tg, np.minimum(vg+e, 1))-cloth(tg, vg-e), cloth(tg+e, vg)-cloth(tg-e, vg))); N[N[..., 1] < 0] *= -1; g = np.arange(tg.size).reshape(tg.shape); F = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 3)]); U = uv('plain', (tg+1)/2, vg).reshape(-1, 2)
    rib = .82+.30*np.abs(np.sin(tg*pi))**.7; top = np.array(hexc('#57575c'))*(rib*(.86+.22*(1-vg)))[..., None]; under = np.array(hexc('#4a453f'))*(.75+.35*np.abs(np.sin(tg*pi)))[..., None]
    n = seg*2; u = np.linspace(-1, 1, n+1); f = np.abs(np.sin(u*pi*2.5+pi/2*0)); E = cloth(u, np.ones(n+1))+[0, .0, .012]; D = E.copy(); D[:, 1] = low-.15-.10*f; D[:, 2] += .012+.02*np.sin(u*8); D[:, 0] *= 1.004
    for q in range(4):
        with p.at(x, 0, z, ry=q*pi/2):
            p.put(A.reshape(-1, 3), N.reshape(-1, 3), U, F, top.reshape(-1, 3)); p.put(A.reshape(-1, 3)-[0, .012, 0], -N.reshape(-1, 3), U, F, under.reshape(-1, 3), .10)
            for a in (1, -1): p.put(np.concatenate([E, D]), np.tile([0, .25, a], (2*(n+1), 1)), uv('plain', np.tile((u+1)/2, 2), np.repeat([.2, .8], n+1)), [k for i in range(n) for k in ([i, i+1, i+n+2], [i, i+n+2, i+n+1])], np.concatenate([np.tile(hexc('#4c4c52'), (n+1, 1)), np.tile(hexc('#5c5c62'), (n+1, 1))])*(1 if a > 0 else .75))
'''+t[b:]
r("d * s * 1.38], .014, 4, col='#3a3b40')","d * s * 1.38], .015, 4, col='#6b665e')"); r("d * s * .78], .011, 4, col='#3a3b40')","d * s * .78], .012, 4, col='#6b665e')")
# --- bar and lounge: less orange, darker lounge
r("wall = '#fff0d8'","wall = '#e6d8c4'"); r("'#e0b98c', glow=.34","'#cdb08c', glow=.26"); r("col=wall, step=.9, glow=.34","col=wall, step=.9, glow=.24",0); r("'#e6bf90', skip='Y'","'#cfae86', skip='Y'"); r("'#a5836a', step=1.6","'#8d8073', step=1.6"); r("'#a5683f', skip='Y'","'#7b5a45', skip='Y'"); r("'#a8795a', glow=.16","'#7f6250', glow=.12"); r("'#97715b'","'#7c6a5e'",0)
# --- pond: longer blocks, thicker steel
r("k=.66); ","k=.58); "); r("P(1, rl)], .022, 7","P(1, rl)], .027, 8"); r("(.045, rl - wl, .045)","(.06, rl - wl, .06)"); r("col=STEEL) for y in (wl + .22, wl + .39)]","col=STEEL) for y in (wl + .16, wl + .30, wl + .44)]")
# --- hedge with light tops
r("+ np.array([1, .95, .84]) * t ** .8 * (1.0 if y > h - .05 else .92))","+ (np.array(tip) if y > h - .2 else np.array([1, .97, .86]) * .94) * t ** .8)"); r("def hedge(p, lf, x0, z0, x1, z1, h, step=1.05, sprigs=1.6):","def hedge(p, lf, x0, z0, x1, z1, h, step=1.05, sprigs=2.4, tip=(1.25, 1.15, .72)):")
r("rng.normal(0, .035" if "rng.normal(0, .035" in t else "R.normal(0, .035, (n + 1, len(prof), 2))","R.normal(0, .05, (n + 1, len(prof), 2))")
r("+ R.uniform(-.5, .5), 0, np.array([1, 1, .95]) * R.uniform(.8, 1), base=.5)","+ R.uniform(-.5, .5), 0, np.minimum(np.array(tip) * R.uniform(.78, 1), 1), base=.5)")
# --- trees
a=t.index("    elif kind == 'column':"); b=t.index("    elif kind == 'palm':")
t=t[:a]+'''    elif kind in ('column', 'poplar'):
        w, c, m = ((h * .17, '#7f9478', 44) if kind == 'column' else (h * .13, '#9bb07f', 64)); p.lathe([[0, h], [w * .4, h * .92], [w * .8, h * .7], [w, h * .4], [w * .85, h * .1], [w * .25, .02]], 6 if lo else 9, 'hedge', c, (x, 0, z), rep=5)
        if not lo: [lf.card(x + math.sin(a) * q, y, z + math.cos(a) * q, .8 * k_, 1.0 * k_, 'needle' if kind == 'column' else 'twig', a, -.12, np.array([1, 1, .9] if kind == 'poplar' else [1, 1, 1]) * R.uniform(.72, 1), base=.35) for a, q, y, k_ in ((i * 2.4, w * (.95 - .65 * max(0, i / m - .5)), .5 + (h - 1.1) * i / m, 1 if kind == 'column' else 1.5) for i in range(m))]
    elif kind == 'big':                                                       # tall round ones behind the beech hedge
        p.tube([(x, 0, z), (x + .1, h * .3, z), (x, h * .6, z)], (.26, .2, .12), 7, 'oak', '#8a7a68')
        for dx, dy, dz, q in ((0, .78, 0, .24), (.2, .62, .05, .22), (-.22, .6, -.05, .23), (.05, .48, .16, .21), (-.08, .5, -.16, .2), (.26, .42, -.04, .16), (-.27, .4, .06, .17)): crown(p, None if lo else lf, (x + dx * h, h * dy, z + dz * h), (q * h, q * h * .86, q * h), 8, 5, 20, size=1.5, col='#e6f0cc', core='#7d9a62') if not lo else p.ball((x + dx * h, h * dy, z + dz * h), (q * h, q * h * .85, q * h), 6, 4, tile='hedge', col='#a3ba86', rep=4)
    elif kind == 'conifer':                                                   # the big yew you see from the car park: broad, many tops straight up, low arms far out
        p.tube([(x, 0, z), (x, h * .35, z)], (.3, .2), 7, 'oak', '#7a6350'); T = [(0, 0, 1, .62)] + [(math.sin(a) * d, math.cos(a) * d * .8, k, w) for i in range(15) for a, d, k, w in [(i * 2.399963 + .4, .55 + 2.55 * ((i + .5) / 15) ** .62, .94 - .56 * ((i + .5) / 15) ** .8 + .07 * math.sin(i * 2.7), .56 - .008 * i)]]
        for i, (dx, dz, k, w) in enumerate(T[:7] if lo else T):
            q = h * k; b = h * (.10 if i < 6 else .05); lean = .12 * i / 15; X, Z = x + dx * .72, z + dz * .72; w = w * (1.7 if lo else 1); p.lathe([[0, q], [w * .36, q - .5], [w * .85, q * .66], [w * 1.12, q * .42], [w * .9, b + .3], [w * .2, b]], 5 if lo else 6, 'hedge', '#64805f' if i % 3 else '#738c62', (x + dx, 0, z + dz), rep=3)
            if not lo:
                for j in range(13): a = j * 2.4 + i; f = j / 12; y = b + .25 + (q - b - .75) * f; rr = w * (1.12 if f < .45 else 1.12 - 1.05 * (f - .45) / .6); lf.card(x + dx + math.sin(a) * rr, y, z + dz + math.cos(a) * rr, .72, 1.05, 'needle', a, .10, np.array([.96, 1.0, .84]) * (.58 + .42 * f) * R.uniform(.82, 1.05), base=.3)
        if not lo: [lf.card(x + math.sin(a) * q, y, z + math.cos(a) * q * .85, 1.5, 1.0, 'needle', a, 1.0, np.array([.9, .98, .8]) * R.uniform(.62, .85), base=.3) for a, q, y in ((i * 2.4, R.uniform(2.3, 3.2), R.uniform(.5, 1.7)) for i in range(26))]
'''+t[b:]
r("(.13, .10, .09), 7, 'cane', '#a98a62', us=1.5)","(.15, .13, .11), 8, 'weave', '#9a8468')")
# --- beds: plants that have a body: a ring of leaves that lean out round a middle
a=t.index("def bed("); b=t.index("def pot(p")
t=t[:a]+'''def plant(p, lf, k, x, z, s=1., tint=1.):
    """hosta: a dome of broad leaves; tuft: a fountain of grass; bloom: a cushion with flowers; palm: a fan; twig: a round bush"""
    w, h = {'bloom': (.62, .5), 'tuft': (.8, .72), 'hosta': (.62, .5), 'palm': (1.1, 1.05), 'twig': (.6, .6)}[k]; w, h, y0 = w * s, h * s, R.uniform(0, 6); c = np.array([1, 1, 1]) * tint
    if k == 'twig': crown(p, lf, (x, .40 * s, z), (.46 * s, .40 * s, .46 * s), 7, 4, 12, size=.62 * s, col='#f0f6da', core='#7f9a68'); return
    if k == 'bloom': p.ball((x, .10 * s, z), (.26 * s, .22 * s, .26 * s), 6, 3, tile='hedge', col='#8aa56c', rep=2)
    n, d, lean = {'bloom': (4, .14, -.35), 'tuft': (4, .05, -.42), 'hosta': (6, .10, -.75), 'palm': (4, .02, -.35)}[k]
    for i in range(n): a = y0 + i * TAU / n; lf.card(x + math.sin(a) * d * s, .0, z + math.cos(a) * d * s, w, h, k, a, -lean, c * R.uniform(.84, 1), base=0)
    lf.card(x, .02, z, w * .9, h * 1.08, k, y0 + .4, 0, c, 1 if k == 'hosta' else 2)
def bed(p, lf, x0, z0, x1, z1, n, kinds, floor=True, size=1., free=()):
    """earth with plants in it, low ones in front; free: places where something else stands"""
    if floor: p.floor(x0, z0, x1, z1, .015, 'soil', '#d8cbb8', 2.4)
    got = []
    for i in range(n * 3):
        if len(got) >= n: break
        x, z = R.uniform(x0 + .3, x1 - .3), R.uniform(z0 + .3, z1 - .3); k = kinds[int(R.integers(0, len(kinds)))]; s = R.uniform(.85, 1.25) * size
        if any(a - .5 < x < c + .5 and b - .5 < z < d + .5 for a, b, c, d in free) or any(math.hypot(x - a, z - b) < .62 * size for a, b in got): continue
        got.append((x, z)); plant(p, lf, k, x, z, s)
'''+t[b:]
r("'palm', R.uniform" if False else "k, R.uniform(0, 3), 0, '#f4ffe8', 3)","k, R.uniform(0, 3), 0, '#f4ffe8', 3); k == 'palm' or [lf.card(x, .3 * s, z, .7 * s, .7 * s, k, a, .5, '#e6f2d6') for a in (0, 2.1, 4.2)]")
# --- trampoline: white edge
r("28, 'plain', '#2f6fd0', (x, 0, z), soft=False); p.lathe([[r - .005, y + .022], [r + .045, y + .052]], 28, 'plain', '#ffffff', (x, .003, z))","28, 'plain', '#eceef0', (x, 0, z), soft=False); p.lathe([[r - .005, y + .022], [r + .07, y + .054]], 28, 'plain', '#4d79b8', (x, .003, z))")
# --- places
r("(V['bar'][0] + .1, 2.7, 11.0), 4)","(V['bar'][0] + .1, 2.7, V['bar'][1] + .2), 4)"); r("(V['lounge'][0], 2.6, 19.5), 11)","(V['lounge'][0], 2.6, V['lounge'][3] - .1), 11)"); r("(V['bar'][0] + .1, 2.65, 15.2), 12)","(V['bar'][0] + .1, 2.65, V['bar'][3]), 12)")
r("20.93","z1 - .07",0); r("bulbs(east, (-18.8, 2.08","z1 = G['terrace'][3]; bulbs(east, (-18.8, 2.08")
r("x, z = -18.35, 12.9; east.tube","x, z = -18.35, 15.4; east.tube")
r("[.16, 1.9], [.23, 1.15], [.14, 1.12]], 9","[.17, 1.9], [.24, 1.2], [.26, 1.12], [.12, 1.10]], 9"); r("'#33343a', (x, 0, z)); east.box","'#4c4c52', (x, 0, z)); east.box")
r("((-18.5, 9.95, 'palm', 1.1), (-13.6, 9.95, 'hosta', .9), (-9.6, 9.95, 'palm', .9), (-6.75, 10.35, 'tuft', 1.), (-12.9, 18.1, 'bamboo', 1.), (-6.7, 20.4, 'palm', 1.2), (-18.6, 15.9, 'tuft', 1.))","Y['POTS']")
r("'tile', '#ffffff', 1.2, hole","'tile', '#f4ede2', 1.2, hole")
a=t.index("    b0, b1 = G['beds']; bed(west"); b=t.index("    return east, west, cover, leaves, mat, seat\n")
t=t[:a]+'''    b0, b1 = G['beds']; bed(west, leaves, *b0, 74, ['hosta', 'tuft', 'bloom', 'palm', 'twig', 'bloom', 'hosta'], size=1.15); mx, mz, _ = Y['SIGNS']['machines']; tx, tz, _ = Y['SIGNS']['tower']; q = [t for t in Y['TREES'] if t[0] == 'conifer'][0]
    bed(east, leaves, *b1, 46, ['hosta', 'tuft', 'twig', 'twig', 'bloom', 'palm'], free=[(mx - 1.6, mz - 1, mx + 1.6, mz + .8), (tx - 1, tz - 1, tx + 1, tz + 1), (q[1] - 2, q[2] - 1.6, q[1] + 2, q[2] + 1.6)])
    bed(west, leaves, -44.2, 3.6, -36.6, 5.2, 14, ['hosta', 'bloom', 'twig', 'tuft']); bed(west, leaves, -20.6, 18, -19.1, 23.4, 9, ['hosta', 'tuft', 'bloom', 'palm']); bed(west, leaves, -44.2, 22.4, -21, 23.4, 26, ['bloom', 'hosta', 'tuft', 'twig'], size=.85)
    for x, z, q in Y['BUSHES']: crown(west if x < -16 else east, leaves, (x, q * .8, z), (q, q * .85, q), 8, 5, 24, size=.75, col='#f2f8e0')
'''+t[b:]
# --- the shadow: boxes only
r("def far():",'''def cast():
    """what throws the shadow of the garden: boxes and sheets, a hand smaller than the things themselves"""
    p = Part('cast'); V = Y['PAVILION']; b = lambda x0, y0, z0, x1, y1, z1, **k: p.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), **k)
    for x0, z0, x1, z1, h, leaf in Y['HEDGES']:
        if leaf == 'green': b(x0 + .1, 0, z0 + .1, x1 - .1, h - .1, z1 - .1, skip='y')
    for k in ('bar', 'lounge'): x0, z0, x1, z1, h = V[k]; b(x0 - .3, h - .1, z0, x1 + .1, h, z1); b(x0 + .05, 0, z1 - .15, x0 + .2, h - .1, z1); b(x0 + .05, 0, z0 + .05, x0 + .2, h - .1, z0 + .2)
    x0, z0, x1, z1, h = V['bar']; b(V['back'], 0, z0, x1 - .05, h - .1, z1); b(x0 + .3, 0, z0, V['back'], h - .1, z0 + .08); b(x0 + .3, 0, z1 - .08, V['back'], h - .1, z1); c = V['counter']; b(c[0], 0, c[1], c[2], c[4], c[3], skip='y'); x0, z0, x1, z1, h = V['lounge']; b(x1 - .1, 0, z0, x1, h - .1, z1); b(x0 + .1, 0, z1 - .05, x1, h - .1, z1 + .03)
    for x, z, yaw in Y['SOFAS']:
        with p.at(x, 0, z, ry=yaw): b(-1.18, 0, -.36, 1.18, .40, .40, skip='y'); b(-1.18, .4, -.42, 1.18, .84, -.2)
    q = Y['POND']; x0, z0, x1, z1 = q['box']; w = q['wall']; [b(*k, skip='y') for k in ((x0, 0, z0, x1, w, z0 + .3), (x0, 0, z1 - .3, x1, w, z1), (x0, 0, z0 + .3, x0 + .3, w, z1 - .3), (x1 - .3, 0, z0 + .3, x1, w, z1 - .3))]; r = .13; C = [(x0 + r, z0 + r), (x1 - r, z0 + r), (x1 - r, z1 - r), (x0 + r, z1 - r)]; [p.tube([(C[i][0], q['rail'], C[i][1]), (C[(i + 1) % 4][0], q['rail'], C[(i + 1) % 4][1])], .025, 3) for i in range(4)]
    for id_, x, z, turn, kind, par in Y['OUT_TABLES']:
        k = Y['KINDS'][kind]; c, s = math.cos(turn), math.sin(turn)
        with p.at(x, 0, z, ry=turn): b(-k['hx'], Y['TABLE_H'] - .06, -k['hz'], k['hx'], Y['TABLE_H'], k['hz'])
        for a, e, _ in k['seats']:
            e *= 1.06; f = -1 if e > 0 else 1
            with p.at(x + a * c + e * s, 0, z - a * s + e * c, ry=turn): b(-.25, .40, -.23, .25, .45, .23); b(-.25, .45, -.27 * f - .02, .25, .88, -.27 * f + .02); b(-.27, 0, -.25, -.22, .64, -.2); b(.22, 0, -.25, .27, .64, -.2); b(-.27, 0, .2, -.22, .64, .25); b(.22, 0, .2, .27, .64, .25)
        if par:
            s, h = 1.6, 2.95; P = [(x - s, h - .7, z - s), (x + s, h - .7, z - s), (x + s, h - .7, z + s), (x - s, h - .7, z + s)]
            for i in range(4):
                for n in (1, -1): p.put([P[i], P[(i + 1) % 4], (x, h - .05, z)], [[0, n, 0]] * 3, uv('plain', [0, 1, .5], [1, 1, 0]), [[0, 1, 2]])
            p.tube([(x, 0, z), (x, h - .1, z)], .035, 4)
    for k, x, z, h in Y['TREES']: tree(p, p, k, x, z, h, True) if k != 'palm' else (p.tube([(x, 0, z), (x, h * .55, z)], .1, 4), p.ball((x, h * .6, z), (h * .38, h * .12, h * .38), 6, 3))
    for x, z, k in Y['LAMPS']: b(x - .05, 0, z - .05, x + .05, 1.24, z + .05, skip='y')
    for x, z, q in Y['BUSHES']: p.ball((x, q * .8, z), (q * .95, q * .8, q * .95), 6, 4)
    for x, z, k, s in Y['POTS']: p.ball((x, .5 * s, z), (.32 * s, .5 * s, .32 * s), 5, 4)
    x, z, _ = Y['PLAY']['trampoline']['at']; q = Y['PLAY']['trampoline']; p.lathe([[0, q['y']], [q['r'] + .3, q['y']], [q['r'] + .3, q['y'] - .06]], 12, at=(x, 0, z)); x, z, yaw = Y['PLAY']['swing']['at']; top, w = Y['PLAY']['swing']['top'], Y['PLAY']['swing']['half'] + .75
    with p.at(x, 0, z, ry=yaw): p.tube([(-w, top, 0), (w, top, 0)], .065, 4); [p.tube([(s * (w + .12), 0, e), (s * (w - .02), top, 0)], .055, 4) for s in (-1, 1) for e in (-1, 1)]
    x, z, yaw = Y['PLAY']['pingpong']['at']
    with p.at(x, 0, z, ry=yaw): b(-1.36, .70, -.75, 1.36, .76, .75)
    x, z, yaw = Y['PLAY']['slide']['at']; h = Y['PLAY']['slide']['h']
    with p.at(x, 0, z, ry=yaw), p.at(0, 0, .62): b(-.27, h - .1, -1.1, .27, h, -.6); p.quad((-.27, h, -.6), (.27, h, -.6), (.27, .4, 1.9), (-.27, .4, 1.9), 'plain', both=True); [p.tube([(s * .27, 0, e), (s * .27, h + .5, -.8)], .035, 4) for s in (-1, 1) for e in (-1.5, -.6)]
    x, z, yaw = Y['PLAY']['basket']['at']
    with p.at(x, 0, z, ry=yaw): b(-.05, 0, -.05, .05, 2.8, .05, skip='y'); b(-.5, 2.6, .1, .5, 3.3, .14)
    return p
def far():''')
r("P = build(); fr, ko = far(), koi(); f = shader(P[:3]); out = []","P = build(); fr, ko = far(), koi(); f = shader(P[:3]); out = []; ca = cast().done()")
r("    out += [fr.done(","    q = out[0]; n = len(q['V']); solid = len(q['F']) * 3; print('cast', len(ca['F']), 'triangles'); [q.__setitem__(k, np.concatenate([q[k], ca[k] + (n if k == 'F' else 0)])) for k in 'VNUCF']; out += [fr.done(")
r("{'scale': SCALE, 'turns': 4}","{'scale': SCALE, 'turns': 4, 'solid': solid}")
open(p,'w').write(t)
p='/home/user/prikklok-r2/web/sky/places/resto_yard.js'; t=open(p).read()
r("export const STEPS =","""export const BUSHES = [[-33.6, 9.6, 0.9], [-26.8, 8.6, 1], [-22.9, 11, 0.8], [-37.5, 4.3, 0.9], [-41, 4.4, 0.8], [1.1, 18.2, 0.8], [11.4, 19.2, 1.1], [12.9, 16.8, 0.8], [13.6, 21.4, 1]]; // round clipped bushes: x, z, radius
export const POTS = [[-18.4, 12.5, 'palm', 1.1], [-12.5, 12.45, 'hosta', 0.9], [-9.6, 12.45, 'palm', 0.9], [-6.75, 12.6, 'tuft', 1], [-12.9, 20.6, 'bamboo', 1], [-6.75, 22.9, 'palm', 1.2], [-18.6, 18.4, 'tuft', 1]]; // plants in pots on the terrace: x, z, leaf, size
export const STEPS =""")
open(p,'w').write(t)
