"""47 SKY HAND, the sound of the long film. Its one sound: the biggest bell there is, two octaves too low. A real church bell and a tamtam, slowed until they are as large as the hand: far away when the palm lights up,
stopped dead when the hand closes, and whole when it strikes the ground. The hand itself is a mountain that moves: a glacier, an avalanche, thunder. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('sky-hand'); M = Film(C.long); A, H, T = M.add, M.hit, M.tone
D1, D2, A2, D3, A3, D4, A4 = 36.71, 73.42, 110., 146.83, 220., 293.66, 440.
def bell(t, L, sp, long, **k):
    H('bell_great_church', t, .13, long, L, sp, win=.08, **k); H('gong_tamtam_huge', t, .3, long, L - 3, sp * 1.3, win=.3, fi=.004, hi=k.get('hi', 5000), bus=k.get('bus', 'hit'))
    H('bell_great_church', t, .13, min(long, 2.4), L - 2, sp * 2.5, win=.08, lo=260, hi=6000, eq=((1100, 5, .7),), heaven=.6, fo=min(long, 2.4) * .7)   # its overtones: what a phone can carry of it
def stones(t, n, L, step=.09, seed=1):
    r = np.random.default_rng(seed); u = t
    for i in range(n): H('footfall_stomps_heavy', u, (2.5, 3.66, 5.0, 6.25, 7.72)[i % 5], .2, L - i * .8, 1.1 + .9 * r.random(), lo=90, hi=5000, pan=r.uniform(-.8, .8), bus='fx', valley=.5); u += step * (.6 + r.random())

# 1 · the palm opens; the ground does not want to
a, b = C('you open your palm'), C('torn out')
A('wind_organ_pipe_howl', 0, 20, 0, b, -32, D3 / 220, fi=.3, fo=.05, hi=1600, bus='bed'); T(a, b - a - .06, D3, -29, 1.1, .02, 2 ** (5 / 12), ((1, 1), (2, .5), (3, .25)), 1.8)
A('thunder_deep_monster_roll', a + .2, 3, 0, b - a - .28, -21, (.8, 1.2), fi=.8, fo=.03, hi=500, sat=.5, valley=.5, bus='bed'); A('rock_rubble_slide', a + .5, 5, 0, b - a - .58, -26, 1., fi=.6, fo=.03, lo=200, pan=.3); M.holes = [(b - .07, b - .001, -34, .03)]

# 2 · torn out: roots, rock, a country that tears
H('thunder_close_wallshaker', b, .46, 1.2, -11, .95, sat=.5, wide=1.2, valley=.3); H('avalanche_denali_blocks', b, 3.0, 1.2, -11, .7, sat=.5, valley=.4); H('wood_dry_branch_break', b, 1.06, .4, -14, .45, lo=100, sat=.5, valley=.4); H('boom_dam_blast', b, .97, .9, -13, .85, hi=3000, sat=.4, win=.05); M.drop(b, 170, D1, -11, 1.1, 8, .5, 2.)
u = C('stones fall'); c = C('above the clouds'); A('rock_rubble_slide', b + .05, 7.8, .02, c - b - .1, -16, (.8, .6), fi=.02, fo=.3, lo=90, sat=.3, wide=1.4); A('glacier_calving_deep', u, 9.2, .05, c - u - .1, -17, (.9, 1.4), fi=.1, fo=.12, sat=.5, valley=.4); stones(u + .1, 9, -18, .11, 3)
T(b + .1, c - b - .15, D2, -21, .5, .06, 2., ((1, 1), (2, .5)), 2.); A('wind_wires_howl_gust', u, 9, 0, c - u - .03, -22, (.7, 1.5), fi=.6, fo=.02, lo=250)

# 3 · above the clouds: suddenly almost nothing. Wind, evening; then something as large as a country comes up
d, e, f, g = C('the clouds bulge'), C('the palm lights'), C('the hand turns'), C('it dives')
A('wind_organ_pipe_howl', c + .02, 34, 0, g - c, -27, D3 / 220, fi=.15, fo=.05, hi=1600, heaven=.4, bus='bed'); A('wind_wires_howl_gust', c + .02, 1, 0, 1.4, -30, .7, fi=.1, fo=.8, lo=300, hi=4000, pan=-.5, bus='bed'); T(c, g - c, D4, -36, .8, .2, bus='bed')
A('thunder_deep_monster_roll', d, 2, 0, g - d, -18, (.7, .95), fi=.6, fo=.05, hi=700, sat=.5, valley=.6); A('glacier_calving_deep', d + .1, 13.5, 0, g - d - .15, -18, (.6, .8), fi=.4, fo=.05, sat=.5, valley=.4); T(d, e - d + .4, D1, -20, .7, .3, 2., drive=2.); A('avalanche_denali_blocks', d + .3, 1.6, .02, .9, -23, .4, fi=.3, fo=.4, valley=.6)
bell(e, -10, .5, 1.6, heaven=1., fo=1.2); H('horn_clash_bighorn', e, .28, .15, -20, .8, lo=300); A('voice_chant_layered', e, 2, 0, g - e, -19, .75, fi=.25, fo=.05, lo=100, hi=2500, heaven=1., bus='fx'); T(e, g - e, D3, -27, .1, .05, parts=((1, 1), (2, .5), (3, .35), (4, .2)), beat=.8)
A('wood_dry_branch_break', f, .3, .02, .6, -21, .28, fi=.02, lo=50, hi=1500, sat=.6, valley=.5); A('sea_iceberg_groan_train', f, 6, 0, g - f - .04, -18, (.5, .33), fi=.1, fo=.03, lo=70, hi=2200, sat=.5, valley=.5)                      # a wrist of rock
A('thunder_reverse_swell', g - .04, 12.95, .65, 0, -18, 1.1, fi=.4, fo=.01, hi=4000); M.holes.append((g - .05, g - .001, -30, .02))

# 4 · it dives: the whole sky comes down with it
s, w, x = C('it comes down'), C('the fingers go past'), C('the hand closes')
H('thunder_tearing_sky', g, .2, 1.6, -12, .9, sat=.4, wide=1.4, valley=.3, win=.05); H('boom_dam_blast', g, .97, .8, -15, .8, hi=2500, sat=.4, win=.05); M.drop(g, 150, D1 * 1.5, -14, .8, 9)
A('waterfall_huge', g + .1, 8, 0, x - g - .16, -17, (.5, .8), fi=.6, fo=.04, lo=60, hi=4500, wide=1.3)
A('wind_wires_howl_gust', s, 8.6, 0, x - s - .06, -16, (.5, 1.1), fi=.7, fo=.02, lo=150, hi=5000); A('thunder_deep_monster_roll', s, 6, 0, x - s - .06, -17, (.8, 1.2), fi=.5, fo=.02, hi=600, sat=.5, valley=.5); T(s, x - s - .07, D2, -20, 1., .02, .5, ((1, 1), (2, .6), (3, .4)), 2.5)
A('whoosh_swipes', w + .12, 4.22, .12, .4, -14, .5, fi=.1, fo=.2, lo=90, hi=5000, pan=[(0, -.8), (.4, .8)]); A('whoosh_swipes', w + .28, 5.08, .12, .3, -15, .45, fi=.1, fo=.15, lo=90, hi=5000, pan=[(0, .8), (.3, -.6)]); M.holes.append((x - .07, x - .001, -42, .03))

# 5 · it closes: the bell, stopped dead by the hand; then it squeezes
q, r, z = C('it squeezes'), C('it lets go'), C('the hand strikes')
bell(x, -10, .5, .55, sat=.5, valley=.4, fo=.15); H('thunder_close_wallshaker', x, 2.12, .6, -10, .8, sat=.6, valley=.3, fo=.2); H('horn_clash_bighorn', x, .28, .3, -11, .4, sat=.6, valley=.4, lo=60); H('footfall_stomps_heavy', x, 7.72, .6, -9, .45, sat=.6, valley=.4); M.drop(x, 180, D1, -10, .6, 9, .6, 2.2)
A('sea_iceberg_groan_train', x + .12, 3, 0, q - x - .12, -16, (.6, .95), fi=.1, fo=.02, lo=80, hi=3000, sat=.6, valley=.4); A('ice_slow_crack', x + .15, 2.9, 0, q - x - .15, -18, (.4, .6), fi=.05, fo=.02, lo=60, hi=3500, sat=.6, valley=.4); T(x + .1, q - x - .12, D1 * 2, -20, .4, .01, 2 ** (7 / 12), ((1, 1), (2, .6), (3, .4)), 2.5)
H('volcano_yasur_blast', q, 6.08, .5, -12, 1.2, sat=.6, valley=.3, fo=.3); H('glass_concrete_dumpster', q, .03, .4, -14, .5, sat=.5, lo=80, hi=5000); H('avalanche_denali_blocks', q, 3.24, .5, -13, .8, sat=.5, valley=.3); M.drop(q, 150, D1 * 1.5, -13, .45, 11)
A('wind_wires_howl_gust', r, 9.3, 0, z - r - .1, -17, (1.4, .7), fi=.03, fo=.03, lo=200, hi=6000, pan=[(0, .5), (.35, 0)]); T(r, z - r - .1, D3 * 2, -24, .03, .01, .33, ((1, 1), (2, .4)), 1.5); M.holes += [(r - .16, r - .001, -28, .06), (z - .085, z - .001, -60, .02)]     # half a breath with nothing in it

# 6 · it strikes
v, o = C('the wave runs'), C('its print glows')
bell(z, -6, .25, C.long - z, sat=.3, heaven=.6, fo=1.6, hi=4000); H('bell_great_church', z, .13, C.long - z, -13, .5, fo=1.6, heaven=.8, win=.08)
H('thunder_close_wallshaker', z, .46, 1.7, -7, .75, sat=.7, wide=1.3, valley=.2); H('thunder_strike_wide_tail', z, 1.12, 1.9, -10, .8, sat=.5, wide=1.4, valley=.2, fo=1.4, win=.05); H('boom_dam_blast', z, .97, 1.4, -10, .65, hi=2800, sat=.6, win=.05); H('volcano_yasur_blast', z, 6.08, 1.3, -11, .7, sat=.6, valley=.3)
H('footfall_stomps_heavy', z, 7.72, .8, -9, .4, sat=.6, valley=.3); H('avalanche_denali_blocks', z + .02, 3.24, 1.3, -11, .6, sat=.5, valley=.4); H('horn_clash_bighorn', z, .15, .25, -12, .5, sat=.5); M.drop(z, 200, D1, -7, 2., 7, .9, 2.4); M.drop(z + .16, 100, D1, -13, 1.1, 8)
A('avalanche_denali_blocks', v, .5, .05, 1.0, -16, .55, fi=.1, fo=.6, lo=80, wide=1.5, sat=.3, valley=.3); A('rock_rubble_slide', v - .1, 8.2, 0, 1.3, -20, .8, fi=.1, fo=.8, lo=120, wide=1.5); stones(v + .15, 9, -20, .11, 8)
T(o, C.long - o, D4, -31, .3, .7, parts=((1, 1), (1.5, .5), (2, .4), (3, .15)), beat=1.1, bus='last'); A('voice_chant_layered', o - .1, 6, 0, C.long - o + .1, -27, .75, fi=.4, fo=.7, lo=100, hi=2200, heaven=1., bus='last')

if __name__ == '__main__':
    x_ = M.master([(b, -6, .4), (x, -9, .4), (z, -12, .7)], gain=-8, tilt=1.5, fade=.5, ride=[(0, 1), (c, 1), (d, 0), (C.long, 0)], push=[(x - .02, 0), (x, 2), (x + .3, 0), (z - .02, 0), (z, 5), (z + .6, 5), (z + 1.1, 1), (C.long, 0)])
    loudness(47, '47', x_, C)
