"""55 MIRROR SELF, the sound of the long film. Its one idea: every sound has a mirror image. What rings when a glass is touched has first been heard running backwards, and what breaks at the end was already whole.
Glass, bowls and one deep bell in G minor; seven mirrors are seven steps up; the blow of them all is one blow heard seven times; then your hand closes, silence, and the picture itself breaks. Run: see nature_kit.py."""
from nature_kit import *
C = Cues('mirror-self'); M = Film(C.long); A, H, T = M.add, M.hit, M.tone
G1, D2, G2, D3, G3, D4, G4, D5, G5 = 49., 73.42, 98., 146.83, 196., 293.66, 392., 587.33, 783.99
BOWL, BELL, SCALE = 276., 624., [0, 3, 5, 7, 10, 12, 15]
def back(name, t, near, long, L, sp=1., **k):   # the mirror image: the sound runs backwards and ends exactly where it once began
    o = onset(name, near); return A(name, t, len(clip(name)) / SR - o, long, .004, L, sp, back=True, fo=.004, **{'fi': long * .7, **k})
def glass(t, f, L, long=1.4, **k): return T(t, long, f, L, .003, long * .5, parts=((1, 1), (2.71, .3), (5.2, .13)), decay=3.2 / long, **k)

# 1 · a mirror stands up before you, and your hand meets its own hand
A('wind_organ_pipe_howl', 0, 24, 0, 2.2, -33, G3 / 220, fi=.3, fo=.1, hi=1500, bus='bed'); A('wind_wires_howl_gust', 0, 5, 0, 2.2, -31, .8, fi=.3, fo=.1, lo=200, hi=3500, bus='bed')
m, p = C('a mirror stands'), C('your palm touches'); H('whoosh_swipes', m, 1.10, .3, -22, .7, fi=.03, lo=200, hi=5000); A('ice_slow_crack', m, 2.80, .01, .5, -27, (1.6, 2.4), fo=.2, lo=500, hi=8000); T(m, p - m, G2, -30, .5, .02, 2., drive=1.3)
back('bowl_tibetan_long', p, .1, .75, -17, D4 / BOWL, hi=5000, heaven=.4); back('glass_clink', p, .44, .35, -22, .9, lo=400, heaven=.4); M.holes = [(p - .06, p - .001, -30, .02)]
H('bowl_tibetan_long', p, .1, 2.2, -13, D4 / BOWL, fo=1.2, hi=6000, heaven=.7, win=.12); H('glass_clink', p, .44, .5, -14, .8, lo=250, hi=9000, heaven=.6, sat=.3); H('ice_pond_cracking', p, 4.54, .5, -17, .9, wide=1.4, valley=.3); M.drop(p, 130, G1, -14, .7, 11, .2); glass(p, D5, -24, 1.6, heaven=.5)
for i, t in enumerate(C.every('deeper in the glass')): glass(t, (G4, D5, G5, D5 * 2)[i], -27 - 2.5 * i, .8, pan=(-1) ** i * .5, heaven=1.1); H('glass_clink', t, .44, .25, -28 - 2 * i, 1.1 + .2 * i, lo=600, pan=(-1) ** i * .6, heaven=1., bus='fx')   # and again, further away

# 2 · seven mirrors stand up round him: seven steps
s = C.every('of 7 rises'); r, f = s[0], C('kaleidoscope'); back('gong_warm_deep', r, .2, .55, -18, .88, hi=3500)
way = [-.8, -.55, -.3, 0, .3, .55, .8]
for i, t in enumerate(s):
    n = G3 * 2 ** (SCALE[i] / 12); H('ice_slow_crack', t, (2.81, 3.0, 3.2, 3.54, 4.7, 4.93, 2.81)[i], .09, -10, 1. + .07 * i, lo=120, hi=7000, pan=way[i], sat=.5, valley=.3); H('bowl_tibetan_long', t, .1, .3, -21, n / BOWL, fo=.25, hi=5500, pan=way[i] * .7, heaven=.6, win=.12); H('horn_clash_bighorn', t, .13, .07, -14, 1.2 + .08 * i, lo=150, hi=5000, pan=way[i], win=.05)
    glass(t, n * 2, -23, .5, pan=way[i], heaven=.4); M.drop(t, 120, G1 * 1.5, -20, .28, 14, .1); H('glass_clink', t, .44, .2, -25, .8 + .06 * i, lo=500, pan=way[i], heaven=.4, bus='fx')
T(r, f - r, G1 * 2, -23, .4, .05, 1., drive=1.5); b = C('sees himself'); A('bison_bellow_b', b, 3.57, .1, .8, -19, .55, fi=.08, fo=.3, lo=60, hi=1800, sat=.5, valley=.4)

# 3 · the picture folds: forwards and backwards at the same time, turning, higher and higher
e = C('step out of the glass'); d = e - f; H('glass_windows_30', f, .03, .5, -20, 1.2, lo=600, heaven=.5); H('gong_warm_deep', f, .2, 1.4, -19, .66, fo=.8, hi=2500); M.drop(f, 110, G1, -16, .8, 9, .3)
turn = [(d * i / 6, (-1) ** i * .8) for i in range(7)]; swell = [(0, -8), (d * .6, -3), (d, 1)]
for n, h, l in ((G3, 1, -21), (D4, -1, -23), (G4, 1, -25), (D5 * 2 ** (1 / 12), -1, -29)): T(f, d - .02, n, l, .2, .02, 1.06, parts=((1, 1), (2, .3), (2.71, .25)), beat=5.5, shape=swell, pan=h * .5, heaven=.4)
A('bowl_tibetan_long', f, .5, 0, d - .02, -21, (.7, 1.45), fi=.2, fo=.02, shape=swell, pan=turn, hi=6000, heaven=.4); A('chimes_raw', e, len(clip('chimes_raw')) / SR - 1.21, d * .8, .004, -23, 1.1, back=True, fi=.8, fo=.004, lo=500, hi=9000, wide=1.4, pan=[(t, -v) for t, v in turn], heaven=.4)
A('whoosh_swipes', f + .55, 1.13, .2, .3, -23, .6, lo=200, hi=4000, pan=-.7); A('whoosh_swipes', f + 1.1, 2.51, .2, .3, -22, .7, lo=200, hi=4500, pan=.7); A('whoosh_swipes', f + 1.5, 5.91, .2, .28, -20, .8, lo=200, hi=5000)
A('thunder_reverse_swell', e - .01, 12.95, d * .7, .0, -17, 1.3, fi=.8, fo=.01, hi=6000)

# 4 · all of you step out; seven strokes in one breath, and the one great blow
w, z = C.every('from all sides'), C('one great blow'); A('footfall_stomps_heavy', e + .05, 3.64, .01, .3, -17, 1., lo=50); A('footfall_stomps_heavy', e + .2, .1, .01, .3, -19, 1.1, lo=50, pan=-.6); A('footfall_stomps_heavy', e + .29, .1, .01, .3, -19, 1.2, lo=50, pan=.6)
glass(e, G4, -24, .7, heaven=.5); A('sword_draw', w[0] - .16, .56, .4, .1, -19, 1.1, fi=.3, lo=500, hi=8000, heaven=.3, wide=1.5); T(e, w[0] - e - .06, G1, -21, .3, .03, 2., drive=1.6); M.holes.append((w[0] - .07, w[0] - .001, -36, .02))
for i, t in enumerate(w):
    q = (-1) ** i * (.85 - .1 * i); H('sword_clash_ring', t, .0, .35, -13 + .4 * i, .8 + .05 * i, win=.03, lo=250, hi=8500, pan=q, heaven=.3, eq=((3300, -4, .8), (900, 4, .8))); H('whoosh_swipes', t, (4.2, 1.1, 2.48, 5.88, 4.2, 1.1, 5.88)[i], .16, -15, 1.3, lo=300, hi=7000, pan=-q)
    glass(t, D4 * 2 ** (SCALE[i] / 12), -22, .5, pan=q, heaven=.3); H('flesh_stab_melon', t, .29, .12, -20, .8, hi=3500, sat=.5); M.drop(t, 170, D2, -19, .16, 18, .06)
H('boom_dam_blast', z, .97, 1.8, -7, .9, sat=.6, hi=4000, valley=.5, win=.05); H('horn_clash_bighorn', z, .27, .5, -11, .6, sat=.6, valley=.4, win=.05); H('sword_clash_ring_low', z, .0, 1.4, -13, .75, win=.03, lo=200, hi=7000, heaven=.6, wide=1.4); H('glass_heavy_break', z, .03, .8, -13, .7, sat=.4, valley=.3); H('thunder_direct_hit', z, .43, 1.1, -11, .9, sat=.5, hi=6000, valley=.3)
M.drop(z, 200, G1, -8, 1.2, 8, .5, 2.2); H('gong_warm_deep', z, .2, 1.4, -19, .66, fo=.8); H('footfall_giant_metal', C('he falls'), .28, .6, -9, .8, sat=.5, valley=.4); M.drop(C('he falls'), 100, G1, -15, .6, 10, .2); A('rock_rubble_slide', C('he falls'), 8.33, .02, .6, -20, .9, fo=.4, lo=90, valley=.3)

# 5 · you alone. Your hand closes, and there is a crack in the air
q, k, c, x = C('you alone'), C('you close your fist'), C('has a crack'), C('the picture breaks'); M.holes.append((q - .03, q + .14, -30, .06)); glass(q + .15, D5, -29, .8, heaven=.8, bus='last')
A('rock_breathing_like_dragon', q + .12, 9.4, 0, .3, -31, 1.5, fi=.1, fo=.1, lo=600, bus='last'); back('glass_heavy_break', k, .03, .32, -20, .9, lo=200); H('footfall_stomps_heavy', k, 3.64, .2, -14, 1.3, lo=60); H('ice_crack_snap', k, .75, .15, -17, .9, lo=300); M.drop(k, 130, D2, -17, .25, 14, .1)
M.holes.append((c - .09, c - .001, -50, .04)); H('ice_pond_cracking', c, 4.54, .5, -9, .8, sat=.5, wide=1.4, valley=.4); H('ice_crack_snap', c, .75, .3, -11, .7, sat=.4, heaven=.4); M.drop(c, 150, D2, -14, .4, 12, .15)
for i, u in enumerate((.07, .13, .19, .24, .3, .35, .39, .43, .47, .5)): H('ice_pond_cracking', c + u, (1.53, 2.21, 2.8, 3.16, 3.34, 1.7, 3.6, 3.73, 4.16, 3.03)[i], .1, -20 + .6 * i, 1. + .06 * i, lo=300, hi=9000, win=.03, pan=(-1) ** i * (.3 + .06 * i), valley=.2); glass(c + u, D5 * (1 + .09 * i), -31 + .6 * i, .25, pan=(-1) ** i * .7)
back('glass_windows_30', x, .03, .42, -17, 1., lo=400, hi=9000); M.holes.append((x - .035, x - .001, -34, .015))
H('glass_heavy_break', x, .03, 1.1, -7, .72, sat=.6, valley=.3, eq=((330, 5, .8), (3200, -3, .8))); H('glass_windows_30', x, .03, 1.9, -9, .85, sat=.4, wide=1.5, valley=.3, heaven=.3, fo=1.2, eq=((3400, -4, .7),)); H('glass_concrete_dumpster', x, .03, 1.2, -9, .7, sat=.5, eq=((260, 5, .8),)); H('boom_dam_blast', x, .97, 1.4, -13, .8, sat=.4, hi=2500, win=.05); H('thunder_tearing_sky', x, .2, .8, -14, .9, sat=.4, hi=5000, wide=1.3)
M.drop(x, 180, G1, -9, 1.2, 8, .5, 2.)
for i, u in enumerate((.3, .42, .5, .63, .71, .86, .98, 1.12)): H('glass_clink', x + u, .44, .3, -23 - i, .8 + .11 * (i * 3 % 5), pan=(-1) ** i * .8, lo=400, hi=10000, heaven=.6, bus='fx')

# 6 · and they go: three steps up, into the light
A('wind_organ_pipe_howl', x + .7, 30, 0, C.long - x - .7, -33, G3 / 220, fi=.8, fo=.4, hi=1500, bus='last')
for i, t in enumerate(C.every('goes up in light')): n = (G4, D5, G5)[i]; glass(t, n, -21 - i, .9, pan=(.6, -.6, .3)[i], heaven=1., bus='last'); H('bowl_tibetan_long', t, .1, C.long - t, -21, n / 2 / BOWL, fo=.5, hi=5000, heaven=.7, win=.12, bus='last'); A('chimes_raw', t, .68, .02, .5, -31, 1.3 + .1 * i, fo=.3, lo=900, heaven=.6, bus='last')

if __name__ == '__main__':
    x0 = M.master([(p, -6, .4), (w[0], -8, .4), (z, -10, .5), (x, -10, .6)], gain=-9, fade=.15, ride=[(0, 0), (e, 0), (w[0], 1), (q, 0), (C.long, -1)], push=[(z - .01, 0), (z, 5), (z + .4, 3), (z + .8, 0), (x - .01, 0), (x, 5), (x + .5, 3), (x + .9, 0)])
    loudness(55, '55', x0, C)
