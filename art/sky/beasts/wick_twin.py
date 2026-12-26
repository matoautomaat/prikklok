"""THE HUNDRED WICKS - the Twincast: two imps of pale tallow that were poured into one mould and never came apart. One pair of legs, two trunks
that lean away from each other, two heads, a third arm that grew where they meet. Cut from the Tallow Imp twice, joined here (wick_make.py)."""
from wick_make import *
from kit import make
from wick import ember, smooth
def half(side):
    M = Body('wickimp'); V = M.V; M.cut((V[:, 0] < -.115) & (V[:, 1] > .13) & (V[:, 1] < .79)); M.cut((M.V[:, 1] < .5) & (M.V[:, 0] < -.02))
    def lean(V): k = soft(V[:, 1], .46, .74)[:, None]; W = turned(turned(V, 'z', -17, (0, .46, -.1)), 'y', 24, (0, .5, -.1))+[.10, 0, 0]; return V+(W-V)*k
    M.bend(lean); M.cut((M.V[:, 0] < -.012) & (M.V[:, 1] > .5)); return M if side > 0 else M.flip()
def shape():
    M = half(1).join(half(-1))
    # wax that runs from the one to the other, and the arm between them: thin, too long, its hand open
    arm = curve([(0, .70, -.02), (.0, .86, .06), (.03, .98, .02), (-.02, 1.12, .10)], 7); M.add(tube(arm, [.05, .034, .026, .024, .03], 'bone', 5)); e = arm[-1]
    for a in (-1.0, -.4, .2, .8): d = np.array([np.sin(a), np.cos(a), .25]); M.add(tube(curve([e, e+d*.06, e+d*.10+[0, .015, .05], e+d*.115+[0, -.01, .10]], 4), [.014, .011, .009, 0], 'bone', 3))
    for x0, y0, x1 in ((-.10, .80, .11), (-.08, .72, .08), (-.09, .64, .10)): M.add(tube(curve([(x0, y0, .02), ((x0+x1)/2, y0-.035, .06), (x1, y0-.01, .02)], 5), [.034, .017, .034], 'bone', 5))
    for x, y, l in ((-.05, .62, .09), (.03, .60, .13), (.08, .66, .07), (.0, .74, .06)): M.add(tube([(x, y, .055), (x, y-l*.6, .06), (x, y-l, .06)], [.010, .008, .014], 'bone', 3))
    M.save('wicktwin')
def tallow(a): # pale wax: what was black is ivory in the light and brown in the folds; the fire in it stays
    e = ember(a)[..., None]; l = a.mean(-1, keepdims=True); red = smooth(a[..., 0]-np.maximum(a[..., 1], a[..., 2]), .12, .34)[..., None]*(1-e); k = np.clip(l*4.4-.1, 0, 1)
    wax = np.array([.30, .22, .17])*(1-k)+np.array([.94, .84, .62])*k; new = smooth(l, .32, .5); wax = wax*(1-new)+(a*np.array([.98, .88, .68]))*new; return (wax*(1-red)+np.array([.42, .10, .10])*(.4+l)*red)*(1-e)+e*np.clip(a*1.5+[.12, .05, 0], 0, 1)
A = '''
    hips  -      0 .47 -.12
    spine hips   0 .58 -.12
    chest spine  0 .69 -.08
    neck  chest  .20 .78 .02
    head  neck   .25 .80 .09   > .31 .84 .18
    x_neck chest -.20 .78 .02
    x_head x_neck -.25 .80 .09 > -.31 .84 .18
    x_arm chest  0 .80 .03     > 0 1.12 .08
    x_flap hips  0 .47 -.02    > 0 .20 -.02
    x_rag  hips  0 .49 -.17    > 0 .24 -.19
    pl1 chest .30 .70 -.10
    pl2 pl1   .36 .50 -.06
    pl3 pl2   .38 .28 .02      > .33 .13 .06
    hl1 hips  .09 .43 -.10
    hl2 hl1   .13 .28 -.03
    hl3 hl2   .18 .08 -.17     > .21 .02 .0'''
if __name__ == '__main__':
    shape(); make('wicktwin', None, dict(tall=2.0, bones=A, loose=.1, hold=lambda u: u[:, 0] > .8, near=1700, middle=1200, far=900, size=256, quality=76, light=1.05, lift=.2, vivid=1.05, soft=6, paint=tallow, glow=lambda p, c: .04+.9*ember(c)))
