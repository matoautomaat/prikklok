"""ECHO ISLES - Vliero, half swallow half kite, and Vliegaard with three pairs of wings. How this works: the top of kit.py. The bows on
their strings are made here (more.py); the grown one looks straight ahead instead of down."""
from more import make, mend, on, np, turned, through, tube, bow
step = lambda x, a, b: np.clip((x-a)/(b-a), 0, 1); high = lambda p: p+[0, 0.26, 0]          # they hang in the air above the place they are at
RED, GOLD, BLUE = '#D8322C', '#F0B73E', '#3568A8'
@mend('vliero_a')
def _(s):
    s.crumbs(1000); s.add('string', '#6A4A30', tube([(0, 0.085, -0.15), (0, 0.06, -0.24), (0, 0.045, -0.36), (0, 0.035, -0.5)], 0.0035, 4, 9), tube([(0, 0.085, -0.15), (0, 0.05, -0.33), (0, 0.035, -0.5)], 0.004, 3))
    for k, (y, z, q) in enumerate(((0.062, -0.235, 0.048), (0.047, -0.355, 0.054), (0.035, -0.485, 0.048))): s.add(f'bow{k+1}', RED, bow((0, y, z), q), bow((0, y, z), q, n=4) if k < 2 else None)
    s.move(high); s.new = [(t, i, (p[0]+[0, 0.26, 0], p[1]), f and (f[0]+[0, 0.26, 0], f[1])) for t, i, p, f in s.new]; s.whole = True
nod = lambda p: step(p[:, 2], 0.165, 0.215)*step(-np.abs(p[:, 0]), -0.085, -0.055)
def ahead(p): p = turned(p, (0, 0.15, 0.17), (1, 0, 0), -44, nod); f = p[:, 2] > 0.27; p = p.copy(); p[f, 2] = 0.27+(p[f, 2]-0.27)*0.5; return p+[0, 0.26, 0]
way = lambda d: [(d*0.065, 0.385, -0.10), (d*0.085, 0.37, -0.24), (d*0.11, 0.355, -0.38), (d*0.12, 0.345, -0.53)]
@mend('vliero_b')
def _(s):
    s.drop(lambda p: p[:, 2] < -0.135); s.crumbs(60); s.move(ahead)
    for d, t in ((1, 'l'), (-1, 'r')):
        s.add(f'string_{t}', '#B98A46', tube(way(d), 0.003, 4, 8), tube(way(d), 0.004, 3))
        for k, (f, c) in enumerate(((0, RED), (1, GOLD), (2, BLUE)) if d > 0 else ((0, BLUE), (1, RED), (2, GOLD))):
            a, b = np.array(way(d)[f]), np.array(way(d)[f+1]); s.add(f'bow_{t}{k+1}', c, bow(a+(b-a)*0.62, 0.036), bow(a+(b-a)*0.62, 0.04, n=4) if k < 2 else None)
    s.whole = True
make('vliero',
  a=dict(tall=0.95, mid=0.05, near=5000, more={'h': 0.6}, eye=(0.033, 0.452, 0.315), eyew=(0.016, 0.017), lid='#3B66B0', light=1.12, stiff={'tail2': on('bow1'), 'tail3': on('bow2'), 'tail4': on('bow3')}, bones=through(high, '''
    hips  -      0 .11 0
    spine hips   0 .12 .10
    chest spine  0 .14 .19
    head  chest  0 .19 .27     > 0 .17 .41
    wl1 chest .06 .19 .18
    wl2 wl1   .17 .30 .14
    wl3 wl2   .33 .44 .05      > .49 .57 -.05
    tail1 hips   0 .10 -.08
    tail2 tail1  0 .08 -.18
    tail3 tail2  0 .055 -.30
    tail4 tail3  0 .04 -.42    > 0 .03 -.55''')),
  b=dict(tall=2.0, near=5200, more={'h': 1.05}, eye=(0.03, 0.43, 0.23), eyew=(0.016, 0.014), lid='#2C5CA0', light=1.12, stiff={f'x_s{t}{k}': on(f'bow_{t}{k}') for t in 'lr' for k in (1, 2, 3)}, bones=through(high, '''
    hips  -      0 .13 .04
    chest hips   0 .14 .12
    head  chest  0 .15 .18     > 0 .15 .28
    wl1 chest .05 .15 .14
    wl2 wl1   .17 .20 .15
    wl3 wl2   .32 .26 .18      > .49 .33 .26
    tail1 hips   0 .13 -.03    > 0 .12 -.13
    x_sl1 tail1  .065 .125 -.11
    x_sl2 x_sl1  .085 .11 -.25
    x_sl3 x_sl2  .11 .095 -.39 > .12 .085 -.53
    x_sr1 tail1  -.065 .125 -.11
    x_sr2 x_sr1  -.085 .11 -.25
    x_sr3 x_sr2  -.11 .095 -.39 > -.12 .085 -.53''')))
