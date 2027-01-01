"""The smith of the Horned Kingdom, 牛角铁匠: broad and good-humoured, a linen shirt with sleeves, a long leather apron, a red scarf, and the hammer of the trade. No soldier.
    python art/sky/forge/forge.py art/sky/forge/hornsmith.py --light --game"""
from herd_folk import *
def small_hammer(s):
    K = .25; pole(s, -.12, K-.01, 'wood', .0150); s.solid('blade', 'iron', tool(melt(.003, box((.010, 0, 0), (.074, .034, .034), .006), box((.078, 0, 0), (.014, .040, .040), .006)), K), 130, lambda P, N: -.0012*dents(P, 40, 3), bone='x_club', cell=.0030, dense=1.1); return K+.05
def wear(s): shirt(s); sleeves(s); scarf(s); horns(s, WIDE, [.040, .0385, .0330, .0220, .0030])
LINEN, TAN = ('#5d4a36', '#a08a68', '#d3c09a', '#f7eccf'), ('#21120c', '#50301c', '#875a34', '#c59a64')
globals().update(folk(BROAD, .90, wear, small_hammer, hide='chestnut', skin='#7a4030', hair=('#1d0c08', '#4a2014', '#7d3c24', '#c07a50'), dress=dict(shirt=LINEN, sleevel1=LINEN, sleevel2=LINEN, sleever1=LINEN, sleever2=LINEN, cuffl=TAN, cuffr=TAN, apron=TAN, skirt=('#14161c', '#2c3440', '#4c5866', '#8a98a4'), scarf=RED, scarfend0=RED, scarfend1=RED)))
