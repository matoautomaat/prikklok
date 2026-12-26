"""THE HUNDRED WICKS - body A made over: the Blister Wick (a belly full of fire, small head sunk between the shoulders) and the Purse Gremlin
(thin legs, a stolen sack grown to its back, old gold instead of coal). `warp` moves the points of the raw shape before it gets its bones."""
import numpy as np
from kit import make
from wick import burning, ember, glowing, smooth
import wick_imp
def bulge(V, at, r, much, squash=(1, 1, 1)): # pushes everything round `at` outward, most in the middle
    d = (V-at)/np.array(squash); n = np.linalg.norm(d, axis=1, keepdims=True); k = smooth(n, r*1.45, r*.25); return V+(V-at)/np.maximum(n, 1e-4)*r*much*k*np.minimum(1, n/(r*.3))
BELLY, SACK = np.array([0, .60, -.03]), np.array([0, .70, -.17])
blister = lambda V: bulge(V, BELLY, .27, .62, (1, 1, 1))
def purse(V): # only the back grows: out, a little up and to both sides
    k = smooth(np.linalg.norm((V-SACK)/[1.2, 1.25, 1], axis=1), .27, .06)[:, None]*(V[:, 2:] < -.02); return V+k*np.c_[V[:, 0]*1.1, .06+0*V[:, 0], -.30+0*V[:, 0]]
hot = lambda p, c: smooth(np.linalg.norm(p-BELLY, axis=1), .42, .16)*.75+smooth(p[:, 1], .84, .87)*(abs(p[:, 0]) < .055)
def fire(a): # veins of fire through a tight dark red skin
    b = burning(1.35)(a); l = a.mean(-1, keepdims=True); cloth = smooth(a[..., 0]-np.maximum(a[..., 1], a[..., 2]), .12, .3)[..., None]*(1-ember(a)[..., None]); return np.clip(b*np.array([1.4, .7, .6])*(1-.75*cloth)+np.array([.08, .01, 0])*smooth(l, .05, .3)*(1-cloth), 0, 1)
def gold(a): b = burning(1.5)(a); l = b.mean(-1, keepdims=True); return np.clip(b*.45+l*np.array([1.05, .74, .28])*.85, 0, 1)
BASE = dict(raw='wickimp', near=1750, middle=1000, far=480, size=256, quality=74, light=1.3, lift=.5, vivid=1.15, soft=6)
if __name__ == '__main__':
    make('wickblister', None, dict(tall=1.27, bones=wick_imp.A+'\n    x_belly spine 0 .60 .02 > 0 .56 .20', warp=blister, paint=fire, glow=glowing(more=hot), **BASE))
    make('wickpurse', None, dict(tall=1.09, bones=wick_imp.A+'\n    x_sack chest 0 .74 -.22 > 0 .68 -.42', warp=purse, paint=gold, glow=glowing(.22, .8), **BASE))
