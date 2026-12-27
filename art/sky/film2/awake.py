# Film 2, recorded: the whole forest awake (31.75 to 36.8). python awake.py <out.png> <second of the song> [samples] [scale]
import sys; from garden import *; from water import surface
OUT, T, N, SC = sys.argv[1], float(sys.argv[2]), int((sys.argv + [8] * 9)[3]), float((sys.argv + [1] * 9)[4])
S = begin(samples=N, scale=SC); SUN = light(elev=30, az=float(os.environ.get('AZ', -84)), power=7.5, sky=1.2, clouds=.8, soft=1.2, top='#1f74e6', low='#cfe4f7')
g = ease((T - 31.75) / 5.); eye = (mix(-5.2, 1.5, g), mix(7.4, 5.2, g), mix(38.5, 29.5, g)); to = (mix(1.6, 1.2, g), mix(2.9, 4.2, g), -6); MM = 19; V = View(eye, to, MM)
lay(V, T); w = surface(size=PO['r'] + 1.2, calm=.7, blue=.6); w.location = (PO['x'], -PO['z'], WATER)
pm = mat('petals', rough=.5, thin=.5, make=vc); petals(170, (-14, 16, .5, 9, 16, 36), T, pm, size=.05); petals(26, (eye[0] - 1.6, eye[0] + 1.6, eye[1] - 1.1, eye[1] + .9, eye[2] - 2.6, eye[2] - 1.0), T, pm, 11, .028)
butterflies(7, lambda i, t: (eye[0] - 2.4 + i * .95 + .3 * sin(t * 1.2 + i), eye[1] - 1.55 + .35 * sin(t * 1.9 + i * 2), eye[2] - 5.2 - (i * 1.7) % 3), T, size=.085)
def bl(p): return (p[0], -p[2], p[1])
lens(bl(eye), bl(to), MM, focus=22, stop=2.); front(0, 0, 0, 999); at(T); import time; t0 = time.time(); shoot(OUT, sun=SUN, haze=(22., 110., .55), expo=1.5, ray=.6); print('seconds', round(time.time() - t0, 1))
