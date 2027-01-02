"""67 HEART OF THE GALE, the sound of the long film. One voice: the wind itself, real wind in dry oak leaves, in a poplar, in wires, in an old tube on a mountain, and wind harps. It comes near while you breathe in, turns round you,
and is taken away: for most of a second there is nothing. Then one push of air that has no bang in it but a whole hillside of leaves, stone that breaks where it reaches a giant, and at the end single drops on leaves.
Run: see nature_kit.py; the recordings: docs/ULT-SOUND-SOURCES-67.md."""
from nature_kit import *
C = Cues("heart-of-the-gale"); END = 14.6; M = Film(END); M.holes = []; A, H, T = M.add, M.hit, M.tone
D1, A1, D2, A2, D3, E3, A3, D4, E4, A4, D5 = 36.71, 55., 73.42, 110., 146.83, 164.81, 220., 293.66, 329.63, 440., 587.33
def chord(a, b, notes, L, fi=.5, fo=.6, **k):
    for i, n in enumerate(notes): T(a, b - a, n, L - 1.5 * i, fi, fo, 1., ((1, 1), (2, .35), (3, .12)), beat=.7, pan=(-1) ** i * .25, heaven=.6, **k)

# 1 · still
o, i_, g, c, h = C('still. Leaves'), C('comes in from'), C('both hands'), C('close: a small'), C('SILENCE')
A('leaves_dry_wind', .1, 1, 0, i_ + .6, -27, .9, fi=.5, fo=.6, lo=250, wide=1.4, bus='bed'); A('leaves_poplar_wind', 0, 1, 0, i_ + .4, -31, .8, fi=.6, fo=.5, lo=200, wide=1.5, bus='bed'); A('breath_out', .7, .35, 0, .7, -25, .55, fi=.15, fo=.3, lo=200, hi=5000)

# 2 · it comes in, and turns: from ear to ear, faster and faster, and higher
turn = [(0, -.8), (.8, .8), (1.5, -.8), (2.1, .8), (2.6, -.7), (3., .6), (3.3, 0)]
A('leaves_oak_gust', h, 7.2, h - i_, 0, -10, (.75, 1.15), fi=1.1, fo=.03, lo=120, sat=.3, wide=1.4, pan=turn); A('wind_wires_howl_gust', h, 9.2, h - i_, 0, -14, (.55, 1.2), fi=1.2, fo=.03, lo=90, pan=[(t, -p) for t, p in turn], heaven=.3)
A('leaves_poplar_wind', h, 8, h - g, 0, -17, (.9, 1.5), fi=.8, fo=.03, lo=300, wide=1.6); A('wind_organ_pipe_howl', h, 6, h - g, 0, -19, (.66, 1.0), fi=1., fo=.05, lo=80, sat=.4, heaven=.5)
A('wind_harp_slow', i_, 15, 0, h - i_, -20, .5, fi=1.2, fo=.05, lo=100, heaven=.5); chord(g, h + .05, (D3, A3, E4), -23, 1., .06); A('thunder_reverse_swell', h, 12.95, 1.1, 0, -15, 1.25, fi=.6, fo=.02)
for t, l in ((g, -17), (g + .55, -16), (c, -14), (c + .45, -13)): H('timpani_f', t, .01, .4, l, .42, win=.02, hi=900, sat=.5, valley=.3); M.drop(t, 88, D1 * 1.4, l + 1, .35, 11, .2)   # the heart

# 3 · nothing; only one thin tone that hangs there
b, r, s, d, f, e, z = C('both arms'), C('runs out'), C('reaches the enemy'), C('stones come'), C('from above'), C('arms sink'), C('the last leaf')
M.holes.append((h + .05, b - .01, -60, .04)); T(h + .05, b - h - .07, D5, -33, .2, .03, 1.004, ((1, 1), (1.5, .4)), beat=3., bus='last')

# 4 · the arms open. A push, not a bang: it begins at once and grows for a second, because the dome does
H('thunder_close_wallshaker', b, .46, 1.3, -8, .6, sat=.6, valley=.3); H('boom_dam_blast', b, .97, 1.4, -9, .6, sat=.6); M.drop(b, 150, D1 * 1.3, -6, 1.5, 6, .5, 2.); H('timpani_f', b, .01, 1.2, -9, .4, win=.02, hi=2400, sat=.6)
A('leaves_oak_gust', b + .02, 6.2, 0, f - b + .2, -8, (1.5, .9), fi=.02, fo=.7, lo=100, sat=.5, wide=1.7, shape=[(0, 0), (.5, -3), (1.05, 1), (1.6, 2), (3., -5)]); A('whoosh_swipes', b, 4.22, .02, .9, -11, .32, fi=.02, fo=.5, lo=70, pan=[(0, -.5), (.8, .6)])
A('wind_wires_howl_gust', r + .1, 8.3, .9, 1.9, -12, (.9, .6), fi=.5, fo=1., lo=90, sat=.3, pan=[(0, .7), (1.5, -.8)]); chord(b, s + .6, (D2, A2, D3, A3, E4), -17, .03, .8)

# 5 · it is there
H('rock_quarry_blows', s, .42, 1., -8, .75, sat=.6, wide=1.4); H('thunder_close_wallshaker', s, .46, 1., -8, .85, sat=.6, valley=.4); M.drop(s, 170, D1 * 1.4, -7, 1.1, 8, .4, 2.); A('whoosh_swipes', s + .05, 4.22, .05, 1.1, -13, .45, fi=.03, fo=.8, lo=120, pan=[(0, 0), (1.1, -.9)])
A('rock_rubble_slide', s + .15, 8.2, 0, f - s, -14, .85, fi=.1, fo=.8, lo=120, wide=1.5)
for i, q in enumerate((.0, .22, .37, .61)): H('rock_quarry_blows', d + q, .42, .4, -17 - i, 1.3 + .15 * i, lo=200, pan=(-1) ** i * .5)

# 6 · over the whole land
A('leaves_poplar_wind', f, 7, .2, e - f + .5, -10, (1.2, .8), fi=.2, fo=1., lo=130, sat=.3, wide=1.8, shape=[(0, -5), (.8, 0), (2.4, -8)]); A('wind_organ_pipe_howl', f, 7, .1, e - f + .4, -16, (.66, .5), fi=.4, fo=1.1, lo=60, heaven=.6); A('wind_wires_howl_gust', f + .6, 9, .6, 1.5, -15, .5, fi=.5, fo=1., lo=70, pan=[(0, -.8), (2., .8)])
H('gong_warm_deep', f, .22, 2., -13, D2 / 74.3, fo=1.6, heaven=.5); chord(f, e + .9, (D3, A3, D4, A4), -19, .3, 1.2)

# 7 · it comes down
A('leaves_dry_wind', e - .3, 10, 0, END - e + .3, -24, .85, fi=.5, fo=1., lo=250, wide=1.5, bus='last'); A('drops_on_leaves', e, 5, 0, END - e, -23, 1., fi=.3, fo=.8, lo=300, wide=1.6, bus='last'); A('wind_harp_slow', e - .2, 12, 0, END - e + .2, -23, .5, fi=.7, fo=1.2, lo=100, bus='last', heaven=.6)
for i, (q, n) in enumerate(((.25, A4), (.95, D5), (1.5, E4 * 2), (2.3, D5 * 1.5))): H('splash_drops', e + q, .67, .3, -25, 1.1 + .1 * i, win=.05, bus='last', pan=(-1) ** i * .5, heaven=.7); T(e + q + .01, .9, n, -26, .004, .5, 1.05, ((1, 1), (2, .1)), decay=5, bus='last', pan=(-1) ** i * .5, heaven=.8)
A('breath_out', z - .3, .35, 0, .8, -23, .5, fi=.1, fo=.4, lo=200, hi=5000, bus='last')

if __name__ == '__main__':
    x = M.master([(t, -5, .35) for t in (b, s)], gain=-7, tilt=2., fade=.5, push=[(h, 1), (b - .01, 0), (b, 5), (b + .9, 2), (s - .01, 2), (s, 5), (s + .9, 2), (e, 0)])
    loudness(67, '67', x, C)
