"""The sound of the arrival film of the Demon Castle, mixed to the cuts of the film itself: the times come out of web/sky/echo/arrival_shots.js. Two files, the first film and the short later one.
A drum that knocks twice before every cut and lands on it; under it one deep tone that climbs a step at every lord and comes home at the end. After the last picture the tail rings on into the music of the land.
Run: ULT_WORK=... ULT_LIB=... python3 demon.py     writes web/sky/assets/arrival/demon.mp3 and demon_short.mp3"""
from make import *
TAIL, TIT = 1.55, .42   # seconds after the last picture; the hit under the title, as its letters light up
shots = lambda: json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ LANDS }} from '{ROOT}/web/sky/echo/arrival_shots.js'; const f = l => l.map(s => [s.boss || (s.title ? 'title' : s.home ? 'home' : 'piece'), s.s]); console.log(JSON.stringify([f(LANDS.castle.first), f(LANDS.castle.later)]))"], capture_output=True, text=True, check=True).stdout)


def cuts(l):
    t, o = 0, []
    for n, s in l: o.append((n, round(t, 3), round(t + s, 3))); t += s
    return o


def bed(M, end):
    M.add('volcano_lava_gushing', 0, 6, 0, end + TAIL, -33, .8, fi=.3, fo=TAIL + .8, lo=45, hi=2600, wide=1.3, bus='bed'); M.add('fire_roaring_wide', 0, 3, 0, end + TAIL, -36, .7, fi=.4, fo=TAIL + .8, lo=120, hi=4500, wide=1.4, bus='bed')


def title(M, to):
    """out of the dark: the gate falls, the gong, and then the castle breathes in, and out"""
    M.add('gong_tamtam_huge', TIT, 1.2, TIT, .02, -27, .8, fi=.35, fo=.02, lo=60, hi=5000)
    M.drum(TIT, -9, 50, 1.4); M.hit('van_metal_door_boom', TIT, GONG['van_metal_door_boom'], 1.6, -17, .6, lo=45, hi=5000, valley=.5); M.hit('gong_bronze_dark', TIT, GONG['gong_bronze_dark'], 3., -19, .7, lo=50, hi=5000, heaven=.4); M.hit('chain_smash_church', TIT + .1, .1, 1.3, -21, .72, lo=120, hi=8000, pan=.3, valley=.5)
    for f, L, p in ((D / 2, -15, 0), (D * .75, -20, -.3), (D, -20, .3)): M.horn(TIT, to - TIT - .1, f, L, .05, .8, p)
    a = TIT + .75; M.add('rock_breathing_like_dragon', a + .5, GONG['rock_breathing_like_dragon'], .5, max(.5, to - a - .65), -17, .62, fi=.35, fo=.4, lo=60, hi=4500, sat=.3, valley=.5, wide=1.3)


def walk(M, t, L=-15, f=54, up=True):
    """the drum of the film: twice before the cut, softly, and then on it"""
    if up: M.drum(t - .3, L - 9, f * 1.2, .3); M.drum(t - .15, L - 6, f * 1.2, .3)
    M.drum(t, L, f, .9)


def home(M, t, end):
    """over the gate and down to you: the chain runs, everything opens into one wide chord, and a last soft step falls as you stand there"""
    walk(M, t, -15, 50); M.hit('chain_drop', t + .28, .02, .7, -21, .6, lo=150, hi=7000, pan=-.4, valley=.6); M.hit('chain_drop', t + .52, .02, .7, -23, .5, lo=150, hi=7000, pan=.4, valley=.6); M.add('whoosh_swipes', t + .3, GONG['whoosh_swipes'], .3, .8, -25, .4, fi=.2, fo=.6, lo=90, hi=3500, pan=[(0, .6), (1.1, -.6)])
    M.horn(t, end - t + .5, D / 2, -19, .06, 1.4); M.air(t + .25, end - t + TAIL - .35, [D * 2, D * 3, ST(D * 4, 2)], -22, .8, TAIL + .3); g = end - .35; M.drum(g, -19, 48, 1.1); M.horn(g, TAIL + .3, D, -24, .12, TAIL); M.hit('bowl_tibetan_long', g, .5, TAIL + .25, -20, 1.2, lo=80, hi=6000, fo=TAIL, heaven=.4)


def first(l):
    q = cuts(l); end = q[-1][2]; M = Piece(end + TAIL); at = {n: a for n, a, _ in q}; lava, bridge, towers = [a for n, a, _ in q if n == 'piece']; bed(M, end); title(M, lava)
    # lava low and fast; the bridge above the fire; up along the towers
    walk(M, lava); M.add('volcano_yasur_blast', lava + .12, GONG['volcano_yasur_blast'], .12, .95, -17, .8, fi=.02, fo=.4, lo=50, hi=6000, valley=.3); M.add('fire_start', lava + .3, GONG['fire_start'], .3, .7, -22, .6, fi=.15, fo=.4, lo=80, hi=5000, pan=[(0, -.7), (1, .7)])
    walk(M, bridge); M.hit('chain_smash_church', bridge + .05, .1, .95, -19, .85, lo=120, hi=8000, pan=-.35, valley=.6); M.hit('rock_rubble_slide', bridge + .35, GONG['rock_rubble_slide'], .6, -24, .7, lo=70, hi=5000, pan=.4, valley=.5)
    walk(M, towers); M.add('wind_organ_pipe_howl', towers + .55, 2, .55, .6, -13, (.9, 1.7), fi=.3, fo=.15, lo=120, hi=5000, wide=1.4, heaven=.4); M.add('wing_flaps_big_half_speed', towers + .25, 5.6, .15, .7, -18, 1.5, lo=70, hi=6000, pan=[(0, .7), (.8, -.7)])
    # the drone climbs a step with every lord
    B = [at[k] for k in ('knell', 'ozmarel', 'vhorrak', 'vesper')]; H = at['home']
    for a, b, f in ((lava, B[0], D / 2), (B[0], B[1], D / 2), (B[1], B[2], ST(D / 2, 1)), (B[2], B[3], ST(D / 2, 3)), (B[3], H, ST(D / 2, 6))): M.horn(a, b - a + .15, f, -21, .08, .2); M.air(a, b - a + .1, [f * 3, f * 4.02], -31, .1, .2)
    # KNELL, from the feet up: two iron steps, then the bell he is
    k = B[0]; walk(M, k); [M.hit('footfall_giant_metal', t, GONG['footfall_giant_metal'], .6, L, .75, lo=45, hi=6000, pan=p, valley=.4) for t, L, p in ((k, -11, -.3), (k + .48, -14, .2))]; M.hit('bell_great_church', k + .8, GONG['bell_great_church'], .9, -15, .6, lo=60, hi=7000, heaven=.4); M.add('bear_grizzly_growl_close', k + .95, 1.6, .3, .7, -21, .55, fi=.2, fo=.4, lo=60, hi=4000)
    # OZMAREL: a throat full of many voices, sparks at his hands
    k = B[1]; walk(M, k); M.add('voice_throat_singing', k + .45, GONG['voice_throat_singing'], .4, 1.05, -12, .8, fi=.1, fo=.3, lo=70, hi=6000, sat=.5, eq=((900, 6, .6),), valley=.5); M.add('voice_chant_layered', k + .7, 4.8, .5, .8, -16, .75, fi=.3, fo=.3, lo=80, hi=4000, back=False, pan=.4, valley=.6); M.snaps([k + .1, k + .16, k + .3, k + .72, k + .8, k + 1.1], -18, .2, .6, 7)
    # VHORRAK: the roar, right on his teeth
    k = B[2]; walk(M, k, -12); M.add('lion_roar_long', k + .35, 1.6, .33, 1.1, -10, .62, fi=.05, fo=.35, lo=50, hi=6500, sat=.6, eq=((900, 5, .6),), valley=.45); M.add('bear_grizzly_roar_fight', k + .45, 3.7, .35, .95, -15, .55, fi=.1, fo=.3, lo=50, hi=5000, pan=-.3); M.add('fire_roaring_wide', k + .4, 4, .4, 1., -19, .9, fi=.2, fo=.3, lo=80, hi=6000, wide=1.3)
    # VESPER: everything falls still. A blade, a cold bowl, one breath at your ear, two beats of a heart
    k = B[3]; M.drum(k, -20, 46, .8); M.hit('knife_unsheathe', k + .06, GONG['knife_unsheathe'], .9, -19, .75, lo=300, hi=9500, pan=.3, valley=.7); M.add('bowl_tibetan_long', k + .3, 1., .25, 1.3, -20, 1.5, fi=.2, fo=.4, lo=150, hi=6000, heaven=.5); M.add('rock_breathing_like_dragon', k + .8, GONG['rock_breathing_like_dragon'], .45, .55, -18, 1.5, fi=.3, fo=.25, lo=350, hi=7500, pan=-.45); [M.drum(k + t, L, 50, .35) for t, L in ((.55, -21), (.75, -23), (1.12, -20), (1.3, -21))]
    home(M, H, end); M.holes = [(t - .07, t, d, .04) for t, d in ((lava, -7), (bridge, -7), (towers, -7), (B[0], -16), (B[1], -12), (B[2], -10), (B[3], -16), (H, -6))]   # a held breath before every picture
    return M, dict(duck=[(TIT, -5, .5), (B[2], -4, .5)], fade=1., ride=[(0, 0), (lava, 0), (H, 0), (end, 0)]), q


def later(l):
    q = cuts(l); end = q[-1][2]; M = Piece(end + TAIL); bed(M, end); title(M, q[1][1]); home(M, q[1][1], end); return M, dict(duck=[(TIT, -5, .5)], fade=1.), q
if __name__ == '__main__':
    a, b = shots()
    for id, (M, how, q) in (('demon', first(a)), ('demon_short', later(b))): save(id, M.master(**how), {'film': [[n, t] for n, t, _ in q], 'end': q[-1][2], 'long': round(q[-1][2] + TAIL, 2)}, M.used, film=True)
