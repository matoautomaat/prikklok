D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b in L:
        assert a in s, a[:90]
        s=s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('art/sky/resto_in.py',[
("lathe(gl, [(.034*s, y+.003), (.004, y+.015), (.005, y+.10*s), (.041*s, y+.155*s), (.031*s, y+.23*s)], 6, (x, 0, z), 'glass', [.5, .55, .4, .36, .8], start=.3)",
 "lathe(gl, [(.033*s, y+.003), (.005, y+.012), (.004, y+.105*s)], 6, (x, 0, z), 'glass', [.22, .3, .45]); lathe(gl, [(.004, y+.105*s), (.040*s, y+.155*s), (.031*s, y+.23*s)], 9, (x, 0, z), 'glass', [.5, .32, .8])"),
("lathe(gl, [(.024, y+.002), (.031, y+.035), (.022, y+.075)], 5, q(.115, .02), 'glass', .5); lathe(p, [(.004, y+.01), (.03, y+.11), (0, y+.12)], 5, q(.115, .02), 'dkgreen')",
 "lathe(gl, [(.024, y+.002), (.031, y+.035), (.022, y+.075)], 6, q(.115, .02), 'glass', .5); g_ = A3(*q(.115, .02))+A3(0, y, 0)\n    for i in range(3): e = A3(np.cos(i*1.05), .0, np.sin(i*1.05))*.04; [quad(p, g_-e*k+A3(0, .03, 0), 2*e*k, (e[2]*.5, .11, e[0]*.5), 'leaf') for k in (1, -1)]"),
("(.05, TOP+.17)], 10, (-6.93, 0, -3.36), 'green', shiny(.9))","(.05, TOP+.17)], 14, (-6.93, 0, -3.36), 'jade', shiny(.9))"),
("LAMPS.append((MX, 1.95, 3.25, .8))","LAMPS.append((MX, 1.95, 3.25, .4))"),
("by+.23+.215*np.sin(t), zc+s*.255) for t in w","by+.225+.165*np.sin(t), zc+s*.255) for t in w"),("(xc+.02+.215*np.cos(t)","(xc+.055+.165*np.cos(t)"),
("[(xc-.03, by+.44, zc-.06), (xc-.06, by+.49, zc-.05), (xc-.06, by+.49, zc+.05), (xc-.03, by+.44, zc+.06)]","[(xc+.025, by+.385, zc-.06), (xc+.0, by+.43, zc-.05), (xc+.0, by+.43, zc+.05), (xc+.025, by+.385, zc+.06)]"),
])
s=open(D+'art/sky/resto_in.py').read()
i=s.index("w.stack([(1.40, .15, .135, .01)"); j=s.index("for s in (-1, 1): w.egg((s*.215, 1.385, 0)")
s=s[:i]+'''w.stack([(1.40, .155, .14, .01), (1.47, .13, .122, .005), (1.525, .108, .102, -.01), (1.53, .08, .08)])
'''+s[j:]
i=s.index("w.egg((0, .93, -.205)"); j=s.index("h_ = Clay()")
s=s[:i]+'''w.egg((0, .93, -.205), (.10, .055, .045)); tw = P['THINGS']['warrior']; stand(fV, w, 'warrior', .93, 1.90, (tw[0], F, tw[1]), tw[2], .98, .016, 900 if QUICK else 1500, shiny(.25), 3)
w = Clay(); w.stack([(1.49, .07, .072), (1.60, .058, .062)]); w.egg((0, 1.655, .004), (.086, .118, .102)); w.egg((0, 1.578, .040), (.062, .050, .064)); w.egg((0, 1.62, .066), (.066, .035, .040)) # his head apart, so it gets more points: brows, nose, cheeks, moustache, beard
w.limb((0, 1.672, .104), (0, 1.628, .122), (.010, .012, .012), (.019, .012, .014)); [w.egg((s*.090, 1.642, .0), (.015, .038, .022)) for s in (-1, 1)]; w.limb((0, 1.560, .096), (0, 1.478, .100), (.030, .02, .020), (.010, .012, .010))
for s in (-1, 1): w.limb((s*.014, 1.684, .104), (s*.062, 1.694, .080), (.012, .009, .012), (.010, .008, .012)); w.egg((s*.036, 1.662, .088), (.020, .009, .014)); w.limb((s*.008, 1.606, .114), (s*.052, 1.578, .090), (.012, .009, .010), (.008, .007, .008)); w.egg((s*.052, 1.625, .072), (.024, .024, .022))
w.egg((0, 1.592, .098), (.024, .008, .012)); w.stack([(1.712, .088, .100), (1.722, .092, .104), (1.745, .090, .102), (1.755, .074, .082), (1.785, .05, .06, -.01)]); w.egg((0, 1.81, -.012), (.056, .036, .056)); w.stack([(1.815, .040, .044, -.012), (1.885, .054, .056, -.012), (1.90, .046, .048, -.012), (1.905, .03, .03, -.012)])
stand(fV, w, 'warrior', .93, 1.90, (tw[0], F, tw[1]), tw[2], .98, .0065, 500 if QUICK else 800, shiny(.25), 2)
'''+s[j:]
i=s.index("h_.egg((0, .645, .012)"); j=s.index("for s in (-1, 1): h_.egg((s*.115, .525, 0)")
s=s[:i]+s[j:]
i=s.index("th = P['THINGS']['hero']"); j=s.index("# ------------------------------------------------------------------ the dishes")
s=s[:i]+'''th = P['THINGS']['hero']; hy = 1.165; box(fB, (th[0]-.03, hy-.07, th[1]), (.20, .07, .30), 'carve', shiny(.5), faces='xzZY'); stand(fB, h_, 'hero', .62, .90, (th[0]-.03, hy, th[1]), th[2], 1.12, .0085, 1000 if QUICK else 1600, shiny(.4), 2)
h_ = Clay(); h_.stack([(.575, .036, .036), (.62, .030, .032)]); h_.egg((0, .652, .010), (.043, .056, .050)); h_.limb((0, .656, .056), (0, .640, .064), (.006, .008, .006), (.010, .007, .008)); h_.limb((0, .622, .048), (.012, .43, .098), (.036, .03, .022), (.014, .03, .012)); h_.limb((.0, .60, .05), (-.03, .47, .085), (.03, .02, .018), (.008, .02, .008)) # head, helmet and the long beard
for s in (-1, 1): h_.limb((s*.008, .634, .058), (s*.036, .585, .055), (.007, .006, .006), (.005, .006, .005)); h_.limb((s*.008, .670, .055), (s*.032, .679, .042), (.006, .005, .006), .005); h_.egg((s*.028, .643, .036), (.014, .014, .014)); h_.limb((s*.036, .705, -.02), (s*.080, .742, -.045), (.012, .008, .008), .005); h_.limb((s*.040, .69, -.03), (s*.062, .57, -.05), (.012, .02, .012), (.018, .02, .010))
h_.stack([(.678, .049, .056), (.690, .053, .060), (.705, .050, .056), (.722, .043, .048), (.742, .026, .030)]); h_.egg((0, .752, -.006), (.018, .026, .018)); h_.egg((0, .700, .052), (.012, .014, .010))
stand(fB, h_, 'hero', .62, .90, (th[0]-.03, hy, th[1]), th[2], 1.12, .0042, 400 if QUICK else 700, shiny(.4), 1)

'''+s[j:]
open(D+'art/sky/resto_in.py','w').write(s)
s=open(D+'art/sky/resto_in_tex.py').read()
i=s.index("def warrior("); j=s.index("# ------------------------------------------------------------ food, seen from above")
s=s[:i]+'''def warrior(w=512, h=512):
    a = np.ones((h, w, 3))*srgb('#46464A'); a *= (.72+.55*noise(w, h, 14, 14, octaves=5, seed=61))[..., None]; dust = ss(noise(w, h, 7, 9, octaves=4, seed=62), .50, .74)[..., None]; a = a*(1-dust*.42)+srgb('#8C8070')*dust*.42; S = 2; q = im(a).resize((w*S, h*S)); d = ImageDraw.Draw(q); LI, DK = (152, 142, 124), (22, 21, 23)
    def L(p, wd=2, c=LI):
        P = [(x*S, y*S) for x, y in p]; d.line([(x+2, y+3) for x, y in P], fill=DK, width=wd*S, joint='curve'); d.line(P, fill=c, width=max(2, wd*S-2), joint='curve')
    def curl(x, y, r, o=0., f=1, wd=1): t = np.linspace(0, 5.4, 15); L([(x+f*r*(1-u/6.4)*np.cos(u+o), y+r*(1-u/6.4)*np.sin(u+o)) for u in t], wd)
    for ox, back in ((0, 0), (256, 1)):
        c = ox+128
        if not back: # face, broad collar with scrolls that crosses above the belt
            for s in (-1, 1): d.ellipse(((c+s*10-5)*S, 62.5*S, (c+s*10+5)*S, 67*S), fill=(20, 19, 21)); d.ellipse(((c+s*10-2)*S, 63*S, (c+s*10+2)*S, 66*S), fill=(120, 114, 104)); L([(c+s*17, 58), (c+s*9, 56), (c+s*3, 59)], 1, (26, 25, 27)); L([(c+s*2, 81), (c+s*9, 84), (c+s*14, 90)], 1, (150, 142, 128))
            L([(c-6, 85), (c+6, 85)], 1, (20, 18, 20))
            for x in (-4, 0, 4): L([(c+x, 96), (c+x*.4, 112)], 1, (120, 114, 102))
            for s in (1, -1):
                d.polygon([(X*S, Y*S) for X, Y in ((c+s*34, 112), (c+s*50, 128), (c+s*30, 172), (c-s*4, 212), (c-s*22, 212), (c+s*10, 160))], fill=(58, 56, 56)); L([(c+s*34, 112), (c+s*10, 160), (c-s*22, 212)], 2); L([(c+s*50, 128), (c+s*30, 172), (c-s*4, 212)], 2)
                for k, (x, y) in enumerate(((38, 128), (30, 146), (20, 164), (8, 182), (-6, 198))): curl(c+s*x, y, 6, k, s)
        else: L([(c-26, 104), (c, 118), (c+26, 104)], 3); L([(c-62, 150), (c-20, 190), (c-26, 214)], 2); L([(c+62, 150), (c+20, 190), (c+26, 214)], 2)
        for y in (214, 223, 231, 239, 250): L([(c-62, y), (c+62, y)], 3 if y in (214, 250) else 1)
        for x in range(-56, 60, 14): L([(c+x, 257), (c+x+8, 257), (c+x+8, 265), (c+x, 265), (c+x, 257)], 1)
        L([(c-64, 272), (c+64, 272)], 3); n = 60; t = np.linspace(0, 1, n); bx, by = c-54+104*t, 362+36*np.sin(t*8.2)+22*t # a dragon between clouds in the skirt
        for i in range(0, n, 2): r = 8*np.sin(np.pi*min(1, t[i]*.86+.10)); L([(bx[i], by[i]-r), (bx[i]+4, by[i]-r-5)], 1)
        for wd, col in ((13, DK), (11, (104, 98, 88))): d.line([(x*S, y*S) for x, y in zip(bx, by)], fill=col, width=wd*S, joint='curve')
        for i in range(2, n-2, 2): d.arc(((bx[i]-5)*S, (by[i]-5)*S, (bx[i]+5)*S, (by[i]+5)*S), 100, 260, fill=LI, width=2)
        d.ellipse(((bx[-1]-9)*S, (by[-1]-8)*S, (bx[-1]+10)*S, (by[-1]+7)*S), fill=(122, 114, 100), outline=DK, width=3); L([(bx[-1]-2, by[-1]-7), (bx[-1]-14, by[-1]-18)], 2); L([(bx[-1]+4, by[-1]-7), (bx[-1]-4, by[-1]-21)], 2); d.ellipse(((bx[-1]+1)*S, (by[-1]-4)*S, (bx[-1]+4)*S, (by[-1]-1)*S), fill=DK)
        for i in (12, 26, 40): L([(bx[i], by[i]+5), (bx[i]-4, by[i]+16), (bx[i]+3, by[i]+20)], 2)
        for k in range(22): curl(c+rng.uniform(-64, 64), rng.uniform(284, 325) if k % 2 else rng.uniform(420, 474), rng.uniform(5, 10), rng.uniform(0, 6), 1 if k % 4 else -1)
        L([(c-76, 484), (c+76, 484)], 3); L([(c-76, 494), (c+76, 494)], 2)
        for s in (-1, 1):
            for k in range(4): L([(c+s*(64+k*7), 142+k*9), (c+s*(78+k*7), 186+k*9), (c+s*(70+k*7), 236+k*4)], 1)
    return ar(q.resize((w, h), Image.LANCZOS))
def hero(w=512, h=512):
    a = grain(w, h, ('#6A3E1C', '#93602F', '#B57C44', '#CC9358'), 71, bands=26, fine=.5); a *= (.80+.36*noise(w, h, 18, 18, octaves=4, seed=72))[..., None]; S = 2; q = im(a).resize((w*S, h*S)); d = ImageDraw.Draw(q); LI, DK = (226, 174, 110), (58, 30, 12)
    def L(p, wd=2, c=LI): P = [(x*S, y*S) for x, y in p]; d.line([(x+3, y+3) for x, y in P], fill=DK, width=wd*S, joint='curve'); d.line(P, fill=c, width=max(2, wd*S-2), joint='curve')
    for ox, back in ((0, 0), (256, 1)):
        c = ox+128
        for r in range(6): # scales of the armour, belt, folds
            for x in range(-5, 6): X, Y = c+x*11+(r % 2)*5, 184+r*10; L([(X-5, Y), (X, Y+7), (X+5, Y)], 1)
        L([(c-46, 246), (c+46, 246)], 4); L([(c-46, 256), (c+46, 256)], 2); L([(c-46, 292), (c+46, 292)], 3)
        for x in range(-60, 64, 10): L([(c+x*.7, 298), (c+x+4*np.sin(x), 360), (c+x*1.12, 430)], 2 if x % 20 else 1)
        for s in (-1, 1):
            for k in range(6): L([(c+s*(46+k*8), 186+k*6), (c+s*(54+k*9), 240+k*7), (c+s*(48+k*9), 290+k*8)], 2)
        for k in range(18): x, y = c+rng.uniform(-80, 80), rng.uniform(446, 505); L([(x-9, y+4), (x, y-6), (x+10, y+5)], 3)
        if not back: # face and beard
            for s in (-1, 1): d.ellipse(((c+s*7-4)*S, 138*S, (c+s*7+4)*S, 142*S), fill=(40, 20, 8)); L([(c+s*15, 128), (c+s*8, 131), (c+s*2, 134)], 2, (52, 26, 10)); L([(c+s*2, 153), (c+s*9, 160), (c+s*14, 176)], 1)
            L([(c-5, 158), (c+5, 158)], 1, (60, 28, 14))
            for x in range(-13, 15, 3): L([(c+x, 166), (c+x*.9+2, 210), (c+x*.5+5, 262)], 1, LI if x % 2 else (112, 66, 30))
        for y in (112, 120): L([(c-20, y), (c, y+3), (c+20, y)], 1)
    return ar(q.resize((w, h), Image.LANCZOS))

'''+s[j:]
a="    def lotus(cx, cy, r):\n"; i=s.index(a); j=s.index("    for c in ((350, 90, 46)")
s=s[:i]+'''    def lotus(cx, cy, r):                                        # every petal a leaf shape with a line round it, the outer ones first
        for a in (-1.5, 1.5, -1.05, 1.05, -.62, .62, -.25, .25, 0): k = r*(1-.10*abs(a)); u = np.linspace(0, 1, 9); wd = .26*k*np.sin(np.pi*u**.8); P = [(S*(cx+k*t*np.sin(a)+w_*sg*np.cos(a)), S*(cy-k*t*np.cos(a)+w_*sg*np.sin(a))) for sg in (1, -1) for t, w_ in (zip(u, wd) if sg > 0 else zip(u[::-1], wd[::-1]))]; d.polygon(P, fill=int(150+30*abs(np.cos(a*3)))); d.line(P, fill=252, width=4)
'''+s[j:]
s=s.replace("((350, 90, 46), (440, 170, 40), (330, 220, 34), (470, 60, 26))","((350, 96, 58), (440, 176, 50), (318, 196, 40), (466, 70, 38))",1).replace("((350, 340), (440, 430), (330, 322), (470, 455)): L([(x0, 92 if x0 != 440 else 170)","((350, 340), (440, 430), (318, 312), (466, 455)): L([(x0, 96 if x0 == 350 else 176 if x0 == 440 else 196 if x0 == 318 else 70)",1)
i=s.index("    for cx, cy in ((300, 180), (720, 250), (880, 120)):"); j=s.index("    m = np.asarray(q.resize((w, h), Image.LANCZOS), float)/255; return np.dstack([ramp(m, '#D5E6EA'")
s=s[:i]+'''    for cx, cy, r in ((300, 190, 90), (700, 270, 74), (880, 130, 66)):
        d.line([(cx, cy), (cx+30, 512)], fill=190, width=7)
        for k in range(6): # five round petals with a line, a heart
            a = k*1.0472+.3; x, y = cx+r*.52*np.cos(a), cy+r*.52*np.sin(a); d.ellipse((x-r*.42, y-r*.42, x+r*.42, y+r*.42), fill=120, outline=250, width=4)
        d.ellipse((cx-r*.2, cy-r*.2, cx+r*.2, cy+r*.2), fill=230)
'''+s[j:]
s=s.replace("def flat(name)","FLAT.setdefault('jade', '#A8CBB2'); FX.setdefault('jade', len(FX))\ndef flat(name)",1)
open(D+'art/sky/resto_in_tex.py','w').write(s)
patch('web/sky/echo/resto_in.js',[("col = gloss > 0.97 ? alb * (light * 0.35 + m * 1.25) + m * fr * 0.4","col = gloss > 0.97 ? alb * (light * 0.30 + m * (0.45 + 1.1 * smoothstep(-0.05, 0.3, reflect(-Es, Ns).y) + 0.8 * smoothstep(0.55, 0.9, reflect(-Es, Ns).y))) + m * fr * 0.4")])
patch('web/sky/places/resto_plan.js',[("warrior: [-4.35, 8.05, 0.9]","warrior: [-4.35, 8.05, 2.3]")])
