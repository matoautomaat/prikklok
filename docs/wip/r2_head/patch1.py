p='/home/user/prikklok-r2/art/sky/crowd_parts/hair_volume.py'; t=open(p).read(); n=t.count
def rep(a,b):
    global t
    assert a in t, a[:60]; t=t.replace(a,b,1)
rep("s.low = 1.2\n","s.low = 1.2; s.made = HAIR\n")
rep("""        if m['open'] is not None: R = np.array(sorted(m['open'])); io = np.maximum(np.abs(X) - np.interp(Y, R[:, 0], R[:, 1]), np.interp(Y, R[:, 0], R[:, 2]) - Z); d = smax(d, -io, .007)""","""        if m['open'] is not None: # a dict: another window on their left (1) than on their right (-1)
            w = lambda R: (lambda R: np.maximum(np.abs(X) - np.interp(Y, R[:, 0], R[:, 1]), np.interp(Y, R[:, 0], R[:, 2]) - Z))(np.array(sorted(R))); io = w(m['open']) if not isinstance(m['open'], dict) else np.where(X > 0, w(m['open'][1]), w(m['open'][-1])); d = smax(d, -io, .007)""")
rep("S.ravel()[first], HAIR)","S.ravel()[first], s.made); s.done = True")
rep("""painted lock by lock\"\"\"\n""","""painted lock by lock\"\"\"\n        if s.done: return\n""")
rep("inside = ((V - Q[i]) * M[i]).sum(1) < -.004","inside = ((V - Q[i]) * M[i]).sum(1) < -.004\n        y = V[:, 1]; r = np.hypot(V[:, 0], V[:, 2] + .012); inside |= (y < 1.25) & (r < s.p['neck'] * .95); inside |= (y < 1.165) & ((V[:, 0] / np.interp(y, [1.0, 1.08, 1.165], [.092, .100, .075])) ** 2 + ((V[:, 2]) / np.interp(y, [1.0, 1.08, 1.165], [.066, .070, .052])) ** 2 < 1)    # skull, neck and breast fill it")
open(p,'w').write(t)
p='/home/user/prikklok-r2/art/sky/crowd_parts/head.py'; t=open(p).read()
rep("from hair_kit import Hair\n","from hair_volume import Vol\n")
rep("H = Hair(p, lo); HH.STYLE[p['style']](H, p); return H","H = Vol(p, lo); HH.STYLE[p['style']](H, p); H.finish(); return H")
open(p,'w').write(t)
