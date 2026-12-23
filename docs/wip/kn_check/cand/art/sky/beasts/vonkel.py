"""ECHO ISLES - Vonkel, the marten with a candle wick for a tail, and Vlamaran with a collar of wax and small candle flames.
How this works: the top of kit.py; the repairs (tail up, front paws on the ground, no burning mane): _shape.py."""
from _shape import fix, of, kit, np, smooth, unit
def young(s):
    V = s.V; y, z = V[:, 1], V[:, 2]; s.curve((y < 0.32) | (y < 0.47) & (z < -0.20), [(-.265, .45), (-.29, .33), (-.27, .21), (-.21, .12), (-.11, .065), (0, .05)], [(-.265, .45), (-.36, .425), (-.46, .43), (-.55, .49), (-.595, .59), (-.58, .70)], 0.16)
    s.face(0, .13, .77, .90, 12); s.flame([0, .685, -.578], [0, 1, .12], .17, [0, 0, .12])
def grown(s):
    V = s.V; y, z = V[:, 1], V[:, 2]; k = smooth(y, .34, .18)*smooth(z, .02, .09)*(y < .34); V[:, 1] -= .1*k
    y = V[:, 1]; s.curve((y < .24) & (z < -.29), [(-.335, .22), (-.35, .16), (-.372, .08), (-.387, 0)], [(-.335, .22), (-.42, .165), (-.52, .18), (-.595, .255), (-.615, .36), (-.585, .46)], 0.3, None, smooth(-z, .29, .34)*(1-smooth(np.abs(V[:, 0]), .07, .125))); s.again()
    # the mane melts away: what is left is the back of the head and the neck
    P = s.P; C = np.zeros((len(P), 3)); C[s.W] = s.C; up = (P[:, 1] > .79) | (P[:, 1] > .75) & (np.abs(P[:, 0]) < .085) & (C[:, 1] > C[:, 0]*.6) & (P[:, 2] < .33) | (P[:, 2] < .118) & (P[:, 1] > .53) & (P[:, 2] > -.2); hot = (C[:, 0] > .8) & (C[:, 1] > .45) & (C[:, 1] > C[:, 2]*1.5) & (P[:, 1] > .5) & (P[:, 2] < .22); m = up.astype(float); net = s.net()
    for _ in range(4): m = np.maximum(m, ((net @ m) > 0.01)*hot*(np.abs(P[:, 0]) < .13))
    m = (net @ (net @ m)) > 0.12; tri = m[s.FW].any(1); s.melt(m); glow = s.C[s.F].mean(1); mid = s.V[s.F].mean(1); tri |= (glow[:, 1] > glow[:, 0]*.6) & (glow[:, 2] < .66) & ((mid[:, 1] > .69) & (np.abs(mid[:, 0]) < .13) | (mid[:, 1] > .5) & (mid[:, 2] < .19))
    ring = lambda p: p[:, 1]-(.535-.5*(p[:, 2]-.09)); fur = np.array([.74, .37, .10])
    s.paint(tri, lambda p, c: fur*(1+.10*np.sin(p[:, :1]*90)*np.sin(p[:, 1:2]*70))*(1-.22*smooth(p[:, 1:2], .72, .80)))
    old = (s.C[s.F].mean(1)); yellow = (old[:, 0] > .75) & (old[:, 1] > old[:, 0]*.68) & (old[:, 2] < old[:, 1]*.62) & (s.V[s.F].mean(1)[:, 2] > 0); s.paint(yellow, lambda p, c: np.array([.86, .72, .50])*(0.75+.3*c[:, :1])); s.face(0, .2, .50, .62, 28); s.again()
    # the collar: a thick ring of wax with drops, candles on it
    P = s.P; mid = np.array([0, .47, .205]); n = unit(np.array([0, 1, .5])); e1 = np.array([1., 0, 0]); e2 = unit(np.cross(e1, n)); e2 = e2*np.sign(e2[2]); d = P-mid; r = np.hypot(d @ e1, d @ e2); th = np.arctan2(d @ e1, d @ e2); flat = (np.abs(d @ n) < .03) & (r < .26)
    T = np.linspace(-np.pi, np.pi, 33); R = np.array([np.percentile(r[flat & (np.abs((th-t+np.pi) % (2*np.pi)-np.pi) < .3)], 80) for t in T]); R[-1] = R[0]; R = np.convolve(np.r_[R[-3:-1], R, R[1:3]], [.1, .2, .4, .2, .1], 'valid'); print('   neck', R[::4].round(3)); at = lambda t, out=0, up=0: mid+(e1*np.sin(t)+e2*np.cos(t))*(np.interp(t, T, R)+out)+n*up
    s.tube([at(t, .004) for t in T], [.03+.006*np.sin(t*5) for t in T], 'wax', 8)
    for t, l in ((.0, .045), (.7, .03), (-.75, .036), (1.5, .042), (-1.45, .03), (2.5, .034), (-2.6, .03)): s.blob(at(t, .012, -l*.7), [.021, l, .021], 'wax', 7, 5)
    for t, h, f in ((np.pi, .06, .13), (2.25, .045, .105), (-2.25, .05, .11), (1.35, .035, .085), (-1.35, .04, .09)): s.candle(at(t, .008, .022), n*1.0+(at(t)-mid)*1.2, .021, h, f, [0, 0, -.16])
    s.candle([0, .45, -.587], [0, 1, 0], .024, .035, .15, [0, 0, .1])
fix['vonkel_a'] = young; fix['vonkel_b'] = grown
kit.make('vonkel',
  a=dict(tall=0.58, mid=-.13, eye=(.055, .575, .235), eyew=(.024, .030), lid='#DDB183', light=1.04, vivid=0.96, glow=of('vonkel_a', 'flame'), bones='''
    hips  -      0 .20 -.19
    spine hips   0 .30 -.10
    chest spine  0 .34 .06
    neck  chest  0 .43 .11
    head  neck   0 .55 .13     > 0 .55 .33
    ear_l  head  .07 .60 .14   > .115 .66 .13
    tail1 hips   0 .12 -.28
    tail2 tail1  0 .09 -.42
    tail3 tail2  0 .13 -.54
    tail4 tail3  0 .26 -.595   > 0 .35 -.58
    x_flame tail4 0 .355 -.578 > 0 .52 -.56
    pl1 chest .07 .29 .07
    pl2 pl1   .085 .25 .14
    pl3 pl2   .06 .19 .145     > .05 .16 .13
    hl1 hips  .07 .19 -.16
    hl2 hl1   .085 .10 -.11
    hl3 hl2   .05 .045 -.16    > .045 .02 -.04'''),
  b=dict(tall=0.98, mid=-.02, eye=(.06, .635, .33), eyew=(.030, .034), lid='#C8733A', fat={'ear_l': .7, 'ear_r': .7}, light=1.04, vivid=0.96, glow=of('vonkel_b', 'flame'), bones='''
    hips  -      0 .30 -.20
    spine hips   0 .36 -.05
    chest spine  0 .38 .09
    neck  chest  0 .47 .16
    head  neck   0 .62 .20     > 0 .62 .38
    ear_l  head  .135 .715 .21 > .175 .775 .21
    tail1 hips   0 .22 -.33
    tail2 tail1  0 .17 -.46
    tail3 tail2  0 .25 -.59
    tail4 tail3  0 .36 -.615   > 0 .45 -.587
    x_flame tail4 0 .49 -.587  > 0 .64 -.57
    fl1 chest .11 .32 .11
    fl2 fl1   .115 .18 .13
    fl3 fl2   .115 .05 .15     > .115 .015 .20
    hl1 hips  .13 .27 -.17
    hl2 hl1   .17 .13 -.10
    hl3 hl2   .13 .05 -.17     > .13 .02 -.03'''))
