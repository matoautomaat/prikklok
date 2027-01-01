"""66 DANCE OF THE FIRE DRAGON, the sound of the long film. Two voices: the fire (a great fire, a match struck close by) and the dragon (a lion and two bears, slowed until they are as large as it is).
One burning line runs under everything from the first cut to the fifth, and goes from ear to ear as the one who casts goes round. Before the first cut there is nothing at all. Every cut is the same blade, each time
in another place and another height; and when the sword comes down only its hum is left, until the dragon wakes. Run: see nature_kit.py; the recordings: docs/ULT-SOUND-SOURCES-66.md."""
from nature_kit import *
C = Cues("fire-dragon"); END = 20.9; M = Film(END); M.holes = []; A, H, T = M.add, M.hit, M.tone
D1, A1, D2, F2, A2, BB2, C3, D3, F3, A3, D4, F4, A4, D5 = 36.71, 55., 73.42, 87.31, 110., 116.54, 130.81, 146.83, 174.61, 220., 293.66, 349.23, 440., 587.33; B, V = D3 / 171.3, 118.
def drum(t, L, sp=.45, far=.35):   # the great drum: a kettledrum, a stamp on the earth and the push of air
    H('timpani_f', t, .01, .9, L, sp, win=.02, hi=2400, sat=.6, valley=far); H('footfall_stomps_heavy', t, 7.72, .6, L - 2, sp, hi=1600, sat=.6, valley=far); M.drop(t, 105, D1 * 1.4, L - 1, .6, 9, .25)
def choir(a, b, notes, L, fi=.5, fo=.4, **k):   # one deep human voice, once for every note
    for i, n in enumerate(notes): A('voice_deep_drone', a, .6 + .5 * i, 0, b - a, L - 1.2 * i, n / V, fi=fi, fo=fo, lo=60, hi=3200, sat=.35, pan=(-1) ** i * .22 * i, heaven=.5, valley=.3, **k)
def flare(t, L, sp=1., post=1.1, pan=0.):   # fire that takes hold
    H('fire_start', t, .07, post, L + 1, sp * .5, sat=.6, win=.05, valley=.3, pan=pan); H('fire_start', t, .07, post * .8, L - 4, sp, win=.05, lo=180, pan=pan)
def roar(t, long, L, sp=.5, pan=0.):   # the dragon
    A('lion_roar_long', t, .25, .04, long, L, (sp * 1.15, sp * .82), fi=.05, fo=long * .5, lo=55, hi=5200, sat=.5, even=.3, pan=pan, valley=.7, heaven=.35); A('bear_grizzly_roar_fight', t + .03, .4, .02, long * .9, L - 3, sp * .9, fi=.05, fo=long * .5, lo=70, hi=4200, sat=.5, pan=-pan, valley=.6)
    A('rock_breathing_like_dragon', t, 4, 0, long, L - 9, (1.1, .7), fi=.1, fo=long * .6, lo=250)
def cut(t, L, sp, pan, big):   # a burning blade goes through
    side = [(0, -pan), (.3, pan)]; A('whoosh_swipes', t, 4.22, .16, .3, L - 5, sp, fi=.12, fo=.25, lo=250, pan=side); H('sword_draw', t, .55, .45, L - 6, sp * 1.5, win=.05, lo=700, pan=side, heaven=.4); H('sword_clash_ring_low', t, .03, 1., L - 9, sp * 1.1, win=.05, lo=400, heaven=.5)
    if big: H('thunder_close_wallshaker', t, .46, .8, L - 3, .8 * sp, sat=.6, valley=.3); H('rock_quarry_blows', t, .42, .6, L - 6, .8, sat=.5, wide=1.4); flare(t + .02, L - 5, 1.1 * sp, .9, pan * .4); drum(t, L - 2, .4 * sp)

# 1 · the blade catches fire
b, p, f, e = C('the blade catches'), C('reached the point'), C('the face, close'), C('the eyes open')
A('rock_breathing_like_dragon', 0, 9, 0, 2.4, -31, .6, fi=.1, fo=.5, hi=2500, bus='bed'); A('breath_out', .12, .35, 0, .5, -24, .6, fi=.12, fo=.2, lo=200, hi=5000); drum(.05, -21)
flare(b, -7, .9, 1.2); H('anvil_strike_forge', b, .01, .5, -20, 1.3, win=.02, lo=500, heaven=.6); A('fire_roaring_wide', b, 3, 0, f - b + .25, -11, (.7, 1.25), fi=.1, fo=.3, lo=120, sat=.3, wide=1.5, shape=[(0, -9), (.95, 0), (1.8, -3)]); A('elec_sparkler_embers', b, 3, 0, 1.5, -25, (.6, 1.2), fi=.2, fo=.3, lo=600, wide=1.4)
T(b, p - b, D3, -23, .3, .06, 2., ((1, 1), (2, .6), (3, .4), (4, .2)), drive=1.8); H('sword_draw', p, .55, 1., -15, .85, win=.05, lo=500, heaven=.8); T(p, 1., D5 * 2, -27, .005, .8, 1., ((1, 1), (1.5, .3)), beat=2., decay=3, bus='fx')

# 2 · the face. A heart, and the fire close by
r, n, w, z, go = C('both of them'), C('the name'), C('the blade goes back'), C('everything is drawn'), C('gone')
A('fire_crackle_close', f, 1, 0, r - f + .1, -19, .8, fi=.15, fo=.2, lo=250, wide=1.5)
for t, l in ((f + .15, -15), (f + .45, -19), (e - .25, -16)): H('timpani_f', t, .01, .4, l, .38, win=.02, hi=800, sat=.5, valley=.3); M.drop(t, 90, D1 * 1.4, l + 1, .35, 11, .2)
H('gong_warm_deep', e, .22, 1.2, -15, D2 / 74.3, fo=1.); flare(e, -15, 1.3, .5); T(e, r - e, D4, -28, .3, .2, 1., ((1, 1), (1.5, .6), (2, .3)), beat=3., bus='fx', heaven=.5)

# 3 · the ring runs round them, the name, and nothing
A('fire_roaring_wide', r + .1, 6, 0, z - r, -14, (.8, 1.2), fi=.25, fo=.06, lo=120, sat=.3, wide=1.5); A('whoosh_swipes', r + .15, 4.22, .2, 1.1, -14, .35, fi=.2, fo=.6, lo=80, pan=[(0, -.9), (1.2, .9)]); flare(r + .1, -13, .9, .8, -.4)
drum(n, -7); choir(n - .05, w + .3, (D2, A2, D3, F3), -14, .1, .5); H('temple_bell', n, .1, 1.2, -16, B * 2, win=.2, fo=.8); drum(w, -11); A('cloth_slide', w, .35, 0, .4, -20, .8, fi=.03, fo=.2, lo=250)
A('thunder_reverse_swell', z + .05, 12.95, z - w, 0, -14, 1.2, fi=.4, fo=.03); A('bear_grizzly_growl_close', w + .2, .4, 0, z - w - .2, -18, .36, fi=.2, fo=.1, lo=45, hi=1500, sat=.5, valley=.5); M.holes.append((z + .08, go - .01, -60, .05))
T(z + .2, go - z - .22, D3, -32, .25, .03, .985, ((1, 1), (2.01, .7), (3, .35)), beat=3., drive=1.4, bus='last')

# 4 · the one line: a fire that never stops, and five cuts on it
c1, o, u, c2, d, c3, k, c4, c5, l = C('FIRST'), C('the seam'), C('round behind'), C('SECOND'), C('down out'), C('THIRD'), C('twice round'), C('FOURTH'), C('FIFTH'), C('the sword comes')
A('f16_takeoff', go, 3, 0, c1 - go + .05, -11, (1.6, .9), fi=.01, fo=.06, lo=120, sat=.4, pan=[(0, -.6), (.25, .6)]); H('whoosh_swipes', go, 4.22, .3, -10, .9, win=.05, lo=150)
A('fire_roaring_wide', c1 + .1, 2, 0, l - c1 + .1, -15, (.9, 1.3), fi=.3, fo=.4, lo=150, sat=.3, pan=[(0, .6), (o - c1, .7), (c2 - c1, 0), (d - c1, -.7), (c3 - c1, .4), (c4 - c1, -.6), (c5 - c1, .6), (l - c1, 0)])
T(c1, l - c1, D2, -23, .5, .3, 1.5, ((1, 1), (2, .7), (3, .5), (5, .2)), drive=2.)
cut(c1, -4, 1.1, .7, True); H('anvil_strike_forge', c1, .01, .3, -13, 1.8, win=.02, lo=900); T(c1 + .004, 1.1, D5 * 2, -27, .01, .6, 1., ((1, 1), (1.5, .4)), beat=1.5, decay=1.6, bus='fx', heaven=.7)
flare(o, -16, 1.5, .5); A('rock_scrape', o, .3, 0, .5, -20, .5, fi=.1, fo=.2, lo=70, hi=3000, sat=.5); A('bison_bellow_b', o + .05, .05, 0, .7, -18, .45, fi=.05, fo=.4, lo=55, hi=1600, sat=.5, valley=.6)
A('whoosh_swipes', u, 4.22, .1, .5, -14, .6, fi=.1, fo=.3, lo=120, pan=[(0, .8), (.4, 0)]); cut(c2, -5, .95, -.6, True); M.holes.append((d - .18, c3 - .14, -12, .06)); A('wind_harp_slow', c2 + .35, 5, 0, c3 - c2 - .45, -17, (1.3, .9), fi=.1, fo=.05, lo=250, bus='last')
cut(c3, -4, .8, .6, True); H('volcano_yasur_blast', c3, 6.08, .7, -11, .7, sat=.6, fo=.4); drum(k, -11)
for i, v in enumerate((0, .55, 1.15, 1.7)): A('whoosh_swipes', k + v, 4.22, .2, .4, -14 - i * .5, .55 + .05 * i, fi=.18, fo=.35, lo=90, pan=[(0, (-1) ** i * -.9), (.55, (-1) ** i * .9)])
cut(c4, -8, 1.25, -.5, False); flare(c4, -12, 1.3, .6, -.3); cut(c5, -7, 1.4, .5, False); flare(c5, -11, 1.2, .7, .3); drum(c5, -9); choir(k, l, (D2, A2, D3), -18, .8, .3)

# 5 · still; the hum of the blade
g, h, v, a, s = C('the line wakes'), C('it roars'), C('it goes over'), C('falls apart'), C('back on the island')
H('footfall_stomps_heavy', l, 7.72, .5, -14, .8, hi=2200, sat=.5); A('cloth_slide', l + .05, .35, 0, .4, -20, .8, fi=.03, fo=.25, lo=250); H('sword_draw', l, .55, .9, -17, .8, win=.05, lo=500, heaven=.8); M.holes.append((l + .55, g - .15, -14, .15))
T(l + .1, g - l, D4, -27, .1, .3, 1., ((1, 1), (2.01, .5), (3, .25)), beat=3., drive=1.4, bus='last'); A('fire_crackle_close', l + .4, 7, 0, g - l - .3, -26, 1., fi=.3, fo=.2, lo=400, bus='last')

# 6 · the dragon, and the embers
A('thunder_reverse_swell', h, 12.95, h - g + .2, 0, -14, 1.4, fi=.4, fo=.01); A('fire_roaring_wide', g, 11, 0, a - g + 1., -14, (.7, 1.1), fi=.5, fo=.9, lo=110, sat=.4, wide=1.6); flare(g, -12, .8, .8)
roar(h, 1.6, -5, .55, .25); drum(h, -7, .4, .5); H('boom_dam_blast', h, .97, 1.2, -12, .7, sat=.5, valley=.4); choir(h, a + .1, (BB2, D3, F3, BB2 * 2), -13, .15, .2)
A('whoosh_swipes', v, 4.22, .3, .6, -11, .4, fi=.25, fo=.5, lo=70, pan=[(0, .9), (.7, -.9)])
drum(a, -4, .4, .6); H('volcano_yasur_blast', a, 6.08, 1.2, -10, .6, sat=.7, fo=.9, wide=1.3); flare(a, -10, .8, 1.); choir(a, s + .1, (D2, A2, D3, A3, D4, 369.99), -13, .08, 1.3)   # the last chord is a bright one
A('rock_rubble_slide', a, 8.2, 0, 1.3, -19, .8, fi=.1, fo=.9, lo=150, wide=1.4); A('elec_sparkler_embers', a, 2, 0, s - a + .4, -19, (1.2, .6), fi=.1, fo=1., lo=700, wide=1.6); A('bonfire_hiss', a, 9, 0, s - a + .3, -20, .9, fi=.1, fo=1., lo=250)
for i, (q, note) in enumerate(((.1, D5), (.38, A4), (.62, D5 * 1.26), (.90, D5 * 1.5), (1.25, D5 * 2))): H('bell_temple_ring', a + q, 1.1, 1.2, -21 - i, note / 621., win=.15, lo=250, pan=(-1) ** i * .5, heaven=1., fo=.9)

# back: embers, wind, one bell
A('fire_crackle_close', s - .2, 9, 0, END - s + .2, -27, .9, fi=.5, fo=.6, lo=250, bus='last'); A('rock_breathing_like_dragon', s - .3, 14, 0, END - s + .3, -31, .5, fi=.5, fo=.6, hi=1800, bus='last'); H('gong_warm_deep', s + .15, .22, 1.2, -24, D3 / 74.3 / 1.5, fo=.9, bus='last', heaven=.6)

if __name__ == '__main__':
    r = M.master([(t, -5, .35) for t in (b, n, c1, c2, c3, h, a)], gain=-7, tilt=2., fade=.3, push=[(c1 - .01, 0), (c1, 4), (c1 + .7, 2), (c2, 3), (c3, 4), (k, 2), (l, 0), (h - .01, 1), (h, 5), (a, 6), (a + .8, 2), (s, 0)])
    loudness(66, '66', r, C)
