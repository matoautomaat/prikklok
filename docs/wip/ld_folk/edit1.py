import re
def sub(p, L):
    s=open(p).read()
    for a,b in L:
        n=s.count(a)
        if n!=1: print('!!',p,n,a[:80])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('body.py',[
 ("130 if lo else tris, 44, sym=True)","(100 if lo else tris * .84), 44, sym=True)"),
 ("120 if lo else tris, 40 if lo else n)","(100 if lo else tris), 40 if lo else n)"),
 ("26 if lo else tris, 34 if lo else 46)","18 if lo else tris * .84, 34 if lo else 46)"),
 ("40 if lo else tris, 34); y = V[:, 1]; k","22 if lo else tris, 34); y = V[:, 1]; k"),
])
s=open('body.py').read()
i=s.index("def shoes("); j=s.index("def ",i+5); k=s[i:j]; k2=re.sub(r"40 if lo else tris, 34\)","22 if lo else tris, 34)",k); s=s[:i]+k2+s[j:]; open('body.py','w').write(s)
sub('folks.py',[
 # princess
 ("hair(p, 'f', L, lo, 620, n=84)","hair(p, 'f', L, lo, 460, n=84)"),
 ("n = 10 if lo else 20; y = np.linspace(1.385, .72, n)","n = 6 if lo else 15; y = np.linspace(1.385, .72, n)"),
 ("r * .85, -r * .85, 5 if lo else 8, 2) for q, r in zip(y, rr)","r * .85, -r * .85, 4 if lo else 7, 2) for q, r in zip(y, rr)"),
 ("    for q, r in ((1.36, .050), (.785, .040)): V","    for q, r in () if lo else ((1.36, .050), (.785, .040)): V"),
 ("T8(lo, 130, 30), only('head'), 6, 'shine', 60, flat('gold')); ","T8(lo, 110, 24), only('head'), 6, 'shine', T8(lo, 60, 24), flat('gold')); "),
 ("(.12, 1.64, .11), 90, only('head')","(.12, 1.64, .11), 64, only('head')"),
 ("m = 12 if lo else 32; a","m = 8 if lo else 24; a"),
 ("(8 if lo else 14, 2) for y, r in ((1.186","(6 if lo else 12, 2) for y, r in ((1.186") if False else ("8 if lo else 14, 2) for y, r in ((1.186, .062), (1.215, .054), (1.236, .050))","6 if lo else 12, 2) for y, r in ((1.186, .062), (1.236, .050))"),
 ("(.08, 1.0, .14), 110, only('hips')","(.08, 1.0, .14), 80, only('hips')"),
 ("'robe', 2, lo, 32, w_skirt(.94, .16)","'robe', 2, lo, 28, w_skirt(.94, .16)"),
 ("hands(p, lo); shoes(p, lo, 3, .9, tris=50, curl=.02)","hands(p, lo); 0 if lo else shoes(p, lo, 3, .9, tris=36, curl=.02)"),
 ("'sleeve', 2, lo, 12, .26)","'sleeve', 2, lo, 10, .26)"),
 # knight
 ("head(p, 'r', 'f_knight', lo, 300,","head(p, 'r', 'f_knight', lo, 240,"),
 ("T8(lo, 90, 24), only('head'), 1, 'shine', 56,","T8(lo, 64, 20), only('head'), 1, 'shine', 56,"),
 ("T8(lo, 430, 110), only('head'), 7, 'shine', 72,","T8(lo, 340, 90), only('head'), 7, 'shine', 72,"),
 ("(.07, 1.51, .18), 70, only('head')","(.07, 1.51, .18), 54, only('head')"),
 ("6 if lo else 10); r = np.interp(np.linspace(0, 1, len(pl))","4 if lo else 8); r = np.interp(np.linspace(0, 1, len(pl))"),
 ("tube(pl, r, 5 if lo else 8, A(1, 0, 0), .75)","tube(pl, r, 4 if lo else 7, A(1, 0, 0), .75)"),
 ("(1.19, .064, .060, -.068)], 'plate', 7, lo, 18,","(1.19, .064, .060, -.068)], 'plate', 7, lo, 16,"),
 ("'flower', 3, lo, 20, w_skirt(.86, .10), flute=(8, .05, .84))","'flower', 3, lo, 16, w_skirt(.86, .10), flute=(8, .05, .84))"),
 ("lump(p, lambda P: lionhead(P, (0, .872, .150), .066), (-.09, .78, .09), (.09, .97, .23), T8(lo, 220, 50), only('hips'), 6, 'shine', 60, flat('gold'), sym=True)","lion(p, lo, (0, .872, .150), .066, (-.09, .78, .09), (.09, .97, .23), 170, 'hips', 'gold')"),
 ("lump(p, lambda P: lionhead(P, (.176, 1.158, .012), .088, Q), (.06, 1.03, -.12), (.31, 1.30, .14), T8(lo, 210, 40), lambda q: {'ua' + q: .6 * np.ones(1), 'chest': .4 * np.ones(1)}, 6, 'shine', 60, flat('brass'), sides=True)","lion(p, lo, (.176, 1.158, .012), .088, (.06, 1.03, -.12), (.31, 1.30, .14), 140, lambda q: {'ua' + q: .6 * np.ones(1), 'chest': .4 * np.ones(1)}, 'gold', Q)"),
 ("'flower', 3, lo, 9, cap=False); arm(p, [(.215, .046, 0), (.235, .062, 0), (.32, .056, 0), (.40, .050, 0), (.425, .060, 0)], 'steel', 7, lo, 10, made='shine'); hands(p, lo, 5, 110, 1.24, 'cloth')","'flower', 3, lo, 8, cap=False); arm(p, [(.215, .046, 0), (.235, .062, 0), (.32, .056, 0), (.40, .050, 0), (.425, .060, 0)] if not lo else [(.215, .056, 0), (.425, .056, 0)], 'steel', 7, lo, 8, made='shine', cap=not lo); hands(p, lo, 5, 90, 1.24, 'cloth')"),
 ("None, 4, lo, 10); legs(p, [(.09, .056, .060, -.062), (.16, .060, .064, -.064), (.28, .070, .080, -.070), (.42, .072, .094, -.066), (.45, .064, .080, -.05)], 'steel', 7, lo, 10, 'shine'); shoes(p, lo, 7, 1.22, tris=110, curl=.02)","None, 4, lo, 8); legs(p, [(.09, .056, .060, -.062), (.16, .060, .064, -.064), (.28, .070, .080, -.070), (.42, .072, .094, -.066), (.45, .064, .080, -.05)] if not lo else [(.09, .058, .062, -.062), (.45, .070, .084, -.062)], 'steel', 7, lo, 8, 'shine'); shoes(p, lo, 7, 1.22, tris=64, curl=.02)"),
 ("return mix(d, ball(s, (0, 0, .985), (.026, .026, .022)), .01)\n","return mix(d, ball(s, (0, 0, .985), (.026, .026, .022)), .01)\n    if lo: f = lambda P: (lambda w: mix(rod(np.stack([w @ X, w @ Y, w[:, 2]], 1), [(0, 0, 1.0), (0, 0, 1.34)], [.034, .002], ((0, 1, 0), 3.)), ball(np.stack([w @ X, w @ Y, w[:, 2]], 1), (.10, 0, 1.0), (.050, .016, .070)), .02))(P - c)\n"),
 ("T8(lo, 150, 30), only('prr'), 6, 'shine', 60, flat('silver'))","T8(lo, 110, 30), only('prr'), 6, 'shine', 60, flat('silver'))"),
 # armour
 ("    lump(p, helm, (-.25, 1.19, -.24), (.25, 1.73, .19), T8(lo, 560, 130)","    if lo: helm = lambda P: (lambda s: mix(np.maximum(ball(s, (0, 1.420, -.008), (.136, .156, .148)), np.maximum(1.262 - P[:, 1], -box(s, (0, 1.385, .16), (.082, .036, .10), .02))), rod(s, [(.112, 1.475, .02), (.200, 1.55, .0), (.165, 1.69, -.03)], [.026, .026, .010]), .012))(sidey(P))\n    lump(p, helm, (-.25, 1.19, -.24), (.25, 1.73, .19), T8(lo, 420, 110)"),
 ("ring((0, y, -.010), r, r, -r, 6 if lo else 10, 2)","ring((0, y, -.010), r, r, -r, 5 if lo else 7, 2)"),
 ("T8(lo, 170, 40), only('vis')","T8(lo, 120, 36), only('vis')"),
 ("T8(lo, 40, 16), only('head'), 4, 'cloth', 40, flat('white'), flag=.5)","T8(lo, 36, 16), only('head'), 4, 'cloth', 40, flat('white'), flag=.5)"),
 ("T8(lo, 50, 16), only(w), 4","T8(lo, 36, 14), only(w), 4"),
 ("    lump(p, lambda P: both(ball(P, E0, .040)","    if not lo: lump(p, lambda P: both(ball(P, E0, .040)"),
 ("T8(lo, 60, 24), lambda q: {'fa' + q","36, lambda q: {'fa' + q"),
 ("T8(lo, 40, 12), lambda q: {'sh' + q","20, lambda q: {'sh' + q"),
 ("(1.180, .082, .070, -.076)], 'steel', 7, lo, 18,","(1.180, .082, .070, -.076)], 'steel', 7, lo, 16,"),
 ("'coat', 3, lo, 18, w_skirt(.90, .12)","'coat', 3, lo, 16, w_skirt(.90, .12)"),
 ("lump(p, lambda P: lionhead(P, (0, 1.06, .128), .052), (-.08, .98, .07), (.08, 1.14, .20), T8(lo, 180, 36), only('chest'), 6, 'shine', 54, flat('brass'), sym=True)","lion(p, lo, (0, 1.06, .128), .052, (-.08, .98, .07), (.08, 1.14, .20), 150, 'chest', 'brass')"),
 ("return both(*[np.maximum(np.abs(ball(P, S0 + D * (.018 + i * .045) + A(.004, .012, 0), (.092 - i * .008, .088 - i * .010, .096 - i * .008))) - .008, -(P - S0 - D * (-.028 + i * .045)) @ A(.55, .83, 0)) for i in range(3)])","return both(*[np.maximum(ball(P, S0 + D * (.018 + i * .045) + A(.004, .012, 0), (.098 - i * .008, .094 - i * .010, .102 - i * .008)), -(P - S0 - D * (-.028 + i * .045)) @ A(.55, .83, 0)) for i in ((0, 2) if lo else (0, 1, 2))])"),
 ("T8(lo, 260, 50), lambda q: {'ua' + q: .7","T8(lo, 120, 24), lambda q: {'ua' + q: .7"),
 ("'steel', 7, lo, 8, made='shine'); arm(p, [(.24, .040, 0), (.255, .056, 0), (.33, .050, 0), (.40, .046, 0), (.428, .060, 0)], 'steel', 7, lo, 10, made='shine'); hands(p, lo, 7, 120, 1.22, 'shine')","'steel', 7, lo, 7, made='shine', cap=not lo); arm(p, [(.24, .040, 0), (.255, .056, 0), (.33, .050, 0), (.40, .046, 0), (.428, .060, 0)] if not lo else [(.24, .052, 0), (.42, .054, 0)], 'steel', 7, lo, 8, made='shine', cap=not lo); hands(p, lo, 7, 100, 1.22, 'shine')"),
 ("legs(p, [(.50, .056, .060, -.058), (.60, .070, .076, -.070), (.80, .078, .084, -.082)], 'steel', 7, lo, 9, 'shine'); legs(p, [(.09, .050, .054, -.056), (.16, .054, .060, -.058), (.30, .060, .074, -.064), (.42, .062, .086, -.060), (.455, .054, .096, -.04)], 'steel', 7, lo, 9, 'shine'); shoes(p, lo, 7, 1.12, tris=100, curl=.015)","legs(p, [(.50, .056, .060, -.058), (.60, .070, .076, -.070), (.80, .078, .084, -.082)], 'steel', 7, lo, 8, 'shine'); legs(p, [(.09, .050, .054, -.056), (.16, .054, .060, -.058), (.30, .060, .074, -.064), (.42, .062, .086, -.060), (.455, .054, .096, -.04)] if not lo else [(.09, .052, .056, -.056), (.455, .062, .086, -.05)], 'steel', 7, lo, 8, 'shine'); shoes(p, lo, 7, 1.12, tris=60, curl=.015)"),
 ("return cut(d, rod(s, [(0, .016, .1), (0, .016, .9)], .009), .003)","return d"),
 # keeper and visitors
 ("lump(p, lambda P: both(ball(P, (.05, 1.485, -.150)","0 if lo else lump(p, lambda P: both(ball(P, (.05, 1.485, -.150)"),
])
s=open('folks.py').read()
s=s.replace("def rig_turn(a, b):","def lion(p, lo, c, r, a, b, tris, W, col, turn=None): # a lion's head of metal; from far away only a boss\n    f = (lambda P: ball(P, c, (r * .95, r * .95, r * .55))) if lo else (lambda P: lionhead(P, c, r, turn)); lump(p, f, a, b, T8(lo, tris, 16), W if callable(W) else only(W), 6, 'shine', T8(lo, 60, 16), flat(col), sides=callable(W))\ndef rig_turn(a, b):",1)
s=s.replace("(.40, .025, 0), (.43, .024, 0)], None, 0, lo, 8,","(.40, .025, 0), (.43, .024, 0)], None, 0, lo, 7,")
open('folks.py','w').write(s)
