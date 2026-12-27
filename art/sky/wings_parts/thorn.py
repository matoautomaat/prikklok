"""ELOWEN (thorn): a garden at night. FIRST SKETCH, castle art 2 goes on from here."""
import math, numpy as np
from .kit import *
from .kit import W, curl
def rose(s, x, y, r, dark, mid, light):
    s.shape(x, y, r, petals(5, .80, .7), dark, .3, .25)
    for k, (q, n, c) in enumerate(((.92, 5, mid), (.70, 5, dark), (.64, 4, light), (.44, 4, dark), (.39, 3, mid), (.20, 3, dark), (.15, 3, light))): s.shape(x, y, r * q, petals(n, .78, .7), c, .3 + k * .75, .42 if c != dark else .1)
def fallen(s, x, y, r, a, c, only=False):
    f = lambda q, t: .5 + .45 * np.cos(t) - .13 * np.abs(np.sin(2 * t)) - q; s.shape(x, y, r, f, c, a, .55, .2, .95, None if only is False else only); s.line([(x, y), (x + math.cos(a) * r * .7, y + math.sin(a) * r * .7)], r * .05, .001, '#ffe3f2', .6, 0, .7, False)
def draw(px):
    U = Sheet([(0, 0, 1), (.06, .26), (.26, .62), (.56, .95), (.93, 1.16), (1.27, 1.21), (1.49, 1.10), (1.52, .93), (1.41, .85), (1.33, .91, 1), (1.385, .955), (1.35, 1.03), (1.23, 1.03), (1.13, .93), (1.13, .80), (1.23, .70), (1.45, .64, 1), (1.33, .56), (1.17, .52), (1.10, .43), (1.13, .33), (1.27, .20, 1), (1.05, .20), (.72, .16), (.36, .03)], px, .13)
    L = Sheet([(0, .02, 1), (.28, .03), (.60, .02), (.86, -.08), (.99, -.26), (.96, -.42), (.85, -.45), (.80, -.37, 1), (.865, -.36), (.87, -.28), (.78, -.25), (.69, -.33), (.69, -.47), (.80, -.66, 1), (.66, -.62), (.54, -.63), (.49, -.74), (.53, -.92), (.50, -1.09), (.38, -1.15), (.31, -1.07), (.35, -1.01, 1), (.385, -1.06), (.415, -.99), (.36, -.83), (.25, -.62), (.12, -.34), (.04, -.12)], px, .16)
    for i, s in enumerate((U, L)):
        t = s.r / s.far + .05 * (noise(s.X, s.Y, 4, 5) - .5); s.put(s.inn, ramp(t, ('#341a6e', '#4a249c', '#7a34c4', '#bd48c0', '#f577b8', '#ffbcd6')), .34, .03, .72)
        w = noise(s.X * 1.2 - s.Y * .7, s.Y + s.X * .5, 3.2, 9 + i, 4); s.put(s.inn * sm(.50, .78, w) * sm(.02, .2, s.D), '#5a49e0', .3, .05, .42); s.put(s.inn * sm(.13, 0, s.D), '#ff9ccb', .35, 0, .42) # a drift of stars
        s.veins((.10, .20, .30, .46, .62, .74, .84) if i == 0 else (.14, .25, .40, .50, .63, .80, .90), '#e9a4ea', .0070, .20, 3, .6, .72, .96, len_=.17, seed=12 + i)
    E = '#ffc4de'
    for P in (curl(.80, .30, .085, .4, 1.25), curl(.36, .30, .06, 3.2, -1.2), curl(.92, .62, .07, -1.8, 1.2), curl(.70, .86, .075, 2.4, 1.2)): U.line(P, .0060, .0025, E, .8)
    for P in (curl(.55, -.17, .06, .2, 1.2), curl(.24, -.46, .05, 2.6, 1.2), curl(.60, -.50, .045, -1.2, -1.2)): L.line(P, .0055, .0022, E, .8)
    rose(U, .60, .54, .165, '#4a1160', '#e2518f', '#ffa9c8'); rose(L, .40, -.30, .115, '#4a1160', '#e2518f', '#ffa9c8')
    for s, x, y, a, r in ((U, .60, .54, 2.7, .11), (U, .60, .54, -.55, .12), (U, .60, .54, .9, .09), (L, .40, -.30, -2.2, .08), (L, .40, -.30, .6, .08)): # leaves at the rose
        c, q = math.cos(a), math.sin(a); R0 = .165 if s is U else .115; s.line([(x + c * R0 * .86, y + q * R0 * .86), (x + c * (R0 + r), y + q * (R0 + r))], .004, .0005, '#8fe0b8', .4, belly=.019); s.line([(x + c * R0 * .86, y + q * R0 * .86), (x + c * (R0 + r), y + q * (R0 + r))], .002, .0005, '#d9ffe9', .6)
    rng = np.random.default_rng(3)
    for s, n in ((U, 26), (L, 15)):
        j = 0
        while j < n:
            k = rng.random(2); x, y = s.x0 + k[0] * s.size, s.y0 + k[1] * s.size; d = s.D[int((s.y0 + s.size - y) / s.q), int((x - s.x0) / s.q)]
            if d < .045 or (s is U and np.hypot(x - .6, y - .54) < .26) or (s is L and np.hypot(x - .4, y + .3) < .18): continue
            r = .010 + .021 * rng.random() ** 2; s.dot(x, y, r * .5, '#fff3c8', .4, 0, .35, r * .9); s.shape(x, y, r, star(4 if r > .017 else 5, .16), '#fff6d6', .35 * rng.random(), 1, .6); j += 1
        s.edge(.025, ('#ffe9c9', '#ffb6c6', '#f573b2', '#a63fc0'), 1, '#2a0d4c', .055, '#ff8fcf', corek=.8); s.dust(110, 6, ('#ffffff', '#ffe2b8', '#ffc8ea'))
        for k in np.arange(.045, .40 if s is U else .20, .052): # thorns along the front
            p, n = s.at(k); q, _ = s.at(k + .018); e = p - n * .036 + (q - p) * .55; s.line([p + n * .010, e], .0100, .0008, '#ffc0d8', .9, .1, 1, False)
    for x, y, r, a in ((1.30, .135, .042, -1.9), (1.245, .045, .032, -.9)): fallen(U, x, y, r, a, '#ff8fbe')
    U.line([(1.27, .20), (1.275, .15)], .0022, .0018, '#ffd9ea', .5, only=False)
    for x, y, r, a in ((.815, -.725, .038, -1.8), (.76, -.80, .028, -.7), (.62, -1.19, .034, -1.2), (.15, -.76, .028, -2.1)): fallen(L, x, y, r, a, '#ff8fbe')
    return U, L
