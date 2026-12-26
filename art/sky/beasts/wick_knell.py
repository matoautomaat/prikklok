"""THE HUNDRED WICKS - body C, the brute with the cracked temple bell: Old Knell as a boss, the Bronze Toller in horde form. kit.py, wick.py."""
from kit import make
from wick import burning, glowing
A = '''
    hips  -      0 .43 -.10
    spine hips   0 .53 -.11
    chest spine  0 .68 -.12
    neck  chest  0 .82 -.07
    head  neck   0 .86 .0      > 0 .86 .08
    x_bell chest 0 .70 .075    > 0 .60 .19
    x_apron hips 0 .42 .0      > 0 .28 .02
    pl1 chest .20 .76 -.10
    pl2 pl1   .29 .59 -.07
    pl3 pl2   .34 .43 .03      > .33 .35 .07
    hl1 hips  .11 .42 -.10
    hl2 hl1   .16 .24 -.06
    hl3 hl2   .19 .07 -.13     > .19 .02 -.0'''
LOOK = dict(bones=A, light=1.0, lift=.86, vivid=1.2, soft=6, paint=burning(1.15, .03, red=(.34, .2, .22), green=(.62, .5, .34)), glow=glowing(.16, 1))
if __name__ == '__main__':
    make('knell', None, dict(tall=4.18, near=6000, middle=3200, far=1400, quality=80, **LOOK))
    make('wicktoller', None, dict(raw='knell', tall=2.64, near=2100, middle=1200, far=560, size=256, quality=76, **LOOK))
