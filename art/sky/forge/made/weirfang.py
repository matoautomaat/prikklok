"""The Weirfang of the river: an eel as long as a boat that came out of the deep water under the weir. It holds its head high like a snake, its teeth are glass, a torn amber sail
runs over its back and small cold lamps along its side. Behind its head hang red gills like wet feathers."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 83, .0066, 1024
HEAD = arr([0, .760, .270]); t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
LINE = arr([[0, .060, -1.440], [0, .078, -1.150], [0, .100, -.850], [0, .118, -.560], [0, .130, -.280], [0, .160, -.030], [0, .300, .130], [0, .520, .185], [0, .700, .220], [0, .760, .270]]); RAD = [.014, .050, .078, .098, .112, .122, .116, .096, .084, .080]
BODY = [(0, .125, -.300), (0, .115, -.520), (0, .100, -.750), (0, .088, -.980), (0, .075, -1.200)]
PACK = dict(tall=1.65, near=3200, middle=1550, far=780, size=512, quality=76, bones=f"""
    hips - 0 .145 -.100\nchest hips 0 .250 .090\nneck chest 0 .500 .180\nhead neck 0 .720 .235 > 0 .740 .560\njaw head 0 .700 .300 > 0 .640 .520
    """+'\n'.join(f"b{i+1} {'hips' if i == 0 else f'b{i}'} {t(p)}" for i, p in enumerate(BODY))+f" > {t(LINE[0])}\nwl1 chest .085 .380 .150\nwl2 wl1 .230 .420 .070 > .380 .400 -.020\nx_gill_l head .060 .760 .215 > .190 .640 .060")
at = lambda z: smooth_line(LINE, 80)[np.argmin(np.abs(smooth_line(LINE, 80)[:, 2]-z))]
def rough(P, N): return .0016*fbm(P, 40, 3)-.0022*np.maximum(0, np.sin(P[:, 2]*150+14*np.abs(P[:, 0])))*step(.34, .14, P[:, 1])+.0012*fbm(P, 90, 2)
def shape(s):
    body = limb(LINE, RAD, 1.18, up=(1, 0, 0), n=52) if False else limb(LINE, RAD, .84, up=(1, 0, 0), n=52)
    lip = both(limb([[.045, .150, -.20], [.060, .125, -.50], [.045, .100, -.85], [.020, .080, -1.15]], [.030, .034, .026, .008], n=20), 0)      # a fold along its side, where the lamps sit
    s.solid('body', 'hide', melt(.02, body, lip), 1080, rough, cell=.0068)
    j = lambda x, y, z: HEAD+arr([x, y, z])
    top = melt(.016, limb([j(0, -.010, -.03), j(0, .018, .06), j(0, .008, .17), j(0, -.012, .285)], [.082, .084, .062, .034], .92, up=(0, 1, 0), n=16), both(limb([j(.030, .062, .030), j(.054, .058, .085), j(.040, .030, .150)], [.018, .026, .012], n=9), 0), both(limb([j(.066, -.020, .02), j(.058, -.030, .13), j(.026, -.034, .255)], [.024, .020, .014], n=10), 0))
    eyes = both(ball(j(.064, .034, .100), (.020, .018, .025)), 0); low = melt(.012, limb([j(.060, -.066, .010), j(.050, -.098, .110), j(.022, -.100, .235), j(-.022, -.100, .235), j(-.050, -.098, .110), j(-.060, -.066, .010)], [.028, .025, .018, .018, .025, .028], n=26), ball(j(0, -.090, .090), (.046, .016, .090)))
    s.solid('head', 'hide', cut(top, eyes, .005), 470, rough, hold=lambda P: step(.34, .44, P[:, 2]), cell=.0052, bone='head', dense=1.8); s.solid('jaw', 'hide', low, 190, rough, cell=.0052, bone='jaw', dense=1.3)
    s.solid('eyes', 'gleam', both(ball(j(.061, .034, .099), (.0165, .0150, .0205)), 0), 48, cell=.0040, bone='head', crumbs=6, far=True)
    # teeth like broken glass, long in front, both ways, and they do not fit together
    up_, dn = [], []
    for z, x, l in ((.262, .018, .085), (.225, .034, .060), (.185, .044, .078), (.140, .052, .050), (.095, .058, .062), (.050, .062, .036)): up_.append(limb([j(x, -.030, z), j(x*1.18, -.030-l*.55, z+.012), j(x*1.12, -.030-l, z-.004)], [.0085, .0062, .0006], n=6))
    for z, x, l in ((.238, .024, .090), (.200, .038, .056), (.160, .046, .074), (.115, .052, .048), (.072, .056, .054)): dn.append(limb([j(x, -.092, z), j(x*1.25, -.092+l*.55, z+.014), j(x*1.20, -.092+l, z+.004)], [.0085, .0062, .0006], n=6))
    s.solid('fangs', 'glass', both(melt(.0002, *up_), 0), 190, cell=.0036, bone='head', crumbs=6, far=()); s.solid('teeth', 'glass', both(melt(.0002, *dn), 0), 170, cell=.0036, bone='jaw', crumbs=6, far=())
    # the sail along its back: spines, and torn skin between them
    C = smooth_line(LINE, 200); R = smooth_line(np.interp(np.linspace(0, 1, len(LINE)), np.linspace(0, 1, len(RAD)), RAD), 200); T = unit(np.gradient(C, axis=0)); N = unit(np.cross(T, [1., 0, 0])); N = N*np.sign((N*[0, 1, -.6]).sum(1))[:, None]
    def sail(u, v):
        i = np.clip(((1-u)*(182-10)+10).astype(int), 0, 199); h = np.interp(u, [0, .10, .30, .48, .75, 1], [.02, .15, .225, .150, .120, .03]); h = h*(.80+.20*np.abs(np.cos(u*np.pi*13))); return C[i]+N[i]*(R[i]*.90+h*v)[:, None]-T[i]*(.38*h*v)[:, None]
    torn = lambda u, v: (np.hypot((u-.27)*7, (v-.72)*1.0) < .13) | (np.hypot((u-.52)*8, (v-.80)) < .15) | (np.hypot((u-.72)*8, (v-.66)*.9) < .12)
    s.cloth('sail', 'fin', sail, (92, 12), 300, holes=torn, far=True)
    for k in range(13):
        u = arr([k/13+.0385]) if k else arr([.02]); a, b = sail(u, arr([0.]))[0], sail(u, arr([1.06]))[0]; s.sweep(f'ray{k}', 'hide', [a, (a+b)/2+[0, .004, 0], b], [.0095, .0065, .0008], 4, 3, far=())
    # the front fins: fans it leans on and spreads when it is angry
    def fan(sg):
        def f(u, v): a = np.radians(-38+96*u); r = (.055+.285*v)*(1-.10*np.abs(np.sin(u*np.pi*4.5))*v); return (arr([.070, .375, .150])+np.stack([np.cos(a)*r*.98, np.sin(a)*r*.86-.05*v, -.42*r-.03*np.sin(u*9)], 1))*[sg, 1, 1]
        return f
    s.cloth('fan_l', 'fin', fan(1), (26, 14), 120, far=True); s.cloth('fan_r', 'fin', fan(-1), (26, 14), 120, turn=True, far=True)
    b_, w_ = [], []
    for i in range(7): a = np.radians(-60+125*i/6); b_.append(HEAD+[.062+.010*np.cos(a), .012+.060*np.sin(a), -.040]); w_.append([1.0, .75*np.sin(a), -.75])
    s.mane('gill_l', 'gill', b_, w_, size=.020, long=.165, fall=.75, wave=.3, sides=4, rows=5, flat=.34, seed=3, bone='x_gill_l'); s.mane('gill_r', 'gill', [arr(q)*[-1, 1, 1] for q in b_], [arr(q)*[-1, 1, 1] for q in w_], size=.020, long=.165, fall=.75, wave=.3, sides=4, rows=5, flat=.34, seed=3, bone='x_gill_r')
    lamps = []
    for z in np.linspace(-1.08, -.16, 10): c = at(z); r = np.interp(z, LINE[:6, 2], RAD[:6]); lamps.append(ball([.055+.30*r, c[1]+.28*r, z], (.0135, .0120, .0200)))
    s.solid('lamps', 'gleam', both(melt(0, *lamps), 0), 150, cell=.0044, crumbs=4, far=())
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def hide(B, m):
        v = .38+.50*(B.fbm(10, 3, m=m)-.5)+.45*B.slope[m]+.20*n[m, 1]; c = ramp(v, '#060d10', '#15302f', '#2f5a50', '#7fa98a'); c = mix(c, hexa('#0a1216'), .75*ss(.50, .62, B.fbm(5, 8, m=m)))
        low = ss(.10, -.55, n[m, 1])*ss(.42, .30, P[m][:, 1])+ss(.25, .75, n[m, 2])*ss(.66, .50, P[m][:, 1])*ss(-.05, .08, P[m][:, 2]); return mix(c, ramp(v+.12, '#4d4a34', '#93895c', '#cfc08a', '#f0e6b8'), .85*np.clip(low, 0, 1))*shut(B, m, .5)
    def fin(B, m): v = .46+.60*(B.fbm(12, 4, m=m)-.5)+.25*B.slope[m]; c = ramp(v, '#3a1a12', '#8a4a1e', '#d08a34', '#f6d07a'); return mix(c, hexa('#1b1d1c'), .5*ss(.55, .72, B.fbm(7, 9, m=m)))
    def gill(B, m): v = .45+.5*(B.fbm(18, 4, m=m)-.5)+.3*n[m, 1]; return ramp(v, '#3c0712', '#8f1426', '#d8394a', '#ff9a8a')
    def glass(B, m): v = .62+.3*B.slope[m]+.2*n[m, 1]; return ramp(v, '#5f7f7c', '#a9cfc6', '#e2f6ee', '#ffffff')
    def eye(B, m): return ramp(.5+.6*n[m, 1], '#1b6f6a', '#5fe0c0', '#c9ffe6', '#ffffff')
    C = B.base(hide=hide, fin=fin, gill=gill, glass=glass, gleam=eye, seed=7); B.glow[B.on('gleam')] = .95; B.shine[B.on('hide', 'glass')] = .5; return B.lit(C)
