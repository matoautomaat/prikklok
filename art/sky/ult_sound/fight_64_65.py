"""The short sounds of 64 STARLESS HOUR and 65 ALTAR OF STILL WATER in the fight, in the family of their films (64.py, 65.py) and from the same recordings: docs/ULT-SOUND-SOURCES-64-65.md.
64: the glass note while the stars go out, broken off · the black hole breathes in and is still · the white blow.   65: a drop · the temple bell, which rings under the eighteen cuts and is taken away before the fire · one cut · the fire.
Run: ULT_WORK=... ULT_LIB=... python3 fight_64_65.py [name,name]     Writes web/sky/assets/spell/<name>.mp3, one channel. Who plays them, and when: web/sky/combat/sound_more_starless.js."""
import os, subprocess, sys
import soundfile as sf
from nature_kit import *
O = .2; D1, D2, D3, D4, A4, D5 = 36.71, 73.42, 146.83, 293.66, 440., 587.33; B = D3 / 171.3   # O: room before the first sound, cut off again
MADE = {}
def sound(long, peak, rms, fade=.05, tail=0., tilt=2., push=0.):
    """long: seconds. peak, rms: how loud the computed sound of the same name was, so that the fight stays in balance. tail: silence behind it, for a sound that is held (S.loop) and may not begin again"""
    def wrap(f):
        def go():
            M = Film(O + long + .02); f(M, M.add, M.hit, M.tone); x = M.master([], gain=-6, tilt=tilt, fade=.01, push=[(O - .01, 0), (O, push), (O + .5, 0)]).mean(1)[int(O * SR):int((O + long) * SR)]
            n = int(fade * SR); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; g = 10 ** (rms / 20) / np.sqrt((x ** 2).mean()); y = x * g
            if np.abs(y).max() > peak: y = limit(np.stack([y, y], 1), peak * .97, .003, .08)[:, 0]; y = np.clip(y, -peak, peak)
            return np.concatenate([y, np.zeros(int(tail * SR))])
        MADE[f.__name__] = go; return go
    return wrap

@sound(.533, .6, -17.5, fade=.012)
def starless_note(M, A, H, T):       # wind 8 .. stop 40: the note of the film, and the air that is sucked away
    H('glass_pure_t', O, .02, .6, -10, D5 / 430.3, win=.02, fi=.002, fo=.05); H('glass_pure_t', O, .02, .6, -14, D4 / 430.3, win=.02, fi=.002, fo=.05); H('glass_hit_c6', O, .01, .5, -17, D5 * 2 / 1049.5, win=.02)
    A('thunder_reverse_swell', O + .535, 12.95, .5, 0, -8, 1.3, fi=.45, fo=.004, hi=6000); A('wind_wires_howl_gust', O + .535, 9.6, .5, 0, -13, (.8, 1.9), fi=.45, fo=.004, lo=300)

@sound(1.55, .5, -20., fade=.45)
def starless_hold(M, A, H, T):       # stop 40: time stands still; then a second of nothing at all, until the blow
    H('gong_tamtam_huge', O, .3, 1.6, -15, .4, win=.3, fi=.004, fo=1.2, hi=2600, heaven=.5); H('gong_warm_deep', O, .22, 1.6, -16, D2 / 74.3, fo=1.); H('bowl_tibetan_long', O, .02, 1.6, -20, D4 / 275.9, win=.02)
    A('whale_blue_call_10x', O + .25, .4, 0, 1.3, -14, 1.25, fi=.3, fo=.6, sat=.4, heaven=.6); A('wind_harp_slow', O + .1, 1., 0, 1.45, -17, .5, fi=.4, fo=.5, lo=100); T(O, 1.55, D2, -20, .2, .5, parts=((1, 1), (2, .8), (3, .6), (4, .5), (6, .3)))
    for t, l in ((0, -13), (.42, -14), (.98, -16)): H('timpani_f', O + t, .01, .35, l, .5, win=.02, hi=1200, sat=.4); H('glass_clink', O + t, .44, .2, l - 9, 1.2, win=.05)      # a clock, or a heart, slower and slower

@sound(1.75, .9, -11., fade=.5, push=4.)
def starless_blow(M, A, H, T):       # strike 190
    H('thunder_close_wallshaker', O, .46, 1.2, -9, .75, sat=.6, valley=.3); H('volcano_yasur_blast', O, 6.08, 1.2, -11, .6, sat=.6); H('gong_tamtam_huge', O, .3, 1.7, -12, .6, win=.3, fi=.003, fo=1.4, hi=5000, heaven=.3); H('ice_boom_hydrophone', O, 5.4, .8, -12, .8, sat=.5)
    H('glass_heavy_break', O, .05, .9, -12, .9, sat=.4, eq=((3200, -3, .8),)); H('glass_pure_t', O, .02, 1.6, -17, D5 / 430.3, win=.02); H('rock_quarry_blows', O, .42, .9, -13, .7, sat=.5); M.drop(O, 190, D1 * 1.5, -9, 1.4, 7, .5, 2.2)

@sound(1.05, .5, -21., fade=.4)
def altar_drop(M, A, H, T):          # wind 8: one drop
    H('splash_drops', O, .67, .4, -12, .8, win=.05, heaven=.8); T(O + .012, .9, D5 * .8, -13, .003, .5, 1.14, ((1, 1), (2, .1)), decay=6); T(O + .012, .7, D4 * .8, -18, .003, .4, 1.1, ((1, 1),), decay=7)

@sound(3.02, .55, -18.5, fade=.02, tail=.6)
def altar_bell(M, A, H, T):          # open 40 .. the last cut 220: the bell, and then it is gone
    H('temple_bell', O, .1, 3.1, -9, B, win=.2, fo=.02); H('temple_bell', O, .1, 3.1, -10, B * 2, win=.2, fo=.02); H('temple_bell', O, .1, 3.1, -16, B * 4, win=.1, fo=.02); H('glass_hit_c6', O, .01, 1., -20, D5 * 2 / 1049.5, win=.02); A('wind_harp_slow', O + .4, 4.6, 0, 2.7, -21, (.3, .55), fi=2., fo=.01, lo=100)

@sound(.17, .6, -20., fade=.09)
def altar_cut(M, A, H, T):           # eighteen times, each a little higher or lower
    H('sword_draw', O, .55, .16, -10, 1.7, win=.05, lo=900); H('whoosh_swipes', O, 4.22, .16, -15, 1.8, win=.05, lo=600); H('glass_hit_c6', O, .01, .15, -18, D5 * 4 / 1049.5, win=.02)

@sound(1.8, .9, -12., fade=.7, push=3.)
def altar_fire(M, A, H, T):          # fire 240
    H('furnace_ignite_b', O, .03, 1.3, -9, .5, sat=.6, win=.02, valley=.3); H('volcano_yasur_blast', O, 6.08, 1.2, -10, .6, sat=.6); H('thunder_close_wallshaker', O, .46, 1., -12, .8, sat=.6); H('rock_quarry_blows', O, .42, .7, -13, .9, sat=.5); M.drop(O, 200, D1 * 1.5, -10, 1.2, 7, .5, 2.2)
    A('fire_roaring_wide', O + .02, 7, 0, 1.8, -10, .8, fi=.04, fo=.8, lo=120, sat=.4, eq=((900, 5, .7),)); H('temple_bell', O, .1, 1.7, -17, B, win=.2, fo=.8)

if __name__ == '__main__':
    want = sys.argv[1].split(',') if len(sys.argv) > 1 else list(MADE)
    for n in want:
        y = MADE[n](); w = f'{WORK}/{n}.wav'; sf.write(w, y, SR); f = f'{ROOT}/web/sky/assets/spell/{n}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f], check=True); os.remove(w)
        z = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); a = np.abs(z)
        print(n, os.path.getsize(f), 'bytes', f'{len(z) / SR:.2f} s  begins {np.argmax(a > .1 * a.max()) / SR * 1000:.0f} ms  peak {a.max():.2f}  rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f}')
