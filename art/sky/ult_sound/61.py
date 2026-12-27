"""61 SUMMON ENLIGHTENMENT: one temple bell, a breath, monks deep in the throat, a hundred arms that open like a fan of bells, silence, ONE palm, a rain of palms, one last gong.
All of it stands in D with its fifth and its bright third: the great bell of the recording has that third in it."""
from kit_gold import *
C, Q = cues(61); M = Mix(C['long']); at = lambda i: (Q[i]['t'], Q[i]['loud']); rng = np.random.default_rng(61)
BIG = (4.2, 4600.); ROOM = (2.4, 4200.)
church = lambda f, a=0, b=9, **k: cut('bell_great_church', a, b, f / 150., **k)       # its strike tone is 150 Hz
bowl = lambda f, long=3, k=1.6: die(cut('bowl_tibetan_long', 0, min(17, long * f / 276), f / 276., i=.004, o=.2), k)
chant = lambda f, a, long, **k: cut('voice_chant_layered', a, a + long * f / 331, f / 331., **k)
throat = lambda f, a, long, **k: cut('voice_throat_singing', a, a + long * f / 117, f / 117., **k)
didge = lambda a, long, **k: cut('horn_didgeridoo_long', a, a + long, 1.0, **k)
stone = lambda a, long, r=1.: lp(hit('avalanche_denali_blocks', a, a + long * r, r, o=.12), 6500)

# ---- quiet
t, v = at('night'); wind = lp(cut('wind_organ_pipe_howl', 36, 42.7, .943, i=.12, o=.5), 1800); M.add(shape(wind, (0, 0), (5, 3), (6.6, 6)), t, v, send=-6)
b = bowl(note('D4'), 1.6, 0)[:, ::-1]; M.add(shape(b[:, -int(.66 * HZ):], (0, -14), (.5, -5), (.66, -2)), 0, -9, send=-4)
t, v = at('breath'); br = lp(hp(cut('rock_breathing_like_dragon', 8.7, 9.6, 1.35, i=.3, o=.12), 260), 2600, 3); M.add(wide(br, 1.3), t, v, send=-10)

# ---- the bell
t, v = at('bell'); M.add(church(note('D3'), .0, 2.3, o=.5), t, v, send=-5, room=BIG); M.add(cut('gong_warm_deep', .22, 6, .9885, i=.004, o=1.5), t, v - 5, send=-8, room=BIG); M.add(bowl(note('D5'), 3.5, 1.1), t, v - 13, .25, send=-4, room=BIG)
tail = church(note('D3'), 8.05, 13, i=.6, o=1.); M.add(shape(tail, (0, -3), (1.2, -8), (1.7, -18)), t + 1.1, v - 6, send=-8, room=BIG)

# ---- the monks: one throat, then a row of them; they stop with the picture
end = Q['hush']['t']; t, v = at('sky')
for f, pan, a, g in ((note('D2'), 0, 1.0, 0), (note('A2'), -.45, 2.1, -7), (note('D3') * 1.003, .45, 1.2, -9)):
    L = end - t; x = loop(throat(f, a, min(L + .3, 6.5 / (f / 117)), i=.2, o=.05), L, .5); x = bell_eq(x, 480, 4, .8); M.add(shape(fade(x, .9, .02), (0, -8), (1.2, -1), (1.8, -5), (3.4, -7), (4.1, 0), (L, 3)), t, v + g, pan, send=-9)
for f, pan, a, g, s in ((note('D3'), .3, .5, -3, 2.2), (note('D4'), -.3, 1., -5, 3.0), (note('A3'), .1, 3, -7, 3.6), (note('F#4'), .5, 2, -9, 4.6)):
    L = end - s; M.add(shape(fade(loop(chant(f, a, min(L + .3, 9 / (f / 331)), i=.2, o=.05), L, .5), 1.1, .02), (0, -7), (4.6 - s, -8), (5.4 - s, 1), (L, 4)), s, v + g + 1, pan, send=-5, room=BIG)
low = two(np.sin(2 * np.pi * note('D2') * T(end - t)) + .5 * np.sin(2 * np.pi * note('D3') * T(end - t))); M.add(shape(fade(level(low), 1.5, .02), (0, -6), (end - t, 0)), t, v - 11)

# ---- the cloud parts, the figure rises
t, v = at('cloud'); far = lp(cut('thunder_deep_monster_roll', 1., 5., 1.25, i=.8, o=1.2), 700); M.add(wide(far, 1.4), t - .3, v - 1, send=-8); air = sweep(cut('waterfall_gastein_stereo', 23, 25, .7, i=.7, o=1.4), 300, 2200); M.add(wide(air, 1.5), t - .25, v - 7, send=-8)
t, v = at('horn'); h = drive(didge(.4, 4.2, i=.25, o=.7), 1.6); M.add(shape(wide(h, 1.6), (0, -5), (.6, 0), (1.0, -8), (4, -16)), t, v, send=-5, room=BIG); M.add(lp(cut('horn_ship_warm', .4, 4.4, note('D3') / 132, i=.6, o=.9), 900), t + .15, v - 6, -.2, send=-3, room=BIG)
t, v = at('figure'); M.add(die(cut('gong_bronze_dark', 0, 5, .5 * note('A3') / 194 * 1.0, i=.02, o=1.2), 3), t, v, send=-5, room=BIG); M.add(die(church(note('D4'), 0, 2.2, o=.6), 3), t, v - 3, send=-5, room=BIG)

# ---- the fan of bells: up the scale, from the middle to both sides
SCALE = [note(n) for n in 'D4 A3 D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6 E6'.split()][2:]; n = sum(q['id'].startswith('arm') for q in C['cues'])
for i in range(n):
    t, v = at(f'arm{i}'); u = i / (n - 1); f = SCALE[min(len(SCALE) - 1, int(u * 9) + i % 3)]; pan = (-1) ** i * (.15 + .75 * u)
    M.add(bowl(f, 1.6, 5 + f / 250), t, v + 12 - 3 * (f / 1200), pan, send=-9)
    M.add(die(lp(cut('bell_temple_ring', 1.48, 2.1, 1.0 + .5 * u, i=.001, o=.2), 7000), 9), t, v - 2, pan, send=-9)
    w = lp(cut('wing_flaps_big_half_speed', [1.25, 2.25, 3.25, 5.55][i % 4], [1.25, 2.25, 3.25, 5.55][i % 4] + .32, 1.25 + .5 * u, i=.05, o=.1), 1900); M.add(w, t - .08, v - 8 + 2 * u, -pan, send=-12)
up = fade(warp(rec('gong_tamtam_huge')[:, int(.6 * HZ):], lambda x: .55 + .35 * x / 2.2, 2.2)[:, ::-1], .9, .004); M.add(shape(wide(lp(level(up), 4200), 1.5), (0, -24), (1.6, -12), (2.2, 0)), Q['face']['t'] - 2.2, -11, send=-8, room=BIG)

# ---- the face
t, v = at('face'); M.add(cut('gong_warm_deep', .22, 7, .9885, i=.003, o=1), t, v, send=-6, room=BIG); M.add(church(note('D4'), 0, 2, o=.5), t, v - 5, send=-4, room=BIG); M.add(body(180, note('D2') * 2, .8, 14, 4), t, v - 6, send=-8)
for f, p in ((note('D5'), -.5), (note('F#5'), .5), (note('A5'), 0)): M.add(bowl(f, 2, 1.3), t + .02, v - 9, p, send=-2, room=BIG)
t, v = at('suck'); s = fade(speed(rec('gong_tamtam_huge')[:, int(.4 * HZ):int(1.4 * HZ)], 1.4)[:, ::-1], .2, .002); s = s[:, -int((end - t) * HZ):]; M.add(shape(wide(sweep(level(s), 500, 5000), 1.4), (0, -20), (end - t, 0)), t, v)

# ---- nothing. Then one palm
M.ride((0, 5.5)); M.close(end + .012)
t, v = at('fall'); L = Q['first']['t'] - t; f = cut('thunder_reverse_swell', 12.6 - 1.1 * L, 12.6, 1.1, i=.2, o=.004); M.add(shape(sweep(f, 250, 1500, 2), (0, -22), (L, 0)), t, v); w = cut('waterfall_gastein_stereo', 26, 26 + L * .6, .6, i=.15, o=.01); M.add(shape(sweep(w, 2600, 420), (0, -14), (L, 0)), t, v - 5)
def palm(t, v, r=1., pan=0.):  # earth, a drum, the hard knock of two rams' horns far too low, stone
    M.add(body(330 * r, note('D3') * r, .4, 22, 9), t, v - 2, pan * .5, send=-17); M.add(body(660 * r, note('D4') * r, .22, 30, 16), t, v - 1, pan * .8, send=-14); M.add(drive(hit('van_gate_thump_deep', .1, .62, 1.55 * r, .15), 2.2), t, v - 1, pan * .6, send=-16); M.add(lp(drive(hit('footfall_stomps_heavy', 6.05, 6.5, .8 * r), 3), 3000), t, v - 3, pan, send=-14)
    M.add(shelf(hit('horn_clash_bighorn', 0, .6, .6 * r, .2), 4000, -8), t, v - 1, pan, send=-13); M.add(mid('footfall_stomps_heavy', 6.05, 6.35, 1.5 * r, .1, 280, 900), t, v,  pan, send=-16)
t, v = at('first'); palm(t, v, .75); M.add(crack(.75, .9), t, v + 8, send=-14); M.add(sub(150, 40, 1.0, 7, 4), t, v - 5); M.add(shape(wide(hit('boom_dam_blast', .1, 1.4, .82, .5), 1.3), (0, 0), (.3, -5), (.7, -16)), t, v + 1, send=-14); M.add(shape(wide(shelf(hit('thunder_close_wallshaker', .3, 1.9, .85, .6), 3000, -3), 1.3), (0, 0), (.25, -4), (.7, -14)), t, v - 1, send=-16)
M.add(cut('gong_bronze_dark', 0, 6, .75, i=.002, o=2), t, v - 11, send=-9); M.add(church(note('D3'), 0, .9, o=.6), t, v - 13, send=-10); M.add(wide(stone(1.5, .55, .8), 1.6), t + .03, v - 7, send=-14); M.add(wide(hp(hit('thunder_tearing_sky', .1, .75, 1, .4), 420), 1.4), t, v - 1, send=-14)

# ---- the rain: a drum of three tones that climbs, stone left and right, the earth rolling under it
M.close(Q['palm0']['t'], .3)
n = sum(q['id'].startswith('palm') for q in C['cues']); a, z = Q['palm0']['t'], Q[f'palm{n - 1}']['t']
for i in range(n):
    t, v = at(f'palm{i}'); u = i / (n - 1); M.choke(t, 7 if i < 11 else 11, .012 if i < 11 else .025); r = [1, 1.122, 1.335, 1][i % 4] * (1 + .5 * u) * .9; p = (-1) ** i * .55; palm(t, v, r, pan=p); M.add(stone([.1, 1.5, 2.65, 3.1, 4.8][i % 5], .16, 1 + .3 * u), t + .003, v - 2, -p, send=-18); M.add(mid('avalanche_denali_blocks', [1.5, .1, 3.][i % 3], [1.5, .1, 3.][i % 3] + .14, .9 + .3 * u, .08, 300, 1000), t, v - 3, p * .4, send=-18)
    if i % 2 == 0: M.add(sub(110 * r, 50, .25, 14, 12), t, v - 10); M.add(bowl(SCALE[i // 2 % 8] * 2 if i > 8 else SCALE[i // 2 % 8], 1, 4), t, v - 13, p, send=-3, room=BIG)
HIT = [q['t'] for q in C['cues'] if q['id'].startswith('palm')]; roll = wide(shelf(cut('thunder_giant_crack_long', 4.2, 6.2, 1., i=.3, o=.05), 2500, -8), 1.3); M.add(shape(duck(roll, [x - a + .05 for x in HIT], 10), (0, -8), (1.35, 0), (1.5, -8), (2, -14)), a - .05, -15, send=-16)
for f, p, g in ((note('D3'), 0, 0), (note('A3'), .4, -3), (note('D4'), -.4, -3)): L = Q['all']['t'] - 8.2; M.add(shape(duck(fade(chant(f, 2, L), .5, .01), [x - 8.2 for x in HIT], 8), (0, -10), (L * .6, 0), (L * .75, -5), (L, -4)), 8.2, -15 + g, p, send=-6, room=BIG)

# ---- half a breath, and the last gong
t, v = at('rise'); L = Q['all']['t'] - t; s = level(speed(rec('gong_tamtam_huge')[:, int(.5 * HZ):int(1.6 * HZ)], .9)[:, ::-1][:, -int(L * HZ):]); M.add(shape(sweep(fade(s, .1, .003), 400, 6000, 1.5), (0, -20), (L, 0)), t, v)
M.close(Q['all']['t'] - .02, .06)
t, v = at('all'); GONG = lambda f, a, b, r, o: shape(drive(hit(f, a, b, r, o) * 1.5, 1.5), (0, 5), (.04, 1), (.3, 0))  # the mallet itself, at once
M.add(sub(130, note('D1'), 1.2, 6, 2.6), t, v - 6); M.add(body(560, note('A4') * .667, .4, 18, 9), t, v - 5, send=-12); M.add(crack(.2, .8), t, v - 4, send=-14); palm(t, v - 6, .8)
M.add(GONG('gong_bronze_dark', 0, 3.4, 1.514, .8), t, v + 3, -.25, send=-10, room=BIG); M.add(GONG('gong_warm_deep', .2, 5, .9885, 1.5), t, v + 3, send=-9, room=BIG); M.add(GONG('gong_warm_deep', .2, 5, 1.977, 1.2), t, v + 3, .3, send=-9, room=BIG); M.add(shape(wide(lp(hit('gong_tamtam_huge', .12, 6, .72, 2), 7000), 1.5), (0, 2), (.4, -2)), t, v + 1, send=-9, room=BIG)
M.add(mid('anvil_strike_forge', 0, .9, .35, .5), t, v - 3, send=-8, room=BIG); M.add(hit('bell_great_church', 0, 2.1, note('D3') / 150, .6), t, v - 1, send=-6, room=BIG); M.add(church(note('D3'), 8.02, 12, i=.4, o=1), t + .8, v - 12, send=-6, room=BIG); M.add(shape(wide(hit('thunder_close_wallshaker', .3, 2., .8, .9), 1.3), (0, 0), (.2, -8), (.6, -20)), t, v - 10, send=-16, room=BIG)
for f, p, g in ((note('D3'), 0, 0), (note('A3'), -.5, -2), (note('D4'), .5, -2)): M.add(shape(chant(f, 1, 1.9, i=.25, o=.9), (0, 0), (1.9, -9)), t + .1, v - 20 + g, p, send=-3, room=BIG)
for i, (f, p) in enumerate(zip([note(x) for x in 'D5 A5 F5 D6 A5'.split()], (-.7, .7, -.3, .4, 0))): M.add(bowl(f, 2, 1.8), t + .16 + i * .15, v - 19 - i, p, send=-2, room=BIG)
# ---- cut to the air: the gong steps back, stones and wind come forward, all of it goes out evenly
t2, v = at('air'); M.ride((t, 0), (t + .3, -.5), (t2 - .02, -2), (t2 + .1, -10), (12.2, -25))
for k in range(11): p = rng.uniform(-.8, .8); M.add(lp(cut('rock_rubble_slide', 4.7 + k * .35, 4.9 + k * .35, rng.uniform(.8, 1.2), i=.002, o=.1), 3800), t2 + .02 + k * .085 + rng.uniform(0, .04), v + 10 - 2.2 * k, p, send=-9)
M.add(mid('avalanche_denali_blocks', 3., 3.25, 1.1), t2 + .015, v + 9, .5, send=-8); M.add(shape(wind[:, :int(1.2 * HZ)], (0, 7), (.5, 5), (1.1, -16)), t2 - .05, v, send=-8)
if __name__ == '__main__': finish(61, master(shape(M.sum(), (11.9, 0), (12.22, -10)), end=.09), f"{WORK}/../{C['film']}")
