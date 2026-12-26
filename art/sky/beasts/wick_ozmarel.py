"""THE HUNDRED WICKS - body D, the four-armed judge with the crown of candles: Ozmarel. kit.py, wick.py. The lower pair of arms moves with the
channels of wings (w: up, wt: forward)."""
from kit import make
import numpy as np
from wick import burning, glowing, smooth
A = '''
    hips  -      0 .46 -.01
    spine hips   0 .55 -.01
    chest spine  0 .67 -.01
    neck  chest  0 .77 -.0
    head  neck   0 .82 .02     > 0 .90 .03
    pl1 chest .13 .71 -.03
    pl2 pl1   .22 .67 -.03
    pl3 pl2   .32 .63 -.01     > .39 .64 .02
    wl1 chest .11 .64 .0
    wl2 wl1   .19 .56 .0
    wl3 wl2   .26 .51 .01      > .29 .44 .02
    hl1 hips  .07 .43 -.01
    hl2 hl1   .11 .27 .01
    hl3 hl2   .13 .06 -.02     > .14 .01 .07
    x_front hips 0 .43 .07     > 0 .12 .08
    x_back hips  0 .45 -.07    > 0 .12 -.11'''
base = burning(1.05, .035, 1.6, red=(.62, .2, .2))
def paint(a): # the bare arms: mauve in the raw shape, here the grey of old wax, much darker
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = (smooth(r-g, .015, .045)*(1-smooth(r-g, .13, .2))*(1-smooth(np.abs(b-g), .03, .08))*smooth(r, .13, .2))[..., None]; return base(a*(1-m)+a*np.array([.34, .42, .32])*m)
if __name__ == '__main__':
    make('ozmarel', None, dict(tall=5.1, bones=A, near=6600, middle=3400, far=1500, quality=80, light=1, lift=.3, vivid=1.2, soft=6, paint=paint, glow=glowing(.14, 1)))
