exec(open('patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'hair_volume.py',[
("def fewer(V, F, n, w=None):","def fewer(V, F, n, w=None, rim=1.):"),("ctypes.c_double(1.), None)","ctypes.c_double(rim), None)"),
("        D, o, h = s.field(); V, F = skin_of(D, o, h); from scipy.ndimage import map_coordinates;","        D, o, h = s.field(); from scipy.ndimage import map_coordinates, gaussian_filter\n        if s.far: D = gaussian_filter(D, 1.6)[::2, ::2, ::2] - .0015; h = h * 2 # who stands far away: the big shape only\n        V, F = skin_of(D, o, h);"),
("max(300, .04 * len(F))","max(300, .04 * len(F)) / (4 if s.far else 1)"),
("fewer(V, F, s.n[1 if s.far else 0], w)","fewer(V, F, s.n[1 if s.far else 0], w, .15 if s.far else .6)"),
])
f='/tmp/claude-0/s/315604982439/scratchpad/r2_head/new_do.py'
edit(f,[
("    return [(.85, .046, low), (1.16, .050, low), (1.205, .062, low), (1.245, .080 - hang, .034)] + e","    return [(.85, .092, low - .030), (1.16, .092, low - .026), (1.205, .078, low - .010), (1.245, .080 - hang, .030)] + e"),
# g05: chestnut waves that end round the jaw
("H.mass(lambda b: -36., n=9, depth=.008, open=window(low=.010, hang=.0), wave=(4., .004, 1.2))","H.mass(lambda b: -38., n=9, depth=.008, open=window(low=.020, hang=.0), wave=(4., .004, 1.2))"),
("((66, -18, .027), (63, -37, .025), (84, -30, .033), (86, -50, .024), (108, -20, .034), (112, -44, .032), (140, -30, .036), (142, -54, .027), (90, -2, .030), (166, -46, .032))] + [(180, -22, .036)]: H.ball(a + r.random() * 5, l + r.random() * 3, q, o=-.05, k=.005)","((64, -10, .028), (62, -28, .029), (80, -22, .036), (82, -40, .031), (106, -12, .036), (110, -36, .038), (138, -20, .038), (140, -42, .036), (90, 4, .032), (166, -38, .038), (122, 6, .034), (160, -6, .036))] + [(180, -20, .038)]: H.ball(a + r.random() * 5, l + r.random() * 3, q, o=-.22, k=.007)"),
# boys: a round crown
("crop(H, side=.008, back=.010, top=.012, n=11, depth=.010, zig=6.)","crop(H, side=.008, back=.010, top=.022, n=11, depth=.010, zig=6.)"),
("(-20, 84, -62, 30, .060, .030, -8), (30, 84, 72, 32, .060, .030, 8), (-70, 80, -112, 26, .062, .034, -10), (80, 80, 124, 28, .062, .034, 10), (-130, 80, -156, 14, .064, .030, -8), (150, 80, 176, 10, .064, .030, 8)","(-20, 80, -62, 22, .060, .024, -8), (30, 80, 72, 24, .060, .024, 8), (-70, 76, -112, 18, .062, .028, -10), (80, 76, 124, 20, .062, .028, 10), (-130, 76, -156, 8, .064, .026, -8), (150, 76, 176, 4, .064, .026, 8)"),
# short curls: also lower at the back
("[(180, 22, 25), (180, 50, 27), (178, -14, 21)]","[(180, 22, 25), (180, 50, 27), (178, -14, 21)] + [(f * a, l, 19) for f in (1, -1) for a, l in ((132, -26), (156, -30), (172, -32), (164, -8), (108, 0))]"),
# silver: rounder, more locks over the band in front
("crop(H, side=.004, back=.008, top=.008, low=-5., line=.004, n=11, depth=.008, zig=5.)","crop(H, side=.006, back=.008, top=.018, low=-5., line=.004, n=11, depth=.008, zig=5.)"),
# long curls: wider below, big curls
("for x, y in zip(a, l): H.ball(x + r.random() * 5, y, .029 + .007 * r.random(), o=-.18, k=.004, tile='curl')","for x, y in zip(a, l): H.ball(x + r.random() * 5, y, .032 + .008 * r.random(), o=.02, k=.004, tile='curl')"),
("H.ball(H.on(f * (x + r.random() * 4), y, -.008), None, .029 + .004 * r.random(), o=0., k=.004)","H.ball(H.on(f * (x + r.random() * 4), y, -.004), None, .032 + .005 * r.random(), o=0., k=.004)"),
])
