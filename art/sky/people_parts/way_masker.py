"""De Maskerkoning: he goes as if the air makes way. One arm points where he goes, the other sweeps his cloak aside; proud, a little forward, never in a hurry."""
from moves import np, A, arm, unit, sm, mix, s1, c1, clip, keys, swap
def aim(up=.05, out=.10): return np.r_[unit(A(out, up, 1)), unit(A(-.06, up+.04, 1))]             # the arm that points forward
# ------------------------------------------------------------------ the first jump
keys('jump_l', .34, (0, dict(hip=(0, -.070, -.02), hrot=(14, 0, 0), torso=(14, 0, 0), head=(-10, 0, 0), aL=arm(30, 20, 30, 92), aR=arm(10, 24, 24, 70), h=(0, 0, 8), c=(38, 18), w=0., lL=(-10, 4, 26, 10), fL=(32, 0, 0), tL=30, lR=(44, 6, 80, 10), fR=(4, 0, 0), tR=0, s=(0, 0))),
     (.07, dict(hip=(0, .020, 0), hrot=(16, -10, 0), torso=(4, -10, 0), head=(-16, 6, 0), aL=arm(78, 14, 14, 62), aR=arm(-4, 48, 6, 46), lL=(-26, 5, 8, 12), fL=(54, 0, 0), tL=26, lR=(56, 8, 72, 12), fR=(16, 0, 0))),
     (.18, dict(hip=(0, .040, .02), hrot=(20, -16, 0), torso=(0, -14, 0), head=(-18, 14, 0), aL=aim(.10), aR=arm(-24, 66, -4, 24), hL=(-16, 0, 20), hR=(-14, 0, 10), cL=(6, -4), cR=(26, 10), lL=(-34, 5, 18, 12), fL=(56, 0, 0), tL=0, lR=(48, 8, 66, 12), fR=(24, 0, 0), sL=(2, 14), sR=(4, -10))),
     (.34, dict(hip=(0, .035, .02), hrot=(19, -16, 0), torso=(-1, -14, 0), head=(-14, 14, 0), aL=aim(.06), aR=arm(-26, 70, -6, 22), lL=(-32, 5, 26, 12), fL=(52, 0, 0), lR=(42, 8, 62, 12), fR=(24, 0, 0))), fps=30)
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .040+.003*w, .02), hrot=(20, -16, 0), torso=(0+w, -14, 0), head=(-17+.6*v, 14, 0), aL=aim(.09+.02*w), aR=arm(-25+3*v, 68+3*w, -5, 23), hL=(-16+3*w, 0, 20), hR=(-14+5*w, 0, 10), cL=(6, -4), cR=(26, 10), w=0., lL=(-33+w, 5, 22+2*v, 12), fL=(54, 0, 0), lR=(46+v, 8, 64+2*w, 12), fR=(24, 0, 0), sL=(2, 14), sR=(4, -10))
clip('rise', .8, rise, True, 12)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .030+.003*w, .01), hrot=(16, -16, 0), torso=(-1+w, -13, 0), head=(-8, 14, 0), aL=aim(.02+.02*w), aR=arm(-26+3*v, 72+3*w, -8, 20), hL=(-14+3*w, 0, 20), hR=(-16+6*w, 0, 10), cL=(6, -4), cR=(24, 8), w=0., lL=(-28+w, 5, 30+2*v, 12), fL=(48, 0, 0), lR=(40+v, 8, 60+2*w, 12), fR=(22, 0, 0), sL=(2, 13), sR=(5, -10))
clip('apex', .8, apex, True, 12)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .015+.004*w, 0), hrot=(8, -12, 0), torso=(3+w, -10, 0), head=(8, 10, 0), aL=np.r_[unit(A(.22, -.34+.03*w, .92)), unit(A(-.02, -.10+.03*w, 1))], aR=arm(-18+4*v, 80+4*w, -10, 24), hL=(-24+4*w, 0, 20), hR=(-18+8*w, 0, 6), cL=(4, -6), cR=(18, 6), w=0., lL=(-8+2*w, 7, 32+4*v, 13), fL=(34, 0, 0), lR=(32-2*w, 9, 48+3*v, 13), fR=(16, 0, 0), sL=(0, 9), sR=(7, -8))
clip('fall', .64, fall, True, 12)
