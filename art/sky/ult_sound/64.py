"""64 STARLESS HOUR, the sound of the long film. Its one sound: a glass that sings, and then does not. One clear note when the eyes open; it hangs in the air until everything stops. Behind it waits the voice of a black hole:
a blue whale, a frozen lake and a tamtam, one or two octaves too low. Between his words there is room: this film whispers, and strikes four times. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('starless-hour'); M = Film(27.9); A, H, T = M.add, M.hit, M.tone
D1, D2, A2, D3, F3, A3, D4, A4, D5 = 36.71, 73.42, 110., 146.83, 174.61, 220., 293.66, 440., 587.33
def glass(t, f, L, long, **k): H('glass_pure_t', t, .02, long, L, f / 430.3, win=.02, fi=.002, fo=long * .5, **k)
def beat(t, L):   # a heart, far away: a hand on a drum
    for u, l, v in ((0, 0, .42), (.27, -4, .36)): H('timpani_f', t + u, .01, .5, L + l, v, win=.02, hi=900, sat=.4, valley=.4, bus='fx'); M.drop(t + u, 85, D1 * 1.4, L + l - 5, .3, 12, .2)

# 1 · dusk. He is alone with an army, and he is not in a hurry
f, s, e, w, c, q = C('a finger touches'), C('the silk is lifted'), C('the eyes open'), C('the eyes light'), C('the fingers cross'), C('SILENCE')
A('wind_organ_pipe_howl', 0, 8, 0, 6.2, -23, D3 / 220, fi=1., fo=1., hi=1300, bus='bed'); A('bonfire_hiss', 0, 3, 0, 6.1, -23, .8, fi=.4, fo=.8, lo=300, hi=7000, wide=1.4, bus='bed'); A('thunder_deep_monster_roll', .3, 10, 0, 5.6, -29, .7, fi=1.5, fo=1., hi=300, bus='bed'); T(0, 6.1, D2, -31, 1.5, .8, bus='bed')
for t in (.55, 1.95, 3.0, 4.35, 5.4): beat(t, -18 + t * .3)
H('fire_crackle_close', 1.25, 9.4, .4, -19, .9, win=.2, pan=.6, lo=300); H('cloth_slide', f, 2.5, .3, -19, 1., win=.1, lo=200, hi=8000); A('cloth_slide', s, .45, 0, 1.5, -19, .62, fi=.2, fo=.5, lo=250, hi=7000, pan=[(0, -.2), (1.5, .4)]); A('cloth_slide', s + .5, 1.5, 0, 1.0, -20, .5, fi=.2, fo=.4, lo=250, hi=6000)
A('breath_out', e - .55, .35, .0, .5, -21, .8, fi=.2, fo=.1, lo=300, hi=6000); M.holes = [(e - .09, e - .001, -26, .06)]

# 2 · the eyes open: the note
glass(e, D5, -12, 2.72, heaven=1.); glass(e, D4, -17, 2.7, heaven=.6); H('glass_hit_c6', e, .01, 1.2, -21, D5 * 2 / 1049.5, win=.02, heaven=1.); H('gong_warm_deep', e, .22, 2.6, -17, D2 / 74.3, fo=1.2, heaven=.5); M.drop(e, 110, D1 * 1.5, -19, .8, 9)
T(e + .1, q - e - .1, D5, -30, .8, .01, parts=((1, 1), (1.5, .3), (2, .3)), beat=1.3); A('ice_lake_singing', e + .2, 1., 0, q - e - .22, -24, D4 / 288 / 2, fi=1., fo=.03, lo=60, hi=1200, sat=.4, valley=.3); A('whale_blue_call_10x', w, 5.4, 0, 1.35, -24, .8, fi=.4, fo=.2, heaven=.6)
A('cloth_slide', C('sleeves'), .3, 0, .45, -23, .8, fi=.05, fo=.15, lo=250, hi=8000); H('bowl_tibetan_long', c, .02, 1.2, -16, D4 / 275.9, win=.02, heaven=.9); H('glass_hit_c6', c, .01, .8, -19, A4 * 2 / 1049.5, win=.02, heaven=.8, pan=.3); H('gong_bronze_dark', c, .1, 1.2, -18, .8, win=.2, hi=3000)
A('thunder_reverse_swell', q, 12.95, .85, 0, -16, 1., fi=.7, fo=.012, hi=5000); A('wind_wires_howl_gust', q, 9.6, .8, 0, -20, (.7, 1.6), fi=.7, fo=.012, lo=250); T(c, q - c, D2, -21, .7, .012, 2., ((1, 1), (2, .5), (3, .3)), drive=2.)

# 3 · nothing at all. Then white
z, r, u, v = C('white:'), C('the white tears'), C('the tunnel'), C('out of the tunnel'); M.holes.append((q, z - .001, -90, .015))
H('thunder_close_wallshaker', z, .46, .9, -9, .7, sat=.6, wide=1.3, valley=.3); H('gong_tamtam_huge', z, .3, 1.8, -12, .55, win=.3, fi=.003, fo=1.4, hi=4500, heaven=.5); H('volcano_yasur_blast', z, 6.08, .8, -12, .6, sat=.6); H('footfall_stomps_heavy', z, 7.72, .7, -12, .4, sat=.6); M.drop(z, 200, D1, -8, 1.7, 7, .8, 2.3)
A('canvas_tear', r, .36, 0, u - r, -14, .8, fi=.02, fo=.05, lo=250, hi=9000, sat=.3, wide=1.3); A('paper_tear', r + .05, .28, 0, u - r - .05, -14, .62, fi=.05, fo=.02, sat=.5, wide=1.4, valley=.3); A('ice_slow_crack', r, 2.82, 0, u - r, -20, .5, fi=.05, fo=.03, sat=.5, lo=80)

# 4 · dragged through the stars
long = v - u; H('boom_dam_blast', u, .97, 1.0, -13, .8, hi=3000, sat=.4, win=.05); M.drop(u, 140, D1, -13, .9, 8)
A('f16_takeoff', u, 5.8, 0, long - .02, -14, (.6, 1.1), fi=.4, fo=.03, lo=80, hi=8000, sat=.4, wide=1.4, valley=.2); A('waterfall_huge', u, 6, 0, long - .02, -17, (.5, 1.2), fi=.6, fo=.03, lo=70, hi=6000, wide=1.4); T(u, long - .02, D2, -20, .5, .02, 4., ((1, 1), (2, .6), (3, .4)), drive=2.2)
A('voice_deep_drone', u, .6, 0, long, -18, (.75, 1.5), fi=.7, fo=.05, lo=100, heaven=.8); A('ice_lake_singing', u + .1, 4.6, 0, long - .12, -18, (.6, 1.8), fi=.5, fo=.03, lo=120, sat=.4, heaven=.4); A('lion_roar_long', u + .35, 1.05, .05, 1.8, -19, (.55, .4), fi=.2, fo=.6, lo=80, hi=2500, sat=.5, even=.5, pan=[(0, -.6), (1.8, .6)], valley=.6)     # the giant
for i, k in enumerate((.25, .8, 1.25, 1.62, 1.95, 2.22, 2.46, 2.66, 2.84, 2.98)): p = (-1) ** i * .9; A('whoosh_swipes', u + k, (4.22, 5.08, 1.11)[i % 3], .12, .25, -19 + .6 * i, .55 + .06 * i, fi=.08, fo=.15, lo=150, hi=8000, pan=[(0, -p), (.35, p)]); H('glass_hit_c6', u + k, .01, .4, -30 + i, .8 + .12 * (i % 5), win=.02, pan=p, heaven=.6, bus='fx')
A('thunder_reverse_swell', v - .06, 12.95, 1.1, 0, -15, 1.2, fi=.8, fo=.01); M.holes.append((v - .06, v - .001, -40, .015))

# 5 · the black hole. It does not roar; it is only there
p, h, o, k = C('one footstep'), C('a hand on'), C('you go round'), C('one cut')
H('gong_tamtam_huge', v, .3, 3.6, -13, .36, win=.3, fi=.004, fo=2.4, hi=2200, sat=.2, heaven=.8); H('gong_warm_deep', v, .22, 3.5, -15, D2 / 74.3 * .5, fo=2.4, sat=.4); M.drop(v, 120, D1, -11, 2.2, 5, 1.2, 2.2); H('thunder_strike_wide_tail', v, 1.12, 2.4, -19, .5, hi=1500, fo=2., win=.05, heaven=.4)
A('whale_blue_call_10x', v + .5, .4, 0, 1.9, -17, .62, fi=.4, fo=.9, sat=.4, heaven=1., pan=-.4); A('whale_blue_call_10x', v + 3.6, 5.3, 0, 2.0, -22, .5, fi=.5, fo=1., sat=.4, heaven=1., pan=.5)
A('ice_lake_singing', v + .3, .8, 0, k - v - .3, -20, D2 * 2 / 288, fi=1.5, fo=.02, lo=60, hi=900, sat=.5, wide=1.4, bus='bed'); T(v, k - v, D1, -20, .8, .015, 1., ((1, 1), (2, .8), (3, .5), (4, .3)), drive=1.6, beat=.35, bus='bed'); T(v + 1, k - v - 1, D4, -29, 1.5, .015, parts=((1, 1), (1.5, .6), (2, .3)), beat=.5, bus='bed')
H('steps_marble', p, 3.94, .4, -17, .7, win=.1, heaven=1.); H('cloth_slide', h, 2.5, .3, -18, .6, win=.1, lo=80); H('timpani_f', h, .01, 1.2, -13, .4, win=.02, hi=900, valley=.5, heaven=.5); beat(17.95, -21); beat(19.3, -20)
A('thunder_reverse_swell', k - .1, 12.95, .7, 0, -22, .9, fi=.6, fo=.02, hi=2500); M.holes.append((k - .1, k - .001, -70, .02))

# 6 · one cut; the head comes free, light; and the boom comes last
a, b, g = C('the head comes free'), C('the boom'), C('home:')
H('sword_draw', k, .55, .2, -11, 1.3, win=.05, lo=400, heaven=.9); H('anvil_strike_forge', k, .01, .35, -14, 2.1, win=.02, lo=600, heaven=1.); H('whoosh_swipes', k, 4.22, .2, -14, 1.3, lo=300, win=.05); M.drop(k, 150, D1 * 1.5, -17, .3, 12)
H('canvas_tear', a, .4, .5, -12, .7, win=.05, lo=200, sat=.4, wide=1.3); H('ice_boom_hydrophone', a, 5.4, .9, -11, .8, sat=.5, heaven=.4); H('ice_pond_cracking', a, 4.53, .8, -13, .8, sat=.4, wide=1.4); H('horn_clash_bighorn', a, .28, .25, -14, .5, sat=.5); M.drop(a, 150, D1 * 1.5, -14, .5, 10)
A('voice_deep_drone', a + .05, 1., 0, b - a - .1, -17, 1.5, fi=.7, fo=.02, heaven=.6); A('geyser_grand_burst', a + .05, 5, 0, b - a - .1, -18, (.8, 1.6), fi=.7, fo=.02, lo=200, wide=1.3); M.holes.append((b - .05, b - .001, -45, .015))
H('boom_dam_blast', b, .97, 1.5, -9, .5, hi=2600, sat=.6, win=.05, fo=1.2); H('thunder_direct_hit', b, .43, 1.6, -11, .6, hi=5000, sat=.5, fo=1.3); H('gong_tamtam_huge', b, .3, 2.6, -12, .5, win=.3, fi=.003, fo=2.2, hi=4000, heaven=.7); H('volcano_yasur_blast', b, 6.08, 1.3, -11, .55, sat=.6, valley=.4); H('avalanche_denali_blocks', b, 3., .8, -13, .6, sat=.5, valley=.4); M.drop(b, 190, D1, -8, 2.2, 6, 1., 2.3)
for i in range(9): H('glass_hit_c6', b + .15 + .17 * i, .01, .5, -25 - i, .7 + .11 * (i * 4 % 7), win=.02, pan=(-1) ** i * .8, heaven=.9, bus='fx')

# 7 · home. A night like every other; only this ball
n, d, y = C('it turns to pearl'), C('it cracks'), C('the ball shatters')
A('night_field', g, 11, 0, 27.9 - g, -30, 1., fi=.8, fo=.8, lo=600, wide=1.3, bus='last'); T(g, y - g - .03, D3, -25, .6, .02, 1., ((1, 1), (2, .4), (3, .2)), beat=1.6); A('ice_lake_singing', g + .1, 14.4, 0, y - g - .15, -22, D3 / 288 * 2, fi=.6, fo=.02, lo=100, heaven=.5)
glass(n, A4, -18, .9, heaven=.9); H('bowl_tibetan_long', n, .02, 1.4, -19, D4 / 275.9, win=.02, heaven=.7)
for i, t in enumerate((0, .19, .34, .47, .58, .67, .75, .82, .88)): H(('ice_crack_snap', 'ice_pond_cracking')[i % 2], d + t, (.75, 1.72, 2.17, 2.22)[i % 4], .25, -16 + .6 * i, 1. + .08 * i, lo=250, pan=(-1) ** i * .5, heaven=.3)
A('ice_slow_crack', d + .1, 6.28, 0, y - d - .16, -18, (.8, 1.5), fi=.3, fo=.02, lo=200, wide=1.3); M.holes.append((y - .06, y - .001, -45, .015))
H('glass_heavy_break', y, .05, 1., -7, .85, sat=.5, valley=.3, eq=((350, 4, .8), (3200, -3, .8))); H('glass_windows_30', y, .03, 1.4, -11, .8, sat=.4, wide=1.5, eq=((3400, -4, .7),)); H('glass_concrete_dumpster', y, .03, .7, -11, .6, sat=.5); H('thunder_direct_hit', y, .43, 1., -14, .8, hi=5000, sat=.4); M.drop(y, 190, D1, -10, 1.5, 7, .6, 2.2); glass(y, D5, -17, 2.4, heaven=1., bus='last'); H('gong_warm_deep', y + .1, .22, 2.6, -18, D2 / 74.3, fo=2., bus='last')
for i in range(12): H(('glass_clink', 'glass_hit_c6')[i % 2], y + .25 + .11 * i + .03 * (i * 7 % 3), (.44, .01)[i % 2], .3, -23 - .7 * i, .9 + .1 * (i * 5 % 6), win=.02, pan=(-1) ** i * .85, heaven=.7, bus='fx')
T(25.3, 2.6, D2, -24, .3, 1.6, bus='last'); T(25.3, 2.6, D3, -31, .4, 1.6, beat=.8, bus='last')

if __name__ == '__main__':
    x = M.master([(z, -10, .6), (k, -10, .3), (b, -10, .7), (y, -10, .5)], gain=-8, tilt=1., fade=.5, push=[(z - .01, 0), (z, 4), (z + .7, 0), (b - .01, 0), (b, 5), (b + .7, 2), (b + 1.1, 0), (y - .01, 0), (y, 4), (y + .5, 0)])
    loudness(64, '64', x, C)
