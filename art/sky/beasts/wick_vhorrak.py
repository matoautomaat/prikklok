"""THE HUNDRED WICKS - body E whole, broken charcoal with a fire behind an iron grate and torn wings: Vhorrak. The wings are flat: seen from
both sides (`both` in vhorrak.js), dark red, their veins glow. Its readings stand in wick_kiln.py."""
import numpy as np
from kit import make
from wick import burning, glowing, smooth
from wick_kiln import A, grate, wings
W = '''
    wl1 chest .10 .43 .06
    wl2 wl1   .22 .52 .02
    wl3 wl2   .35 .55 -.02     > .47 .60 -.05'''
BODY = '\n'.join(l for l in A.split('\n') if not l.strip().startswith('tail2')).replace('tail3 tail2', 'tail2 tail1') # one joint of the tail less: 26 is the most
base = burning(.6, .03, 2.2, tint=(1.1, .92, .96), red=(.9, .26, .2))
veins = lambda p, c: wings(p)*smooth(c[:, 0]-c[:, 2], .12, .4)*.75
if __name__ == '__main__':
    make('vhorrak', None, dict(turn=15, mid=.10, tall=6.3, bones=BODY+W, near=6900, middle=3500, far=1600, quality=80, light=1, lift=.25, vivid=1.25, soft=5, paint=base, glow=glowing(.12, 1, lambda p, c: np.maximum(grate(p, c), veins(p, c)))))
