"""WOLKENTUIN - hands that can hold something, and a jaw that chews: five bones more for everybody in the restaurant (only when crowd.py makes
the pack: CROWD_FINE; the people of the isles, who use the same kit, keep their hands).
  jaw      turns below the ear; the chin and the lower lip go with it
  f2l f2r  the second half of the fingers (fil fir turn at the knuckles, these in the middle)
  tul tur  the thumb
They stand at the end of the list, so every other bone keeps its number. crowd_body.js works with and without them."""
import math, os
import numpy as np
FINE = os.environ.get('CROWD_FINE') == '1'
A = lambda *a: np.array(a, float); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
KNUCKLE, MIDDLE, THUMB = .060, .096, .020 # from the wrist along the hand
def more(D, wrist, head, mir): # wrist: the left one
    f, t = wrist + D * MIDDLE, wrist + D * THUMB + A(0, 0, .020); return [('jaw', head, A(0, 1.300, -.012)), ('f2l', 'fil', f), ('f2r', 'fir', mir(f)), ('tul', 'hal', t), ('tur', 'har', mir(t))] if FINE else []
def jaw(V, mouth): # how much each point of the head goes with the jaw (before the head is made larger): from the line of the mouth down, only in front
    return (1 - step(mouth - .020, mouth - .002, V[:, 1])) * step(-.012, .050, V[:, 2]) * step(1.196, 1.222, V[:, 1])
def fine(s, side, M, o, D, n0, Zf, k, w, ink, tip):
    """four fingers of two halves and a thumb. o: the wrist, D: along the hand, n0: out of the palm, Zf: to the thumb; all of the left hand, M makes the right one of it"""
    def W(V): t = (V * M - o) @ D; a = step(.048, .076, t); b = step(.086, .106, t); return {'ha' + side: 1 - a, 'fi' + side: a * (1 - b), 'f2' + side: a * b}
    for i, (z, l, r) in enumerate(((.0262, .060, .0088), (.0089, .067, .0092), (-.0084, .063, .0089), (-.0250, .050, .0078))):
        a = o + D * .062 + Zf * z * k + n0 * .002; e = Zf * (z * .06 - .0010 * (i - 1)); q = (0, .30, .52, .80, 1.02); P = np.array([a + D * l * t + n0 * b + e * t for t, b in zip(q, (0, .001, .003, .008, .013))])
        s.rod(P * M, A(1.0, .97, 1.02, .90, .66) * r * k, ink, W, 5, 'skin', cap=2, up=n0 * M)
    a = o + D * .010 + Zf * .014 * k; P = np.array([a, a + D * .020 + Zf * .013 + n0 * .004, a + D * .043 + Zf * .018 + n0 * .009, a + D * .064 + Zf * .017 + n0 * .014]) # the thumb lies along the hand; the bone brings it over the palm
    def T(V): t = (V * M - o) @ D; u = step(.012, .034, t); return {'ha' + side: 1 - u, 'tu' + side: u}
    s.rod(P * M, A(.0148, .0128, .0112, .0078) * k, tip, T, 5, 'skin', cap=2, up=n0 * M)
