"""THE HUNDRED WICKS - body B, the priest with the white mask, antlers and a lantern: the Hollow Cantor and the Gravelamp. kit.py, wick.py."""
from kit import make
import numpy as np
A = '''
    hips  -      0 .44 -.03
    spine hips   0 .54 -.03
    chest spine  0 .66 -.03
    neck  chest  0 .74 .02
    head  neck   0 .80 .06     > 0 .84 .12
    x_lamp chest 0 .62 .085    > 0 .50 .09
    x_robe hips  0 .30 -.05    > 0 .08 -.10
    pl1 chest .10 .70 -.02
    pl2 pl1   .18 .58 .0
    pl3 pl2   .26 .50 .03      > .31 .44 .07
    x_sleeve pl2 .22 .42 .0    > .21 .28 -.03
    hl1 hips  .06 .40 -.03
    hl2 hl1   .07 .22 -.02
    hl3 hl2   .08 .05 -.02     > .08 .02 .05'''
def glow(p, c):   # the green light in the lantern, its eyes in the antlers, a little in the mask
    r, g, b = np.moveaxis(np.asarray(c, float), -1, 0); y, z = p[..., 1], p[..., 2]
    lamp = np.clip((g-np.maximum(r, b))/.12, 0, 1); mask = ((z > .09) & (y > .7) & (np.minimum(np.minimum(r, g), b) > .5))*.45
    return np.maximum(lamp, mask)
def robe(a): # a dark violet robe that can still be seen in a dark hall; the mask stays the brightest
    l = a.mean(-1, keepdims=True); k = 1-np.clip(l/.45, 0, 1); return np.clip(a+k*(np.array([.085, .06, .13])+a*.9), 0, 1)
LOOK = dict(paint=robe, bones=A, near=1800, middle=1100, far=560, size=256, quality=74, light=1.15, lift=.7, vivid=1.25, soft=5, glow=glow)
if __name__ == '__main__':
    make('wickcantor', None, dict(tall=1.55, **LOOK))
    make('wicklamp', None, dict(raw='wickcantor', tall=2.09, **{**LOOK, 'near': 2600, 'middle': 1500}))
