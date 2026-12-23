D='/home/user/prikklok-r2/art/sky/crowd_parts/'
def edit(f,R):
    t=open(f).read()
    for a,b in R:
        assert a in t,(f,a[:70]); t=t.replace(a,b,1)
    open(f,'w').write(t)
edit(D+'hair_volume.py',[
("SHAPE = [(1.40 + .134 * np.sin(np.radians(q)), .1230 * np.cos(np.radians(q)) ** .80, .166 * np.cos(np.radians(q)) ** .80, .136 * np.cos(np.radians(q)) ** .80)","SHAPE = [(1.40 + .142 * np.sin(np.radians(q)), .1235 * np.cos(np.radians(q)) ** .93, .166 * np.cos(np.radians(q)) ** .90, .138 * np.cos(np.radians(q)) ** .90)"),
("q['shade'] * (1 if io is None else","q['shade'] * (1 if io is None or s.far else"),
("N = s.grad(P); G = inv.reshape(-1, 3);","N = s.grad(P); G = inv.reshape(-1, 3); n = np.zeros((len(V), 3)); [np.add.at(n, F[:, i], np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])) for i in range(3)]; n = unit(n)[F.ravel()[first]]; n = n * np.sign((n * N).sum()); N = unit(n + N * (0. if s.far else 1.));"),
])
edit(D+'face_paint.py',[
("def curls_tile(","""def curl_tile(w, h, c, seed=1, k=6):
    \"\"\"one big soft curl: strands that turn inwards like an S, dark between them, a light along each shoulder\"\"\"
    Y, X = np.mgrid[-1:1:h * k * 1j, -1:1:w * k * 1j]; r = np.hypot(X, Y); a = np.arctan2(Y, X); q = (a + 2.6 * r + seed) / (2 * np.pi) * 3; f = q - np.floor(q); t = .40 + .26 * np.sin(np.pi * f) ** .8 - .20 * np.clip(1 - np.minimum(f, 1 - f) / .10, 0, 1) * np.clip(r * 3, 0, 1); t = t + .26 * np.clip(1 - np.abs(f - .36) / .13, 0, 1) * np.clip((r - .28) * 5, 0, 1) * np.clip((.92 - r) * 6, 0, 1) * np.clip(.75 - Y * .8 - X * .3, 0, 1); t = t - .22 * np.clip((r - .80) / .25, 0, 1) - .06 * Y
    return Image.fromarray(ramp(c, np.clip(t, 0, 1)).astype('u1')).resize((w, h), Image.LANCZOS)
def curls_tile("""),
("put('curl', curls_tile(56, 56, c, p['seed'], 2))","put('curl', curl_tile(56, 56, c, p['seed']))"),
("put('curls', curls_tile(56, 56, c, p['seed'] + 1, p.get('fine', 3)))","put('curls', curls_tile(56, 56, c, p['seed'] + 1, 2) if p['style'] == 'fade' else curl_tile(56, 56, c, p['seed'] + 1))"),
("t = .47 + .12 * (1 - X ** 2) - .06 * X + .13 * (a - .5) + .05 * (b - .5) - .13 * Y","t = .47 + .10 * (1 - X ** 2) - .05 * X + .10 * (a - .5) + .03 * (b - .5) - .10 * Y"),
("* .25 * z * np.clip((Y - y0) * 5, 0, 1)","* .13 * z * np.clip((Y - y0) * 5, 0, 1)"),
("t = t - np.clip((abs(X) - .80) / .20, 0, 1) ** 1.6 * .42","t = t - np.clip((abs(X) - .78) / .22, 0, 1) ** 1.6 * .27"),
("t = t + g * .27 * dim","t = t + g * .22 * dim"),
("    c, k = p['lips']; T.poly([(x - w, y + .6), (x - w * .45, y + 3.1), (x - w * .12, y + 3.7), (x, y + 3.0), (x + w * .12, y + 3.7), (x + w * .45, y + 3.1), (x + w, y + .8), (x + w * .5, y - 3.9), (x, y - 5.1), (x - w * .5, y - 3.9)], c, k=k, blur=.35); T.oval((x + w * .12, y - 2.6), w * .28, .9,","    c, k = p['lips']; k = min(1., k * 1.35 + .08); T.poly([(x - w, y + 1.0), (x - w * .45, y + 4.2), (x - w * .12, y + 5.1), (x, y + 4.2), (x + w * .12, y + 5.1), (x + w * .45, y + 4.2), (x + w, y + 1.3), (x + w * .5, y - 5.2), (x, y - 6.9), (x - w * .5, y - 5.2)], c, k=k, blur=.35); T.oval((x + w * .12, y - 3.7), w * .30, 1.2,"),
("w = p['mouthw'] * 1.22; s = p.get('skew', 0.)","w = p['mouthw'] * 1.46; s = p.get('skew', 0.)"),
("lips(T, p, x, y, w * .86)\n    T.line([(x - w, y + 1.5 - s), (x - w * .52, y - .9 - s * .4), (x, y - 1.5), (x + w * .52, y - .8 + s * .5), (x + w, y + 1.9 + s)], [1., 2.1, 2.3, 2.1, 1.2], p['line'])","lips(T, p, x, y, w * .84)\n    T.line([(x - w, y + 2.2 - s), (x - w * .52, y - .9 - s * .4), (x, y - 1.7), (x + w * .52, y - .8 + s * .5), (x + w, y + 2.7 + s)], [1.1, 2.5, 2.8, 2.5, 1.4], mix(p['line'], '#000000', .16))"),
("w = p['mouthw'] * 1.10; a = curve([(x - w, y + 5.2)","w = p['mouthw'] * 1.36; a = curve([(x - w, y + 5.2)"),
])
edit(D+'head_who.py',[
("W_ = dict(wide=.97, jaw=.95, point=1.2, long=0., chin=.002, nose=.92, nosey=0., nosew=.95, cheek=.003","W_ = dict(wide=.98, jaw=1.0, point=.95, long=-.004, chin=.002, nose=.86, nosey=0., nosew=.92, cheek=.005"),
("M_ = dict(wide=.985, jaw=1.10, point=.55, long=.005","M_ = dict(wide=.985, jaw=1.12, point=.55, long=.001"),
("open=.92)","open=.95)"),
("for i, (k, p) in enumerate(WHO.items()):\n","for i, (k, p) in enumerate(WHO.items()):\n    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08)\n"),
])
f='/tmp/claude-0/s/315604982439/scratchpad/r2_head/new_do.py'
edit(f,[
# long waves: a shorter body, tips that taper below it
("H.mass(lambda b: y1 + 8 * np.sin(b * .06), n=13","H.mass(lambda b: y1 + 20 + 8 * np.sin(b * .06), n=13"),
("(-q * 46, y1 + 2, .004)], .027, .017","(-q * 44, y1 - 2, .000)], .029, .018"),("(-q * 64, y1 - 6, .004)], .032, .018","(-q * 62, y1 - 10, .000)], .034, .019"),("(q * 58, y1, .004)], .029, .017","(q * 54, y1 - 6, .000)], .031, .018"),
("(a + 4, y1 - 6 + 5 * np.sin(k * 2), .008)], .036, .016","(a + 7, y1 - 10 + 8 * np.sin(k * 2), .004)], .038, .018"),
# fringe of the bob: overlapping, round
("((-4, 4, -9, .042), (8, 17, -8, .040), (18, 30, -8, .040), (28, 43, -11, .040), (-14, -9, -8, .040), (-24, -22, -9, .040), (-34, -36, -9, .040), (-40, -50, -13, .038)): H.wisp(a, 74, b, l, w, lift=.001, t=.010, belly=.008, sink=-.004, form=(.7, 1., 1.05, 1., .8, .16), n=6)","((0, 7, -8, .050), (14, 25, -8, .050), (28, 43, -11, .048), (-14, -11, -9, .050), (-28, -29, -8, .050), (-38, -47, -12, .048), (6, 16, -5, .046), (-22, -20, -5, .046)): H.wisp(a, 74, b, l, w, lift=.001, t=.010, belly=.008, sink=-.004, form=(.7, 1., 1.05, 1.05, .95, .35), n=6)"),
("crop(H, side=.002, back=.004, top=.006, n=11, depth=.008, zig=5.)","crop(H, side=.004, back=.006, top=.010, n=11, depth=.008, zig=5.)"),
("        if abs(b) < 66 and l < -40: continue\n","        if abs(b) < 62 and l < -30: continue\n"),
("    R = [(-50, -2), (-40, 11)","    for f in (1, -1):\n        for a, l in ((60, -12), (64, -30), (66, -48), (84, -58), (104, -60)): H.ball(H.on(f * a, l, -.016), None, .032, o=0., k=.004)\n    R = [(-50, -2), (-40, 11)"),
])
