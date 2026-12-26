#!/usr/bin/env python3
"""The lines of the lava that runs down the volcano (RIVER in web/sky/echo/demon/scenery.js), laid on the rock of dk_volcano (demon2.py).
   python3 art/sky/lava_river.py      prints it. A line: x, y, z, half as wide, torn, split (0..1: rock between its tongues), and how much higher the rock is at -1, -.5, 0, .5, 1 across."""
import os
import numpy as np
from numpy import pi as PI
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'demon2.py')).read(); exec(src[src.index('CR, CH = '):src.index('def river(')]) # slope, way, wide: only those lines, so no Blender is needed
X0, Y0, Z0, YAW, K = -318, -7, -70, np.pi / 2 - .2, 5                    # VOLCANO in scenery.js
LO = np.array([2.4, 3.6, 4.4, 5.6, 8, 11, 14, 17, 19.2, 20.6, 22.5, 25.5]); HI = np.array([2.2, 3.2, 4.0, 4.6, 5.4, 6.6, 7.9, 9.3, 10.7, 12.1, 13.5, 14.9, 16.3, 17.6, 18.7, 19.7, 20.6, 21.6, 23.2, 25.8])
def rock(x, z): # the drawn rock is made of flat pieces, coarse on a small phone: the highest of both
    r, t = np.hypot(x, z), np.arctan2(z, x); out = []
    for rr, n in ((LO, 40), (HI, 84)):
        u = np.linspace(-np.pi, np.pi, n + 1); T = np.pi / 2 + u - .72 * np.sin(u); t_ = (t - T[0]) % (2 * np.pi) + T[0]; i = np.clip(np.searchsorted(T, t_) - 1, 0, n - 1); j = np.clip(np.searchsorted(rr, r) - 1, 0, len(rr) - 2)
        a = (t_ - T[i]) / (T[i + 1] - T[i]); b = np.clip((r - rr[j]) / (rr[j + 1] - rr[j]), 0, 1); q = lambda i, j: slope(rr[j], T[i]); out.append((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b)
    return max(float(v) for v in out)
def line(f, w, B, split, up):
    C = np.array([(r * np.cos(t), r * np.sin(t)) for t, r in map(f, B)]); L = []
    for _ in range(2): C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25  # no corners
    H = []
    for i, c in enumerate(C):
        d = C[min(len(C) - 1, i + 1)] - C[max(0, i - 1)]; d /= np.hypot(*d); W = w(B[i]); H.append([rock(*(c + np.array([-d[1], d[0]]) * W * e)) for e in (-1, -.5, 0, .5, 1)])
    H = np.array(H); S = H.copy()
    for _ in range(2): S[1:-1] = S[1:-1] * .5 + (S[:-2] + S[2:]) * .25
    H = np.maximum(S, H) + up; H = np.minimum(H, H[:, 2:3] + 1.3) # it climbs its banks a little; higher up it is rock
    H = np.maximum(H, (H + np.pad(H, ((0, 0), (1, 1)), 'edge')[:, :-2] + np.pad(H, ((0, 0), (1, 1)), 'edge')[:, 2:]) / 3)
    for i, c in enumerate(C):
        m = H[i][2]; X = X0 + K * (c[0] * np.cos(YAW) + c[1] * np.sin(YAW)); Z = Z0 + K * (-c[0] * np.sin(YAW) + c[1] * np.cos(YAW))
        L.append([round(float(v), 1) for v in (X, Y0 + K * m, Z, K * w(B[i]))] + [0, round(float(split(B[i])), 2)] + [round(float(K * (h - m)), 1) for h in H[i]])
    return '[' + ', '.join('[' + ', '.join('%g' % (v + 0.) for v in q) + ']' for q in L) + ']'
if __name__ == '__main__':
    B = np.concatenate([np.linspace(.13, .74, 13), np.linspace(.79, .97, 7)]); W = lambda b: 1.30 * wide(min(b, 1)) * (1 + .10 * np.sin(b * 23) + .05 * np.sin(b * 51))
    print('RIVER', line(way, W, B, lambda b: np.clip(1 - abs(b - .92) / .13, 0, 1) + .35 * np.clip(1 - abs(b - .55) / .12, 0, 1), .17))
