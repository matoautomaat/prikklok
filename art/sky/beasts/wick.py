"""THE HUNDRED WICKS - what the demons share. How a body is made: the top of kit.py. The raw shapes are not in the repository (EI_RAW).
Demons are dark; what glows (embers, eyes, molten wax) must stay bright in a dark hall. The skin of a creature glows by point, too coarse
for a crack of fire, so the whole body glows a little (`GLOW`) and the picture itself makes the difference: black stays black, embers burn."""
import numpy as np
from kit import make
smooth = lambda x, a, b: (lambda k: k*k*(3-2*k))(np.clip((x-a)/(b-a), 0, 1))
def ember(c): r, g, b = c[..., 0], c[..., 1], c[..., 2]; return smooth(r-b, .18, .42)*smooth(g-b, .05, .16)*smooth(r, .38, .7) # orange, never the red of cloth
def burning(body=1.25, floor=.045, fire=1.5, tint=(1.0, .93, 1.12), red=(.3, .17, .16), green=None):
    """body: how much lighter the dark skin; floor: no point blacker than this, or it is a hole in a dark hall; fire: embers brighter; red, green: what cloth or skin and old bronze are multiplied with"""
    def paint(a):
        e = ember(a)[..., None]; r, g, b = a[..., 0], a[..., 1], a[..., 2]; rd = (smooth(r-np.maximum(g, b), .12, .34)*(1-e[..., 0]))[..., None]; a = a*(1-rd)+a*np.array(red)*rd # torn cloth: old blood red, not pink
        if green is not None: v = smooth(g-r, .01, .09)[..., None]; a = a*(1-v)+a**1.35*np.array(green)*v # bronze gone green: much darker than it was painted
        return (floor*np.array(tint)+a*body*np.array(tint))*(1-e)+e*np.clip(a*fire+[.12, .05, 0], 0, 1)
    return paint
def glowing(base=.3, top=.95, more=None):
    def f(p, c): g = base+(top-base)*ember(c); return g if more is None else np.maximum(g, more(p, c))
    return f
