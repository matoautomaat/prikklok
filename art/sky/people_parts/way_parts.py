"""What way_bo, way_xin and way_masker share: a pose between two others, a turn through the air, and a course of numbers in time. No clips in here."""
from moves import np, A, sm, mix, spline, full, unit, clamp
def between(P, Q, w):
    """the pose between two poses, every channel"""
    a, b = full(P), full(Q); return {k: mix(a[k], b[k], w) for k in a}
def course(t, *q): return spline(t, [e[0] for e in q], [np.asarray(e[1], float) for e in q])
def somersault(t, axis, start, tight, end, close, open_, shut=.0, last=.46, piv=(0, .95, .03), deg=360):
    """out of the pose start, over axis (once round in last seconds), in the pose tight from close[1] to open_[0], out into the pose end"""
    u = clamp(t/last, 0, 1); a = deg*(u*u*(3-2*u)*.55 + u*.45); q = between(between(start, end, sm(.22, .44, t)), tight, sm(close[0], close[1], t)*(1-sm(open_[0], open_[1], t)))
    return {**q, 'spin': unit(A(*axis))*a, 'piv': piv, 'hw': 0. if .02 < t < .44 else float(max(1-t/.02, (t-.44)/.06, 0))}
