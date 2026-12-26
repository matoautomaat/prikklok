"""ECHO ISLES - the centipede empress of the dark mountain. Her shape was made with a 3D generator for this game (the raw .glb stays outside the
repository: $EI_RAW/empress_b.glb). kit.py makes it small and gives it bones; here: where they are, and which loose pieces never bend.
    EI_RAW=<folder> python3 empress.py   ->   web/sky/assets/beasts/empress.pack
A pale queen as far as her waist, a body of black plates below it that goes down, back and round to her left (b1..7). Two pairs of arms:
pl/pr her hands, wl/wr the long blades that grow from her shoulders. Her legs are pieces of their own: each goes with the ring of her body it sits on."""
import numpy as np, scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
from kit import Shape, make
BONES = '''
    hips  -     -.015 .150 .185
    spine hips  -.030 .330 .235
    chest spine -.040 .560 .205
    neck  chest -.030 .705 .185
    head  neck  -.030 .760 .190    > -.030 .860 .195
    b1 hips   .050 .105 .110
    b2 b1  .150 .100 .030
    b3 b2  .215 .120 -.080
    b4 b3  .215 .145 -.200
    b5 b4  .140 .175 -.300
    b6 b5  .020 .185 -.365
    b7 b6 -.090 .160 -.390   > -.200 .125 -.405
    pl1 chest    .060 .640 .190
    pl2 pl1      .135 .560 .200    > .010 .520 .330
    pr1 chest   -.135 .640 .150
    pr2 pr1     -.190 .550 .160    > -.240 .500 .235
    wl1 chest    .070 .660 .200
    wl2 wl1      .150 .790 .230    > .345 .440 .385
    wr1 chest   -.120 .665 .100
    wr2 wr1     -.165 .790 .060    > -.400 .380 .035
    x_hair1 head -.030 .700 .110
    x_hair2 x_hair1 .010 .540 .090 > .080 .420 .080
    x_silk_l chest .120 .600 .150
    x_silkl2 x_silk_l .180 .420 .130 > .330 .300 .130
    x_silk_r chest -.140 .500 .130
    x_silkr2 x_silk_r -.260 .360 .070 > -.330 .200 .100'''
def pieces():
    sh = Shape('empress_b'); E = np.r_[sh.FW[:, :2], sh.FW[:, 1:]]; n = len(sh.P); return connected_components(sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)), False)[1]
AT = {l.split()[0]: np.array([float(x) for x in l.split()[2:5]]) for l in BONES.strip().split('\n')}
def hold():
    of, own = pieces(), {}
    def sort(P, C):
        if own: return
        for k in range(of.max()+1):
            m = of == k; q = P[m]; lo, hi, mid, c = q.min(0), q.max(0), q.mean(0), C[m].mean(0); cloth = c[2] > .4 and c[2]-c[1] > .06 or c.min() > .4
            if m.sum() < 220 and lo[1] < .13 and not cloth and hi[1] < .42:                                   # a leg, or a spike low on her body
                ring = [b for b in AT if b.startswith("b") or b in ('hips', 'spine')]; root = q[np.argsort(-q[:, 1])[:max(3, len(q)//5)]].mean(0); own.setdefault(min(ring, key=lambda b: np.linalg.norm(AT[b]-root)), []).append(k)
            elif m.sum() > 100 and mid[1] > .65 and mid[0] > .2: own.setdefault('wl2', []).append(k)
            elif m.sum() > 100 and mid[1] > .65 and mid[0] < -.24: own.setdefault('wr2', []).append(k)
            elif lo[1] > .72 and abs(mid[0]+.03) < .13 and mid[2] > .12: own.setdefault('head', []).append(k)                # the crown
    def of_bone(b): return lambda P, C: (sort(P, C), np.isin(of, own.get(b, [])))[1]
    return {b: of_bone(b) for b in AT}
violet = lambda a: np.clip((np.minimum(a[..., 0], a[..., 2])-a[..., 1]-.10)/.25, 0, 1)*np.clip((a[..., 2]-.35)/.3, 0, 1)
def paint(a):
    """Black plates that still read at night: a cold floor under them, the green a little greener, the violet edge of the blades brighter."""
    v = violet(a)[..., None]; g = np.clip((a[..., 1]-a[..., 0]-.01)/.08, 0, 1)[..., None]; a = np.array([.042, .040, .066])+a*np.array([1.16, 1.14, 1.2])
    a = a*(1-g)+a*np.array([.9, 1.5, 1.22])*g; return a*(1-v)+(a*1.15+np.array([.05, 0, .09]))*v
if __name__ == '__main__':
    make('empress', None, dict(tall=8.6, mid=.195, bones=BONES, stiff=hold(), light=1.12, vivid=1.2, lift=.9, soft=6, near=9200, middle=4400, far=1900, size=768, quality=70, paint=paint,
        glow=lambda p, c: .10+.75*violet(c)*(p[:, 1] > .35), shine=lambda p, c: .55*(c.sum(1) < .75)))
