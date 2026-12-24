"""Asami: she dances. A long leap with stretched legs under her skirt, one arm in a bow over her head and the other to the side, and her body turns through it."""
from moves import np, A, arm, unit, sm, mix, s1, c1, clip, keys, swap
# ------------------------------------------------------------------ the first jump
keys('jump_l', .34, (0, dict(hip=(0, -.050, -.01), hrot=(10, 10, 0), torso=(8, 6, 0), head=(-6, -4, 0), aL=arm(20, 24, 24, 40), aR=arm(6, 34, 10, 34), h=(-4, 0, 10), c=(18, 8), w=0., lL=(-14, 3, 22, 8), fL=(38, 0, 0), tL=30, lR=(34, 4, 60, 8), fR=(26, 0, 0), tR=0, s=(-2, 0))),
     (.06, dict(hip=(0, .035, 0), hrot=(3, 16, -3), torso=(-6, 10, 5), head=(-8, -8, -4), aL=arm(84, 22, 14, 46), aR=arm(12, 62, -2, 26), lL=(-28, 4, 8, 10), fL=(62, 0, 0), tL=24, lR=(44, 5, 40, 10), fR=(48, 0, 0))),
     (.17, dict(hip=(0, .060, .01), hrot=(0, 10, -5), torso=(-10, 12, 11), head=(-7, -10, -8), aL=arm(158, 26, 10, 48), aR=arm(8, 88, -10, 18), h=(-16, 0, 4), c=(6, -2), lL=(-40, 5, 16, 12), fL=(64, 0, 0), tL=0, lR=(46, 6, 20, 12), fR=(58, 0, 0), s=(2, 0))),
     (.34, dict(hip=(0, .060, .01), hrot=(3, -14, -4), torso=(-6, -2, 9), head=(-2, 4, -7), aL=arm(154, 34, 6, 44), aR=arm(18, 92, -14, 18), h=(-14, 0, 0), lL=(-38, 6, 26, 12), fL=(62, 0, 0), lR=(42, 6, 22, 12), fR=(58, 0, 0), s=(3, 0))), fps=30)
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .060+.004*w, .01), hrot=(1, 4, -5), torso=(-9+w, 7, 11), head=(-6+v, -5, -8), aL=arm(157+2*w, 28+2*v, 9, 47), aR=arm(10+3*v, 90+3*w, -12, 18), h=(-16+6*w, 0, 3), c=(6, -2), w=0., lL=(-40+w, 5, 20+2*v, 12), fL=(64, 0, 0), lR=(45+v, 6, 21+2*w, 12), fR=(58, 0, 0), s=(2, 0))
clip('rise', .8, rise, True, 12)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .060+.004*w, 0), hrot=(4, -20, -3), torso=(-3+w, -8, 7), head=(1, 12, -5), aL=arm(140+3*w, 46+3*v, 0, 40), aR=arm(22+3*v, 96+4*w, -16, 18), h=(-16+8*w, 0, 0), c=(6, -3), w=0., lL=(-36+w, 6, 30+2*v, 12), fL=(60, 0, 0), lR=(38+v, 6, 26+2*w, 12), fR=(56, 0, 0), s=(4, 0))
clip('apex', .8, apex, True, 12)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .040+.004*w, 0), hrot=(4, -30+2*v, 1*w), torso=(2+v, -10-2*v, 1-1.5*w), head=(12, 26, 0), aL=arm(52+4*v, 92+5*w, -10, 26), aR=arm(8-4*v, 78+5*s1(f+.35), -8, 26), h=(-22+12*s1(f+.12), 0, 0), c=(8, -2), w=0., lL=(-18+3*w, 4, 40+4*v, 10), fL=(58, 0, 0), lR=(30-3*w, 4, 32+4*v, 10), fR=(54, 0, 0), s=(3, 0))
clip('fall', .64, fall, True, 14)
