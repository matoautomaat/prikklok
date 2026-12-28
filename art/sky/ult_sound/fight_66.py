"""The short sounds of 66 DANCE OF THE FIRE DRAGON in the fight, in the family of its film (66.py) and from the same recordings: docs/ULT-SOUND-SOURCES-66.md.
The blade catches fire and the mark lights up · one burning cut · the dragon roars out of the sword · it has gone round.
Run: ULT_WORK=... ULT_LIB=... python3 fight_66.py [name,name]     Writes web/sky/assets/spell/<name>.mp3, one channel. Who plays them, and when: web/sky/combat/sound_more_firedragon.js."""
import sys
import fight_64_65 as W
from fight_64_65 import *
W.MADE.clear(); A2, F3, A3 = 110., 174.61, 220.; V = 118.

@sound(1.36, .8, -17., fade=.12)
def firedragon_light(M, A, H, T):    # wind 8 .. the first cut 88; the mark lights up at 40
    H('furnace_ignite_b', O, .03, 1., -11, .5, sat=.6, win=.02, valley=.3); H('fire_start', O, .07, .9, -12, .9, win=.05, lo=180); H('sword_draw', O, .55, .6, -16, .8, win=.05, lo=500)
    A('fire_roaring_wide', O + .02, 3, 0, 1.34, -13, (.7, 1.4), fi=.05, fo=.1, lo=150, sat=.3); m = O + 32 / 60; H('gong_bronze_dark', m, .1, .8, -14, 1.1, win=.2, fo=.5); H('timpani_f', m, .01, .6, -12, .45, win=.02, hi=2400, sat=.6)
    for i, n in enumerate((D2, A2, D3, F3)): A('voice_deep_drone', m, .6 + .5 * i, 0, .82, -14 - i, n / V, fi=.25, fo=.08, lo=60, hi=3200, sat=.35)

@sound(.42, .8, -16., fade=.25, push=2.)
def firedragon_cut(M, A, H, T):      # three times, each a little lower
    A('whoosh_swipes', O + .02, 4.22, .02, .3, -11, .95, fi=.01, fo=.2, lo=250); H('sword_draw', O, .55, .4, -11, 1.4, win=.05, lo=700); H('sword_clash_ring_low', O, .03, .4, -15, 1.1, win=.05, lo=400); H('furnace_ignite_b', O, .03, .4, -10, .7, sat=.6, win=.02); H('timpani_f', O, .01, .4, -12, .5, win=.02, hi=2400, sat=.6)

@sound(1.15, .85, -14., fade=.6, push=2.)
def firedragon_roar(M, A, H, T):     # loose 150: out of the sword, and round
    A('lion_roar_long', O, .25, .005, 1.1, -7, (.66, .5), fi=.01, fo=.5, lo=70, hi=5200, sat=.5, even=.3); A('bear_grizzly_roar_fight', O + .02, .4, .01, 1., -10, .5, fi=.02, fo=.5, lo=80, hi=4200, sat=.5); H('fire_start', O, .07, .9, -13, .8, win=.05, lo=180); A('fire_roaring_wide', O, 5, 0, 1.1, -13, (1.2, .8), fi=.05, fo=.5, lo=150, sat=.4)

@sound(1.7, .9, -11.5, fade=.7, push=4.)
def firedragon_blow(M, A, H, T):     # strike 188
    H('furnace_ignite_b', O, .03, 1.3, -9, .5, sat=.6, win=.02, valley=.3); H('volcano_yasur_blast', O, 6.08, 1.2, -9, .6, sat=.6); H('thunder_close_wallshaker', O, .46, 1., -11, .75, sat=.6); H('boom_dam_blast', O, .97, 1.1, -11, .8, sat=.6); M.drop(O, 180, D1 * 1.5, -8, 1.2, 7, .5, 2.2)
    A('fire_roaring_wide', O + .02, 7, 0, 1.7, -11, .85, fi=.04, fo=.8, lo=120, sat=.4); H('sword_clash_ring_low', O, .03, 1.2, -17, .9, win=.05, lo=400); A('bonfire_hiss', O + .3, 6, 0, 1.4, -21, .9, fi=.3, fo=.8, lo=300)

if __name__ == '__main__':
    for n in sys.argv[1].split(',') if len(sys.argv) > 1 else list(W.MADE):
        y = W.MADE[n](); w = f'{WORK}/{n}.wav'; sf.write(w, y, SR); f = f'{ROOT}/web/sky/assets/spell/{n}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f], check=True); os.remove(w); a = np.abs(y); print(n, os.path.getsize(f), 'bytes', f'begins {np.argmax(a > .1 * a.max()) / SR * 1000:.0f} ms  peak {a.max():.2f}')
