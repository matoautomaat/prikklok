"""65 ALTAR OF STILL WATER, the sound of the long film. Its one sound: one bell. A real temple bell, struck at dawn on the island of Phu Quoc; it rings for more than nine seconds over black water, everything grows under it,
and then it is taken away in the middle of its ringing. What comes after that silence is as thin as a hair. This film is about quiet: the loud parts are few, and the silences are real. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('still-water-altar'); M = Film(27.); A, H, T = M.add, M.hit, M.tone
D1, D2, A2, D3, F3, A3, D4, A4, D5 = 36.71, 73.42, 110., 146.83, 174.61, 220., 293.66, 440., 587.33; B = D3 / 171.3
def drip(t, L, sp=1., pan=0., bus='fx'): H('splash_drops', t, (.67, 2.07)[int(t) % 2], .4, L, sp, win=.05, pan=pan, heaven=1., bus=bus); T(t + .012, .7, D5 * sp, L - 5, .003, .5, 1.14, ((1, 1), (2, .1)), decay=8, bus=bus); T(t + .012, .5, D4 * sp, L - 9, .003, .4, 1.1, ((1, 1),), decay=8, bus=bus)
def heart(t, L): H('timpani_f', t, .01, .5, L, .4, win=.02, hi=900, sat=.5, valley=.3); H('footfall_stomps_heavy', t, 7.72, .3, L - 3, .5, hi=900, sat=.5); M.drop(t, 95, D1 * 1.4, L - 2, .38, 11, .2)

# 1 · the loud world. It is turned down like a lamp
b, m, w = C('two sleeves'), C('the hands meet: one'), C('black water')
A('fire_roaring_wide', 0, 3, 0, m, -10, .8, fi=.2, fo=.6, lo=110, hi=9000, eq=((900, 5, .7),), wide=1.4, sat=.2, shape=[(0, 0), (.3, -7), (2.2, -7), (2.35, -3), (2.5, -8), (4.3, -9), (5.4, -22)]); A('bonfire_hiss', 0, 6, 0, m, -14, .9, fi=.2, fo=.6, lo=300, wide=1.5, shape=[(0, 0), (.3, -4), (4.3, -6), (5.4, -20)]); A('wind_wires_howl_gust', 0, 6, 0, m, -15, (.8, .6), fi=.3, fo=.8, lo=150, shape=[(0, 0), (.4, -6), (4.4, -6), (5.4, -20)])
A('thunder_deep_monster_roll', 0, 4, 0, 5.2, -23, .9, fi=.1, fo=1.4, hi=500, sat=.4, bus='bed'); A('bison_bellow_b', .1, 3.5, .05, .8, -15, .5, fi=.05, fo=.5, lo=60, hi=1800, sat=.5, pan=.6, valley=.7); H('avalanche_denali_blocks', 2.3, 2.15, .5, -25, .7, pan=-.6, valley=.6, bus='fx')
A('cloth_slide', b, .35, 0, .6, -24, .7, fi=.08, fo=.3, lo=200, hi=8000, wide=1.3)
heart(m, -11); H('bowl_tibetan_long', m, .02, 1.3, -21, D4 / 275.9, win=.02, heaven=.8, fo=.9); A('breath_out', m + .25, .35, 0, 1., -26, .55, fi=.2, fo=.5, lo=200, hi=4500, valley=.4); T(m, 1.3, D2, -26, .05, .9)

# 2 · black water. One drop. One bell
d, t = C('one drop'), C('THE BELL'); s, l = C('SILENCE. Everything'), C('the altar is there')
T(w, d - w + .1, D1 * 2, -36, .5, .1, bus='bed'); A('cave_drips', w, 6, 0, d - w, -44, .6, fi=.4, fo=.1, lo=300, bus='bed'); M.holes = [(w + .35, d - .003, -14, .2)]
drip(d, -13, .8)
H('temple_bell', t, .1, s - t, -8, B, win=.2, fo=.02, heaven=.6, sat=.15, even=.2); H('temple_bell', t, .1, s - t, -10, B * 2, win=.2, fo=.02, heaven=.5, pan=.15); H('temple_bell', t, .1, 5., -17, B * 4, win=.1, fo=4., heaven=.8, pan=-.2); H('temple_bell', t, .1, s - t, -13, B / 2, win=.2, fo=.02, sat=.4)     # it, its overtones, and its shadow under the water
H('gong_warm_deep', t, .22, s - t, -17, D2 / 74.3, fo=.02, heaven=.4); H('bowl_tibetan_long', t, .02, s - t, -20, D4 / 275.9, win=.02, fo=.02); H('glass_hit_c6', t, .01, 1., -21, D5 * 2 / 1049.5, win=.02, heaven=.9); M.drop(t, 140, D1 * 2, -12, 1.4, 7, .8)
A('wave_ocean_cauldron_wide', t + .2, 6, 0, 2.4, -29, .4, fi=.8, fo=1.2, hi=900, wide=1.5)                                                       # the ring runs over the water

# 3 · far below, stone moves
f, c, e, o = C('far below'), C('candles catch'), C('the giant trembles'), C('the eyes are open')
A('sea_iceberg_groan_train', f, 3, 0, l - f, -20, (.35, .5), fi=.8, fo=.1, lo=50, hi=1500, sat=.5, valley=.5); A('rock_scrape', f + .15, .3, 0, 1.6, -21, .55, fi=.5, fo=.2, lo=70, hi=3500, sat=.5, wide=1.3, valley=.6); A('glacier_calving_deep', f + .1, 9.3, 0, l - f - .15, -20, (.6, .9), fi=1., fo=.05, sat=.4, valley=.4); T(f, l - f - .03, D1, -22, 1.2, .02, 2., ((1, 1), (2, .7), (3, .4)), drive=2.)
M.holes.append((l - .05, l - .001, -12, .02)); H('footfall_stomps_heavy', l, 7.72, .8, -9, .42, sat=.6, valley=.5); H('thunder_close_wallshaker', l, 2.12, 1.2, -13, .6, sat=.5, valley=.4, hi=4000); H('horn_clash_bighorn', l, .28, .4, -13, .35, sat=.6, valley=.6); H('avalanche_denali_blocks', l, 3., .9, -13, .5, sat=.5, valley=.5); H('gong_bronze_dark', l, .1, 2.4, -16, .5, win=.2, fo=1.6, heaven=.5); M.drop(l, 150, D1, -11, 1.3, 7, .5, 2.1)
for i in range(9): H('fire_start', c + .165 * i, .07, .3, -23 + (i % 3), 1.1 + .1 * (i % 4), win=.05, lo=250, hi=7000, pan=(-.8, .8, -.55, .55, -.3, .3, -.9, .9, 0)[i], bus='fx', valley=.3)
for i, (u, n) in enumerate(((.25, D5), (.55, A4), (.8, 698.5), (1.1, D5 * 2), (1.35, A4 * 2))): H('bell_temple_ring', c + u, 1.1, .9, -29, n / 621., win=.15, lo=300, pan=(-1) ** i * .6, heaven=1., bus='fx', fo=.7)
A('voice_deep_drone', c, 1, 0, s - c - .02, -24, .5, fi=2., fo=.015, lo=50, hi=900, sat=.4, valley=.4)
for i in range(12): H('ice_crack_snap', e + .28 * i + .05 * (i * 5 % 3), (.25, 1.02, 2.45)[i % 3], .15, -27 + .5 * i, .5, lo=80, hi=3000, sat=.4, pan=(-1) ** i * .4, valley=.4, bus='fx')                                  # it trembles: stone against stone
A('bear_grizzly_growl_close', e + .1, 1., .05, 1.6, -21, .4, fi=.3, fo=.6, lo=50, hi=1600, sat=.5, valley=.6); H('gong_bronze_dark', o, .1, 1.8, -15, .7, win=.2, fo=1.4, heaven=.6, hi=3500); H('glass_hit_c6', o, .01, .8, -21, A4 / 1049.5 * 1.5, win=.02, heaven=.9); M.drop(o, 110, D1 * 1.5, -17, .6, 10)
A('ice_lake_singing', o, 4.6, 0, s - o - .01, -20, (.4, .75), fi=2.2, fo=.012, lo=60, sat=.4, wide=1.4); T(o, s - o - .01, D2, -20, 2.4, .012, 2 ** (7 / 12), ((1, 1), (2, .7), (3, .5), (4, .3)), drive=2.2); A('thunder_reverse_swell', s - .01, 12.95, 1.2, 0, -16, 1., fi=1., fo=.01)
heart(C('heart, first'), -9); heart(C('heart, second'), -11)

# 4 · taken away. A hair of sound. Nothing. And then it slides apart
x, y, z = C('the cut:'), C('SILENCE until'), C('it slides apart'); M.holes += [(s, x - .002, -96, .012), (y, z - .003, -96, .012)]
H('sword_draw', x, .55, .22, -17, 1.6, win=.05, lo=900, hi=14000); H('whoosh_swipes', x, 4.22, .25, -21, 1.7, win=.05, lo=700, pan=[(0, -.9), (.25, .9)]); T(x + .004, .49, D5 * 4, -25, .004, .15, .995, ((1, 1), (1.5, .3)), beat=3.); T(x + .004, .49, D5 * 2, -30, .004, .15)
n = C('two fingers'); H('ice_boom_hydrophone', z, 5.4, 1.2, -9, .6, sat=.5, heaven=.4); H('ice_pond_cracking', z, 4.53, 1., -11, .6, sat=.5, wide=1.4, valley=.4); H('glass_concrete_dumpster', z, .03, .8, -13, .6, sat=.4); H('avalanche_denali_blocks', z, 3.24, 1., -12, .6, sat=.5, valley=.4); M.drop(z, 150, D1, -11, 1., 8)
for i, u in enumerate((.32, .55, .74, .98, 1.2, 1.46, 1.72, 2.0, 2.3)): H(('horn_clash_bighorn', 'ice_boom_hydrophone', 'ice_pond_cracking')[i % 3], z + u, (.28, 5.4, 4.53)[i % 3], .5, -19 - .5 * i, .5 + .07 * (i % 4), sat=.4, pan=(-1) ** i * .7, valley=.6, heaven=.3, bus='fx'); H('glass_clink', z + u + .06, .44, .3, -27 - .4 * i, .9 + .1 * (i % 4), pan=(-1) ** (i + 1) * .8, heaven=.7, bus='fx')
A('rock_rubble_slide', z + .1, 8.2, 0, n - z - .2, -24, .6, fi=.2, fo=1.2, lo=100, wide=1.4, valley=.4); T(z, n - z - .1, D1 * 2, -27, .3, .8, .75)

# 5 · two fingers. The fire breathes in. A wall
g, v, k = C('a breath in'), C('the wall of fire'), C('fire and altar'); M.holes.append((n - .12, n - .001, -40, .08))
H('finger_snap', n, .02, .5, -9, .9, win=.02, valley=.6, heaven=.7); H('anvil_strike_forge', n, .01, .15, -19, 2.4, win=.02, lo=900, heaven=.6)
A('fire_start', v - .03, 1.3, v - g, 0, -15, 1., back=True, fi=.2, fo=.01, lo=80); A('breath_out', v - .03, .9, v - g, 0, -16, .7, back=True, fi=.2, fo=.01, lo=150); A('geyser_grand_burst', v - .03, 6, v - g, 0, -18, (.6, 1.6), fi=.25, fo=.01, lo=150); M.holes.append((v - .035, v - .001, -50, .01))
H('furnace_ignite_b', v, .03, 1.6, -9, .45, sat=.6, win=.02, valley=.4); H('volcano_yasur_blast', v, 6.08, 1.7, -8, .55, sat=.7, wide=1.3, valley=.3, fo=1.3); H('thunder_close_wallshaker', v, .46, 1.4, -10, .65, sat=.6, wide=1.3); H('boom_dam_blast', v, .97, 1.2, -12, .55, hi=2600, sat=.5, win=.05); H('avalanche_denali_blocks', v, 3., .7, -12, .8, sat=.5); M.drop(v, 200, D1, -8, 1.9, 6, .9, 2.3)
A('fire_roaring_wide', v + .02, 7, 0, k - v + .7, -10, (.75, .6), fi=.05, fo=1., lo=80, sat=.4, wide=1.5, shape=[(0, 0), (1.5, -3), (2.7, -5)], eq=((700, 4, .7),)); A('bonfire_hiss', v + .05, 9, 0, k - v + .5, -17, .7, fi=.1, fo=1., lo=200, wide=1.5); A('waterfall_huge', v + .02, 8, 0, k - v + .4, -16, .5, fi=.1, fo=1., lo=60, hi=3500, wide=1.4); A('lion_roar_long', v + .15, 1.05, .02, 1.7, -17, .4, fi=.1, fo=.9, lo=70, hi=2500, sat=.6, even=.4, valley=.6)
T(v, k - v + .3, D2, -22, .1, 1., parts=((1, 1), (2, .7), (3, .5)), drive=2.); H('temple_bell', v, .1, 2.6, -17, B / 2, win=.2, fo=1.4, sat=.4)
A('sea_iceberg_groan_train', k, 6, 0, .95, -17, (.5, .3), fi=.1, fo=.35, lo=50, hi=1800, sat=.5, valley=.6); H('footfall_stomps_heavy', k, 7.72, .7, -15, .38, sat=.5, valley=.6); M.drop(k, 100, D1, -15, .8, 7); A('wave_ocean_cauldron_wide', k + .1, 12, 0, .8, -20, .5, fi=.2, fo=.3, hi=1500, wide=1.4)

# 6 · the real place. One drop; the bell, far away
h, j = C('back in the real'), C('the bell, far'); M.holes.append((h - .14, h - .001, -34, .1)); drip(h, -17, .9, .2, 'last'); H('temple_bell', j, .1, 27 - j, -19, B, win=.2, hi=1400, fo=.5, heaven=1., bus='last'); A('wind_organ_pipe_howl', h - .1, 14, 0, 27 - h + .1, -32, D3 / 220, fi=.3, fo=.4, hi=1200, bus='last')

if __name__ == '__main__':
    q = M.master([(t, -6, 1.), (l, -4, .5), (v, -8, .5)], gain=-7, tilt=2., fade=.3, push=[(v - .01, 0), (v, 5), (v + .8, 3), (v + 1.6, 0)])
    loudness(65, '65', q, C)
