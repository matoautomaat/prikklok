"""WOLKENTUIN - the captain of the great travel ship. Invented, grown up, weathered by the wind and kind: a long sea-green coat with golden knots, a
flat cap with a golden cloud, a coral scarf, a silver beard. Made with the wardrobe and the brushes of village.py, like trainers.py.
  CROWD_OUT=$PWD/web/sky/assets python art/sky/captain.py      writes captain.pack and captain.webp, captain_s.webp
How the captain stands and steers: web/sky/echo/captain.js."""
import sys, os, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import village as V
from village import dress, scarf, frogs, both_, m, hexa, mix, tones
import body_list, head_who, cloth_who, head_hair
from head_hair import lathe, short

def seacap(H, p):
    """a flat sea cap: a band, a wide soft top that leans a little, a short peak and a golden cloud on the front"""
    short(H, p, True); H.n = (H.n[0], 106); f = lambda *a, **k: lathe(H, *a, c=(0, .004, -.008), tilt=-.07, **k); w = lambda t, i: .012 * np.cos(3 * t + .5) * (i in (2, 3))
    f([(.131, .162, 1.436), (.133, .165, 1.486)], 'hat2', k=28, shade=np.array([.9, 1.1])[:, None]); f([(.1345, .1665, 1.440), (.1355, .1675, 1.452)], 'gold', k=16); f([(.1355, .1675, 1.474), (.1365, .1685, 1.484)], 'gold', k=16)
    f([(.132, .163, 1.484), (.149, .179, 1.508), (.160, .191, 1.532), (.156, .187, 1.546), (.140, .170, 1.557), (.09, .11, 1.563), (.0, .0, 1.565)], 'hat', k=32, wave=w, shade=np.array([.74, .90, 1.04, 1.10, 1.14, 1.14, 1.12])[:, None])
    a = np.radians(np.linspace(-58, 58, 7)); G = lambda d: np.array([[(np.sin(t) * .127, 1.459 + d, np.cos(t) * .155 - .008) for t in a], [(np.sin(t) * .142, 1.428 + d - .012 * np.abs(np.sin(t)), np.cos(t) * .160 + .056 * np.cos(t) ** .8 - .006) for t in a]]); H.sheet(G(.0), 'hat2', us=np.zeros(7), shade=1.0, face=(0, 1, 0)); H.sheet(G(-.005), 'hat2', us=np.zeros(7), face=(0, -1, 0), shade=.7)
    for x, y0, z0, y1, z1, w_ in ((0, 1.2610, .1480, 1.2060, .1350, .036), (.021, 1.2620, .1430, 1.2100, .1280, .033), (.041, 1.2660, .1270, 1.2200, .1130, .031), (.059, 1.2770, .1030, 1.2380, .0920, .028), (.074, 1.2960, .0730, 1.2640, .0670, .024)): # the silver beard, lock beside lock along the jaw
        for q in ((1, -1) if x else (1,)): H.lock([np.array([q * x, y0, z0]), np.array([q * x * 1.02, (y0 + y1) / 2, (z0 + z1) / 2 + .010]), np.array([q * x * .80, y1, z1])], w_ * 1.5, .009, tile='beard', form=(.9, 1., .9, .45), seg=4, key=x in (0, .041))
    if not H.far:
        for x, y, r in ((-.017, 1.462, .009), (0, 1.468, .012), (.017, 1.462, .009)): C = np.array([x, y, .1625 - abs(x) * .16]); H.ring(C, r, np.array([1., 0, 0]), np.array([0, 1., .05]), .0032, 'gold', k=9)
head_hair.STYLE['seacap'] = seacap
WHO, IDS = body_list.WHO, body_list.IDS
WHO.clear(); WHO.update(c1=dict(cm=181, build='m', skin='#D9A074', neck=.049, size=round(181 / 162, 4), head=round((181 / 162) ** -.45, 4))); IDS[:] = ['c1']
FACE = dict(c1=m(style='seacap', hair=tones('#8A837E', '#E8E3DB', .40), hatc='#2F6E70', beard=tones('#A69F9A', '#F3EFE8', .42), beardc='#B4ACA6', browc='#7E7C86', stache=1, browt=6.2, old=1, iris=['#23485E', '#5C94B0', '#B8DEEA'], eye=(.0472, 1.3448, .0264, .0208), round=.9, tilt=-.08, browtilt=1.1, jaw=1.08, point=.5, blushk=.62, laugh=1, cheek=.004))
for i, (k, p) in enumerate(FACE.items()): # as in village.py
    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08); b = WHO[k]; p.update(id=k, skin=b['skin'], neck=b['neck'] / b['head'], seed=911 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000); s = hexa(b['skin'])
    p['shade'] = tuple(a * f for a, f in zip(s, (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45)
head_who.WHO.clear(); head_who.WHO.update(FACE)
COAT, KNOT = '#2F7476', '#F0C060'
ALL = dict(c1=lambda: dress('c1', .154, (1.06, 1.02, 1.02, .012), top=dict(col=COAT, hem=.80, room=.024, sr=(.066, .064, .056), neck='stand', trim=KNOT), robe=dict(col=COAT, pat=('up', '#3C8786', 16, .016), hem=.44, wide=.205, waves=.022, n=9, belt='#7A4A30', band=KNOT), legs_=dict(kind='long', col='#E9DCC2', w=(.070, .060, .054), stack=.2), shoe=('boot', '#6A4230', '#2E2018'), extra=both_(frogs(KNOT), scarf('#E2643C', '#F6E2B4')), sz=1.07))
cloth_who.ALL.clear(); cloth_who.ALL.update(ALL)
def main():
    """one person needs a small picture only: 688 x 264 instead of the sheet of everybody"""
    import crowd; from body_kit import bones; from body_list import SLOT; from tight import write; from PIL import Image
    _, a, b, c = crowd.one('c1'); size = np.array([SLOT[0] + 8, SLOT[1] + 8]); sheet = np.ones((size[1], size[0], 3)) * .5; sheet[:SLOT[1], :SLOT[0]] = c; sheet[-7:, -7:] = 1; parts = []; print('near', len(a['F']), 'light', len(b['F']))
    for e, q in zip(('', '~'), (a, b)): W = q['W']; i = np.argsort(-W, 1)[:, :4]; w_ = np.take_along_axis(W, i, 1); w_[w_ < .02] = 0; parts.append(dict(name='c1' + e, V=q['V'], N=q['N'], U=q['U'] * SLOT / size, F=q['F'], J=i * (w_ > 0), W=w_, C=np.clip(q['C'], 0, 1)))
    I = WHO['c1']; r = np.round(a['rest'], 4); write(parts, dict(bones=[[n, p, *np.round(q, 4).tolist()] for n, p, q in bones()], people=dict(c1=dict(size=I['size'], cm=I['cm'], rest=r.tolist(), eye=np.round(a['eye'], 4).tolist(), mouth=np.round(a['mouth'], 4).tolist(), lap=float(r[10][1]), sit=.10, skirt=True)), white=((size - 4) / size).tolist()), f'{V.DST}/captain.pack'); im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1'))
    for n, k in (('captain', 1), ('captain_s', 2)): im.resize((im.width // k, im.height // k), Image.LANCZOS).save(f'{V.DST}/{n}.webp', 'WEBP', quality=86, method=6)
    print({n: os.path.getsize(f'{V.DST}/{n}') // 1000 for n in ('captain.pack', 'captain.webp', 'captain_s.webp')}, 'kB')
if __name__ == '__main__': main()
