"""60 HOT LINES, the sound of the long film. Its one idea: a burning brush. Ink drinks every sound of the world; in that dark each stroke is steel first and fire after it, the breath of one great furnace, eight times, faster and lower;
then nothing at all but a blade that goes home. Click. The eight strokes answer one after another, and the night itself burns away. Real fire, a furnace, steel and one gong, in D. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('hot-lines'); M = Film(C.long); A, H, T = M.add, M.hit, M.tone
D1, A1, D2, A2, D3, A3, D4, A4, D5 = 36.71, 55., 73.42, 110., 146.83, 220., 293.66, 440., 587.33
BOWL = 276.; i0, n0 = C('ink runs out'), C('night: embers')

# 1 · the blade glows; ink runs out of its point and drinks the world
A('wind_wires_howl_gust', 0, 3, 0, n0, -27, .8, fi=.2, fo=.5, lo=120, hi=4000, bus='bed'); A('elec_sparkler_embers', .05, 1., 0, n0, -27, .9, fi=.3, fo=.4, lo=300, hi=8000, shape=[(0, -8), (.6, 0)]); T(0, i0 + .1, D3, -27, .4, .1, 1.5, ((1, 1), (2, .5), (3, .3), (5, .15)), 3.)
H('fire_start', i0, .04, .7, -17, .6, lo=60, hi=2600, valley=.3); A('waterfall_huge', i0, 6, 0, n0 - i0, -21, (.9, .3), fi=.2, fo=.12, lo=50, hi=3500, wide=1.4, shape=[(0, -3), (.8, 0)]); A('volcano_lava_gushing', i0, 5, 0, n0 - i0 + .2, -20, .55, fi=.15, fo=.2, lo=50, hi=1800, sat=.4)
M.drop(i0, 120, D1, -16, 1., 7, .3); T(i0, n0 - i0 - .02, D4, -27, .4, .04, .25, drive=1.4); A('thunder_reverse_swell', n0 - .01, 12.95, .9, 0, -20, .8, fi=.5, fo=.01, hi=2600)

# 2 · night. Something large breathes, and embers far behind it
s = C.every('burns through him'); g = s[0]; q = C('silence; every'); H('gong_bronze_dark', n0, .03, 2.4, -19, .55, hi=1400, fo=1., win=.12); M.drop(n0, 80, D1, -17, 1.2, 6, .5)
A('rock_breathing_like_dragon', n0 + .1, 9.4, 0, 1.5, -21, .6, fi=.3, fo=.3, lo=80, hi=2200, bus='bed'); A('fire_crackle_close', n0, 1., 0, q - n0, -30, .8, fi=.4, fo=.02, lo=400, hi=7000, wide=1.4, bus='bed'); T(n0, q - n0 - .02, D2, -26, .8, .02, 1., drive=1.5, bus='bed')
r = C('ring under him'); H('furnace_ignite_b', r, .01, .9, -19, .7, win=.03, lo=60, hi=3500, fo=.6, valley=.3); A('bison_bellow_b', r + .25, 3.57, .1, .6, -22, .45, fi=.08, fo=.3, lo=50, hi=1300, sat=.5, valley=.4)
A('fire_start', g - .02, len(clip('fire_start')) / SR - .04, .7, .0, -20, .9, back=True, fi=.5, fo=.01, lo=100, hi=5000)                                                                          # she draws breath: a fire that runs backwards

# 3 · eight strokes: steel, then flame
way = [-.6, .6, -.4, .7, -.8, .5, -.5, 0]; low = [D2, A2, D2, A1, D2, A1, D2, D1]; note = [D4, A3, D4 * 1.189, D4, A4, D4 * 1.189, D5, A4]
for i, t in enumerate(s):
    k = i / 7; big = i == 7; L = -9 + 2.5 * k; long = (.75, .6, .5, .45, .4, .35, .4, 1.6)[i]; pan = [(0, way[i]), (.2, -way[i])]
    A('whoosh_swipes', t - .02, (4.23, 1.13, 2.51, 5.91, 4.23, 1.13, 5.91, 5.91)[i], .09, .14, -17 + 2 * k, 1. + .2 * k, fi=.05, fo=.08, lo=250, hi=6500, pan=pan)
    H('sword_clash_ring_low', t, .0, long, -15 + k, .7 + .06 * (i % 3), win=.03, lo=250, hi=7500, pan=way[i], heaven=.3, eq=((3300, -5, .8), (700, 4, .8)))
    H('fire_start', t, .04, long, L, .85 + .12 * k, sat=.6, pan=way[i] * .5, valley=.3, eq=((350, 5, .8),)); H('furnace_ignite_b', t, .01, long, L - 3, 1.1 - .2 * k, win=.03, sat=.5, pan=-way[i] * .5, valley=.2)
    A('elec_weld_sparks', t, .77, .003, long * .7, -21, 1. + .1 * (i % 3), lo=500, hi=8500, pan=-way[i], fo=long * .4); H('flesh_stab_melon', t, .29, .16, -19, .7, hi=3000, sat=.5)
    M.drop(t, 170, low[i], -14 + 3 * k, long * .8, 12, .15); T(t, long + .2, note[i], -26 + 2 * k, .004, .2, parts=((1, 1), (2, .5), (3, .3), (4.1, .2)), decay=5, drive=1.5, heaven=.4)
A('fire_roaring_wide', g, 3., 0, q - g, -25, (.8, 1.1), fi=.4, fo=.02, lo=70, hi=6000, shape=[(0, -9), (s[7] - g, 0)], wide=1.3, bus='bed'); A('thunder_reverse_swell', s[7] - .01, 12.95, s[7] - s[4], .0, -18, 1.1, fi=.8, fo=.01, hi=4500)
b = s[7]; H('boom_dam_blast', b, .97, .8, -9, .85, sat=.6, hi=3500, valley=.4, win=.05); H('thunder_close_wallshaker', b, .44, .8, -10, .9, sat=.5, hi=6000, valley=.3); H('gong_tamtam_huge', b, .19, .8, -20, .5, lo=60, hi=1800, win=.2)
M.holes = [(g - .1, g - .021, -26, .02), (q, C('click') - .001, -60, .035)]                                                                                                        # the strokes hang in the air. Every sound has stopped

# 4 · the blade goes home, alone in the dark (the bus `last` does not follow the silence)
h, c = C('the blade slides'), C('click'); A('sword_draw', h + .12, .1, .0, c - h - .24, -21, .42, fi=.1, fo=.12, lo=300, hi=7000, heaven=.5, shape=[(0, -5), (.45, -1), (.6, 1)], bus='last'); A('knife_unsheathe', h, .62, .02, .45, -26, .7, lo=300, hi=6500, heaven=.4, bus='last')
T(q + .1, c - q - .22, D3 * 2, -40, .5, .05, bus='last')
H('anvil_strike_forge', c, .01, .15, -12, 1.5, lo=400, hi=9000, win=.02, heaven=.6); H('horn_clash_bighorn', c, .13, .1, -14, 1.5, lo=150, hi=5000, win=.05); M.drop(c, 170, D2, -17, .14, 18, .06); T(c, .5, D5 * 2, -27, .003, .3, parts=((1, 1), (2.76, .3)), decay=6, heaven=.7)

# 5 · the eight strokes answer, one after another; and the night burns open
m, o = C.every('lights up'), C('the night burns open')
for i, t in enumerate(m): H('fire_start', t, .04, .16, -15 + .7 * i, 1.3 + .08 * i, sat=.5, lo=120, pan=way[i]); H('ice_crack_snap', t, .75, .1, -18 + .5 * i, 1. + .06 * i, lo=300, hi=8000, pan=way[i]); T(t, .5, D4 * 2 ** ([0, 3, 5, 7, 10, 12, 15, 17][i] / 12), -25 + .7 * i, .003, .2, parts=((1, 1), (2, .4), (3, .25)), decay=5, drive=1.4, pan=way[i] * .7, heaven=.4)
A('fire_start', o - .02, len(clip('fire_start')) / SR - .04, .4, .0, -15, 1.1, back=True, fi=.3, fo=.01, lo=100, hi=6000); M.holes.append((o - .05, o - .001, -30, .015))
H('boom_dam_blast', o, .97, 2., -6, .85, sat=.7, hi=4500, valley=.5, win=.05); H('fire_start', o, .04, 1.8, -7, .55, sat=.6, valley=.4, eq=((300, 5, .8),)); H('furnace_ignite_b', o, .01, 2., -9, .6, win=.03, sat=.6, fo=1.2); H('volcano_yasur_blast', o, 6.08, 1.8, -10, 1., sat=.5, valley=.3); H('thunder_direct_hit', o, .43, 1.4, -11, .8, sat=.5, hi=6000, wide=1.3)
H('sword_clash_ring_low', o, .0, 1.8, -17, .5, win=.03, lo=200, hi=6000, heaven=.6, wide=1.5); H('gong_tamtam_huge', o, .19, 2.4, -19, .5, lo=60, hi=2200, win=.2, fo=1.4); M.drop(o, 200, D1, -7, 1.6, 7, .8, 2.3)
A('fire_roaring_wide', o + .1, 7.6, .1, 2.1, -14, (1., .7), fi=.1, fo=1.4, lo=70, hi=7000, wide=1.4, sat=.3, valley=.2)
a = C('goes up as ash'); H('rock_rubble_slide', a, 8.32, 1., -17, 1., lo=90, valley=.4, fo=.7); H('ice_slow_crack', a, 2.81, .3, -17, .7, lo=80, hi=4000, valley=.4); H('ice_slow_crack', a + .2, 3.0, .3, -19, .8, lo=80, hi=4000, pan=.5, valley=.4); H('ice_slow_crack', a + .38, 4.7, .3, -20, .9, lo=80, hi=4000, pan=-.5, valley=.4)
A('elec_sparkler_embers', a, 5., 0, C.long - a, -27, .8, fi=.4, fo=1., lo=500, hi=8500, wide=1.4, heaven=.3)

# 6 · you turn your back on it
e = C('you turn your back'); H('bowl_tibetan_long', e, .1, C.long - e, -14, D4 / 2 / BOWL, fo=.8, hi=4000, heaven=.7, win=.12, bus='last'); T(e, C.long - e, A4, -22, .3, .7, parts=((1, 1), (2, .2), (.667, .6)), beat=.8, heaven=.5, bus='last'); A('wind_wires_howl_gust', e - .6, 12, 0, C.long - e + .6, -30, .8, fi=.6, fo=.6, lo=120, hi=3500, bus='last')

if __name__ == '__main__':
    x = M.master([(s[0], -4, .3), (b, -8, .4), (o, -10, .6)], gain=-9, fade=.2, ride=[(0, 6), (n0, 6), (n0 + .1, 4), (g - .1, 3), (g, 0), (s[6], 1), (o + 1.2, 0), (a + 1.2, 5), (C.long, 4)], push=[(b - .01, 0), (b, 4), (b + .3, 2), (b + .5, 0), (o - .01, 0), (o, 6), (o + .7, 4), (o + 1.2, 0)])
    loudness(60, '60', x, C)
