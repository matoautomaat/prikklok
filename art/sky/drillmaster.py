"""WOLKENTUIN - the drill master of the training camps near the ship in every land. Invented, grown up, strong and cheerful: a wine-red training jacket
with golden knots, a wide sand-coloured sash, wrapped trousers and boots, black hair in a knot. Made with the wardrobe and the brushes of village.py, like captain.py.
  CROWD_OUT=$PWD/web/sky/assets python art/sky/drillmaster.py      writes drillmaster.pack and drillmaster.webp, drillmaster_s.webp
Where the camps are and what the drill master does: web/sky/echo/camp/plan.js, web/sky/echo/camp.js."""
import sys, os, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import village as V
from village import dress, sash, frogs, both_, w, hexa, mix, tones, DARKB
import body_list, head_who, cloth_who
WHO, IDS = body_list.WHO, body_list.IDS
WHO.clear(); WHO.update(d1=dict(cm=174, build='f', skin='#D99E70', neck=.040, size=round(174 / 162, 4), head=round((174 / 162) ** -.45, 4))); IDS[:] = ['d1']
FACE = dict(d1=w(style='bun', hair=tones('#1F1A1E', '#6B5358'), browc='#2A2024', browt=4.4, iris=DARKB, eye=(.0468, 1.3455, .0270, .0178), browtilt=.9, lips=('#B85E50', .5), wing=.5, blushk=.5, laugh=1))
for i, (k, p) in enumerate(FACE.items()): # as in village.py
    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08); b = WHO[k]; p.update(id=k, skin=b['skin'], neck=b['neck'] / b['head'], seed=947 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000); s = hexa(b['skin'])
    p['shade'] = tuple(a * f for a, f in zip(s, (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45)
head_who.WHO.clear(); head_who.WHO.update(FACE)
COAT, KNOT = '#9C2F3A', '#F0C060'
ALL = dict(d1=lambda: dress('d1', .146, (1.03, 1.0, 1.0, .010), top=dict(col=COAT, hem=.78, room=.022, sr=(.060, .058, .050), neck='stand', trim=KNOT), legs_=dict(kind='long', col='#3B3A4C', w=(.072, .060, .050), stack=.2), shoe=('boot', '#5B3A2A', '#2A1C17'), extra=both_(frogs(KNOT), sash('#E8D2A0', line='#B98A3C')), sz=1.04))
cloth_who.ALL.clear(); cloth_who.ALL.update(ALL)
def main():
    """one person needs a small picture only, as in captain.py"""
    import crowd; from body_kit import bones; from body_list import SLOT; from tight import write; from PIL import Image
    _, a, b, c = crowd.one('d1'); size = np.array([SLOT[0] + 8, SLOT[1] + 8]); sheet = np.ones((size[1], size[0], 3)) * .5; sheet[:SLOT[1], :SLOT[0]] = c; sheet[-7:, -7:] = 1; parts = []; print('near', len(a['F']), 'light', len(b['F']))
    for e, q in zip(('', '~'), (a, b)): W = q['W']; i = np.argsort(-W, 1)[:, :4]; w_ = np.take_along_axis(W, i, 1); w_[w_ < .02] = 0; parts.append(dict(name='d1' + e, V=q['V'], N=q['N'], U=q['U'] * SLOT / size, F=q['F'], J=i * (w_ > 0), W=w_, C=np.clip(q['C'], 0, 1)))
    I = WHO['d1']; r = np.round(a['rest'], 4); write(parts, dict(bones=[[n, p, *np.round(q, 4).tolist()] for n, p, q in bones()], people=dict(d1=dict(size=I['size'], cm=I['cm'], rest=r.tolist(), eye=np.round(a['eye'], 4).tolist(), mouth=np.round(a['mouth'], 4).tolist(), lap=float(r[10][1]), sit=.10, skirt=False)), white=((size - 4) / size).tolist()), f'{V.DST}/drillmaster.pack'); im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1'))
    for n, k in (('drillmaster', 1), ('drillmaster_s', 2)): im.resize((im.width // k, im.height // k), Image.LANCZOS).save(f'{V.DST}/{n}.webp', 'WEBP', quality=86, method=6)
    print({n: os.path.getsize(f'{V.DST}/{n}') // 1000 for n in ('drillmaster.pack', 'drillmaster.webp', 'drillmaster_s.webp')}, 'kB')
if __name__ == '__main__': main()
