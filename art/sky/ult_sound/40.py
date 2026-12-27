"""40 BEAR HEART: the sound of the film. A heart; with every beat stars light up, each a small note of ice and bowl that climbs through D minor; they become a bear.
It falls like a star, one blink of silence, it lands. Two beasts look at each other, it breathes in, it roars: big and warm. One blow, three tears through ice. Then snow, a bow, and a D major chord.
How it is run: kit_beasts.py. The cue sheet gives the seconds; every `what` is a function here."""
import numpy as np
import kit_beasts as K
from kit_beasts import breath, clip, drop, ring, Desk, db

D = Desk(12.125, tail=3.0, dark=4200, seed=40, early=.024)
gain = lambda c: 20 * np.log10(c['loud'])
NOTE = {n + str(o): 440 * 2 ** ((k - 9) / 12 + o - 4) for o in range(1, 8) for k, n in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'])}
BOWL = 275.9


def bowl(note, long, **k): return clip('bowl_tibetan_long', .02, .02 + long * NOTE[note] / BOWL, NOTE[note] / BOWL, **({'fo': long * .7, 'fi': .003, 'wide': .5} | k))


def ice_note(note, long=1.6, soft=6500, fall=12):
    """one star: a crack of real ice makes a bowl sing, and rings through a body tuned to the same note; fall: dB it has lost at the end, so that the chords stay clean"""
    f = NOTE[note]; x = bowl(note, long, high=soft, shape=[(0, 0), (long, -fall)])
    y = ring(np.pad(clip('ice_crack_snap', .74, .80, 1.3, low=500, norm=.01, wide=0), ((0, 0), (0, int(long * .8 * K.SR)))), [f, 2 * f, 3 * f], 70, [1, .5, .2]); m = min(x.shape[1], y.shape[1]); x[:, :m] += .45 * y[:, :m]
    z = clip('ice_pond_cracking', 7.44, 7.52, 1.1, low=900, high=8000, norm=.01); x[:, :z.shape[1]] += .16 * z; return x


def body(t, g, side=0):
    D.put(drop(120, 36.7, 14, 3.4, 1.4), t, g + 1); D.put(clip('footfall_stomps_heavy', 6.15, 6.6, .75, drive=3, eq=[(230, 5)]), t, g, send=-14, pan=side * .5, hit=True)
    D.put(clip('van_gate_thump_deep', 2.0, 2.7, 1.1, low=60, drive=4, eq=[(260, 6)]), t, g - 1, pan=side * .5, hit=True)


def heart(c):
    """two real thumps, lub and dub, with a warm D under them"""
    for lag, k, r in ((0, 0, 1.05), (.17, -3.5, 1.25)):
        D.put(clip('van_gate_thump_deep', .06, .55, r, low=45, high=900, drive=4, eq=[(170, 4), (300, 4)], wide=.15), c['t'] + lag, gain(c) - 4 + k, send=-16, hit=True); D.put(drop(110, 73.4 * (1 if not lag else .84), 30, 12, .4, .5), c['t'] + lag, gain(c) - 6 + k)
        D.put(clip('footfall_stomps_heavy', 6.15, 6.5, r * .95, low=170, high=1500, drive=5, eq=[(340, 8)], wide=.2), c['t'] + lag, gain(c) - 9 + k, send=-14, hit=True)  # the part of it that a phone can play


def hush_of_snow(c):
    D.put(clip('wind_organ_pipe_howl', 44, 48, 110 / 232.3, high=700, fi=.6, fo=.8, wide=.8), 0, gain(c) - 12, bus='bed', send=-8)
    D.put(clip('waterfall_gastein_stereo', 24, 26, .6, low=300, high=1400, fi=.7, fo=1.5, wide=.9), 0, gain(c) - 26, bus='bed')


def night_valley(c):
    """wind over the snow on A and D, and a wind harp, four times too slow, that sings under the stars like a frozen lake"""
    t, g = c['t'], gain(c); D.put(clip('wind_organ_pipe_howl', 21, 25, 220 / 232.3, low=90, high=1600, fi=.4, fo=1.2, wide=.9), t - .05, g - 13, bus='bed', send=-6)
    D.put(clip('wind_organ_pipe_howl', 44, 47, 146.8 / 232.3, low=80, high=1200, fi=.5, fo=1.2, wide=.9), t - .05, g - 13, bus='bed', send=-6)
    swell = [(0, -8), (1.1, 0), (1.7, -8), (2.6, -5), (3.4, -10)]
    D.put(ring(clip('wind_harp_slow', 24, 25.7, .5, low=150, fi=.5, fo=1, shape=swell), [293.7, 440, 587.3, 880], 90, [1, .8, .6, .3]), t, g - 18, bus='bed', send=-3)
    D.put(clip('wind_harp_slow', 2.6, 4.1, 293.7 / 582, low=120, high=3000, fi=.4, fo=1, shape=swell), t, g - 17, bus='bed', send=-5)


def star(c):
    D.put(ice_note(c['note'], 1.0, fall=26), c['t'], gain(c) - 11, send=-8, pan=c['side'] * .8)


def becomes_bear(c):
    """the lines join and there is a body: the same notes far below, and a breath of snow"""
    t, g = c['t'], gain(c); D.put(clip('gong_warm_deep', 0, 4, 146.8 / 222.3, high=1500, fi=.02, fo=2.4), t, g - 7, send=-6)
    for n, k in (('D4', -13), ('A4', -17), ('D5', -20)): D.put(bowl(n, 1.8, high=4000, fi=.05), t + .05, g + k, send=-5, pan=(.3 if n == 'A4' else -.2))
    D.put(clip('ice_pond_cracking', 2.4, 4.2, 1.3, low=500, high=6000, fi=.3, fo=.4, wide=.9, norm=.02), t - .3, g - 17, send=-7); D.put(clip('rock_quarry_blows', .9, 1.9, .7, high=1800, fi=.2, fo=.5), t, g - 13, send=-8)


def bear_wakes(c):
    """a low warm growl: it turns its face to you"""
    t, g = c['t'], gain(c); D.put(clip('bear_grizzly_huff_close', 1.55, 2.7, [(0, .72), (.9, .86), (1.2, .8)], low=55, high=5000, drive=2, eq=[(300, 4), (800, 3)], fi=.12, fo=.3, wide=.5), t, g - 3, send=-10)
    D.put(clip('dog_growl_big_a', 2.75, 3.5, .7, low=60, drive=1.5, eq=[(300, 3)], fi=.2, fo=.3, wide=.6), t + .05, g - 9, send=-10)


def eyes(c):
    for i, n in enumerate(('A5', 'D6')): D.put(ice_note(n, 1.2), c['t'] + i * .06, gain(c) - 13, send=-1, pan=(-.3, .3)[i])


def falls_as_star(c):
    """it rears up and comes: everything rises, and stops one blink before the ground"""
    t, g, d = c['t'], gain(c), c['to'] - c['t']
    D.put(clip('bear_grizzly_growl_close', 1.5, 2.3, [(0, .8), (d, 1.35)], low=60, drive=2.5, eq=[(420, 5), (1200, 4)], fi=.05, fo=.05, shape=[(0, -4), (d, 0)])[:, :int(d * K.SR)], t, g - 4, send=-14)
    D.put(clip('thunder_reverse_swell', 12.35, 13.05, [(0, 1.1), (d, 1.6)], low=80, high=7000, fi=.15, fo=.02)[:, :int(d * K.SR)], t, g - 4)
    D.put(clip('bowl_tibetan_long', .5, 4, [(0, NOTE['D5'] / BOWL), (d, NOTE['D6'] / BOWL)], high=6000, back=True, fi=.2, fo=.02)[:, :int(d * K.SR)], t, g - 10, pan=[(0, -.4), (d, .1)])
    D.put(clip('wing_flaps_big_half_speed', 1.5, 2.4, [(0, 1), (d, 2)], low=150, high=6000, fi=.2, fo=.02), t, g - 8, pan=[(0, .5), (d, 0)]); D.dip(c['to'] + .01, 4.635, -30, .02, .015, all=True)


def lands(c):
    """weight, broken ice, snow that flies up, and a gong for something holy"""
    t, g = c['t'], gain(c); D.dip(t, t + .5, -10, .02, .4); body(t, g + 1)
    D.put(clip('thunder_close_wallshaker', .45, 3.2, .92, low=45, drive=2, eq=[(300, 4)], fo=2, wide=.7), t, g - 1, send=-9, hit=True); D.put(clip('ice_boom_hydrophone', 5.35, 6.6, .7, high=6000, drive=2, eq=[(300, 5)], fo=.6), t, g - 2, send=-8, hit=True)
    D.put(clip('ice_crack_snap', .72, 1.3, .55, high=6500, drive=2.5, eq=[(320, 5)], norm=.02), t + .02, g - 2, send=-9, pan=-.4, hit=True); D.put(clip('ice_crack_snap', .72, 1.1, .42, high=5000, drive=2.5, eq=[(260, 5)], norm=.02), t + .11, g - 4, send=-9, pan=.5, hit=True)
    D.put(clip('glacier_calving_deep', 14.3, 17, 1.3, low=60, drive=3, eq=[(280, 5)], fo=1.4), t + .05, g - 6, send=-10); D.put(clip('rock_quarry_blows', 4.14, 5.59, .68, high=2600, fo=.9), t + .06, g - 5.5, send=-9, pan=.3)
    D.put(clip('wave_crash_rocks_a', 5.6, 7.4, .8, low=400, high=6000, fi=.1, fo=1.6, wide=1), t + .08, g - 15, send=-10); D.put(clip('gong_warm_deep', 0, 5, 146.8 / 222.3, high=2200, fo=3.5), t, g - 6, send=-7)


def embers(c):
    """gold and ice that floats up again"""
    r = np.random.default_rng(41)
    for i, n in enumerate(('A6', 'F6', 'D6', 'A5', 'C6', 'F5')): D.put(ice_note(n, 1.0, 5000), c['t'] + .13 * i + r.uniform(0, .05), gain(c) - 15 - i * .8, send=-3, pan=r.uniform(-.8, .8))


def two_beasts(c):
    t, g = c['t'], gain(c); D.put(clip('wind_organ_pipe_howl', 46, 49, 146.8 / 232.3, low=80, high=900, fi=.3, fo=.4, wide=.9), t - .1, g - 14, bus='bed', send=-6)
    D.put(clip('alligator_bellow', 9.2, 10.2, .85, low=55, drive=2, eq=[(230, 3)], fi=.15, fo=.4), t, g - 9, pan=-.6, send=-10)  # the giant
    D.put(clip('bear_grizzly_growl_close', 6, 6.9, .8, low=60, drive=2, eq=[(300, 4)], fi=.15, fo=.3), t + .08, g - 8, pan=.6, send=-10)


def breath_in(c):
    """it fills its chest: the breath runs backwards, up into the blink of silence"""
    t, g, d = c['t'], gain(c), c['to'] - c['t']; D.put(clip('bear_grizzly_huff_close', 1.7, 2.6, [(0, 1.1), (d, 1.7)], low=120, high=6000, drive=1.5, eq=[(900, 5)], back=True, fi=.15, fo=.03, shape=[(0, -10), (d, 0)])[:, :int(d * K.SR)], t, g - 6, send=-14)
    D.put(clip('rock_breathing_like_dragon', 8.4, 10, [(0, 1.0), (d, 2.2)], low=350, high=4500, fi=.2, fo=.03, wide=.9)[:, :int(d * K.SR)], t, g - 11); D.dip(c['to'] + .01, 6.855, -32, .02, .015, all=True)


def bear_roar(c):
    """big and warm, call and answer: a lion alone in front, then a deeper one that opens around it. Only two voices, so that an ear says: a roar
    (the bear itself, laid under them, turned it into an engine; it is heard before and after)."""
    t, g = c['t'], gain(c); D.dip(t, t + 1.1, -40, .03, .5); E = [(170, -7), (520, 6), (1000, 7)]
    a = clip('lion_roar_long', 1.0, 2.2, [(0, .93), (.35, 1.01), (1.4, .8)], low=95, drive=2.6, eq=E, fi=.012, fo=.3, wide=.3, shape=[(0, -2), (.13, 0), (.28, -1), (.6, -9), (1.2, -18)])
    b = clip('lion_wild_roar_series', .06, .62, [(0, .72), (.4, .76), (1.2, .58)], low=80, drive=2.6, eq=E, fi=.06, fo=.3, wide=.6, shape=[(0, -6), (.25, 0), (.55, -.5), (.95, -6)])
    D.put(a, t, g + 1, send=-14, pan=-.1); D.put(breath(a), t, g - 12, send=-14); D.put(b, t + .25, g + 3, send=-11, pan=.1)


def raises_claw(c):
    t, g, d = c['t'], gain(c), c['to'] - c['t']; D.put(clip('dog_growl_big_b', 2.25, 2.7, [(0, 1.0), (d, 1.35)], low=70, drive=2, eq=[(700, 4)], fi=.02, fo=.04)[:, :int(d * K.SR)], t, g, send=-12)
    D.put(clip('wing_flaps_big_half_speed', 1.5, 2.6, [(0, 1), (d, 2.6)], low=120, high=6000, fi=.1, fo=.02)[:, :int(d * K.SR)], t, g - 4, pan=[(0, .6), (d, .2)]); D.dip(c['to'], 8.395, -26, .02, .01, all=True)


def three_tears(c):
    """one, two, three: ice that is torn, each a little lower and further to the left; the third is the heaviest"""
    t, g = c['t'], gain(c); D.dip(t, t + .6, -12, .02, .3); body(t, g - 4, .5); body(t + .15, g - 1, -.3)
    for i, (r, p) in enumerate(((1.0, .7), (.84, .0), (.66, -.7))):
        at = t + i * .075; k = g - 1 + i * .8
        D.put(clip('ice_crack_snap', .72, 1.2, r * .72, low=70, high=7000, drive=2.5, eq=[(340, 5)], norm=.02), at, k - 1, send=-9, pan=p, hit=True); D.put(clip('thunder_tearing_sky', .3, 1.6, r * 1.35, low=100, high=5500, drive=1.6, eq=[(400, 4)], fi=.003, fo=.6, wide=.6), at, k - 7, send=-10, pan=[(0, p), (.5, p - .8)])
        D.put(clip('ice_boom_hydrophone', 5.36, 6.0, r * .85, high=6000, drive=2, eq=[(300, 5)], fo=.3), at, k - 4, send=-9, pan=p, hit=True); D.put(clip('horn_clash_bighorn', .1, .5, r * .9, low=120, high=5000, drive=1.5, norm=.02), at, k - 8, send=-10, pan=p, hit=True)
        D.put(bowl(('D5', 'A4', 'D4')[i], 1.6, high=4500), at + .01, k - 14, send=-4, pan=p)
    D.put(clip('thunder_rip_and_fall', .35, 2.4, 1, low=50, drive=1.8, eq=[(300, 3)], fo=1.6, wide=.8), t + .13, g - 8, send=-9, hit=True)
    D.put(clip('ice_pond_cracking', 4.45, 5.3, .75, low=250, high=8000, drive=1.5, fo=.4, wide=1, norm=.02), t + .02, g - 5, send=-7, hit=True)  # the pond that breaks from side to side
    D.put(ring(clip('ice_pond_cracking', 4.4, 5.4, .8, low=200, fo=.4), [293.7, 587.3, 698.5, 880, 1174.7], 110, [1, .9, .6, .6, .4]), t, g - 9, send=-5)  # and rings on


def shards(c):
    r = np.random.default_rng(42)
    for i in range(9): D.put(ice_note(('D6', 'A5', 'F6', 'A6', 'D6', 'F5', 'A5', 'D6', 'F6')[i], .7, 6000), c['t'] + .045 * i + r.uniform(0, .02), gain(c) - 16 - .5 * i, send=-2, pan=r.uniform(-.9, .9))
    D.put(clip('ice_pond_cracking', 3, 4.6, 1.6, low=600, high=7000, fi=.05, fo=.6, wide=1, norm=.02), c['t'] - .1, gain(c) - 14, send=-8)


def white(c): D.put(clip('thunder_reverse_swell', 12.5, 13.1, 1.7, low=100, high=6000, fi=.2, fo=.01), c['t'] - .29, gain(c) - 6)


def ground_torn(c):
    t, g = c['t'], gain(c); D.dip(t, t + .4, -8, .02, .4); body(t, g + 1); D.put(clip('boom_dam_blast', .9, 3.2, .85, low=50, drive=1.8, eq=[(280, 4)], fo=1.6, wide=.6), t, g - 1, send=-9, hit=True)
    D.put(clip('ice_crack_snap', .72, 1.3, .48, high=5500, drive=2.5, eq=[(300, 5)], norm=.02), t + .01, g - 2, send=-8, pan=.3, hit=True); D.put(clip('glacier_calving_deep', 7.2, 9.6, 1.2, low=60, drive=3.5, eq=[(280, 5)], fo=1.2), t, g - 6, send=-9, pan=-.3)
    D.put(clip('rock_quarry_blows', .38, 1.98, .75, high=2600, eq=[(300, 4)], fo=1), t + .1, g - 5, send=-9, pan=.4); D.put(clip('gong_bronze_dark', 0, 4, 220 / 302.9, low=60, high=2200, fo=3), t, g - 9, send=-7)


def bows(c):
    """quiet; the picture is wide and white. The chord turns to major."""
    t, g = c['t'], gain(c); D.put(clip('wind_organ_pipe_howl', 44, 47.5, 146.8 / 232.3, low=80, high=900, fi=.5, fo=1, wide=.9), t - .2, g - 14, bus='bed', send=-6)
    D.put(clip('gong_warm_deep', .1, 4, 146.8 / 222.3, high=900, fi=.15, fo=2), t, g - 9, send=-6)


def warm_breath(c):
    D.put(clip('bear_grizzly_huff_close', 1.95, 2.8, [(0, .9), (.9, .72)], low=70, high=2600, drive=1.6, eq=[(300, 5)], fi=.2, fo=.4, wide=.5), c['t'], gain(c) - 5, send=-9)


def goes_home(c):
    """it turns back into stars that fly into your heart: up through D major, and the last note stays"""
    t, g = c['t'], gain(c)
    for i, n in enumerate(('D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D6')): D.put(ice_note(n, 1.6, 5500), t + .02 + i * .075, g - 16 - (i > 4) * 3, send=0, pan=(-.8 + i * .13) * (-1) ** i)
    for n, k in (('D3', -13), ('A3', -14), ('D4', -15), ('F#4', -16)): D.put(bowl(n, 1.5 if n != 'D3' else 1.4, high=3500, fi=.25, fo=.7), t + .02, g + k, send=-5, pan={'D3': 0, 'A3': -.3, 'D4': .3, 'F#4': .1}[n])


# the large line of loud and soft over the whole film (seconds, dB)
RIDE = [(0, 0), (1.3, 0), (1.5, -2), (3.05, -2.5), (3.6, -2), (4.02, -1), (4.55, 0), (4.65, -2.5), (5.4, -3), (5.8, -5), (6.8, -4), (6.86, 1), (7.9, .5), (8.1, -1), (8.4, -3.5), (8.6, -3.5), (9.6, -2.5), (10.1, 0), (12.2, 0)]

LIFT = [(0, 0), (6.84, 0), (6.87, 6.8), (7.9, 6.3), (8.05, 0), (12.2, 0)]  # the roar is the top of the film


def cook(sheet):
    for c in sheet['cues']: globals()[c['what']](c)
    return D.finish(push=-2.4, ride=RIDE, fade=(11.45, 12.1), lift=LIFT)


if __name__ == '__main__': K.run(cook)
