"""8 METEOR RAIN, the sound of the long film. Its one sound: a stone that sings before it lands. Real wind and jet howl, bent downwards like everything that falls past you; first eight small ones, quicker and quicker,
then a breath without a sound, and then the great one, whose howl is an elk's and a lion's, and a volcano for its end. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('meteor-rain'); M = Film(C.long); A, H, T = M.add, M.hit, M.tone
D1, D2, A2, D3, A3, D4, A4 = 36.71, 73.42, 110., 146.83, 220., 293.66, 440.
def falling(t, long, L, hi, pan, top=9.5):
    """what falls towards you: high and thin first, lower and louder, and it stops where it lands"""
    A('wind_wires_howl_gust', t - long, top, 0, long - .012, L, (1.9 * hi, .8 * hi), fi=long * .8, fo=.008, lo=350, hi=9000, pan=[(0, -pan), (long, pan)], sat=.3); T(t - long, long - .012, 1250 * hi, L - 7, long * .7, .006, .42, ((1, 1), (2, .3), (3, .15)), 1.6, 1.)

# 1 · a breath, the fist strikes the ground, and a flame goes up to call
a, b, c = C('a breath'), C('the fist strikes'), C('high above')
A('rock_breathing_like_dragon', a, 9.4, 0, b - a - .08, -23, 1.3, fi=.2, fo=.04, lo=350, hi=6000); A('whoosh_swipes', b - .02, 5.08, .3, .0, -20, .9, fi=.2, fo=.01, lo=250); T(0, b - .08, D3, -30, .4, .02, 1.5, bus='bed'); M.holes = [(b - .07, b - .001, -36, .03)]
H('footfall_stomps_heavy', b, 7.72, .6, -9, .55, sat=.6, valley=.4); H('thunder_close_wallshaker', b, 2.12, .9, -11, 1., sat=.5, valley=.3); H('furnace_ignite_b', b, .03, .8, -11, .7, sat=.5, win=.02, valley=.4); H('horn_clash_bighorn', b, .28, .2, -14, .5, sat=.5); M.drop(b, 170, D1, -11, .9, 8, .5, 2.)
A('fire_roaring_wide', b + .05, 3, .02, c - b - .07, -14, (.7, 1.3), fi=.05, fo=.2, lo=80, sat=.3, wide=1.3, valley=.3); A('geyser_grand_burst', b + .1, 4, 0, c - b - .12, -17, (.7, 1.5), fi=.2, fo=.2, lo=150, wide=1.2); T(b + .1, c - b, D2, -21, .2, .3, 4., ((1, 1), (2, .5), (3, .3)), 2.)
A('elk_bugle_a', b + .16, 3.0, .02, .85, -17, (.6, .9), fi=.05, fo=.25, lo=180, hi=5000, heaven=.8, sat=.3)                                                    # the call

# 2 · high above the world: nothing. Then the call arrives, and stone wakes
d, e, f, g = C('the call arrives'), C('it falls'), C('the air sets it'), C('back on the ground')
A('gong_tamtam_huge', c, 6, 0, d - c + .3, -31, .35, fi=.2, fo=.4, lo=40, hi=900, heaven=1., bus='bed'); T(c, d - c - .05, D1 * 2, -31, .3, .03, bus='bed'); T(c + .2, d - c - .25, A4, -40, .3, .03, 1.06, bus='bed'); M.holes.append((d - .06, d - .001, -30, .03))
H('avalanche_denali_blocks', d, 3.0, .9, -10, .55, sat=.6, valley=.4); H('ice_slow_crack', d, 2.82, 1.1, -13, .45, sat=.6, lo=60, valley=.4, wide=1.4); H('volcano_yasur_blast', d, 6.08, .9, -13, .9, sat=.5, valley=.3); H('ice_boom_hydrophone', d, 5.4, .8, -13, .5, sat=.5, heaven=.5); M.drop(d, 150, D1, -12, 1., 8)
A('volcano_lava_gushing', d + .1, 13, 0, f - d, -17, .7, fi=.3, fo=.1, sat=.5, wide=1.3, valley=.4); A('sea_iceberg_groan_train', d + .25, 3, 0, e - d - .2, -19, .4, fi=.2, fo=.2, lo=60, hi=1800, sat=.6, valley=.5); H('ice_slow_crack', d + .55, 7.03, .5, -17, .5, sat=.6, lo=60, pan=.6, valley=.4)
A('wind_wires_howl_gust', e - .25, 8, 0, g - e + .2, -16, (.6, 1.5), fi=.8, fo=.03, lo=250, hi=8000)
H('fire_start', f, .07, 1.6, -13, .7, sat=.5, win=.05, valley=.3, wide=1.3); H('furnace_ignite_b', f, .03, 1., -10, .5, sat=.6, win=.02, valley=.4); H('thunder_tearing_sky', f, .2, 1.1, -15, .8, sat=.5, wide=1.3, win=.05); M.drop(f, 130, D1 * 1.5, -13, .8, 9)
A('fire_roaring_wide', f + .02, 5, 0, g - f - .04, -12, (.55, 1.1), fi=.3, fo=.02, lo=70, sat=.5, wide=1.4, valley=.3); A('waterfall_huge', f + .1, 3, 0, g - f - .12, -15, (.5, 1.), fi=.8, fo=.02, lo=60, sat=.3, wide=1.3); A('lion_roar_long', f + .3, 1.0, .05, g - f - .34, -14, (.45, .6), fi=.15, fo=.04, lo=70, hi=3000, sat=.6, even=.5, valley=.4)
T(f, g - f - .02, D2, -19, .6, .01, 2., ((1, 1), (2, .6), (3, .4)), 2.5); A('thunder_reverse_swell', g - .02, 12.95, .9, 0, -17, 1.1, fi=.5, fo=.01, hi=4500)

# 3 · on the ground: a breath of quiet, and then the sky begins to sing
A('wind_organ_pipe_howl', g, 14, 0, .8, -31, D3 / 220, fi=.1, fo=.5, hi=1500, bus='bed'); sm = C.every('small one'); hush = C('one breath')
A('thunder_deep_monster_roll', g + .1, 3, 0, hush - g - .15, -22, (.8, 1.1), fi=.9, fo=.03, hi=450, sat=.4, bus='bed')
for i, t in enumerate(sm):
    p = (-.7, .65, -.35, .8, -.85, .4, -.5, .15)[i]; k = i / 7; falling(t, .62 - .22 * k, -19 + 2 * k, 1. + .12 * (i % 3), p, 8.6 + .2 * (i % 4))
    H('volcano_yasur_blast', t, (6.08, 8.52, 9.07, 9.95)[i % 4], .5 - .2 * k, -10 + 1.5 * k, 1.5 + .15 * (i % 3), sat=.5, pan=p * .8, valley=.4, fo=.25); H('footfall_stomps_heavy', t, (2.5, 5.0, 6.25, 7.72)[i % 4], .3, -9 + 1.5 * k, .75 + .08 * (i % 3), sat=.6, pan=p * .6, valley=.5)
    H('avalanche_denali_blocks', t, (3.0, 2.66, 3.24, .16)[i % 4], .35, -11 + k, 1. + .1 * (i % 2), sat=.4, pan=p, valley=.4); M.drop(t, 150, D1 * 1.5, -16 + 2 * k, .3, 12, .2)
M.holes.append((hush, C('the great one') - .01, -52, .03))

# 4 · one breath without a sound. Then its voice, from above
h, z = C('the great one'), C('it lands'); u = z - h
A('elk_bugle_with_growl', h, 3.1, 0, u - .05, -12, (.62, .42), fi=.2, fo=.02, lo=130, hi=5500, sat=.5, wide=1.2, even=.4, valley=.3); A('lion_roar_long', h + .05, 1.05, 0, u - .1, -13, (.6, .38), fi=.2, fo=.02, lo=70, hi=3500, sat=.6, even=.5, valley=.4)
A('wind_wires_howl_gust', h, 9.3, 0, u - .05, -13, (1.6, .6), fi=.35, fo=.02, lo=250, hi=8000, wide=1.3); A('f16_takeoff', h, 8.6, 0, u - .05, -11, (1.5, .8), fi=.4, fo=.02, lo=90, hi=8000, sat=.4, wide=1.3, valley=.3); A('fire_roaring_wide', h, 6, 0, u - .05, -15, (1., .5), fi=.4, fo=.02, lo=70, sat=.5, valley=.3); T(h, u - .05, 900, -21, .3, .01, .3, ((1, 1), (2, .4), (3, .2)), 2., 1.); M.holes.append((z - .06, z - .001, -60, .015))

# 5 · it lands. Twice, as thunder does: the stone, and then the ground that comes back
s, w = C('stones and fire'), C('a glowing bowl')
H('volcano_yasur_blast', z, 6.08, 1.7, -7, .62, sat=.7, wide=1.3, valley=.3, fo=1.2); H('thunder_close_wallshaker', z, .46, 1.6, -7, .72, sat=.7, wide=1.3, valley=.2); H('thunder_direct_hit', z, .43, 1.1, -10, .8, sat=.6, hi=8000); H('boom_dam_blast', z, .97, 1.4, -9, .6, hi=3000, sat=.6, win=.05)
H('footfall_stomps_heavy', z, 7.72, .8, -9, .4, sat=.6, valley=.4); H('furnace_ignite_b', z, .03, 1., -11, .4, sat=.6, win=.02); H('glass_concrete_dumpster', z, .03, .6, -14, .45, sat=.5, hi=5000); M.drop(z, 210, D1, -7, 2., 7, .9, 2.4)
k = z + .19; H('thunder_strike_wide_tail', k, 1.12, 1.5, -10, .75, sat=.6, wide=1.5, valley=.3, win=.05); H('avalanche_denali_blocks', z, 3.0, .9, -9, .9, sat=.6, valley=.3, eq=((900, 4, .7),)); H('avalanche_denali_blocks', k, 3.24, 1., -11, .55, sat=.6, valley=.4); M.drop(k, 110, D1, -11, 1.2, 8, .5)
A('fire_roaring_wide', z + .1, 8, 0, w - z + .1, -15, .7, fi=.1, fo=.7, lo=80, wide=1.4, shape=[(0, 0), (1.3, -8)]); A('rock_rubble_slide', s, 8.2, .02, 1.1, -18, .8, fi=.1, fo=.7, lo=120, wide=1.5); r = np.random.default_rng(8); t = s + .12
for i in range(11): H('footfall_stomps_heavy', t, (2.5, 3.66, 5.0, 6.25, 7.72)[i % 5], .2, -18 - i, 1.1 + .8 * r.random(), lo=90, hi=5000, pan=r.uniform(-.8, .8), bus='fx', valley=.5); t += .05 + .1 * r.random()

# 6 · a glowing bowl; ash falls like snow
A('fire_crackle_close', w - .2, 6, 0, C.long - w + .2, -27, .8, fi=.3, fo=.6, lo=200, wide=1.3, bus='last'); A('volcano_lava_gushing', w - .2, 24, 0, C.long - w + .2, -27, .6, fi=.3, fo=.6, bus='last', valley=.5); T(w - .1, C.long - w + .1, D4, -30, .4, .6, parts=((1, 1), (1.5, .5), (2, .3)), beat=.8, bus='last'); T(w - .1, C.long - w + .1, D2, -28, .4, .6, bus='last')
H('bowl_tibetan_long', w, .05, C.long - w, -23, D4 / 276., fi=.01, bus='last', hi=3500, heaven=.9, win=.05, fo=.8)

if __name__ == '__main__':
    x = M.master([(b, -5, .3), (d, -6, .4), (z, -12, .7)], gain=-8, tilt=2., fade=.4, ride=[(0, 0), (C.long, 0)], push=[(h, 0), (h + .3, 2), (z - .05, 2), (z, 5), (z + .6, 5), (z + 1.1, 1), (C.long, 0)])
    loudness(8, '8', x, C)
