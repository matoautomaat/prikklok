"""Bo: heavy and broad. He pushes off with his whole back, knees apart, elbows out and fists closed; everything takes room."""
from moves import np, A, arm, unit, sm, mix, s1, c1, clip, keys, swap
# ------------------------------------------------------------------ the first jump
keys('jump_l', .34, (0, dict(hip=(0, -.110, -.02), hrot=(18, -4, 0), torso=(22, 5, 0), head=(-10, 0, 0), aL=arm(-30, 34, 14, 58), aR=arm(-10, 34, 14, 72), h=(0, 0, 12), c=(74, 40), w=0., lL=(-2, 10, 40, 12), fL=(26, 0, 0), tL=30, lR=(52, 16, 84, 14), fR=(0, 0, 0), tR=0, s=(2, 0))),
     (.06, dict(hip=(0, .0, 0), hrot=(6, -6, -1), torso=(4, 8, 1), head=(-14, 0, 0), aL=arm(48, 44, 20, 88), aR=arm(10, 46, 20, 84), lL=(-18, 12, 10, 14), fL=(50, 0, 0), tL=26, lR=(70, 24, 84, 20), fR=(4, 0, 0))),
     (.16, dict(hip=(0, .035, .01), hrot=(-2, -6, -2), torso=(-12, 8, 2), head=(-12, 0, -1), aL=arm(78, 66, 6, 96), aR=arm(40, 66, 10, 92), lL=(-10, 20, 44, 20), fL=(34, 0, 0), tL=0, lR=(70, 32, 86, 26), fR=(6, 0, 0), s=(12, 0))),
     (.34, dict(hip=(0, .020, 0), hrot=(6, -3, 0), torso=(2, 4, 0), head=(-2, 0, 0), aL=arm(48, 78, 0, 88), aR=arm(34, 78, 0, 86), lL=(34, 30, 74, 28), fL=(12, 0, 0), lR=(62, 34, 84, 30), fR=(8, 0, 0), s=(12, 0))), fps=30)
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .030+.003*w, .01), hrot=(1, -5, -1), torso=(-8+1.2*w, 7, 1), head=(-9+v, 0, 0), aL=arm(68+4*w, 70+2*v, 4, 92), aR=arm(40+3*v, 70+3*w, 6, 90), h=(2, 0, 12), c=(76, 40), w=0., lL=(4+2*w, 24, 56+3*v, 22), fL=(26, 0, 0), lR=(68+2*v, 32, 86+2*w, 26), fR=(8, 0, 0), s=(12, 0))
clip('rise', .8, rise, True, 12)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .020+.003*w, 0), hrot=(8, -2, 0), torso=(6+1.5*w, 3, 0), head=(0, 0, 0), aL=arm(38+3*w, 80+3*v, 0, 84), aR=arm(28+3*v, 80+3*w, 0, 82), h=(0, 0, 12), c=(70, 38), w=0., lL=(44+2*w, 33, 78+3*v, 30), fL=(10, 0, 0), lR=(58+2*v, 35, 84+2*w, 30), fR=(8, 0, 0), s=(10, 0))
clip('apex', .8, apex, True, 12)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .010+.005*w, 0), hrot=(10, 2*v, 1.5*w), torso=(14+1.5*v, -3*v, -2*w), head=(12, 0, -1*w), aL=arm(10+5*v, 74+6*w, -8, 58+5*v), aR=arm(4-5*v, 72+6*s1(f+.35), -8, 60-5*v), h=(-6+8*w, 0, 8), c=(46, 22), w=0., lL=(18+4*w, 27, 44+5*v, 26), fL=(6, 0, 0), lR=(38-4*w, 28, 58+5*v, 26), fR=(4, 0, 0), s=(10, 0))
clip('fall', .64, fall, True, 14)
