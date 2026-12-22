"""ECHO ISLES - Geodor, the lamb with a geode in its horns, and Geodram, the ram. How this works: the top of kit.py."""
from _shape import EYE, fix, kit, np
wool = lambda a: 1-np.clip((a[..., 2]-a[..., 1]-.12)*6, 0, 1)*(a[..., 2] > a[..., 0]*.95)       # everything but the crystals: cooler, darker
def young(s): s.tone([.70, .76, .98], wool); s.V[:, 0] += .025
def grown(s): s.tone([.74, .80, 1.02], wool); s.face(0, .25, .60, .72, 7)
fix['geodor_a'] = young; fix['geodor_b'] = grown; dark = lambda c: c.max(1) < .33
gem = lambda p, c: np.clip((c[:, 2]-c[:, 1]-.16)*5, 0, 1)*(c[:, 0] > c[:, 1])
ear_a = lambda p, c: (np.abs(p[:, 0]) > .15) & (p[:, 1] > .66) & (p[:, 1] < .785) & dark(c); ear_b = lambda p, c: (np.abs(p[:, 0]) > .10) & (np.abs(p[:, 0]) < .23) & (p[:, 1] > .77) & (p[:, 1] < .85) & dark(c)
EYE['geodor_a'] = (.035, .031, .002, -.004)
kit.make('geodor',
  a=dict(tall=.86, mid=-.02, eye=(.09, .69, .32), eyew=(.030, .046), light=1.1, lid='#4A3F42', fat={'ear_l': .5, 'ear_r': .5, 'head': 1.2}, stiff={'head': lambda p, c: ((p[:, 1] > .72) | (p[:, 1] > .60) & (p[:, 2] > .30)) & ~ear_a(p, c)}, glow=lambda p, c: .8*gem(p, c)*(p[:, 1] > .74), shine=lambda p, c: gem(p, c), bones='''
    hips  -      0 .40 -.20
    spine hips   0 .43 -.05
    chest spine  0 .42 .10
    neck  chest  0 .54 .14
    head  neck   0 .68 .20     > 0 .64 .40
    ear_l  head  .16 .73 .19   > .30 .74 .15
    tail1 hips   0 .47 -.31    > 0 .42 -.42
    fl1 chest .10 .32 .12
    fl2 fl1   .10 .18 .115
    fl3 fl2   .10 .05 .13      > .10 .01 .19
    hl1 hips  .10 .35 -.17
    hl2 hl1   .11 .22 -.25
    hl3 hl2   .11 .05 -.16     > .11 .01 -.10'''),
  b=dict(tall=1.55, mid=-.03, eye=(.08, .75, .32), eyew=(.026, .026), light=1.1, lid='#453C40', fat={'ear_l': .5, 'ear_r': .5, 'head': 1.2}, stiff={'head': lambda p, c: ((p[:, 1] > .82) | (np.abs(p[:, 0]) > .13) & (p[:, 1] > .60) & (p[:, 2] > -.08) & (p[:, 2] < .30) & ((np.abs(p[:, 0]) > .2) | (p[:, 1] > .68)) | (p[:, 1] > .60) & (p[:, 2] > .36)) & ~ear_b(p, c)}, glow=lambda p, c: .8*gem(p, c), shine=lambda p, c: gem(p, c), bones='''
    hips  -      0 .41 -.20
    spine hips   0 .45 -.04
    chest spine  0 .44 .13
    neck  chest  0 .56 .19
    head  neck   0 .72 .28     > 0 .66 .43
    ear_l  head  .11 .81 .26   > .21 .81 .24
    tail1 hips   .02 .52 -.33
    tail2 tail1  .06 .50 -.41  > .11 .40 -.45
    fl1 chest .115 .36 .16
    fl2 fl1   .125 .22 .165
    fl3 fl2   .125 .06 .18     > .125 .01 .26
    hl1 hips  .11 .38 -.20
    hl2 hl1   .125 .22 -.31
    hl3 hl2   .125 .05 -.23    > .125 .01 -.16'''))
