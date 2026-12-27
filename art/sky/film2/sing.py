# Film 2, recorded: Elowen sings by the pond (46.6 to 51.9): our garden behind her, she herself as pictures with a see-through ground (art/sky/rose_her), flowers before the lens. python sing.py <out.png> <second> <folder of her pictures> [samples] [scale]
import sys, json; from garden import *; from water import surface, lily_mesh, pad_mesh; import grade, numpy as np; from PIL import Image
OUT, T, HER, N, SC = sys.argv[1], float(sys.argv[2]), sys.argv[3], int((sys.argv + [8] * 9)[4]), float((sys.argv + [1] * 9)[5])
C = json.load(open(HER + '/cam%g.json' % T)); C = C.get('%.2f' % T, C); PX, PZ, H = 15.6, 11.3, math.radians(30)
def turn(p): return (PX + p[0] * cos(H) - p[2] * sin(H), p[1] + top(PX, PZ), PZ + p[0] * sin(H) + p[2] * cos(H))
eye, to = turn(C['at']), turn(C['look']); MM = 18 / (math.tan(math.radians(C['fov'] / 2)) * 1280 / 590); bl = lambda p: (p[0], -p[2], p[1])
S = begin(samples=N, scale=SC); SUN = light(elev=25, az=-50 + 30, power=9., sky=1.2, soft=1.2, top='#2f78d2', low='#b9d3ee', clouds=.7); V = View(eye, to, MM, 1.5)
R = lay(V, T, grass=.8, flowers=1.); w = surface(size=PO['r'] + 1.2, calm=1.5, glint=60.); w.location = (PO['x'], -PO['z'], WATER); u = R.uniform
lm = mat('lilym', rough=.45, thin=.42, make=vc); pm = mat('padm', rough=.5, thin=.12, make=vc); pd = [pad_mesh(pm, i) for i in range(3)]; ll = [lily_mesh(lm, i) for i in range(2)]
for i in range(26): a = u(0, 6.3); r = u(1.6, 5.1); x, z = PO['x'] + r * cos(a), PO['z'] + r * sin(a); put(R.choice(pd), (x, -z, WATER + .01), (0, 0, u(0, 6)), u(.2, .34)); i % 3 == 0 and put(R.choice(ll), (x, -z, WATER + .04), (0, 0, u(0, 6)), .17)
bm = mat('hang', rough=.5, thin=.55, make=vc); sp = [spray(bm, 60 + i, 34, size=.16, blossom=True) for i in range(4)]
for s in (-1, 1):  # boughs of blossom behind her, hanging in from above
    for i in range(30): k = i / 29; p = turn((s * mix(2.9, .9, k) + u(-.12, .12), 2.75 - .55 * k * k + u(-.14, .14) - .1 * (s > 0), -3.4 + u(-.3, .3))); put(R.choice(sp), bl(p), (u(-.6, .6), u(-.6, .6), u(0, 6)), u(.8, 1.3))
pt = mat('petals', rough=.5, thin=.5, make=vc); petals(60, (PX - 3, PX + 4, .3, 3.2, PZ - 6, PZ - .8), T, pt, size=.04)
o = lens(bl(eye), bl(to), MM, focus=(Vector(turn((0, 1.4, .1))) - Vector(eye)).length, stop=1.7, roll=C.get('roll', 0)); front(0, 0, 0, 999); at(T); back = OUT[:-4] + '_back.png'; shoot(back, sun=SUN, haze=(11., 70., .22), hazecol=(1., .90, .72), expo=1.8, ray=.7, sat=1.3, smooth=2.5)
# before the lens: only flowers, on nothing
CLOCK.clear(); HOLD.clear(); MOVE.clear(); S = begin(samples=N, scale=SC); light(elev=25, az=-20, power=9., sky=1.2, top='#3f8fe6'); o = lens(bl(eye), bl(to), MM, focus=(Vector(turn((0, 1.4, .1))) - Vector(eye)).length, stop=1.7, roll=C.get('roll', 0)); pt = mat('petals', rough=.5, thin=.5, make=vc)
fm = mat('fl', rough=.5, thin=.45, make=vc); K = [flower(k, fm, i) for i, k in enumerate(['rose', 'corn', 'daisy', 'rose', 'lupin', 'daisy'])]
for i in range(34): s = -1 if i % 2 else 1; z = u(.78, 1.25); x = s * z * u(.24, .46); y = C['at'][1] - z * (.215 - .30 * max(0, abs(x) / z - .26)) + u(-.05, .012); z = C['at'][2] - z; p = turn((C['at'][0] + x, y, z)); k = K[i % 6]; h = max(v.co.z for v in k.vertices); put(k, (p[0], -p[2], p[1] - h * .92), (u(-.2, .2) + .04 * sin(T * 1.5 + i), u(-.2, .2), u(0, 6)), 1.)
petals(7, (eye[0] - .35, eye[0] + .35, eye[1] - .25, eye[1] + .25, eye[2] - 1.1, eye[2] - .7), T, pt, 21, .016)
front(0, 0, 0, 999); at(T); S.render.film_transparent = True; f = S.render.image_settings; f.media_type = 'IMAGE'; f.file_format = 'PNG'; f.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = -.55; S.render.filepath = OUT[:-4] + '_near.png'; bpy.ops.render.render(write_still=True)
grade.lay(back, HER + '/her%05.2f.png' % T, HER + '/glow%05.2f.png' % T, S.render.filepath, OUT, HER + '/front%05.2f.png' % T)
