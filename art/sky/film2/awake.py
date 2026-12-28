# Film 2, recorded: the whole forest awake (31.75 to 36.8). python awake.py <out.png | folder> <second of the song> [samples] [scale] [how many pictures] [pictures a second] [seed: 0 stays, 1 changes with the picture]
import sys, time; from garden import *; from water import surface
A = sys.argv + [None] * 9; OUT, T0, N, SC, NP, FPS, SEED = A[1], float(A[2]), int(A[3] or 10), float(A[4] or 1), int(A[5] or 1), float(A[6] or 24), int(A[7] or 0)
S = begin(samples=N, scale=SC); SUN = light(elev=30, az=-102, power=8., sky=1.15, clouds=.8, soft=1.2, top='#1f74e6', low='#cfe4f7'); MM = 19
def way_(T): g = ease((T - 31.75) / 5.); return (mix(-3.6, 1.8, g), mix(7.4, 5.2, g), mix(38.5, 29.5, g)), (mix(1.6, 1.2, g), mix(2.9, 4.2, g), -6)
bl = lambda p: (p[0], -p[2], p[1]); t0 = time.time(); eye, to = way_(T0); lay(View(eye, to, MM, 1.35), T0); w = surface(size=PO['r'] + 1.2, calm=.7, blue=.6, glint=14.); w.location = (PO['x'], -PO['z'], WATER)
pm = mat('petals', rough=.5, thin=.5, make=vc); petals(170, (-14, 16, .5, 9, 16, 36), T0, pm, size=.05); petals(26, (eye[0] - 1.6, eye[0] + 1.6, eye[1] - 1.1, eye[1] + .9, eye[2] - 2.6, eye[2] - 1.0), T0, pm, 11, .028)
butterflies(7, lambda i, t: (eye[0] - 2.4 + i * .95 + .3 * sin(t * 1.2 + i), eye[1] - 1.55 + .35 * sin(t * 1.9 + i * 2), eye[2] - 5.2 - (i * 1.7) % 3), T0, size=.085)
front(0, 0, 0, 999); print('built', round(time.time() - t0, 1), len(bpy.data.objects), flush=True)
for i in range(NP):
    T = T0 + i / FPS; f = OUT if NP == 1 else os.path.join(OUT, '%05d.png' % round(T * FPS))
    if NP > 1 and os.path.exists(f): continue
    t0 = time.time(); e, l = way_(T); lens(bl(e), bl(l), MM, focus=22, stop=2.); move(T); at(T); S.cycles.seed = round(T * FPS) if SEED else 0
    shoot(f, sun=SUN, haze=(24., 120., .42), hazecol=(1., .92, .68), expo=1.5, ray=0., at=(-.12, -.42), beams=.55, t=T); print('seconds', round(time.time() - t0, 1), flush=True)
