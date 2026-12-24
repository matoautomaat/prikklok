"""Bo: heavy and broad. He pushes off with his whole back, elbows out and fists closed, legs a little apart; everything takes room."""
from moves import np, A, arm, unit, sm, mix, s1, c1, clip, keys, swap
# ------------------------------------------------------------------ the first jump
keys('jump_l', .34, (0, dict(hip=(0, -.110, -.02), hrot=(18, -4, 0), torso=(22, 5, 0), head=(-10, 0, 0), aL=arm(-30, 34, 14, 58), aR=arm(-10, 34, 14, 72), h=(0, 0, 12), c=(74, 40), w=0., lL=(-2, 10, 40, 12), fL=(26, 0, 0), tL=30, lR=(52, 16, 84, 14), fR=(0, 0, 0), tR=0, s=(2, 0))),
     (.06, dict(hip=(0, .0, 0), hrot=(6, -6, -1), torso=(4, 8, 1), head=(-14, 0, 0), aL=arm(44, 38, 18, 70), aR=arm(-6, 42, 18, 62), lL=(-18, 9, 10, 12), fL=(50, 0, 0), tL=26, lR=(72, 14, 88, 14), fR=(4, 0, 0))),
     (.16, dict(hip=(0, .035, .01), hrot=(-2, -6, -2), torso=(-12, 8, 2), head=(-12, 0, -1), aL=arm(52, 52, 10, 66), aR=arm(-14, 56, 10, 56), lL=(-12, 12, 40, 14), fL=(34, 0, 0), tL=0, lR=(76, 18, 92, 17), fR=(6, 0, 0), s=(12, 0))),
     (.34, dict(hip=(0, .020, 0), hrot=(6, -3, 0), torso=(2, 4, 0), head=(-2, 0, 0), aL=arm(32, 58, 4, 60), aR=arm(2, 60, 4, 56), lL=(18, 16, 70, 16), fL=(16, 0, 0), lR=(68, 19, 90, 18), fR=(8, 0, 0), s=(12, 0))), fps=30)
def rise(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .030+.003*w, .01), hrot=(1, -5, -1), torso=(-8+1.2*w, 7, 1), head=(-9+v, 0, 0), aL=arm(46+3*w, 54+2*v, 8, 64), aR=arm(-8+3*v, 58+2*w, 8, 56), h=(2, 0, 12), c=(76, 40), w=0., lL=(0+2*w, 13, 50+3*v, 15), fL=(28, 0, 0), lR=(74+2*v, 18, 92+2*w, 17), fR=(8, 0, 0), s=(12, 0))
clip('rise', .8, rise, True, 12)
def apex(t):
    f = t/.8; w, v = s1(f), s1(f+.25); return dict(hip=(0, .020+.003*w, 0), hrot=(8, -2, 0), torso=(6+1.5*w, 3, 0), head=(0, 0, 0), aL=arm(26+3*w, 60+3*v, 4, 58), aR=arm(8+3*v, 62+3*w, 4, 56), h=(0, 0, 12), c=(70, 38), w=0., lL=(26+2*w, 17, 78+3*v, 17), fL=(16, 0, 0), lR=(64+2*v, 19, 88+2*w, 18), fR=(8, 0, 0), s=(10, 0))
clip('apex', .8, apex, True, 12)
def fall(t):
    f = t/.64; w, v = s1(f), s1(f+.25); return dict(hip=(0, .010+.005*w, 0), hrot=(10, 2*v, 1.5*w), torso=(14+1.5*v, -3*v, -2*w), head=(12, 0, -1*w), aL=arm(8+4*v, 64+5*w, -4, 44+4*v), aR=arm(0-4*v, 62+5*s1(f+.35), -4, 46-4*v), h=(-6+8*w, 0, 8), c=(46, 22), w=0., lL=(8+4*w, 16, 40+5*v, 16), fL=(10, 0, 0), lR=(42-4*w, 17, 62+5*v, 17), fR=(4, 0, 0), s=(10, 0))
clip('fall', .64, fall, True, 14)
