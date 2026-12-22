"""ECHO ISLES - Theepo, the quail that is a copper teapot, and Theepauw with a tail of steam. How this works: the top of kit.py."""
from _shape import EYE, fix, high, kit, np
red = lambda a: np.clip((a[..., 0]-a[..., 2]*1.8)*4, 0, 1)
def young(s): s.tone([.80, .86, 1.1], red); s.face(0, .14, .47, .57, 9)
def grown(s):
    s.crumbs(60); s.again(); s.tone([.80, .95, 1.1], red); m = s.V[s.F].mean(1)                      # the raw eyes have no pupil
    for e in ((.0299, .4749, .2009), (-.0413, .4753, .204)): e = np.array(e); d = np.linalg.norm(m-e, axis=1) < .03; s.paint(d, lambda p, c: np.where((np.linalg.norm(p-e-[0, .006, .006], axis=1) < .0045)[:, None], .97, np.where((np.linalg.norm(p-e, axis=1) < .0165)[:, None], np.array([.13, .07, .06]), np.where((np.linalg.norm(p-e, axis=1) < .021)[:, None], np.array([.93, .88, .78]), c))))
fix['theepo_a'] = young; fix['theepo_b'] = grown; copper = lambda p, c: np.where((c[:, 0] > .3) & (c[:, 2] < c[:, 0]*.5), .85, .12)
EYE['theepo_a'] = (.047, .047, -.004, .002)
kit.make('theepo',
  a=dict(tall=.50, mid=.08, near=5000, eye=(.115, .565, .25), eyew=(.052, .056), shine=copper, stiff={'x_lid': lambda p, c: p[:, 1] > .655, 'chest': lambda p, c: (p[:, 2] > .37) & (p[:, 1] < .47)}, fat={'head': 1.2}, bones='''
    hips  -      0 .24 -.06
    chest hips   0 .30 .10
    neck  chest  0 .46 .12
    head  neck   0 .54 .13     > 0 .54 .33
    x_lid head   0 .66 .12     > 0 .78 .12
    tail1 hips   0 .29 -.28
    tail2 tail1  0 .37 -.38    > 0 .50 -.49
    wl1 chest .23 .38 .17
    wl2 wl1   .28 .28 .08      > .28 .19 -.04
    hl1 hips  .13 .17 .09
    hl2 hl1   .135 .10 .13
    hl3 hl2   .14 .035 .09     > .15 .015 .20'''),
  b=dict(tall=1.76*high('theepo_b'), mid=.05, eye=(.034, .475, .20), eyew=(.020, .022), shine=lambda p, c: copper(p, c)*(p[:, 2] > -.06), stiff={'head': lambda p, c: (p[:, 1] > .50) & (p[:, 2] > .08)}, near=5000, quality=76, bones='''
    hips  -      0 .22 .0
    chest hips   0 .26 .10
    neck  chest  0 .35 .165
    head  neck   0 .465 .175   > 0 .46 .26
    tail1 hips   0 .20 -.04
    tail2 tail1  0 .30 -.11    > 0 .55 -.22
    x_fan_l tail1 .09 .22 -.09 > .42 .26 -.20
    wl1 chest .11 .29 .13
    wl2 wl1   .135 .22 .06     > .135 .16 .0
    hl1 hips  .06 .17 .035
    hl2 hl1   .055 .10 .035
    hl3 hl2   .055 .03 .085    > .06 .01 .15'''))
