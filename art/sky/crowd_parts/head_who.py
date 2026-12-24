"""WOLKENTUIN - the faces of the guests in numbers (nobody has a name here; who is who: body_list.py). eye: middle x, y, half width, half height in
metres. iris: dark, middle, light. hair: ink, dark, middle, light, sheen. browl, browt, mouthw: millimetres."""
import os, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
from body_list import WHO as BODY
from face_paint import mix, hexa
def tones(mid, light, ink=.24): return [mix(mid, '#0A0508', 1 - ink), mix(mid, '#140A0C', .50), mid, mix(mid, light, .45), light]
BROWN, DARKB, HAZEL, BLUE = ['#3A1E12', '#7A4522', '#C98A48'], ['#24140F', '#55301C', '#9A6236'], ['#2E2417', '#6E5830', '#B79A58'], ['#143A66', '#3A7FC0', '#9CD2F0']
W_ = dict(wide=.98, jaw=1.0, point=.95, long=-.004, chin=.002, nose=.86, nosey=0., nosew=.92, cheek=.005, brow=0., eye=(.0455, 1.3440, .0272, .0185), ears=.94, iris=BROWN, lash='#2A1816', wing=1., browl=17., browt=3.4, brown=30.5, browtilt=.0, my=1.2640, mouthw=13.5, lips=('#D98478', .55), blush='#F08C74', blushk=.42, tilt=.10, round=.4)
M_ = dict(wide=.985, jaw=1.12, point=.55, long=.001, chin=.004, nose=1.10, nosey=-.001, nosew=1.10, cheek=.0015, brow=.0035, eye=(.0462, 1.3500, .0262, .0142), ears=1., iris=BROWN, lash='#231614', wing=0., browl=19., browt=5.4, brown=23.5, browtilt=.35, skew=.7, my=1.2620, mouthw=15.5, lips=None, blush='#E08A6A', blushk=.22, tilt=.06, round=.2, bridge=1)
K_ = dict(W_, wide=1.02, jaw=1.03, point=.75, long=-.007, nose=.62, nosey=.004, cheek=.006, eye=(.0480, 1.3400, .0300, .0275), ears=.9, browl=14., browt=2.8, brown=38., my=1.2650, mouthw=12., lips=None, blushk=.62, round=1.)
w = lambda **k: {**W_, **k}; m = lambda **k: {**M_, **k}
INK = '#6A4A3C'
WHO = dict(
    g02=w(style='waves', hair=tones('#2F2320', '#7A5A4A'), lips=('#B4141E', 1.), browt=3.8, eye=(.0468, 1.3462, .0275, .0160), tilt=.16, gold=1, part=1, brown=28., mouthw=13.5, lashw=1.15),
    g03=w(style='bob', hair=tones('#7C3F22', '#D88A50'), browt=2.6, eye=(.0472, 1.3440, .0265, .0190), lips=('#E08C7C', .35), wing=.6),
    g04=m(style='curls', hair=tones('#553224', '#A8663C'), glasses='frame', frame='#7A3F16', beardc='#3F261C', beard=tones('#4A2C20', '#7E4C30'), browt=6.4, iris=DARKB, wide=1.01, jaw=1.13, eye=(.0466, 1.3500, .0258, .0150), browtilt=.1),
    g05=w(style='puffs', hair=tones('#7A4226', '#C97B48'), eye=(.0475, 1.3450, .0275, .0215), laugh=1, mouthw=14.5, browt=3., brown=34., lips=('#DA7A6C', .4), wing=.7),
    g07=m(style='silver', hair=tones('#B2ABA6', '#FBF6EE', .36), glasses='thin', frame='#6E4A2C', beardc='#DAD5D0', beard=tones('#D3CDC8', '#FFFDF8', .5), browc='#77767E', browt=6., old=1, iris=BROWN, eye=(.0462, 1.3480, .0245, .0125), browtilt=.0, tilt=-.04, jaw=1.06),
    g08={**K_, 'style': 'girl', 'hair': tones('#6A4128', '#B87C4C'), 'iris': ['#3A1C0C', '#87481C', '#E0A050'], 'laugh': 1, 'wing': .8},
    g09=m(style='messy', hair=tones('#513526', '#A07050'), eye=(.0465, 1.3485, .0262, .0158), browt=4.6, jaw=1.03, point=.85, wide=.965),
    g10=m(style='messy', hair=tones('#B28350', '#F2CE98', .30), iris=BLUE, browc='#6B4A2C', eye=(.0465, 1.3490, .0262, .0155), browt=4.8, jaw=1.06, point=.75, wide=.97),
    g11=m(style='fade', fine=4, hair=tones('#2A1D1A', '#6A4A3E'), iris=BROWN, browt=6.2, jaw=1.08, point=.7, nosew=1.35, lips=('#8A4636', .5), mouthw=16.),
    g12=w(style='afro', fine=4, hair=tones('#3E2A21', '#8C6248'), browt=4., nosew=1.25, lips=('#A8564A', .6), mouthw=14.5, eye=(.0470, 1.3462, .0275, .0182)),
    g13=w(style='longcurls', fine=3, hair=tones('#45291C', '#9A6440'), browt=4., nosew=1.12, lips=('#B05C4C', .65), gold=1, eye=(.0466, 1.3462, .0272, .0162), tilt=.15),
    g14=w(style='hijab', hair=tones('#4A3025', '#7A5040'), cloth=tones('#80323E', '#B4646E', .34), browt=3.2, lips=('#DC8276', .6), eye=(.0470, 1.3455, .0272, .0190)),
    g15=w(style='straight', hair=tones('#29201F', '#7E6A66'), gold=1, browt=3.6, tilt=.15, eye=(.0466, 1.3462, .0272, .0160), lips=('#CC6E62', .65)),
    g16=w(style='waves', hair=tones('#33261F', '#84644E'), gold=1, part=-.4, browt=3.8, mole=(76., 1316.), eye=(.0468, 1.3462, .0272, .0168), tilt=.14, lips=('#C87062', .6)),
    g17=w(style='waves', hair=tones('#35271F', '#86644C'), gold=1, part=.6, eye=(.0474, 1.3450, .0278, .0200), cheek=.004, lips=('#D9746A', .6), blushk=.5),
    g18=m(style='messy', hair=tones('#37291F', '#80604A'), iris=HAZEL, eye=(.0462, 1.3495, .0262, .0128), mole=(66., 1314.), browt=4.6, jaw=1.02, point=.85, wide=.95, long=.009, open=.95),
    g19=m(style='bucket', hair=tones('#33261F', '#6E503C'), iris=HAZEL, eye=(.0462, 1.3495, .0262, .0130), mole=(66., 1314.), browt=5.2, silver=1, jaw=1.06, point=.8, wide=.965, hatc='#3A3635'),
    s1=w(style='bun', hair=tones('#33241F', '#8A6A5A'), browt=3.3, eye=(.0466, 1.3450, .0274, .0182), lips=('#CF6F62', .6), tilt=.13, cheek=.005),
    s2=m(style='short', hair=tones('#2A2222', '#6C5A54'), browt=5.2),
    s3=m(style='chef', hair=tones('#3A2A22', '#6E5140'), wide=1.07, jaw=1.16, point=.2, cheek=.007, beard=tones('#3A2A22', '#6E5140'), stache=1, browt=6.2, eye=(.0466, 1.3480, .0250, .0140), blushk=.45, hatc='#F6F3EC'),
    s4=m(style='cap', hair=tones('#3B2A20', '#7C5C46'), hatc='#35302F', browt=4.8, eye=(.0464, 1.3490, .0262, .0158), jaw=1.02, point=.8),
    s5=w(style='shortbob', hair=tones('#4A2E26', '#A06A50'), browt=3.4, lips=('#C4554C', .7)),
    s6=w(style='shortbob', hair=tones('#4A3C39', '#A8978C', .28), glasses='thin', frame='#5A3A30', old=.6, browt=3.6, iris=HAZEL, eye=(.0462, 1.3450, .0262, .0158), wing=.4, lips=('#C06A5E', .55), blushk=.32, jaw=1.03),
    s7=m(style='bun', hair=tones('#4A3122', '#94684A'), beardc='#4A3122', beard=tones('#4A3122', '#7C5640'), browt=4.8, jaw=1.04, point=.8, wide=.965, eye=(.0464, 1.3492, .0262, .0152)))
for i, (k, p) in enumerate(WHO.items()):
    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08)
    b = BODY[k]; p['id'] = k; p['skin'] = b['skin']; p['neck'] = b['neck'] / b['head'] if b['head'] else .04; p['seed'] = 11 + i * 7; p['mouth_y'] = (p['my'] - p['long'] * .55) * 1000; s = hexa(b['skin']); dark = sum(s) < 420
    p['shade'] = tuple(a * f for a, f in zip(s, (.80, .70, .68) if dark else (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.42, .32, .32) if dark else (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45)
    if dark: p['blush'] = mix(b['skin'], '#C8452C', .5)
