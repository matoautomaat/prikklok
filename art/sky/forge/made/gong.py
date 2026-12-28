"""The broken gong: a bronze temple gong that somebody turned into a shield. A bite is gone from its edge, one shard was put back with iron
staples, old cracks were mended with gold, and a torn red cloth hangs from the rim. All of it made here; nothing from the library."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 3, .0034, 1024
MID = arr([0, .57, 0]); R = .42
PACK = dict(tall=1.05, near=5600, middle=2600, far=1000, size=512, bones="""
    hips    -      0 .44 .050
    x_rag   hips   -.285 .30 .02
    x_rag2  x_rag  -.300 .17 .045   > -.29 .06 .05""")
flat = lambda P: P[:, :2]-MID[:2]
def bend(P): # it was dropped once: the edge below on its left is folded back, and the whole plate is a little askew
    q = P.copy(); d = flat(P) @ unit(arr([.62, -.78])); q[:, 2] += .55*np.maximum(d-.27, 0)**1.25+.012*np.sin(P[:, 0]*9+P[:, 1]*5); return q
def face(r): # how far the front bulges at a distance from the middle
    return .055*(1-(r/R)**2)+.058*step(.118, .030, r)**.7+.010*np.exp(-((r-.150)/.010)**2)+.009*np.exp(-((r-.365)/.009)**2)
def disc(thick=.015):
    def f(P):
        q = bend(P); r = np.linalg.norm(flat(q), axis=1); z = q[:, 2]; plate = np.abs(z-face(np.minimum(r, R)))-thick/2; plate = np.maximum(plate*.80, r-R); lip = np.maximum(np.abs(r-R+.008)-.0105, np.abs(z+.026)-.040); bead = np.hypot(r-R+.004, z-.012)-.0165
        a = np.minimum(plate, lip); h = np.maximum(.012-np.abs(plate-lip), 0)/.012; a = a-h*h*.003; h = np.maximum(.008-np.abs(a-bead), 0)/.008; return np.minimum(a, bead)-h*h*.002
    return Solid(f, MID-[R+.02, R+.02, .22], MID+[R+.02, R+.02, .15])
BITE = MID[:2]+arr([[.50, .52], [.47, .10], [.385, .135], [.335, .118], [.300, .185], [.236, .170], [.222, .262], [.150, .268], [.165, .345], [.112, .388], [.13, .52]])  # what is gone
SHARD = MID[:2]+arr([[.120, .55], [.116, .384], [.160, .343], [.146, .272], [.085, .238], [.018, .262], [-.022, .330], [-.012, .55]])                                      # what was put back
CRACKS = [crack((.236, .170), (.040, .090), 5, .013, 10), crack((.335, .118), (.205, -.020), 8, .012, 10, 1), crack((-.40, -.10), (-.165, -.055), 11, .013, 11, 1)]
def waves():
    """Echo waves round the boss: four pairs of rolled strokes, left and right alike, each with a thin one beside it."""
    L, W = [], []
    for g in np.radians([27, 72, 117, 160]):
        for s in (1, -1):
            for size, r0, w, da, way in ((.265, .180, .0125, 0, -1.00), (.150, .172, .0070, -.27, -.75)):
                a = np.pi/2-s*(g+da); out = arr([np.cos(a), np.sin(a)]); L.append(curl(out*r0, a+s*way, size, s, 1.05)); W.append([w*.35, w, w*.95, w*.75, w*.5])
    return L, W
near_wave, near_crack = lines_near(*waves()), lines_near([l for c in CRACKS for l in c], [w for c in CRACKS for w in [[.0062, .0048, .0022]]+[[.0030, .0010]]*(len(c)-1)])
def wave(P): d, w, _ = near_wave(flat(P)); r = np.linalg.norm(flat(P), axis=1); return np.sqrt(np.clip(1-(d/w)**2, 0, 1))*step(.160, .170, r)*step(.360, .352, r)
def knobs(P, r0=.392, n=44, w=.0095): q = flat(P); a = np.arctan2(q[:, 1], q[:, 0])/(2*np.pi)*n; e = (a-np.round(a))*2*np.pi*r0/n; return np.sqrt(np.clip(1-(np.hypot(e, np.linalg.norm(q, axis=1)-r0)/w)**2, 0, 1))
def hammered(P, N):
    front = step(.15, .45, N[:, 2]); d, w, _ = near_crack(flat(P)); r = np.linalg.norm(flat(P), axis=1); field = step(.165, .180, r)*step(.35, .34, r)
    return front*(.0062*wave(P)+.0058*knobs(P)-.0016*dents(P, 24, 2)*(1-wave(P))*(.35+.65*field)-.0045*step(w*1.5, w*.5, d))+.0010*fbm(P, 45, 4)
def shape(s):
    D = disc(); bite, shard = prism(BITE), prism(SHARD); rough = lambda S, k: Solid(lambda P: S(P)+k*noise(P, 60, 9), S.lo, S.hi)
    s.solid('gong', 'bronze', cut(cut(D, rough(bite, .0035)), grown(rough(shard, .003), .0035)), 2500, hammered, hold=lambda P: .75*step(.33, .39, np.linalg.norm(flat(P), axis=1))+.6*step(.20, .10, np.linalg.norm(flat(P), axis=1))+.4*step(.02, 0, np.abs(bite(P))), bone='hips')
    c = arr([.06, .87, .03]); T = spin((1, .3, 0), -7) @ spin((0, 0, 1), -4); at = lambda P: c+(P-c) @ T.T+[.004, .006, .014]                          # the shard sits a little crooked
    s.solid('shard', 'bronze', moved(keep(D, rough(shard, .003)), c-T @ c+[.004, .006, .014], T), 420, hammered, bone='hips')
    strip = lambda a, b, w: (lambda a, b, n: np.array([a-n*w, b-n*w*.8, b+n*w*.8, a+n*w]))(arr(a), arr(b), unit(arr([arr(a)[1]-arr(b)[1], arr(b)[0]-arr(a)[0]])))
    S = [strip(MID[:2]+arr(a), MID[:2]+arr(b), w) for a, b, w in (((-.115, .275), (.085, .315), .021), ((.075, .175), (.070, .335), .018), ((.300, .030), (.170, .150), .022))]
    plates = [crust(D, prism(q, depth=(-.02, .3)), .004, .010, .003, .010) for q in S]
    [s.solid(f'staple{i}', 'iron', p, 150, lambda P, N: .0012*fbm(P, 60, 7)-.0010*dents(P, 60, 3), bone='hips') for i, p in enumerate(plates)]
    def bolt(q): x, y = q; z = np.linspace(.2, -.1, 400); d = D(np.c_[np.full(400, x), np.full(400, y), z]); return ball([x, y, z[np.argmax(d < .017)]], (.0135, .0135, .010))
    ends = [q for a in S for q in ((a[0]*.86+a[1]*.14+a[3]*.86+a[2]*.14)/2, (a[0]*.14+a[1]*.86+a[3]*.14+a[2]*.86)/2)]; s.solid('bolts', 'iron', melt(.0005, *[bolt(q) for q in ends]), 210, cell=.0028, bone='hips', crumbs=20)
    # behind it: a grip of wood, wound with leather, on two iron eyes
    s.sweep('grip', 'wood', [[-.15, .575, -.075], [-.08, .572, -.098], [.08, .568, -.098], [.15, .565, -.075]], [.017, .021, .021, .017], 7, 7, bone='hips'); s.sweep('wrap', 'leather', [[-.075, .572, -.100], [0, .570, -.102], [.075, .568, -.100]], [.024, .0265, .024], 8, 5, detail=lambda t, a: .10*np.abs(np.sin((t*7+a/6.283)*np.pi)), bone='hips')
    for x in (-.15, .15): s.solid('eye'+'lr'[x > 0], 'iron', melt(.008, limb([[x, .57, -.080], [x*1.02, .57, .02]], [.014, .018]), ring((x, .57, -.078), .020, .0075, (1, 0, 0))), 170, bone='hips')
    # the ropes it once hung from: one still a loop, one torn
    twist = lambda t, a: .16*np.abs(np.sin(a*1.5+t*46)); y = .57+R
    s.sweep('rope', 'leather', [[-.150, y-.050, .035], [-.165, y+.010, .045], [-.185, y+.060, .005], [-.170, y+.035, -.050], [-.140, y-.045, -.050], [-.135, y-.075, -.01], [-.150, y-.050, .035]], .0115, 6, 15, detail=twist, bone='hips'); s.sweep('knot', 'leather', [[-.180, y-.018, .052], [-.150, y-.028, .062], [-.128, y-.012, .046], [-.148, y+.002, .040]], [.012, .0165, .016, .010], 6, 6, detail=twist, bone='hips')
    # the cloth: tied round the edge below on its right, it falls over the front and hangs
    k = arr([-.290, .300, .030]); s.sweep('tie', 'cloth', [k+[.018, .040, .010], k+[-.010, .012, .030], k+[-.045, -.022, .012], k+[-.050, -.030, -.035], k+[-.008, .010, -.040]], [.013, .018, .019, .017, .012], 7, 9, .7, detail=lambda t, a: .16*np.sin(a*4+t*9), bone='hips')
    r = np.random.default_rng(4)
    for n, wide, long, lean, tris in (('rag', .215, .300, .02, 420), ('rag2', .120, .205, -.05, 200)):
        teeth = r.uniform(.72, 1., 10); hem = lambda u: np.interp(u*9, np.arange(10), teeth*np.where(np.arange(10) % 2, 1, .82)); f = 3.5 if n == 'rag' else 2
        s.cloth(n, 'cloth', lambda u, v: np.c_[k[0]+(u-.5)*(.045+(wide-.045)*step(0, .8, v)**.7)+lean*v, k[1]+.004-long*v, k[2]+(.036 if n == 'rag' else .022)+.011*np.cos(u*np.pi*2*f)*(1-.2*v)+.02*v], (34, 48), tris, hem, detail=lambda P, N: .0008*noise(P, 90, 2), sim=dict(pin=lambda u, v: np.where(v < .06, 1, .10*(v < .5)), hit=['gong'], frames=30, wind=(-.12, 0, .25), stiff=2.5))

def paint(B):
    from coat import bronze, cloth, gold, hexa, mix, ramp, ss, np; P = B.P; r = np.linalg.norm(flat(P), axis=1); C = B.base(cloth={}, wood={}, seed=2); front = B.fine[:, 2] > .15
    # bronze: brown and warm where hands and blows polish it, green rust in every hollow and in clouds; the waves are rubbed bright
    m = B.on('bronze'); top = m & front; brown = B.base(bronze=dict(green=('#2a2018', '#57432d', '#86683f', '#b8955c'), trim=0), seed=4); h = np.where(front, wave(P), 0)
    for n in ('gong', 'shard'): q = B.on(n); C[q] = bronze(B, q, B.seam(B.tris(n))[0], seed=2, trim=.0055, green=('#1d3a34', '#33615a', '#549184', '#8cc0a8'))
    rust = ss(.44, .62, B.fbm(6.5, 12, 4)+.10*(1-B.slope)+.12*B.hollow-.16*h-.12*ss(.16, .05, r)+.05*(P[:, 1] < .4)); C[m] = mix(brown[m], C[m], rust[m]); C = B.strokes(C, .007, 2., .35, seed=6, mask=m)
    C[top] = mix(C[top], ramp(.40+.4*B.fbm(20, 3, m=top)+.2*B.slope[top], '#6b4d2c', '#b08a52', '#ecd09a'), ss(.45, .9, np.maximum(h, knobs(P))[top])*.8); ink = ss(.0035, .0006, np.abs(near_wave(flat(P))[0]-near_wave(flat(P))[1])[top])*ss(.16, .17, r[top])*ss(.36, .35, r[top]); C[top] = mix(C[top], hexa('#1c2620'), ink*.5)
    boss = top & (r < .115); C[boss] = mix(C[boss], ramp(.30+.8*(B.fbm(9, 6, m=boss)-.2)+.25*B.slope[boss], '#5e452a', '#a8824a', '#e6c587'), .7*ss(.115, .05, r[boss])); back = m & (B.fine[:, 2] < -.1); C[back] *= .82
    for q in (.150, .365): e = top & (np.abs(r-q) < .011); C[e] = mix(C[e], hexa('#c3a068'), .55*ss(.007, .002, np.abs(r[e]-q)))
    # the old cracks: gold run into them, dark along the sides, a last warm hum near the boss
    d, w, _ = near_crack(flat(P)); C[top] = mix(C[top], hexa('#15130f'), .8*ss(w[top]*2.3, w[top]*1.2, d[top])); g = top & (d < w*1.15); C[g] = ramp(.35+.5*B.fbm(30, 4, m=g)+.3*(1-d[g]/w[g]), '#8a5a1c', '#dba33c', '#ffe9a6'); B.glow[g] = .45*ss(.36, .12, r[g]); B.shine[:] = np.where(m, .14+.35*B.wear, np.where(B.on('iron'), .2, 0)); B.shine[g] = .9
    hem = B.on('rag', 'rag2') & (P[:, 1] < .14+.02*B.fbm(20, 9)); C[hem] = mix(C[hem], hexa('#2a0d12'), .6*ss(.14, .03, P[hem, 1])); return B.lit(C)
