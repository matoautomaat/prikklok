"""57 HOUND OF THE DEEP: the sound of the film. The floor opens, a growl you feel, the roar of one lion and at once a second, deeper one over it,
three bites that crunch, one breath of silence before the jaws close, silence after, a last breath. How it is run: kit_beasts.py. The cue sheet gives the seconds; every `what` is a function here.
Under the beast lie a gong, a throat singer and a low tone on D and A (D minor, like the game)."""
import numpy as np
import kit_beasts as K
from kit_beasts import breath, clip, drop, ring, Desk, db, line, load, SR

D = Desk(14.0, tail=2.6, dark=2600, seed=57)
gain = lambda c: 20 * np.log10(c['loud'])
count = {}


def nth(what): count[what] = count.get(what, -1) + 1; return count[what]


def body(t, g, side=0):
    """what every heavy blow has: the lowest tone, a stomp, and a knock at 150-400 Hz that a phone can play"""
    D.put(drop(120, 36.7, 16, 4.2, 1.1), t, g + 1); D.put(clip('footfall_stomps_heavy', 6.15, 6.6, .8, drive=3, eq=[(230, 5)]), t, g, send=-14, pan=side * .5, hit=True)
    D.put(clip('van_gate_thump_deep', 2.0, 2.6, 1.15, low=60, drive=4, eq=[(260, 6)]), t, g - 1, pan=side * .5, hit=True)


def dread(c):
    g = gain(c); D.put(clip('voice_throat_singing', 1.5, 7, 73.4 / 116.7, low=50, high=900, drive=1.5, fi=.25, fo=1), 0, g - 13, send=-6, bus='bed')
    D.put(clip('thunder_deep_monster_roll', 1.5, 5, 1, low=45, drive=2, fi=.3, fo=1.2), 0, g - 15, bus='bed')


def hand(c):
    g = gain(c); body(c['t'], g - 5); D.put(clip('gong_warm_deep', 0, 1.3, 220 / 222.3, high=1800, fo=1), c['t'], g - 12, send=-8)


def ground_opens(c):
    t, g = c['t'], gain(c)
    D.put(clip('glacier_calving_deep', 7.2, 9.2, 1.5, low=60, drive=4, fo=.6), t, g - 7, send=-14, bus='bed')
    D.put(clip('ice_crack_snap', .7, 1.25, .5, high=3800, drive=2, eq=[(300, 5)]), t, g - 6, send=-10, pan=-.4, hit=True)
    D.put(clip('avalanche_denali_blocks', 2.5, 4.2, .8, high=4500, eq=[(280, 4)], fo=.5), t + .12, g - 8, send=-10, pan=.3, bus='bed')
    D.put(clip('rock_rubble_slide', 4.5, 6.6, .75, low=120, high=4200, fi=.1, fo=.8), t + .1, g - 13, pan=[(0, -.5), (1.5, .5)], bus='bed')


def giant_passes_lens(c):
    t, g = c['t'], gain(c); D.put(clip('thunder_reverse_swell', 11.9, 12.7, 1.1, low=70, high=2400, fi=.2, fo=.2), t - .36, g - 8, send=-12, pan=[(0, -.6), (.7, .6)])
    D.put(clip('wing_flaps_big_half_speed', 1.6, 2.6, .8, low=90, high=3000, fi=.1, fo=.2), t - .35, g - 9, pan=[(0, -.6), (.8, .6)])


def lava_night(c):
    t, g = c['t'], gain(c); D.put(clip('gong_bronze_dark', 0, 6, 293.7 / 302.9, high=2600, fo=4), t, g - 20, send=-10); D.put(drop(73.4, 36.7, 3, 2, 1.8, .7), t, g - 13)
    for a, at, long, k in ((8.7, 0, 4.4, 0), (15, 3.6, 5.6, -2), (22, 8.4, 4.4, -5)):  # the lava keeps moving under everything
        D.put(clip('volcano_lava_gushing', a, a + long * .8, .8, low=55, drive=2.5, eq=[(320, 4)], fi=.5, fo=1.2, wide=.7), t + at, g - 15 + k, bus='bed')
    D.put(clip('elec_sparkler_embers', .5, 11, .8, low=700, high=5000, fi=1.5, fo=3, wide=.9), t + .2, g - 28, bus='bed')
    D.put(clip('voice_throat_singing', 1.2, 8.5, 73.4 / 116.7, low=50, high=1100, drive=2, fi=.3, fo=1.5), t, g - 20, bus='bed', send=-10)


def six_eyes(c):
    """three pairs, three soft low bells of the bowl (D, F, A); separate ticks sounded like a train"""
    for i, n in enumerate((293.7, 349.2, 440)): D.put(clip('bowl_tibetan_long', .05, 1.3, n / 275.9, high=1800, fi=.03, fo=.8, wide=.8), c['t'] + .03 + i * .2, gain(c) - 20, send=-5, pan=(-.5, .5, 0)[i])


def growl_deep(c):
    """one big dog so close that you feel it, one lion under it; two surges, and it holds back just before the paw comes down.
    Everything else makes room here (the stones under the paws are short), or nobody hears a throat in it."""
    t, g = c['t'], gain(c); D.dip(t, 2.8, -20, .1, .06); hold = [(0, -4), (.25, 0), (.40, -1), (.46, -7), (.54, -7), (.62, -3), (.9, -5), (1.02, -30)]
    D.put(clip('dog_growl_big_b', 2.25, 3.45, [(0, .78), (1.6, .9)], low=110, drive=2, eq=[(320, 4), (750, 5)], fi=.08, fo=.2, wide=.4, shape=hold), t - .08, g + 8.5, send=-22)
    D.put(clip('lion_wild_roar_series', 0, 1.1, .74, low=70, drive=2, eq=[(450, 5)], fi=.05, fo=.25, wide=.4, shape=hold), t - .02, g - 3, send=-20, pan=-.2)


def paw(c):
    t, g, s = c['t'], gain(c), c['side']; body(t, g - 2, s)
    D.put(clip('boom_dam_blast', .88, 1.16, .8, low=60, drive=2, fo=.2), t, g - 5, send=-18, pan=s, hit=True)
    D.put(clip('avalanche_denali_blocks', 2.95, 3.25, .85, high=5000, eq=[(300, 4)], fo=.2), t, g - 5, send=-20, pan=s, bus='bed')
    D.put(clip('volcano_yasur_blast', 6.5, 6.8, 1.1, low=60, drive=4, eq=[(300, 5)], fi=.012, fo=.2), t, g - 9, pan=s, send=-22, bus='bed')
    for i in range(3): D.put(clip('horn_clash_bighorn', .1, .4, .8 + .07 * i, low=150, high=4000, norm=.02), t + .05 + i * .037, g - 13, pan=s)  # its claws


def rises(c):
    """it comes up: everything climbs, and just before the mouth is open the sound is sucked away"""
    t, g = c['t'], gain(c); long = 2.88 - t
    D.dip(t, 2.88, -15, .15, .1)
    D.put(clip('bear_grizzly_huff_close', 1.55, 2.9, [(0, .85), (long, 1.25)], low=80, drive=1.5, eq=[(900, 4)], fi=.1, fo=.1, shape=[(0, -6), (long, 0)])[:, :int(long * SR)], t, g - 8, send=-20)
    D.put(clip('dog_growl_big_b', 2.3, 3.1, [(0, .82), (long, 1.05)], low=110, drive=1.6, eq=[(900, 4)], fi=.1, fo=.1, wide=.4, shape=[(0, -4), (long, 0)]), t, g + 9, send=-23)
    D.put(clip('thunder_reverse_swell', 12.2, 13.1, 1.2, low=60, high=4500, fi=.4, fo=.03), 2.86 - .75, g - 17)


def hell_roar(c):
    """doubled, as call and answer: one lion alone and right in front of you, and a quarter of a second later a second one, deeper and wider, that climbs over it.
    Each swells and falls like one breath. Only these two: with dog, bison and bear around them an ear says: a car."""
    t, g = c['t'], gain(c); E = [(170, -7), (520, 6), (1000, 7)]; D.dip(2.835, 2.895, -30, .03, .02, all=True); D.dip(t, t + 1.15, -40, .05, .5)
    a = clip('lion_roar_long', 1.0, 2.2, [(0, .87), (.35, .95), (1.4, .76)], low=95, drive=2.6, eq=E, fi=.012, fo=.3, wide=.3, shape=[(0, -2), (.13, 0), (.28, -1), (.6, -9), (1.2, -18)])
    b = clip('lion_wild_roar_series', .06, .62, [(0, .66), (.4, .7), (1.2, .55)], low=80, drive=2.6, eq=E, fi=.06, fo=.3, wide=.6, shape=[(0, -6), (.25, 0), (.55, -.5), (.95, -6)])
    D.put(a, t, g + 1, send=-15, pan=-.1); D.put(breath(a), t, g - 12, send=-15); D.put(b, t + .25, g + 3, send=-12, pan=.1);


def hush(c): D.dip(c['t'], c['to'], -22, .06 if c['to'] - c['t'] > .1 else .04, .03, all=True)


BONE = (('bone_snap_real_grizzly', 1.12, 1.4, .7), ('wood_dry_branch_break', 1.0, 1.3, .62), ('bone_crack_short', .13, .4, .6), ('bone_snap_real_grizzly', 2.92, 3.15, .65))
WET = (('bite_juicy_meat', 1.62, 2.3), ('bite_juicy_meat', .9, 1.45), ('bite_juicy_meat', 2.55, 3.1))
CRUNCH = (('bite_pickle_crunch', 3.6, 4.0), ('bite_pickle_crunch', 2.15, 2.55), ('bite_pickle_crunch', 4.5, 5.1))


def bite(c, big=0, teeth=0, weight=0):
    """teeth (a knock), bone that gives way in four steps, the crunch, the wet, and only then the weight: first what you bite, then how hard"""
    t, g, s, i = c['t'], gain(c), c.get('side', 0), nth('bite'); D.dip(t - .02, t + .25, -10, .02, .3); body(t + .012, g - 3 + big + weight, s * .6)
    D.put(clip('horn_clash_bighorn', .1, .5, .62, high=5000, drive=2, norm=.02), t, g - 4 + big, send=-12, pan=s, hit=True)
    for k, lag in ((i, 0), (i + 1, .062), (i + 2, .13), (i + 3, .205)):
        n, a, b, r = BONE[k % 4]; D.put(clip(n, a, b, r, high=6500, drive=2.5, eq=[(420, 6), (1100, 4)], norm=.02), t + lag, g + 1 - 18 * lag + big + teeth, send=-13, pan=s + (lag * 5 - .3) * .6, hit=True)
    n, a, b = CRUNCH[i % 3]; D.put(clip(n, a, b, .72, low=90, high=6000, drive=3, eq=[(450, 5), (1100, 4)], fo=.15, wide=.6), t + .01, g + 1 + big + teeth, send=-14, pan=s)
    n, a, b = WET[i % 3]; D.put(clip(n, a, b, .68, low=80, high=5200, drive=2, eq=[(400, 5), (1000, 4)], fo=.25, wide=.7), t + .02, g - 1 + big + teeth, send=-14, pan=s)
    D.put(clip('flesh_stab_melon', .04, .3, .55, high=4500, drive=2, eq=[(350, 4)]), t + .03, g - 4 + big, pan=-s)


def shake(c):
    """it holds and shakes: the growl goes with the head, left and right"""
    t, g, s, i = c['t'], gain(c), c.get('side', 0), nth('shake'); d = c['to'] - t; sway = [(k * .13, s + .45 * (-1) ** k) for k in range(int(d / .13) + 2)]
    a, r = ((2.25, .85), (2.4, .9), (2.25, .78))[i]; D.put(clip('dog_growl_big_b', a, a + min(1.15, d * r), [(0, r * .92), (d, r * 1.12)], low=60, drive=2, eq=[(300, 4), (1000, 4)], fi=.06, fo=.08, beat=(7.6, .45), wide=.5), t, g, send=-13, pan=sway)
    D.put(clip('bear_grizzly_growl_close', 1.55 + i * .3, 1.55 + i * .3 + d * .85, [(0, .8), (d, .95)], low=60, drive=3, eq=[(420, 4)], fi=.08, fo=.08, beat=(3.8, .5)), t, g - 5, send=-13, pan=sway)
    for k in range(int(d / .17)):  # what gives way in between
        n, a, b, r = BONE[(k + i) % 4]; D.put(clip(n, a, b, r * (1.25 - .07 * (k % 3)), high=5500, eq=[(400, 5)], drive=2, norm=.02), t + .1 + k * .17, g - 13 + 1.1 * k, send=-12, pan=sway[k % len(sway)][1], hit=True)
    n, a, b = WET[(i + 1) % 3]; D.put(clip(n, a, b, [(0, .55), (d, .85)], low=80, high=4500, drive=2, fi=.1, fo=.05, wide=.7, shape=[(0, -8), (d, 0)]), t + .1, g - 8, pan=sway)


def tear(c, big=0):
    t, g, s, i = c['t'], gain(c), c.get('side', 0), nth('tear'); D.dip(t - .02, t + .3, -8, .02, .3)
    D.put(clip('bite_juicy_meat', .86, 1.5, [(0, .95), (.5, .6)], low=70, high=5200, drive=3.5, eq=[(420, 5)], fi=.02, fo=.2, wide=.8), t - .13, g - 1 + big, send=-10, pan=[(0, s), (.5, -s)])
    D.put(clip('thunder_tearing_sky', .3, 1.2, 1.25, low=110, high=4200, drive=2, fi=.01, fo=.45, wide=.7), t - .03, g - 6 + big, send=-10, pan=s)
    for k in range(4): n, a, b, r = BONE[(k + i) % 4]; D.put(clip(n, a, b, r * .9, high=6000, drive=2.5, eq=[(300, 6)], norm=.02), t - .06 + k * .048, g - 5 - k + big, send=-10, pan=s * (1 - k * .5), hit=True)
    body(t + .02, g - 2 + big, s); D.put(clip('wing_flaps_big_half_speed', 5.4, 6.3, 1.1, low=100, high=3500, fo=.3), t + .05, g - 9, pan=[(0, s), (.6, -1.4 * s)], send=-12)


def lunge(c):
    D.put(clip('lion_wild_grunts_fading', .1, .5, .85, low=60, drive=3, eq=[(500, 5), (1300, 5)]), c['t'], gain(c) - 1, send=-10); D.put(clip('thunder_reverse_swell', 12.6, 13.1, 2, low=90, high=3500, fi=.1, fo=.02), c['t'] - .02, gain(c) - 9)


def lift(c):
    D.put(clip('wing_flaps_big_half_speed', 1.5, 2.6, [(0, .8), (.6, 1.5)], low=90, high=3500, fi=.1, fo=.2), c['t'], gain(c) - 6, send=-10, pan=[(0, -.5), (.6, .5)]); D.put(clip('bear_grizzly_huff_close', 1.7, 2.3, 1.1, low=70, drive=3, eq=[(900, 4)], fo=.2), c['t'], gain(c) - 6)


def limb_lands(c):
    t, g, s = c['t'], gain(c), c['side']; D.put(clip('footfall_stomps_heavy', 2.4, 2.8, .7, drive=3, eq=[(230, 5)]), t, g - 4, send=-10, pan=s, hit=True); D.put(clip('bite_juicy_meat', 1.62, 2.0, .5, high=3800, drive=2, eq=[(280, 5)]), t, g - 5, send=-10, pan=s)


def torn_in_two(c):
    """the top of the meal: everything of a tear, a thunder that rips, a gong, and the roar with a full mouth"""
    t, g = c['t'], gain(c); tear(c | {'side': -.4}, 1.5); bite(c | {'loud': .8}, 0)
    D.put(clip('thunder_rip_and_fall', .35, 2.6, .9, low=50, drive=2.2, eq=[(320, 4)], fo=.9, wide=.7, shape=[(0, 0), (.25, -7), (1, -14)]), t, g - 1, send=-9, hit=True)
    D.put(clip('lion_roar_long', 3.95, 5.1, [(0, .76), (.5, .82), (1.3, .6)], low=55, drive=1.5, eq=[(420, 4), (1400, 5)], fi=.03, fo=.3, wide=.7), t + .2, g + 1, send=-10)
    D.put(clip('lion_wild_roar_close', 1.25, 1.9, [(0, .6), (.9, .5)], low=50, drive=1.5, eq=[(420, 4)], fi=.05, fo=.25), t + .18, g - 1, send=-10)
    D.put(clip('gong_bronze_dark', 0, 4, 220 / 302.9, low=60, high=2600, fo=3, wide=.7), t, g - 9, send=-7)


def throw(c):
    t, g = c['t'], gain(c); D.put(clip('wing_flaps_big_half_speed', 1.4, 2.8, [(0, .7), (.8, 1.9)], low=90, high=4500, fi=.08, fo=.4), t - .05, g - 4, send=-6, pan=[(0, -.3), (.8, .3)])
    D.put(clip('lion_wild_grunts_fading', 6.05, 6.5, .8, low=60, drive=3, eq=[(450, 5), (1200, 5)]), t - .03, g, send=-9); body(t, g - 6)


def hang(c):
    """in the air, slowly: only a held tone, two heartbeats and embers; so little that you lean in"""
    t, g, d = c['t'], gain(c), c['to'] - c['t']; D.dip(t, c['to'], -13, .15, .05)
    D.put(clip('wind_organ_pipe_howl', 21.2, 22.6, [(0, 220 / 232.3), (d, 233.1 / 232.3)], low=120, high=1500, fi=.3, fo=.06, wide=.9), t, g - 15, send=-6)
    D.put(clip('gong_tamtam_huge', 1, 3, .8, low=150, high=3000, back=True, fi=.5, fo=.03, wide=.9), c['to'] - 1.3, g - 15)
    for k in (0, .36): D.put(clip('van_gate_thump_deep', .08, .5, 1.4, low=50, drive=4, eq=[(220, 6)]), t + .12 + k, g - 9 - k * 6, hit=True)


def swallow_bite(c):
    """the jaws close: teeth and bone first; the thunder and the ice come just behind them and stay under them"""
    bite(c | {'side': 0}, 1, 3, -5); t, g = c['t'], gain(c); D.put(clip('thunder_close_wallshaker', .45, 2.4, .9, low=45, drive=2.2, eq=[(300, 4)], fo=1.2, wide=.7), t + .05, g - 7, send=-11, hit=True)
    D.put(clip('ice_boom_hydrophone', 5.35, 6.3, .55, high=4000, drive=2, eq=[(260, 5)], fo=.4), t + .055, g - 9, send=-11, hit=True)
    D.put(clip('bone_crack_short', .13, .45, .42, high=5000, drive=3, eq=[(500, 6)], norm=.02), t + .16, g + 1, send=-11, hit=True); D.put(clip('bite_pickle_crunch', 3.6, 4.0, .6, low=90, high=5000, drive=3, eq=[(500, 5), (1100, 4)], fo=.2), t + .1, g, send=-12)


def chew(c):
    t, g, i = c['t'], gain(c), nth('chew'); n, a, b = CRUNCH[(i + 1) % 3]; D.put(clip(n, a, b, .66, low=70, high=5000, drive=3, eq=[(330, 5)], fo=.1), t, g - 3, send=-13); D.put(clip(*BONE[(i * 2 + 1) % 4][:3], .7, high=5500, drive=2, eq=[(350, 5)], norm=.02), t + .02, g - 5, send=-12, pan=.2, hit=True)
    D.put(clip('van_gate_thump_deep', .08, .5, 1.5, low=60, drive=4, eq=[(250, 5)]), t, g - 12, hit=True); D.put(clip('dog_growl_big_a', 3.3 - i * .3, 3.6 - i * .3, .62, low=60, drive=2.5, eq=[(500, 4)], fi=.05, fo=.15), t + .1, g - 9)


def piece_past_lens(c):
    D.put(clip('wing_flaps_big_half_speed', 5.3, 6.4, 1.3, low=80, high=2600, fi=.15, fo=.25), c['t'] - .1, gain(c) - 8, pan=[(0, 0), (.5, -.9)])


def gulp(c):
    t, g = c['t'], gain(c); D.put(clip('lion_wild_grunts_fading', 6.05, 6.5, [(0, .85), (.5, .5)], low=60, high=1800, drive=2, eq=[(240, 5)], fo=.12), t, g - 3, send=-12); D.put(clip('bite_juicy_meat', 2.6, 3.0, .45, low=80, high=1600, fi=.05, fo=.15), t + .02, g - 8); D.put(drop(105, 55, 6, 7, .5, .9), t + .1, g - 12)


def silence(c):
    """hardly anything: the hall, blood that drips (tuned drops), embers"""
    t, g = c['t'], gain(c); D.dip(t, 14, -9, .15, .2)
    for i, (at, f) in enumerate(((.10, 587.3), (.31, 440), (.40, 698.5), (.78, 523.3), (1.02, 349.2), (1.45, 440), (1.72, 293.7))): D.put(ring(clip('river_rapids_close', 2.2 + i * .31, 2.26 + i * .31, .8, low=200), [f, f * 1.5], 45), t + at, g - 9 - i * .4, send=-5, pan=(-.6, .5, .1, -.3, .7, -.5, .2)[i])
    D.put(clip('gong_warm_deep', .2, 5, 146.8 / 222.3, high=900, fi=.3, fo=1.5), t + .05, g - 10, send=-8)


def piece_lands(c):
    t, g, s = c['t'], gain(c), c['side']; body(t, g - 6, s); D.put(clip('bite_juicy_meat', 1.62, 2.2, .5, high=4200, drive=2, eq=[(280, 5)]), t, g - 4, send=-9, pan=s); D.put(clip(*BONE[2][:3], .55, high=5000, eq=[(320, 5)], norm=.02), t + .03, g - 9, send=-9, pan=s, hit=True)


def last_breath(c):
    """it breathes out over you, slow and warm, and is gone: only air, no voice"""
    t, g = c['t'], gain(c); D.put(clip('bear_grizzly_huff_close', 1.75, 2.62, [(0, .76), (1.25, .64)], low=190, high=5000, drive=1.5, eq=[(500, 3), (1300, 6)], fi=.18, fo=.6, wide=.7), t, g - 7, send=-9)
    D.put(clip('rock_breathing_like_dragon', 9.0, 10.5, [(0, 1.0), (1.2, .75)], low=280, high=3800, fi=.25, fo=.8, wide=.9), t + .02, g - 5, send=-9)


def ground_closes(c):
    t, g = c['t'], gain(c); D.put(clip('thunder_deep_monster_roll', 2, 3.2, 1.2, low=50, drive=3.5, eq=[(260, 4)], fi=.15, fo=.6), t - .1, g - 10, send=-12); D.put(clip('avalanche_denali_blocks', .1, .8, .7, high=3000, eq=[(280, 4)], fo=.3), t + .05, g - 9, send=-9)
    D.put(clip('gong_warm_deep', 0, 1.2, 146.8 / 222.3, high=1200, fo=.6), t + .05, g - 7, send=-6); D.put(drop(73.4, 36.7, 8, 4, .5), t + .05, g - 8)


# the large line of loud and soft over the whole film (seconds, dB): low and near, up to the roar, hold back while it shakes, up again to where it tears him in two, almost nothing, the jaws, almost nothing
RIDE = [(0, 1), (.4, 0), (1.1, -5), (1.2, -10.5), (1.60, -10.5), (1.69, -1.5), (1.80, -2.5), (1.88, -8), (1.94, -1.5), (2.06, -3), (2.14, -12), (2.83, -9), (2.9, 1), (4.1, 0), (4.3, 0), (4.5, 0), (4.62, -5), (5.12, -3), (5.2, 0), (5.45, 0), (5.6, -5), (5.86, -3), (5.9, 0), (6.1, -4), (6.9, -3), (6.95, 0), (7.2, -2), (7.42, -4), (7.46, 0),
        (7.7, -4), (8.5, -5), (8.6, -.6), (9.2, -1.2), (9.36, -2), (9.6, -5), (9.75, -11), (10.42, -12), (10.5, 0), (10.8, -.6), (11, -3), (11.6, -4), (11.9, -9), (12.3, -9), (12.40, -8), (12.45, -3), (12.65, -6), (12.8, -5), (14, -5)]

LIFT = [(0, 0), (2.88, 0), (2.91, 7), (4.0, 6.5), (4.12, 0), (14, 0)]  # the roar is the top of the film


def cook(sheet):
    for c in sheet['cues']: globals()[c['what']](c)
    return D.finish(push=-2.4, ride=RIDE, fade=(13.38, 13.98), lift=LIFT)


if __name__ == '__main__': K.run(cook)
