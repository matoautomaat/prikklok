import re
p='/home/user/prikklok-r2/art/sky/resto_house.py'; t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)>=1,('missing',a[:140]); assert n==0 or t.count(a)==n,(t.count(a),a[:140]); t=t.replace(a,b)
# what stands high (you see it over the roof of the bar) apart from what only the car park sees
a=t.index("    # the tower on the south side"); b=t.index("    # the shelter with the two machines"); t=t[:a]+t[a:b].replace("'yard'","'high'")+t[b:]
a=t.index("def pole():"); b=t.index("def lantern():"); t=t[:a]+t[a:b].replace("'yard'","'high'")+t[b:]
r("order = ['rooms', 'top', 'shell', 'yard']; body","order = ['rooms', 'top', 'shell', 'high', 'yard']; body")
r("    if '--quick' not in sys.argv: shade([body, lit, shiny], [], 30)\n    return body, lit, shiny, leaves, gl\n",'''    if '--quick' not in sys.argv: shade([body, lit, shiny], [], 30)
    cast(); c = M.get(['cast', 'castroof']); n = len(body['V']); c['N'] = c['N']*0+[0, 1, 0]; c['U'] = c['U']*0; c['C'] = c['C']*0+1; u, i, inv = np.unique(np.round(c['V']*500).astype(int), axis=0, return_index=True, return_inverse=True)
    for k in 'VNUC': body[k] = np.concatenate([body[k], c[k][i]])
    body['F'] = np.concatenate([body['F'], inv.ravel()[c['F']]+n]); body['parts'].update(c['parts']); return body, lit, shiny, leaves, gl
def cast():
    """what throws the shadow: boxes inside the things themselves. 'cast' walls, signs, cars, hedge; 'castroof' the roofs (not when you are indoors)"""
    b = lambda q, y0, y1, faces='XxZzY', sec='cast': box(sec, (q[0], y0, q[1]), (q[2], y1, q[3]), step=60, faces=faces)
    for k, rows in P['PANES'].items():
        if not rows: continue
        a, d, y0, y1 = V3(rows[0][0], 0, rows[0][1]), V3(rows[-1][2], 0, rows[-1][3]), 1.05, 3.1; L = np.linalg.norm(d-a); e = unit(d-a); yaw = math.atan2(-e[2], e[0])
        with at(a[0], 0, a[2], yaw):
            s = [0]+[(np.linalg.norm(V3(w[0], 0, w[1])-a), np.linalg.norm(V3(w[2], 0, w[3])-a)) for w in rows]+[L]
            for u, v in zip(s, s[1:]): u = u if np.ndim(u) == 0 else u[1]; v = v if np.ndim(v) == 0 else v[0]; v-u > .02 and box('cast', (u, y0, -.08), (v, y1, -.04), step=60, faces='XxZz')
    x0, z0, x1, z1, h = F0; st, ga = DO['street'], DO['garden']; T_ = .05; o = lambda q: q[4]-.05
    for a, d, hh, holes in (((x1, z1), (x1, z0+CUT), h, [(st[1], st[3], st[4])]), ((x1, z0+CUT), (x1-CUT, z0), h, []), ((x1-CUT, z0), (x0, z0), h, []), ((x0, z1), (x1, z1), h, []), ((MA[2], MA[1]), (MA[0], MA[1]), MA[4], []), ((MA[0], MA[1]), (MA[0], WI[1]), MA[4], []), ((MA[0], WI[3]), (MA[0], MA[3]), MA[4], []), ((VE[0], VE[1]), (VE[0], VE[3]), VE[4], []), ((VE[0], VE[3]), (VE[2], VE[3]), VE[4], [(ga[0], ga[2], ga[4])]), ((VE[2], VE[3]), (VE[2], z1), VE[4], []), ((WI[0], WI[1]), (WI[2], WI[1]), WI[4], []), ((WI[0], WI[1]), (WI[0], WI[3]), WI[4], []), ((WI[0], WI[3]), (WI[2], WI[3]), WI[4], [(DO['back'][0], DO['back'][2], DO['back'][4]), (P['WINDOWS']['herb'][0], P['WINDOWS']['herb'][2], 2.75)])):
        a, d = V3(a[0], 0, a[1]), V3(d[0], 0, d[1]); L = np.linalg.norm(d-a); e = unit(d-a); al = abs(e[2]) > .9; H_ = sorted(tuple(sorted(abs(v-(a[2] if al else a[0])) for v in q[:2]))+(q[2],) for q in holes); X = [0]+[v for q in H_ for v in q[:2]]+[L]; glass_ = any(abs(w[0]-a[0])+abs(w[2]-a[0]) < .02 and al and min(a[2], d[2])-.1 < w[1] < max(a[2], d[2])+.1 or abs(w[1]-a[2])+abs(w[3]-a[2]) < .02 and not al and min(a[0], d[0])-.1 < w[0] < max(a[0], d[0])+.1 for k in P['PANES'].values() for w in k)
        with at(a[0], 0, a[2], math.atan2(-e[2], e[0])):
            for u, v in zip(X[::2], X[1::2]):
                if v-u > .02: [box('cast', (u, y0, -.09), (v, y1, -.04), step=60, faces='XxZzYy') for y0, y1 in (((0, 1.05), (3.1, hh-.05)) if glass_ else ((0, hh-.05),))]
            for u, v, top in H_: box('cast', (u, top, -.09), (v, hh-.05, -.04), step=60, faces='Zzy')
    b(AN[:4], 0, AN[4]-.05)
    rf = 'castroof'; b((x0, z0, x1+.25, z1), h+.05, h+.2, 'XxZzYy', rf); b((WI[0], WI[1], WI[2], WI[3]), WI[4], WI[4]+.12, 'XxZzYy', rf); b((VE[0], VE[1], VE[2], VE[3]+.15), VE[4]+.05, VE[4]+.2, 'XxZzYy', rf)
    q = [(EAVE[0]-.05, EAVE[1]-.05), (RIDGE[0], RIDGE[1]-.08), (2*RIDGE[0]-EAVE[0]+.05, EAVE[1]-.05)]; A, B = [np.array([(x, y, z) for x, y in q]) for z in (MA[1]-.1, MA[3]+.1)]; M.add(rf, np.r_[A, B], [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [2, 0, 3], [2, 3, 5], [0, 2, 1], [3, 4, 5]])
    for j, z in enumerate(DORM): ya, yb = DY; [b((min(on(yb)-.3, on(ya)) if s > 0 else 2*RIDGE[0]-on(ya), z-1.1, on(ya) if s > 0 else 2*RIDGE[0]-on(yb)+.3, z+1.1), ya, yb-.05, 'XxZzY', rf) for s in (1, -1)]
    for x, z, yaw in P['ELEPHANTS']:
        b((x-.40, z-.25, x+.40, z+.25), 0, .55, 'XxZz')
        with at(x, .57, z, yaw): box('cast', (-.15, .18, -.3), (.15, .62, .32), step=60); [box('cast', (s*.11-.06, 0, k-.06), (s*.11+.06, .2, k+.06), step=60, faces='XxZz') for s in (-1, 1) for k in (.14, -.2)]
    for (x, z, yaw), k in zip(P['CARS'], ('suv', 'small', 'wagon', 'small', 'small', 'suv')):
        L, W, top, bl = dict(suv=(4.5, .93, 1.62, 1.02), wagon=(4.7, .92, 1.48, .95), small=(3.95, .86, 1.50, .95))[k]
        with at(x, 0, z, yaw): box('cast', (-W+.08, .24, -L/2+.12), (W-.08, bl-.1, L/2-.2), step=60); V = np.array([(s*w, y, zz) for y, w, a, c in ((bl-.1, W*.84, -L/2+.2, L/2-1.25), (top-.08, W*.66, -L/2+.6, L/2-2)) for s, zz in ((-1, a), (1, a), (1, c), (-1, c))]); M.add('cast', V, [[0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2], [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0], [4, 7, 6], [4, 6, 5]]); [box('cast', (s*(W-.1)-.08, 0, q-.28), (s*(W-.1)+.08, .6, q+.28), step=60, faces='XxZz') for s in (-1, 1) for q in (-L/2+.84, L/2-.86)]
    x, z, _ = P['SIGNS']['tower']; b((x-1.14, z+.02, x+1.14, z+.15), 1.35, 4.6, 'XxZzYy'); [b((x+s*1.08-.06, z, x+s*1.08+.06, z+.14), 0, 1.4, 'XxZz') for s in (-1, 1)]; b((x-1.6, z-.2, x+1.6, z+.2), 4.05, 4.3)
    x, z, _ = P['SIGNS']['machines']; b((x-1.4, z-.4, x+1.4, z+.5), 0, 2.3); b((x-1.5, z-.9, x+1.5, z+.5), 2.3, 2.42, 'XxZzYy'); b((x-1.1, z-.2, x+1.1, z-.14), 2.45, 3.6, 'XxZz')
    for x, z, _ in P['SIGNS']['boards']: b((x-.96, z-.03, x+.96, z+.03), .15, 1.42, 'XxZzYy')
    x, z, _ = P['SIGNS']['old']; b((x-.75, z-.14, x+.75, z+.08), 2.75, 5.1, 'XxZzYy'); [b((x+s*.45-.05, z-.1, x+s*.45+.05, z), 0, 2.8, 'XxZz') for s in (-1, 1)]
    for (x, z), hh in ((P['POLE'], 8.6), (P['POLE2'], 7.4)): b((x-.09, z-.09, x+.09, z+.09), 0, hh)
    x, z = P['LANTERN']; b((x-.12, z-.12, x+.12, z+.12), 0, 1.2, 'XxZz'); b((x-.3, z-.3, x+.3, z+.3), 1.2, 1.7); x, z = P['CHARGER']; b((x-.08, z-.12, x+.08, z+.12), 0, 1.36)
    for x0, z0, x1, z1, hh, k in P['HEDGES']:
        if k == 'red': b((x0+.1, z0+.1, x1-.1, z1-.1), 0, hh-.1)
''')
r("def car(x, z, yaw, col, kind):","def car(x, z, yaw, col, kind):")
r("'knots': leaves['parts']['knots']}, f'{DST}/resto_house.pack')","'knots': leaves['parts']['knots'], 'cars': CARS4}, f'{DST}/resto_house.pack')")
r("[car(x, z, yaw, c, k) for (x, z, yaw), c, k in zip(P['CARS']","globals().__setitem__('CARS4', 0); [(i == 4 and globals().__setitem__('CARS4', sum(len(f) for f in M.sec['shiny']['F'])*3), car(x, z, yaw, c, k)) for i, ((x, z, yaw), c, k) in enumerate(zip(P['CARS']")
r("'#8E3A34', '#2A3038'), K)]\n    order","'#8E3A34', '#2A3038'), K))]\n    order")
open(p,'w').write(t)
p='/home/user/prikklok-r2/web/sky/echo/resto_house.js'; t=open(p).read()
r("//   h.lights                places for look.lamps: { x, y, z, power } in metres of the site","//   h.lights                places for look.lamps: { x, y, z, power } in metres of the site\n//   h.fades                 boxes round one loose thing each (lamp post, sign, elephant): echo/fade.js lets them fade as a whole\n//   h.near(x, z, lx, lz)    you and the lens in metres of the site: what cannot be seen from there is not drawn")
r("// One mesh holds everything solid. Its triangles stand in the order rooms, top, shell, yard: what must not be seen is simply not drawn.","// One mesh holds everything solid. Its triangles stand in the order rooms, top, shell, high, yard: what must not be seen is simply not drawn.\n// Behind them lie the boxes that throw the shadow (cast, castroof): they are only drawn into the shadow picture.")
r("import { LAMPS, SOLIDS } from '../places/resto_front.js';\nimport { SIGNS } from","import { LAMPS, SOLIDS, POLE, POLE2, LANTERN } from '../places/resto_front.js';\nimport { SIGNS } from")
r("\n// the shapes of a pack:","""
const FADES = [[...POLE, 0.35, 0.45, 0, 9], [...POLE2, 0.35, 0.45, 0, 8], [...LANTERN, 0.5, 0.5, 0, 1.95], [SIGNS.tower[0], SIGNS.tower[1], 1.9, 0.5, 0, 5.4], [SIGNS.old[0], SIGNS.old[1], 1.2, 0.5, 0, 5.5], ...SIGNS.boards.map(b => [b[0], b[1], 1.1, 0.2, 0, 1.6])].map(([x, z, hx, hz, y0, y1]) => ({ x, z, hx, hz, yaw: 0, y0, y1 }));

// the shapes of a pack:""")
r("map = null, order = null, knots = 0, real = false, k = 0, lit = null;","map = null, order = null, knots = 0, cars = 0, real = false, k = 0, lit = null, yard = true, far = true;")
r("map = t; order = q.info.order; knots = q.info.knots;","map = t; order = q.info.order; knots = q.info.knots; cars = q.info.cars;")
r("add('body', q.g.body, mine({ kind: 'stone', vertexColors: true, gloss: 1.2 }), true); add('shiny', q.g.shiny, mine({ kind: 'roof', vertexColors: true, gloss: 1.7 }), true);","const b = add('body', q.g.body, mine({ kind: 'stone', vertexColors: true, gloss: 1.2 }), true), all = () => order.rooms + order.top + order.shell + order.high + order.yard; add('shiny', q.g.shiny, mine({ kind: 'roof', vertexColors: true, gloss: 1.7 }), false);\n    b.onBeforeShadow = () => b.geometry.setDrawRange(all(), order.cast + (k > 0.5 ? 0 : order.castroof)); b.onAfterShadow = see;")
r("add('lit', q.g.lit, lit, true);","add('lit', q.g.lit, lit, false);"); r(" O.leaves.material.userData.whole = true;","")
a=t.index("  // the first triangle that is drawn"); b=t.index("  return {\n    group, ready, solids: SOLIDS, lights: LIGHTS,")
t=t[:a]+'''  // which triangles are drawn: outside everything, with real rooms without the painted ones, indoors without the roofs; behind the house nothing of the car park
  function see() { if (!O.body) return; const a = k > 0.5 ? order.rooms + order.top : real ? order.rooms : 0; O.body.geometry.setDrawRange(a, order.rooms + order.top + order.shell + order.high + (yard ? order.yard : 0) - a); O.leaves.geometry.setDrawRange(k > 0.5 ? knots : 0, Infinity); O.leaves.visible = yard || k <= 0.5; O.shiny.visible = yard || far; O.shiny.geometry.setDrawRange(yard ? 0 : cars, Infinity); }
'''+t[b:]
r("group, ready, solids: SOLIDS, lights: LIGHTS,","group, ready, solids: SOLIDS, lights: LIGHTS, fades: FADES,")
r("    update(dt, cam, night = 0) { if (lit)","""    // terrace and lawn: house and bar stand before the car park. Far west on the lawn you see round the house to the cars at the beech hedge
    near(x, z, lx = x, lz = z) { const y = !(lx < -6.5 && x < -6.5 && lz > 14 && z > 13 || lx < -19 && lz > 3 && x < -17), f = !(lz > 3 && lx > -38); if (y !== yard || f !== far) { yard = y; far = f; see(); } },
    update(dt, cam, night = 0) { if (lit)""")
open(p,'w').write(t)
