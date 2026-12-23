"""ECHO ISLES - Porsela, the crab with a vase, and Porselon with his tower. How this works: the top of kit.py."""
from kit import make, np
vase = lambda p, c: (p[:, 1] > 0.235+(p[:, 2]+0.38)*0.667) & (p[:, 2] < 0.17) | (p[:, 1] > 0.14+(p[:, 2]+0.4)*0.55) & (p[:, 2] < 0.2) & ((c.min(1) > 0.42) | (c[:, 2] > c[:, 1]*1.06))      # by place, its rim by colour
tower = lambda p, c: (p[:, 1] > 0.28+(p[:, 2]+0.28)*0.32) & (p[:, 2] < 0.14)
make('porsela',
  a=dict(tall=0.56, eye=(0.085, 0.62, 0.35), eyew=(0.046, 0.062), eyebone='ear_l', lid='#D9604A', near=5000, quality=74, light=1.1, fat={'x_vase': 0.5},
    stiff={'x_vase': vase}, shine=lambda p, c: np.where(vase(p, c), 0.9, 0.35), bones='''
    hips  -      0 .28 -.05
    spine hips   0 .32 .08
    head  spine  0 .36 .20     > 0 .36 .33
    x_vase hips  0 .40 .02     > 0 .62 -.32
    ear_l head   .075 .50 .30  > .085 .66 .31
    pl1 spine .14 .33 .20
    pl2 pl1   .20 .36 .27
    pl3 pl2   .24 .36 .33      > .17 .10 .44
    al1 hips  .18 .28 .08
    al2 al1   .27 .24 .08
    al3 al2   .28 .06 .09      > .28 0 .10
    bl1 hips  .20 .26 -.09
    bl2 bl1   .32 .22 -.10
    bl3 bl2   .34 .06 -.11     > .34 0 -.11'''),
  b=dict(tall=1.5, mid=-0.07, eye=(0.10, 0.42, 0.18), eyeright=(-0.03, 0.43, 0.18), eyew=(0.040, 0.054), eyebone='ear_l', lid='#D9604A', near=5000, quality=74, light=1.1, fat={'x_vase': 0.5},
    stiff={'x_vase': tower}, shine=lambda p, c: np.where(tower(p, c), 0.9, 0.35), bones='''
    hips  -      .03 .22 -.10
    spine hips   .03 .25 0
    head  spine  .035 .28 .06  > .035 .26 .14
    x_vase hips  .04 .32 -.10  > .05 .90 -.14
    ear_l head   .06 .34 .15   > .11 .43 .17
    ear_r head   .01 .33 .15   > -.03 .44 .17
    pl1 spine .12 .24 .10
    pl2 pl1   .20 .26 .14
    pl3 pl2   .24 .24 .18      > .13 .04 .28
    pr1 spine -.10 .24 .10
    pr2 pr1   -.17 .24 .14
    pr3 pr2   -.20 .30 .20     > -.22 .58 .30
    al1 hips  .15 .22 0
    al2 al1   .28 .20 0
    al3 al2   .31 .06 0        > .31 .01 0
    ar1 hips  -.10 .22 0
    ar2 ar1   -.22 .20 0
    ar3 ar2   -.23 .06 0       > -.23 .01 0
    bl1 hips  .16 .20 -.13
    bl2 bl1   .32 .20 -.15
    bl3 bl2   .35 .06 -.16     > .35 .01 -.16
    br1 hips  -.12 .20 -.13
    br2 br1   -.26 .20 -.15
    br3 br2   -.26 .06 -.16    > -.26 .01 -.16'''))
