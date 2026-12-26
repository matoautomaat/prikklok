"""THE HUNDRED WICKS - the Ash Kite: a starved thing of ash that hangs in the air on four metres of torn wing, claws drawn up in front, its skull bent
down at you. Head and trunk are the Tallow Imp's, thinner; the wings, claws and tail are built here (wick_make.py)."""
import sys
from wick_make import *
from kit import make
from wick import burning, ember, smooth
def shape():
    M = Body('wickimp'); V = M.V; x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]
    M.cut((x > .165) & (y > .13) & (y < .80))
    def thin(V):
        V = V.copy(); y = V[:, 1]; k = 1-.34*soft(y, .74, .5); V[:, 0] *= k; low = soft(y, .5, .36)           # a waist of nothing, thin legs
        L = turned(V, 'x', -62, (0, .47, -.12)); V = V+(L-V)*low[:, None]; return V                             # the legs are drawn up, claws in front
    M.bend(thin); top = np.array([.13, .77, -.06])
    # one wing: arm, wrist, four fingers; between them skin with bites out of its edge
    arm = curve([top, (.30, .90, -.10), (.46, .985, -.08)], 7); wrist = arm[-1]; tips = np.array([(1.13, .98, -.16), (1.02, .66, -.22), (.78, .43, -.23), (.52, .33, -.20)]); root = np.array([.08, .50, -.13]); bow = lambda t, k: curve([wrist, (wrist+t)/2+[0, .075-.02*k, .03], t], 9)
    fingers = [bow(t, k) for k, t in enumerate(tips)]; last = curve([top, (.13, .64, -.12), root], 9); parts = [tube(arm, [.036, .024, .026], 'horn'), *[tube(f, [.017, .012, .003], 'horn', 5) for f in fingers], tube(curve([wrist, wrist+[.02, .07, .04], wrist+[-.02, .12, .09]], 5), [.017, .011, 0], 'bone', 5)]
    def web(A, B, bite): # from line A to line B; the free edge is torn
        def f(u, v): i = v*8; a = np.stack([np.interp(i, np.arange(9), A[:, k]) for k in range(3)], -1); b = np.stack([np.interp(i, np.arange(9), B[:, k]) for k in range(3)], -1); p = a+(b-a)*u[:, None]; mid = np.sin(np.pi*u); p = p+((wrist-p)*(bite*mid*v**2*(1+.35*np.sin(u*17+bite*40)))[:, None]); p[:, 2] -= .035*mid*v; return p[:, 0], p[:, 1], p[:, 2]
        return sheet(f, 7, 9, 'skin')
    for k in range(3): parts.append(web(fingers[k], fingers[k+1], .24+.05*k))
    inner = np.array([wrist+(arm[0]-wrist)*t for t in np.linspace(0, 1, 9)]); edge = curve([tips[3], (.30, .37, -.19), root], 9)
    def fill(u, v): a = np.stack([np.interp(u*6, np.arange(7), arm[::-1][:, k]) for k in range(3)], -1); b = np.stack([np.interp(u*8, np.arange(9), edge[:, k]) for k in range(3)], -1); p = a+(b-a)*v[:, None]; p[:, 1] += .07*np.sin(np.pi*u)*v**2*(1+.5*np.sin(u*21)); p[:, 2] -= .04*np.sin(np.pi*u)*v; return p[:, 0], p[:, 1], p[:, 2]
    parts.append(sheet(fill, 8, 7, 'skin')); parts.append(tube(fingers[3], [.016, .012, .003], 'horn', 5)); M.add(*parts, *[mirrored(p) for p in parts])
    tail = curve([(0, .47, -.17), (0, .36, -.30), (.02, .24, -.38), (.0, .10, -.40), (0, .0, -.34)], 11); M.add(tube(tail, [.038, .022, .013, .009], 'horn', 6)); e = tail[-1]
    M.add(tube([e, e+[0, -.05, .05], e+[0, -.10, .13]], [.012, .032, 0], 'bone', 6, .35)); M.save('wickkite')
A = '''
    hips  -      0 .59 -.06
    spine hips   0 .68 -.05
    chest spine  0 .81 -.02
    neck  chest  0 .89 .10
    head  neck   0 .90 .18     > 0 .94 .26
    tail1 hips   0 .54 -.18
    tail2 tail1  .01 .36 -.34
    tail3 tail2  .0 .18 -.36   > 0 .02 -.22
    wl1 chest .15 .88 -.03
    wl2 wl1   .30 .99 -.05
    wl3 wl2   .46 1.07 -.05    > .95 .85 -.12
    hl1 hips  .09 .57 .06
    hl2 hl1   .10 .42 .17
    hl3 hl2   .12 .33 .26      > .14 .44 .35'''
if __name__ == '__main__':
    shape(); ash = burning(.8, .03, 1.8, tint=(1.0, .93, 1.0), red=(.62, .5, .52))
    make('wickkite', None, dict(tall=1.62, bones=A, loose=.05, near=1800, middle=1100, far=520, size=256, quality=76, light=1.15, lift=.4, vivid=1.2, soft=5, paint=ash, glow=lambda p, c: np.maximum(.1+.8*ember(c), smooth(p[:, 1], .84, .87)*(np.abs(p[:, 0]) < .055))))
