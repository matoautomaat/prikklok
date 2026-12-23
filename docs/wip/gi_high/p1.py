f='/home/user/prikklok-giants/art/sky/beasts/donderwiek.py'; s=open(f).read()
a=s.index("        def at(u, v, up=0)"); e=s.index("def on(b, p, out=.0)")
s=s[:a]+'''        def at(u, v): w = wide*(.32+.68*np.sin(np.pi/2*min(1, v/grow)) if v < grow else np.sqrt(max(0, 1-((v-grow)/(1.004-grow))**1.7))); q = (u-.5)*2; return a+d*v+down*v*v*(1-.4*v)+x*q*w*.5+f*(1-q*q)*cup*wide*.5
        P = np.array([[at(i/m, j/n) for j in range(n+1)] for i in range(m+1)]); U, T = np.meshgrid(np.linspace(0, 1, m+1), np.linspace(0, 1, n+1), indexing='ij'); up = (1-(2*U-1)**2)*np.minimum(1, 6*(1-T))*thick*.5; I = np.arange((m+1)*(n+1)).reshape(m+1, n+1); o, r, u_, l = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); F = np.r_[np.c_[o, r, u_], np.c_[o, u_, l]]
        for h in (1, -1):                                                  # its front and its back: two leaves that meet at the edge
            Q = P+f*(h*up)[..., None]; c = np.cross(Q.reshape(-1, 3)[F[:, 1]]-Q.reshape(-1, 3)[F[:, 0]], Q.reshape(-1, 3)[F[:, 2]]-Q.reshape(-1, 3)[F[:, 0]]); g = F if (c @ f).sum()*h > 0 else F[:, ::-1]; b.piece(name, Q.reshape(-1, 3), g, np.c_[U.ravel(), T.ravel()], skin, fine=fine, turn=False)
            if light:
                R, G = [], []
                for j, v in enumerate((.04, .3, .56, .82)): y = at(.5, v)+f*h*(thick*.5+.003); k = light*(1, 1, .75, .1)[j]; R += [y-x*k, y+x*k]
                for j in range(3): G += [[2*j, 2*j+1, 2*j+3], [2*j, 2*j+3, 2*j+2]]
                c = np.cross(R[1]-R[0], R[3]-R[0]) @ f*h; b.piece('quill', R, np.array(G) if c > 0 else np.array(G)[:, ::-1], np.zeros((8, 2)), 'light', turn=False)
def spike(b, name, pts, rad, skin, n=5, more=2, fine=False):
    """A small horn, open where it stands in the skin: Blender can lay it flat, however small it is."""
    from _raw import path
    A, R, T = path(pts, rad, more); D = unit(np.gradient(A, axis=0)); a = unit(np.cross(D[0], [.3, .2, .9])); X, F = [], []
    for p, d, r in zip(A[:-1], D, R):
        a = unit(a-d*(a @ d)); c = np.cross(d, a); X += [p+(a*np.cos(w)+c*np.sin(w))*r for w in np.arange(n)/n*2*np.pi]
    X.append(A[-1]); m = len(A)-1
    for j in range(m):
        for i in range(n): o, k = j*n+i, j*n+(i+1) % n; F += [[o, k, m*n]] if j == m-1 else [[o, k, k+n], [o, k+n, o+n]]
    b.piece(name, X, F, np.c_[np.zeros(len(X)), np.r_[np.repeat(T[:-1], n), 1]], skin, fine=fine, turn=False)
'''+s[e:]
import re
s=s.replace("b.tube('tongue', [(0, .772, .33), (0, .778, .41), (0, .768, .462)], [.016, .013, .003], 'light', 6, 2, flat=.6)","spike(b, 'tongue', [(0, .772, .33), (0, .778, .41), (0, .768, .462)], [.016, .013, .003], 'light')")
s=s.replace("b.tube('beak', [(x, y, z), (x*.98, y-.017, z+.004), (x*.92, y-.034+i*.002, z+.012)], [.012, .008, .001], 'horn', 4, 1, fine=True)","spike(b, 'beak', [(x, y, z), (x*.98, y-.017, z+.004), (x*.92, y-.034+i*.002, z+.012)], [.012, .008, .001], 'horn', 4, 1, fine=True)")
s=s.replace("b.tube('claw3',","spike(b, 'claw3',").replace("[.021, .014, .001], 'horn', 6, 2)","[.021, .014, .001], 'horn', 6)")
s=s.replace("[(0, -r), (r, 0), (0, r*.8)], 'light', p, unit(V(s, .15, .4)), n=8, more=2)","[(r, -r*.6), (r, 0), (0, r*.8)], 'light', p, unit(V(s, .15, .4)), n=8, more=2)")
s=s.replace("b.tube('bolt', Z([main[i]]+pts), np.linspace(.013, .002, len(pts)+1), 'light', 5, 2)","spike(b, 'bolt', Z([main[i]]+pts), np.linspace(.013, .002, len(pts)+1), 'light')")
open(f,'w').write(s)
