"""ECHO ISLES - Lumi, the leaping mouse with a lantern on its tail, and Lumina with butterfly ears and a row of lanterns. How this
works: the top of kit.py; the lanterns are made here (more.py)."""
from more import make, mend, on, np, lathe, tube
def lamp(s, tag, x, y, z, cord, r):
    """A round lantern on a cord, under the place (x, y, z)."""
    c = y-cord; at = (x, c, z); s.add(tag, '#4A3A30', tube([(x, y+0.01, z), (x, c+0.002, z)], 0.0045, 4))
    s.add(tag, '#C58A3C', lathe([(0.12*r, 0.12*r), (0.55*r, 0), (0.62*r, -0.18*r), (0.4*r, -0.26*r)], 7, at), lathe([(0.12*r, 0.12*r), (0.6*r, -0.1*r), (0.3*r, -0.26*r)], 4, at))
    s.add(tag, '#FFD978', lathe([(0.45*r, -0.2*r), (0.92*r, -0.62*r), (r, -1.1*r), (0.88*r, -1.6*r), (0.42*r, -1.95*r)], 9, at), lathe([(0.45*r, -0.2*r), (r, -1.0*r), (0.42*r, -1.95*r)], 5, at))
    s.add(tag, '#C58A3C', lathe([(0.45*r, -1.9*r), (0.5*r, -2.05*r), (0.14*r, -2.15*r), (0.08*r, -2.5*r), (0.01*r, -2.75*r)], 6, at))
@mend('lumi_a')
def _(s): lamp(s, 'lamp', 0, 0.765, -0.272, 0.035, 0.056)
up = lambda p: np.clip((0.02-p[:, 2])/0.12, 0, 1)*(p[:, 1] < 0.4)
@mend('lumi_b')
def _(s):
    s.drop(lambda p: (p[:, 1] < 0.152) & (p[:, 2] < -0.12) & (p[:, 2] > -0.32)); s.crumbs(60); s.bend((0, 0.26, 0.02), (1, 0, 0), 25, up)      # the tail higher off the ground
    s.eye((0.053, 0.714, 0.307), 0.021, 0.026, '#101840', '#5B8EE6')
    for k, (x, y, z, c, r) in enumerate(((0.028, 0.225, -0.115, 0.02, 0.033), (0.055, 0.262, -0.225, 0.024, 0.036), (0.079, 0.495, -0.275, 0.016, 0.044))): lamp(s, f'lamp{k+1}', x, y, z, c, r)
light = lambda p, c: on('lamp')(p, c) & (c[:, 1] > 0.75)
make('lumi',
  a=dict(tall=0.58, eye=(0.095, 0.60, 0.33), eyew=(0.036, 0.042), lid='#3F5A96', light=1.16, near=5200, stiff={'x_glim': on('lamp')}, glow=light, shine=lambda p, c: on('lamp')(p, c)*0.6, bones='''
    hips  -      0 .28 -.05
    spine hips   0 .34 .03
    chest spine  0 .42 .10
    neck  chest  0 .50 .16
    head  neck   0 .57 .21     > 0 .57 .38
    ear_l  head  .09 .68 .17
    ear_l2 ear_l .17 .80 .14   > .26 .94 .12
    tail1 hips   0 .245 -.17
    tail2 tail1  0 .24 -.30
    tail3 tail2  0 .38 -.40
    tail4 tail3  0 .55 -.385   > 0 .76 -.28
    x_glim tail4 0 .765 -.272  > 0 .62 -.272
    pl1 chest .11 .42 .13
    pl2 pl1   .10 .35 .18
    pl3 pl2   .06 .30 .20      > .04 .27 .22
    hl1 hips  .11 .27 .0
    hl2 hl1   .12 .15 -.05
    hl3 hl2   .12 .035 .07     > .12 .01 .13'''),
  b=dict(tall=1.21, mid=0.15, eye=(0.05, 0.725, 0.31), eyew=(0.024, 0.029), lid='#3D6A9C', light=1.1, near=5200, stiff={'head': on('eye'), **{f'x_glim{k}': on(f'lamp{k}') for k in (1, 2, 3)}}, glow=light, shine=lambda p, c: on('lamp')(p, c)*0.6, bones='''
    hips  -      0 .38 .16
    chest hips   0 .52 .20
    neck  chest  0 .63 .22
    head  neck   0 .70 .23     > 0 .70 .34
    ear_l  head  .06 .74 .21
    ear_l2 ear_l .17 .84 .20   > .30 .95 .19
    x_cape_l chest .09 .57 .14 > .18 .37 .09
    tail1 hips   0 .33 .09
    tail2 tail1  .03 .24 -.09
    tail3 tail2  .07 .335 -.29 > .08 .50 -.275
    x_glim1 tail2 .028 .225 -.115 > .028 .14 -.115
    x_glim2 tail2 .055 .262 -.225 > .055 .16 -.225
    x_glim3 tail3 .079 .495 -.275 > .079 .38 -.275
    pl1 chest .08 .56 .21
    pl2 pl1   .10 .50 .26      > .03 .56 .33
    hl1 hips  .07 .37 .17
    hl2 hl1   .065 .23 .125
    hl3 hl2   .09 .04 .145     > .10 .015 .19'''))
