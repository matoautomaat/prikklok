"""WOLKENTUIN - who works in The Dancing Ladle, the hotpot restaurant of Bellwater: seven grown-ups in a uniform of its own (flame red with gold, a cream
sash, dark teal trousers; the noodle cook in cream with red). Invented; made with the wardrobe and the brushes of village.py, as drillmaster.py.
  CROWD_OUT=$PWD/web/sky/assets python art/sky/hotpot_staff.py      writes hotpot.pack and hotpot.webp, hotpot_s.webp
h1 welcomes you, h2 serves, h5 pulls the noodles, h3 h4 h6 h7 dance before the door, q1 to q8 are guests. Where they stand and what they do: web/sky/echo/hotpot/."""
import sys, os, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import village as V
from village import dress, sash, frogs, both_, w, m, hexa, mix, tones, DARKB, BROWN
import body_list, head_who, cloth_who
_L = dict(h1=(168, 'f', '#F6CBA6', .037), h2=(163, 'f', '#C78A5C', .037), h3=(180, 'm', '#F0C09A', .047), h4=(174, 'm', '#8E5B3C', .052), h5=(183, 'm', '#EDB88F', .050), h6=(170, 'f', '#8A5638', .038), h7=(176, 'm', '#DDA377', .048),
    q1=(165, 'f', '#F4BE95', .037), q2=(181, 'm', '#9A6240', .049), q3=(172, 'f', '#F8D2B2', .038), q4=(176, 'm', '#EFBE98', .047),
    q5=(178, 'm', '#F2C8A4', .049), q6=(168, 'f', '#7A4A30', .038), q7=(174, 'm', '#D89C6C', .048), q8=(166, 'f', '#F3CBA8', .037))
WHO, IDS = body_list.WHO, body_list.IDS
WHO.clear(); WHO.update({k: dict(cm=c, build=b, skin=s, neck=n, size=round(c / 162, 4), head=round((c / 162) ** -.45, 4)) for k, (c, b, s, n) in _L.items()}); IDS[:] = list(_L)
FACE = dict(
    h1=w(style='bun', hair=tones('#2A1C1E', '#7A5650'), browt=3.6, iris=DARKB, eye=(.0470, 1.3460, .0276, .0182), lips=('#B8463E', .6), wing=.6, blushk=.6, gold=1, laugh=1),
    h2=w(style='straight', hair=tones('#1F181A', '#66504E'), browt=4.0, iris=DARKB, eye=(.0468, 1.3462, .0274, .0178), lips=('#A8503E', .55), tilt=.12, laugh=1),
    h3=m(style='messy', hair=tones('#2B2224', '#6E5A58'), browt=4.8, iris=DARKB, eye=(.0464, 1.3490, .0262, .0156), jaw=1.0),
    h4=m(style='short', hair=tones('#1E1A1C', '#57484A', .3), browt=5.0, iris=DARKB, eye=(.0463, 1.3485, .0258, .0146), jaw=1.06),
    h5=m(style='cap', hair=tones('#3A2A24', '#7C5C4C'), hatc='#C8402E', browt=5.2, iris=BROWN, eye=(.0464, 1.3490, .0260, .0152), jaw=1.05, stache=1),
    h6=w(style='longcurls', fine=3, hair=tones('#241A1A', '#6A4A40'), browt=4.0, nosew=1.1, iris=DARKB, eye=(.0468, 1.3462, .0275, .0180), lips=('#9A3F3C', .6), gold=1, laugh=1),
    h7=m(style='messy', hair=tones('#4A3024', '#8A6248'), browt=4.6, iris=BROWN, eye=(.0464, 1.3490, .0262, .0158), jaw=1.02),
    q1=w(style='straight', hair=tones('#3A2622', '#82604E'), browt=3.6, iris=BROWN, eye=(.0470, 1.3460, .0274, .0178), lips=('#B4604E', .5), tilt=.1, laugh=1),
    q2=m(style='short', hair=tones('#1E1A1C', '#55484A', .3), browt=5.0, iris=DARKB, eye=(.0463, 1.3485, .0256, .0148), jaw=1.06, beard=tones('#1E1A1C', '#4A3E3C'), beardc='#1E1A1C'),
    q3=w(style='bun', hair=tones('#8A4A2C', '#D08A58', .3), browt=3.4, iris=DARKB, eye=(.0468, 1.3462, .0274, .0180), lips=('#A8503E', .5), laugh=1),
    q4=m(style='messy', hair=tones('#242022', '#625458'), browt=4.6, iris=DARKB, eye=(.0464, 1.3490, .0262, .0156), jaw=1.0),
    q5=m(style='short', hair=tones('#8E8A88', '#D6D2CC', .3), browt=5.0, iris=BROWN, eye=(.0463, 1.3485, .0256, .0146), jaw=1.05, stache=1),
    q6=w(style='longcurls', fine=3, hair=tones('#1E1618', '#5A4040'), browt=4.0, nosew=1.1, iris=DARKB, eye=(.0468, 1.3462, .0275, .0180), lips=('#9A3F3C', .6), gold=1, laugh=1),
    q7=m(style='messy', hair=tones('#6A4428', '#B08250'), browt=4.6, iris=BROWN, eye=(.0464, 1.3490, .0262, .0158), jaw=1.02),
    q8=w(style='bun', hair=tones('#2A1E20', '#6E5450'), browt=3.5, iris=DARKB, eye=(.0470, 1.3460, .0274, .0178), lips=('#B4604E', .5), laugh=1))
for i, (k, p) in enumerate(FACE.items()): # as in village.py
    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08); b = WHO[k]; p.update(id=k, skin=b['skin'], neck=b['neck'] / b['head'], seed=1301 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000); s = hexa(b['skin']); dark = sum(s) < 420
    p['shade'] = tuple(a * f for a, f in zip(s, (.80, .70, .68) if dark else (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.42, .32, .32) if dark else (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45)
    if dark: p['blush'] = mix(b['skin'], '#C8452C', .5)
head_who.WHO.clear(); head_who.WHO.update(FACE)
RED, GOLD, CREAM, TEAL = '#CF4427', '#F2C04C', '#F6E9CC', '#23484C'
def server(who, sh, b, sz, legw, arm=1.):
    return lambda: dress(who, sh, b, top=dict(col=RED, hem=.74, room=.024, sleeve=.72, sr=(.060, .060, .054), neck='stand', trim=GOLD, loose=.9), legs_=dict(kind='long', col=TEAL, w=legw, stack=.15, end=.11), shoe=('flat', '#2B2024', '#F0E0C0'), extra=both_(frogs(GOLD), sash(CREAM, line=GOLD)), sz=sz, arm=arm)
ALL = dict(
    h1=lambda: dress('h1', .130, (.98, .93, 1.0), top=dict(col=RED, hem=.93, room=.016, sleeve=.80, sr=(.056, .054, .048), neck='stand', trim=GOLD), robe=dict(col=RED, pat=('flower', GOLD, 6, 7, 3.4), hem=.30, wide=.215, waves=.03, n=8, belt=CREAM, band=GOLD, tights='#3A2A2C'), shoe=('flat', '#2B2024', '#F0E0C0'), extra=frogs(GOLD), sz=.98),
    h2=server('h2', .129, (.98, .95, 1.02), .98, (.063, .056, .054)), h3=server('h3', .152, (1.03, .92, .95), 1.06, (.068, .058, .055)), h4=server('h4', .155, (1.06, 1.10, 1.04, .022), 1.06, (.071, .062, .058)),
    h6=server('h6', .130, (.98, .95, 1.04), .98, (.064, .057, .054)), h7=server('h7', .153, (1.03, .94, .96), 1.06, (.068, .059, .055)),
    q1=lambda: dress('q1', .128, top=dict(col='#7FA8A0', pat=('knit', 46), hem=.785, room=.022, sr=(.058, .056, .038), neck='roll', trim='#7FA8A0'), legs_=dict(kind='long', col='#3E4660', w=(.063, .053, .048), stack=.2), shoe=('flat', '#5A3E36', '#E8CFA0'), sz=.98),
    q2=lambda: dress('q2', .155, (1.06, .98, .98), top=dict(col='#D9A441', hem=.78, room=.018, sleeve=.62, sr=(.062, .057, .050), neck='collar'), legs_=dict(kind='long', col='#4A4250', w=(.070, .060, .054), stack=.25), shoe=('loafer', '#3A2620', '#2E2018'), sz=1.08),
    q3=lambda: dress('q3', .130, (.98, .98, 1.02), top=dict(col='#8E6AA8', hem=.79, room=.020, sr=(.058, .055, .040), neck='collar', trim='#F6EFE0'), legs_=dict(kind='long', col='#5A4A3E', w=(.064, .055, .050), stack=.2), shoe=('flat', '#6A4A3A', '#E8CFA0'), sz=.98),
    q4=lambda: dress('q4', .152, (1.02, .94, .95), top=dict(col='#4E7A9E', pat=('stripe', '#F2E6CC', 8, .035), hem=.79, sleeve=.965, sr=(.060, .055, .042)), legs_=dict(kind='long', col='#6A6658', w=(.068, .057, .052), stack=.25), shoe=('sneaker', '#F6F2E9', '#F3EEE4'), sz=1.06),
    q5=lambda: dress('q5', .154, (1.06, .96, .97), top=dict(col='#7A4A3A', pat=('knit', 46), hem=.785, sleeve=.965, room=.020, sr=(.062, .057, .044), neck='roll', trim='#7A4A3A'), legs_=dict(kind='long', col='#4A4640', w=(.068, .058, .053), stack=.25), shoe=('loafer', '#3A2620', '#2E2018'), sz=1.06),
    q6=lambda: dress('q6', .130, (.98, .98, 1.02), top=dict(col='#E2B23C', hem=.79, room=.022, sr=(.058, .055, .040), neck='collar', trim='#FFF2D0'), legs_=dict(kind='long', col='#2F5A5E', w=(.064, .055, .050), stack=.2), shoe=('flat', '#6A3A30', '#E8CFA0'), sz=.98),
    q7=lambda: dress('q7', .152, (1.02, .94, .95), top=dict(col='#F0E4CC', pat=('stripe', '#3E6C78', 8, .035), hem=.79, sleeve=.62, sr=(.060, .055, .046)), legs_=dict(kind='long', col='#4A5670', w=(.068, .057, .052), stack=.25), shoe=('sneaker', '#F6F2E9', '#F3EEE4'), sz=1.04),
    q8=lambda: dress('q8', .128, top=dict(col='#C8607A', pat=('knit', 46), hem=.785, room=.022, sr=(.058, .056, .038), neck='roll', trim='#C8607A'), legs_=dict(kind='long', col='#5A4E6A', w=(.063, .053, .048), stack=.2), shoe=('flat', '#5A3E36', '#E8CFA0'), sz=.98),
    h5=lambda: dress('h5', .158, (1.10, 1.04, 1.0, .012), top=dict(col=CREAM, hem=.74, room=.024, sleeve=.60, sr=(.064, .062, .056), neck='stand', trim='#C8402E', loose=.9), legs_=dict(kind='long', col=TEAL, w=(.071, .062, .058), stack=.15, end=.11), shoe=('flat', '#2B2024', '#F0E0C0'), extra=both_(frogs('#C8402E'), sash('#C8402E', line=GOLD)), sz=1.08))
cloth_who.ALL.clear(); cloth_who.ALL.update(ALL)
def main():
    import crowd; from body_kit import bones; from body_list import SLOT; from tight import write; from PIL import Image
    from concurrent.futures import ProcessPoolExecutor; import multiprocessing as mp
    with ProcessPoolExecutor(4, mp_context=mp.get_context('fork')) as pool: R = dict(zip(IDS, pool.map(crowd.one, IDS)))
    size = np.array([SLOT[0] * 3 + 8, SLOT[1] * 5 + 8]); sheet = np.ones((size[1], size[0], 3)) * .5; parts, people = [], {}
    for n, who in enumerate(IDS):
        _, a, b, c = R[who]; x, y = n % 3 * SLOT[0], n // 3 * SLOT[1]; sheet[y:y + SLOT[1], x:x + SLOT[0]] = c; print(who, 'near', len(a['F']), 'light', len(b['F']))
        for e, q in zip(('', '~'), (a, b)): W = q['W']; i = np.argsort(-W, 1)[:, :4]; w_ = np.take_along_axis(W, i, 1); w_[w_ < .02] = 0; parts.append(dict(name=who + e, V=q['V'], N=q['N'], U=(q['U'] * SLOT + (x, y)) / size, F=q['F'], J=i * (w_ > 0), W=w_, C=np.clip(q['C'], 0, 1)))
        I = WHO[who]; r = np.round(a['rest'], 4); people[who] = dict(size=I['size'], cm=I['cm'], rest=r.tolist(), eye=np.round(a['eye'], 4).tolist(), mouth=np.round(a['mouth'], 4).tolist(), lap=float(r[10][1]), sit=.10, skirt=who == 'h1')
    sheet[-7:, -7:] = 1; write(parts, dict(bones=[[n, p, *np.round(q, 4).tolist()] for n, p, q in bones()], people=people, white=((size - 4) / size).tolist()), f'{V.DST}/hotpot.pack'); im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1'))
    for n, k in (('hotpot', 1), ('hotpot_s', 2)): im.resize((im.width // k, im.height // k), Image.LANCZOS).save(f'{V.DST}/{n}.webp', 'WEBP', quality=84, method=6)
    print({n: os.path.getsize(f'{V.DST}/{n}') // 1000 for n in ('hotpot.pack', 'hotpot.webp', 'hotpot_s.webp')}, 'kB')
if __name__ == '__main__': main()
