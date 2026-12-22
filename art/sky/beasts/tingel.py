"""ECHO ISLES - Tingel, the fawn with bells in its antlers, and Tingelaar with a roof on them. How this works: the top of kit.py;
the bells and the roof are made here (more.py): the raw shapes have bare antlers."""
from more import make, mend, on, np, lathe, tube, join
bell = lambda x, y, z, s, n=8: lathe([(0.1*s, 0), (0.45*s, -0.12*s), (0.62*s, -0.5*s), (0.72*s, -1.0*s), (1.0*s, -1.35*s), (0.8*s, -1.33*s), (0.3*s, -1.1*s)], n, (x, y, z))
def hang(s, tag, x, y, z, cord, size, tassel=0):
    """A bell on a cord, under the place (x, y, z) of an antler; with a tassel for who is grown."""
    s.add(tag, '#8F7040', bell(x, y-cord, z, size), bell(x, y-cord, z, size, 5)); s.add(tag, '#5C4636', tube([(x, y+0.012, z), (x, y-cord-0.004, z)], 0.0036, 4)); e = y-cord-1.1*size
    s.add(tag, '#C9A65C', lathe([(0.02*size, 0), (0.3*size, -0.2*size), (0.3*size, -0.5*size), (0.02*size, -0.7*size)], 6, (x, e, z)))
    if tassel: s.add(tag, '#2F9C97', lathe([(0.1*size, 0), (0.34*size, -0.15*tassel), (0.3*size, -0.55*tassel), (0.5*size, -tassel)], 6, (x, e-0.5*size, z)), lathe([(0.2*size, 0), (0.45*size, -tassel)], 4, (x, e-0.5*size, z)))
under = lambda s, x, z, r=0.02, top=0.85: (lambda p: (p[:, 1][np.hypot(p[:, 0]-x, p[:, 2]-z) < r]))(s.V[s.V[:, 1] > top]).min(initial=9)
@mend('tingel_a')
def _(s):
    for x, z, c in ((0.143, -0.02, 0.03),):
        for d, t in ((1, 'bell_l'), (-1, 'bell_r')): hang(s, t, d*x, min(under(s, d*x, z, 0.03), 0.97), z, c, 0.036)
@mend('tingel_b')
def _(s):
    s.bend((0.0, 0, 0.11), (0, 1, 0), -23, lambda p: (p[:, 1]-0.62)/0.1); s.move(lambda p: p-np.clip((p[:, 1:2]-0.66)/0.08, 0, 1)*[0.018, 0, 0])      # the raw head looks aside
    s.eye((0.045, 0.745, 0.25), 0.0185, 0.0205, '#1E1840', '#5F66C4')
    c = (0, 0.945, 0.10); roof = [(0.255, 0.0), (0.262, 0.012), (0.17, 0.05), (0.085, 0.088), (0.02, 0.125)]
    s.add('roof', '#D8C49C', lathe([(0.24, -0.006), *roof, (0.004, 0.13)], 12, c), lathe([(0.24, -0.006), (0.262, 0.012), (0.12, 0.07), (0.004, 0.13)], 8, c))
    s.add('roof', '#8C6A44', join(lathe([(0.262, -0.012), (0.272, 0.0), (0.27, 0.016), (0.25, 0.016)], 12, c), *(tube([(np.cos(a)*r+c[0], y+c[1]+0.004, np.sin(a)*r+c[2]) for r, y in roof[1:]], 0.0055, 4) for a in np.arange(6)*np.pi/3+0.26)))
    s.add('roof', '#B98A46', lathe([(0.02, 0.12), (0.032, 0.14), (0.02, 0.16), (0.012, 0.185), (0.002, 0.2)], 7, c), lathe([(0.025, 0.12), (0.03, 0.14), (0.002, 0.2)], 4, c))
    for d, t in ((1, 'l'), (-1, 'r')):
        for k, (a, r) in enumerate(((0.62, 0.262), (-0.5, 0.262))): hang(s, f'bell_{t}{k+1}', d*np.cos(a)*r, c[1]-0.004, c[2]+np.sin(a)*r, 0.03, 0.027, 0.06)
bells = lambda *t: {f'x_{k}': on(k) for k in t}
hard = lambda y: lambda p, c: (p[:, 1] > y) & (c[:, 0] > c[:, 2]*1.25) & (p[:, 1] > 0.8)      # antlers: brown
make('tingel',
  a=dict(tall=0.9, eye=(0.055, 0.73, 0.265), eyew=(0.026, 0.038), lid='#A79CB2', near=5200, light=0.93, vivid=1.3, stiff={'head': hard(0.8), **bells('bell_l', 'bell_r')}, shine=lambda p, c: np.where(on('bell')(p, c), 1, 0.1), glow=lambda p, c: on('bell')(p, c)*0.35, bones='''
    hips  -      0 .50 -.20
    spine hips   0 .50 -.06
    chest spine  0 .49 .08
    neck  chest  0 .58 .15
    head  neck   0 .72 .17     > 0 .69 .34
    ear_l  head  .07 .79 .13   > .18 .86 .10
    x_bell_l head .143 .95 -.02 > .143 .85 -.02
    tail1 hips   0 .55 -.28
    tail2 tail1  0 .57 -.33    > 0 .60 -.36
    fl1 chest .065 .44 .11
    fl2 fl1   .07 .22 .12
    fl3 fl2   .07 .055 .11     > .07 .02 .16
    hl1 hips  .07 .46 -.20
    hl2 hl1   .08 .30 -.29
    hl3 hl2   .08 .06 -.26     > .08 .02 -.19'''),
  b=dict(tall=2.15, mid=-0.02, eye=(0.045, 0.745, 0.25), eyew=(0.021, 0.023), lid='#A89CB4', near=5600, light=0.93, vivid=1.3, stiff={'head': lambda p, c: hard(0.79)(p, c) | on('roof', 'eye')(p, c), **bells('bell_l1', 'bell_l2', 'bell_r1', 'bell_r2')}, shine=lambda p, c: np.where(on('bell')(p, c), 1, 0.1), glow=lambda p, c: on('bell')(p, c)*0.35, bones='''
    hips  -      0 .46 -.13
    spine hips   0 .46 -.02
    chest spine  0 .45 .10
    neck  chest  0 .56 .15
    head  neck   0 .73 .16     > 0 .72 .30
    ear_l  head  .05 .76 .13   > .15 .78 .09
    x_bell_l1 head .213 .94 .252 > .213 .85 .252
    x_bell_l2 head .23 .94 -.026 > .23 .85 -.026
    x_bell_r1 head -.213 .94 .252 > -.213 .85 .252
    x_bell_r2 head -.23 .94 -.026 > -.23 .85 -.026
    tail1 hips   0 .49 -.21
    tail2 tail1  0 .50 -.27    > 0 .55 -.30
    fl1 chest .06 .42 .12
    fl2 fl1   .055 .23 .12
    fl3 fl2   .04 .05 .11      > .04 .02 .15
    fr1 chest -.06 .42 .12
    fr2 fr1   -.055 .23 .12
    fr3 fr2   -.04 .05 .11     > -.04 .02 .15
    hl1 hips  .08 .40 -.15
    hl2 hl1   .10 .27 -.22
    hl3 hl2   .11 .06 -.20     > .11 .02 -.14
    hr1 hips  -.08 .40 -.15
    hr2 hr1   -.10 .27 -.22
    hr3 hr2   -.10 .06 -.20     > -.10 .02 -.14'''))
