"""66 DANCE OF THE FIRE DRAGON, the sound of the long film. Two voices: the fire (furnaces, a great fire, a match struck close by) and the dragon (a lion and two bears, slowed until they are as large as it is).
Under them one great drum that counts: three strokes while the Swordsman rises, faster and faster while the dragon pulls at the sword. The loudest cut of all is the quietest: after the first one there is nothing
but the ringing of the blade; and before it, when he stands small in the dark, only its hum. Run: see nature_kit.py; the recordings: docs/ULT-SOUND-SOURCES-66.md."""
from nature_kit import *
C = Cues('fire-dragon'); END = 28.35; M = Film(END); A, H, T = M.add, M.hit, M.tone
D1, A1, D2, F2, A2, BB2, C3, D3, F3, A3, D4, F4, A4, D5 = 36.71, 55., 73.42, 87.31, 110., 116.54, 130.81, 146.83, 174.61, 220., 293.66, 349.23, 440., 587.33; B, V = D3 / 171.3, 118.
def drum(t, L, sp=.45, far=.35):   # the great drum: a kettledrum, a stamp on the earth and the push of air
    H('timpani_f', t, .01, .9, L, sp, win=.02, hi=2400, sat=.6, valley=far); H('footfall_stomps_heavy', t, 7.72, .6, L - 2, sp, hi=1600, sat=.6, valley=far); M.drop(t, 105, D1 * 1.4, L - 1, .6, 9, .25)
def choir(a, b, notes, L, fi=.5, fo=.4, **k):   # one deep human voice, once for every note
    for i, n in enumerate(notes): A('voice_deep_drone', a, .6 + .5 * i, 0, b - a, L - 1.2 * i, n / V, fi=fi, fo=fo, lo=60, hi=3200, sat=.35, pan=(-1) ** i * .22 * i, heaven=.5, valley=.3, **k)
def flare(t, L, sp=1., post=1.1, pan=0.):   # fire that takes hold
    H('furnace_ignite_b', t, .03, post, L, sp * .55, sat=.6, win=.02, valley=.3, pan=pan); H('fire_start', t, .07, post * .8, L - 4, sp, win=.05, lo=180, pan=pan)
def roar(t, long, L, sp=.5, pan=0.):   # the dragon
    A('lion_roar_long', t, .25, .04, long, L, (sp * 1.15, sp * .82), fi=.05, fo=long * .5, lo=55, hi=5200, sat=.5, even=.3, pan=pan, valley=.7, heaven=.35); A('bear_grizzly_roar_fight', t + .03, .4, .02, long * .9, L - 3, sp * .9, fi=.05, fo=long * .5, lo=70, hi=4200, sat=.5, pan=-pan, valley=.6)
    A('rock_breathing_like_dragon', t, 4, 0, long, L - 9, (1.1, .7), fi=.1, fo=long * .6, lo=250)
def cut(t, L, sp, pan, big):   # a burning blade goes through
    side = [(0, -pan), (.3, pan)]; A('whoosh_swipes', t, 4.22, .16, .3, L - 5, sp, fi=.12, fo=.25, lo=250, pan=side); H('sword_draw', t, .55, .45, L - 6, sp * 1.5, win=.05, lo=700, pan=side, heaven=.4); H('sword_clash_ring_low', t, .03, 1., L - 9, sp * 1.1, win=.05, lo=400, heaven=.5)
    if big: H('thunder_close_wallshaker', t, .46, .8, L - 3, .8 * sp, sat=.6, valley=.3); H('rock_quarry_blows', t, .42, .6, L - 6, .8, sat=.5, wide=1.4); flare(t + .02, L - 5, 1.1 * sp, .9, pan * .4); drum(t, L - 2, .4 * sp)

# 1 · the blade catches fire
b, p = C('the blade catches'), C('reached the point'); f, m, e = C('the face, close'), C('the mark lights'), C('the eyes open')
A('rock_breathing_like_dragon', 0, 9, 0, 1.9, -31, .6, fi=.1, fo=.5, hi=2500, bus='bed'); A('breath_out', .08, .35, 0, .5, -24, .6, fi=.12, fo=.2, lo=200, hi=5000); A('cloth_slide', .1, .35, 0, .4, -26, .8, fi=.05, fo=.2, lo=250); drum(.02, -21)
flare(b, -6, .9, 1.2); H('anvil_strike_forge', b, .01, .5, -20, 1.3, win=.02, lo=500, heaven=.6); A('fire_roaring_wide', b, 3, 0, f - b + .15, -9, (.7, 1.25), fi=.1, fo=.2, lo=120, sat=.3, wide=1.5, shape=[(0, -9), (.95, 0), (1.35, -2)]); A('elec_sparkler_embers', b, 3, 0, 1.4, -24, (.6, 1.2), fi=.2, fo=.3, lo=600, wide=1.4)
T(b, p - b, D3, -23, .3, .06, 2., ((1, 1), (2, .6), (3, .4), (4, .2)), drive=1.8); H('sword_draw', p, .55, 1., -15, .85, win=.05, lo=500, heaven=.8); T(p, 1., D5 * 2, -27, .005, .8, 1., ((1, 1), (1.5, .3)), beat=2., decay=3, bus='fx')

# 2 · the mark. Close: a heart, and something that burns under the skin
w, g = C('winds the blade'), C('the Swordsman'); M.holes = [(f - .04, f + .02, -22, .05)]
for t, l in ((f + .06, -14), (f + .36, -18)): H('timpani_f', t, .01, .4, l, .38, win=.02, hi=800, sat=.5, valley=.3); M.drop(t, 90, D1 * 1.4, l + 1, .35, 11, .2)
flare(m, -13, 1.5, .5); H('gong_bronze_dark', m, .1, 1.6, -21, 1.1, win=.2, fo=1.2, heaven=.5); A('fire_crackle_close', m, 1, 0, w - m, -17, .75, fi=.1, fo=.3, lo=250, wide=1.5, shape=[(0, -6), (1.0, 0)]); A('bonfire_hiss', m, 4, 0, w - m, -21, (.7, 1.3), fi=.4, fo=.3, lo=300)
A('bear_grizzly_growl_close', m + .1, 1., 0, e - m + .5, -16, .42, fi=.7, fo=.5, lo=50, hi=1500, sat=.5, valley=.6); T(m, w - m, D4, -29, .6, .2, 1., ((1, 1), (1.059, .7), (2, .3)), beat=4., drive=1.6)
H('gong_warm_deep', e, .22, 1.2, -14, D2 / 74.3, fo=1.); H('anvil_strike_forge', e, .01, .5, -17, .8, win=.02, lo=300, heaven=.7); flare(e, -14, 1.2, .5); drum(e, -13)

# 3 · the Swordsman of the Ten Suns. Three strokes
d2, d3, o, j = C('the great drum, second'), C('both stand still'), C('the two become one'), C('joined'); A('whoosh_swipes', w + .1, 4.22, .2, .45, -18, .45, fi=.15, fo=.3, lo=90, pan=[(0, .7), (.5, -.7)])
drum(g, -9); drum(d2, -8); drum(d3, -5, .42, .6); H('boom_dam_blast', d3, .97, 1.4, -12, .7, sat=.5, valley=.4, fo=1.1); H('gong_tamtam_huge', d3, .3, 1.6, -13, .55, win=.3, fo=1.1, heaven=.4)
choir(g, d3, (D2, A2, D3), -17, .7, .3); choir(d3 - .05, j - .1, (D2, A2, D3, F3, A3), -13, .15, .3); A('fire_roaring_wide', g, 9, 0, o - g + .3, -19, (.5, .8), fi=.8, fo=.4, lo=70, hi=6000, wide=1.6); T(g, j - g, D2, -21, 1., .1, 1., ((1, 1), (2, .7), (3, .5), (5, .2)), drive=2.2)

# 4 · one
br, fb, n = C('SILENCE, and a breath'), C('a breath of fire'), C('calls the name')
A('thunder_reverse_swell', j - .01, 12.95, j - o, 0, -13, 1.2, fi=.4, fo=.01); A('fire_start', j - .01, 1.3, j - o, 0, -15, 1., back=True, fi=.3, fo=.01, lo=80)
H('gong_warm_deep', j, .22, .5, -11, D2 * 2 / 74.3, fo=.2); H('bell_temple_ring', j, 1.1, .6, -14, D5 / 621., win=.15, heaven=.9); flare(j, -11, 1.3, .3); M.drop(j, 120, D1 * 1.5, -9, .5, 9, .2); lk = C('fire along both'); M.holes.append((br - .02, lk - .015, -30, .06))

# his face burns to gold; it is the face of the god, one soft swell; and it burns back
fc, gd = C('his face, close'), C('the face of the god'); sc0 = C('the scar takes'); flare(fc, -16, 1.3, .5); A('fire_roaring_wide', fc, 6, 0, gd - fc + .2, -18, (.8, 1.3), fi=.15, fo=.25, lo=150, wide=1.5)
choir(gd - .25, sc0 + .25, (D2, A2, D3, F3), -15, .3, .4); H('bell_temple_ring', gd, 1.1, 1., -17, D5 / 621., win=.15, heaven=1., fo=.8); T(gd - .2, sc0 - gd + .4, D5, -27, .3, .3, 1., ((1, 1), (1.5, .5), (2, .4)), beat=2., bus='fx', heaven=.6); drum(gd, -15)
# the scar takes the face; and the giant sees it
sc, se = C('the scar takes'), C('the giant sees'); A('fire_crackle_close', sc, 3, 0, se - sc, -17, .7, fi=.05, fo=.15, lo=200, wide=1.5); flare(sc, -15, 1.4, .5); A('bear_grizzly_growl_close', se, .4, 0, br - se, -15, .36, fi=.05, fo=.12, lo=45, hi=1700, sat=.5, valley=.5); M.drop(se, 80, D1 * 1.4, -14, .35, 11, .2)

# 5 · a breath of fire, the name, the dragon
s, x = C('sucked back'), C('BLAST'); flare(lk, -13, 1.35, .35); A('fire_crackle_close', lk, 2, 0, fb - lk, -17, 1.1, fi=.05, fo=.05, lo=300, wide=1.7); A('bonfire_hiss', lk, 5, 0, fb - lk, -20, 1.2, fi=.05, fo=.05, lo=400); A('breath_out', fb - .02, .9, .15, 0, -17, .7, back=True, fi=.1, fo=.02, lo=200, bus='last')
flare(fb, -7, .85, .6); A('fire_roaring_wide', fb, 7, 0, n - fb + .25, -9, (1.0, 1.35), fi=.05, fo=.3, lo=150, sat=.4, wide=1.4); A('waterfall_huge', fb, 6, 0, n - fb + .2, -17, 1.5, fi=.05, fo=.3, lo=500); A('bear_grizzly_growl_close', fb, 1., 0, .8, -15, .5, fi=.05, fo=.4, lo=60, hi=1800, sat=.5)
drum(n, -7); choir(n - .02, s + .1, (D2, A2, D3, A3, D4), -12, .03, .2); H('temple_bell', n, .1, .7, -14, B * 2, win=.2, fo=.3); A('fire_crackle_close', n, 5, 0, s - n, -22, 1., lo=400)
A('thunder_reverse_swell', x - .012, 12.95, x - s, 0, -11, 1.6, fi=.12, fo=.01); M.holes.append((x - .05, x - .003, -30, .02))
H('volcano_yasur_blast', x, 6.08, 1.4, -7, .6, sat=.7, wide=1.3, valley=.3, fo=1.1); H('thunder_close_wallshaker', x, .46, 1.2, -9, .7, sat=.6, wide=1.3); H('boom_dam_blast', x, .97, 1.2, -9, .8, sat=.6, valley=.3); flare(x, -8, .8, 1.); M.drop(x, 180, D1 * 1.4, -7, 1.1, 7, .4, 2.2); drum(x, -7, .4)
roar(x + .08, 1.5, -6, .55, .3); A('fire_roaring_wide', x, 5, 0, 1.1, -11, (1.1, .7), fi=.03, fo=.5, lo=100, sat=.4, wide=1.6)

# 6 · light. One tone, higher than the fire; and gone
l, z, go = C('a figure of light'), C('SILENCE before'), C('gone, at'); M.holes += [(z, go - .003, -60, .02)]
T(l - .1, z - l + .1, D5, -17, .2, .02, 1., ((1, 1), (1.5, .6), (2, .5), (3, .25)), beat=3., bus='fx', heaven=.6); T(l, z - l, D3, -21, .4, .02, 2., ((1, 1), (2, .7), (3, .5), (4, .3)), drive=2.); H('bell_temple_ring', l, 1.1, .8, -18, D5 / 621., win=.15, heaven=1.); A('elec_sparkler_embers', l, 6, 0, z - l, -21, (.8, 1.8), fi=.3, fo=.02, lo=900)
T(z + .08, go - z - .1, D3, -31, .3, .05, .985, ((1, 1), (2.01, .7), (3, .35), (4.02, .2)), beat=3., drive=1.4, bus='last'); A('fire_crackle_close', z + .1, 7, 0, go - z - .14, -34, 1.1, fi=.3, fo=.05, lo=400, bus='last')
c1, q, li = C('FIRST cut'), C('SILENCE after'), C('the line begins'); A('f16_takeoff', go, 3, 0, c1 - go + .05, -9, (1.6, .9), fi=.01, fo=.06, lo=120, sat=.4, pan=[(0, -.6), (.3, .6)]); H('whoosh_swipes', go, 4.22, .3, -9, .9, win=.05, lo=150); M.drop(go, 170, D1 * 1.5, -9, .3, 9, .1)

# 7 · the first cut. Then only the blade
M.holes.append((q, li - .02, -96, .05)); cut(c1, -3, 1.25, .8, False); M.drop(c1, 220, D2, -6, .3, 12, .1); H('anvil_strike_forge', c1, .01, .3, -12, 1.8, win=.02, lo=900)
T(c1 + .004, li - c1 + .3, D5 * 4, -30, .004, .5, .998, ((1, 1), (1.5, .4)), beat=3., decay=1.4, bus='last'); T(c1 + .004, li - c1, D5 * 2, -32, .01, .6, 1., ((1, 1),), beat=1.5, decay=1.2, bus='last')
lo_ = C('he looks round'); A('cloth_slide', lo_, .35, 0, .4, -20, .8, fi=.03, fo=.2, lo=250); A('fire_crackle_close', lo_, 2, 0, .75, -20, .9, fi=.05, fo=.1, lo=300)
c2, c3 = C('SECOND cut'), C('THIRD cut'); A('bonfire_hiss', li, 6, 0, .5, -20, 1.1, fi=.05, fo=.2, lo=300); flare(li, -20, 1.6, .3); A('rock_scrape', li, .3, 0, .5, -20, .5, fi=.2, fo=.1, lo=70, hi=3000, sat=.5)

# 8, 9 · from below, from above
cut(c2, -7, .95, -.7, True); cut(c3, -5, .8, .7, True); A('fire_roaring_wide', c2, 2, 0, C('both hands') - c2 + .2, -14, .9, fi=.05, fo=.3, lo=120, wide=1.5); A('bison_bellow_b', c2 + .06, .05, 0, .7, -15, .45, fi=.03, fo=.4, lo=55, hi=1600, sat=.5, valley=.6)
H('volcano_yasur_blast', c3, 6.08, .7, -10, .7, sat=.6, fo=.4); T(c2, c3 - c2, D2, -20, .02, .1, 1.06, ((1, 1), (2, .7), (3, .5)), drive=2.)

air, st = C('high in the air'), C('the giant is struck'); M.holes.append((air, c3 - .12, -16, .04)); A('wind_harp_slow', air - .05, 5, 0, c3 - air, -15, (1.3, .9), fi=.05, fo=.05, lo=250, bus='last'); H('timpani_f', air + .05, .01, .3, -18, .38, win=.02, hi=800, valley=.3)
A('bear_grizzly_roar_fight', st, .4, .02, .6, -13, .42, fi=.03, fo=.3, lo=50, hi=2600, sat=.5, valley=.6)

# 10 · he hardly holds it: the drum runs, the voices climb
h, k, y = C('both hands'), C('the last breath in'), C('the dance begins'); roar(h + .02, 1.7, -8, .48, -.3)
for i, u in enumerate((0, .36, .70, .92, 1.10, 1.24, 1.35)): drum(h + u * .85, (-7, -10, -7, -9, -7, -8, -7)[i], .45 + .02 * i, .2)
choir(h, h + .72, (D2, A2, D3, F3), -13, .05, .1); choir(h + .70, k + .05, (BB2, D3, F3, BB2 * 2), -11, .05, .1); A('fire_roaring_wide', h, 11, 0, k - h + .1, -12, (.8, 1.5), fi=.1, fo=.1, lo=130, sat=.3, wide=1.6); A('wind_harp_slow', h, 5, 0, k - h, -20, (.4, .7), fi=.4, fo=.05, lo=200)
A('thunder_reverse_swell', y - .012, 12.95, y - k, 0, -10, 1.8, fi=.1, fo=.01); A('breath_out', y - .012, .9, y - k, 0, -15, .8, back=True, fi=.05, fo=.01, lo=150); M.holes.append((y - .06, y - .003, -40, .02))

# 11 · the dance: the dragon goes round, from ear to ear, and the voices open
i1, i2, a = C('through him: one'), C('through him: two'), C('apart into'); v = C('back on the island')
H('volcano_yasur_blast', y, 6.08, 1.2, -8, .55, sat=.7, fo=.9, wide=1.4); flare(y, -8, .7, 1.2); drum(y, -5, .4, .5); M.drop(y, 170, D1, -7, 1.3, 7, .4, 2.2); H('gong_tamtam_huge', y, .3, 2.4, -14, .7, win=.3, fo=1.8, heaven=.4)
choir(y, i2, (D2, A2, D3, F3, A3), -13, .03, .15); choir(i2 - .05, a + .05, (BB2, F3, BB2 * 2, D4), -10, .06, .2); choir(a, v + .2, (D2, A2, D3, A3, D4, 369.99), -12, .1, 1.7)   # the last chord is a bright one
for i, u in enumerate((.12, .5, .9, 1.35, 1.8, 2.2, 2.6, 2.95)): A('whoosh_swipes', y + u, 4.22, .2, .4, -13 - i, .5 + .03 * i, fi=.18, fo=.35, lo=80, pan=[(0, (-1) ** i * -.9), (.55, (-1) ** i * .9)]); A('fire_roaring_wide', y + u, 3 + i, .2, .4, -14 - i, 1.2, fi=.2, fo=.35, lo=200, pan=[(0, (-1) ** i * -.9), (.55, (-1) ** i * .9)])
A('fire_roaring_wide', y, 13, 0, a - y + .6, -17, .85, fi=.05, fo=.8, lo=110, sat=.3, wide=1.6); cut(i1, -4, 1., .6, True); cut(i2, -4, .9, -.6, True); H('rock_quarry_blows', i2, 4.25, .8, -12, .6, sat=.5)
for i, u in enumerate((.45, 1.25, 1.9, 2.3, 2.65, 3.)): drum(y + u, -10 - (i == 3), .46, .3)
roar(a, 1.5, -13, .62, .2); flare(a, -12, .8, .9); A('rock_rubble_slide', a, 8.2, 0, 1.3, -19, .8, fi=.1, fo=.9, lo=150, wide=1.4); A('elec_sparkler_embers', a, 2, 0, v - a + .4, -19, (1.2, .6), fi=.1, fo=1., lo=700, wide=1.6); A('bonfire_hiss', a, 9, 0, v - a + .3, -20, .9, fi=.1, fo=1., lo=250)
for i, (u, note) in enumerate(((0, D5), (.28, A4), (.52, D5 * 1.26), (.80, D5 * 1.5), (1.06, D5 * 2), (1.45, D5 * 1.5))): H('bell_temple_ring', a + u, 1.1, 1.2, -20 - i, note / 621., win=.15, lo=250, pan=(-1) ** i * .5, heaven=1., fo=.9)

# back: embers, wind, one bell
A('fire_crackle_close', v - .2, 9, 0, END - v + .2, -27, .9, fi=.5, fo=.6, lo=250, bus='last'); A('rock_breathing_like_dragon', v - .3, 14, 0, END - v + .3, -31, .5, fi=.5, fo=.6, hi=1800, bus='last'); H('gong_warm_deep', v + .15, .22, 1.2, -24, D3 / 74.3 / 1.5, fo=.9, bus='last', heaven=.6)

if __name__ == '__main__':
    r = M.master([(t, -5, .35) for t in (b, d3, x, c2, c3, y, i1, i2)], gain=-7, tilt=2., fade=.3, push=[(x - .01, 0), (x, 5), (x + .7, 2), (c2 - .01, 1), (c2, 4), (h, 2), (y - .01, 2), (y, 6), (y + .6, 3), (a, 1), (v, 0)])
    loudness(66, '66', r, C)
