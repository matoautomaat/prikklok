"""WOLKENTUIN - the people who live on the isles: 24 of them, invented, nobody has a name. Made in code only, with the brushes of crowd_parts/.
  python art/sky/village.py [who ...]    writes web/sky/assets/village.pack (shapes) and village.webp, village_s.webp (pictures; the small one for phones)
Who they are and what they do: web/sky/echo/village_who.js. Same bones and the same pack as crowd.py (read that one first).
What is new here: a small wardrobe (dress) in place of one function per person: top, sleeves, neck, trousers or shorts or skirt, something over it."""
import os, sys, math, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/crowd_parts', HERE + '/people_parts', HERE]; DST = os.environ.get('CROWD_OUT', os.path.join(HERE, '..', '..', 'web', 'sky', 'assets'))
import numpy as np
from concurrent.futures import ProcessPoolExecutor
import body_list, head_who
from head_who import tones, W_, M_, K_, BROWN, DARKB, HAZEL, BLUE
from face_paint import mix, hexa
import crowd; crowd.kit()

# ------------------------------------------------------------------ who: height in cm, build (f m k), skin, half the neck
_L = dict(
    v01=(119, 'k', '#9A5F3C', .036), v02=(127, 'k', '#FBD6B8', .036), v03=(110, 'k', '#F2C39C', .036), v04=(131, 'k', '#F8CDAA', .036), v05=(117, 'k', '#7E4A2E', .036), v06=(172, 'f', '#EFBE98', .037),
    v07=(166, 'f', '#F8CFAE', .037), v08=(179, 'm', '#8E5636', .048), v09=(154, 'f', '#F6CBA6', .037), v10=(167, 'm', '#EFBE98', .045), v11=(181, 'm', '#D9A077', .050), v12=(168, 'f', '#FBD9BC', .037),
    v13=(178, 'm', '#F3C09A', .045), v14=(184, 'm', '#C08352', .049), v15=(170, 'm', '#74442C', .046), v16=(163, 'f', '#F2C09A', .037), v17=(157, 'f', '#F5C7A0', .037), v18=(173, 'm', '#EDB88F', .046),
    v19=(170, 'f', '#C08A5C', .037), v20=(186, 'm', '#F6C6A0', .050), v21=(171, 'f', '#6E4028', .038), v22=(175, 'm', '#F0BC92', .046), v23=(167, 'f', '#B5794E', .037), v24=(104, 'k', '#B57E54', .036))
GUESTS = dict(body_list.WHO); body_list.WHO.clear(); body_list.WHO.update({k: dict(cm=c, build=b, skin=s, neck=n, size=round(c / 162, 4), head=round((c / 162) ** -.45, 4)) for k, (c, b, s, n) in _L.items()}); body_list.IDS[:] = list(_L); WHO, IDS = body_list.WHO, body_list.IDS
w = lambda **k: {**W_, **k}; m = lambda **k: {**M_, **k}; c = lambda **k: {**K_, **k}
FACE = dict(
    v01=c(style='puffs', hair=tones('#33231E', '#7A5442'), nosew=1.15, laugh=1, iris=DARKB, wing=.6),
    v02=c(style='messy', hair=tones('#B0562C', '#F0A468'), iris=['#234A30', '#4F8A5A', '#A8D2A0'], browc='#A05A34'),
    v03=c(style='short', hair=tones('#2A2120', '#6A564E'), iris=DARKB, eye=(.0480, 1.3400, .0290, .0250)),
    v04=c(style='girl', hair=tones('#D9A85C', '#FBE3AE', .34), iris=BLUE, browc='#A87A44', wing=.6),
    v05=c(style='afro', fine=4, hair=tones('#2C1F1A', '#6E4E40'), nosew=1.2, iris=DARKB, laugh=1),
    v06=w(style='bun', hair=tones('#6A3B22', '#B87448'), iris=HAZEL, browt=3.6, eye=(.0466, 1.3462, .0272, .0170), lips=('#CC7466', .4)),
    v07=w(style='bob', hair=tones('#A8482C', '#EC9466'), iris=['#234A30', '#4F8A5A', '#A8D2A0'], browt=2.8, eye=(.0474, 1.3440, .0268, .0205), laugh=1, wing=.6, browc='#8E4C30'),
    v08=m(style='fade', fine=4, hair=tones('#2A1D1A', '#6A4A3E'), browt=5.8, nosew=1.3, lips=('#8A4636', .5), jaw=1.05, point=.8, mouthw=16.),
    v09=w(style='bun', hair=tones('#C9C6CC', '#FBFAFC', .40), browc='#8E8A90', browt=3., eye=(.0460, 1.3430, .0250, .0150), browtilt=.1, tilt=-.02, lips=('#CE8478', .4), blushk=.55, glasses='thin', frame='#8A5A3C', wing=.3),
    v10=m(style='silver', hair=tones('#C2BAB4', '#FDF9F2', .38), browc='#8A8890', browt=6., old=1, eye=(.0460, 1.3475, .0245, .0128), browtilt=-.05, tilt=-.05, jaw=1.08, blushk=.4),
    v11=m(style='bucket', hair=tones('#5A3A28', '#9A6C4C'), hatc='#C9B27A', beard=tones('#5A3A28', '#9A6C4C'), beardc='#4A3020', stache=1, browt=6., eye=(.0464, 1.3485, .0255, .0138), jaw=1.12, wide=1.0),
    v12=w(style='waves', hair=tones('#2C2424', '#786460'), part=.5, iris=DARKB, browt=3.4, eye=(.0470, 1.3455, .0275, .0190), lips=('#C2483E', .7), wing=.8),
    v13=m(style='short', hair=tones('#7A4A26', '#C48A54'), beardc='#6B4226', beard=tones('#74482A', '#B07C4C'), eye=(.0465, 1.3490, .0260, .0152), browt=4.8, jaw=1.02, point=.85, wide=.96),
    v14=m(style='curls', hair=tones('#33241E', '#7A5644'), beardc='#2E2019', beard=tones('#33241E', '#70503E'), browt=6., iris=DARKB, jaw=1.08, eye=(.0465, 1.3490, .0258, .0146)),
    v15=m(style='fade', fine=4, hair=tones('#A09C9E', '#E4E2E4', .40), beardc='#C4C0C0', beard=tones('#A8A4A6', '#ECEAEA', .44), browc='#8A8688', glasses='thin', frame='#C9A24E', browt=5.4, nosew=1.3, eye=(.0462, 1.3480, .0248, .0130), lips=('#7E4030', .4)),
    v16=w(style='shortbob', hair=tones('#5C5658', '#B4AEB0', .30), browt=3.2, eye=(.0464, 1.3440, .0258, .0158), lips=('#B8453E', .6), silver=1, iris=DARKB),
    v17=w(style='shortbob', hair=tones('#D4D2D6', '#FFFFFF', .42), browc='#9A969C', browt=2.8, eye=(.0460, 1.3430, .0250, .0148), tilt=0., lips=('#CE8478', .4), iris=DARKB, blushk=.5, wing=.3),
    v18=m(style='short', hair=tones('#4A4446', '#A49EA0', .30), browt=5., eye=(.0463, 1.3485, .0256, .0138), iris=DARKB, jaw=1.06, stache=1, beard=tones('#4A4446', '#8E888A')),
    v19=w(style='hijab', hair=tones('#4A3025', '#7A5040'), cloth=tones('#2E6E72', '#7FB8B4', .34), browt=3.6, lips=('#B4604E', .6), eye=(.0470, 1.3460, .0274, .0184), iris=BROWN),
    v20=m(style='messy', hair=tones('#C79A58', '#F6DCA6', .32), iris=BLUE, browc='#7E5A34', beard=tones('#B88A50', '#E6C48C'), beardc='#9A7040', eye=(.0465, 1.3490, .0260, .0150), browt=5., jaw=1.10),
    v21=w(style='longcurls', fine=3, hair=tones('#2E201B', '#785444'), browt=4., nosew=1.2, lips=('#9A443A', .65), gold=1, eye=(.0468, 1.3462, .0275, .0178), iris=DARKB, laugh=1),
    v22=m(style='cap', hair=tones('#3B2A20', '#7C5C46'), hatc='#2F5E78', browt=4.8, eye=(.0464, 1.3490, .0262, .0158), jaw=1.0, point=.9, wide=.965),
    v23=w(style='straight', hair=tones('#241B1B', '#6E5650'), browt=3.8, tilt=.14, eye=(.0468, 1.3462, .0274, .0174), lips=('#A8503E', .6), gold=1, iris=DARKB),
    v24=c(style='girl', hair=tones('#2C201E', '#6E524A'), iris=DARKB, wing=.7, laugh=1))
for i, (k, p) in enumerate(FACE.items()): # what head_who.py works out for the guests, for these
    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08); b = WHO[k]; p.update(id=k, skin=b['skin'], neck=b['neck'] / b['head'], seed=211 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000); s = hexa(b['skin']); dark = sum(s) < 420
    p['shade'] = tuple(a * f for a, f in zip(s, (.80, .70, .68) if dark else (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.42, .32, .32) if dark else (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45)
    if dark: p['blush'] = mix(b['skin'], '#C8452C', .5)
head_who.WHO.clear(); head_who.WHO.update(FACE)

# ------------------------------------------------------------------ the wardrobe
import cloth_who
from cloth_who import *
CO, SH, SO, BE, TR = (60, 136, 84, 62), (204, 178, 84, 60), (204, 240, 84, 14), (60, 200, 84, 12), (204, 178, 84, 60) # collar or hood, bare shins, sock, band
def flower(s, r, u, v, q, col, heart='#F4D05A', a_=1.):
    """five round leaves and a heart"""
    k = r[2] / r[3]
    for i in range(5): a = TAU * i / 5 + u * 9; s.dot(r, u + math.cos(a) * q * a_ ** -.5 * 1.05 / r[2], v + math.sin(a) * q * a_ ** .5 * 1.05 / r[3], q * .72 * a_ ** -.5, col, ry=q * .72 * a_ ** .5)
    s.dot(r, u, v, q * .55 * a_ ** -.5, heart, ry=q * .55 * a_ ** .5)
def paint(s, r, col, pat=None, f=None, k=.28, a_=1., **o): # a_: how much wider than high a dot of the picture comes out on the cloth
    """a piece of cloth: colour, pattern, folds over it"""
    s.fill(r, col, .05, .13, .035)
    if pat:
        n = pat[0]; c_ = round(pat[2] * a_ ** .22) if n in ('dots', 'flower') else 0; r_ = max(2, round(pat[3] / a_ ** .15)) if c_ else 0
        if n == 'stripe': [s.rectf(r, 0, v, 1, v + pat[3], pat[1]) for v in np.arange(pat[4] if len(pat) > 4 else .06, 1, 1 / pat[2])]
        if n == 'up': [s.rectf(r, u, 0, u + pat[3], 1, pat[1]) for u in np.arange(.02, 1, 1 / pat[2])]
        if n == 'dots': [s.dot(r, (i + .5 + .5 * (j % 2)) / c_, (j + .6) / r_, pat[4] * a_ ** -.5, pat[1], ry=pat[4] * a_ ** .5) for i in range(-1, c_) for j in range(r_)]
        if n == 'flower': [flower(s, r, (i + .5 + .5 * (j % 2)) / c_, (j + .55) / r_, pat[4], pat[1], a_=a_) for i in range(-1, c_) for j in range(r_)]
        if n == 'check': tartan(s, r, col, pat[1], pat[2])
        if n == 'block': s.rectf(r, 0, pat[2], 1, pat[3], pat[1]); [s.ink(r, [(0, v), (1, v)], 1., .4) for v in pat[2:4] if .02 < v < .98]
        if n == 'yoke': # a knitted band of little hearts of wool
            s.rectf(r, 0, .16, 1, .36, pat[1]); [s.dot(r, (i + .5) / 26, .21 + .10 * (i % 2), 2., col) for i in range(26)]; [s.rectf(r, 0, v, 1, v + .014, pat[2]) for v in (.145, .36)]
        if n == 'knit': [s.ink(r, [((i + .5) / pat[1], 0), ((i + .5) / pat[1], 1)], 1.2, .16) for i in range(pat[1])]
    f and f(s, r, k, **o)
def short(top, end, wide, back=0.): # the legs of shorts: as leg(), cut off above the knee
    T = leg(top, wide / 1.02, wide, .078, back=back); T = [q for q in T if q[0] > end + .03]; a = T[-1]; return T + [((a[0] + end) / 2, a[1], wide * .98, wide * 1.10, wide * 1.12, a[5]), (end, a[1] + .002, wide, wide * 1.12, wide * 1.14, a[5])]
def dress(who, sh, b=(1., 1., 1.), top=None, over=None, legs_=None, robe=None, shoe=('sneaker', '#F6F2E9', '#F3EEE4'), sz=1., arm=1., hip=None, extra=None):
    """top: col, pat, hem, room, sleeve (how far 0..1), sr (upper, elbow, end), neck (rib collar stand hood None), trim, k (folds)
    over: an open jacket or waistcoat without (arms=0) or with sleeves: col, pat, hem, arms, gap, room.  legs_: kind long shorts tights, col, pat, w (top, knee, hem), stack
    robe: a skirt or the lower half of a dress: col, pat, hem, wide, waves.  shoe: kind, colour, sole.  extra(s, P, J): what else"""
    sx = WHO[who]['build']; H = hip or dict(f=.080, m=.083, k=.074)[sx]
    new = lambda lo: Body(who, lo, sh=sh, arm=arm, hip=H)
    def make(s):
        P = build(sx, *b); t = dict(col='#F6F1E8', pat=None, hem=.79, room=.012, sleeve=.965, sr=(.058, .052, .040), neck='rib', trim=None, k=.27, loose=.6); t.update(top); r_ = t['room']; hem = t['hem'] if not robe else max(t['hem'], .925)
        J = loose(P, [(min(hem, .74), r_ * 1.0, r_ * 1.2, r_), (.86, r_ * 1.05, r_ * 1.2, r_ * 1.05), (.96, r_ * 1.1, r_ * 1.2, r_ * 1.1), (1.10, r_ * .8, r_, r_ * .9), (1.178, .008, .010, .010), (1.202, .006, .006, .006)])
        base = J; ov = over and dict(dict(col='#4E6A62', pat=None, hem=.80, arms=0, gap=(.40, .52, .60, .80), room=.024, k=.28), **over)
        if ov: base = jacket(s, P, ov['col'], ov['col'], t['col'], tuple(zip((ov['hem'], .95, 1.10, 1.19), ov['gap'])), 1.190, ov['hem'], room=ov['room'], wide=1.05)
        else: torso(s, T, J, hem, 1.196)
        s.torso = J if not ov else base; trim = t['trim'] or t['col']; ne = t['neck']
        if ne == 'rib': rib(s, (60, 136, 84, 12), .057, .054, 1.172, 1.200, tilt=.018)
        if ne == 'roll': rib(s, (60, 136, 84, 24), .056, .054, 1.176, 1.232, fold=True)
        if ne == 'collar': collar(s, (60, 136, 84, 30), .054, .020, .034, .24, .036)
        if ne == 'stand': stand(s, (60, 136, 84, 16), .058, .052, 1.170, 1.212, .12, .014)
        if ne == 'hood': hood(s, CO, 1.0, .42)
        e = t['sleeve']; tight_ = e < .5; sr = t['sr']
        if e > .08: sleeves(s, S, sleeve(sr[0], e, sr[1], sr[2], puff=.05) if not tight_ else sleeve(sr[0], e, sr[0] * .98, sr[0] * .90)); (t['trim'] and not tight_) and cuffs(s, CU, e - .055, e + .012, sr[2] * .96 + .002)
        skin(s, .40 if e > .8 else e * .426 * arm - .03, dict(f=.96, m=1.05, k=1.0)[sx]); legs_ and pelvis(s, PE, P if not robe else loose(P, [(.78, -.004, -.004, -.004), (1., -.004, -.004, -.004)]))
        l = legs_
        if l:
            w_ = l.get('w', (.067, .055, .049))
            if l['kind'] == 'shorts': legs(s, L, short(w_[0], l.get('end', .55), w_[1])); shins(s, TR, .62, .05, l.get('calf', 1.02), sock=(SO, l['sock'], .0335) if l.get('sock') else None)
            else: legs(s, L, leg(*w_, .062 if shoe[0] == 'flat' and l.get('end', .08) <= .12 else l.get('end', .080), stack=l.get('stack', 0.))); # over a low shoe the legs go on to the shoe: no open air at the ankle
                 l.get('end', .08) > .12 and ankles(s, (HA[0] + 10, HA[1] + 10), l['end'] + .02, .029)
        if robe:
            q = robe; h, wd, wv = q['hem'], q['wide'], q.get('waves', .035); y = np.array([h, h + (.94 - h) * .25, h + (.94 - h) * .5, h + (.94 - h) * .75, .87, .94]); at = np.linspace(0, 1, 4); base_ = [P(v) for v in (.80, .87, .94)]; hw = .150 if sx != 'k' else .140
            R = [(float(y[i]), wd + (hw - wd) * a, (wd + (hw - wd) * a) * .90, (wd + (hw - wd) * a) * .95, 0) for i, a in enumerate(at)]; R += [(.87, float(base_[1][0]) + .016, float(base_[1][1]) + .014, float(base_[1][2]) + .016, 0), (.94, float(base_[2][0]) + .009, float(base_[2][1]) + .009, float(base_[2][2]) + .009, .002)]
            skirt(s, L, R, n=dense(s.lo, 20, 10), wave=lambda a, y_: wv * np.cos(a * q.get('n', 9)) * step(.86, h + .05, y_)); belt(s, BE, J, .920, .957, .013)
            if not l: shins(s, TR, min(.72, h + .16), .05, 1.02, *( ('cloth',) if q.get('tights') else ('skin',)), sock=(SO, q['sock'], .0335) if q.get('sock') else None)
        shoes(s, shoe[0], Q, sz); more = extra and extra(s, P, s.torso)
        if s.lo: return
        # ---- paint
        if ov: paint(s, T, ov['col'], ov['pat'], f_torso, ov['k'], loose=.6); [s.ink(T, [(.5 + d * .165, .0), (.5 + d * .15, .5), (.5 + d * .14, 1)], 1.6, .5) for d in (1, -1)]; paint(s, TE, t['col'], t['pat'] if t['pat'] and t['pat'][0] != 'yoke' else None); s.ink(TE, [(.5, .06), (.5, 1)], 1., .35) if ne == 'collar' else None
        else: paint(s, T, t['col'], t['pat'], f_torso, t['k'], loose=t['loose']); hem > .7 and s.ink(T, [(0, .965), (1, .965)], 1., .4)
        if ov and ov['arms']: paint(s, S, ov['col'], ov['pat'], f_sleeve, ov['k'], loose=.6)
        elif e > .08: paint(s, S, t['col'], t['pat'] if not t['pat'] or t['pat'][0] in ('stripe', 'up', 'dots', 'flower', 'check', 'knit') else None, f_sleeve, t['k'], elbow=.52 if not tight_ else .9, end=e if not tight_ else .4, loose=.6); tight_ and s.ink(S, [(0, .93), (1, .93)], 1., .45)
        if ne == 'hood': paint(s, CO, ov['col'] if ov else trim); [s.stroke(CO, [(u, .15), (u + .10, .42), (u + .30, .70)], 9, .28) for u in (.05, .32, .62)]; s.rectf(CO, 0, 0, 1, .10, hexc(trim) * .6, .6, 4)
        elif ne: h_ = dict(rib=12, roll=24, collar=30, stand=16)[ne]; r = (60, 136, 84, h_); s.fill(r, trim, .04, .05); ne in ('rib', 'roll') and ribs(s, r, 30, None, .2); s.ink(r, [(0, .06), (1, .06)], 1.2, .4)
        if t['trim']: s.fill(CU, t['trim'], .05, .06); ribs(s, CU, 20, None, .22)
        if ne == 'collar' and not ov: s.ink(T, [(.5, 0), (.5, .97)], 1., .42); [s.dot(T, .5, v, 1.6, '#F6EFE0', ring='#8A7C70') for v in (.12, .28, .44, .60, .76)]
        if l:
            g = l['kind']
            if g == 'jeans': jeans(s, L, PE, l['col'], '#C79A62', .3)
            else: paint(s, L, l['col'], l.get('pat')); f_leg(s, L, .28 if g != 'tights' else .16, l.get('stack', 0.), loose=.5); pockets(s, PE, l['col'], None, l.get('belt'), fly=g != 'tights'); g == 'tights' and l.get('line') and [s.ink(L, [(.75 + d, 0), (.75 + d, 1)], 2.6, .95, l['line']) for d in (0,)]; g == 'shorts' and s.ink(L, [(0, .955), (1, .955)], 1., .45)
        if robe: paint(s, L, robe['col'], robe.get('pat'), f_skirt, .32, a_=1.5 * (math.pi * (robe['wide'] + .15) / 2 / L[2]) / ((.94 - robe['hem']) / L[3]), n=robe.get('folds', 9), wide=8); robe.get('band') and s.rectf(L, 0, .90, 1, .955, robe['band']); hemline(s, L, .975); s.fill(BE, robe.get('belt', robe['col']), .05, .10); s.ink(BE, [(0, .05), (1, .05)], 1., .5); s.ink(BE, [(0, .95), (1, .95)], 1., .5)
        if (l and l['kind'] == 'shorts') or robe:
            tight = robe and robe.get('tights'); s.fill(TR, tight or s.info['skin'], .03, .06, .012); s.stroke(TR, [(.38, .30), (.50, .34), (.62, .30)], 6, .16); s.fill(SO, (l or robe).get('sockc', '#F6F1E8'), 0, .1); ribs(s, SO, 16, None, .15); (l or robe).get('sockl') and s.rectf(SO, 0, .16, 1, .34, (l or robe)['sockl'])
        k_, col, sole = shoe[:3]
        if k_ in ('sneaker', 'kid', 'chunky'): sneaker(s, Q, col, sole, **(shoe[3] if len(shoe) > 3 else {}))
        else: leather(s, Q, col, sole, laces=k_ in ('boot', 'brogue'))
        more and more()
    return new, make
# ---- what else they wear
def scarf(col, line=None, side=1):
    def f(s, P, J):
        rib(s, (0, 222, 58, 14), .070, .066, 1.166, 1.214, fold=True, wob=.006); s.band(unwrap([(side * .62, 1.178), (side * .50, 1.12), (side * .42, 1.03), (side * .40, .95)]), .062, (0, 238, 58, 16), w_body(s), .016, J)
        def p(): s.fill((0, 222, 58, 14), col, .05, .1); ribs(s, (0, 222, 58, 14), 12, None, .3); s.fill((0, 238, 58, 16), col, .05, .1); line and [s.rectf((0, 238, 58, 16), 0, v, 1, v + .08, line) for v in (.70, .84)]
        return p
    return f
def straps(col, bib=True): # the upper part of dungarees
    def f(s, P, J):
        s.patch([[(a * w_, y) for a in ((-1, -.5, 0, .5, 1) if not s.lo else (-1, 0, 1))] for y, w_ in (((1.092, .52), (1.038, .57), (.984, .70), (.93, .86)) if not s.lo else ((1.092, .52), (1.02, .60), (.93, .86)))], (144, 202, 58, 40), w_body(s), .0125 if not s.lo else .011, J)
        for d in (1, -1): s.band(unwrap([(d * .46, 1.085), (d * .52, 1.13), (d * .80, 1.180), (d * 1.9, 1.186), (d * 2.7, 1.10), (d * 2.9, .96)][::(1 if not s.lo else 5)]), .026, (144, 244, 58, 10), w_body(s), .008, J)
        s.lo or [button(s, d * .44, 1.076, .0085, (124, 226), J, .012) for d in (1, -1)]
        def p(): r = (144, 202, 58, 40); s.fill(r, col, .05, .08); s.ink(r, [(.03, .04), (.97, .04), (.97, .96), (.03, .96), (.03, .04)], 1.4, .5); s.ink(r, [(.28, .34), (.72, .34), (.70, .78), (.30, .78), (.28, .34)], 1., .45); s.stitch(r, [(.06, .12), (.94, .12)], '#E8C88A', 2.4); s.fill((144, 244, 58, 10), col, .05, .05); s.rectf((120, 222, 8, 8), 0, 0, 1, 1, '#E8C46A')
        return p
    return f
def frogs(col='#5A4A44'): # the knots of a jacket for the morning exercises
    def f(s, P, J):
        s.lo or [s.rod([s.on(-.24, y, .008, J), s.on(0, y + .003, .013, J), s.on(.24, y, .008, J)], .0042, (126, 226), 'chest' if y > 1.0 else 'spine', 4) for y in (1.13, 1.06, .99, .92, .85)]
        return lambda: (s.rectf((120, 222, 12, 8), 0, 0, 1, 1, col), s.ink(T, [(.5, 0), (.5, .97)], 1.1, .5))
    return f
def smock_paint(): # a painter's smock: a pocket with brushes, and spots of what was painted
    def f(s, P, J):
        s.patch([[(a * .30, y) for a in (-1, 1)] for y in (.90, .82)], (144, 202, 58, 30), w_body(s), .010, J)
        def p():
            r = (144, 202, 58, 30); s.fill(r, '#C9D6DE', .05, .08); s.ink(r, [(.03, .05), (.97, .05), (.97, .95), (.03, .95), (.03, .05)], 1.4, .5)
            for u, v, q, col in ((.42, .74, 3.2, '#E0683C'), (.56, .60, 2.4, '#3F8FB0'), (.60, .82, 3.4, '#F0C040'), (.36, .55, 2., '#5FA05A'), (.47, .88, 2.6, '#B84A78'), (.66, .70, 1.8, '#E0683C')): s.dot(T, u, v, q, col); s.dot(T, u + .013, v + .03, q * .5, col)
        return p
    return f
def bag(col='#8A5A34'): # a strap over the shoulder and a flat bag on the hip
    def f(s, P, J):
        s.band(unwrap([(-1.2, .90), (-.62, 1.0), (-.05, 1.08), (.55, 1.155), (1.1, 1.188), (2.0, 1.16), (2.7, 1.06), (3.6, .96), (4.6, .90)][::(1 if not s.lo else 2)]), .030, (144, 244, 58, 10), w_body(s), .012, J); at = s.on(-1.45, .845, .040, J); s.box(at, A(.022, 0, .062), A(0, .058, 0), A(-.030, 0, .006), (144, 202, 58, 40), 'hips', .25)
        def p(): r = (144, 202, 58, 40); s.fill(r, col, .08, .10); s.ink(r, [(.02, .55), (.98, .55)], 1.6, .6); s.dot(r, .5, .60, 2.4, '#E2BE62', ring='#5A4420'); s.fill((144, 244, 58, 10), hexc(col) * .85, .05, .05)
        return p
    return f
def sash(col, side=1, y=.915, line=None, wide=.044): # a long cloth round the waist, knotted, its ends hanging down (or a jumper that somebody tied round it)
    def f(s, P, J):
        belt(s, (0, 222, 58, 14), J, y, y + .046, .011); k = side * .55
        for d, l in ((-.10, .165), (.13, .125)): s.band(unwrap([(k + d * .3, y + .020), (k + d, y - .035), (k + d * 1.5, y - l * .6), (k + d * 1.7, y - l)][::(1 if not s.lo else 3)]), wide, (0, 238, 58, 16), 'hips', .020, J)
        s.lo or s.box(s.on(k, y + .022, .018, J), A(.017, 0, 0), A(0, .015, .002), A(0, 0, .012), (0, 222, 20, 14), 'spine', .5)
        def p():
            for r in ((0, 222, 58, 14), (0, 238, 58, 16)): s.fill(r, col, .05, .10)
            [s.ink((0, 222, 58, 14), [(0, v), (.5, v + .10), (1, v - .04)], 1.2, .4) for v in (.25, .5, .75)]; [s.ink((0, 238, 58, 16), [(.02, v), (1, v)], 1., .3) for v in (.3, .7)]; s.rectf((0, 238, 58, 16), .90, 0, .95, 1, line or hexc(col) * .7)
        return p
    return f
def both_(*f): # two extras together
    def g(s, P, J): q = [h(s, P, J) for h in f]; return lambda: [a() for a in q if a]
    return g
LINES = (('#F3E6D0', .5, 3.2, 1.), ('#2C2430', .18, 5., .8), ('#E6B34A', .80, 1.4, 1.))
ALL = dict(
    v01=lambda: dress('v01', .112, top=dict(col='#F3E9D6', pat=('stripe', '#E2643C', 7, .055), hem=.80, sleeve=.40, sr=(.052, .05, .046), trim=None), legs_=dict(kind='shorts', col='#3F6E9E', w=(.066, .070), end=.53, sock=.17, sockl='#E2643C'), shoe=('kid', '#E2643C', '#FBF7EE', dict(toe='#FBF7EE', lace='#FFFFFF')), extra=straps('#3F6E9E'), sz=1.02, arm=.96),
    v02=lambda: dress('v02', .114, top=dict(col='#5BA06A', pat=('block', '#F3E9D6', .40, .60), hem=.78, sleeve=.42, sr=(.053, .05, .047), room=.016), legs_=dict(kind='shorts', col='#2F3B5C', w=(.066, .072), end=.52, sock=.21, sockc='#F3E9D6', sockl='#5BA06A'), shoe=('kid', '#F0C040', '#FBF7EE', dict(line='#2F3B5C')), sz=1.05, arm=.97),
    v03=lambda: dress('v03', .112, top=dict(col='#F2BE34', hem=.77, room=.024, sr=(.056, .054, .036), neck='hood', trim='#D99A1E', k=.30, loose=1.), legs_=dict(kind='long', col='#5E6E50', w=(.064, .056, .050), stack=.4), shoe=('kid', '#C8402E', '#FBF7EE'), sz=1.05, arm=.95),
    v04=lambda: dress('v04', .110, top=dict(col='#3E9C98', pat=('dots', '#F6E9C8', 14, 6, 2.6), hem=.93, sleeve=.34, sr=(.054, .05, .050), neck='collar', trim='#F6F1E8'), robe=dict(col='#3E9C98', pat=('dots', '#F6E9C8', 9, 10, 2.8), hem=.53, wide=.250, waves=.05, n=8, belt='#E88A4A', sock=.24, tights='#F0E2C6'), shoe=('kid', '#A8482C', '#FBF7EE'), extra=bag('#A8482C'), sz=1.0, arm=.98),
    v05=lambda: dress('v05', .113, top=dict(col='#F08A3C', pat=('stripe', '#FBE3B4', 4.2, .035, .30), hem=.79, sleeve=.42, sr=(.052, .05, .046), room=.014), legs_=dict(kind='shorts', col='#B99A62', w=(.066, .070), end=.54, sock=.19), shoe=('kid', '#3A7A8E', '#FBF7EE', dict(line='#F6F1E8')), sz=1.02),
    v06=lambda: dress('v06', .126, (.97, .90, .98), top=dict(col='#EE7560', pat=('block', '#F9D8C4', .0, .16), hem=.80, sleeve=.36, sr=(.050, .046, .044), room=.015, k=.18, loose=.2), legs_=dict(kind='tights', col='#2C3148', w=(.062, .044, .034), line='#EE7560', end=.13), shoe=('sneaker', '#F6F2E9', '#EE7560', dict(line='#3FA8B0', heel='#3FA8B0')), extra=sash('#3FA8B0', -1, line='#F6F2E9', wide=.050), sz=.98),
    v07=lambda: dress('v07', .130, top=dict(col='#E0A83C', pat=('yoke', '#F6E9CC', '#8E3B2E'), hem=.785, room=.022, sr=(.058, .056, .036), trim='#E0A83C', neck='roll', k=.24, loose=.8), legs_=dict(kind='jeans', col='#58739C', w=(.063, .049, .046), stack=.2), shoe=('sneaker', '#8E3B2E', '#F7F3EA'), extra=bag('#7A4A2E'), sz=.98, arm=.98),
    v08=lambda: dress('v08', .152, (1.04, .92, .95), top=dict(col='#F6F1E8', pat=('stripe', '#C8503A', 9, .030), hem=.795, sleeve=.965, sr=(.060, .055, .042)), over=dict(col='#2F8A86', arms=1, gap=(.42, .48, .56, .76), hem=.775, room=.024), legs_=dict(kind='long', col='#C7B18A', w=(.067, .054, .047), stack=.2, belt='#5A3A26'), shoe=('sneaker', '#F6F2E9', '#F3EEE4', dict(line='#E0A83C')), extra=scarf('#E0A83C', '#B8742A'), sz=1.07),
    v09=lambda: dress('v09', .128, (.98, 1.06, 1.06, .012), top=dict(col='#F6EFE4', hem=.93, sr=(.060, .056, .040), neck='collar'), over=dict(col='#A98AC0', pat=('knit', 60), arms=1, gap=(.34, .38, .44, .70), hem=.80, room=.024), robe=dict(col='#5C5274', pat=('flower', '#D9C2E4', 8, 9, 2.9), hem=.24, wide=.205, waves=.026, n=10, tights='#CDB59A'), shoe=('flat', '#5A3E36', '#2E2018'), sz=.96, arm=.97),
    v10=lambda: dress('v10', .148, (1.0, 1.14, 1.05, .040), top=dict(col='#EFE6D2', pat=('up', '#B9C6D2', 30, .008), hem=.80, sr=(.058, .054, .041), neck='collar'), over=dict(col='#8A5A3A', pat=('check', (('#6A4028', .2, 3., .8), ('#C08A5A', .7, 1.2, .8)), 9), gap=(.22, .22, .32, .72), hem=.785, room=.018), legs_=dict(kind='long', col='#6E6658', w=(.069, .058, .051), stack=.25), shoe=('loafer', '#6A4028', '#2E2018'), sz=1.02),
    v11=lambda: dress('v11', .156, (1.12, 1.12, 1.06, .024), top=dict(col='#EDE3CE', pat=('stripe', '#3E5F80', 11, .032), hem=.80, sleeve=.62, sr=(.060, .056, .050), room=.014), over=dict(col='#7A7C4A', gap=(.52, .56, .62, .84), hem=.80, room=.022), legs_=dict(kind='long', col='#4A5A64', w=(.071, .062, .058), stack=.5), shoe=('boot', '#6E4A30', '#2E2018'), extra=sash('#9A4632', 1, .905), sz=1.10),
    v12=lambda: dress('v12', .127, (.97, .92, 1.0), top=dict(col='#DDE6EA', hem=.70, room=.034, sleeve=.60, sr=(.062, .062, .052), neck='collar', k=.24, loose=1.), legs_=dict(kind='long', col='#C65A3E', w=(.064, .056, .054), end=.13), shoe=('clog', '#8A5A34', '#E8CFA0'), extra=smock_paint(), sz=.97),
    v13=lambda: dress('v13', .150, (.96, .86, .92), top=dict(col='#B5552F', pat=('knit', 46), hem=.785, room=.022, sr=(.062, .058, .038), trim='#9A4526', neck='collar', k=.24, loose=.8), legs_=dict(kind='long', col='#46516A', w=(.066, .054, .048), stack=.3), shoe=('brogue', '#7A4A2A', '#2E2018'), extra=bag('#5E6B42'), sz=1.05),
    v14=lambda: dress('v14', .154, (1.05, .96, .97), top=dict(col='#F2E8D2', hem=.76, room=.020, sleeve=.62, sr=(.062, .058, .050), neck='collar', loose=1.), legs_=dict(kind='long', col='#5C86A8', w=(.069, .060, .056), end=.19), shoe=('flat', '#B98A56', '#E8CFA0'), sz=1.10),
    v15=lambda: dress('v15', .149, (1.0, 1.08, 1.02, .024), top=dict(col='#F4EFE4', hem=.80, sr=(.060, .056, .042), neck='collar'), over=dict(col='#8C2F3E', pat=('knit', 60), arms=1, gap=(.26, .28, .36, .74), hem=.785, room=.024), legs_=dict(kind='long', col='#3E3A44', w=(.069, .058, .051), stack=.25), shoe=('loafer', '#3A2620', '#1E1412'), sz=1.03),
    v16=lambda: dress('v16', .129, (.98, .98, 1.0), top=dict(col='#4E9A78', pat=('flower', '#BFE0C8', 7, 4, 4.2), hem=.70, room=.020, sleeve=.80, sr=(.058, .056, .046), neck='stand', trim='#2F6A52'), legs_=dict(kind='long', col='#3A3444', w=(.063, .055, .052), end=.12), shoe=('flat', '#2F6A52', '#1E1412'), sz=.96, extra=frogs('#F0D9A0')),
    v17=lambda: dress('v17', .128, (.97, 1.0, 1.0), top=dict(col='#F4F0E6', hem=.72, room=.028, sr=(.060, .062, .050), neck='stand', k=.20, loose=1., trim='#C9D8D2'), legs_=dict(kind='long', col='#EDE7DA', w=(.068, .070, .058), stack=.3), shoe=('flat', '#5E7A74', '#F0E8D8'), extra=both_(frogs('#5E7A74'), sash('#5E7A74', 1, .925)), sz=.95),
    v18=lambda: dress('v18', .150, (1.0, 1.0, .98, .010), top=dict(col='#7E9AAE', hem=.72, room=.028, sr=(.062, .064, .052), neck='stand', k=.26, loose=1., trim='#5E7A8E'), legs_=dict(kind='long', col='#6A8498', w=(.070, .070, .058), stack=.3), shoe=('flat', '#2E2A30', '#F0E8D8'), extra=both_(frogs('#F0E8D8'), sash('#3A3A48', -1, .925)), sz=1.03),
    v19=lambda: dress('v19', .130, (1.0, .96, 1.0), top=dict(col='#3E4A86', hem=.93, room=.016, sr=(.058, .056, .044), neck=None, trim='#C99A3E'), robe=dict(col='#3E4A86', hem=.12, wide=.225, waves=.026, n=10, belt='#C99A3E', band='#C99A3E', tights='#2A2A3E'), shoe=('flat', '#5A3E36', '#2E2018'), extra=bag('#B07A3A'), sz=.97),
    v20=lambda: dress('v20', .157, (1.08, .98, .98), top=dict(col='#A8384A', pat=('check', LINES, 6), hem=.77, room=.016, sleeve=.62, sr=(.062, .057, .050), neck='collar', k=.24), legs_=dict(kind='jeans', col='#46608A', w=(.070, .058, .053), stack=.3), shoe=('boot', '#8A5A34', '#2E2018'), sz=1.10),
    v21=lambda: dress('v21', .131, (.98, .92, 1.03), top=dict(col='#FBF6EA', hem=.93, room=.016, sleeve=.50, sr=(.062, .058, .046), neck='rib', loose=.9, k=.2), robe=dict(col='#F0B23C', pat=('flower', '#FBF6EA', 7, 8, 3.7), hem=.20, wide=.245, waves=.036, n=9, belt='#C8502E'), shoe=('flat', '#C8502E', '#E8CFA0'), sz=.98),
    v22=lambda: dress('v22', .150, (1.0, .94, .95), top=dict(col='#D14B3C', pat=('block', '#F2E4CC', .30, .42), hem=.775, room=.024, sr=(.062, .060, .040), neck='hood', trim='#2F5E78', loose=.9), legs_=dict(kind='shorts', col='#A08A5E', w=(.070, .073), end=.50, sock=.25, sockc='#5E6E50', calf=1.08), shoe=('chunky', '#7A5638', '#2E2018', dict(lace='#E8C46A')), extra=bag('#5E6E50'), sz=1.06),
    v23=lambda: dress('v23', .129, (.98, .94, 1.04), top=dict(col='#6E9E5A', pat=('flower', '#F6EFD8', 8, 5, 3.6), hem=.93, room=.012, sleeve=.46, sr=(.058, .054, .050), neck='rib', trim='#F6EFD8'), robe=dict(col='#6E9E5A', pat=('flower', '#F6EFD8', 6, 7, 4.2), hem=.36, wide=.215, waves=.032, n=8, belt='#8A5A34'), shoe=('flat', '#8A5A34', '#E8CFA0'), sz=.97),
    v24=lambda: dress('v24', .110, top=dict(col='#FBF6EA', pat=('dots', '#E88AA0', 13, 7, 2.2), hem=.80, sr=(.052, .050, .036), room=.012), legs_=dict(kind='long', col='#D86A86', w=(.066, .060, .056), stack=.4), shoe=('kid', '#F6F2E9', '#FBF7EE', dict(line='#D86A86')), extra=straps('#D86A86'), sz=1.08, arm=.95))
cloth_who.ALL.clear(); cloth_who.ALL.update(ALL)
SKIRT = ('v04', 'v09', 'v19', 'v21', 'v23')
PLACED = ('v04', 'v06', 'v07', 'v08', 'v09', 'v10', 'v11', 'v13', 'v17', 'v18', 'v19', 'v21') # who stands in the world (village_who.js IDS): only they are in the pack, with a picture twice as large; whoever is put back there comes in this row too

def main(only, name='village', skirts=SKIRT, placed=None): # trainers.py makes the people of the temples with it
    from body_list import SHEET, SLOT, slot
    ROW = [q for q in IDS if not placed or q in placed]
    if placed: SLOT = (1020, 341); slot = lambda i: (i % 2 * 1020, i // 2 * 341) # two columns of six
    from body_kit import bones
    from tight import write
    from PIL import Image
    keep = os.path.join(tempfile.gettempdir(), 'crowd_kit', name + '.npy'); R = {}
    if only and os.path.exists(keep): R = np.load(keep, allow_pickle=True).item()
    with ProcessPoolExecutor(4) as pool:
        jobs = [(who, pool.submit(crowd.one, who, SLOT)) for who in only or ROW]
        for who, job in jobs:
            try: _, a, b, c = job.result(); R[who] = (a, b, c); print(who, 'near', len(a['F']), 'light', len(b['F']), flush=True)
            except Exception as e: print(who, 'FAILED', repr(e), flush=True) # the others go on; make this one again by its name
    np.save(keep, R, allow_pickle=True); sheet = np.ones((SHEET, SHEET, 3)) * .5; parts, people = [], {}; WHITE = (2040, 2044)
    for who in [q for q in ROW if q in R]:
        x, y = slot(ROW.index(who)); sheet[y:y + SLOT[1], x:x + SLOT[0]] = R[who][2]
        for e, q in zip(('', '~'), R[who]): W = q['W']; i = np.argsort(-W, 1)[:, :4]; w_ = np.take_along_axis(W, i, 1); w_[w_ < .02] = 0; parts.append(dict(name=who + e, V=q['V'], N=q['N'], U=(q['U'] * SLOT + (x, y)) / SHEET, F=q['F'], J=i * (w_ > 0), W=w_, C=np.clip(q['C'], 0, 1)))
        q = R[who][0]; I = WHO[who]; people[who] = dict(size=I['size'], cm=I['cm'], rest=np.round(q['rest'], 4).tolist(), eye=np.round(q['eye'], 4).tolist(), mouth=np.round(q['mouth'], 4).tolist(), lap=round(float(q['rest'][10][1]), 4), sit=.10, **({'skirt': True} if who in skirts else {}))
    sheet[WHITE[1] - 6:, WHITE[0] - 6:] = 1; write(parts, dict(bones=[[n, p, *np.round(q, 4).tolist()] for n, p, q in bones()], people=people, white=[WHITE[0] / SHEET, WHITE[1] / SHEET]), f'{DST}/{name}.pack')
    im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1')); print('pack', os.path.getsize(f'{DST}/{name}.pack') // 1000, 'kB')
    for n, size, most in ((name, SHEET, 330), (name + '_s', SHEET // 2, 170)):
        for quality in (88, 84, 80, 76, 72, 68, 64, 58, 50):
            (im if size == SHEET else im.resize((size, size), Image.LANCZOS)).save(f'{DST}/{n}.webp', 'WEBP', quality=quality, method=6)
            if os.path.getsize(f'{DST}/{n}.webp') <= most * 1000: break
        print(n, size, 'quality', quality, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
if __name__ == '__main__': main(sys.argv[1:], placed=PLACED)
