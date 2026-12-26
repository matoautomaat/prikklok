"""THE HUNDRED WICKS - body E, broken charcoal with an iron grate full of fire in its chest: the Slaghorn (without wings, bent for the run).
kit.py, wick.py. The raw shape stands turned: 15 degrees back makes it straight."""
import numpy as np
from kit import make
from wick import burning, glowing, smooth
A = '''
    hips  -      0 .24 .10
    spine hips   0 .31 .11
    chest spine  0 .39 .12
    neck  chest  0 .45 .14
    head  neck   0 .47 .17     > .01 .46 .23
    jaw   head   0 .45 .18     > .01 .43 .22
    tail1 hips   0 .19 .04
    tail2 tail1  .01 .12 -.04
    tail3 tail2  .06 .06 -.12  > .18 .07 -.20
    pl1 chest .13 .42 .11
    pl2 pl1   .20 .30 .12
    pl3 pl2   .22 .20 .16      > .21 .15 .18
    hl1 hips  .07 .22 .10
    hl2 hl1   .10 .13 .13
    hl3 hl2   .11 .04 .08      > .12 .01 .15'''
def wings(V): x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]; return ((x > .245) & (y > .27)) | ((y > .33) & (z < .05) & (x > .045)) | ((x > .115) & (y > .485)) | ((x > .16) & (y > .4) & (z < .1)) # everything of the wings and their chains
def bare(V): V = V.copy(); V[wings(V)] = [0, .40, .09]; return V # drawn into the chest: triangles without a surface fall away
grate = lambda p, c: smooth(p[:, 2], .15, .19)*(np.abs(p[:, 0]) < .085)*(p[:, 1] > .31)*(p[:, 1] < .42)*smooth(c[:, 0], .3, .6)
LOOK = dict(raw='vhorrak', turn=15, mid=.10, light=1, lift=.25, vivid=1.2, soft=5, paint=burning(.55, .032, 2.2, tint=(1.08, .94, 1.0)))
if __name__ == '__main__':
    make('wickslag', None, dict(tall=2.02, bones=A, warp=bare, near=1800, middle=1100, far=520, size=256, quality=76, glow=glowing(.12, 1, grate), **LOOK))
