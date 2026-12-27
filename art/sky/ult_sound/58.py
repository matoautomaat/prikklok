"""58 THUNDER DRAGON, the sound of the long film. Real thunder, real sparks, a real tesla coil on D; the dragon is a lion, slowed down, with himself an octave lower, a wild lion, a mountain dog and a bison behind him,
with an elk's cry in its dive. Run: python 58.py  (storm_kit.py says where the recordings and the film are). Times come from cues/58.json."""
import json, numpy as np
from storm_kit import *
cue = json.load(open(WORK + '/cues/58.json')); C = {c['key']: c['t'] for c in cue['cues']}; M = Mix(cue['long']); A, T, forks = M.add, M.tone, M.forks
D1, D2, D3, A3, D4, F4, A4, D5 = 36.71, 73.42, 146.83, 220., 293.66, 349.23, 440., 587.33
rnd = np.random.default_rng(58)
def rush(a, b, first, last, power=1.):   # times that come quicker and quicker
    t = [a]
    while t[-1] < b: u = (t[-1] - a) / (b - a); t.append(t[-1] + (first + (last - first) * u ** power) * rnd.uniform(.65, 1.35))
    return t[:-1]

# 1 · the day goes: a valley with weather in it
M.trim = 3
A('wind_organ_pipe_howl', 0, 5.0, 0, 5.4, -31, .66, fi=.5, fo=1.2, lo=90, hi=1500, bus='bed')          # its pipe sings on about D3 now
A('thunder_deep_monster_roll', 0, .9, 0, 5.2, -28, 1.15, fi=.25, fo=1.5, hi=900, eq=((220, 5, .8),), bus='bed')
A('rain_storm_with_thunder', 0, 33, 0, 5.4, -27, 1., fi=.3, fo=1.2, lo=70, hi=6500, eq=((300, 4, .8),), wide=1.3, bus='bed')
T(0, 5.3, D2, -34, .5, .5, shape=[(0, -8), (3, -2), (5.2, 0)], bus='bed'); T(.6, 4.6, D3, -37, 1, .5, bus='bed')
t = C['flash1']; A('thunder_strike_wide_tail', t, .68, .02, 1.6, -23, 1., fo=1, hi=6000, eq=((420, 6, .7),), pan=.55, valley=.5)
t = C['flash2']; A('thunder_strike_wide_tail', t + .02, 1.1, .03, 1.3, -25, 1., fo=.9, hi=5000, eq=((420, 6, .7),), pan=-.6, valley=.6)
t = C['flash3']; A('thunder_very_close_crackle', t + .004, 1.0, .004, 1.9, -15, .92, fo=1.2, hi=7000, eq=((240, 5, .8), (3200, -3, .8)), pan=.2, sat=.3, valley=.4); M.snaps([t + .01, t + .06], -29, .2, .1, valley=.3); M.drop(t, 110, D1 * 2, -20, .7)
t = C['flash4']; A('thunder_strike_wide_tail', t, 1.8, .03, 1.5, -26, 1., fo=1, hi=5000, eq=((420, 6, .7),), pan=.6, valley=.6)

# 2 · static that you feel in your teeth: single sparks from left and right, quicker and quicker, a coil that climbs, all of it on D
M.trim = -2.5
a, b, c = C['near'], C['join'], C['skin']
s = rush(a + .1, b - .05, .17, .05); k = np.linspace(0, 1, len(s)); M.snaps(s, list(-32 + 9 * k + rnd.uniform(-3, 2, len(s))), list((-1.) ** np.arange(len(s)) * (.95 - .75 * k)), .6, 2, valley=.12)
A('elec_lightning_heard_by_radio', a, 17.7, 0, 1.2, -33, .8, fi=.3, lo=300, hi=6500, pan=[(0, -.6), (1.1, .1)], bus='bed'); A('elec_lightning_heard_by_radio', a + .3, 34.0, 0, 2.7, -31, .75, fi=.3, lo=300, hi=6000, pan=[(0, .7), (2, 0)], bus='bed')
A('elec_tesla_scale_rising', a + .15, 66.0, 0, b - a - .1, -29, (.5, .8), fi=.6, fo=.05, lo=110, hi=3200, eq=((3000, -5, .7),), wob=(9, .5), wide=1.4)
A('thunder_reverse_swell', b, 12.95, .95, .06, -19, 1., fi=.6, fo=.05, hi=4200)
A('thunder_very_close_crackle', b, 2.95, .1, 1.7, -16, .95, fo=1.3, hi=7000, eq=((240, 5, .8),), wide=1.3, valley=.3); M.drop(b, 150, D2, -17, .8); M.snaps([b, b + .03, b + .07, b + .12], -17, 0, .9, 3, valley=.2)

# 3 · the bones: a rib at every beat, twelve in a second, and the coil of the machine room under it, D and its octaves
M.trim = -2.5
ribs = rush(C['spine'], c + .45, .2, .1); k = np.linspace(0, 1, len(ribs)); M.arc(C['spine'], c + .4, -20, 4, (-.4, .5, -.75, .8, -.2), grow=3, valley=.12); forks(ribs[::3], -26, (-.5, .6, -.8), 4, hi=4200, valley=.12)
M.snaps(rush(b + .15, c + .3, .3, .14), -29, 0, .9, 5, 4200)
for i, (n, l) in enumerate((('D2', -24), ('D3', -19), ('D4', -21))):
    for j in range(2): A('elec_tesla_note_' + n, b + .05 + .8 * j, .1, 0, 1.0 if j == 0 else .95, l + j * 2, 1. + .003 * i, fi=.2 if j == 0 else .15, fo=.22, lo=60, hi=2600, eq=((3000, -5, .7), (320, 5, .7)), sat=.3, pan=(0, -.35, .4)[i], wide=1.3)
A('web/sky/assets/arc/loop.mp3', b + .1, 0, 0, .5 + c - b, -19, .8, fi=.3, fo=.5, lo=120, hi=4200, eq=((300, 6, .7), (3600, -4, .7)), wide=1.3)
A('elec_power_hum_buzz', b, 2, 0, 1.75, -22, 1.2235, fi=.5, fo=.4, lo=90, hi=1200, eq=((300, 5, .7),), sat=.4)             # mains hum of 120, tuned up to D3
A('elec_weld_sparks', b + .25, .25, .0, 1.5, -28, .6, lo=160, hi=4200, eq=((3000, -4, .7),), pan=-.3); A('elec_weld_sparks', b + .6, 2.6, .0, 1.5, -28, .55, lo=160, hi=4200, eq=((3000, -4, .7),), pan=.4)
A('dog_growl_big_a', c - .5, 1.8, .2, 1.4, -24, .5, fi=.4, fo=.6, lo=60, hi=1800, sat=.5, valley=.2)                              # something is alive in there
A('wing_flaps_big_half_speed', c + .08, 5.65, .25, .8, -15, .8, fi=.15, fo=.6, lo=70, hi=3500, eq=((250, 5, .8),), valley=.25); A('thunder_rip_and_fall', c, .45, .03, 1.1, -17, .85, fo=.9, hi=4500, eq=((240, 4, .8),), valley=.3); M.drop(c, 120, D1, -18, 1.)

# 4 · it sleeps; the eyes; the breath before the voice
M.trim = 0
e = C['eyes']; A('gong_bronze_dark', e, .12, .01, 1.0, -19, D4 / 302.8, fo=.6, hi=2600, heaven=.4); A('gong_warm_deep', e, .22, .01, .9, -21, D2 / 74.2, fo=.5, hi=1600, valley=.3)
for q, l in ((e, -18), (e + .17, -21)): M.drop(q, 95, D1 * 1.5, l, .3, 14, .15)
A('dog_growl_big_a', e + .1, 2.9, .22, .29, -20, .55, fi=.15, fo=.05, lo=70, hi=2400, sat=.6, pan=-.15); A('alligator_bellow', e, 9.6, .1, .4, -23, 1.5, fi=.1, fo=.12, lo=60, hi=1500, sat=.6, pan=.2)
A('rock_breathing_like_dragon', C['roar'] - .1, 10.0, .42, .02, -24, (.42, .62), fi=.33, fo=.02, lo=250, hi=3800)               # it draws its breath
A('thunder_reverse_swell', C['roar'] - .1, 12.95, .3, .02, -21, 1.2, fi=.25, fo=.02, hi=3500)

# 5 · THE ROAR: out of silence, the voice alone; then thunder, current, and the mountains give it back
M.trim = 1
r = C['roar']; J = [(0, -9), (.07, 0), (.35, 1), (.75, 0), (1.25, -9)]
# one lion in front, full and close: two throats at the same strength make a chord, not a roar. The others stand behind him and make him big
A('lion_roar_long', r, 1.09, .0, 1.4, -5, .86, fi=.004, fo=.45, lo=215, hi=6000, eq=((700, 7, .7), (1200, 3, .8)), even=.6, sat=.3, wide=1.3, valley=.14)
A('lion_roar_long', r, 1.09, .0, 1.4, -24, .43, fi=.004, fo=.45, lo=60, hi=3000, eq=((330, 5, .7),), even=.3, sat=.3, valley=.2)            # himself an octave down: the size of the body
A('dog_growl_big_a', r, 2.8, .0, 1.2, -25, (.72, .6), fi=.03, fo=.5, lo=90, hi=5000, eq=((600, 4, .8),), sat=.5, pan=.1, shape=J, valley=.2); A('bison_bellow_b', r, 1.55, .0, 1.3, -26, (.8, .62), fi=.03, fo=.5, lo=80, hi=4000, sat=.4, pan=.2, shape=J, valley=.3)
A('lion_wild_roar_close', r + .02, 1.30, .0, 1.1, -25, .72, fi=.004, fo=.5, lo=200, hi=4000, eq=((620, 4, .7),), pan=-.4, valley=.3)
A('thunder_very_close_crackle', r + .9, 1.0, .01, 1.9, -15, .85, fo=1.4, hi=6500, eq=((300, 4, .8),), wide=1.4, valley=.3)       # the voice first, alone; then the sky answers it
M.drop(r, 150, D1 * 1.5, -26, .5, 9)
forks([r + .86, r + 1.15], -31, (.7, -.5), 6, valley=.2)
e = C['ride']; A('lion_wild_roar_close', e + .16, 1.35, .05, 1.0, -19, .7, fi=.04, fo=.6, lo=120, hi=2600, sat=.2, pan=.65, valley=.8); A('lion_wild_roar_series', e + .5, 1.35, .05, .9, -25, .62, fi=.05, fo=.6, lo=120, hi=1500, sat=.4, pan=-.7, valley=1.)

# 6 · it flies round its prey and past your face
M.trim = -1
p = C['pass']; way = [(0, -.75), (.12, -.4), (.3, .35), (.5, .8), (1.6, .5)]   # it comes from the left and is gone to the right in half a second
A('thunder_overhead_with_rain', e, 2.0, 0, 2.3, -27, 1.1, fi=.3, fo=.6, hi=1400, eq=((220, 4, .8),), bus='bed')
A('wind_wires_howl_gust', p, 9.9, .6, 1.0, -21, (1.0, .62), fi=.5, fo=.7, lo=140, hi=4200, eq=((3000, -4, .7),), pan=way, valley=.15)
A('wave_crash_rocks_a', p, 5.65, .16, .8, -11.5, (.9, .6), fi=.13, fo=.5, lo=90, hi=3400, eq=((320, 6, .7),), sat=.3, pan=way, valley=.12)
A('wing_flaps_big_half_speed', p + .02, 5.65, .1, .55, -11.5, .75, fi=.12, fo=.4, lo=60, hi=3000, eq=((260, 6, .8),), pan=[(0, -.2), (.7, .5)], valley=.2); A('wing_flaps_big_half_speed', p - .62, 5.65, .2, .5, -21, .85, fi=.12, fo=.35, lo=70, hi=2600, eq=((260, 6, .8),), pan=-.45, valley=.3)
A('lion_wild_roar_series', p, 3.62, .12, .8, -12.5, .75, fi=.1, fo=.4, lo=120, hi=2600, eq=((420, 6, .8),), sat=.7, pan=way)
for n, l in (('D3', -31), ('D4', -35)): A('elec_tesla_note_' + n, p, .8, .7, .7, l, (1.03, .94), fi=.55, fo=.5, lo=70, hi=6000, eq=((3000, -4, .7),), pan=way)
forks([p - .52, p - .2, p + .04, p + .33, p + .72], [-34, -33, -26, -28, -31], (-.5, -.2, .1, .5, .7), 7, valley=.15); M.drop(p, 90, D1, -18, .8, 6)
T(e, C['quiet'] - e, D2, -34, .4, .25, 2 ** (1 / 12), bus='bed'); T(C['climb'] - .3, .8, D4, -30, .5, .08, 2 ** (7 / 12), ((1, 1), (2, .2)), 2.)       # half a tone up, and a thin line to the top
A('elec_tesla_scale_rising', C['climb'] - .25, 100.0, 0, .72, -29, (.5, .62), fi=.3, fo=.06, lo=200, hi=3600, wob=(11, .5), pan=[(0, .5), (.7, 0)])

# 7 · nothing. then it falls
M.trim = -1
h = C['hit']; d = C['dive']; M.holes = [(C['quiet'] - .02, d + .0, -44, .05), (h - .035, h, -30, .02)]
M.snaps([C['quiet'] + .075], -30, .15, .3, 9)
A('thunder_reverse_swell', h - .02, 12.95, h - d - .02, .02, -14, (1.0, 1.5), fi=.45, fo=.01, hi=5000, wide=1.3)
A('wind_wires_howl_gust', h - .02, 9.9, h - d, .0, -17, (.8, 1.9), fi=.5, fo=.01, lo=200, hi=4200, eq=((3200, -5, .7),), pan=[(0, .5), (.6, 0)])
A('elk_bugle_a', h - .03, 2.4, .52, .0, -20, (.38, .62), fi=.25, fo=.01, lo=180, hi=3000); A('lion_roar_long', h - .02, 1.75, .5, .0, -17, (.7, 1.05), fi=.3, fo=.01, lo=90, hi=4500, eq=((700, 4, .8),), sat=.6)
T(d, h - d - .02, D3, -21, .3, .01, 2., ((1, 1), (2, .6), (3, .3)), 3.); M.snaps(rush(d + .05, h - .03, .07, .02), list(np.linspace(-29, -19, 40)), 0, .5, 10)

# 8 · THE STRIKE: three cracks in a tenth of a second, the wall, the sub, the stones, and the longest thunder there is
M.trim = 1
A('thunder_giant_crack_long', h, .17, .004, 1.95, -6, 1., fi=.001, fo=.9, hi=9000, eq=((380, 5, .7), (3000, -2, .8)), sat=.8, bus='hit', valley=.22)
A('thunder_close_wallshaker', h + .035, .5, .01, 1.85, -7.5, .92, fi=.001, fo=.9, hi=8000, eq=((380, 5, .7),), sat=.7, wide=1.3, bus='hit', valley=.2)
A('thunder_direct_hit', h, .02, .012, .8, -10, .8, fi=.001, fo=.5, hi=7000, eq=((300, 5, .8),), sat=.6, bus='hit'); A('boom_dam_blast', h + .02, .55, .02, 1.6, -13, .85, fi=.004, fo=.8, hi=3000, eq=((220, 4, .8),), bus='hit', valley=.25)
A('web/sky/assets/arc/contact.mp3', h, .0, 0, 1.2, -13, 1., fo=.4, lo=120, hi=8000, bus='hit'); M.drop(h, 190, D1, -10, 1.7, 8, .8, 2.2); M.snaps([h, h + .038, h + .085, h + .15, h + .23, h + .34], [-15, -17, -18, -21, -23, -25], [0, -.6, .6, -.3, .8, -.8], 1., 11, 5000, bus='hit', valley=.25)
A('thunder_very_close_crackle', h + .1, 1.0, .06, 1.8, -12, .9, fo=1.1, hi=8000, eq=((250, 4, .8),), wide=1.4, bus='hit', valley=.25)
A('ice_crack_snap', h + .004, .8, .01, .5, -14, .7, lo=150, hi=6500, sat=.4, bus='hit', valley=.3); A('gong_tamtam_huge', h + .02, .3, .01, 1.85, -21, .5, fo=.8, lo=60, hi=2600, heaven=.3)
A('lion_roar_long', h + .12, 1.2, .05, 1.1, -17, (.62, .5), fi=.05, fo=.7, lo=70, hi=2500, eq=((400, 5, .8),), sat=.7, valley=.4)                             # its voice goes into the ground
for i, (q, l, w) in enumerate(((.38, -20, .5), (.62, -22, -.6), (.9, -25, .7), (1.12, -28, -.3))): A('avalanche_denali_blocks', h + q, (3.2, 2.7, .2, 3.3)[i], .03, .55, l, .8, fo=.4, lo=110, hi=4000, pan=w, valley=.3)
q = C['answer']; A('thunder_strike_wide_tail', q, 1.1, .05, .9, -20, .75, fi=.03, fo=.75, hi=2200, eq=((250, 5, .8),), pan=-.5, valley=.8); A('web/sky/assets/arc/release.mp3', h + .5, 0, 0, 1.3, -23, 1., fi=.05, fo=.8, lo=150, hi=6000)
M.snaps(rush(h + .45, cue['long'] - .1, .06, .16), -33, 0, .6, 12, 6000, bus='last'); A('elec_sparkler_embers', h + .6, 3, 0, 1.25, -36, .7, fi=.4, fo=.4, lo=300, hi=6000, bus='last')
T(h + .3, 1.6, D3, -24, .5, .9, 1., ((1, 1), (2, .5), (3, .2))); A('bowl_tibetan_long', C['embers'] - .3, .3, .02, .84, -25, D4 / 276., fi=.02, fo=.5, hi=3500, bus='last'); T(h, 1.8, D2, -19, .02, 1.1, 1., ((1, 1), (2, .6), (3, .5), (4, .3)))

b, c, e_ = C['join'], C['skin'], C['ride']; RIDE = [(0, 0), (b + .15, 0), (C['spine'], -5), (c, 1.5), (5, 1), (C['face'], 0), (C['ride'] + .1, 0), (6.9, -1), (7.2, -1.5), (7.45, -1.5), (7.52, 2), (7.6, 3.5), (7.95, 3.5), (8.2, 0), (h, 0), (10.4, 0), (11.0, -15), (11.5, -30)]
M.holes.append((r - .1, r, -45, .015))   # and before the voice: nothing, for as long as an eye needs to blink

if __name__ == '__main__': finish(58, cue['film'], M.master([(C['flash3'], -4, .3), (b, -4, .3), (r, -12, .6), (h, -12, .7)], gain=-5, fade=.12, ride=RIDE, push=[(r - .01, 0), (r, 3.5), (e_ - .1, 3.5), (e_, 0), (h - .01, 0), (h, 5), (h + .5, 5), (h + .9, 0)]), cue['cues'])
