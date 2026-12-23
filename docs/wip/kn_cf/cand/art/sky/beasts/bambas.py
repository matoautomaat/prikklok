"""ECHO ISLES - Bambas, the bamboo rabbit, and Bambazar, who stands up. How this works: the top of kit.py."""
from kit import make
make('bambas',
  a=dict(tall=0.8, eye=(0.09, 0.475, 0.38), eyew=(0.036, 0.046), lid='#9CC267', bones='''
    hips  -      0 .26 -.20
    spine hips   0 .28 -.05
    chest spine  0 .27 .10
    neck  chest  0 .36 .18
    head  neck   0 .43 .25     > 0 .46 .45
    ear_l  head  .07 .59 .24
    ear_l2 ear_l .16 .76 .14   > .27 .94 0
    tail1 hips   0 .30 -.34
    tail2 tail1  0 .37 -.42    > 0 .48 -.43
    fl1 chest .10 .25 .12
    fl2 fl1   .11 .13 .19
    fl3 fl2   .115 .045 .23    > .12 .02 .28
    hl1 hips  .17 .27 -.17
    hl2 hl1   .20 .14 -.04
    hl3 hl2   .20 .05 -.22     > .20 .03 -.03'''),
  b=dict(tall=1.5, mid=0.1, eye=(0.045, 0.695, 0.22), eyew=(0.022, 0.018), bones='''
    hips  -      0 .33 .10
    spine hips   0 .42 .09
    chest spine  0 .51 .09
    neck  chest  0 .60 .10
    head  neck   0 .66 .13     > 0 .70 .25
    ear_l  head  .04 .76 .16
    ear_l2 ear_l .10 .87 .12   > .19 .98 .02
    tail1 hips   0 .34 .02
    tail2 tail1  0 .28 -.10
    tail3 tail2  0 .30 -.20    > 0 .42 -.29
    pl1 chest .09 .53 .09
    pl2 pl1   .16 .43 .10
    pl3 pl2   .20 .34 .11      > .21 .28 .14
    hl1 hips  .07 .31 .11
    hl2 hl1   .10 .18 .13
    hl3 hl2   .17 .06 .07      > .20 .02 .16'''))
