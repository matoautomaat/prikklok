"""49 COLD LINES, the sound of the long film. Its one sound: a frozen lake that gives way. Every one of the twelve strokes is such a crack (real lake ice: the high tones run ahead, the low ones fall after them),
each a little higher and quicker, the twelfth is the great boom of the whole lake. Then nothing but the ice that sings. A blade slides home, a click, and the picture breaks. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('cold-lines'); M = Film(C.long); A, H, T, P = M.add, M.hit, M.tone, M.sing
D1, D2, D3, A3, D4, A4, D5 = 36.71, 73.42, 146.83, 220., 293.66, 440., 587.33
rnd = np.random.default_rng(49)

# 1 · cold: one breath, frost that creeps over the ground, wind in the wires
A('wind_wires_howl_gust', 0, 3, 0, 1.75, -30, .8, fi=.3, fo=.05, lo=120, hi=3500, bus='bed'); A('wind_organ_pipe_howl', 0, 20, 0, 1.75, -32, D3 * 1.5 / 220, fi=.4, fo=.05, hi=1800, bus='bed')
A('rock_breathing_like_dragon', .05, 9.4, .0, .75, -24, 1.25, fi=.2, fo=.4, lo=500, hi=6000)
t = C('frost creeps'); A('ice_slow_crack', t, 2.75, .0, .98, -22, (1.5, 2.1), fi=.35, fo=.04, lo=500, hi=9000, wide=1.5, shape=[(0, -9), (.95, 0)]); A('lake_ice_crackle', t, 4.6, 0, .98, -24, 1.4, fi=.3, fo=.04, lo=700, hi=9000, wide=1.4, pan=[(0, -.5), (.9, .5)])
T(t, 1.0, D2, -27, .6, .04, 2 ** (2 / 12), drive=1.4); T(t, 1.0, D4, -35, .7, .04, 2 ** (2 / 12))
STOP = C('the snow stops'); s = C.every('stroke '); GO = s[0]
A('ice_lake_singing', STOP + .12, 1.2, 0, GO - STOP - .1, -35, 1.05, fi=.3, fo=.02, lo=200, hi=1200, bus='last')                      # only the lake, very far

# 2 · twelve strokes: the lake gives way, left and right, quicker and quicker
way = [-.75, .75, -.5, .6, -.85, .85, -.4, .5, -.8, .8, -.3, 0]
for i, t in enumerate(s[:11]):
    k = i / 10; long = .62 - .35 * k; P(t, -10 + 1.5 * k, .78 + .5 * k, way[i], i % 3, long, sat=.35, valley=.3, eq=((420, 5, .8), (3000, -2, .8)))
    P(t, -14 + 1.5 * k, .40 + .24 * k, -way[i] * .5, (i + 1) % 3, long, sat=.5, lo=70, hi=2200, eq=((260, 5, .8),))                      # the same crack, an octave down: how thick the ice is
    A('whoosh_swipes', t + .015, 4.22, .05, .16, -24 + 3 * k, 1.1 + .4 * k, fi=.03, fo=.1, lo=700, hi=7000, pan=[(0, way[i]), (.18, -way[i])])
    H('ice_crack_snap', t, .75, .18, -19, 1.1 + .25 * k, lo=300, hi=9000, pan=way[i]); M.drop(t, 170, D2, -19 + 3 * k, .3 - .1 * k, 14, .1)
    T(t, long + .15, D4 * 2 ** ([0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24][i] / 12), -31 + 3 * k, .004, .2, parts=((1, 1), (2.76, .35), (5.4, .12)), decay=6)   # a scale that climbs, thin as glass
a = s[4]; A('thunder_reverse_swell', s[11] - .02, 12.95, s[11] - a - .02, .02, -21, 1., fi=.8, fo=.01, hi=4500)
t = s[11]; P(t, -5, .9, 0, 4, 2.2, sat=.5, valley=.6, eq=((300, 4, .8),)); P(t, -9, .45, 0, 4, 2.4, sat=.5, hi=2600, valley=.5); H('ice_crack_snap', t, .75, .3, -11, .8, sat=.4, valley=.4); H('ice_pond_cracking', t, 4.53, .9, -12, .7, sat=.4, wide=1.4, valley=.5); M.drop(t, 170, D1, -12, 1.3, 8, .5, 2.)
H('glacier_calving_deep', t + .05, 3.67, 1.2, -17, 1.2, fo=.9, sat=.5, valley=.3); H('gong_tamtam_huge', t, .3, 1.6, -25, .5, lo=60, hi=1800, win=.3, fo=1.2)

# 3 · silence, and the lake that sings; you kneel with your back to it
q = C('silence; you kneel'); A('ice_lake_singing', t + .9, 4.6, .0, 3.0, -27, .9, fi=.7, fo=.5, lo=160, hi=1500, wide=1.2, heaven=.7, bus='bed'); A('ice_lake_singing', q, 14.4, 0, 1.75, -26, .74, fi=.6, fo=.08, lo=120, hi=1400, heaven=.6, pan=-.3, bus='bed')
A('wind_organ_pipe_howl', t + .8, 30, 0, 2.6, -34, D3 / 220, fi=1, fo=.8, hi=900, bus='bed'); T(q - .6, 2.25, D1 * 2, -29, 1.2, .06, drive=1.3, bus='bed')
b, c = C('the blade slides'), C('click'); A('sword_draw', b + .08, .05, .0, c - b - .14, -20, .42, fi=.08, fo=.1, lo=350, hi=7500, heaven=.4, shape=[(0, -4), (.6, -1), (1.2, 0)], pan=.15); A('knife_unsheathe', b, .62, .05, .5, -24, .7, lo=300, hi=7000, heaven=.3, pan=.15)
T(b, c - b - .02, D3, -33, 1.1, .01, 1.5, ((1, 1), (2, .5), (3, .3)), 2.5); M.holes = [(STOP, GO - .004, -34, .03), (c - .16, c - .001, -48, .05)]                 # and before the click: nothing at all

# 4 · click. The picture breaks like glass
H('anvil_strike_forge', c, .01, .12, -13, 1.6, lo=500, hi=9000, win=.02, heaven=.5); H('horn_clash_bighorn', c, .15, .1, -15, 1.5, lo=200, hi=5000)
h = C('breaks like glass'); H('glass_heavy_break', h, .05, 1.0, -7, .82, sat=.6, valley=.3, eq=((350, 4, .8), (3200, -3, .8))); H('glass_windows_30', h, .03, 1.3, -10, .75, sat=.4, wide=1.5, valley=.3, eq=((3400, -4, .7),)); H('glass_concrete_dumpster', h, .03, .8, -9, .6, sat=.6, eq=((260, 5, .8),))
P(h, -8, .62, 0, 4, 1.6, sat=.6, valley=.5); H('thunder_tearing_sky', h, .2, 1.1, -13, .9, sat=.5, hi=5000, wide=1.3, valley=.3, win=.05); H('boom_dam_blast', h, .97, 1.2, -14, .8, hi=2500, sat=.4, win=.05); M.drop(h, 200, D1, -9, 1.3, 8, .5, 2.2)
d = C('pieces drift'); A('chimes_raw', d - .1, 1.1, 0, 1.5, -27, 1.35, fi=.3, fo=.9, lo=700, hi=9000, wide=1.4, heaven=.6, pan=[(0, -.5), (1.3, .6)])
for i, u in enumerate((.1, .27, .39, .58, .74, .95)): H('glass_clink', d + u, .44, .3, -26 - i, .9 + .13 * (i * 5 % 4), pan=(-1) ** i * .8, lo=500, hi=10000, heaven=.7, bus='fx')
A('ice_lake_singing', d, 6.2, 0, 1.0, -28, .85, fi=.4, fo=.3, lo=160, hi=1500, heaven=.4)

# 5 · the ice grows, and takes him
g, w = C('ice grows'), C('the ice bursts'); long = w - g
A('ice_slow_crack', g, 2.82, .02, .75, -12, (.8, 1.5), fi=.01, fo=.2, lo=100, sat=.5, wide=1.4, valley=.3, eq=((350, 5, .8),)); A('ice_slow_crack', g + .1, 6.28, .02, .9, -14, (.6, 1.1), fo=.3, lo=90, hi=5000, sat=.5, pan=-.4, valley=.3)
for i, u in enumerate((0, .09, .17, .26, .33, .41, .5)): P(g + u, -15 + i * .6, .45 + .1 * i, (-1) ** i * .6, i % 4, .45, sat=.5, valley=.3); M.drop(g + u, 120 + 15 * i, D1 * 1.5, -21, .25, 14, .1)
H('glacier_calving_deep', g, 7.38, 1.0, -13, 1.1, fo=.4, sat=.6, valley=.2); T(g, long - .06, D2, -20, .5, .01, 2., ((1, 1), (2, .6), (3, .4)), 2.5); A('bison_bellow_b', g + .35, 3.57, .06, .5, -21, .5, fi=.05, fo=.2, lo=60, hi=1600, sat=.6, valley=.3)     # he is still in there
A('thunder_reverse_swell', w - .06, 12.95, .55, .0, -17, 1.2, fi=.4, fo=.01, hi=4500); M.holes.append((w - .07, w - .001, -40, .02))

# 6 · it bursts: the whole lake at once, and the mountain behind it
P(w, -4, .72, 0, 4, 1.5, sat=.7, valley=.6, eq=((280, 5, .8),)); P(w + .03, -7, .36, 0, 4, 1.6, sat=.6, hi=2400, valley=.5); H('thunder_close_wallshaker', w, .46, 1.6, -8, .92, sat=.6, wide=1.3, valley=.25); H('thunder_direct_hit', w, .43, .9, -10, .85, sat=.6, hi=7000)
H('glass_heavy_break', w, .05, .9, -11, .6, sat=.5, valley=.3); H('glass_windows_30', w + .02, .03, 1.2, -13, .6, sat=.4, wide=1.5, eq=((3400, -4, .7),)); H('ice_pond_cracking', w, 4.53, 1., -9, .62, sat=.6, wide=1.4, valley=.4); H('glacier_calving_deep', w + .06, 3.67, 1.4, -12, 1., fo=1., sat=.6); H('avalanche_denali_blocks', w + .16, 2.66, 1.1, -16, .8, sat=.4, valley=.3)
M.drop(w, 200, D1, -8, 1.6, 7, .8, 2.3); M.drop(w + .13, 110, D1, -14, .9, 9)
for i, u in enumerate((.32, .45, .52, .66, .8)): H('ice_crack_snap', w + u, (.75, 2.17, 1.02, .25, 2.17)[i], .3, -21 - 1.5 * i, .8 + .1 * i, pan=(-1) ** i * .8, valley=.5, bus='fx')
e = C('one long clear tone'); T(e, C.long - e, D5, -20, .02, .5, parts=((1, 1), (2.76, .2), (.5, .5)), decay=1.4, beat=.9, bus='last'); A('bowl_tibetan_long', e, .1, .01, C.long - e, -20, D4 / 276., fi=.005, fo=.5, hi=4000, heaven=.8, bus='last'); A('chimes_raw', e + .05, 4.2, 0, .7, -33, 1., fi=.2, fo=.4, lo=900, heaven=.6, bus='last')

if __name__ == '__main__':
    x = M.master([(t, -8, .5), (h, -10, .5), (w, -10, .6)], gain=-9, fade=.15, ride=[(0, 1), (GO, 0), (s[10], 1), (e - .2, 0), (C.long, -4)], push=[(t - .01, 0), (t, 3), (t + .4, 1), (t + .9, 0), (h - .01, 0), (h, 4), (h + .5, 2), (h + .9, 0), (w - .01, 0), (w, 5), (w + .5, 4), (w + .9, 0)])
    loudness(49, '49', x, C)
