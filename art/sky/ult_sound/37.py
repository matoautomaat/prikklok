"""37 SOVEREIGN'S VERDICT: swords rise with ringing steel, rank after rank, a step higher each time; scales with chains that tick; too heavy; the court turns its points down; dead silence;
twelve blades; black; ONE enormous struck note on D; gold dust. D minor; the great bell brings its bright third, turned down here."""
from kit_gold import *
C, Q = cues(37); M = Mix(C['long']); at = lambda i: (Q[i]['t'], Q[i]['loud']); rng = np.random.default_rng(37); ROOM = (2.4, 5200.); BIG = (4.4, 5000.)
bowl = lambda f, long=2, k=3.: die(cut('bowl_tibetan_long', 0, min(17, long * f / 276), f / 276., i=.002, o=.2), k)
def church(f, a=0, b=9, less=9, **k): r = f / 150.; return bell_eq(bell_eq(cut('bell_great_church', a, b, r, **k), 363 * r, -less, 6), 749 * r, -less, 6)
def steel(t, v, f, pan=0., long=1.6, draw=True, send=-7):  # a blade that is drawn and sings: knife, forged iron, a bowl for the pure tone in it
    if draw: M.add(lp(cut('sword_draw', .25, .66, 1.1, i=.12, o=.05), 8500), t - .34, v - 10, pan, send=-10)
    M.add(shelf(hit('sword_clash_ring', 0, .7, .5 * f / note('D4'), .4), 6500, -7), t, v - 7, pan, send=send, room=BIG); M.add(shelf(hit('anvil_strike_forge', 0, .9, .75 * f / note('D4'), .5), 7000, -5), t, v - 6, -pan * .5, send=send, room=BIG)
    M.add(bowl(f * 2, long, 2.6), t, v - 3, pan, send=send, room=BIG); M.add(bowl(f, long, 2.2), t, v - 4, -pan * .3, send=send); M.add(bowl(f * 4.02, .8, 6), t, v - 10, pan, send=send)

# ---- the oath
t, v = at('oath'); M.add(shape(lp(cut('wind_organ_pipe_howl', 36, 38.6, 1.06, i=.08, o=.9), 1500), (0, -6), (1.2, 2)), t, v - 4, send=-8); M.add(shape(lp(cut('horn_didgeridoo_long', .5, 3.4, 1., i=.5, o=.8), 1100), (0, -8), (1.1, 4), (2, -2)), t, v, send=-5, room=BIG)
M.add(shape(fade(speed(level(rec('bowl_tibetan_long')[:, :int(1.6 * HZ)]), 1.064)[:, ::-1], .1, .1), (0, -16), (1.2, 0)), .02, v + 1, send=-4, room=BIG)
for i, n in enumerate('D4 F4 A4 D5'.split()):
    t, v = at(f'seven{i}'); M.choke(t, 8); steel(t, v, note(n), 0 if not i else .35 * i)
    if i: steel(t + .02, v - 3, note(n) * 1.003, -.35 * i, draw=False)
t, v = at('giant'); v += 15; M.choke(t, 8)  # the ring steps back: something breathes in the dark
throat = lambda name, a, long, r: level(drive(bell_eq(cut(name, a, a + long * r, r, i=.015, o=.12), 480, 6, .6) * 1.5, 2.4))
M.add(shape(throat('bear_grizzly_growl_close', 1.5, 1.3, .8), (0, 0), (.13, 0), (.2, -6), (1.3, -14)), t - .03, v - 2, -.2, send=-14); M.add(shape(throat('lion_wild_roar_series', .05, .5, .8), (0, 0), (.12, 0), (.2, -6), (.5, -12)), t - .02, v, .2, send=-14); M.add(body(120, 73, .8, 6, 4), t, v - 14)

# ---- rank after rank, once round the circle in .12 s
for j, n in enumerate('D4 E4 F4 A4 C5 D5'.split()):
    t, v = at(f'rank{j}'); f = note(n); M.choke(t, 8 + 4 * (not j), .012 + .02 * (not j)); v += 2 * (not j)
    for k in range(5): a = k / 5 * 2 * np.pi + j; M.add(shelf(hit('sword_clash_ring_low', 0, .4, (.62 + .06 * k) * f / note('D4') * .8, .25), 6000, -6), t + k * .024, v - 8, .85 * np.sin(a), send=-12, room=BIG)
    steel(t, v, f, .5 * (-1) ** j, 1.8, False, send=-11); M.add(mid('anvil_strike_forge', 0, .3, .55 * f / note('D4'), .2, 300, 2200), t, v - 2, send=-14); M.add(bowl(f * 1.4983, 1.4, 3), t + .06, v - 8, -.5 * (-1) ** j, send=-4, room=BIG); M.add(body(260, note('D3'), .3, 22, 12), t, v - 5, send=-12); M.add(hit('van_gate_thump_deep', .1, .6, 1.2 + .06 * j, .2), t, v - 4, send=-10)
M.add(shape(wide(lp(cut('thunder_deep_monster_roll', 1., 3.4, 1.3, i=.5, o=.3), 900), 1.3), (0, -10), (1.7, 0)), 1.5, -11)
M.touch(lambda y: bell_eq(y, 2900, -6, .7))  # so much steel for so long: softer on top

# ---- the balance
t, v = at('balance')
for k in range(7): M.add(shelf(hit('chain_drop', 0, .5, .62 + .05 * (k % 3), .2), 6000, -4), t + [0, .07, .16, .22, .33, .42, .5][k], v - k % 2 * 3, .7 * (-1) ** k, send=-8)
M.add(shape(cut('sea_iceberg_groan_train', 6.9, 8.1, note('D4') / 440 * 1.1, i=.3, o=.3), (0, -8), (1, 0)), t, v - 7, -.3, send=-4, room=BIG)
def tick(t, v, pan, low=False): M.add(shelf(hit('anvil_strike_forge', 0, .35, .62 if low else .82, .2), 6500, -6), t, v, pan, send=-8); M.add(hit('wood_dry_branch_break', .9, 1.2, 1.25 if not low else .9, .1), t, v - 4, pan, send=-10); M.add(body(note('A4') if not low else note('D4'), note('D4') if not low else note('A3'), .12, 50, 30), t, v - 4, pan * .5, send=-10)
for i in range(5): t, v = at(f'tick{i}'); M.choke(t, [1, 2, 4, 5, 7][i]); v += [5, 6, 7, 7.5, 8][i]; tick(t, v, .5 * (-1) ** i, i % 2)
t, v = at('scales'); v += 5; L = Q['weigh']['t'] - t; s = level(speed(rec('lion_roar_long')[:, int(1.1 * HZ):int(1.8 * HZ)], .9)[:, ::-1]); M.add(shape(fade(s, .2, .003), (0, -12), (L, 0)), Q['weigh']['t'] - s.shape[1] / HZ, v - 1, -.4, send=-10); M.add(shape(lp(cut('volcano_lava_gushing', 9, 9 + L, 1, i=.2, o=.01), 2500), (0, -10), (L, 0)), t, v - 5, -.5)
def slam(t, v, long=1.2, low=note('D1'), c=.6): M.add(crack(c), t, v + 2, send=-14); M.add(sub(note('D3'), low, long, 7, 4), t, v - 5); M.add(body(330, note('D3'), .5, 20, 7), t, v - 2, send=-14); M.add(body(700, note('D4'), .25, 30, 13), t, v - 5, send=-12)
M.close(Q['weigh']['t'] - .012, .05)
t, v = at('weigh'); slam(t, v, .9, note('D2') * .7); M.add(cut('gong_bronze_dark', 0, 4, .755, i=.001, o=1.5), t, v - 2, send=-8, room=BIG); M.add(hit('van_metal_door_boom', 0, 1.2, .8, .6), t, v - 2, -.3, send=-10); M.add(wide(hit('chain_smash_church', .05, 1.6, .85, .8), 1.4), t, v - 3, send=-10); M.add(hit('anvil_strike_forge', 0, .9, .38, .6), t, v - 3, send=-5, room=BIG); M.add(wide(hit('boom_dam_blast', .1, .9, 1., .5), 1.4), t, v - 3, send=-14)
for i in range(4):
    t, v = at(f'sway{i}'); tick(t, v, .6 * (-1) ** i, i % 2); M.add(shelf(hit('chain_drop', 0, .5, .7, .2), 6000, -4), t + .03, v - 5, -.6 * (-1) ** i, send=-8)
    x = level(warp(rec('sea_iceberg_groan_train')[:, int(2 * HZ):int(3.2 * HZ)], lambda u, i=i: .42 + .10 * (-1) ** i * np.sin(np.pi * u / .24), .24)); M.add(shape(fade(x, .05, .08), (0, 0)), t - .2, v - 5, .4 * (-1) ** i, send=-6)  # the beam groans

# ---- the chains break; the great sword goes up; the court turns over
M.close(Q['snap']['t'] - .006, .03)
t, v = at('snap'); slam(t, v - 2, .7, note('D2') * .7); M.add(wide(hit('chain_smash_church', .05, 1.2, 1.1, .5), 1.7), t, v, send=-10); M.add(hit('bone_crack_short', 0, .5, .7, .15), t, v - 2, send=-8); M.add(hit('thunder_very_close_crackle', 1., 1.5, 1.1, .4), t, v - 3, send=-10); M.add(shelf(hit('sword_clash_ring_low', 0, .9, .6, .5), 6000, -5), t, v - 4, -.4, send=-4, room=BIG)
for i, (d, p) in enumerate(((.38, -.8), (.55, .8))): M.add(shelf(hit('chain_drop', 0, .6, .5, .3), 6000, -4), t + d, v - 8, p, send=-6); M.add(cut('gong_warm_deep', .22, 1.6, 1.9, i=.001, o=.8), t + d, v - 11, p, send=-6)
t, v = at('rise'); L = Q['still']['t'] - t; g = level(warp(rec('bowl_tibetan_long')[:, :6 * HZ], lambda u: 1.064 * 2 ** (u / L * 1.0), L)); M.add(shape(fade(g, .1, .006), (0, -10), (L, 2)), t, v - 2, send=-6, room=BIG); g = level(warp(rec('horn_didgeridoo_long')[:, int(.4 * HZ):int(4.6 * HZ)], lambda u: 1.0 * 2 ** (u / L), L)); M.add(shape(drive(fade(g, .1, .006) * 1.4, 1.8), (0, -8), (L, 2)), t, v - 1, send=-8, room=BIG)
t, v = at('turn'); L = Q['still']['t'] - t
for k in range(22):
    u = k / 21; a = t + .02 + (L - .16) * u ** .85; p = .9 * np.sin(k * 2.4); M.add(lp(cut('sword_draw', .3, .62, 1.0 + .5 * u + .1 * (k % 3), i=.08, o=.05), 7500), a - .1, v - 9 + 4 * u, p, send=-9); M.add(bowl(note('D5 F5 A5 C6 D6'.split()[k % 5]) * (1 if k < 12 else 1.4983), .5, 7), a, v - 10 + 4 * u, -p, send=-6)
    M.add(lp(cut('wing_flaps_big_half_speed', 1.25 + (k % 5), 1.5 + (k % 5), 1.4 + .8 * u, i=.05, o=.06), 2600), a - .06, v - 6 + 4 * u, p, send=-12)
s = level(speed(rec('gong_tamtam_huge')[:, int(.35 * HZ):int(1.6 * HZ)], 1.25)[:, ::-1][:, -int(L * HZ):]); M.add(shape(wide(fade(s, .1, .002), 1.4), (0, -20), (L, 0)), t, v + 1); w = cut('waterfall_gorge_wide_bright', 4, 4 + L, 1, i=.2, o=.003); M.add(shape(sweep(w, 400, 5000), (0, -16), (L, 0)), t, v - 5)

# ---- nobody breathes
M.close(Q['still']['t'] + .008, .01)
t, v = at('hand'); M.add(sweep(cut('river_rapids_close', 3, 3.3, .9, i=.16, o=.08), 3500, 500), t - .12, v - 1, -.2); br = lp(hp(cut('rock_breathing_like_dragon', 9.2, 9.6, 1.2, i=.12, o=.12), 300), 2600, 3); M.add(br, t - .1, v - 3, send=-12)
for i in range(12):  # each one: a grain of dry steel, a thud of stone, and the one before it is silent
    t, v = at(f'stab{i}'); v += 3; p = .85 * np.sin((i * 5 % 12) / 12 * 2 * np.pi + .26); f = note('D4 F4 A4 D4 F4 A4 D5 A4 F4 D5 A4 D5'.split()[i]); M.choke(t, 13, .004)
    M.add(die(shelf(hit('sword_clash_ring_low', 0, .1, .9 * f / note('D4') * .75, .05), 6500, -6), 38), t, v, p, send=-22); M.add(die(mid('rock_quarry_blows', [.39, 4.2, 6.59, 7.7][i % 4], [.39, 4.2, 6.59, 7.7][i % 4] + .1, 1.3, .05, 300, 1600), 30), t, v, p * .7, send=-22)
    M.add(die(mid('anvil_strike_forge', 0, .1, .8 * f / note('D4'), .05, 400, 2600), 40), t, v, p, send=-20); M.add(body(f * 1.6, f, .07, 60, 45), t, v - 2, p * .5, send=-22); M.add(bowl(f * 2, .25, 26), t, v - 6, p, send=-16)

# ---- black. One struck note
M.close(Q['black']['t'] + .004, .02)
t, v = at('blow'); slam(t, v, 2.2, note('D1')); M.add(church(note('D3'), 0, 2.3, 7, o=.7), t, v - 1, send=-6, room=BIG); M.add(church(note('D2'), 0, 2.3, 9, o=1.5), t, v - 1, send=-8, room=BIG); M.add(shape(church(note('D3'), 8.02, 14, 9, i=.3, o=1.), (0, -2), (3, -8)), t + .75, v - 8, send=-6, room=BIG)
M.add(wide(cut('gong_tamtam_huge', .12, 6, .66, i=.001, o=2), 1.5), t, v - 5, send=-9, room=BIG); M.add(cut('gong_warm_deep', .22, 5, .9885, i=.001, o=2), t, v - 3, send=-8, room=BIG); M.add(hit('anvil_strike_forge', 0, 1.4, .3, .9), t, v - 2, send=-3, room=BIG); M.add(shelf(hit('sword_clash_ring_low', 0, 1., .5, .6), 6000, -4), t, v - 5, .3, send=-2, room=BIG)
M.add(shape(wide(hit('thunder_close_wallshaker', .3, 2.4, .9, 1.2), 1.3), (0, 0), (.3, -5), (1.2, -14)), t, v - 1, send=-12); M.add(shape(wide(hit('boom_dam_blast', .1, 1.8, .8, .9), 1.5), (0, 0), (.3, -4), (1., -13)), t, v - 1, send=-13); M.add(wide(lp(hit('rock_quarry_blows', 4.18, 5.37, .68, .8), 2400), 1.7), t + .03, v - 7, send=-10)
for f, p, g in ((note('D3'), 0, 0), (note('A3'), -.5, -2), (note('D4'), .5, -2)): a = f / 331; M.add(shape(cut('voice_chant_layered', 1, 1 + 2.8 * a, a, i=.15, o=1.2), (0, 0), (2.6, -8)), t + .05, v - 14 + g, p, send=-3, room=BIG)
t, v = at('after')
for i, n in enumerate('D4 A4 D5'.split()): M.add(bowl(note(n), 1.9, 1.7), t + .10 + .2 * i, v, (-.4, .4, 0)[i], send=-2, room=BIG); M.add(church(note(n), 0, 1.2, 12, o=.6), t + .10 + .2 * i, v - 8, send=-4, room=BIG)
t, v = at('dust'); L = C['long'] - t - .1; M.add(shape(wide(shelf(cut('elec_sparkler_embers', 1, 1 + L, .9, i=.4, o=.6), 6500, -8), 1.7), (0, 0), (L, -8)), t, v - 7, send=-10); M.add(shape(wide(lp(cut('wind_wires_howl_gust', 8, 9.8, 1.05, i=.5, o=.8), 2600), 1.5), (0, -4), (.7, 0), (L, -10)), t, v - 7, send=-10)
for k in range(30):  # grains of gold, upwards and thinner
    u = k / 29; M.add(bowl(note('D5 F5 A5 C6 D6 F6 A6 D6'.split()[int(rng.integers(0, 4) + 3.9 * u)]), .5, 8), t + .06 + (L - .45) * u ** 1.1 + rng.uniform(-.02, .02), v - 3 - 9 * u + rng.uniform(-2, 2), rng.uniform(-.9, .9), send=-4, room=BIG)
if __name__ == '__main__': finish(37, master(shape(M.sum(), (8.9, 0), (9.75, -5), (11.8, -9)), end=.3), f"{WORK}/../{C['film']}")
