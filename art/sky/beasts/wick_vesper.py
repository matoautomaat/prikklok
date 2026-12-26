"""THE HUNDRED WICKS - Pale Vesper, the priest who wears the faces of who came before: a long split mask, dead antlers wide as a tree with
the lights of the dead in them, three more masks hanging in its cloak, a second pair of arms folded in prayer, and no feet. Trunk, arms and
lantern are those of the Hollow Cantor, stretched; the rest is built here (wick_make.py)."""
from wick_make import *
from kit import make
from wick import smooth
def mask(at, size, yaw=0, tip=0, crack=True): # a long pale face: hollow eyes with a light far inside, a mouth like a cut
    def f(u, v): a = (u-.5)*2; h = 1-2*v; w = .5*np.sqrt(np.clip(1-np.abs(h)**2.4, 0, 1))*(1+.16*h); return a*w, h*.95, .34*(1-a*a)*(1-.35*h*h)-.05*np.exp(-((np.abs(a)-.42)**2/.03+(h-.12)**2/.03))+.10*np.exp(-(a*a/.02+(h+.02)**2/.12))
    put = lambda q: moved(q, lambda V: turned(turned(V*size, 'x', tip), 'y', yaw)+at); o = [put(sheet(f, 9, 9, 'bone', True))]
    for s in (-1, 1): o += [put(tube([(s*.36, .20, .27), (s*.20, .11, .335), (s*.09, .05, .335)], [.02, .075, .015], 'hollow', 6, .5)), put(tube([(s*.25, .125, .375), (s*.18, .10, .385)], [.026, .02], 'ghost', 5))]
    o.append(put(tube([(-.20, -.50, .25), (0, -.46, .335), (.20, -.52, .25)], [.0, .05, .0], 'hollow', 6, .5)))
    if crack: o.append(put(tube(curve([(.10, .92, .16), (.03, .60, .30), (.12, .36, .33), (.07, .06, .36), (.17, -.22, .30), (.10, -.50, .32), (.16, -.86, .14)], 12), [.022, .03, .016, .028, .02], 'hollow', 4, .5)))
    return o
def shape():
    M = Body('wickcantor'); V = M.V; x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]
    M.cut(((y > .775) | ((y > .735) & (x > .07)))); M.cut((M.V[:, 1] > .69) & (M.V[:, 2] > .055) & (np.abs(M.V[:, 0]) < .075)); M.cut(M.V[:, 1] < .11)                             # head and antlers; the feet
    def long(V): V = V.copy(); y = V[:, 1]; V[:, 1] = np.where(y < .44, .44-(.44-y)*1.05, y); V[:, 0] *= 1+.10*soft(y, .42, .60)+.35*soft(y, .34, .08); V[:, 2] = V[:, 2]*(1+.6*soft(y, .34, .08)); return V
    M.bend(long); neck = np.array([0, .75, .015]); face = np.array([0, .845, .085])
    M.add(tube(curve([neck+[0, -.04, 0], neck+[0, .05, .01], face+[0, .02, -.03]], 6), [.05, .042, .05], 'horn', 7)); M.add(*mask(face, .15, 0, 8))
    # the hood behind the face, open in front, falling into a cloak
    def hood(u, v): a = (u-.5)*4.3; r = .105+.03*np.sin(v*np.pi)+.13*soft(v, .5, 1); return np.sin(a)*r*(1+.25*soft(v, .6, 1)), .985-.30*v-.06*np.abs(a)/2.1*(1-v)+.018*np.cos(a*7)*v, .035-np.cos(a)*r*.95-.02*v
    M.add(sheet(hood, 11, 7, 'cloak', True))
    # antlers: two dead trees; each branch ends in a small green light
    for s in (-1, 1):
        S = lambda *q: [np.array([s*a, b, c]) for a, b, c in q]; main = curve(S((.055, .93, .02), (.16, 1.03, -.02), (.30, 1.07, -.02), (.40, 1.18, .02), (.43, 1.33, .05)), 13); M.add(tube(main, [.026, .021, .018, .013, .003], 'horn', 6))
        twigs = [((.16, 1.03, -.02), (.15, 1.15, .0), (.19, 1.27, .04)), ((.25, 1.055, -.02), (.27, 1.18, -.03), (.25, 1.34, -.01)), ((.32, 1.08, -.01), (.43, 1.07, .03), (.52, 1.12, .08)), ((.38, 1.15, .01), (.50, 1.21, .0), (.56, 1.31, .02)), ((.24, 1.05, -.02), (.29, .97, .03), (.37, .92, .07)), ((.12, 1.0, .0), (.09, 1.10, .03), (.10, 1.20, .06))]
        for t in twigs: c = curve(S(*t), 7); M.add(tube(c, [.013, .009, .002], 'horn', 5))
        for t in (twigs[0], twigs[2], twigs[4]): e = S(t[-1])[0]; M.add(tube([e+[0, -.05, 0], e+[0, -.032, 0], e+[0, 0, 0], e+[0, .036, 0]], [.0, .017, .015, .0], 'ghost', 5)); M.add(tube([e+[0, -.004, 0], e+[0, -.05, 0]], [.003, .003], 'horn', 3))
        # the arms that pray: thin, long, held before the breast above the lantern
        arm = curve(S((.105, .665, .03), (.17, .53, .10), (.10, .59, .19), (.015, .69, .215)), 11); M.add(tube(arm, [.026, .017, .02, .014, .017], 'bone', 6)); e = arm[-1]
        for k in range(4): M.add(tube(curve([e+[0, 0, .004*k], e+[s*.004, .05, .014*k-.012], e+[s*(.002), .095-.008*abs(k-1.5), .02*k-.02]], 5), [.0085, .007, .0015], 'bone', 4))
        # what trails: long strips of the cloak, and the faces it took hang in it
        for i, (a, l) in enumerate(((.07, .32), (.12, .37), (.165, .34))):
            def strip(u, v, a=a, l=l, i=i): w = .055*(1-.75*v); q = v*1.0; return s*(a+(u-.5)*w*2+(.03+.10*i)*q**1.4+.02*np.sin(v*5+i)), .60-l*1.6*q, -.075+.03*i*(1-q)-.13*q+.025*np.sin(v*6+i*2)
            M.add(sheet(strip, 3, 9, 'cloak', s > 0))
    for at, size, yaw, tip in (((.165, .42, .075), .068, 26, 4), ((-.15, .32, .085), .075, -24, -3), ((.075, .235, .10), .06, 10, 3)): M.add(*[p for p in mask(np.array(at), size, yaw, tip, False)])
    M.save('vesper')
A = '''
    hips  -      0 .47 -.03
    spine hips   0 .56 -.03
    chest spine  0 .67 -.02
    neck  chest  0 .75 .015
    head  neck   0 .85 .06     > 0 .90 .13
    x_lamp chest 0 .62 .085    > 0 .50 .09
    x_robe hips  0 .30 -.04    > 0 .06 -.06
    x_faces hips 0 .38 .04     > 0 .22 .07
    x_pray chest 0 .60 .13     > 0 .76 .215
    x_tail_l hips .13 .44 -.09 > .24 .04 -.19
    pl1 chest .11 .70 -.02
    pl2 pl1   .20 .58 .0
    pl3 pl2   .285 .50 .03     > .335 .44 .07
    x_sleeve pl2 .24 .42 .0    > .23 .28 -.03'''
def glow(p, c): r, g, b = np.moveaxis(np.asarray(c, float), -1, 0); y, z = p[:, 1], p[:, 2]; return np.maximum(np.clip((g-np.maximum(r, b))/.10, 0, 1), ((np.minimum(np.minimum(r, g), b) > .42)&(y > .68)&(z > .05))*.2)
def robe(a): l = a.mean(-1, keepdims=True); k = 1-np.clip(l/.45, 0, 1); return np.clip(a+k*(np.array([.075, .05, .125])+a*.9), 0, 1)
heads = lambda p, c: (p[:, 1] > .775)&((p[:, 1] > .90) | (np.abs(p[:, 0]) < .16))
pray = lambda p, c: (p[:, 1] > .52)&(p[:, 1] < .80)&((p[:, 2] > .135) | ((np.abs(p[:, 0]) > .085)&(np.abs(p[:, 0]) < .19)&(p[:, 2] > .055)))
if __name__ == '__main__':
    shape(); make('vesper', None, dict(tall=4.62, bones=A, stiff={'head': heads, 'x_pray': pray, 'x_faces': lambda p, c: (p[:, 2] > .078)&(p[:, 1] < .50)&(p[:, 1] > .17)}, near=6800, middle=3300, far=1500, quality=80, light=1.12, lift=.6, vivid=1.25, soft=5, paint=robe, glow=glow))
