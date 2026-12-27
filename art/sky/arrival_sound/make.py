"""The sound of the arrival film of every land: one short piece each. Real recordings (public domain and CC0) with instruments of our own (tones worked out here). No melody: chords, breaths and blows.
Every piece is two pieces in one. The first 4.5 s are whole by themselves (a swell, the hit under the title, two pieces of the place, a soft landing, nearly still at 4.5): that is the short film.
Who goes on hears a breath for every boss (or a sound for every piece of the place, where no boss lives) and a second, longer landing.
Run: ULT_WORK=... ULT_LIB=... python3 make.py [land ...]     writes web/sky/assets/arrival/<land>.mp3 and cues.json. The tools: ../ult_sound/storm_kit.py"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../ult_sound'))
from nature_kit import *
AT = ROOT + '/web/sky/assets/arrival'; TITLE, FIRST, SECOND, HOME, CUT = 1.1, 1.95, 2.7, 3.5, 4.5   # the same for every land
D, F_, A = 73.42, 87.31, 110.; ST = lambda f, n: f * 2 ** (n / 12)


class Piece(Film):
    def __init__(s, long): super().__init__(long); s.used = set()
    def add(s, name, *a, **k): s.used.add(name); return super().add(name, *a, **k)
    # ---- our own instruments
    def horn(s, t, long, f, L, fi=.18, fo=.6, pan=0., **k): s.tone(t, long, f, L, fi, fo, 1., ((1, 1), (2, .8), (3, .62), (4, .4), (5, .26), (6, .15), (7, .08)), .5, 0., None, 1.6, pan, heaven=.5, **k)
    def air(s, t, long, chord, L, fi=.7, fo=1., **k):
        for i, f in enumerate(chord): s.tone(t, long, f, L - 1.5 * i, fi, fo, 1., ((1, 1), (2, .3), (3, .12)), 1.1 + .2 * i, 0., None, 0., (-.35, .35, 0, -.2, .2)[i % 5], heaven=.6, **k)
    def ring(s, t, f, L, long=2.4, pan=0., **k):   # a bell: every overtone dies in its own time
        n = int(long * SR); u = np.arange(n) / SR; y = sum(a * np.sin(2 * np.pi * f * h * u + h) * np.exp(-u * q) for h, a, q in ((.5, .35, 1.2), (1, 1, 1.7), (2.01, .5, 2.8), (2.74, .22, 4.5), (4.1, .16, 7), (5.4, .1, 11)))
        y *= np.minimum(1, u / .003) * np.clip((long - u) / .4, 0, 1); p = (pan + 1) * np.pi / 4; y = np.stack([y * np.cos(p), y * np.sin(p)], 1) * 2 ** .5; s.put(y * db(L) / loud(y), t, **{'heaven': .5, **k})
    def pluck(s, t, f, L, pan=0.): s.tone(t, 1.5, f, L, .004, .5, 1., ((1, 1), (2, .45), (3, .22), (4, .1), (5, .05)), .4, 3.2, None, 0., pan, heaven=.5)
    def harp(s, t, notes, L, step=.07):
        for i, f in enumerate(notes): s.pluck(t + i * step, f, L - .5 * i, -.5 + i / max(1, len(notes) - 1))
    def drum(s, t, L, f=58, long=.8): s.drop(t, f * 2.1, f, L, long, 16, .3, 1.8, valley=.35); s.hit('footfall_stomps_heavy', t, STOMP, .5, L - 5, .9, lo=60, hi=3200, valley=.4)
    # ---- a boss: its loudest moment lies .15 s after the picture comes; a small drum on the picture itself
    def boss(s, t, name, on, L=-19, sp=1., pre=.32, post=.95, pan=0., drum=-24, **k):
        if drum: s.drum(t, drum)
        s.add(name, t + .15, on, pre, post, L, sp, **{**dict(fi=.12, fo=.6, lo=70, hi=7500, valley=.45, pan=pan), **k})
    def road(s, a, b, chord, L=-25):   # what carries you from one to the next: without it the gaps are holes. It swells slowly towards the landing
        n = max(1, len(chord)); s.tone(a, b - a + .5, chord[0], L, .6, .7, 1., ((1, 1), (2, .6), (3, .4), (4, .22), (5, .12)), .7, 0., [(0, -3), (b - a, 1)], 1.2, heaven=.4)
        for i, f in enumerate(chord[1:]): s.tone(a, b - a + .4, f, L - 3 - i, .9, .6, 1., ((1, 1), (2, .4), (3, .15)), 1.2, 0., [(0, -4), (b - a, 1)], 0., (-.4, .4, 0)[i % 3], heaven=.6)
    def end(s, rest=-14):   # the breath at 4.5 s: nearly still, so that a cut there is no cut
        return [(0, -1), (TITLE + .5, -1), (FIRST - .1, -1), (HOME + .25, -1), (CUT - .12, rest), (CUT + .06, rest), (CUT + .42, 0)]
STOMP = None


def save(id, x, cues, used, I=-16., top=-1.65):
    os.makedirs(AT, exist_ok=True); os.makedirs(WORK, exist_ok=True); wav, mp3 = f'{WORK}/a_{id}.wav', f'{AT}/{id}.mp3'; g, ceil = 0., top - .3; rate = next(r for r in (96, 80, 72, 64) if len(x) / SR * r * 125 < 147000 or r == 64)
    for _ in range(10):
        sf.write(wav, limit(x * db(g), db(ceil)), SR, 'PCM_24')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', *(['-abr', '1'] if rate == 72 else []), '-b:a', f'{rate}k', '-joint_stereo', '1', '-map_metadata', '-1', '-id3v2_version', '0', mp3], check=True)
        a = lufs(mp3); d = I - a['I']; over = a['peak'] - top
        if abs(d) < .2 and over <= 0: break
        g += d * .9
        if over > 0: ceil -= over + .08
    os.remove(wav); short = lufs(mp3, f'atrim=0:{CUT},'); m = 10 * np.log10((clip_of(mp3) ** 2).mean(1) + 1e-12); w = lambda a, b: 10 * np.log10((10 ** (m[int(a * SR):int(b * SR)] / 10)).mean())
    size = os.path.getsize(mp3); print(f'{id}: {len(x) / SR:.1f} s, {rate} kb/s, {size} bytes, {a["I"]:.1f} LUFS, top {a["peak"]:.1f} dB; the short one {short["I"]:.1f} LUFS; title {w(TITLE, TITLE + .3):.0f} dB, at the cut {w(CUT - .05, CUT):.0f} dB')
    assert size <= 150000, size; f = AT + '/cues.json'; j = json.load(open(f)) if os.path.exists(f) else {}
    j[id] = {'long': round(len(x) / SR, 2), 'short': CUT, 'title': TITLE, 'pieces': [FIRST, SECOND], 'home': HOME, **cues}; json.dump(j, open(f, 'w'), indent=1, ensure_ascii=False); u = os.path.join(WORK, 'used.json'); q = json.load(open(u)) if os.path.exists(u) else {}; q[id] = sorted(used); json.dump(q, open(u, 'w'), indent=1)
def clip_of(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)


def demon():
    """THE DEMON CASTLE: lava under everything, chains, a drum that walks, one deep horn"""
    M = Piece(14.6); B = [4.95, 6.6, 8.25, 9.95]; H = 11.9
    M.add('volcano_lava_gushing', 0, 6, 0, 14.6, -31, .8, fi=.8, fo=1.6, lo=45, hi=2600, wide=1.3, bus='bed'); M.add('fire_roaring_wide', 0, 3, 0, 14.6, -37, .7, fi=1, fo=1.6, lo=120, hi=4000, wide=1.4, bus='bed')
    M.add('gong_tamtam_huge', TITLE, 1.2, TITLE, .02, -25, .8, back=False, fi=.9, fo=.02, lo=60, hi=5000); M.horn(.15, 1.25, D / 2, -24, .8, .25)
    M.hit('chain_smash_church', TITLE, .1, 1.3, -20, .72, lo=120, hi=7000, pan=.25, valley=.5); M.drum(TITLE, -11, 52, 1.2); M.hit('gong_bronze_dark', TITLE, GONG['gong_bronze_dark'], 3., -21, .7, lo=50, hi=4500, heaven=.4); M.horn(TITLE, 2.6, D / 2, -17, .05, 1.4); M.horn(TITLE + .04, 2.4, D * .75, -22, .08, 1.3, -.3)
    M.hit('chain_drop', FIRST, .02, .7, -18, .6, lo=150, hi=7000, pan=-.5, valley=.6); M.drum(FIRST, -16); M.hit('chain_drop', SECOND, .02, .7, -19, .5, lo=150, hi=7000, pan=.5, valley=.6); M.drum(SECOND, -15)
    M.drum(HOME, -20, 50); M.horn(HOME, 1.2, D / 2, -22, .1, .8)
    M.hit('bell_great_church', B[0], GONG['bell_great_church'], 1.6, -20, .55, lo=60, hi=5000, pan=-.3, valley=.4); M.boss(B[0], 'bear_grizzly_growl_close', 1.6, -21, .55, pan=-.3)
    M.hit('elec_spark_chamber_snaps', B[1], sparks()[3], .25, -25, .5, lo=200, hi=5000, pan=.35); M.boss(B[1], 'voice_deep_drone', 1.2, -16, .85, pan=.35, post=1.1, sat=.4, eq=((800, 7, .6),))
    M.boss(B[2], 'bear_grizzly_roar_fight', 3.7, -17, .68, pan=-.25, drum=-17, sat=.3); M.boss(B[3], 'voice_chant_layered', 4.8, -18, .75, pan=.2, post=1.4, hi=4200); M.add('knife_unsheathe', B[3] + .1, .3, .2, .7, -26, .8, pan=.5, lo=400, hi=9000, valley=.5)
    M.horn(B[3] + 1.1, H - B[3] - 1.05, D / 2, -23, .7, .1); M.hit('chain_smash_church', H, .1, 1.2, -25, .6, lo=120, hi=5000, valley=.5); M.drum(H, -14, 50, 1.2); M.horn(H, 2.5, D / 2, -20, .08, 1.7); M.air(H, 2.6, [D * 2, D * 3], -30, .3, 1.6)
    M.road(4.7, H, [D, D * 1.5, ST(D * 2, 1)], -26)
    return M, dict(duck=[(TITLE, -6, .5), (B[2], -4, .4)]), {'bosses': dict(zip(('knell', 'ozmarel', 'vhorrak', 'vesper'), B)), 'home2': H}


def castle():
    """THE CASTLE: horns over a wide yard, a bell, banners; two knights and the dragon"""
    M = Piece(13.4); B = [4.95, 6.7, 8.5]; H = 10.8; c = [D * 2, D * 3, D * 4, ST(D * 4, 4)]
    M.add('wind_wires_howl_gust', 0, 3, 0, 13.4, -39, .8, fi=1, fo=1.5, lo=150, hi=2500, bus='bed'); M.air(0, 1.5, c[:3], -29, 1., .4); M.horn(.2, 1.1, D * 1.5, -24, .8, .2, -.3)
    M.drum(TITLE, -14, 56, 1.); M.hit('bell_great_church', TITLE, GONG['bell_great_church'], 3.2, -21, 1., lo=90, hi=7000, heaven=.4); [M.horn(TITLE, 2.2, f, L, .05, 1.2, p) for f, L, p in ((D, -19, 0), (D * 1.5, -21, -.4), (D * 2, -21, .4), (ST(D * 2, 4), -24, .1))]
    M.add('wing_flaps_big_half_speed', FIRST, 5.6, .1, .7, -23, 1.6, pan=-.5, lo=90, hi=5000); M.ring(FIRST, D * 8, -25, pan=-.4); M.ring(SECOND, D * 6, -25, pan=.4); M.drum(SECOND, -20); M.harp(HOME, c, -26); M.air(HOME, 1.2, c[:3], -28, .1, .8)
    for t, w, p in ((B[0], 'sword_draw', -.35), (B[1], 'sword_clash_ring', .35)): M.hit(w, t, GONG[w], 1.1, -20, .9, lo=200, hi=9000, pan=p, valley=.4); M.drum(t, -18); M.horn(t, 1.3, D * (1.5 if p < 0 else 2), -23, .06, .8, p)
    M.boss(B[2], 'lion_roar_long', 1.6, -14, .7, post=1.6, sat=.6, eq=((900, 6, .6),), drum=-15, pre=.4); M.add('fire_roaring_wide', B[2] + .4, 4, .5, 1.2, -25, .8, fi=.4, fo=.8, lo=80, hi=5000)
    M.air(H - .9, 1., c[:2], -29, .8, .1); M.drum(H, -19, 56); [M.horn(H, 2.4, f, L, .1, 1.7, p) for f, L, p in ((D, -23, 0), (D * 1.5, -25, -.4), (ST(D * 2, 4), -27, .4))]; M.harp(H, [*c, D * 6], -25); M.air(H, 2.5, c[:3], -28, .1, 1.7)
    M.road(4.7, H, [D, D * 1.5, D * 3])
    return M, dict(duck=[(TITLE, -4, .4)]), {'bosses': dict(zip(('cs_hall', 'cs_throne', 'cs_dragon'), B)), 'home2': H}


def haunt():
    """THE HAUNTED HOUSE: an organ of wind, a clock bell, glass and silver; more mischief than fear"""
    M = Piece(12.); G = 98.; B = [4.95]; P = [6.6, 8.]; H = 9.6; c = [G * 2, ST(G * 2, 3), ST(G * 2, 6), ST(G * 2, 9)]
    M.add('wind_organ_pipe_howl', 0, 2, 0, 12., -33, .8, fi=.9, fo=1.6, lo=120, hi=2600, wide=1.3, bus='bed'); M.air(0, 1.35, c[:3], -28, 1., .2); M.add('thunder_reverse_swell', TITLE, 3, 1., .02, -26, 1., fi=.6, fo=.02, lo=70, hi=4000)
    M.hit('thunder_close_wallshaker', TITLE, GONG['thunder_close_wallshaker'], 1.8, -19, .9, lo=60, hi=5000, valley=.4); M.drum(TITLE, -15, 55, 1.); M.air(TITLE, 2., c, -23, .02, 1.3); M.ring(TITLE, G * 4, -21, 3.)
    M.hit('wood_dry_branch_break', FIRST, 1., .5, -21, .6, lo=120, hi=5000, pan=-.5, valley=.5); M.add('wolf_howl_clean_pair', SECOND, GONG['wolf_howl_clean_pair'], .4, 1., -24, .8, fi=.3, fo=.7, lo=200, hi=4000, pan=.5, valley=.8)
    M.ring(HOME, G * 4, -23, 1.4); M.ring(HOME + .02, G * 6, -29, 1.2, .3); M.hit('glass_clink', B[0], GONG['glass_clink'], .8, -20, .8, lo=300, hi=9000, valley=.4); M.boss(B[0], 'bowl_tibetan_long', 1., -20, 1.3, post=1.5, drum=-24, lo=150); M.hit('glass_clink', B[0] + .34, GONG['glass_clink'], .7, -25, 1., lo=300, hi=9000, pan=.4, valley=.4)
    M.add('voice_throat_singing', P[0] + .3, GONG['voice_throat_singing'], .5, 1., -23, 1.5, fi=.4, fo=.7, lo=250, hi=3500, pan=-.45, valley=.8, wob=(5, .5)); M.add('wind_wires_howl_gust', P[1] + .3, 4, .6, 1., -23, 1.4, fi=.5, fo=.8, lo=300, hi=4500, pan=[(0, -.7), (1.6, .7)], valley=.6); M.ring(P[1], ST(G * 4, 6), -27, 1.6, .4)
    M.air(H, 2.3, [G, G * 1.5, G * 2], -26, .15, 1.6); M.ring(H, G * 2, -22, 2.3); M.harp(H + .05, [G * 2, G * 3, G * 4], -27, .12)
    M.road(4.7, H, [G, ST(G, 6), ST(G * 2, 3)], -26)
    return M, dict(duck=[(TITLE, -5, .4)]), {'bosses': {'haunt_butler': B[0]}, 'pieces2': P, 'home2': H}


def fair():
    """THE FAIR: a steam organ that breathes in, bells, a drum with a skip; a ride goes by and embers go up"""
    M = Piece(12.); P = [4.95, 6.45, 7.95]; H = 9.6; c = [F_ * 2, ST(F_ * 2, 4), F_ * 3, F_ * 4, ST(F_ * 4, 4), F_ * 6]; pipe = ((1, 1), (2, .5), (3, .1), (4, .3), (8, .1))
    organ = lambda t, long, L, fi=.03, fo=.3, n=4: [M.tone(t, long, f, L - i, fi, fo, 1., pipe, 1.6, 0., None, 0., (-.3, .3, -.1, .1)[i], heaven=.3) for i, f in enumerate(c[:n])]
    M.add('elec_sparkler_embers', 0, 1, 0, 12., -40, 1., fi=1, fo=1.5, lo=500, hi=8000, bus='bed'); organ(.05, 1.05, -26, .9, .06); M.harp(.55, c, -27, .09); M.add('van_hiss_steam_burst', TITLE - .2, .4, .5, .25, -29, 1., fi=.3, fo=.1, lo=500, hi=8000)
    M.drum(TITLE, -15, 62, .7); organ(TITLE, 1.1, -21, .01, .5); [M.ring(TITLE + i * .015, f, -22 - i, 2.6, (-.4, .4, 0)[i]) for i, f in enumerate((F_ * 8, F_ * 12, ST(F_ * 8, 4)))]
    M.harp(FIRST, c[2:], -22); M.drum(FIRST, -19, 70, .4); M.harp(SECOND, c[:1:-1], -22); M.drum(SECOND, -18, 70, .4); M.drum(SECOND + .25, -23, 78, .3); organ(HOME, .8, -26, .05, .6); M.ring(HOME, F_ * 8, -23, 1.3)
    M.add('whoosh_swipes', P[0] + .2, GONG['whoosh_swipes'], .5, .6, -21, .5, fi=.2, fo=.4, lo=150, hi=6000, pan=[(0, -.9), (1.1, .9)]); M.drum(P[0], -20, 66, .5); organ(P[0], .5, -26, .02, .3); M.add('horn_steamship_blasts', P[1] + .1, 1.2, .3, .7, -23, 2., fi=.05, fo=.3, lo=250, hi=6000, valley=.4); M.drum(P[1], -20, 66, .5); M.harp(P[1] + .35, c[1:], -26)
    M.add('fire_start', P[2] + .1, GONG['fire_start'], .1, .9, -24, 1.3, fo=.6, lo=200, hi=7000, pan=.3); M.drum(P[2], -20, 66, .5); [M.ring(P[2] + .3 + i * .11, F_ * h, -27, 1.4, p) for i, (h, p) in enumerate(((8, -.5), (10.08, .4), (12, -.1), (16, .5)))]
    M.drum(H, -19, 62, .7); organ(H, 2., -25, .06, 1.5); M.harp(H, c, -24, .08); M.ring(H, F_ * 4, -23, 2.3)
    M.road(4.7, H, [F_, F_ * 2, F_ * 3], -26)
    return M, dict(duck=[(TITLE, -3, .4)]), {'bosses': {}, 'pieces2': P, 'home2': H}


def peak():
    """LONELY PEAK: thin wind, one long tube of wood, a great gong; seven giants, each in its own voice"""
    M = Piece(16.); E_ = 82.41; B = [4.9 + i * 1.22 for i in range(7)]; H = 13.6
    M.add('wind_wires_howl_gust', 0, 1, 0, 16., -33, .75, fi=.8, fo=1.8, lo=130, hi=3000, wide=1.3, bus='bed'); M.add('horn_didgeridoo_long', TITLE, 4., TITLE, .3, -23, .9, fi=.9, fo=.3, lo=50, hi=3000); M.air(.2, 1.2, [E_ * 2, E_ * 3], -29, .9, .2)
    M.hit('gong_tamtam_huge', TITLE, GONG['gong_tamtam_huge'], 3.4, -17, .85, lo=45, hi=6000, heaven=.4); M.drum(TITLE, -12, 50, 1.2); M.horn(TITLE, 2.3, E_ / 2, -20, .06, 1.3); M.horn(TITLE, 2.2, E_ * .75, -24, .08, 1.2, .3)
    M.hit('rock_rubble_slide', FIRST, GONG['rock_rubble_slide'], .8, -22, .8, lo=80, hi=5000, pan=-.5, valley=.6); M.drum(FIRST, -17); M.hit('ice_crack_snap', SECOND, GONG['ice_crack_snap'], .7, -21, .7, lo=150, hi=7000, pan=.5, valley=.6); M.drum(SECOND, -17); M.add('bowl_tibetan_long', HOME, 1., .05, 1.3, -22, 1., fo=.8, lo=100, hi=5000, heaven=.4); M.drum(HOME, -24)
    for t, (n, on, L, sp, p, k) in zip(B, (('dog_growl_big_a', 2.8, -17, .72, -.4, dict(sat=.5, eq=((900, 7, .6),))), ('bone_crack_short', .1, -19, .45, .4, dict(pre=.05, post=.9)), ('whale_humpback_song_b', 1.8, -16, .8, -.3, dict(pre=.5, post=1.1)), ('thunder_strike_wide_tail', GONG['thunder_strike_wide_tail'], -18, 1., .1, dict(pre=.1, post=1.1)), ('voice_deep_drone', 1.2, -17, .75, -.15, dict(sat=.4, eq=((800, 8, .6),))), ('rock_breathing_like_dragon', GONG['rock_breathing_like_dragon'], -19, 1.2, .35, {}), ('bison_bellow_c', 1.3, -14, .66, 0, dict(sat=.6, post=1.2, eq=((900, 7, .6),))))): M.boss(t, n, on, L, sp, pan=p, drum=-18, **k)
    M.add('ice_slow_crack', B[1] + .3, GONG['ice_slow_crack'], .2, .7, -24, 1.4, pan=.5, lo=300, hi=7000); M.add('wing_beats_raven', B[3] + .3, 1.6, .3, .5, -23, .45, pan=[(0, -.6), (.8, .6)], lo=90, hi=4000)
    M.horn(H, 2.2, E_ / 2, -22, .1, 1.7); M.drum(H, -17, 50, 1.); M.air(H, 2.3, [E_ * 2, E_ * 3, E_ * 4], -28, .2, 1.7); M.add('bowl_tibetan_long', H, 1., .05, 2.3, -23, 1., fo=1.7, lo=100, hi=5000, heaven=.4)
    M.road(4.7, H, [E_, E_ * 1.5, E_ * 3], -25)
    return M, dict(duck=[(TITLE, -6, .5)]), {'bosses': dict(zip(('nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'empress', 'ashyoke'), [round(b, 2) for b in B])), 'home2': H}


def park():
    """DISNEY PARK: harp and bells, water in the garden, wings; everything opens"""
    M = Piece(12.); C = 130.81; P = [4.95, 6.45, 7.95]; H = 9.6; c = [C, C * 1.5, C * 2, ST(C * 2, 4), C * 3, ST(C * 2, 9), C * 4]
    M.add('river_rapids_close', 0, 3, 0, 12., -40, 1.2, fi=1, fo=1.5, lo=400, hi=7000, bus='bed'); M.air(0, 1.4, c[:4], -28, 1., .2); M.harp(.35, c, -25, .1); M.add('chimes_raw', .7, .0, .02, 1.2, -30, 1.1, lo=700, hi=10000)
    M.drum(TITLE, -18, 60, .9); M.air(TITLE, 2.1, c[:5], -21, .04, 1.2); [M.horn(TITLE, 1.9, f, -25, .08, 1.1, p) for f, p in ((C, -.3), (C * 1.5, .3))]; [M.ring(TITLE + i * .02, f, -22 - i, 2.8, p) for i, (f, p) in enumerate(((C * 8, 0), (C * 6, -.4), (ST(C * 8, 4), .4)))]
    M.harp(FIRST, c[2:], -21); M.harp(SECOND, c[:1:-1], -21); M.ring(HOME, C * 8, -24, 1.3); M.air(HOME, 1.1, c[:3], -27, .1, .8)
    M.add('splash_drops', P[0] + .05, .6, .02, .5, -24, .9, lo=250, hi=8000, pan=-.3, valley=.4); M.harp(P[0], [C * 2, C * 3, C * 4, C * 6], -23); M.air(P[0], 1.4, [C, C * 1.5, ST(C * 2, 9)], -27, .2, .8); M.add('wing_beats_raven', P[1] + .2, 1.6, .5, .7, -26, 1.3, fi=.1, fo=.4, lo=250, hi=7000, pan=[(0, -.7), (1.2, .7)]); M.harp(P[1], [ST(C * 2, 5), ST(C * 2, 9), C * 4, ST(C * 4, 5)], -23); M.air(P[1], 1.4, [ST(C, 5), C * 2, ST(C * 2, 9)], -27, .2, .8)
    M.add('chimes_raw', P[2], .0, .02, 1.4, -26, 1., lo=600, hi=10000, pan=.3); M.air(P[2], 1.8, [ST(C, 7), ST(C, 11), ST(C, 14)], -26, .2, .5); M.harp(P[2], [C * 1.5, ST(C * 2, -1), ST(C * 2, 2), C * 3], -23)
    M.drum(H, -22, 60, .8); M.air(H, 2.3, c[:4], -24, .1, 1.7); M.harp(H, c, -23, .09); M.ring(H, C * 4, -23, 2.3)
    M.road(4.7, H, [C, C * 1.5, C * 3], -27)
    return M, dict(duck=[]), {'bosses': {}, 'pieces2': P, 'home2': H}


def bellwater():
    """BELLWATER: water that never stops and the bells in it; a toad, a plough of an ox, a stag that rings"""
    M = Piece(13.4); B = [4.95, 6.7, 8.5]; H = 10.8; c = [A * 2, A * 3, ST(A * 4, 2), A * 4]
    M.add('waterfall_gastein_stereo', 0, 5, 0, 13.4, -35, .9, fi=.9, fo=1.6, lo=200, hi=6000, wide=1.2, bus='bed'); M.air(0, 1.4, c[:3], -28, 1., .2); M.add('bowl_tibetan_long', TITLE, 1., 1., .1, -27, 1., fi=.9, fo=.1, lo=100, hi=5000)
    M.hit('bell_temple_ring', TITLE, 1.5, 2.6, -18, .8, lo=90, hi=8000, heaven=.4); M.drum(TITLE, -16, 55, 1.); M.ring(TITLE, A * 4, -20, 3.); M.ring(TITLE + .02, A * 6, -24, 2.6, .4); M.horn(TITLE, 2., A, -25, .1, 1.1)
    M.add('splash_drops', FIRST + .03, .6, .02, .5, -20, .7, lo=200, hi=8000, pan=-.4, valley=.5); M.ring(FIRST, A * 8, -25, 1.6, -.5); M.ring(SECOND, ST(A * 4, 2), -23, 1.6, .5); M.ring(HOME, A * 4, -23, 1.4); M.air(HOME, 1.1, c[:2], -28, .1, .8)
    M.boss(B[0], 'sea_lion_bull', .1, -16, .66, pre=.1, pan=-.35, hi=5000, sat=.4, eq=((900, 7, .6),)); M.add('splash_drops', B[0] + .5, .6, .02, .6, -25, .6, lo=150, hi=7000, pan=-.2); M.boss(B[1], 'bison_bellow_c', 1.3, -18, .8, pan=.35); M.hit('wood_dry_branch_break', B[1] + .5, 1., .5, -26, .7, pan=.5, lo=150, hi=6000)
    M.boss(B[2], 'elk_bugle_a', 3.2, -20, .62, post=1.5, drum=-17, heaven=.4); M.ring(B[2], A * 2, -20, 2.4); M.ring(B[2] + .03, A * 3, -24, 2.2, -.3); M.add('thunder_overhead_with_rain', B[2] + .3, GONG['thunder_overhead_with_rain'], .2, 1.4, -27, 1., fo=1., lo=60, hi=3000)
    M.drum(H, -22, 55); M.ring(H, A * 2, -22, 2.5); M.air(H, 2.5, c[:3], -26, .15, 1.7); M.harp(H + .05, [A * 2, A * 3, A * 4], -26, .12)
    M.road(4.7, H, [A, A * 1.5, A * 3], -26)
    return M, dict(duck=[(TITLE, -4, .4)]), {'bosses': dict(zip(('croaker', 'plough', 'bellhart'), B)), 'home2': H}


def skerry():
    """THE SKERRY: the sea draws back and comes, a ship's horn in the mist, whales; one old lizard under the rock"""
    M = Piece(12.4); G = 98.; B = [4.95]; P = [7.1, 8.5]; H = 10.; M.add('wave_ocean_cauldron_wide', 0, 1, 0, 12.4, -31, 1., fi=.7, fo=1.6, lo=70, hi=6000, wide=1.2, bus='bed')
    M.add('horn_ship_warm', TITLE, 1.4, 1., .1, -25, .75, fi=.8, fo=.1, lo=60, hi=3000, heaven=.4); M.air(0, 1.3, [G, G * 1.5], -29, 1., .2); M.hit('wave_crash_rocks_a', TITLE, 5.7, 2.4, -17, .85, win=.3, lo=60, hi=7000); M.drum(TITLE, -14, 52, 1.1); M.add('horn_ship_warm', TITLE + .1, .9, .1, 2., -20, .75, fi=.05, fo=1.2, lo=60, hi=3500, heaven=.4)
    M.add('whale_humpback_song_b', FIRST + .2, 1.8, .3, .9, -21, 1.1, fi=.2, fo=.5, lo=120, hi=4500, pan=-.5, valley=.7); M.ring(SECOND, G * 4, -23, 1.6, .5); M.add('wave_sea_cave_boom', SECOND + .1, 17.4, .3, .8, -22, 1., fi=.2, fo=.5, lo=60, hi=3500, pan=.4); M.air(HOME, 1.1, [G * 2, G * 3], -27, .1, .8); M.ring(HOME, G * 4, -25, 1.3)
    M.hit('rock_rubble_slide', B[0], GONG['rock_rubble_slide'], .9, -23, .7, lo=70, hi=5000, pan=-.3); M.boss(B[0] + .3, 'lion_roar_long', 1.6, -16, .52, post=1.6, sat=.2, drum=-14, hi=5500)
    M.add('whale_humpback_song_b', P[0] + .3, 1.8, .5, 1.2, -19, .7, fi=.3, fo=.7, lo=90, hi=4000, pan=.35, heaven=.5); M.add('wave_crash_rocks_b', P[1] + .15, GONG['wave_crash_rocks_b'], .5, 1.3, -21, 1., fi=.3, fo=1., lo=80, hi=6000, pan=-.35); M.ring(P[1], G * 6, -28, 1.6, .4)
    M.add('horn_ship_warm', H + .2, .9, .2, 2., -24, .75, fi=.1, fo=1.6, lo=60, hi=3000, heaven=.5); M.air(H, 2.3, [G * 2, G * 3, G * 4], -26, .15, 1.6); M.ring(H, G * 4, -25, 2.2)
    M.road(4.7, H, [G, G * 1.5, G * 3], -26)
    return M, dict(duck=[(TITLE, -3, .5)]), {'bosses': {'skerrok': B[0]}, 'pieces2': P, 'home2': H}


def isles():
    """HOME: warm air, a singing bowl, a harp; the shortest road back to where you live"""
    M = Piece(12.); c = [F_, F_ * 1.5, F_ * 2, ST(F_ * 2, 4), F_ * 3, ST(F_ * 4, 2), F_ * 4]; P = [4.95, 6.45, 7.95]; H = 9.6
    M.add('wave_ocean_cauldron_wide', 0, 12, 0, 12., -38, .9, fi=.9, fo=1.6, lo=150, hi=3500, bus='bed'); M.air(0, 1.4, c[1:4], -27, 1., .2); M.add('bowl_tibetan_long', TITLE, 1., 1., .1, -26, 1.2, fi=.9, fo=.1, lo=120, hi=5000)
    M.drum(TITLE, -20, 58, .9); M.hit('gong_warm_deep', TITLE, GONG['gong_warm_deep'], 2.8, -20, 1., lo=60, hi=5000, heaven=.4); M.air(TITLE, 2.1, c[:4], -21, .05, 1.2); M.harp(TITLE, c, -22, .06); M.ring(TITLE, F_ * 8, -25, 2.6)
    M.harp(FIRST, c[2:5], -22, .1); M.harp(SECOND, c[3:], -22, .1); M.air(HOME, 1.1, c[:3], -26, .1, .8); M.ring(HOME, F_ * 6, -26, 1.3)
    for i, (t, ch) in enumerate(zip(P, ([F_ * 2, F_ * 3, ST(F_ * 4, 2)], [ST(F_ * 2, -3), F_ * 2, ST(F_ * 2, 4)], [ST(F_ * 2, 5), ST(F_ * 2, 9), F_ * 4]))): M.air(t, 1.5, [ch[0] / 2, *ch], -25, .2, .8); M.harp(t, [*ch, ch[0] * 2], -23, .11)
    M.add('wing_beats_raven', P[0] + .3, 1.6, .5, .7, -28, 1.4, fi=.1, fo=.4, lo=300, hi=7000, pan=[(0, .7), (1.2, -.7)]); M.add('splash_drops', P[1] + .05, .6, .02, .5, -26, 1., lo=250, hi=8000, pan=.4, valley=.5); M.add('chimes_raw', P[2], .0, .02, 1.4, -28, .9, lo=600, hi=9000, pan=-.3)
    M.drum(H, -24, 58, .8); M.air(H, 2.3, c[:4], -23, .12, 1.7); M.harp(H, c, -24, .1); M.add('bowl_tibetan_long', H, 1., .05, 2.3, -24, 1.2, fo=1.7, lo=120, hi=5000, heaven=.4)
    M.road(4.7, H, [F_ * 2, F_ * 3], -28)
    return M, dict(duck=[]), {'bosses': {}, 'pieces2': P, 'home2': H}


class Loud(dict):   # the second at which a recording is loudest: found once, the same every time
    def __missing__(s, n): x = (clip(n) ** 2).mean(1); h = SR // 50; e = x[:len(x) // h * h].reshape(-1, h).mean(1); s[n] = (int(np.argmax(e)) + .5) * h / SR; return s[n]
GONG = Loud(); STOMP = GONG['footfall_stomps_heavy']
ALL = dict(demon=demon, castle=castle, haunt=haunt, fair=fair, peak=peak, park=park, bellwater=bellwater, skerry=skerry, isles=isles)
if __name__ == '__main__':
    for id in sys.argv[1:] or ALL: M, how, cues = ALL[id](); save(id, M.master(**how, ride=M.end(), fade=.5), cues, M.used)
