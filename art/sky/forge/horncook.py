"""The cook and trader of the Horned Kingdom, 牛角掌柜: tall and friendly, pale hide, a long jade gown to the hooves, a white apron, a cloth over the hair, a wooden ladle. Who stands behind a stall wears this.
    python art/sky/forge/forge.py art/sky/forge/horncook.py --light --game"""
from herd_folk import *
def ladle(s):
    K = .27; pole(s, -.12, K, 'wood', .0115); s.solid('blade', 'wood', tool(cut(ball((.030, .016, 0), (.046, .034, .044)), ball((.040, .034, 0), (.038, .034, .036)), .003), K), 130, lambda P, N: -.0006*dents(P, 40, 3), bone='x_club', cell=.0028, dense=1.1); return K+.05
def wear(s): shirt(s); sleeves(s); gown(s); pinafore(s); cap(s); scarf(s); horns(s, SMALL, [.027, .0258, .0220, .0150, .0026])
JADE, CREAM = ('#0e2a2a', '#1f5a54', '#3f9484', '#9fdcc4'), ('#6d5f50', '#b7a78e', '#e8dcc2', '#fffaf0')
globals().update(folk(TALL, .84, wear, ladle, drop=('skirt', 'bell', 'loop', 'collar', 'apron', 'fringe'), without=('x_bell',), hide='cream', skin='#d9b488', hair=('#4a2c1a', '#8a5a34', '#c09060', '#ecc898'), dress=dict(shirt=JADE, sleevel1=JADE, sleevel2=JADE, sleever1=JADE, sleever2=JADE, gown=JADE, cuffl=CREAM, cuffr=CREAM, front=CREAM, cap=CREAM, scarf=('#5a2a10', '#b0621c', '#e8a03a', '#ffe09a'), scarfend0=('#5a2a10', '#b0621c', '#e8a03a', '#ffe09a'), scarfend1=('#5a2a10', '#b0621c', '#e8a03a', '#ffe09a'))))
