"""THE HUNDRED WICKS - the Bell Warden: it goes behind half a temple bell as others go behind a door, a helmet like a bell over its skull, and
in its other hand the clapper on a shaft. Arms and legs are those of the Bronze Toller, leaner and bent; the rest is built here (wick_make.py)."""
from wick_make import *
from kit import make
from wick import burning, glowing, ember, smooth
def shape():
    M = Body('knell'); V = M.V; x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]
    M.cut((z > .062) & (y > .50) & (y < .78) & (x < .125)); M.cut((M.V[:, 1] > .84) & (np.abs(M.V[:, 0]) < .12) & (M.V[:, 2] > -.06))       # his bell and his head
    def lean(V): V = V.copy(); V[:, 0] *= 1-.24*soft(V[:, 1], .30, .55); V[:, 2] = V[:, 2]*.86; k = soft(V[:, 1], .42, .85)[:, None]; return V+(turned(V, 'x', 17, (0, .42, -.08))-V)*k
    M.bend(lean); c = np.array([0, .845, .105])
    # the helmet: a small bell, a slit with fire behind it, a broken crest of horns
    put = lambda part, at, ax='x', d=0: moved(part, lambda V: turned(V, ax, d)+at)
    M.add(put(lathe([(.118, -.075), (.106, -.05), (.092, .02), (.08, .085), (.05, .125), (.0, .14)], 'bronze', 9), c, 'x', 14)); M.add(put(lathe([(.04, .125), (.05, .15), (0, .172)], 'horn', 5), c, 'x', 14))
    for s in (-1, 1): M.add(moved(tube(curve([(s*.055, .0, .075), (s*.02, -.008, .098)], 2), [.013, .011], 'fire', 4, .7), lambda V: turned(V, 'x', 14)+c)); M.add(tube(curve([c+[s*.075, .06, -.02], c+[s*.16, .10, -.03], c+[s*.20, .20, .0], c+[s*.17, .27, .03]], 5), [.028, .022, .014, 0], 'horn', 4))
    # half a bell, carried upright in front: its rim down, cracked, with a face hammered into it
    B = np.array([.075, .0, .165]); P = [(.262, .07), (.256, .10), (.232, .16), (.213, .28), (.203, .42), (.192, .54), (.165, .63), (.11, .69), (.0, .705)]; sh = [lathe(P, 'bronze', 12, (-88, 88), .62)]
    face = lambda a, h, out=0: (lambda r: np.array([np.sin(np.radians(a))*(r+out), h, np.cos(np.radians(a))*(r+out)*.62]))(np.interp(h, [q[1] for q in P], [q[0] for q in P]))
    for h, r in ((.10, .013),): sh.append(tube([face(a, h, .004) for a in np.linspace(-86, 86, 9)], [r], 'bronze', 3))
    for s in (-1, 1): sh += [tube([face(s*46, .455, .004), face(s*30, .415, .016), face(s*11, .385, .010)], [.004, .017, .006], 'fire', 4, .6), tube([face(s*56, .50, .006), face(s*32, .465, .024), face(s*7, .415, .022)], [.012, .02, .012], 'horn', 4), tube(curve([face(s*38, .55, .0), face(s*54, .62, .07), face(s*58, .72, .09), face(s*44, .80, .07)], 5), [.028, .022, .014, 0], 'horn', 4)]
    down = lambda a: .275+.035*np.cos(np.radians(a*2)); sh.append(tube([face(a, down(a), .004) for a in np.linspace(-46, 46, 7)], [.004, .034, .042, .042, .042, .034, .004], 'fire', 4, .5)) # a mouth with its corners down
    def teeth(top, n): # one jagged row in a piece, so that it stays when the body gets lighter
        def f(u, v): a = -40+80*u; k = np.round(u*(n-1)) % 2; h = down(a)+top*(.034-v*(.034*k+.001)); return np.stack([face(p, q, .036) for p, q in zip(a, h)], 1)
        return sheet(f, n, 2, 'bone', top < 0)
    sh += [teeth(1, 11), teeth(-1, 11)]
    M.add(*[moved(q, lambda V: V+B) for q in sh])
    # the clapper in its right hand
    h = np.array([-.292, .375, .03]); M.add(tube([h+[0, -.22, -.02], h, h+[-.01, .30, .03]], [.016, .017, .016], 'horn', 4), put(lathe([(0, -.075), (.05, -.055), (.07, -.01), (.052, .04), (.024, .07), (0, .075)], 'bronze', 6), h+[-.01, .345, .035])); M.save('wickwarden')
A = '''
    hips  -      0 .43 -.09
    spine hips   0 .53 -.09
    chest spine  0 .68 -.05
    neck  chest  0 .79 .02
    head  neck   0 .85 .08     > 0 .90 .16
    x_shield chest .075 .60 .14 > .075 .20 .26
    x_apron hips 0 .42 .0      > 0 .28 .02
    pl1 chest .17 .72 -.03
    pl2 pl1   .23 .57 .00
    pl3 pl2   .26 .43 .06      > .25 .35 .08
    x_club pr3  -.295 .42 .03  > -.30 .72 .07
    hl1 hips  .10 .42 -.09
    hl2 hl1   .15 .24 -.05
    hl3 hl2   .18 .07 -.11     > .18 .02 -.0'''
def new(p, c): return (p[:, 2] > .115)&(p[:, 1] < .83)&(p[:, 1] > .06) # the shield: nothing else stands so far in front
def club(p, c): return (np.abs(p[:, 0]+.30) < .085)&(np.abs(p[:, 2]-.04) < .085)&((p[:, 1] > .60) | (p[:, 1] < .315))&(p[:, 1] > .13)&(p[:, 1] < .81)
if __name__ == '__main__':
    shape(); make('wickwarden', None, dict(tall=2.2, bones=A, stiff={'x_shield': new, 'x_club': club}, loose=.1, hold=lambda u: u[:, 0] > .8, near=1780, middle=1250, far=900, size=256, quality=76, light=1.0, lift=.6, vivid=1.2, soft=6, paint=burning(1.15, .03, red=(.34, .2, .22), green=(.72, .60, .42)), glow=glowing(.16, 1)))
