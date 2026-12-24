"""Lan: light as a deer. She springs from her toes, both knees come up high, her arms open upwards like small wings and nothing is ever heavy."""
from moves import np, A, arm, unit, sm, mix, s1, c1, clip, keys, swap
# ------------------------------------------------------------------ the first jump
keys('jump_l', .34, (0, dict(hip=(0, -.050, -.01), hrot=(10, -4, 0), torso=(10, 4, 0), head=(-6, 0, 0), aL=arm(10, 24, 14, 50), aR=arm(24, 24, 14, 56), h=(-6, 0, 10), c=(18, 6), w=0., lL=(-12, 2, 24, 4), fL=(34, 0, 0), tL=30, lR=(50, 4, 96, 4), fR=(18, 0, 0), tR=0, s=(0, 0))),
     (.06, dict(hip=(0, .035, 0), hrot=(0, -5, -1), torso=(-5, 7, 1), head=(-10, 0, 0), aL=arm(78, 50, 6, 40), aR=arm(60, 50, 6, 46), lL=(-22, 2, 6, 4), fL=(60, 0, 0), tL=24, lR=(96, 5, 112, 4), fR=(38, 0, 0))),
     (.16, dict(hip=(0, .070, .01), hrot=(-4, -5, -2), torso=(-9, 7, 2), head=(-9, 0, -2), aL=arm(104, 82, -6, 26), aR=arm(84, 80, -6, 30), h=(-22, 0, 6), c=(2, -4), lL=(-4, 3, 62, 6), fL=(62, 0, 0), tL=0, lR=(104, 6, 118, 6), fR=(48, 0, 0), s=(6, 0))),
     (.34, dict(hip=(0, .075, .01), hrot=(4, -3, -1), torso=(4, 4, 1), head=(-3, 0, -1), aL=arm(70, 102, -12, 26), aR=arm(58, 98, -12, 28), h=(-14, 0, 0), lL=(54, 5, 116, 6), fL=(56, 0, 0), lR=(97, 7, 124, 8), fR=(50, 0, 0), s=(9, 0))), fps=30)
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .065+.004*w, .01), hrot=(0, -4, -1), torso=(-3+1.2*w, 6, 1), head=(-6+v, 0, -1), aL=arm(96+5*w, 90+5*v, -8, 26), aR=arm(78+4*v, 88+5*w, -8, 28), h=(-18+10*w, 0, 0), c=(2+4*v, -4), w=0., lL=(20+3*w, 4, 92+4*v, 6), fL=(58, 0, 0), lR=(100+2*v, 7, 120+3*w, 8), fR=(50, 0, 0), s=(8, 0))
clip('rise', .8, rise, True, 12)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .075+.004*w, 0), hrot=(6, -2, 0), torso=(8+1.5*w, 3, 0), head=(2, 0, 0), aL=arm(62+4*w, 106+6*v, -14, 26), aR=arm(50+4*v, 104+6*w, -14, 28), h=(-14+12*w, 0, 0), c=(2+4*v, -6), w=0., lL=(66+3*w, 6, 122+4*v, 7), fL=(54, 0, 0), lR=(90+3*v, 8, 124+3*w, 9), fR=(50, 0, 0), s=(10, 0))
clip('apex', .8, apex, True, 12)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .045+.005*w, 0), hrot=(4, 3*v, 1.5*w), torso=(4+1.5*v, -4*v, -2*w), head=(14, 0, -1.5*w), aL=arm(30+5*v, 132+8*w, -16, 22+4*v), aR=arm(24-5*v, 128+8*s1(f+.35), -16, 24-4*v), h=(-18+16*s1(f+.12), 0, 0), c=(0+5*v, -8), w=0., lL=(6+4*w, 5, 34+6*v, 7), fL=(52+4*w, 0, 0), lR=(62-4*w, 6, 92+5*v, 8), fR=(48+4*v, 0, 0), s=(14, 0))
clip('fall', .64, fall, True, 14)
