"""53 BLUE RIVER, the sound of the long film. Space hums on D and the planets sing with the voice of a humpback whale; each world that clicks into line is one note of a chord
(Tibetan bowl, church bell, ice that snaps), D F A D A. The beam is real water: three waterfalls, rapids, a wave on rocks; on it real thunder and real sparks. At the end only what rings.
Run: python 53.py  (storm_kit.py says where the recordings and the film are). Times come from cues/53.json."""
import json, numpy as np
from storm_kit import *
cue = json.load(open(WORK + '/cues/53.json')); C = {c['key']: c['t'] for c in cue['cues']}; M = Mix(cue['long']); A, T, forks = M.add, M.tone, M.forks
D1, D2, A2, D3, F3, A3, D4, F4, A4, D5, A5 = 36.71, 73.42, 110., 146.83, 174.61, 220., 293.66, 349.23, 440., 587.33, 880.
BOWL, BELL, GONG, WHALE = 276.0, 300.2, 222.2, 433.8; rnd = np.random.default_rng(53)
def rush(a, b, first, last):
    t = [a]
    while t[-1] < b: u = (t[-1] - a) / (b - a); t.append(t[-1] + (first + (last - first) * u) * rnd.uniform(.5, 1.5))
    return t[:-1]
def note(t, f, L, long=1.6, pan=0., bell=0., heaven=.55, **k):
    A('bowl_tibetan_long', t, .12, .02, long, L, f / BOWL, fi=.004, fo=long * .7, hi=5200, eq=((3200, -4, .8),), pan=pan, heaven=heaven, **k); T(t, long, f, L - 3, .006, long * .6, 1., ((1, 1), (2, .28), (3, .1)), .5, 1.6, pan=pan, heaven=heaven * .5)
    if bell: A('bell_great_church', t, .19, .01, long, L + bell, f / BELL if f < 500 else f / BELL / 2, fo=long * .7, hi=4200, eq=((3000, -4, .8),), pan=pan, heaven=heaven)

# 1 · the first thread: drops, a trickle, a tone that wakes
a, s = C['thread'], C['space']
A('river_rapids_close', 0, 3.2, 0, s + .1, -33, .9, fi=.5, fo=.1, lo=350, hi=5000, shape=[(0, -10), (s, 2)], bus='bed'); T(0, s + .2, D3, -30, .4, .15, 1., shape=[(0, -10), (s, 0)], heaven=.3); T(a, s - a, D4, -31, .3, .05, 1.5, ((1, 1), (2, .3)), 1.5, heaven=.4)
note(a + .02, D5, -25, .9, .1); note(a + .3, A5, -29, .7, -.2); forks([a + .22, a + .5], -33, (.3, -.3), 2, heaven=.3)
A('waterfall_gorge_wide_bright', s, 5, .5, .06, -25, (.7, 1.1), fi=.42, fo=.05, lo=250, hi=5200)

# 2 · space: nearly nothing, one deep breath, worlds that sing
M.trim = -2
q = C['line']; T(s, q - s + .1, D2, -27, .25, .1, 1., ((1, 1), (2, .7), (3, .3), (4, .25), (6, .08)), .35, shape=[(0, 0), (2.2, 5)], bus='bed'); T(s + .1, q - s, A2, -32, .8, .1, 1., ((1, 1), (2, .5), (3, .2)), .5, bus='bed'); M.drop(s, 80, D1, -23, 1.4, 7, .8)
A('whale_humpback_song_b', s + .75, 1.85, .7, 1.1, -18, A3 / WHALE, fi=.35, fo=.7, lo=90, hi=3600, eq=((600, 5, .7),), pan=[(0, -.6), (1.8, .1)], heaven=.9)                         # an octave down: a voice as big as a planet
A('whale_humpback_song_a', s + 1.75, 21.4, .55, .75, -20, .75, fi=.3, fo=.5, lo=110, hi=3000, pan=[(0, .7), (1.3, .2)], heaven=.9)
A('whale_humpback_song_b', s + 1.35, 8.1, .3, 1.0, -23, D4 / WHALE, fi=.25, fo=.6, lo=200, hi=3600, pan=[(0, .6), (1.3, -.2)], heaven=1.)
A('ice_lake_singing', s + .3, 2.0, .2, 1.4, -30, D3 / 288. * 1.0, fi=.2, fo=.8, lo=70, hi=2400, pan=.5, heaven=.7)
for i, f in enumerate((D4, F4, A4, D5, A5)): T(C['orbits'] + .06 * i + .17 * i, q - C['orbits'] - .23 * i, f, -30 - i, .5, .12, 1., ((1, 1), (2, .15)), 1.2, shape=[(0, -6), (2., 4)], pan=(-.7, .6, -.4, .5, -.1)[i], heaven=.5)      # the lines they draw, already the chord, very softly
A('wind_organ_pipe_howl', q, 24, q - C['align'], .02, -24, (.62, .95), fi=.7, fo=.03, lo=120, hi=2600, heaven=.2); A('thunder_reverse_swell', q, 12.95, .8, .03, -21, (.8, 1.1), fi=.7, fo=.03, hi=3600); M.snaps(rush(C['align'], q, .16, .06), -31, 0, .4, 5, heaven=.25)

# 3 · in line: five locks of a gate, five notes of a chord, and the light goes through
M.trim = -4.5
A('horn_clash_bighorn', q, .16, .01, .5, -18, .8, lo=90, hi=5000, eq=((260, 5, .8),), sat=.4, heaven=.4); M.drop(q, 130, D1, -17, 1., 7); A('thunder_tearing_sky', q, .28, .01, 1.0, -20, 1.15, fo=.8, lo=120, hi=6000, eq=((3000, -4, .8),), heaven=.2)
for i, (k, f, l, w) in enumerate((('p1', D4, -17, -.6), ('p2', F4, -16.5, .45), ('p3', A4, -16, -.3), ('p4', D5, -15, .3), ('p5', A5, -16, 0))):
    t = C[k]; note(t, f, l, 2.2 - .15 * i, w, -4, .6); A('ice_crack_snap', t, .8, .003, .3, l - 2.5 + (0, 0, 0, 4, 4)[i], (.75, .8, .85, .6, .95)[i], lo=140, hi=6500, eq=((300, 4, .8),), pan=w, sat=.3, heaven=.25); A('horn_clash_bighorn', t, .16, .003, .3, l - 2 + (0, 0, 0, 4, 4)[i], .7 + .08 * i, lo=110, hi=3500, eq=((260, 6, .8),), pan=w, sat=.4)
    M.drop(t, 105 + 8 * i, D1 * (1, 1.19, 1.5, 1, 2)[i] * 1.5, l - 3 + (3 if i == 3 else 0), .55, 12, .25); forks([t + .01], l - 14, (w,), 60 + i, heaven=.3)
    A('waterfall_gorge_wide_bright', t + .05, 4 + i, .14, .3, l - 8, (.8, 1.3), fi=.1, fo=.25, lo=300, hi=6000, pan=[(0, w), (.4, w * -.5)])                                              # the light rushes through it
A('gong_warm_deep', C['p4'], .22, .01, 2.0, -17, D3 / GONG * 1., fo=1.2, hi=2600, heaven=.4); T(q, C['clouds'] - q, D2, -23, .1, .3, 1., ((1, 1), (2, .7), (3, .4), (4, .3), (6, .15)), .8, drive=1.3, bus='bed')

# 4 · the river between the worlds: far water that comes nearer, a tone that climbs a fifth
M.trim = -3.5
b, c = C['beam'], C['clouds']; near = [(0, -16), (1.1, -8), (1.6, -3), (2.1, 0)]
A('waterfall_gastein_stereo', c, 26, c - q, .05, -17, (.55, 1.0), fi=.5, fo=.06, lo=110, hi=2600, eq=((260, 3, .8),), shape=near, wide=1.3); A('waterfall_gorge_wide_bright', c, 7, c - q, .05, -20, (.6, 1.15), fi=.6, fo=.06, lo=500, hi=7000, eq=((3300, -4, .7),), shape=near)
T(b - .2, c - b + .2, D3, -23, .5, .06, 1.5, ((1, 1), (2, .5), (3, .3), (4, .12)), 1.5, heaven=.25); A('whale_humpback_song_b', c, 34.0, .72, .08, -24, .5, fi=.4, fo=.08, lo=100, hi=2600, heaven=.5); forks(rush(b, c, .3, .16), -31, (-.6, .5, -.2, .7), 7, heaven=.15); M.drop(b, 90, D1, -20, .9, 6)

# 5 · through the clouds, from above: it falls, and lands in you
M.trim = 0
d, n = C['breath'], C['land']; A('waterfall_huge', c, 5.5, .02, d - c, -14, (1.15, .8), fi=.02, fo=.04, lo=90, hi=6000, eq=((240, 4, .8), (3200, -3, .8)), shape=[(0, -8), (.45, 0)], wide=1.); A('waterfall_gorge_wide_bright', c, 4, .02, d - c, -17, (1.2, .75), fi=.02, fo=.04, lo=300, hi=6500, eq=((3300, -4, .7),), shape=[(0, -7), (.45, 0)])
A('wind_wires_howl_gust', c, 9.9, .02, d - c, -19, (1.7, .8), fi=.05, fo=.04, lo=200, hi=3600); T(c, d - c, D4, -24, .03, .03, .5, ((1, 1), (2, .4)), 2.); M.drop(c, 100, D1, -18, .4, 9)
A('wave_crash_rocks_b', n, 27.55, .012, 1.5, -11, .85, fi=.004, fo=1., lo=70, hi=7000, eq=((240, 6, .8), (3200, -2, .8)), sat=.35, wide=1.2, bus='hit', valley=.2); A('wave_ocean_cauldron_wide', n, 10.66, .01, 1.3, -13, .9, fi=.004, fo=.9, lo=60, hi=5000, eq=((260, 6, .8),), sat=.4, bus='hit', valley=.2)
A('thunder_close_wallshaker', n, .5, .01, 1.0, -11.5, 1.05, fi=.002, fo=.7, hi=8000, eq=((240, 4, .8), (3000, -2, .8)), sat=.35, bus='hit', valley=.2); M.drop(n, 170, D1, -12, 1.2, 8, .5, 2.); M.snaps([n, n + .04, n + .09], [-15, -17, -18], [0, -.6, .6], 1., 13, bus='hit', valley=.2); note(n + .01, D3, -19, 1.2, 0, 0, .3)

# 6 · you can hardly hold it: water that keeps falling, branches of lightning, and everything climbs
M.trim = -1.5
h, w, z = C['hold'], C['slow'], C['held']; up = [(0, -5), (.9, 0), (1.35, 1)]
A('waterfall_huge', h, 9, .1, z - h, -16, (.85, 1.2), fi=.1, fo=.12, lo=90, hi=4500, eq=((260, 4, .8), (3200, -4, .8)), shape=up, wob=(6, .3)); A('waterfall_gastein_stereo', h, 24, .1, z - h, -17, (.8, 1.3), fi=.1, fo=.12, lo=130, hi=6000, eq=((3300, -4, .8),), shape=up, wide=1.4)
A('elec_tesla_scale_rising', h, 66, 0, z - h, -23, (.5, .95), fi=.3, fo=.08, lo=120, hi=3400, eq=((3000, -5, .7),), shape=up); A('elec_tesla_note_D2', h, .1, 0, 1.2, -27, (1., 1.12), fi=.3, fo=.1, lo=60, hi=2400, eq=((2800, -5, .7),), sat=.2)
T(h, z - h, D2, -23, .2, .08, 2., ((1, 1), (2, .8), (3, .5), (4, .35), (6, .15)), 2., drive=1.6, shape=up); T(h, z - h, A3, -27, .3, .08, 2., ((1, 1), (2, .3)), 3., shape=up)
forks(rush(h + .02, z - .05, .24, .1), -26, (-.7, .5, .1, -.35, .8), 14, valley=.15)
A('thunder_reverse_swell', z + .02, 12.95, .85, .0, -17, (.9, 1.3), fi=.6, fo=.02, hi=4600); M.drop(w, 60, 160, -21, .24, 5, .05)

# 7 · nothing; THE SHOT
M.trim = 1
x, g = C['shot'], C['giant']; M.holes = [(d - .01, n, -34, .03), (z, x, -42, .05)]
note(z + .02, A5, -31, .3, 0, 0, .0)
away = [(0, 0), (.17, 0), (.24, -9), (1.7, -9)]   # the first blow makes room for the second
A('thunder_giant_crack_long', x, .17, .004, 1.7, -8, 1.05, fi=.001, fo=1., hi=9000, eq=((250, 4, .8), (3000, -2, .8)), sat=.4, shape=away, bus='hit', valley=.2); A('wave_crash_rocks_a', x, 5.62, .015, 1.3, -10, (1.0, .8), fi=.006, fo=.8, lo=70, hi=7000, eq=((240, 6, .8),), sat=.4, wide=1.2, shape=away, bus='hit', valley=.15)
M.drop(x, 200, D1, -9.5, .45, 8, .25, 2.2); A('web/sky/assets/arc/contact.mp3', x, 0, 0, 1.0, -15, 1., fo=.4, lo=120, hi=8000, bus='hit'); M.snaps([x, x + .035, x + .08, x + .15, x + .22], [-13, -14, -15, -18, -20], [0, .6, -.6, .3, -.8], 1., 21, bus='hit', valley=.2)
A('thunder_close_wallshaker', g, .5, .003, 1.5, -6, .95, fi=.002, lo=110, shape=[(0, 0), (.12, 0), (.24, -9), (1.5, -10)], fo=.9, hi=7500, eq=((450, 6, .6),), sat=.8, bus='hit', valley=.1); A('boom_dam_blast', g, .55, .003, 1.1, -11, .9, fi=.003, fo=.7, hi=3000, lo=110, eq=((420, 6, .7),), shape=[(0, 0), (.09, 0), (.15, -15)], bus='hit'); M.drop(g, 150, D1 * 1.5, -12, .3, 9, .4, 2.)
A('lion_roar_long', g + .12, 1.09, .0, 1.1, -5, .86, fi=.01, fo=.5, lo=195, hi=6000, eq=((650, 6, .7), (1200, 3, .8)), even=.6, sat=.3, pan=-.3, valley=.2)      # the giant cries out: a lion in front,
A('bison_bellow_b', g + .14, 1.6, .05, 1.1, -21, (.8, .66), fi=.02, fo=.5, lo=180, hi=4500, eq=((560, 6, .7), (1100, 3, .8)), sat=.2, pan=-.35, valley=.35)                # a bison behind it

# 8 · the river streams: three waters, a D under them, beating as the picture beats (39 / 2 pi a second), lightning in branches round it
M.trim = -2
m, o = C['stream'], C['out']; L = o - x; f = 39 / 2 / np.pi; go = [(0, -5), (.17, -6), (.24, -14), (g - x + .15, -13), (g - x + .5, -2), (1.2, -1), (L, 4)]   # the water waits for the voice of the giant
A('waterfall_huge', x, 5.4, 0, L, -12.5, .95, fi=.05, fo=.03, lo=75, hi=5500, eq=((250, 4, .8), (3200, -3, .8)), sat=.25, wob=(f, .25), shape=go); A('waterfall_gastein_stereo', x, 24, 0, L, -14, (.85, 1.15), fi=.1, fo=.03, lo=110, hi=7000, eq=((3300, -4, .8),), wide=1.5, shape=go); A('river_rapids_close', x, 5.5, 0, L, -17, .8, fi=.2, fo=.03, lo=300, hi=6500, pan=.3, shape=go)
for nn, l, w_ in (('D2', -23, 0), ('D3', -24, -.4), ('D4', -28, .4)):
    for j in range(2): A('elec_tesla_note_' + nn, g + .5 + .75 * j, .1, 0, .8 if j == 0 else o - g - 1.25, l, 1., fi=.15, fo=.08 if j == 0 else .05, lo=60, hi=3000, eq=((2800, -5, .7),), wob=(f, .3), pan=w_, sat=.1)
T(g + .55, L - .55 - g + x, D2, -21, .3, .05, 1., ((1, 1), (2, .8), (3, .6), (4, .5), (6, .2)), 1., drive=1.8); T(g + .5, o - g - .5, A3, -26, .3, .05, 1., ((1, 1), (2, .4)), 1.)
forks(rush(x + .3, o - .05, .22, .15), -25, (.6, -.5, .15, -.75, .8, -.2), 25, valley=.12)
A('thunder_very_close_crackle', m, 1.0, .06, 1.0, -13, .95, fo=.6, lo=90, hi=7000, eq=((250, 5, .8),), pan=-.2, sat=.3, valley=.2); M.drop(m, 110, D1 * 2, -17, .6); A('bear_grizzly_roar_fight', m + .2, 2.7, .15, .8, -19, .62, fi=.1, fo=.4, lo=100, hi=3000, eq=((600, 5, .8),), sat=.5, pan=-.3, valley=.4)
A('thunder_reverse_swell', o, 12.95, .7, .0, -14, (1., 1.4), fi=.5, fo=.01, hi=5500, wide=1.3); T(C['white'] - .25, o - C['white'] + .25, D4, -22, .25, .01, 2., ((1, 1), (2, .3)), 3.)

# 9 · out of the world: the roar is gone, only what rings
M.trim = -4
A('gong_tamtam_huge', o, .3, .02, 1.9, -17, .62, fo=.9, lo=60, hi=3600, eq=((3000, -4, .7),), wide=1.4, heaven=.6); A('gong_warm_deep', o, .22, .01, 1.9, -15, D3 / GONG, fo=1., hi=2600, heaven=.5); M.drop(o, 120, D1, -15, 1.5, 6, .7); A('boom_dam_blast', o + .02, .55, .01, 1.5, -20, .6, fo=.9, hi=900, heaven=.7)
for i, (q_, f_, l, w_) in enumerate(((.0, D4, -17, -.2), (.16, A4, -19, .5), (.34, D5, -20, -.6), (.54, A5, -23, .4), (.78, D5 * 2, -27, -.2))): note(o + q_, f_, l, 1.9 - q_, w_, -4 if i < 2 else 0, .8)
A('waterfall_gorge_wide_bright', o, 6, 0, 1.5, -23, (1.1, 1.7), fi=.02, fo=1.1, lo=500, hi=6500, shape=[(0, 0), (1.4, -14)], pan=[(0, 0), (1.4, .7)], heaven=.5); forks([o + .1, o + .42, o + .8, o + 1.15], -29, (.2, .4, .6, .7), 41, heaven=.6)      # the beam grows small, to the right
A('whale_humpback_song_a', C['galaxy'] + .35, 6.3, .35, .85, -23, .75, fi=.25, fo=.6, lo=110, hi=2800, pan=[(0, -.5), (1, .3)], heaven=1.); T(o, 1.9, D2, -23, .05, 1.2, 1., ((1, 1), (2, .6), (3, .3), (4, .2)), .4); T(C['galaxy'] - .2, 1.4, F4, -32, .6, .7, 1., ((1, 1), (2, .2)), .8, heaven=.4)

RIDE = [(0, 0)]
for t, d_ in ((C['p2'], -3), (C['p3'], -3), (C['p4'], -5), (C['p5'], -5)): RIDE += [(t - .1, 0), (t - .07, d_), (t - .005, d_), (t, 0)]   # the ringing bows, so that the lock is heard
RIDE += [(g - .16, 0), (g - .1, -6), (g - .006, -8), (g, 0)]

if __name__ == '__main__': finish(53, cue['film'], M.master([(q, -5, .3), (n, -8, .4), (x, -10, .45), (g, -5, .3)], gain=-4, fade=.4, ride=RIDE, valley=(2.2, 3800, -13), heaven=(3.6, 5200, -14)), cue['cues'])
