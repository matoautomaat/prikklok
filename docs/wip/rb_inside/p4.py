D='/home/user/prikklok/'
def patch(p, L):
    s=open(D+p).read()
    for a,b in L:
        assert a in s, a[:90]
        s=s.replace(a,b,1)
    open(D+p,'w').write(s)
patch('art/sky/resto_in.py',[
("for i in range(3): e = A3(np.cos(i*1.05), .0, np.sin(i*1.05))*.04; [quad(p, g_-e*k+A3(0, .03, 0), 2*e*k, (e[2]*.5, .11, e[0]*.5), 'leaf') for k in (1, -1)]",
 "for i in range(4): e = A3(np.cos(i*1.6), 0, np.sin(i*1.6)); w = A3(-e[2], 0, e[0])*.016; a_, b_, t_ = g_+A3(0, .03, 0)-w, g_+A3(0, .03, 0)+w, g_+e*.045+A3(0, .105+.02*(i % 2), 0); p.add([a_+e*.01+A3(0, .03, 0), b_+e*.01+A3(0, .03, 0), t_, g_], [(e[0], .6, e[2])]*4, uvs('leaf', [0, 0, 1, 0], [0, 1, .5, .5]), [[0, 1, 2], [1, 0, 2], [3, 1, 0]], 0)"),
("def quad(p, o, u, v, r, a=0., nu=1, nv=1, s=(0, 1), t=(0, 1)):","def quad(p, o, u, v, r, a=0., nu=1, nv=1, s=(0, 1), t=(0, 1), B=None):"),
("q, a, B)\ndef turn","q, a, B if B_ is None else B_)\ndef turn"),
("    o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v)","    B_ = B; o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v)"),
("            quad(p, o, d*(b-a), A3(0, hi-lo, 0), r, g, s=s, t=t)\n","            cx_, cy_ = lambda q: min(max(q, .14), L-.14), lambda q: q+(.10 if q < y0+.05 or q == lo == DADO else -.10 if q > y1-.05 or q == hi == DADO else 0); quad(p, o, d*(b-a), A3(0, hi-lo, 0), r, g, s=s, t=t, B=np.array([A3(x0, 0, z0)+d*cx_(e)+A3(0, cy_(y), 0) for y in (lo, hi) for e in (a, b)]))\n"),
("quad(fB, (B['box'][0]-k, F+.01, za), (-.03+.06*(i % 2), 0, 2*bw/n), (k, by-F-.02, 0), 'grey', 0)","quad(fB, (B['box'][0]-k, F+.01, za), (-.03+.06*(i % 2), 0, 2*bw/n), (0, by-F-.02, 0), 'grey', 0)"),
("(hw, .01, bw), 'grey', shiny(.1)","(hw+.035, .01, bw), 'grey', shiny(.1)"),
(".016, 900 if QUICK else 1500, shiny(.25), 3)",".016, 900 if QUICK else 1500, shiny(.12), 3)"),(".0065, 500 if QUICK else 800, shiny(.25), 2)",".0065, 500 if QUICK else 800, shiny(.12), 2)"),
("out.append(dict(name=k, V=q['V']/(4 if big else 1/4)","out.append(dict(name=k, V=(np.round(q['V'], 3) if k.startswith('room') else q['V'])/(4 if big else 1/4)"),
("quality=80, method=6","quality=77, method=6"),
])
patch('web/sky/echo/resto_in.js',[("alb * (light * 0.30 + m * (0.45","alb * (light * 0.42 + m * (0.45")])
