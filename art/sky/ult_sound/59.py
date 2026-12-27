"""59 IRON COURIER: a whistle, a horn that answers, an engine on a bridge of light, a van that clicks itself into a giant in time, the landing, its horn with a roar in it, a cannon, a small parachute,
silence, all the other parcels at once, and the stamp. D minor: the horn is D A D F, the iron parts are tuned to it."""
from kit_gold import *
C, Q = cues(59); M = Mix(C['long']); at = lambda i: (Q[i]['t'], Q[i]['loud']); rng = np.random.default_rng(59); ROOM = (1.8, 5200.); SKY = (3.4, 4600.)
bowl = lambda f, long=2, k=3.: die(cut('bowl_tibetan_long', 0, min(17, long * f / 276), f / 276., i=.002, o=.2), k)
def engine(a, long, f, grit=2.2):  # the pickup of the recording, wound up by hand; a lion's growl a fifth of the way under it
    x = warp(loop(rec('van_engine_rev')[:, int(a * HZ):int((a + 1.9) * HZ)], 9, .3), f, long); g = warp(loop(rec('lion_wild_grunts_fading')[:, int(.2 * HZ):int(4 * HZ)], 9, .3), lambda t: 1.3 * f(t), long)
    d = warp(loop(rec('van_diesel_idle')[:, int(1 * HZ):int(9 * HZ)], 30, .3), lambda t: 1.6 * f(t), long); n = min(x.shape[1], g.shape[1], d.shape[1]); y = level(x[:, :n]) + .5 * level(g[:, :n]) + .55 * level(d[:, :n])
    return level(shelf(bell_eq(hp(drive(level(y) * 2, grit), 80), 520, 5, .5), 5000, -5))
def horn(long, r=1., roar=0.):  # two-tone horn D, truck F and A, ship D, steamship A
    y = 0; n = int(long * HZ)
    for name, a, k, g, p in (('van_horn_deep', .885, .926, 2, -.15), ('van_airhorn_echo', .2, .9954, 1, .2), ('horn_ship_warm', .25, 1.112, -4, 0), ('horn_steamship_blasts', .3, .905, -7, -.5), ('van_airhorn_echo', .2, .627, -5, .4)):
        x = cut(name, a, a + long * k * r + .05, k * r, i=.012, o=.03)[:, :n]; x = np.pad(x, ((0, 0), (0, max(0, n - x.shape[1])))); a_, b_ = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4); y = y + np.stack([x[0] * a_, x[1] * b_]) * db(g) * 1.4
    y = fade(drive(level(y) * 1.2, 1.2), .012, .05); y = level(shelf(y, 4500, -4))
    if roar: q = cut('lion_roar_long', 1.05, 1.05 + long * .82, .82, i=.02, o=.05)[:, :n]; y[:, :q.shape[1]] += db(roar) * drive(q * 1.5, 2.2)
    return y
def blast(long, *parts):  # the horn when it must be recognised: two horns, both at full strength at once
    n = int(long * HZ); y = np.zeros((2, n))
    for name, a, r, g, p in (('van_horn_deep', .885, .926, 2, -.15), ('van_airhorn_echo', .2, .9954, 1, .2)): x = hit(name, a, a + long * r + .3, r, .04)[:, :n]; y += np.stack([x[0] * (1 - .5 * p), x[1] * (1 + .5 * p)]) * db(g)
    return level(shape(fade(drive(level(y) * 1.2, 2.), .002, .05), *(parts or ((0, 0),))))
def lion(name, a, long, r=1., k=2.2):  # its throat, 200..900 Hz, in front, and once more only what a phone can play
    x = cut(name, a, a + long * r, r, i=.006, o=.09); return level(level(drive(bell_eq(x, 480, 6, .6) * 1.5, k)) + level(drive(bp(x, 280, 1600) * 2, 2.5)))
def iron(t, v, f, heavy, pan=0., send=-9):  # a part that locks: the click, the iron, and for a heavy one the plate under it
    r = f / note('D4'); M.add(hit('chain_drop', 0, .5, .9 + .2 * r, .12), t, v - 6, pan, send=send); M.add(shelf(hit('anvil_strike_forge', 0, .5, .55 * r, .25), 6500, -5), t, v - 3, pan, send=send); M.add(body(f * 1.6, f, .22, 60, 14), t, v - 5, pan * .4, send=-14)
    M.add(shelf(hit('sword_clash_ring_low', 0, .5, .7 * r, .2), 6000, -7), t, v - 7, -pan, send=send)
    if heavy: M.add(hit('van_metal_door_boom', 0, .7, 1.25 * r, .3), t, v - 1, pan * .5, send=-10); M.add(hit('footfall_giant_metal', .25, .75, 1.3 * r, .2), t, v - 2, -pan * .5, send=-12); M.add(hit('van_metal_door_slam', .25, .7, 1.4, .2), t, v - 4, pan, send=-10)

# ---- you whistle
t, v = at('night'); M.add(lp(cut('wind_organ_pipe_howl', 36, 38.4, 1.06, i=.1, o=.6), 1500), t, v, send=-8)
t, v = at('whistle'); u = T(.44); f = np.interp(u, [0, .13, .17, .24, .36, .44], [1175, 1397, 1397, 1760, 1760, 1480]) * (1 + .006 * np.sin(2 * np.pi * 6.5 * u)); e = np.interp(u, [0, .02, .11, .145, .18, .36, .44], [0, 1, .8, .06, 1, .85, 0]); w = np.sin(2 * np.pi * np.cumsum(f) / HZ) * e
br = rec('rock_breathing_like_dragon')[:, int(9 * HZ):int(9 * HZ) + len(u)] ; br = bp(br, 1100, 3200) * e; M.add(level(two(w)) + .35 * level(br), t, v, send=-6, room=SKY); M.add(cut('elk_bugle_a', 1.4, 1.4 + .26 * .885, .885, i=.03, o=.06), t + .17, v - 9, .2, send=-4, room=SKY)
t, v = at('lamps')
for d, p in ((0, -.4), (.15, .4)): M.add(hit('anvil_strike_forge', 0, .3, .8, .12), t + d, v - 5, p, send=-6); M.add(hit('van_gate_thump_deep', .1, .5, 2.2, .15), t + d, v - 2, p, send=-8); M.add(shape(cut('elec_power_hum_buzz', 1, 1.5, 1.2, i=.004, o=.3), (0, 0), (.4, -16)), t + d, v - 13, p)
M.add(lp(horn(.34), 1700), t + .17, v - 3, .35, send=0, room=SKY); M.add(shape(lp(cut('van_engine_start', 0, 1.1, 1.1, i=.02, o=.2), 1500), (0, -4), (.6, 2)), t + .02, v - 3, send=-4, room=SKY)

# ---- the bridge of light
a = at('drive')[0]; p = Q['pass']['t'] - a; z = Q['climb']['t'] - a; e = engine(0, z, lambda t: np.interp(t, [0, p * .75, p, p + .1, z], [.85, 1.5, 1.85, 1.2, 1.05])); M.add(sweep(shape(e, (0, -7), (p * .6, -3), (p, 4), (z, -6)), 1200, 7000, .8), a, at('drive')[1] + 3, send=-14); M.add(shape(wide(hp(e, 500), 1.8), (0, -30), (p, 0), (z, -8)), a, at('drive')[1] - 5)
t, v = at('roll'); x = cut('avalanche_denali_blocks', .1, 1.9, 1.05, i=.1, o=.3); g = .55 + .45 * np.sin(2 * np.pi * np.cumsum(9 + 5 * np.arange(x.shape[1]) / x.shape[1]) / HZ); M.add(shape(lp(x * g, 2600), (0, -6), (1.3, 0), (1.7, -10)), t, v, send=-12)
for i, n in enumerate('D4 F4 A4 D5 F5 A5 D6 F6'.split()): M.add(bowl(note(n), 1.6, 3), t + .08 + i * .17, v - 20, (-1) ** i * .6, send=-3, room=SKY)  # the shine of the road
M.add(shape(wide(loop(cut('elec_tesla_note_D3', .2, 1.4, 1, i=.1, o=.1), z, .2), 1.4), (0, -14), (p, 0), (z, -20)), t, v - 24)
for i in range(6): t, v = at(f'lamp{i}'); s = (-1) ** i; M.add(shape(sweep(cut('river_rapids_close', 3 + i * .3, 3.22 + i * .3, 1.1, i=.09, o=.1), 3500, 500), (0, 0)), t - .09, v + 2, .8 * s); M.add(hit('anvil_strike_forge', 0, .4, 1.0 + .08 * i, .2), t, v - 1, .7 * s, send=-8)
t, v = at('pass'); w = cut('thunder_reverse_swell', 12.2, 12.55, 1.2, i=.1, o=.002); M.add(w, t - .29, v - 5, -.4); M.add(sweep(cut('wave_crash_rocks_a', 5.3, 6., 1.25, i=.02, o=.35), 6000, 600), t - .02, v - 5, .5, send=-12); M.add(body(150, 75, .4, 10, 6), t, v - 4)
t, v = at('climb'); L = Q['lip']['t'] - t; e = engine(0, L + .7, lambda u: np.interp(u, [0, L, L + .08, L + .7], [1.25, 1.95, 2.35, 1.1])); M.add(shape(e, (0, -4), (L, 2), (L + .15, 0), (L + .65, -26)), t, v, send=-10)

# ---- it changes, in time
t, v = at('lip'); w = cut('wind_wires_howl_gust', 6, 8, 1.5, i=.12, o=.5); M.add(shape(wide(w, 1.3), (0, -6), (.3, -2), (.6, -12), (1.1, -18)), t, v - 6, send=-10); M.add(lp(horn(.9), 1300), t + .02, v - 16, send=-2, room=SKY)
N = sum(q['id'].startswith('click') for q in C['cues']); TONE = 'D4 A4 F4 D4 A4 C5 D4 F4 A4 C5'.split()
for i in range(N): t, v = at(f'click{i}'); iron(t, v, note(TONE[i]), 'heavy' in Q[f'click{i}']['what'], (-1) ** i * .55)
a = Q['click0']['t']; z = Q['locked']['t'] - a; tick = hit('chain_drop', 0, .1, 1.5, .03)
for k in range(int(z / .04125)): M.add(tick, a + k * .04125, -17 + 5 * k * .04125 / z, .5 * np.sin(k * 1.7))  # the ratchet
M.add(shape(wide(warp(loop(rec('elec_power_hum_buzz')[:, HZ:3 * HZ], 6, .2) * .2 / .1, lambda u: 1.2 + 1.6 * u / z + .25 * np.sign(np.sin(2 * np.pi * u / .165)), z), 1.4), (0, -4), (z, 2)), a, -18)  # small motors, on the beat
t, v = at('locked'); iron(t, v, note('D4'), True, 0, -7); M.add(hit('van_airbrake_puff', .3, .9, 1.1, .3), t + .02, v - 8, .5, send=-10)

# ---- it lands
M.ride((0, -1), (1.1, -4), (2.3, -4), (2.65, -2.5), (3.2, -6), (4.4, -4.5)); M.close(Q['down']['t'] - .012, .05)  # soft before, so that the landing is a step up
t, v = at('down')
def slam(t, v, f=note('D2'), long=1.2, c=.6): M.add(crack(c), t, v + 2, send=-14); M.add(sub(f * 2, f / 2, long, 7, 4), t, v - 5); M.add(body(330, note('D3'), .5, 20, 7), t, v - 2, send=-14); M.add(body(700, note('D4'), .25, 30, 13), t, v - 5, send=-12)
slam(t, v); M.add(hit('footfall_giant_metal', 0, 1.6, .8, .8), t, v, send=-10); M.add(wide(hit('boom_dam_blast', .1, 1.5, .95, .7), 1.4), t, v - 1, send=-14); M.add(wide(hit('van_metal_door_slam', .25, 1.3, .8, .6), 1.6), t, v - 3, send=-10); M.add(shape(wide(hit('thunder_direct_hit', 0, 1., 1, .5), 1.5), (0, 0), (.5, -8)), t, v - 3, send=-14); M.add(hit('anvil_strike_forge', 0, .8, .4, .5), t, v - 5, send=-6)
M.add(shape(wide(cut('avalanche_denali_blocks', 1.5, 2.6, .9, i=.01, o=.6), 1.7), (0, -2), (1, -14)), t + .06, v - 9, send=-10); M.add(lp(cut('van_hiss_steam_burst', 0, .9, .9, i=.01, o=.4), 5500), t + .16, v - 14, -.5, send=-10); M.add(lp(cut('van_hiss_steam_burst', 0, .7, .8, i=.01, o=.4), 5500), t + .27, v - 15, .5, send=-10)
M.close(Q['horn']['t'] + .0, .3)
t, v = at('horn'); M.add(blast(.16), t, v + 6, send=-22); M.add(blast(.5, (0, 0), (.13, 0), (.2, -22), (.5, -40)), t + .215, v + 7, send=-26); M.add(sub(150, note('D2'), .4, 9, 6), t + .215, v - 6)
R = t + .41; M.add(lion('lion_wild_roar_series', .05, .62, .8), R, v + 8); M.add(lion('lion_roar_long', 1.05, .55), R + .05, v - 6, .3)  # and the lion comes out of it
M.add(hp(lion('lion_wild_roar_series', .05, .6, .5), 90), R, v - 4, -.9); M.add(hp(lion('lion_wild_roar_series', .05, .6, .55), 90), R, v - 4, .9)  # an octave lower, on both sides
M.add(shape(engine(0, 1.2, lambda u: .62 + 0 * u, 1.6), (0, -12), (.5, -6), (.7, -20), (1.15, -20)), t - .3, v - 16)  # it stands and idles

# ---- one small parcel
t, v = at('toss'); w = sweep(cut('river_rapids_close', 5, 5.5, 1.2, i=.2, o=.15), 900, 5000); M.add(w, t - .05, v, -.2, send=-10); M.add(level(warp(rec('bowl_tibetan_long')[:, :3 * HZ], lambda u: 1.6 + 1.6 * u, .42)), t + .02, v - 5, -.3, send=-3, room=SKY)
t, v = at('in'); iron(t, v, note('A4'), False, .3); M.add(hit('van_gate_thump_deep', .1, .5, 1.7, .15), t, v, .3, send=-8)
t, v = at('breech'); iron(t, v, note('D4'), True, .2); iron(t + .1, v - 2, note('F4'), False, .4); M.add(level(warp(rec('van_engine_rev')[:, int(3.6 * HZ):int(5.4 * HZ)], lambda u: 1.5 + 5 * u, .2)), t, v - 8, .2)
s = level(speed(rec('gong_tamtam_huge')[:, int(.4 * HZ):int(.9 * HZ)], 1.9)[:, ::-1]); M.add(shape(fade(s, .05, .002), (0, -16), (.26, 0)), Q['fire']['t'] - .29, v - 8)

# ---- fire
M.close(Q['fire']['t'] - .012, .03)
t, v = at('fire'); slam(t, v, note('D2'), .6); M.add(shape(wide(hit('boom_dam_blast', .1, 1.7, 1.15, .9), 1.5), (0, 0), (.25, -4), (.6, -14)), t, v + 1, send=-13); M.add(hit('van_metal_door_boom', 0, 1., .8, .5), t, v - 2, .4, send=-10); M.add(wide(hit('thunder_very_close_crackle', 1., 1.9, 1.1, .6), 1.4), t, v - 1, send=-10); M.add(shelf(hit('sword_clash_ring_low', 0, .8, .6, .4), 6000, -6), t + .01, v - 8, .6, send=-5)
M.add(shape(sweep(cut('river_rapids_close', 2, 2.6, .9, i=.02, o=.4), 5500, 900), (0, 0), (.4, -12)), t + .05, v - 9, -.5, send=-8)

# ---- softly down
t, v = at('float'); M.add(lp(cut('wing_flaps_big_half_speed', 5.3, 6.6, 1.7, i=.1, o=.2), 3200), t, v + 1, .1, send=-10)
for i, n in enumerate('A5 F5 D5 A4'.split()): M.add(bowl(note(n) * 1, 1.5, 3.5), t + .03 + i * .145, v + 2, .3 - .2 * i, send=-2, room=SKY)
t, v = at('set'); M.add(hit('van_gate_thump_deep', .1, .5, 1.9, .15), t, v + 1, send=-12); M.add(hit('wood_dry_branch_break', .9, 1.3, .7, .15), t, v - 5, send=-10); M.add(body(230, note('D3'), .2, 30, 18), t, v - 1); M.add(bowl(note('D4'), 1.2, 4), t, v - 4, send=-3, room=SKY)
M.ride((6.7, 0), (6.95, -5), (7.4, -7)); M.close(7.70, .13)  # really nothing: not even the hall
t, v = at('bow'); M.add(lp(cut('wing_beats_raven', .9, 1.35, 1.25, i=.02, o=.1), 5000), t, v, -.2, send=-10); M.add(level(warp(rec('bowl_tibetan_long')[:, :4 * HZ], lambda u: 1.06 + 9 * u * u, .45)), t, v - 3, .2, send=-3, room=SKY)
t, v = at('glow'); t -= .24; L = 8.36 - t; M.add(shape(wide(shelf(cut('elec_sparkler_embers', 3, 3 + L, 1, i=.03, o=.02), 7000, -6), 1.6), (0, -8), (L, 2)), t, v - 3); s = level(speed(rec('gong_tamtam_huge')[:, int(.4 * HZ):int(1.2 * HZ)], 1.6)[:, ::-1][:, -int(L * HZ):]); M.add(shape(fade(s, .05, .002), (0, -18), (L, 0)), t, v); M.add(shape(cut('volcano_lava_gushing', 9, 9 + L, 1, i=.05, o=.005), (0, -12), (L, 0)), t, v - 4)

# ---- all the others
M.close(8.362, .006)  # .15 s of nothing before the white
t, v = at('open'); slam(t, v + 1, note('D2') * .9, 1.2); DOWN_ = ((0, 0), (.3, -3), (.55, -9), (1.4, -15)); M.add(shape(wide(hit('thunder_giant_crack_long', 0, 2., .85, 1.2), 1.3), *DOWN_), t, v + 2, send=-12, room=SKY); M.add(shape(wide(hit('boom_dam_blast', .1, 2., .72, 1.), 1.5), *DOWN_), t, v + 2, send=-14); M.add(wide(hit('volcano_yasur_blast', 6.2, 7.2, 1.1, .7), 1.4), t, v - 2, send=-12); M.add(cut('gong_bronze_dark', 0, 3, .75, i=.002, o=1.5), t, v - 7, send=-5, room=SKY); M.add(shape(horn(.9, .5), (0, 0), (.9, -14)), t + .02, v - 9, send=-6, room=SKY)
POPS = 'D3 A3 F3 D3 C4 A3 D4 F3'.split(); n = sum(q['id'].startswith('pop') for q in C['cues'])
M.ride((Q['open']['t'] + .12, 0), (8.78, -7), (8.95, -15))  # the big one makes room, so that every parcel is a blow of its own
for i in range(n):
    t, v = at(f'pop{i}'); s = [-.8, .7, -.25, .9, -.55, .3][i % 6]; f = note(POPS[i % 8]); thin = i >= n - 4; v += 6 - 3 * thin; M.choke(t, 11, .026)
    M.add(body(f * 2.2, f * 2, .08, 40, 24), t, v - 3, s * .6, send=-20); M.add(mid('thunder_very_close_crackle', [1, 2.9, 4.7][i % 3], [1, 2.9, 4.7][i % 3] + .1, 1.2 + .1 * (i % 4), .06, 350, 2600), t, v + 1, s, send=-20)
    k = [.6, 2.25, 8.75, 11.55, 15.75, 18.15][i % 6]; M.add(shelf(hit('elec_spark_chamber_snaps', k, k + .12, .8, .06), 7000, -5), t, v - 3, s, send=-14)
    if not thin: M.add(hit(['boom_dam_blast', 'thunder_direct_hit'][i % 2], 0, .16, 1.6 + .06 * (i % 5), .07), t, v - 1, s * .8, send=-20)

# ---- DELIVERED
M.close(Q['stamp']['t'] - .058, .012)
t, v = at('stamp'); slam(t, v, note('D2'), 1.1); M.add(hit('anvil_strike_forge', 0, 1., .3, .7), t, v - 2, send=-5, room=SKY); M.add(wide(hit('van_metal_door_slam', .25, 1.4, .7, .8), 1.4), t, v - 1, send=-9); M.add(hit('footfall_giant_metal', .25, 1.5, .9, .6), t, v - 1, send=-10); M.add(wide(hit('boom_dam_blast', .1, 1.2, .9, .6), 1.4), t, v - 1, send=-12); M.add(cut('gong_warm_deep', .22, 3, .9885, i=.002, o=1), t, v - 7, send=-5, room=SKY); M.add(hit('avalanche_denali_blocks', 2.6, 3.5, .8, .5), t + .01, v - 7, send=-9)
M.add(shape(wide(lp(cut('geyser_dragons_mouth_breath', 17.7, 18.9, 1.2, i=.05, o=.6), 6000), 1.4), (0, -4), (.9, -12)), t + .08, v - 12, send=-10); M.add(shape(wide(shelf(cut('elec_sparkler_embers', 5, 6., 1, i=.02, o=.5), 7000, -5), 1.6), (0, 0), (.9, -12)), t + .06, v - 15)
t, v = at('letters')
for k in range(9): M.add(lp(cut('wing_beats_raven', .85 + k * .16, .97 + k * .16, 1.5, i=.01, o=.05), 5000), t + k * .11, v - k * .6, .8 * np.sin(k * 2.2), send=-8)

# ---- home
M.ride((10.2, 0), (10.6, -4), (10.95, -9)); M.close(Q['go']['t'], .3)
t, v = at('go'); L = C['long'] - t; e = engine(0, L, lambda u: np.interp(u, [0, .12, .3, L], [1.6, 1.5, 1.22, 1.05])); M.add(shape(sweep(e, 8000, 1500, .7), (0, -6), (.1, 1), (.4, -4), (L, -20)), t, v, .15, send=-8, room=SKY); M.add(sweep(cut('wave_crash_rocks_a', 5.3, 6.2, 1.2, i=.03, o=.5), 5000, 500), t - .02, v - 6, -.4, send=-10)
t, v = at('bye'); M.add(lp(horn(.13, 1), 2600), t, v, .3, send=-1, room=SKY); M.add(shape(lp(horn(.34, 1), 2300), (0, 0), (.05, 0), (.34, -16)), t + .19, v, .35, send=-1, room=SKY)
t, v = at('last'); M.add(bowl(note('D5'), 1, 5), t, v - 8, -.3, send=-3, room=SKY); M.add(lp(cut('wing_beats_raven', 1.2, 1.3, 1.4, i=.01, o=.04), 4000), t - .05, v, -.3)
if __name__ == '__main__': finish(59, master(shape(M.sum(), (11.9, 0), (12.15, -9), (12.36, -26)), top=-2.6, end=.06), f"{WORK}/../{C['film']}")
