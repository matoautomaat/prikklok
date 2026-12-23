exec(open('/tmp/claude-0/s/315604982439/scratchpad/r2_head/patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'head.py',[
("patch('brow', ex, ey, 4, 1, q, 'brow', p['brown'] / 1000, .0030)","patch('brow', ex, ey, 6, 2, q, 'brow', p['brown'] / 1000, .0034)"),
("patch('smile', 0., my, 4, 1, 1, 'smile', 0., .0016); patch('talk', 0., my, 4, 2, 1, 'talk', -.004, .0018)","patch('smile', 0., my, 6, 2, 1, 'smile', 0., .0026); patch('talk', 0., my, 4, 3, 1, 'talk', -.004, .0028)"),
])
t=open(D+'cloth.py').read(); i=t.index("def w_skirt(s, wide=.075):"); j=t.index("# ------------------------------------------------------------------ hands")
t=t[:i]+'''def w_skirt(s, wide=.075, hem=.30):
    """over both legs. Who sits: the cloth in front lies down on the thighs (and does not stand off like a bell), what hangs below the knee goes with
    the shins; hem above .48: the cloth behind lies on the seat"""
    H, K = s.at['thl'][1], s.at['shl'][1]
    def f(V):
        y, z = V[:, 1], V[:, 2]; h = step(.755, .905, y); k = step(.52, .40, y); l = step(-wide, wide, V[:, 0]); d = np.maximum(H - y, 0); fr = step(-.09, .08, z)
        w = np.clip((.068 + d) / (np.maximum(z, .02) + d + 1e-6), .45, 1); t = (1 - h) * (1 - k) * (1 - fr * (1 - w)); u = (1 - h) * k; g = 1 - t - u
        if hem > .48: b = np.clip((d - .07) / (H - K), 0, .6) * (1 - h); u = u * fr + b * (1 - fr); t = t * fr; g = 1 - t - u
        return dict(hips=g, thl=t * l, thr=t * (1 - l), shl=u * l, shr=u * (1 - l))
    return f

'''+t[j:]; open(D+'cloth.py','w').write(t)
edit(D+'cloth.py',[
("return s.wrap(ys, P, rect, n or dense(s.lo, 18, 9), W or w_skirt(s, wide), 0, gap, half, 2.1, lip=(lip, 0) if not s.lo else (0, 0), wave=wave)",
 "r = s.wrap(ys, P, rect, n or dense(s.lo, 18, 9), W or w_skirt(s, wide, ys[0]), 0, gap, half, 2.1, lip=(lip, 0) if not s.lo else (0, 0), wave=wave); s.lo or both(s, lambda V: V[:, 1] < ys[0] + (.13 if ys[0] > .48 else .06)); return r"),
("def dense(lo, a, b): return b if lo else a\n",'''def dense(lo, a, b): return b if lo else a
def both(s, near, k=1):
    """the last k pieces are seen from the inside too, where near(points) says so"""
    for i in range(1, k + 1): f = s.F[-i]; V = s.V[-i]; g = f - f.min(); m = near(V[g].mean(1)); s.F[-i] = np.r_[f, f[m][:, ::-1]]
'''),
])
t=open(D+'cloth_who.py').read()
a="FP = curve(F_); s.band("; assert t.count(a)==1; i=t.index('def g03():'); j=t.index('def g07():'); q=t[i:j]; q=q.replace('w_skirt(s)','w_skirt(s, .075, .505)'); t=t[:i]+q+t[j:]
a="(.945, .090, .090)]); cuffs(s, CF"; assert t.count(a)==1; t=t.replace(a,"(.945, .090, .090)]); s.lo or both(s, lambda V: np.abs(V[:, 0]) + (V[:, 1] < 1.0) * .1 > .45, 2); cuffs(s, CF")
open(D+'cloth_who.py','w').write(t)
f=P2='/tmp/claude-0/s/315604982439/scratchpad/r2_head/new_do.py'
edit(f,[
("H.mass(lambda b: -44., n=11, depth=.008, open=window(low=.008, hang=.004, line=.006), zig=5.)","H.mass(lambda b: -44., n=13, depth=.009, open=window(low=.008, hang=.004, line=.006), zig=3., wave=(3., .003, 1.))"),
])
