"""48 TIDE DRAGON, the sound of the long film. Its one sound: a whale that turns into a roar. Real humpback calls, first far away in the deep; when the sea tears open the same rising call comes an octave lower
with a lion and a sea lion bull in it, two throats, one after the other. Under water you hear as ears do there: dull and close. Then a whole sea falls at once. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('tide-dragon'); M = Film(C.long); A, H, T = M.add, M.hit, M.tone
D1, D2, D3, F3, A3, D4, A4, D5 = 36.71, 73.42, 146.83, 174.61, 220., 293.66, 440., 587.33
def drip(t, L, sp=1., pan=0., bus='fx', heaven=.6): H('splash_drops', t, (.67, 2.07, 5.57)[int(t * 7) % 3], .35, L, sp, bus=bus, pan=pan, heaven=heaven, win=.05); T(t + .01, .5, D5 * sp, L - 7, .004, .4, 1.12, ((1, 1), (2, .1)), decay=9, bus=bus)

# 1 · one drop, and water that winds up the blade
drip(C('a small drop'), -21); a, b = C('water winds up'), C('the drop leaves')
A('river_rapids_close', a, 2, .1, b - a, -23, (.8, 1.5), fi=.5, fo=.15, lo=250, hi=7000, pan=[(0, -.7), (.4, .7), (.8, -.6), (1.3, .1)], shape=[(0, -10), (1.2, 0)]); A('wave_crash_rocks_a', a, 3.6, 0, b - a, -25, (.9, 1.3), fi=.5, fo=.1, lo=120, hi=3500)
A('wind_organ_pipe_howl', 0, 12, 0, 2.4, -34, D3 / 220, fi=.4, fo=.3, hi=1200, bus='bed'); T(a, b - a, D3, -31, .8, .05, 2., ((1, 1), (2, .5), (3, .2)))
drip(b, -18, 1.25, .1); A('whoosh_swipes', b + .1, 5.08, .08, .3, -23, .8, fi=.05, fo=.2, lo=300, hi=6000)

# 2 · the sky takes the drop: a ring runs through a sea that hangs above you, and far away in it somebody answers
r, o = C('the sky takes'), C('the deep opens'); drip(r, -12, .75); H('gong_warm_deep', r, .22, 2., -17, D2 / 74.2, heaven=.6, fo=1.4); M.drop(r, 130, D1 * 1.5, -14, 1.1, 8)
H('wave_sea_cave_boom', r, 17.0, 1.2, -18, .7, fi=.05, win=.3, hi=2500, wide=1.4, valley=.4); u = C('under water'); e = C('the eye, closed')
A('thunder_deep_monster_roll', o, 2, 0, e - o, -23, 1., fi=.4, fo=.25, hi=500, sat=.4, bus='bed'); T(o, e - o - .05, D1, -22, .5, .2, drive=2., bus='bed'); T(o, e - o - .05, D2, -27, .7, .2, bus='bed')
A('whale_humpback_song_a', o + .1, 16.0, 0, 1.0, -22, .75, fi=.2, fo=.3, lo=90, hi=1600, pan=.5, heaven=1.)
A('wave_ocean_cauldron_wide', u, 5, .1, e - u, -21, .6, fi=.1, fo=.12, wide=1.5, bus='bed'); A('river_rapids_close', u, 6, 0, .5, -19, .5, fi=.01, fo=.4, wide=1.4)                              # you go in
A('whale_humpback_song_a', u + .28, 16.0, .05, e - u - .3, -9, (.88, .72), fi=.12, fo=.15, lo=70, hi=2400, pan=[(0, -.6), (.8, .1), (1.4, .6)], heaven=.8, sat=.2, even=.3)                            # it swims past, and sings
A('whale_humpback_song_a', u + .3, 16.0, .05, e - u - .3, -14, (.44, .36), fi=.12, fo=.15, lo=45, hi=900, sat=.5, pan=[(0, -.4), (1.4, .4)]); A('whale_humpback_song_b', u + .7, 23.0, .05, .7, -22, .9, fi=.1, fo=.3, lo=200, pan=.7, heaven=1.)
M.under(u + .02, e + .02, 900)

# 3 · an eye. Nothing. Then it opens
g = C('a groan'); p = C('the pupil'); M.holes = [(e - .02, g - .002, -34, .05)]
H('alligator_bellow', g, 8.2, p - g + .3, -13, .9, fi=.03, win=.3, lo=40, hi=1500, sat=.7, fo=.3, valley=.4); H('sea_lion_bull', g, .05, .62, -16, .42, fi=.02, lo=60, hi=1600, sat=.5, valley=.4); A('rock_breathing_like_dragon', g, 10, 0, .7, -23, .5, fi=.1, fo=.3, lo=300, hi=4000)
H('gong_bronze_dark', p, .1, 1.0, -17, D4 / 302.8, heaven=.5, hi=3500, win=.2); M.drop(p, 95, D1 * 1.5, -17, .5, 12, .2); H('ice_boom_hydrophone', p, 5.4, .35, -21, 1.5, lo=300, hi=5000, heaven=.4)

# 4 · the sea hangs over him and sinks; one drop; a held breath
k, d, n, w = C('back above'), C('one drop falls'), C('the eye appears'), C('the sea tears'); 
A('wave_ocean_cauldron_wide', k, 12, 0, w - k, -21, .55, fi=.15, fo=.05, lo=60, hi=1300, wide=1.5, bus='bed', shape=[(0, 0), (.5, 0), (.9, -8), (1.4, -4)]); A('wood_dry_branch_break', k + .12, .81, .05, .5, -24, .3, lo=50, hi=1500, sat=.5, valley=.6)
A('sea_iceberg_groan_train', k, 6, 0, w - k - .05, -23, (.33, .42), fi=.4, fo=.04, lo=80, hi=1600, sat=.4, valley=.4); T(k, w - k - .04, D1 * 2, -23, 1., .02, 2 ** (3 / 12), drive=1.6)                       # it creaks: so much water
drip(d, -15, .9, -.1); H('gong_warm_deep', n, .22, .8, -23, D2 / 74.2 * 2, heaven=.5); A('thunder_reverse_swell', w - .1, 12.95, w - n - .15, .0, -19, 1.1, fi=.5, fo=.02, hi=3500); M.holes.append((w - .1, w - .001, -45, .03))

# 5 · the sea tears, and the whale is a dragon: the voice first and alone, then the second one over it, deeper
H('ice_boom_hydrophone', w, 5.4, .5, -12, .6, sat=.5, valley=.3); H('wave_crash_rocks_a', w, 5.33, 1.2, -13, .8, lo=100, sat=.3, wide=1.4); M.drop(w, 160, D1, -14, .9, 9); H('thunder_tearing_sky', w, .2, .8, -17, 1.1, hi=5000, win=.05, wide=1.3)
h = C('it strikes'); J = [(0, -5), (.1, 0), (.5, 1), (.8, 0), (.95, -6)]
A('lion_roar_long', w + .04, 1.09, .0, h - w - .02, -7, .80, fi=.006, fo=.08, lo=170, hi=6000, eq=((650, 6, .7), (1200, 3, .8)), even=.6, sat=.35, wide=1.3, valley=.25)
A('whale_humpback_song_a', w + .02, 16.0, .0, h - w, -9, (.78, 1.0), fi=.02, fo=.08, lo=120, hi=5000, sat=.7, even=.5, eq=((900, 4, .8),), valley=.4)                                                    # the call from the deep, now in front of you
A('sea_lion_bull', w + .32, .08, .02, .58, -9, (.62, .5), fi=.03, fo=.08, lo=80, hi=4500, sat=.6, pan=.25, eq=((500, 4, .8),), valley=.3); A('lion_roar_long', w + .3, 1.09, .0, h - w - .3, -11, .42, fi=.02, fo=.06, lo=55, hi=2600, sat=.5, even=.4, pan=-.2, valley=.3)   # the second throat
A('bear_grizzly_roar_fight', w + .1, 2.3, .02, .75, -18, .6, fi=.05, fo=.1, lo=90, hi=3500, sat=.5, pan=-.5, valley=.5); T(w, h - w - .03, D2, -20, .1, .01, 2., ((1, 1), (2, .7), (3, .5)), 2.5)
A('wind_wires_howl_gust', h - .02, 9.9, h - w, .0, -18, (.7, 1.6), fi=.5, fo=.01, lo=250, hi=5000); M.holes.append((h - .04, h - .001, -30, .015))

# 6 · a whole sea at once
v = C('the wave runs'); m = C('the wave goes over'); s = C('still water')
H('thunder_close_wallshaker', h, .46, 1.6, -9, .82, sat=.6, wide=1.3, valley=.2); H('wave_crash_rocks_a', h, 5.33, 1.6, -6, .62, lo=60, sat=.6, wide=1.3, fo=1.1, eq=((260, 5, .8),)); H('wave_crash_rocks_b', h, 3.19, 1.4, -8, .75, sat=.5, wide=1.5, fo=.9)
H('wave_sea_cave_boom', h, 17.0, 1.6, -9, .55, win=.4, sat=.5, valley=.3, fi=.004); H('boom_dam_blast', h, .97, 1.2, -12, .7, hi=2500, sat=.5, win=.05); H('footfall_stomps_heavy', h, 7.72, .7, -10, .5, sat=.5); M.drop(h, 190, D1, -8, 1.8, 7, .9, 2.3); H('thunder_direct_hit', h, .43, .9, -12, .8, hi=7000, sat=.5)
A('waterfall_huge', h + .05, 3, .04, m - h + .2, -13, .8, fi=.05, fo=.4, lo=50, sat=.3, wide=1.4, shape=[(0, 0), (.7, -4), (1.0, -2), (1.55, 1)]); A('rain_burst_heavy', h + .5, 3, 0, 1.2, -22, 1., fi=.3, fo=.4, wide=1.5)
A('wave_crash_rocks_b', v, 6.9, .15, m - v, -11, (.8, .6), fi=.15, fo=.1, lo=70, sat=.4, pan=[(0, -.5), (.9, .4)], wide=1.3); H('avalanche_denali_blocks', v, 2.66, .8, -17, .7, lo=80, sat=.4, valley=.3); M.drop(v, 100, D1, -15, .9, 7)
H('river_rapids_close', m, 6., .7, -15, .45, win=.05, wide=1.4); A('wave_ocean_cauldron_wide', m, 20, 0, s - m + .3, -18, .5, fi=.05, fo=.5, wide=1.4); M.under(m, s - .05, 480, .04); M.drop(m, 80, D1, -14, .8, 7)

# 7 · still water. It swims round you and sings once more, softly
T(s, C.long - s, D4, -26, .3, .5, parts=((1, 1), (2, .3), (3, .1)), decay=.3, bus='last'); H('bowl_tibetan_long', s, .05, C.long - s, -23, D4 / 276., fi=.03, bus='last', hi=3000, heaven=.8, win=.05); T(s, C.long - s, D2, -28, .4, .5, bus='last')
y = C('the dragon swims'); A('whale_humpback_song_a', y + .15, 30.5, .05, 1.1, -19, .9, fi=.2, fo=.5, lo=150, hi=2600, pan=[(0, -.8), (.6, .6), (1.1, .2)], heaven=1., bus='last'); A('river_rapids_close', y, 9, 0, C.long - y, -29, .6, fi=.4, fo=.4, lo=200, hi=3500, pan=[(0, .7), (.7, -.7), (1.4, .5)], bus='last')
drip(C('the last drop'), -15, .8, .4, 'last', 1.)

if __name__ == '__main__':
    x = M.master([(r, -4, .4), (w, -12, .5), (h, -12, .6)], gain=-9, tilt=1., fade=.15, ride=[(0, 1), (r, 0), (C.long, 0)], push=[(w - .01, 0), (w, 3), (h - .05, 3), (h, 5), (h + .5, 5), (h + 1., 0)])
    loudness(48, '48', x, C)
