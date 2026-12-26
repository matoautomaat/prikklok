"""THE HUNDRED WICKS - body A, the Tallow Imp. How this works: the top of kit.py and wick.py."""
from kit import make
from wick import burning, glowing, smooth
A = '''
    hips  -      0 .47 -.12
    spine hips   0 .58 -.12
    chest spine  0 .71 -.08
    neck  chest  0 .79 .04
    head  neck   0 .80 .12     > 0 .84 .20
    x_flap hips  0 .47 -.02    > 0 .20 -.02
    x_rag  hips  0 .49 -.17    > 0 .24 -.19
    pl1 chest .17 .74 -.06
    pl2 pl1   .27 .55 -.03
    pl3 pl2   .34 .33 .04      > .30 .17 .09
    hl1 hips  .09 .43 -.10
    hl2 hl1   .13 .28 -.03
    hl3 hl2   .18 .08 -.17     > .21 .02 .0'''
if __name__ == '__main__': make('wickimp', None, dict(tall=.955, bones=A, near=1750, middle=1000, far=480, size=256, quality=74, light=1.3, lift=.5, vivid=1.15, soft=6, paint=burning(), glow=glowing(more=lambda p, c: smooth(p[:, 1], .84, .87)*(abs(p[:, 0]) < .055))))
