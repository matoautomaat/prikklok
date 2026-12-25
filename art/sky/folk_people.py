"""WOLKENTUIN - the people of the fair and the heads of the castle and the haunted house, made with the kit of the village (crowd_parts/ and the wardrobe of village.py) and
turned into figures of folk.py: the same bones, and colours that can be changed for everybody who looks at you (tones).
  python art/sky/folk_people.py [who ...]     puts <who>.npy and <who>.png in the temporary folder of folk.py; folk.py calls this by itself
How a colour becomes a tone: the picture is painted twice, in two sets of colours; what changes along is dye, what stays the same is paint."""
import os, sys, tempfile, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import village as V
from village import dress, straps, bag, scarf, both_, w, m, c, hexa, mix, tones, DARKB, HAZEL, BLUE, BROWN, T, S, L, Q, HA, CO, SH, SO, BE
from cloth_who import *
paint = V.paint
import body_list, head_who, cloth_who, crowd, face_paint as FP
import cloth as CL
KEEP = os.path.join(tempfile.gettempdir(), 'folk_kit'); os.makedirs(KEEP, exist_ok=True)
SKIN, GREY = ('#FBDCC2', '#E8B892'), ('#D6D6D6', '#8C8C8C') # the two sets
_L = dict( # height in cm, build, half the neck.   the last five only lend their head
    visitor0=(166, 'f', .037), visitor1=(178, 'm', .047), visitor2=(116, 'k', .036), visitor3=(165, 'm', .045), keeper=(172, 'm', .050),
    princess=(172, 'f', .036), knight=(170, 'm', .052), butler=(182, 'm', .046), lady=(178, 'f', .036),
    keeper1=(163, 'f', .038), keeper2=(169, 'm', .046), knight1=(176, 'm', .050), knight2=(170, 'f', .040))
HEADS = ('princess', 'knight', 'butler', 'lady', 'knight1', 'knight2')
LIKE = dict(keeper1='visitor0', keeper2='visitor3', knight1='visitor3', knight2='visitor0') # more kinds of people without more picture: they use the face and hair that somebody else has on the sheet (other hair shape, other colours), and the stall keepers the clothes of the first one
HAIR = tones('#A6A6A6', '#FFFFFF', .30)
FACE = dict(
    visitor0=w(style='waves', part=.5, browt=3.2, iris=HAZEL, eye=(.0472, 1.3450, .0274, .0196), lips=('#D0685E', .6), wing=.8, laugh=1),
    visitor1=m(style='messy', browt=4.8, iris=BROWN, eye=(.0466, 1.3488, .0262, .0162), jaw=1.03, point=.85),
    visitor2=c(style='puffs', iris=BROWN, laugh=1, wing=.6, browc='#6A4634'),
    visitor3=m(style='silver', beard=tones('#C8C6CA', '#FFFFFF', .42), beardc='#D2D0D4', browc='#A09CA2', browt=6., old=1, stache=1, glasses='thin', frame='#8A5A3C', eye=(.0461, 1.3478, .0247, .0136), browtilt=-.05, tilt=-.05, jaw=1.06),
    keeper=m(style='short', beard=HAIR, browt=5.6, iris=DARKB, wide=1.04, jaw=1.12, point=.4, eye=(.0466, 1.3482, .0258, .0154), blushk=.5, laugh=1),
    princess=w(style='bun', browc='#7A4A2E', browt=3., iris=['#5A1E34', '#B0485A', '#F0A878'], eye=(.0478, 1.3445, .0286, .0218), lips=('#D8505C', .8), wing=1.1, lashw=1.15, blushk=.55, gold=1, tilt=.12),
    knight=m(style='short', browc='#8A5228', browt=6.2, iris=BLUE, wide=1.05, jaw=1.12, point=.3, cheek=.006, eye=(.0466, 1.3482, .0262, .0166), blushk=.6, stache=1, beard=HAIR, laugh=1),
    butler=m(style='silver', browc='#38406E', browt=4.4, iris=['#24386E', '#4A7AB8', '#C8E8FF'], eye=(.0464, 1.3485, .0256, .0144), stache=1, beard=HAIR, wide=.96, long=.006),
    lady=w(style='straight', browc='#5A5A98', browt=2.8, iris=['#3A3A78', '#7A8AC8', '#D8E8FF'], eye=(.0472, 1.3450, .0278, .0190), lips=('#8A6AA8', .6), blush='#B0A0D8', tilt=.06))
for k, (a, st) in dict(keeper1=('visitor0', 'bun'), keeper2=('visitor3', 'messy'), knight1=('visitor3', 'silver'), knight2=('visitor0', 'straight')).items(): FACE[k] = dict(FACE[a], style=st)
FACE['knight1'].pop('glasses')
def faces(skin, hair):
    body_list.WHO.clear(); body_list.WHO.update({k: dict(cm=a, build=b, skin=skin, neck=n, size=round(a / 162, 4), head=round((a / 162) ** -.45, 4)) for k, (a, b, n) in _L.items()}); body_list.IDS[:] = list(_L); head_who.WHO.clear()
    for i, (k, p) in enumerate(FACE.items()): # as in village.py
        p = dict(p); p.setdefault('hair', hair); e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.05, e[3] * 1.12); b = body_list.WHO[k]; s = hexa(skin); p.update(id=k, skin=skin, neck=b['neck'] / b['head'], seed=911 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000, shade=tuple(a * f for a, f in zip(s, (.90, .765, .72))), line=tuple(a * f for a, f in zip(s, (.56, .36, .32)))); p['brows'] = p.get('browc') or '#4A342A'
        head_who.WHO[k] = p
# ------------------------------------------------------------------ what they wear. a = the dye of now
def apron_(s, P, J): # the long apron of who stands behind a counter: a bib, a neck band, a big pocket with a cloth in it
    R, B_, K_ = (0, 136, 58, 84), (144, 202, 58, 40), (144, 244, 58, 10); lo = s.lo; n = 4 if lo else 9; a = np.linspace(-1.36, 1.36, n); w3 = CL.w_body(s) if False else None
    ys = (1.10, 1.0, .945) if lo else (1.115, 1.06, 1.0, .945); s.patch([[(q * (.36 + .28 * i / (len(ys) - 1)), y) for q in np.linspace(-1, 1, 3 if lo else 5)] for i, y in enumerate(ys)], B_, w_body(s), .010, J)
    G = []; yy = (.945, .80, .52) if lo else (.950, .88, .78, .66, .52)
    for i, y in enumerate(yy): k = (.95 - y) / .43; x, z = oval(a, .148 + .040 * k, .134 + .052 * k, .14, 2.3); G.append(np.stack([x, np.full(n, y) + .014 * np.cos(a * 2.3) * (i == len(yy) - 1), z * (1 + .035 * np.cos(a * 6.) * k)], -1))
    G = np.stack(G); u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, len(yy))); s.grid(G, np.stack([R[0] + .6 + u * (R[2] - 1.2), R[1] + .6 + v * (R[3] - 1.2)], -1), CL.w_skirt(s), out=(0, .7, -.02) if False else None)
    for d in (1, -1): s.band(unwrap([(d * .34, 1.112), (d * .50, 1.150), (d * .9, 1.186), (d * 2.2, 1.188)][::(1 if not lo else 3)]), .022, K_, w_body(s), .010, J)
    def p():
        paint(s, R, s.dye[1], ('up', '#FBF6EA', 9, .022), None); s.rectf(R, 0, .90, 1, .965, '#FBF6EA'); [s.stroke(R, [(q, .02), (q + .03, .45), (q - .01, .96)], 6, .26) for q in (.12, .31, .52, .70, .88)]; r = R; s.ink(r, [(.28, .30), (.72, .30), (.70, .56), (.30, .56), (.28, .30)], 1.3, .5); s.stitch(r, [(.30, .325), (.70, .325)], '#FBF6EA', 2.4); s.ink(r, [(.5, .30), (.5, .56)], 1., .4)
        paint(s, B_, s.dye[1], ('up', '#FBF6EA', 6, .03), None); s.ink(B_, [(.02, .05), (.98, .05), (.98, .97), (.02, .97), (.02, .05)], 1.4, .45); s.fill(K_, s.dye[1], .02, .1)
    return p
def band_(s, P, J): return None
def clothes(a):
    M, M2, M3 = a, a, a # every place takes its own tone later on; here they are all the same grey
    d = lambda f: (lambda s, P, J: (setattr(s, 'dye', (M, M)), f(s, P, J))[1])
    return dict(
        visitor0=lambda: dress('visitor0', .128, (.98, .93, 1.0), top=dict(col=M, pat=('flower', '#FFF8E8', 8, 4, 4.2), hem=.93, sleeve=.36, sr=(.056, .054, .052), neck='collar', trim='#FFF8E8'), robe=dict(col=M, pat=('flower', '#FFF8E8', 6, 7, 4.8), hem=.34, wide=.255, waves=.050, n=9, belt=M3, sock=.18, tights=None), shoe=('sneaker', M, '#FBF7EE', dict(lace='#FFFFFF')), sz=.97, extra=bag('#8A5A34')),
        visitor1=lambda: dress('visitor1', .150, (1.02, .95, .96), top=dict(col='#F7F1E4', pat=('stripe', M3, 9, .034), hem=.79, sr=(.061, .058, .042), neck='rib', trim=M3), over=dict(col=M, arms=1, gap=(.34, .40, .50, .78), hem=.775, room=.026), legs_=dict(kind='jeans', col=M2, w=(.067, .055, .049), stack=.35), shoe=('sneaker', M, '#F7F3EA', dict(line='#F7F1E4')), sz=1.06),
        visitor2=lambda: dress('visitor2', .112, top=dict(col=M, pat=('stripe', '#FFF8E8', 6, .07), hem=.80, sr=(.053, .050, .036), neck='rib', room=.014), legs_=dict(kind='long', col=M2, w=(.066, .058, .052), stack=.35), shoe=('kid', M, '#FBF7EE', dict(toe='#FBF7EE')), extra=straps(M2), sz=1.03, arm=.96),
        visitor3=lambda: dress('visitor3', .147, (1.0, 1.10, 1.03, .028), top=dict(col='#F6F0E2', pat=('up', '#C8BEB0', 28, .008), hem=.80, sr=(.059, .055, .042), neck='collar'), over=dict(col=M, pat=('check', (('#FFF8E8', .35, 2.4, .6), ('#6A6A6A', .55, 1.4, .5)), 8), gap=(.22, .22, .32, .72), hem=.785, room=.020), legs_=dict(kind='long', col=M2, w=(.069, .060, .053), stack=.4), shoe=('loafer', M, '#2E2018'), sz=1.02),
        keeper=lambda: dress('keeper', .156, (1.07, 1.10, 1.04, .024), top=dict(col=M, hem=.78, room=.020, sleeve=.60, sr=(.065, .062, .055), neck='stand', trim=M3), legs_=dict(kind='long', col=M2, w=(.071, .061, .055), stack=.35), shoe=('clog', '#7A5232', '#2E2018'), extra=d(apron_), sz=1.05),
        keeper1=lambda: dress('keeper1', .130, (1.02, 1.0, 1.02), top=dict(col=M, hem=.80, room=.016, sleeve=.60, sr=(.057, .055, .050), neck='stand', trim=M3), legs_=dict(kind='long', col=M2, w=(.066, .057, .052), stack=.35), shoe=('clog', '#7A5232', '#2E2018'), extra=d(apron_), sz=.97),
        keeper2=lambda: dress('keeper2', .146, (.98, .98, .98), top=dict(col=M, hem=.78, room=.018, sleeve=.80, sr=(.060, .057, .050), neck='stand', trim=M3), legs_=dict(kind='long', col=M2, w=(.067, .058, .053), stack=.35), shoe=('clog', '#7A5232', '#2E2018'), extra=d(apron_), sz=1.02))
# which tone a place of the cell takes (0 skin, 1 hair, 2 main, 3 trim, 4 second, 5 shoes, 6 as painted). first what is small
BASE = [((144, 202, 58, 54), 6), ((0, 222, 58, 34), 3), ((120, 222, 16, 10), 6), (BE, 3), (SO, 6), ((144, 136, 60, 20), 3), ((144, 156, 60, 44), 4), ((60, 136, 84, 62), 3), ((0, 136, 60, 84), 6), (HA, 0), (SH, 0), (Q, 5), (L, 4), (S, 2), (T, 2)]
TONES = dict(visitor0=[(L, 2), ((144, 202, 58, 54), 6), ((60, 136, 84, 62), 6)] + BASE, visitor1=BASE, visitor2=[((144, 202, 58, 54), 4)] + BASE, visitor3=[(L, 5), ((144, 156, 60, 44), 5), (S, 6), ((60, 136, 84, 62), 6)] + BASE, keeper=[(L, 5), ((144, 156, 60, 44), 5), ((0, 136, 58, 84), 4), ((144, 202, 58, 54), 4)] + BASE)
TONES['keeper1'] = TONES['keeper2'] = TONES['keeper']
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4); srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 0, 1) ** (1 / 2.4) - .055)
def dye(a, b, s1, s2, up=1.):
    """two pictures -> the white-with-shades picture and how much of the dye every dot takes"""
    a, b = lin(a), lin(b); s1, s2 = lin(np.array(hexa(s1)) / (255. if max(hexa(s1)) > 1.01 else 1.)), lin(np.array(hexa(s2)) / (255. if max(hexa(s2)) > 1.01 else 1.)); r = (b + 1e-4) / (a + 1e-4); n = (1 - r) * ((1 - r) - s2 + r * s1); d = ((1 - r) - s2 + r * s1) ** 2; k = np.clip(n.sum(-1) / np.maximum(d.sum(-1), 1e-6), 0, 1)
    k = np.where(k < .06, 0, k); t = a / ((1 - k[..., None]) + k[..., None] * s1) * up; return srgb(np.clip(t, 0, 1)), k
def cells(who):
    """the picture of this person as tones: 1360 x 512 x 4 (a head alone: only the left part)"""
    import out; from PIL import Image; o = []
    for j in (0, 1):
        faces(SKIN[j], HAIR); f = np.asarray(FP.paint(head_who.WHO[who], 592, 512).convert('RGB')) / 255.; p = np.ones((512, 1360, 3)) * .6; p[:, :592] = f
        if who not in HEADS: new, make = clothes(GREY[j])[who](); s = new(False); make(s); s.relief(); p[:, 592:] = np.asarray(Image.fromarray((np.clip(s.c, 0, 1) * 255 + .5).astype('u1')).resize((768, 512), Image.LANCZOS)) / 255.
        o.append(p)
    A_, B_ = o; r = np.ones((512, 1360, 4)); r[..., :3] = A_; r[..., 3] = 0
    def zone(x, y, w_, h_, mode):
        x, y, w_, h_ = (int(q * 2) for q in (x, y, w_, h_)); z = np.s_[y:y + h_, x:x + w_]
        if mode == 'skin': t, k = dye(A_[z], B_[z], *SKIN)
        elif mode == 'grey': t, k = dye(A_[z], B_[z], *GREY)
        else: t, k = A_[z], np.ones((h_, w_))
        r[z][..., :3] = t; r[z][..., 3] = k
    for n, (q, _) in FP.BOX.items():
        if n in ('eye', 'talk', 'smile', 'joy', 'brow', 'nose', 'base', 'light'): zone(*q, 'skin')
        elif n in ('lock', 'back', 'curl', 'curls'): zone(*q, 'hair')
        elif n in ('beard',): zone(*q, 'hair')
    x, y = FP.SPOT['skin']; r[2 * y - 8:2 * y + 8, 2 * x - 6:2 * x + 8] = 1; x, y = FP.SPOT['hair']; r[2 * y - 8:2 * y + 8, 2 * x - 6:2 * x + 8, 3] = 1
    if who not in HEADS:
        zone(296, 0, 384, 256, 'grey')
        for q in (HA, SH): zone(296 + q[0], *q[1:], 'skin')
    if who in HEADS: r = r[:, :592]
    Image.fromarray((np.clip(r, 0, 1) * 255 + .5).astype('u1')).save(f'{KEEP}/{who}.png')
def tone_of(who, U): # U: 0..1 in the cell of 680 x 256
    x, y = U[:, 0] * 680, U[:, 1] * 256; t = np.full(len(U), 6); head = x < 296
    for n, (q, _) in FP.BOX.items(): i = head & (x >= q[0] - .5) & (x <= q[0] + q[2] + .5) & (y >= q[1] - .5) & (y <= q[1] + q[3] + .5); t[i] = 1 if n in ('lock', 'back', 'curl', 'curls', 'beard', 'fade') else 6 if n == 'cloth' else 0
    for n, (a, b) in FP.SPOT.items(): i = head & (np.abs(x - a) < 3) & (np.abs(y - b) < 3.5); t[i] = dict(skin=0, hair=1, dark=1, hair2=1).get(n, 6)
    if who in TONES:
        done = head.copy()
        for q, k in TONES[who]: i = ~done & (x - 296 >= q[0] - .5) & (x - 296 <= q[0] + q[2] + .5) & (y >= q[1] - .5) & (y <= q[1] + q[3] + .5); t[i] = k; done |= i
    return t
OLD = dict(pr='prr', pl='prl', gl='prr', tail='h1', bag='hips', dish='hips')
def one(who):
    sys.path[:0] = [HERE + '/crowd_parts', HERE + '/people_parts']; crowd.kit(); import out, head as heads; from body_kit import NAMES as KB, IX; from folk_bones import NAMES as FB, REST as FR, UP
    faces(SKIN[0], HAIR); who in LIKE or cells(who); faces(SKIN[0], HAIR); cloth_who.ALL.clear(); cloth_who.ALL.update(clothes(GREY[0])); R = {}
    for lo in (False, True):
        if who in HEADS: h = heads.head(who, lo); n = len(h['V']); W = np.zeros((n, len(FB))); [W.__setitem__((slice(None), FB.index(OLD.get(b, b))), W[:, FB.index(OLD.get(b, b))] + k) for b, k in h['W'].items()]; q = dict(V=h['V'], F=h['F'], N=h['N'], U=h['U'] * np.array([296 / 680, 1]), C=h['C']); rest = None
        else:
            q = out.finish(out.person(who, lo)); W = np.zeros((len(q['V']), len(FB)))
            for i, b in enumerate(KB): W[:, FB.index(OLD.get(b, b))] += q['W'][:, i]
            s = body_list.WHO[who]['size']; r = q['rest']; rest = np.zeros((len(FB), 3)); ky = q['ky']
            for i, b in enumerate(FB): rest[i] = r[IX[b]] if b in IX else np.array(FR[i]) * (1, ky, 1) if UP[i] < 0 else rest[UP[i]] + (np.array(FR[i]) - np.array(FR[UP[i]])) * (1, ky, 1)
            q['V'] = q['V'] * s; rest = rest * s
        g = q['C'][:, 1:3].mean(1); a = np.clip((-.55 + np.sqrt(.3025 + 1.8 * np.clip(g, 0, 1))) / .9, 0, 1); t = tone_of(who, q['U']); R['~' if lo else ''] = dict(V=q['V'], F=q['F'], N=q['N'], U=q['U'], W=W / np.maximum(W.sum(1, keepdims=True), 1e-9), C=np.stack([a, t / 10., np.zeros(len(a)), q['C'][:, 3]], 1), cell=who)
        if who in HEADS and who not in LIKE: R['~' if lo else '']['U'] = q['U'] * np.array([680 / 296, 1])
        if who in LIKE: R['~' if lo else ''].update(cell='keeper', face=LIKE[who]) # what lies left of 296 of the 680 is head
    if rest is not None: R['rest'] = rest.tolist()
    np.save(f'{KEEP}/{("head_" if who in HEADS else "whole_") + who}.npy', R, allow_pickle=True); return who, len(R['']['F']), len(R['']['V']), len(R['~']['F']), len(R['~']['V'])
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as pool:
        for r in pool.map(one, sys.argv[1:] or list(_L)): print(*r, flush=True)
