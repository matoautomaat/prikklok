"""CHEN'S GARDEN, inside: the two statues and all the dishes (part of resto_in.py)."""
from resto_in_kit import *
fV, fB = pile('room_veranda'), pile('room_bar'); HERO_Y, HERO_S = 1.17, 1.42
# ------------------------------------------------------------------ the statues: soft shapes that grow together, then made light
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ball = [(np.cos(b)*np.sin(a), np.sin(b), np.cos(b)*np.cos(a)) for b in np.linspace(-np.pi/2, np.pi/2, 9) for a in np.linspace(0, TAU, 15)[:-1]]
class Clay:
    def __init__(self): self.b = bmesh.new()
    def hull(self, pts): v = [self.b.verts.new(p) for p in pts]; r = bmesh.ops.convex_hull(self.b, input=v); bmesh.ops.delete(self.b, geom=list({g for g in r['geom_interior'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS')
    def egg(self, c, r, M=np.eye(3)): self.hull([A3(*c)+M@(A3(*p)*A3(*(np.broadcast_to(r, 3)))) for p in ball])
    def limb(self, p, q, r, s): self.hull([A3(*p)+A3(*b)*np.broadcast_to(r, 3) for b in ball]+[A3(*q)+A3(*b)*np.broadcast_to(s, 3) for b in ball])
    def stack(self, rings, n=26):                                 # [y, half width, half depth, forward]
        L = [[self.b.verts.new((rx*np.sin(a), y, rz*np.cos(a)+(o[0] if o else 0))) for a in np.arange(n)/n*TAU] for y, rx, rz, *o in rings]
        for a, b in zip(L[:-1], L[1:]): [self.b.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i])) for i in range(n)]
        self.b.faces.new(L[0][::-1]); self.b.faces.new(L[-1])
    def done(self, voxel, faces, smooth=4):
        bmesh.ops.recalc_face_normals(self.b, faces=self.b.faces); me = bpy.data.meshes.new('c'); self.b.to_mesh(me); o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = smooth; m.factor = .5; dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons)*2; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces/n); m.use_collapse_triangulate = True; dg.update(); e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles()
        V = np.array([v.co for v in e.vertices]); N_ = np.array([v.normal for v in e.vertices]); F_ = np.array([t.vertices for t in e.loop_triangles]); bpy.data.objects.remove(o); return V, N_, F_
def stand(p, clay, r, w, h, at, yaw, scale, voxel, faces, a, smooth=4):  # the picture from the front lies on the front, the other half of it on the back
    V, N_, F_ = clay.done(voxel, faces, smooth); fn = np.cross(V[F_[:, 1]]-V[F_[:, 0]], V[F_[:, 2]]-V[F_[:, 0]]); M = turn(yaw)
    for back in (0, 1):
        f = F_[(fn[:, 2] < 0) == bool(back)]; k, i = np.unique(f, return_inverse=True); v = V[k]; s = v[:, 0]/w*(-1 if back else 1)+.5; p.add(v*scale@M.T+A3(*at), N_[k]@M.T, uvs(r, np.clip(s, .02, .98)*.5+.5*back, np.clip(v[:, 1]/h, .01, .99)), i.reshape(-1, 3), a)
w = Clay()                                                       # the clay warrior, as tall as a man, his hands behind his back
w.stack([(0, .30, .24), (.05, .30, .24), (.055, .275, .215), (.30, .262, .205), (.62, .238, .185), (.93, .205, .162), (1.0, .20, .158), (1.10, .216, .165), (1.27, .236, .172), (1.40, .222, .150), (1.475, .13, .105), (1.53, .078, .078)]); w.stack([(.955, .222, .176), (.97, .226, .18), (1.045, .222, .176), (1.055, .20, .16)])
w.stack([(1.40, .155, .14, .01), (1.47, .13, .122, .005), (1.525, .108, .102, -.01), (1.53, .08, .08)])
for s in (-1, 1): w.egg((s*.215, 1.385, 0), (.085, .075, .10)); w.limb((s*.25, 1.35, 0), (s*.335, 1.08, -.035), (.080, .08, .092), (.092, .09, .105)); w.limb((s*.335, 1.07, -.035), (s*.13, .93, -.19), (.088, .10, .095), (.06, .09, .055)); w.egg((s*.105, .03, .235), (.062, .035, .075)); w.limb((s*.10, .92, .13), (s*.14, .10, .195), .022, .034)
w.egg((0, .93, -.205), (.10, .055, .045)); tw = P['THINGS']['warrior']; stand(fV, w, 'warrior', .93, 1.90, (tw[0], F, tw[1]), tw[2], .98, .016, 900 if QUICK else 1200, shiny(.12), 3)
w = Clay(); w.stack([(1.49, .07, .072), (1.60, .058, .062)]); w.egg((0, 1.655, .004), (.086, .118, .102)); w.egg((0, 1.578, .040), (.062, .050, .064)); w.egg((0, 1.62, .066), (.066, .035, .040)) # his head apart, so it gets more points: brows, nose, cheeks, moustache, beard
w.limb((0, 1.672, .104), (0, 1.628, .122), (.010, .012, .012), (.019, .012, .014)); [w.egg((s*.090, 1.642, .0), (.015, .038, .022)) for s in (-1, 1)]; w.limb((0, 1.560, .096), (0, 1.478, .100), (.030, .02, .020), (.010, .012, .010))
for s in (-1, 1): w.limb((s*.014, 1.684, .104), (s*.062, 1.694, .080), (.012, .009, .012), (.010, .008, .012)); w.egg((s*.036, 1.662, .088), (.020, .009, .014)); w.limb((s*.008, 1.606, .114), (s*.052, 1.578, .090), (.012, .009, .010), (.008, .007, .008)); w.egg((s*.052, 1.625, .072), (.024, .024, .022))
w.egg((0, 1.592, .098), (.024, .008, .012)); w.stack([(1.712, .088, .100), (1.722, .092, .104), (1.745, .090, .102), (1.755, .074, .082), (1.785, .05, .06, -.01)]); w.egg((0, 1.81, -.012), (.056, .036, .056)); w.stack([(1.815, .040, .044, -.012), (1.885, .054, .056, -.012), (1.90, .046, .048, -.012), (1.905, .03, .03, -.012)])
stand(fV, w, 'warrior', .93, 1.90, (tw[0], F, tw[1]), tw[2], .98, .0065, 500 if QUICK else 600, shiny(.12), 2)
h_ = Clay()                                                      # the hero: a carved bearded warrior with a long blade, on rocks
rg = np.random.default_rng(4)
for i in range(13): a = i*2.39; r_ = .05+.13*np.sqrt(i/13); h_.egg((r_*np.cos(a)*1.25, .035+.02*rg.random(), r_*np.sin(a)*.8), (.07, .055+.03*rg.random(), .06))
for x, y, r_ in ((-.17, .13, .075), (-.19, .22, .06), (-.15, .29, .05), (-.20, .33, .035)): h_.egg((x, y, -.02), (r_*1.1, r_, r_))
h_.stack([(.06, .135, .10), (.12, .125, .095), (.27, .095, .078), (.36, .083, .070), (.40, .088, .074), (.47, .105, .078), (.545, .098, .066), (.575, .05, .045), (.60, .035, .035)]); h_.stack([(.345, .096, .084), (.36, .10, .087), (.385, .094, .08)])
for s in (-1, 1): h_.egg((s*.115, .525, 0), (.045, .042, .052)); h_.limb((s*.05, .22, .04), (s*.085, .075, .075), (.048, .05, .05), (.045, .03, .05))
h_.limb((.125, .51, 0), (.185, .41, .035), .038, .034); h_.limb((.185, .41, .035), (.175, .45, .115), .032, .024); h_.limb((-.125, .51, 0), (-.165, .40, .04), .038, .035); h_.limb((-.165, .40, .04), (-.045, .445, .115), .033, .022); h_.limb((-.17, .39, .02), (-.20, .24, -.01), (.03, .03, .03), (.05, .02, .018)); h_.limb((.18, .39, .02), (.215, .22, -.02), (.03, .03, .03), (.05, .02, .018))
h_.limb((.178, .06, .125), (.172, .80, .115), .009, .009); h_.hull([(.172+dx, y, .115+dz) for dx, y in ((-.012, .66), (-.05, .73), (-.055, .80), (-.02, .87), (.012, .90), (.012, .68)) for dz in (-.008, .008)]); h_.limb((.06, .10, -.05), (.0, .34, -.085), (.09, .03, .02), (.08, .03, .02))
th = P['THINGS']['hero']; hy = HERO_Y; box(fB, (th[0]-.03, hy-.07, th[1]), (.21, .07, .40), 'carve', shiny(.5), faces='xzZY'); stand(fB, h_, 'hero', .62, .90, (th[0]-.03, hy, th[1]), th[2], HERO_S, .0085, 1000 if QUICK else 1200, shiny(.4), 2)
h_ = Clay(); h_.stack([(.575, .036, .036), (.62, .030, .032)]); h_.egg((0, .652, .010), (.043, .056, .050)); h_.limb((0, .656, .056), (0, .640, .064), (.006, .008, .006), (.010, .007, .008)); h_.limb((0, .622, .048), (.012, .43, .098), (.036, .03, .022), (.014, .03, .012)); h_.limb((.0, .60, .05), (-.03, .47, .085), (.03, .02, .018), (.008, .02, .008)) # head, helmet and the long beard
for s in (-1, 1): h_.limb((s*.008, .634, .058), (s*.036, .585, .055), (.007, .006, .006), (.005, .006, .005)); h_.limb((s*.008, .670, .055), (s*.032, .679, .042), (.006, .005, .006), .005); h_.egg((s*.028, .643, .036), (.014, .014, .014)); h_.limb((s*.036, .705, -.02), (s*.080, .742, -.045), (.012, .008, .008), .005); h_.limb((s*.040, .69, -.03), (s*.062, .57, -.05), (.012, .02, .012), (.018, .02, .010))
h_.stack([(.678, .049, .056), (.690, .053, .060), (.705, .050, .056), (.722, .043, .048), (.742, .026, .030)]); h_.egg((0, .752, -.006), (.018, .026, .018)); h_.egg((0, .700, .052), (.012, .014, .010))
stand(fB, h_, 'hero', .62, .90, (th[0]-.03, hy, th[1]), th[2], HERO_S, .0042, 400 if QUICK else 520, shiny(.4), 1)

# ------------------------------------------------------------------ the dishes: plate_<kind> stays, food_<kind> gets less while you eat. Middle at 0,0,0 on the table, the eater sits on the +z side
def plate(k, r=.135): lathe(pile('plate_'+k), [(r*.55, 0), (r*.96, .016), (r, .020), (r*.97, .021), (r*.66, .008), (0, .007)], 18, (0, 0, 0), 'plate', shiny(.7), plan=2*r)
def bowl(k, r=.095, h=.065, c='porcelain', band='blue'): p = pile('plate_'+k); lathe(p, [(r*.45, 0), (r*.5, .008), (r*.82, h*.5), (r, h), (r*.965, h+.002), (r*.90, h*.72), (r*.6, h*.4)], 16, (0, 0, 0), c, shiny(.7)); lathe(p, [(r*.93, h*.78), (r*.985, h*.92)], 16, (0, 0, 0), band, shiny(.7))
def heap(k, r, h, y, tex, zoom=.9, seed=1, n=14, rings=4, rough=.22, p=None, at=(0, 0), a=shiny(.35), gl=1):   # a hill of food, uneven, the picture lies over it
    g = np.random.default_rng(seed); p = p or pile('food_'+k); V, U = [(at[0], y+h, at[1])], [(.5, .5)]
    for i in range(1, rings+1):
        for j in range(n): t = i/rings; w_ = j/n*TAU+(i % 2)*.5*TAU/n; q = r*t*(1+(.08 if i == rings else .02)*g.uniform(-1, 1)); hh = y+h*(1-t**2.2)*(1+rough*g.uniform(-1, 1)); V.append((at[0]+q*np.sin(w_), max(y, hh) if i < rings else y, at[1]+q*np.cos(w_))); U.append((.5+.5*zoom*t*np.sin(w_), .5-.5*zoom*t*np.cos(w_)))
    F_ = [[0, 1+j, 1+(j+1) % n] for j in range(n)]
    for i in range(rings-1):
        for j in range(n): o = 1+i*n; F_ += [[o+j, o+n+j, o+n+(j+1) % n], [o+j, o+n+(j+1) % n, o+(j+1) % n]]
    V, F_, U = np.array(V), np.array(F_), np.array(U); N_ = np.zeros_like(V); c = np.cross(V[F_[:, 1]]-V[F_[:, 0]], V[F_[:, 2]]-V[F_[:, 0]]); [np.add.at(N_, F_[:, i], c) for i in range(3)]; N_ /= np.linalg.norm(N_, axis=1, keepdims=True); p.add(V, N_, uvs(tex, U[:, 0], U[:, 1]), F_, a)
def bit(k, c, h, r, a=.0, yaw=0., e=2.6, nx=6, ny=3, s=None): p = pile('food_'+k); plump(p, c, h, r if s is None else s, shiny(.4), turn(yaw), e=e, nx=nx, ny=ny)
def part(r, x0, y0, x1, y1): q = reg(r); w_, h = q[2]-q[0], q[3]-q[1]; return (q[0]+x0*w_, q[1]+y0*h, q[0]+x1*w_, q[1]+y1*h)
def curl(k, x, y, z, yaw, r=.022, t=.009, c='orange'):            # a shrimp: a curved body, thin at the tail
    w_ = np.linspace(-.3, 3.9, 7); M = turn(yaw); pts = [M@A3(r*np.cos(q), 0, r*np.sin(q))+A3(x, y+.006*np.sin(q), z) for q in w_]; tube(pile('food_'+k), pts, [t*.5, t*1.05, t*1.1, t, t*.8, t*.55, t*.25], 6, c, shiny(.6)); e = pts[-1]; plump(pile('food_'+k), e, (.010, .003, .006), 'tomato', shiny(.5), turn(yaw), e=2, nx=5, ny=2)
g = np.random.default_rng(8)
plate('noodles'); heap('noodles', .098, .042, .009, 'noodle', seed=2)
for i in range(9): a = i*.7+.3; r0 = .028+.05*g.random(); w_ = np.linspace(a, a+1.9, 6); tube(pile('food_noodles'), [(r0*np.sin(q)*(1+.2*np.sin(q*3)), .012+.044*(1-(r0/.1)**2)+.006*np.sin(q*4+i), r0*np.cos(q)) for q in w_], .0036, 3, part('noodle', .40, .40, .60, .60), shiny(.5))
for i in range(5): a = i*1.26; bit('noodles', (.052*np.sin(a), .044, .052*np.cos(a)), (.015, .007, .010), part('crisp', .1, .6, .4, .9), yaw=a)
for i in range(6): a = i*1.05+.5; bit('noodles', (.036*np.sin(a), .052, .036*np.cos(a)), (.014, .003, .003), ['orange', 'stem', 'orange', 'stem', 'tomato', 'stem'][i], yaw=a*2, nx=4, ny=2)
bowl('curry', .105, .055); heap('curry', .092, .012, .036, 'curry', seed=3, rough=.6)
for i in range(6): a = i*1.05; bit('curry', (.048*np.sin(a), .048, .048*np.cos(a)), (.019, .010, .014), part('curry', .32, .30, .55, .45), yaw=a)
for i in range(6): a = i*1.05+.5; bit('curry', (.036*np.sin(a), .052, .036*np.cos(a)), (.016, .004, .005), ['red', 'stem', 'orange', 'red', 'stem', 'cream'][i], yaw=a*2.2, nx=4, ny=2)
plate('rice'); heap('rice', .090, .050, .009, 'rice', seed=4, rough=.12)
for i in range(4): a = i*1.57+.4; curl('rice', .040*np.sin(a), .054, .040*np.cos(a), a, .014, .006)
for i in range(7): a = i*.9; bit('rice', (.055*np.sin(a), .042, .055*np.cos(a)), (.005, .005, .005), ['stem', 'orange', 'stem', 'gold', 'stem', 'red', 'gold'][i], nx=5, ny=2)
plate('babi'); lathe(pile('food_babi'), [(.092, .0095), (.0, .0125)], 16, (0, 0, 0), 'babi', shiny(.8), plan=.4)
for i in range(7): x = -.060+i*.020; pp = pile('food_babi'); M = turn(.08*(i % 3-1))@np.array([[np.cos(.5), np.sin(.5), 0], [-np.sin(.5), np.cos(.5), 0], [0, 0, 1]]); plump(pp, (x, .026, .004*(i % 2)), (.0085, .016, .044), part('babi', .24+i*.07, .30, .31+i*.07, .70), shiny(.75), M, e=5, nx=8, ny=3)
for i in range(5): bit('babi', (-.05+i*.025, .043, .03-.015*(i % 3)), (.006, .002, .003), 'stem', yaw=i, nx=4, ny=2)
plate('scampi'); heap('scampi', .094, .022, .009, 'wok', seed=5, rough=.4)
for i in range(6): a = i*1.047; curl('scampi', .054*np.sin(a), .032, .054*np.cos(a), a+1.6, .022, .0098)
curl('scampi', 0, .042, 0, .6, .022, .0098)
for i in range(5): a = i*1.26+.5; bit('scampi', (.028*np.sin(a), .036, .028*np.cos(a)), (.012, .008, .010), ['dkgreen', 'orange', 'stem', 'red', 'dkgreen'][i], yaw=a, e=2.2)
p = pile('plate_dumplings'); lathe(p, [(.098, 0), (.10, .002), (.10, .043), (.093, .045), (.092, .018), (0, .018)], 18, (0, 0, 0), 'yellow', shiny(.3), s=(0, 1)); [lathe(p, [(.1015, y_), (.1015, y_+.007)], 18, (0, 0, 0), 'mud', shiny(.2)) for y_ in (.004, .034)]; lathe(p, [(.086, .019), (0, .0205)], 12, (0, 0, 0), 'stem', 0)
for i in range(6): # steamed dumplings with pleats
    a = i*TAU/5; c = (.056*np.sin(a), 0, .056*np.cos(a)) if i < 5 else (0, 0, 0); n = 10; prof = [(.019, .020), (.026, .030), (.023, .043), (.010, .053), (.004, .058), (0, .054)]; pl = pile('food_dumplings'); k0 = len(pl.V); lathe(pl, prof, n, c, part('crisp', 0, .52, 1, .98), shiny(.5)); V = pl.V[k0]; m = V-A3(*c); w_ = np.arctan2(m[:, 0], m[:, 2]); pl.V[k0] = A3(*c)+m*np.stack([1+.13*np.cos(w_*5)*(m[:, 1] > .035), np.ones(len(m)), 1+.13*np.cos(w_*5)*(m[:, 1] > .035)], -1)
bowl('soup', .090, .068, 'porcelain', 'red'); lathe(pile('food_soup'), [(.080, .050), (0, .0505)], 16, (0, 0, 0), 'broth', shiny(1), plan=.17); p = pile('plate_soup'); tube(p, [(.035, .062, .01), (.075, .078, .03), (.115, .098, .05)], [.012, .006, .006], 5, 'porcelain', shiny(.7))
for i in range(3): a = i*2.1; pl = pile('food_soup'); plump(pl, (.034*np.sin(a), .053, .034*np.cos(a)), (.020, .009, .014), part('crisp', .1, .55, .9, .95), shiny(.6), turn(a), e=2.2, nx=8, ny=3)
for i in range(6): a = i*1.05+.4; bit('soup', (.055*np.sin(a), .0525, .055*np.cos(a)), (.008, .002, .005), ['stem', 'orange', 'stem', 'dkgreen', 'stem', 'orange'][i], yaw=a, nx=6, ny=2)
plate('duck'); lathe(pile('food_duck'), [(.093, .0095), (0, .0115)], 16, (0, 0, 0), 'duck', shiny(.8), plan=.55); heap('duck', .064, .026, .010, part('duck', .1, .05, .9, .4), seed=6, rough=.3)
for i in range(4): pl = pile('food_duck'); M = turn(.1*i)@np.array([[np.cos(.30), np.sin(.30), 0], [-np.sin(.30), np.cos(.30), 0], [0, 0, 1]]); lathe(pl, [(.030, -.003), (.031, .002), (0, .003)], 14, (-.034+i*.023, .040+.003*(i % 2), 0), part('duck', .24, .32, .60, .68), shiny(.6), M=M, plan=.068)
plate('rolls'); 
for i in range(5): # spring rolls, two on top; salad and a little bowl of red sauce
    y_, z_ = (.020, -.030+i*.026) if i < 3 else (.041, -.017+(i-3)*.026); w_ = .3 if i > 2 else .1; tube(pile('food_rolls'), [(-.054*np.cos(w_)-.018, y_, z_+.054*np.sin(w_)), (-.05*np.cos(w_)-.018, y_, z_+.05*np.sin(w_)), (.05*np.cos(w_)-.018, y_, z_-.05*np.sin(w_)), (.054*np.cos(w_)-.018, y_, z_-.054*np.sin(w_))], [.003, .0125, .0125, .003], 8, part('crisp', .05, .02, .9, .46), shiny(.4))
lathe(pile('plate_rolls'), [(.016, .010), (.026, .030), (.023, .029), (.0, .024)], 10, (.072, 0, .020), 'porcelain', shiny(.6)); lathe(pile('food_rolls'), [(.022, .0275), (0, .028)], 10, (.072, 0, .020), 'red', shiny(1))
for i in range(6): a = i*1.05; bit('rolls', (.070+.016*np.sin(a), .017, -.044+.014*np.cos(a)), (.014, .008, .010), ['dkgreen', 'stem', 'stem', 'orange', 'dkgreen', 'tomato'][i], yaw=a, e=2.2)
p = pile('plate_drink'); lathe(p, [(.028, 0), (.030, .004), (.034, .135), (.032, .136)], 12, (0, 0, 0), 'ice', [shiny(1), shiny(1), shiny(1), glow(.3)]); lathe(pile('food_drink'), [(.0295, .006), (.0345, .112), (0, .113)], 12, (0, 0, 0), 'orange', [glow(.10), glow(.22), glow(.18)]); tube(p, [(.008, .02, 0), (.022, .19, -.01), (.036, .205, -.012)], .0032, 4, 'red', shiny(.6)); lathe(p, [(0, -.003), (.024, -.002), (.024, .002), (0, .003)], 12, (.034, .137, 0), 'gold', shiny(.5), M=np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.]])@turn(0)); bit('drink', (-.008, .115, .008), (.011, .009, .010), 'ice', e=4)

# the same dishes with few triangles, for tables further away
def far(k, tex, r=.135, h=.03, bowl=0, y=.009, rr=.092): p = pile('far_'+k); lathe(p, [(r*.5, 0), (r, bowl), (r*.9, bowl*.7)] if bowl else [(r*.6, 0), (r, .02), (0, .008)], 9, (0, 0, 0), 'yellow' if k == 'dumplings' else 'porcelain' if bowl else 'plate', shiny(.6), plan=None if bowl else 2*r); heap(k, rr, h, y, tex, n=8, rings=2, rough=.1, p=p)
far('noodles', 'noodle', h=.04); far('curry', 'curry', .105, .014, .055, .036); far('rice', 'rice', h=.048); far('babi', 'babi'); far('scampi', 'wok', h=.035); far('dumplings', part('crisp', 0, .52, 1, .98), .10, .02, .044, .03); far('soup', 'broth', .09, .004, .068, .048, .08); far('duck', 'duck'); far('rolls', 'crisp', h=.035)
p = pile('far_drink'); lathe(p, [(.028, 0), (.0335, .112), (0, .113)], 6, (0, 0, 0), 'orange', glow(.15)); lathe(p, [(.0335, .112), (.034, .136)], 6, (0, 0, 0), 'ice', shiny(1))
