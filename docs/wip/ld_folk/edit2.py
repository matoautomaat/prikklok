exec(open('/tmp/claude-0/s/315604982439/scratchpad/ld_folk/edit1.py').read().split("sub('body.py'")[0])
sub('folks.py',[
 ("hair(p, 'f', L, lo, 460, n=84)","hair(p, 'f', L, lo, 400, n=84)"),
 ("'robe', 2, lo, 28, w_skirt(.94, .16)","'robe', 2, lo, 24, w_skirt(.94, .16)"),
 ("(1.150, .72, -.002), (1.186, .47, -.004), (1.204, .40, -.005)","(1.150, .72, -.002), (1.200, .42, -.005)"),
 ("T8(lo, tris, 16), W if callable(W) else only(W), 6, 'shine', T8(lo, 60, 16)","T8(lo, tris, 16), W if callable(W) else only(W), 6, 'shine', T8(lo, 42, 16)"),
 ("T8(lo, 340, 90), only('head'), 7, 'shine', 72,","T8(lo, 320, 90), only('head'), 7, 'shine', T8(lo, 72, 36),"),
 ("    if lo: f = lambda P: (lambda w: mix(rod(np.stack([w @ X, w @ Y, w[:, 2]], 1), [(0, 0, 1.0), (0, 0, 1.34)], [.034, .002], ((0, 1, 0), 3.)), ball(np.stack([w @ X, w @ Y, w[:, 2]], 1), (.10, 0, 1.0), (.050, .016, .070)), .02))(P - c)\n    lump(","    if lo: ribbon(p, [c + A(0, 0, .96), c + A(0, 0, 1.15), c + A(0, 0, 1.34)], [.05, .07, .005], 6, only('prr'), lo, 2, Y, 'steel'); ribbon(p, [c + X * .02 + A(0, 0, 1.03), c + X * .14 + A(0, 0, 1.03)], [.05, .15], 6, only('prr'), lo, 2, Y, 'steel')\n    else: lump("),
 ("lump(p, f, c - A(.10, .10, -.05), c + A(.10, .10, 1.26), T8(lo, 90, 24), only('prr'), 6, 'shine', 90, flat('silver'))","(ribbon(p, [c + A(0, 0, .08), c + A(0, 0, .9), c + A(0, 0, 1.22)], [.095, .108, .008], 6, only('prr'), lo, 2, Y, 'steel') if lo else lump(p, f, c - A(.10, .10, -.05), c + A(.10, .10, 1.26), 70, only('prr'), 6, 'shine', 90, flat('silver')))"),
 ("T8(lo, 110, 30), only('prr'), 6, 'shine', 60, flat('silver'))","110, only('prr'), 6, 'shine', 60, flat('silver'))"),
 ("T8(lo, 420, 110), only('head'), 7, 'shine', 84, O)","T8(lo, 420, 100), only('head'), 7, 'shine', T8(lo, 84, 44), O)"),
])
sub('body.py',[("18 if lo else tris * .84, 34 if lo else 46)","18 if lo else tris * .84, 20 if lo else 46)")])
sub('spooks.py',[
 # lantern: fewer of everything, the same look
 ("ring((0, y, 0), r, r * .96, -r * .96, 10 if lo else 20, 2)","ring((0, y, 0), r, r * .96, -r * .96, 8 if lo else 18, 2)"),
 ("rows = 9 if lo else 15; T = []","rows = 5 if lo else 13; T = []"),
 ("ring((0, y, 0), q, q, -q, 8 if lo else 14, 2) for y, q in ((y0, r), (y0 + .012, r + .012), (y1 - .012, r + .012), (y1, r))]), (True, True))","ring((0, y, 0), q, q, -q, 7 if lo else 12, 2) for y, q in (((y0, r), (y1, r)) if lo else ((y0, r), (y0 + .012, r + .012), (y1 - .012, r + .012), (y1, r)))]), (True, True))"),
 ("lump(p, lambda P: np.abs(rod(P, curve([(-.06, 1.585, 0)","0 if lo else lump(p, lambda P: (rod(P, curve([(-.06, 1.585, 0)"),
 (", .011)) - .002, (-.10, 1.57, -.04), (.10, 1.72, .04), T8(lo, 60, 18)",", .012)), (-.10, 1.57, -.04), (.10, 1.72, .04), T8(lo, 60, 18)"),
 ("n = 5 if lo else 9 # ragged","n = 4 if lo else 8 # ragged"),
 # butler
 ("T8(lo, 150, 36), only('prl'), 6, 'shine', 60, flat('silver'), mist=1.)","T8(lo, 110, 24), only('prl'), 6, 'shine', T8(lo, 60, 24), flat('silver'), mist=1.)"),
 ("T8(lo, 170, 40), only('prl'), 6, 'shine', 70, flat('white'), mist=1.)","T8(lo, 130, 30), only('prl'), 6, 'shine', T8(lo, 70, 30), flat('white'), mist=1.)"),
 ("mix(ball(s, (.0, 0, 0), (.010, .19, .19)), np.maximum","ball(s, (.0, 0, 0), (.018, .19, .19)) if lo else mix(ball(s, (.0, 0, 0), (.010, .19, .19)), np.maximum"),
 # dragon
 ("p = Figure([b[0] for b in DRAGON]); L = SEG * (NS - 1); seg = 7 if lo else 12; per = 1 if lo else 2; n = (NS - 1) * per; cells = 7; a = np.linspace(0, TAU, seg + 1); rows = 3 if lo else 6","p = Figure([b[0] for b in DRAGON]); L = SEG * (NS - 1); seg = 7 if lo else 10; per = 1 if lo else 2; n = (NS - 1) * per; cells = 7; a = np.linspace(0, TAU, seg + 1); rows = 3 if lo else 5"),
 ("T8(lo, 640, 170), W, col","T8(lo, 560, 170), W, col"), ("T8(lo, 190, 50), only('jaw')","T8(lo, 130, 40), only('jaw')"), ("T8(lo, 120, 24), only('head'), 6, 'shine', 60, flat('white'))","T8(lo, 90, 24), only('head'), 6, 'shine', T8(lo, 60, 60), flat('white'))"),
 ("(.16, .0, 1.08), 100, only('jaw')","(.16, .0, 1.08), 80, only('jaw')"), ("T8(lo, 330, 80), only('head'), 7, 'shine', 76, flat('white'), sym=True)","T8(lo, 240, 70), only('head'), 7, 'shine', 76, flat('white'))"),
 ("m = 12 if lo else 26","m = 12 if lo else 22"), ("tube(pt, np.interp(np.linspace(0, 1, len(pt)), [0, .3, 1], [r * .8, r, r * .06]), 4 if lo else 5, up)","tube(pt, np.interp(np.linspace(0, 1, len(pt)), [0, .3, 1], [r * .8, r, r * .06]), 3 if lo else 4, up)"),
 ("3 if lo else 5); V, F, u, v = loft(tube(pt, np.interp","3 if lo else 4); V, F, u, v = loft(tube(pt, np.interp"),
 ("T8(lo, 330, 80), 44); p.both","T8(lo, 230, 64), 44); p.both"), ("T8(lo, 90, 24), 44); p.both","T8(lo, 70, 20), 44); p.both"),
])
