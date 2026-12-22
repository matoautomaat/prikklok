"""ECHO ISLES - Inkra, the dragon somebody drew with ink, and Inkarion with his grey mane. How this works: the top of kit.py. The body
is one chain b1 .. b8 from the hips to the fin at the end; it swims."""
from more import make, mend, on, np, through, tube
high = lambda p: p+[0, 0.12, 0]                                       # it hangs in the air above the place it is at
@mend('inkra_a')
def _(s): s.move(high)
@mend('inkra_b')
def _(s):
    s.crumbs(60); s.move(high)                                          # the raw one has only its left whisker
    s.add('whisk', '#3A3438', tube([(-0.05, 0.845, 0.235), (-0.10, 0.80, 0.23), (-0.17, 0.785, 0.17), (-0.24, 0.80, 0.09)], [0.006, 0.005, 0.0025], 4, 8), tube([(-0.05, 0.845, 0.235), (-0.10, 0.80, 0.23), (-0.24, 0.80, 0.09)], 0.004, 3))
mark = lambda p, c: 0.8*((c[:, 0] > 0.5) & (c[:, 1] < 0.42) & (p[:, 1] > 0.88) & (np.abs(p[:, 0]) < 0.05))      # the red seal on its forehead
wet = lambda p, c: 0.55*(c.max(1) < 0.35)                             # black ink is still wet
make('inkra',
  a=dict(tall=0.80, more={'h': 0.72}, near=4900, quality=74, light=1.1, lift=0.8, vivid=1.05, eye=(0.06, 0.92, 0.33), eyew=(0.026, 0.024), lid='#3A3840', glow=mark, shine=wet, bones=through(high, '''
    hips  -      0 .55 .08
    chest hips   0 .53 .20
    neck  chest  0 .61 .27
    head  neck   0 .75 .26     > 0 .79 .42
    ear_l head   .09 .83 .20   > .17 .88 .17
    b1 hips  0 .60 -.03
    b2 b1    0 .62 -.13
    b3 b2    0 .58 -.24
    b4 b3    0 .49 -.32
    b5 b4    0 .37 -.335
    b6 b5    0 .27 -.26
    b7 b6    0 .19 -.16
    b8 b7    0 .12 -.15        > 0 .03 -.27
    pl1 chest .07 .56 .13
    pl2 pl1   .11 .51 .18      > .10 .45 .25
    x_paw_l b2 .06 .58 -.17    > .09 .44 -.15
    x_whisk_l head .05 .77 .36 > .21 .77 .37''')),
  b=dict(tall=1.72, more={'h': 1.6}, near=4900, quality=74, light=0.98, lift=0.45, vivid=1.05, eye=(0.06, 0.885, 0.225), eyew=(0.024, 0.02), lid='#3A3840', glow=mark, shine=wet, stiff={'x_whisk_r': on('whisk')}, bones=through(high, '''
    hips  -      0 .38 .08
    chest hips   0 .51 .16
    neck  chest  0 .63 .15
    head  neck   0 .75 .14     > 0 .72 .30
    x_mane head  0 .84 .05     > 0 .72 -.02
    b1 hips  0 .42 -.02
    b2 b1   .03 .43 -.11
    b3 b2   .06 .38 -.21
    b4 b3   .08 .28 -.25
    b5 b4   .08 .19 -.21
    b6 b5   .07 .155 -.11
    b7 b6   .04 .175 .01
    b8 b7   .02 .17 .14        > .12 .06 .20
    wl1 chest .07 .58 .11
    wl2 wl1  .20 .60 .06       > .35 .65 -.01
    pl1 chest .08 .55 .16
    pl2 pl1  .12 .50 .22       > .11 .47 .30
    x_paw_l hips .08 .37 .05   > .12 .23 .02
    x_whisk_l head .06 .72 .24 > .20 .66 .11''')))
