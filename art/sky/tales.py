"""WOLKENTUIN - the hidden princesses (web/sky/echo/tales.js): who they are, invented here, with their own faces and clothes. Made in code only, with the kit of the
village (crowd_parts/, the wardrobe of village.py) and the bones and the kind of pack of folk.py, so web/sky/echo/folk.js can move them.
  python art/sky/tales.py [who ...]     writes web/sky/assets/tales.pack (shapes) and tales.webp, tales_s.webp (pictures; the small one for phones)
Which old tale belongs to whom: web/sky/echo/rules/tales.js. Everybody is painted in her own colours (tone 6 of folk.py: as painted)."""
import os, sys, math, tempfile, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]; DST = os.environ.get('FOLK_OUT', os.path.join(HERE, '..', '..', 'web', 'sky', 'assets')); KEEP = os.path.join(tempfile.gettempdir(), 'tales_kit'); os.makedirs(KEEP, exist_ok=True)
import village as V
from village import dress, scarf, sash, both_, w, m, hexa, mix, tones, DARKB, HAZEL, BLUE, BROWN, T, S, L, Q, HA
from cloth_who import *
import cloth as CL
from body_kit import HEADB
import body_list, head_who, cloth_who, crowd
GREEN, SEA, ICE = ['#234A30', '#4F8A5A', '#A8D2A0'], ['#12464E', '#2F98A0', '#A8ECDC'], ['#2A3A78', '#6F92D8', '#DCEBFF']
_L = dict( # height in cm, build, skin, half the neck
    sable=(165, 'f', '#FBE0CE', .036), neris=(170, 'f', '#D9A67C', .036), shuo=(171, 'f', '#F0C49C', .037), shuo1=(171, 'f', '#F0C49C', .037),
    juno=(169, 'f', '#B9794E', .038), eira=(178, 'f', '#F6DED2', .036), tove=(166, 'f', '#F5C9A6', .037))
FACE = dict(
    sable=w(style='bob', hair=tones('#262025', '#6A5E72'), iris=DARKB, browt=3.2, eye=(.0474, 1.3445, .0276, .0205), lips=('#B4202C', .95), blushk=.45, wing=.8),
    neris=w(style='longcurls', hair=tones('#1F5560', '#6FB8B0'), iris=SEA, browc='#1E4A52', browt=3., eye=(.0476, 1.3448, .0282, .0212), lips=('#C8685E', .6), blushk=.4, wing=.9),
    shuo=w(style='bun', hair=tones('#2A2224', '#6E5C58'), iris=DARKB, browt=4.6, browtilt=.10, eye=(.0466, 1.3462, .0268, .0160), lips=('#B8604E', .5), tilt=.14, jaw=1.05, blushk=.3),
    juno=w(style='afro', hair=tones('#33231E', '#7A5442'), iris=HAZEL, browt=4., nosew=1.12, eye=(.0470, 1.3458, .0276, .0190), lips=('#A8503E', .65), laugh=1, gold=1, blushk=.4),
    eira=w(style='straight', hair=tones('#2C3560', '#93A6DC'), iris=ICE, browc='#2A3258', browt=3., eye=(.0470, 1.3455, .0274, .0172), lips=('#9A5A7C', .7), blush='#C8A8C8', blushk=.3, tilt=.10, wing=1.),
    tove=w(style='shortbob', hair=tones('#9A6A38', '#E2B878'), iris=GREEN, browc='#7E5430', browt=3.2, eye=(.0472, 1.3445, .0276, .0212), lips=('#CC6E5C', .5), laugh=1, blushk=.75, wing=.5))
FACE['shuo1'] = dict(FACE['shuo'], style='bob')
IDS = list(_L)
# ------------------------------------------------------------------ what they carry
DOT = [(120 + i % 2 * 8, 222 + i // 2 * 8, 8, 8) for i in range(8)] # little spots of one colour in the cell of a person
def H(s, x, y, z): return A(0, HEADB[1], HEADB[2]) + (A(x, y, z) - HEADB) * s.info['head'] # a place on the head (as head_shape.py has it) -> on the body
def turned(s, prof, uv, W='head', n=16, made='cloth', on=None, c=(0, 0)): # turned round an axis: prof = [(half width, half depth, height)]
    n = 8 if s.lo else n; a = np.linspace(-math.pi, math.pi, n + 1); f = on or (lambda x, y, z: H(s, x, y, z))
    s.grid(np.array([[f(c[0] + rx * math.sin(q), y, c[1] + rz * math.cos(q)) for q in a] for rx, rz, y in prof]), np.broadcast_to(np.asarray(uv, float), (len(prof), n + 1, 2)), W, made)
def apron(col, patches=()): # a long apron with a bib. patches: colours of little squares sewn along its hem
    def f(s, P, J):
        R = (0, 136, 58, 84); lo = s.lo; n = 5 if lo else 11; a = np.linspace(-1.2, 1.2, n); yy = (.945, .72, .40) if lo else (.952, .86, .74, .60, .48, .40); G = []
        for y in yy: k = (.952 - y) / .55; x, z = oval(a, .150 + .070 * k, .138 + .078 * k, .14, 2.3); G.append(np.stack([x, np.full(n, y), z * (1 + .03 * np.cos(a * 6) * k)], -1))
        u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, len(yy))); s.grid(np.stack(G), np.stack([R[0] + .6 + u * (R[2] - 1.2), R[1] + .6 + v * (R[3] - 1.2)], -1), CL.w_skirt(s)); B_ = (144, 202, 58, 40)
        s.patch([[(q * (.34 + .26 * i / 2), y) for q in np.linspace(-1, 1, 3 if lo else 5)] for i, y in enumerate((1.12, 1.03, .945))], B_, w_body(s), .012, J)
        for d in (1, -1): s.band(unwrap([(d * .32, 1.115), (d * .50, 1.152), (d * .9, 1.186), (d * 2.2, 1.188)][::(1 if not lo else 3)]), .022, (144, 244, 58, 10), w_body(s), .012, J)
        def p():
            s.fill(R, col, .04, .10); [s.stroke(R, [(q, .02), (q + .02, .5), (q - .01, .97)], 6, .22) for q in (.14, .36, .62, .85)]; s.fill(B_, col, .04, .06); s.ink(B_, [(.02, .05), (.98, .05), (.98, .97), (.02, .97), (.02, .05)], 1.2, .4); s.fill((144, 244, 58, 10), col, .02, .08); s.ink(R, [(0, .97), (1, .97)], 1.2, .4)
            for i, q in enumerate(patches): x = .05 + i * .9 / len(patches); s.rectf(R, x, .80, x + .10, .87, q); s.stitch(R, [(x + .01, .81), (x + .09, .81)], '#FFFFFF', 2.)
        return p
    return f
def necklace(col, bead, y=1.135): # a cord with one thing on it
    def f(s, P, J):
        a, b = flat(s, DOT[0], col), flat(s, DOT[1], bead); s.lo or s.rod([s.on(q, h, .010, J) for q, h in ((-1.4, 1.185), (-.8, 1.172), (-.3, y + .012), (0, y), (.3, y + .012), (.8, 1.172), (1.4, 1.185))], .0032, a, 'chest', 4); s.rod([s.on(0, y + .004, .012, J), s.on(0, y - .014, .016, J), s.on(0, y - .030, .012, J)], [.008, .015, .005], b, 'chest', 6, 'shine'); return None
    return f
def spikes(col='#CFE4FF'): # a crown of ice needles, uneven, as if it grew there
    def f(s, P, J):
        c = flat(s, DOT[2], col)
        for q, l in ((0, .100), (-.42, .066), (.42, .072), (-.82, .046), (.82, .050), (-.2, .040), (.21, .046)): a = H(s, math.sin(q) * .104, 1.520 - abs(q) * .018, math.cos(q) * .118 - .006); d = H(s, math.sin(q) * .135, 1.520 + l, math.cos(q) * .130 - .016); s.rod([a, (a + d) / 2, d], [.010, .0075, .0008], c, 'head', 4, 'shine', cap=False)
        s.rod([H(s, math.sin(q) * .112, 1.520 - abs(q) * .018, math.cos(q) * .124 - .006) for q in np.linspace(-1.35, 1.35, 5 if s.lo else 11)], .0055, c, 'head', 4, 'shine'); return None
    return f
def fur(col='#F2F4FA', y=1.175, r=.026): # a thick collar
    def f(s, P, J):
        c = flat(s, DOT[3], col); a = np.linspace(-math.pi, math.pi, 7 if s.lo else 15); s.rod([(math.sin(q) * .098, y - .020 * math.cos(q) + .006 * math.cos(q * 7), math.cos(q) * .082 - .008) for q in a], [r * (1 + .10 * math.cos(i * 2.6)) for i in range(len(a))], c, 'chest', 5 if s.lo else 7, cap=False); return None
    return f
def cape(col, line, y0=.30, wide=.300): # a cloak that hangs from the shoulders down her back, open in front
    def f(s, P, J):
        R = (0, 136, 58, 84); n = 7 if s.lo else 15; a = np.linspace(.92, TAU - .92, n); G = []; ys = (1.186, 1.12, .86, y0) if s.lo else (1.190, 1.165, 1.10, .96, .78, .55, y0)
        for y in ys: k = np.clip((1.19 - y) / (1.19 - y0), 0, 1); r = .088 + .100 * min(1, (1.19 - y) / .09) + (wide - .188) * k; x, z = oval(a, r, r * .66, r * .80, 2.2); q = 1 + .030 * k * np.cos(a * 8); G.append(np.stack([x * q, np.full(n, y), z * q - .012], -1))
        u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, len(ys))); uv = np.stack([R[0] + .6 + u * (R[2] - 1.2), R[1] + .6 + v * (R[3] - 1.2)], -1); G = np.stack(G)
        def W(V_): k = np.clip((.98 - V_[:, 1]) / .30, 0, 1); b = np.clip(-V_[:, 2] / .12, 0, 1); return dict(chest=1 - k, hips=k * (1 - b * .8), bag=k * b * .8)
        s.grid(G, uv, W); G2 = G.copy(); G2[..., 0] *= .975; G2[..., 2] *= .975; s.lo or s.grid(G2[:, ::-1], uv[:, ::-1], W, out=A(0, .7, -3.))
        def p(): s.fill(R, col, .06, .16); [s.stroke(R, [(q, .04), (q + .02, .5), (q - .01, .98)], 7, .30) for q in (.12, .28, .45, .60, .76, .9)]; s.rectf(R, 0, .93, 1, .985, line); s.rectf(R, 0, 0, .03, 1, line); s.rectf(R, .97, 0, 1, 1, line)
        return p
    return f
def plates(col='#8E9AAE', edge='#B8843E'): # shoulders and a breast piece of small plates over the cloth
    def f(s, P, J):
        B_ = (144, 202, 58, 40); c, e = flat(s, DOT[4], col), flat(s, DOT[5], edge); s.patch([[(q * (.62 + .10 * i), y) for q in np.linspace(-1, 1, 3 if s.lo else 7)] for i, y in enumerate((1.145, 1.08, 1.01, .955))], B_, w_body(s), .018, J, 'shine')
        for d, b in ((1, 'ual'), (-1, 'uar')): # three plates over each other on the shoulder
            for i in range(1 if s.lo else 3): o = s.at['ual'] * A(d, 1, 1) + A(d * (.014 + i * .022), .012 - i * .036, 0); s.grid(np.array([[o + A(d * r * math.cos(q) * .8, y, r * math.sin(q)) for q in np.linspace(-1.5, 1.5, 5 if s.lo else 9)] for r, y in ((.030, .052), (.062, .036), (.080, -.006), (.082, -.034 - .03 * s.lo))]), np.broadcast_to(c if i != 2 else e, (4, 5 if s.lo else 9, 2)), b, 'shine', out=o)
        def p():
            s.fill(B_, col, .08, .10); [s.ink(B_, [(0, v), (1, v)], 1.4, .65) for v in (.22, .42, .62, .82)]; [s.ink(B_, [((i + .5 * (j % 2)) / 8, j * .2 + .02), ((i + .5 * (j % 2)) / 8, j * .2 + .22)], 1.1, .5) for i in range(9) for j in range(5)]; [s.dot(B_, (i + .5 + .5 * (j % 2)) / 8, j * .2 + .08, 1.1, edge) for i in range(8) for j in range(5)]
        return p
    return f
def helmet(col='#8E9AAE', edge='#B8843E', tail='#B8323A'): # an old iron helmet with cheek pieces and a tassel; only her eyes are seen
    def f(s, P, J):
        c, e, r = flat(s, DOT[6], col), flat(s, DOT[7], edge), flat(s, DOT[1], tail); turned(s, [(.146, .170, 1.398), (.150, .176, 1.440), (.142, .166, 1.510), (.108, .128, 1.574), (.052, .062, 1.608), (.0, .0, 1.618)], c, made='shine', n=20); turned(s, [(.151, .176, 1.386), (.156, .182, 1.404), (.152, .177, 1.424)], e, made='shine', n=20)
        s.rod([H(s, 0, 1.600, 0), H(s, 0, 1.650, -.002)], [.012, .006], e, 'head', 6, 'shine'); s.rod([H(s, 0, 1.655, -.004), H(s, 0, 1.690, -.040), H(s, 0, 1.660, -.100), H(s, 0, 1.590, -.135)], [.010, .024, .022, .004], r, 'head', 6)
        for d in (1, -1): s.grid(np.array([[H(s, d * x, y, z) for x, z in L_] for y, L_ in ((1.420, ((.139, .02), (.128, .08), (.098, .128))), (1.330, ((.132, .02), (.122, .08), (.090, .128))), (1.262, ((.112, .02), (.106, .07), (.074, .120))), (1.225, ((.090, .03), (.082, .07), (.062, .100))))]), np.broadcast_to(c, (4, 3, 2)), 'head', 'shine', out=H(s, 0, 1.33, 0))
        s.grid(np.array([[H(s, math.sin(q) * a_, y, math.cos(q) * b_) for q in np.linspace(math.pi * .55, math.pi * 1.45, 5 if s.lo else 9)] for a_, b_, y in ((.140, .158, 1.412), (.146, .166, 1.330), (.158, .184, 1.262))]), np.broadcast_to(c, (3, 5 if s.lo else 9, 2)), 'head', 'shine', out=H(s, 0, 1.33, 0)); return None
    return f
def kerchief(col): # a cloth tied round the hair, with a knot
    def f(s, P, J):
        c = flat(s, DOT[2], col); s.rod([H(s, math.sin(q) * .172, 1.470 + .045 * math.cos(q), math.cos(q) * .182 - .012) for q in np.linspace(-math.pi, math.pi, 9 if s.lo else 19)], .017, c, 'head', 5, cap=False); [s.rod([H(s, .050, 1.520, .170), H(s, .050 + d * .024, 1.562, .172), H(s, .050 + d * .048, 1.588, .160)], [.007, .016, .004], c, 'head', 5) for d in (1, -1)]; return None
    return f
def clothes():
    white = '#FBF6EC'
    return dict(
        sable=lambda: dress('sable', .127, (.96, .90, 1.0), top=dict(col=white, sleeve=.78, sr=(.060, .062, .046), neck='collar', trim='#B4303C'), robe=dict(col='#5A2E4A', pat=('up', '#6E3C5A', 14, .02), hem=.16, wide=.262, waves=.050, n=9, belt='#3A1E32', sock=.12, sockc=white, tights=None), shoe=('flat', '#3A2A2A', '#241A18'), sz=.97, extra=apron('#EFE6D2', ('#C8503E', '#E0A040', '#6A9A5A', '#4E8EA8', '#7A6AA8', '#C87A9A', '#8A6A4A'))),
        neris=lambda: dress('neris', .128, (.98, .92, 1.0), top=dict(col='#E9DFC6', pat=('yoke', '#2F7F88', '#C8654A'), hem=.90, room=.024, sleeve=.95, sr=(.062, .060, .048), neck='roll', trim='#E9DFC6', loose=.9), robe=dict(col='#3C8C8E', pat=('dots', '#7CC8BC', 12, 9, 3.4), hem=.24, wide=.235, waves=.060, n=7, belt='#2A6A70', tights=None), shoe=('flat', '#C8A878', '#8A6A48'), sz=.96, extra=necklace('#7A5A3C', '#F6C8C0')),
        shuo=lambda: dress('shuo', .133, (1.0, .96, .98), top=dict(col='#8E3A34', hem=.76, room=.016, sleeve=.90, sr=(.058, .052, .040), neck='stand', trim='#3A3240'), legs_=dict(kind='long', col='#3A3A4C', w=(.066, .058, .048), stack=.2), shoe=('boot', '#4A342A', '#241A18'), sz=1.0, extra=both_(plates(), sash('#C8963E', 1))),
        shuo1=lambda: dress('shuo1', .133, (1.0, .96, .98), top=dict(col='#8E3A34', hem=.76, room=.016, sleeve=.90, sr=(.058, .052, .040), neck='stand', trim='#3A3240'), legs_=dict(kind='long', col='#3A3A4C', w=(.066, .058, .048), stack=.2), shoe=('boot', '#4A342A', '#241A18'), sz=1.0, extra=both_(plates(), helmet())),
        juno=lambda: dress('juno', .130, (1.0, .97, 1.03), top=dict(col='#7FA85A', hem=.79, room=.014, sleeve=.52, sr=(.058, .056, .052), neck='collar', trim='#F4EEDC'), legs_=dict(kind='long', col='#5A4A6A', w=(.067, .058, .050), stack=.3), shoe=('clog', '#C8703E', '#3A2A20'), sz=.98, extra=both_(apron('#FBF6EC'), kerchief('#E2A23C'))),
        eira=lambda: dress('eira', .128, (.96, .88, .96), top=dict(col='#7C8CC4', pat=('up', '#93A2D6', 10, .025), sleeve=.985, sr=(.054, .056, .062), neck='stand', trim='#E6ECFA'), robe=dict(col='#A9B8E2', pat=('up', '#C6D2F2', 12, .03), hem=.07, wide=.300, waves=.055, n=10, belt='#4A568E', band='#EEF3FF', tights=None), shoe=('flat', '#4A568E', '#2A3258'), sz=.98, extra=both_(both_(cape('#46508C', '#C6D4F6', .14, .350), fur()), spikes())),
        tove=lambda: dress('tove', .131, (1.0, .97, 1.02), top=dict(col='#D8923E', pat=('stripe', '#E6AE5E', 3, .03), hem=.92, room=.026, sleeve=.97, sr=(.064, .060, .050), neck='roll', trim='#F2E6CC'), robe=dict(col='#8A5638', pat=('check', (('#C89058', .4, 2.4, .6), ('#5A3422', .5, 1.4, .5)), 6), hem=.36, wide=.225, waves=.045, n=8, belt='#5A3422', sock=.20, tights='#6A4A5A'), shoe=('boot', '#5A3C2C', '#2A1C16'), sz=1.0, extra=scarf('#3E8C78', '#F2E6CC')))
def ready():
    body_list.WHO.clear(); body_list.WHO.update({k: dict(cm=c, build=b, skin=s, neck=n, size=round(c / 162, 4), head=round((c / 162) ** -.45, 4)) for k, (c, b, s, n) in _L.items()}); body_list.IDS[:] = IDS; head_who.WHO.clear()
    for i, k in enumerate(IDS): # as in village.py
        p = dict(FACE[k]); e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.05, e[3] * 1.12); b = body_list.WHO[k]; s = hexa(b['skin']); dark = sum(s) < 420; p.update(id=k, skin=b['skin'], neck=b['neck'] / b['head'], seed=1511 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000)
        p['shade'] = tuple(a * f for a, f in zip(s, (.80, .70, .68) if dark else (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.42, .32, .32) if dark else (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45); head_who.WHO[k] = p
    cloth_who.ALL.clear(); cloth_who.ALL.update(clothes())
OLD = dict(pr='prr', pl='prl', gl='prr', tail='h1', bag='skb', dish='hips')
def one(who):
    crowd.kit(); import out; from PIL import Image; from body_kit import NAMES as KB, IX; from folk_bones import NAMES as FB, REST as FR, UP; ready(); R = {}
    for lo in (False, True):
        q = out.person(who, lo); im = out.cell(q, (1360, 512)) if not lo else None; q = out.finish(q); W = np.zeros((len(q['V']), len(FB)))
        if im is not None: Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype('u1')).save(f'{KEEP}/{who}.png')
        for i, b in enumerate(KB): W[:, FB.index(OLD.get(b, b))] += q['W'][:, i]
        s = body_list.WHO[who]['size']; r = q['rest']; rest = np.zeros((len(FB), 3)); ky = q['ky']
        for i, b in enumerate(FB): rest[i] = r[IX[b]] if b in IX else np.array(FR[i]) * (1, ky, 1) if UP[i] < 0 else rest[UP[i]] + (np.array(FR[i]) - np.array(FR[UP[i]])) * (1, ky, 1)
        g = q['C'][:, :3].mean(1); a = np.clip((-.55 + np.sqrt(.3025 + 1.8 * np.clip(g, 0, 1))) / .9, 0, 1); n = IDS.index(who); U = (q['U'] * A(680, 256) + A(n % COLS * 680, n // COLS * 256)) / A(COLS * 680, ROWS * 256)
        R['~' if lo else ''] = dict(V=q['V'] * s, F=q['F'], N=q['N'], U=U, W=W / np.maximum(W.sum(1, keepdims=True), 1e-9), C=np.stack([a, np.full(len(a), .6), np.zeros(len(a)), q['C'][:, 3]], 1)); R['rest'] = (rest * s).tolist()
    np.save(f'{KEEP}/{who}.npy', R, allow_pickle=True); return who, len(R['']['F']), len(R['~']['F'])
COLS = 3; ROWS = math.ceil(len(IDS) / COLS)
def main(a):
    from concurrent.futures import ProcessPoolExecutor; from PIL import Image
    with ProcessPoolExecutor(3) as pool:
        for r in pool.map(one, [k for k in IDS if not a or k in a]): print(*r, flush=True)
    import folk; from folk_bones import HUMAN; parts, who = [], {}; sheet = Image.new('RGB', (COLS * 1360, ROWS * 512), (160, 160, 160))
    for i, k in enumerate(IDS):
        r = np.load(f'{KEEP}/{k}.npy', allow_pickle=True).item(); who[k] = dict(rig='human', rest=[[round(v, 4) for v in q] for q in r['rest']], face=True); sheet.paste(Image.open(f'{KEEP}/{k}.png'), (i % COLS * 1360, i // COLS * 512))
        for e in ('', '~'): parts.append(folk.tidy(r[e]) | dict(name=k + e))
    folk.write(parts, dict(bones=dict(human=[[b[0], b[1]] for b in HUMAN]), folk=who), f'{DST}/tales.pack')
    for n, k, q in (('tales', .5, 84), ('tales_s', .34, 76)): sheet.resize((round(sheet.width * k), round(sheet.height * k)), Image.LANCZOS).save(f'{DST}/{n}.webp', 'WEBP', quality=q, method=6); print(n, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
if __name__ == '__main__': main(sys.argv[1:])
