D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b in L:
        assert a in s, a[:90]
        s=s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('art/sky/resto_in.py',[
("for k, q in parts.items():\n","for k, q in parts.items():\n    bad = np.linalg.norm(q['N'], axis=1) < .5; q['N'][bad] = (0, 1, 0); e = q['V'][q['F']]; l = np.linalg.norm(e-np.roll(e, 1, 1), axis=2).max(1); [print('LONG', k, e[i].round(2).tolist()) for i in np.where((l > 8.5) | (e[..., 0].max(1) > .4))[0][:4]]\n"),
("; bad = np.linalg.norm(q['N'], axis=1) < .5; q['N'][bad] = (0, 1, 0); print(k, 'points without a direction:', bad.sum()) if bad.any() else None",""),
])
patch('web/sky/echo/resto_in.js',[("N = normalize(vN),","N = normalize(vN + E * 1e-4),")])
