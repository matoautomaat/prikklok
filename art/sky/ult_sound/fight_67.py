"""The short sounds of 67 HEART OF THE GALE in the fight, in the family of its film (67.py) and from the same recordings: docs/ULT-SOUND-SOURCES-67.md.
The wind comes in, turns, and is gone · the dome, and what it carries away.
Run: ULT_WORK=... ULT_LIB=... python3 fight_67.py [name,name]     Writes web/sky/assets/spell/<name>.mp3, one channel. Who plays them, and when: web/sky/combat/sound_more_gale.js."""
import sys
import fight_64_65 as W
from fight_64_65 import *
W.MADE.clear(); A2, A3, E4 = 110., 220., 329.63

@sound(1.166, .7, -18., fade=.01)
def gale_breath(M, A, H, T):    # wind 8 .. hush 62 .. burst 78: the last quarter of a second is nothing
    h = O + .9; A('leaves_oak_gust', h, 7.2, .9, 0, -9, (.9, 1.5), fi=.5, fo=.02, lo=150, sat=.3); A('wind_wires_howl_gust', h, 9.2, .88, 0, -12, (.8, 1.8), fi=.5, fo=.02, lo=120); A('leaves_poplar_wind', h, 8, .9, 0, -15, (1., 1.6), fi=.3, fo=.02, lo=300); A('thunder_reverse_swell', h, 12.95, .6, 0, -14, 1.3, fi=.4, fo=.01)
    H('whoosh_swipes', O, 4.22, .4, -16, .7, win=.05, lo=200)
    for i, n in enumerate((D3, A3, E4)): T(O + .2, .72, n, -19 - i, .4, .03, 1., ((1, 1), (2, .35), (3, .15)))

@sound(2.1, .9, -12., fade=.9, push=4.)
def gale_burst(M, A, H, T):     # burst 78
    H('thunder_close_wallshaker', O, .46, 1.1, -9, .75, sat=.6, valley=.3); H('boom_dam_blast', O, .97, 1.2, -10, .7, sat=.6); M.drop(O, 180, D1 * 1.5, -8, 1.2, 7, .5, 2.2); H('timpani_f', O, .01, .8, -11, .5, win=.02, hi=2400, sat=.6)
    A('leaves_oak_gust', O + .01, 7, 0, 2.1, -7, (1.5, .9), fi=.01, fo=1.2, lo=130, sat=.5); A('whoosh_swipes', O, 4.22, .01, .8, -10, .4, fi=.01, fo=.5, lo=100); H('rock_quarry_blows', O + .13, .42, .6, -14, .9, sat=.5); A('rock_rubble_slide', O + .25, 8.2, 0, 1.3, -18, 1., fi=.1, fo=.8, lo=200)
    for i, n in enumerate((D2, A2, D3, A3)): T(O, 1.5, n, -18 - i, .01, 1., 1., ((1, 1), (2, .5), (3, .2)))
    A('drops_on_leaves', O + .9, 5, 0, 1.2, -24, 1.2, fi=.2, fo=.4, lo=300)

if __name__ == '__main__':
    for n in sys.argv[1].split(',') if len(sys.argv) > 1 else list(W.MADE):
        y = W.MADE[n](); w = f'{WORK}/{n}.wav'; sf.write(w, y, SR); f = f'{ROOT}/web/sky/assets/spell/{n}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f], check=True); os.remove(w); a = np.abs(y); print(n, os.path.getsize(f), 'bytes', f'begins {np.argmax(a > .1 * a.max()) / SR * 1000:.0f} ms  peak {a.max():.2f}')
