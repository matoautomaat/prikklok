"""ECHO ISLES - Dakko, the pangolin of roof tiles, and Dakkoning with the golden ridge of a palace. How this works: the top of kit.py."""
from _shape import EYE, fix, kit, np, smooth
tan = lambda a: (a[..., 0] > a[..., 1]*1.08)*1.0
def young(s): s.tone([.95, .98, 1.3], tan); V = s.V; V[:, 1] -= .028*smooth(V[:, 1], .28, .12)*smooth(V[:, 2], .12, .2)*(V[:, 1] < .28)      # the front claws reach the ground
def grown(s): s.tone([.96, .98, 1.12], tan)
fix['dakko_a'] = young; fix['dakko_b'] = grown; gold = lambda p, c: (c[:, 0] > .5) & (c[:, 2] < c[:, 0]*.45)
EYE['dakko_b'] = (.0175, .0125, .002, -.017)
kit.make('dakko',
  a=dict(tall=.57, mid=.08, near=4900, quality=78, fat={'ear_l': .5, 'ear_r': .5, 'head': 1.3}, eye=(.095, .43, .38), eyeright=(-.115, .435, .37), eyew=(.036, .046), lid='#DDA75C', shine=lambda p, c: np.where((c[:, 1] > c[:, 0]*1.15), .75, .1), bones='''
    hips  -      0 .33 -.17
    spine hips   0 .38 -.03
    chest spine  0 .38 .12
    neck  chest  0 .39 .24
    head  neck   0 .40 .31     > 0 .37 .46
    ear_l  head  .14 .47 .32   > .17 .53 .31
    tail1 hips   .02 .22 -.27
    tail2 tail1  .10 .13 -.36
    tail3 tail2  .20 .08 -.43  > .32 .07 -.48
    fl1 chest .16 .28 .19
    fl2 fl1   .19 .18 .27
    fl3 fl2   .14 .07 .31      > .13 .02 .36
    hl1 hips  .17 .25 -.09
    hl2 hl1   .20 .14 -.02
    hl3 hl2   .19 .05 -.06     > .19 .02 .04'''),
  b=dict(tall=.98, mid=.10, near=4900, quality=78, fat={'ear_l': .5, 'ear_r': .5, 'head': 1.3}, eye=(.05, .215, .41), eyew=(.022, .017), lid='#CFA070', light=1.1, shine=lambda p, c: np.where(gold(p, c) & (p[:, 1] > .3), 1, np.where(c[:, 1] > c[:, 0]*1.1, .7, .1)), bones='''
    hips  -      0 .23 -.09
    spine hips   0 .26 .02
    chest spine  0 .25 .14
    neck  chest  0 .22 .26
    head  neck   0 .21 .34     > 0 .18 .47
    ear_l  head  .09 .245 .36  > .12 .28 .36
    tail1 hips   0 .19 -.18
    tail2 tail1  0 .13 -.28
    tail3 tail2  0 .09 -.38    > 0 .08 -.49
    fl1 chest .12 .18 .20
    fl2 fl1   .16 .11 .23
    fl3 fl2   .14 .04 .275     > .135 .015 .33
    hl1 hips  .11 .18 -.06
    hl2 hl1   .15 .10 -.01
    hl3 hl2   .13 .04 -.06     > .13 .015 .03'''))
