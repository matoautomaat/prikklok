"""Xin: calm and upright. He rises like a line, legs close together, chin level, his hands low and a little behind him; no gesture more than needed."""
from moves import np, A, arm, unit, sm, mix, s1, c1, clip, keys, swap
# ------------------------------------------------------------------ the first jump
keys('jump_l', .34, (0, dict(hip=(0, -.050, -.01), hrot=(8, -4, 0), torso=(8, 4, 0), head=(-5, 0, 0), aL=arm(4, 14, 16, 40), aR=arm(6, 14, 16, 44), h=(0, 0, 8), c=(30, 14), w=0., lL=(-12, 2, 22, 5), fL=(34, 0, 0), tL=30, lR=(40, 2, 76, 5), fR=(8, 0, 0), tR=0, s=(-2, -2))),
     (.06, dict(hip=(0, .030, 0), hrot=(3, -7, 0), torso=(-1, 7, 0), head=(-4, 0, 0), aL=arm(-10, 15, 18, 26), aR=arm(-20, 18, 18, 24), lL=(-20, 1, 6, 5), fL=(56, 0, 0), tL=24, lR=(50, 2, 74, 5), fR=(28, 0, 0))),
     (.16, dict(hip=(0, .050, .01), hrot=(4, -9, 0), torso=(-6, 9, 0), head=(-2, 0, 0), aL=arm(-26, 20, 20, 18), aR=arm(-34, 25, 20, 16), h=(-10, 0, 8), c=(20, 8), lL=(-16, 0, 12, 5), fL=(60, 0, 0), tL=0, lR=(40, 1, 62, 5), fR=(44, 0, 0), s=(-3, -6))),
     (.34, dict(hip=(0, .050, 0), hrot=(5, -8, 0), torso=(-5, 8, 0), head=(1, 0, 0), aL=arm(-24, 25, 18, 16), aR=arm(-30, 30, 18, 14), lL=(-9, 0, 20, 5), fL=(54, 0, 0), lR=(31, 1, 52, 5), fR=(46, 0, 0), s=(-2, -5))), fps=30)
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .050+.002*w, .01), hrot=(4, -9, 0), torso=(-6+.6*w, 9, 0), head=(-1+.5*v, 0, 0), aL=arm(-25+2*w, 22+1.5*v, 20, 17), aR=arm(-32+2*v, 27+1.5*w, 20, 15), h=(-10+4*w, 0, 8), c=(20, 8), w=0., lL=(-14+w, 0, 14+2*v, 5), fL=(58, 0, 0), lR=(36+v, 1, 58+2*w, 5), fR=(46, 0, 0), s=(-3, -6))
clip('rise', .8, rise, True, 10)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .050+.002*w, 0), hrot=(5, -7, 0), torso=(-4+.7*w, 7, 0), head=(2, 0, 0), aL=arm(-20+2*w, 28+2*v, 16, 16), aR=arm(-26+2*v, 32+2*w, 16, 14), h=(-12+5*w, 0, 6), c=(18, 6), w=0., lL=(-7+w, 0, 22+2*v, 5), fL=(52, 0, 0), lR=(29+v, 1, 48+2*w, 5), fR=(44, 0, 0), s=(-1, -4))
clip('apex', .8, apex, True, 10)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .035+.003*w, 0), hrot=(3, -4, .6*w), torso=(1+.8*v, 4, -.8*w), head=(10, 0, 0), aL=arm(-8+3*v, 42+3*w, 8, 18), aR=arm(-14-3*v, 46+3*s1(f+.35), 8, 16), h=(-20+7*s1(f+.12), 0, 4), c=(14, 4), w=0., lL=(3+2*w, 1, 24+3*v, 6), fL=(36, 0, 0), lR=(24-2*w, 2, 42+3*v, 6), fR=(32, 0, 0), s=(3, -2))
clip('fall', .64, fall, True, 12)
