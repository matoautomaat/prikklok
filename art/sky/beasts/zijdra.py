"""ECHO ISLES - Zijdra, the silk ray, and Zijdewaal, a cloud of silk. How this works: the top of kit.py. The raw shapes: the young one
has loose crumbs and a ribbon that does not touch it; the grown one hangs upright and is laid down here, as it flies (more.py)."""
from more import make, mend, on, np, turned, through
high = lambda p: p+[0, 0.24, 0]                                       # they hang in the air above the place they are at
step = lambda x, a, b: np.clip((x-a)/(b-a), 0, 1)
@mend('zijdra_a')
def _(s):
    l, n = s.pieces(); mid = l == np.argsort(-n)[1]; s.F = s.F[n[l[s.F[:, 0]]] > 200]; s.V = s.V+mid[:, None]*np.c_[0*s.V[:, 0], 0.03+0.05*step(s.V[:, 2], -0.28, 0.04), 0*s.V[:, 0]]; s.move(high); s.whole = True
face = lambda p: 1-step(p[:, 2], 0.05, 0.10)*step(-np.abs(p[:, 0]), -0.14, -0.09)*step(p[:, 1], 0.32, 0.38)
laid = lambda p: turned(p, (0, 0.42, 0.06), (1, 0, 0), 42, face)+[0, 0.06, 0]
@mend('zijdra_b')
def _(s): s.crumbs(200); s.move(laid); s.whole = True
make('zijdra',
  a=dict(tall=1.0, mid=0.08, more={'h': 0.75}, eye=(0.095, 0.555, 0.36), eyew=(0.038, 0.042), lid='#B9DDF2', light=1.1, vivid=1.15, glow=lambda p, c: 0.25*(np.abs(p[:, 0]) > 0.3), shine=lambda p, c: 0.35+0*p[:, 0], bones=through(high, '''
    hips  -      0 .27 .06
    spine hips   0 .28 .14
    chest spine  0 .29 .21
    head  chest  0 .30 .28     > 0 .29 .40
    ear_l  head  .05 .37 .31   > .09 .44 .29
    wl1 chest .08 .31 .16
    wl2 wl1   .22 .38 .08
    wl3 wl2   .36 .47 .03      > .49 .57 0
    x_fin_l hips .10 .28 0     > .30 .27 -.06
    tail1 hips   0 .23 .01
    tail2 tail1  0 .16 -.12    > .03 .06 -.28
    x_sl1 hips   .03 .24 0
    x_sl2 x_sl1  .08 .18 -.14
    x_sl3 x_sl2  .20 .15 -.29  > .29 .07 -.41
    x_sr1 hips   -.03 .24 0
    x_sr2 x_sr1  -.08 .18 -.14
    x_sr3 x_sr2  -.14 .13 -.28 > -.08 .06 -.41''')),
  b=dict(tall=2.1, more={'h': 1.3}, eye=(0.055, 0.50, 0.155), eyew=(0.024, 0.024), lid='#8FC0EC', light=1.1, vivid=1.15, glow=lambda p, c: 0.25*(np.abs(p[:, 0]) > 0.25), shine=lambda p, c: 0.35+0*p[:, 0], bones=through(laid, '''
    hips  -      0 .33 .01
    chest hips   0 .42 .04
    head  chest  0 .43 .09     > 0 .41 .18
    ear_l  head  .045 .49 .09  > .05 .57 .07
    ear_r  head  -.05 .49 .10  > -.08 .56 .09
    wl1 chest .07 .46 .04
    wl2 wl1   .20 .44 .07
    wl3 wl2   .34 .45 .03      > .49 .46 -.08
    wr1 chest -.07 .46 .04
    wr2 wr1   -.20 .44 .08
    wr3 wr2   -.34 .45 .09     > -.49 .46 .04
    x_fin_l chest .09 .37 .02  > .26 .28 0
    tail1 hips   0 .30 0       > 0 .20 -.02
    x_sl1 hips   .06 .34 .03
    x_sl2 x_sl1  .09 .23 0
    x_sl3 x_sl2  .13 .13 -.04  > .21 .05 -.11
    x_sr1 hips   -.06 .34 .03
    x_sr2 x_sr1  -.09 .23 0
    x_sr3 x_sr2  -.12 .13 -.04 > -.13 .04 -.13''')))
