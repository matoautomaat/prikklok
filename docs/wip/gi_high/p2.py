f='/home/user/prikklok-giants/art/sky/beasts/donderwiek.py'; s=open(f).read()
a=s.index("def on(b, p, out=.0)"); e=s.index("S, E, W, H = V(")
s=s[:a]+'''def on(b, p, out=.0, way=(0, 0, -1)):
    """Where you meet the flesh when you go `way` from here; then `out` above it."""
    p = np.array(p, float); way = unit(V(*way)); X = p[:, None]+way*np.arange(0, .4, .003)[None, :, None]; d = b.field(X.reshape(-1, 3)).reshape(len(p), -1) < 0; q = X[np.arange(len(p)), d.argmax(1)]; return q+b.slope(q)*out
'''+s[e:]
s=s.replace("p = on(b, [(s*x, y, z)])[0]","p = on(b, [(s*(x+.1), y, z)], way=(-s, 0, 0))[0]")
open(f,'w').write(s)
