"""The sounds of ordinary spells, from real recordings: 38 a ball of fire, 16 a blow that comes again, 19 a ride on a cloud, 23 a ring of light, 42 swallow arrows; and the heart of 9 the phoenix, 39 the crown of suns, 45 the fox of mist, 51 the turn, 50 the shield, 21 the shoulder. Where they come from: docs/SPELL-SOUND-SOURCES.md.
You hear these a hundred times a day: short, soft edges, no long tails, nothing shrill, and two takes of what comes most often. Each is as loud as the computed sound it stands in for (LUFS over its loudest tenth of a second), so the fight keeps its balance.
Run: ULT_WORK=... ULT_LIB=... python3 fight_small.py [name,name]     Writes web/sky/assets/spell/<name>.mp3, one channel. Who plays them, and when: web/sky/combat/sound_small.js."""
import os, subprocess, sys
import soundfile as sf
from scipy.signal import lfilter
from nature_kit import *
O = .2; MADE = {}   # O: room before the first sound, cut off again
def heard(x):   # LUFS over the loudest tenth of a second (BS.1770, 48 kHz)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x)); n = min(len(y), SR // 10); c = np.cumsum(np.concatenate([[0], y ** 2])); return -.691 + 10 * np.log10(((c[n:] - c[:-n]) / n).max() + 1e-12)
def sound(long, loudness, peak=.9, fade=.06, tilt=0., loop=False):
    """long: seconds. loudness: how loud the computed sound of the same name was. loop: the end flows into the beginning"""
    def wrap(f):
        def go():
            more = .25 if loop else 0; M = Film(O + long + more + .02); f(M, M.add, M.hit, M.tone); x = M.master([], gain=-6, tilt=tilt, fade=.01).mean(1)[int(O * SR):int((O + long + more) * SR)]
            if loop: k = int(more * SR); u = np.linspace(0, np.pi / 2, k); y = x[:-k].copy(); y[:k] = y[:k] * np.sin(u) + x[-k:] * np.cos(u); x = y
            else: n = int(fade * SR); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; m = int(.001 * SR); x[:m] *= np.linspace(0, 1, m)
            for _ in range(5):
                x = x * 10 ** ((loudness - heard(x)) / 20)
                if np.abs(x).max() > peak: x = limit(np.stack([x, x], 1), peak * .97, .002, .05)[:, 0]
            return np.clip(x, -peak, peak)
        MADE[f.__name__] = go; return go
    return wrap

# 38: a ball of fire
@sound(1.4, -15.4, loop=True)
def fire_charge(M, A, H, T): A('burning_air', O + .1, 3.4, .1, 1.62, -12, .9, fi=.01, fo=.01, lo=140, hi=7000); A('bonfire_hiss', O + .1, 9, .1, 1.62, -17, 1.1, fi=.01, fo=.01, lo=500, hi=9000); A('fire_crackle_close', O + .1, 9, .1, 1.62, -20, 1, fi=.01, fo=.01, lo=300)
@sound(.34, -15.9, fade=.15)
def fire_ready(M, A, H, T): H('torch_on', O, .02, .3, -13, 1.15, win=.02); H('bowl_tibetan_long', O, .02, .34, -14, 2.1, win=.02, fo=.25); A('fire_whoosh_ignite', O + .05, .3, .05, .25, -19, 1.3, fo=.2)
@sound(.26, -15.4, fade=.12)
def fire_off(M, A, H, T): H('fire_whoosh_ignite', O, .32, .26, -11, (1.5, .9), win=.1, lo=120, fo=.2); H('whoosh_swipes', O, 1.12, .25, -13, 1.3, win=.08, fo=.18)
def _burst(M, A, H, T, which, near, v):
    H(which, O, near, .5, -9, v, win=.03, sat=.4, fo=.35); H('smoke_bomb', O, .1, .5, -11, .8, win=.05, sat=.3, fo=.4); A('fire_whoosh_ignite', O + .02, .32, .02, .5, -14, .8, fo=.35, lo=200); M.drop(O, 170, 62, -14, .45, 10, .25, 1.8)
@sound(.66, -12.5, fade=.3)
def fire_burst_a(M, A, H, T): _burst(M, A, H, T, 'furnace_ignite_b', .02, .75)
@sound(.66, -12.5, fade=.3)
def fire_burst_b(M, A, H, T): _burst(M, A, H, T, 'furnace_ignite_a', .02, .8)

# 16: your next blow strikes again
@sound(.55, -15., fade=.3)
def again_ready(M, A, H, T): A('sword_draw', O + .16, .56, .16, .39, -14, 1.05, fi=.1, fo=.3, lo=700, hi=4200); H('glass_hit_a5', O + .15, .02, .4, -14, 1, win=.02, fo=.3, hi=6000); H('bowl_tibetan_long', O + .15, .02, .4, -17, 3.2, win=.02, fo=.3)
def _again(M, A, H, T, near, ring, v): H('whoosh_swipes', O, near, .2, -11, v, win=.08, fo=.12, lo=200); H(ring, O + .012, .01, .18, -15, 1.15, win=.02, fo=.14, lo=700, hi=9000); H('footfall_stomps_heavy', O + .01, .9, .1, -17, 1.3, win=.4, fo=.08)
@sound(.21, -16.3)
def again_cut_a(M, A, H, T): _again(M, A, H, T, .36, 'sword_clash_ring', 1.5)
@sound(.21, -16.3)
def again_cut_b(M, A, H, T): _again(M, A, H, T, 5.08, 'sword_clash_ring_low', 1.5)

# 19: ride a cloud, leave storms
@sound(.46, -11.6, fade=.2)
def cloud_puff(M, A, H, T): H('smoke_bomb', O, .1, .4, -13, .75, win=.05, hi=1800, fo=.3); A('breath_out', O + .12, .55, .12, .34, -11, 1.4, fi=.06, fo=.25, lo=250, hi=5000); A('cloth_slide', O + .1, 2.5, .1, .3, -17, 1, fi=.05, fo=.2, lo=200)
@sound(.2, -13.9, fade=.1)
def cloud_step(M, A, H, T): A('breath_out', O + .06, .5, .06, .14, -11, 1.9, fi=.03, fo=.11, lo=300, hi=5000); H('wings_small', O, .32, .15, -14, .8, win=.03, fo=.1)
@sound(.72, -13.6, fade=.4)
def cloud_storm(M, A, H, T): M.snaps([O, O + .03, O + .07], [-12, -15, -18], [0., 0., 0.], .8, 7, long=.12); H('thunder_rip_and_fall', O + .01, .68, .7, -11, 1.4, win=.15, sat=.3, fo=.5, lo=90)
@sound(.95, -8.5, fade=.5)
def cloud_land(M, A, H, T): H('thunder_direct_hit', O, .42, .95, -9, 1.2, win=.1, sat=.5, fo=.7, lo=70); H('wave_crash_rocks_a', O + .02, .6, .9, -13, 1.2, win=.5, fi=.02, fo=.7, lo=200); M.drop(O, 160, 58, -13, .6, 9, .35, 1.8)

# 23: a ring of light
@sound(.5, -18.2, fade=.3)
def ring_draw(M, A, H, T): A('glass_tone_soft', O + .16, 3.3, .16, .34, -12, .75, fi=.14, fo=.3); A('glass_tone_soft', O + .2, 4.6, .2, .3, -16, 1.125, fi=.18, fo=.28); H('bowl_tibetan_long', O + .02, .02, .48, -17, 1.42, win=.02, fi=.03, fo=.4)
def _ping(M, A, H, T, glass, near, v): H(glass, O, near, .5, -13, v, win=.03, fo=.45, hi=7000); H('bowl_tibetan_long', O, .02, .5, -14, 2.13, win=.02, fo=.45); H('torch_on', O, .02, .08, -17, 1.4, win=.02, fo=.06)
@sound(.5, -14.3, fade=.35)
def ring_ping_a(M, A, H, T): _ping(M, A, H, T, 'glass_hit_a5', .02, 1.)
@sound(.5, -14.3, fade=.35)
def ring_ping_b(M, A, H, T): _ping(M, A, H, T, 'glass_clink', .66, .84)
@sound(.32, -21.1, fade=.2)
def ring_off(M, A, H, T): A('glass_tone_soft', O + .03, 3.3, .03, .29, -13, (.75, .56), fi=.03, fo=.26); H('bowl_tibetan_long', O, .02, .3, -18, 1.06, win=.02, fi=.02, fo=.25)
@sound(.95, -12.7, fade=.45)
def ring_shatter(M, A, H, T): H('glass_window_break', O, .78, .55, -11, .95, win=.06, fo=.35, hi=9000); H('glass_heavy_break', O, .05, .8, -13, .9, win=.05, fo=.6, hi=9000); H('glass_hit_a5', O, .02, .9, -17, .75, win=.02, fo=.7); H('footfall_stomps_heavy', O, .9, .2, -15, .9, win=.4, fo=.15)

# 42: swallow arrows
@sound(.42, -14.1, fade=.1)
def swallow_call(M, A, H, T): A('swallow_a', O + .06, .13, .06, .24, -12, .8, fi=.015, fo=.08, hi=8000); A('swallow_b', O + .28, .18, .1, .14, -15, .86, fi=.03, fo=.08, hi=8000)
def _bow(M, A, H, T, bow, near): H(bow, O, near, .3, -10, 1.1, win=.04, fo=.22, hi=8000); A('arrow_by', O + .06, .25, .05, .2, -17, 1.4, fi=.03, fo=.15, lo=400)
@sound(.3, -17.1, fade=.12)
def swallow_bow_a(M, A, H, T): _bow(M, A, H, T, 'longbow_a', .08)
@sound(.3, -17.1, fade=.12)
def swallow_bow_b(M, A, H, T): _bow(M, A, H, T, 'longbow_b', .1)
@sound(.5, -21.8, fade=.2)
def swallow_wings(M, A, H, T): A('wings_small_fast', O + .02, .08, .02, .48, -12, 1.05, fi=.01, fo=.2, lo=250)
@sound(.1, -23.8, fade=.05)
def swallow_tick(M, A, H, T): H('longbow_b', O, .26, .09, -14, .8, win=.03, fo=.06, lo=250, hi=4500); H('wood_dry_branch_break', O, .34, .06, -16, 1.1, win=.03, fo=.05, hi=4500)

# 9: the phoenix cries, a hawk an octave lower with the air under its wings
@sound(.62, -9.5, fade=.25)
def phoenix_cry(M, A, H, T): A('hawk_cry', O + .02, .08, .02, .6, -10, (.62, .5), fi=.008, fo=.3, lo=600, hi=8000, sat=.2); A('hawk_cry', O + .03, .08, .03, .55, -15, (.41, .34), fi=.02, fo=.3, lo=500, hi=6000); H('fire_whoosh_ignite', O, .32, .5, -19, 1., win=.1, lo=200, fo=.35)

# 39: the sun is a gong, and flames shoot out all round
@sound(1.6, -12.8, fade=.8)
def sun_gong(M, A, H, T): H('gong_warm_deep', O, .22, 1.6, -11, 1.9, win=.2, fo=1.2, lo=120); H('gong_bronze_dark', O, .1, 1.5, -14, 1.5, win=.2, fo=1.1, lo=150, hi=7000); H('lid_c', O, .02, .8, -20, .8, win=.03, fo=.6)
@sound(.9, -11.5, fade=.45)
def sun_flames(M, A, H, T): H('fire_whoosh_ignite', O, .32, .5, -11, (1.1, .8), win=.1, lo=120, fo=.35); H('furnace_ignite_b', O + .01, .02, .7, -12, .9, win=.02, sat=.3, fo=.5); A('fire_roaring_wide', O + .05, 7, .05, .8, -13, 1.1, fi=.04, fo=.5, lo=150)

# 45: a fox. Two barks, close by
def _bark(M, A, H, T, one, two, v): H(one, O, .1, .3, -9, v, win=.08, fi=.006, fo=.16, lo=300); H(two, O + .21, .1, .29, -11, v * 1.09, win=.08, fi=.006, fo=.16, lo=300)
@sound(.5, -10.8, fade=.12)
def fox_yap_a(M, A, H, T): _bark(M, A, H, T, 'fox_bark_a', 'fox_bark_b', 1.12)
@sound(.5, -10.8, fade=.12)
def fox_yap_b(M, A, H, T): _bark(M, A, H, T, 'fox_bark_c', 'fox_bark_a', 1.16)

# 51: the jade dragon that turns with you. Wind round you with its breath in it and a growl far down, no roar: you cast this all the time. Then a snap of air for every turn, and its low sweep, after which it blows away. Only CC0
@sound(1.5, -19.5, fade=.45)
def jade_whirl(M, A, H, T):
    for i in range(4): A('whoosh_swipes', O + .15 + .3 * i, 3.5, .13, .2, -17 + i, .5 + .03 * i, fi=.1, fo=.17, lo=110, hi=3800)
@sound(1., -13.5, fade=.45)
def jade_spirit(M, A, H, T):   # the glimpse of the dragon: one breath, with a low voice in it
    A('breath_out', O + .3, .5, .3, .7, -10, .62, fi=.25, fo=.5, lo=160, hi=4600); A('dog_growl_big_b', O + .28, 1.3, .26, .68, -12, .58, fi=.22, fo=.45, lo=70, hi=900); A('dog_growl_big_b', O + .32, 2.6, .25, .6, -18, .9, fi=.22, fo=.4, lo=200, hi=1600)
def _snap(M, A, H, T, near, v): H('whoosh_swipes', O + .02, near, .24, -11, v, win=.08, fi=.01, fo=.17, lo=180, hi=8000); A('breath_out', O + .05, .55, .05, .2, -16, 1.35, fi=.03, fo=.15, lo=350, hi=6000)
@sound(.3, -17., fade=.12)
def jade_snap_a(M, A, H, T): _snap(M, A, H, T, .36, 1.02)
@sound(.3, -17., fade=.12)
def jade_snap_b(M, A, H, T): _snap(M, A, H, T, 5.08, .95)
@sound(1.05, -11.6, fade=.6)
def jade_low(M, A, H, T):
    H('whoosh_swipes', O, 1.12, .42, -10, .72, win=.08, fo=.25, lo=120); H('whoosh_swipes', O + .02, 3.5, .55, -12, .56, win=.1, fo=.35, lo=90, sat=.3); H('footfall_stomps_heavy', O + .03, 5., .3, -14, .9, win=.15, fo=.2, sat=.3)
    A('breath_out', O + .3, .5, .25, .72, -14, .75, fi=.2, fo=.55, lo=300, hi=6500)

# 50: a shield against something hard
def _clang(M, A, H, T, lid, v): H(lid, O, .02, .7, -10, v, win=.03, fo=.55, lo=150, eq=((v * 235, -7, 1.),)); H('anvil_strike_forge', O, .05, .35, -15, .9, win=.05, fo=.28, lo=300, hi=7000); H('rock_quarry_blows', O, .42, .12, -15, 1.2, win=.08, fo=.1)
@sound(.7, -12.7, fade=.4)
def shield_clang_a(M, A, H, T): _clang(M, A, H, T, 'lid_b', 1.5)
@sound(.7, -12.7, fade=.4)
def shield_clang_b(M, A, H, T): _clang(M, A, H, T, 'lid_c', 1.42)

# 21: a shoulder in the side
def _thump(M, A, H, T, near, v): H('footfall_stomps_heavy', O, near, .28, -10, v, win=.15, fo=.2, sat=.5); H('smoke_bomb', O, .1, .25, -13, 1.1, win=.05, hi=2500, fo=.18, sat=.3); A('cloth_slide', O + .02, 2.5, .02, .15, -18, 1.2, fi=.01, fo=.1, lo=300)
@sound(.3, -13.6, fade=.12)
def ram_thump_a(M, A, H, T): _thump(M, A, H, T, 2.5, 1.25)
@sound(.3, -13.6, fade=.12)
def ram_thump_b(M, A, H, T): _thump(M, A, H, T, 3.65, 1.15)

if __name__ == '__main__':
    want = sys.argv[1].split(',') if len(sys.argv) > 1 else list(MADE); total = 0
    for n in want:
        y = MADE[n](); w = f'{WORK}/{n}.wav'; sf.write(w, y, SR); f = f'{ROOT}/web/sky/assets/spell/{n}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', *(('24000', '-b:a', '24k') if n.startswith('jade') else ('44100', '-b:a', '64k')), '-ac', '1', '-c:a', 'libmp3lame', '-map_metadata', '-1', f], check=True); os.remove(w); total += os.path.getsize(f)
        z = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); a = np.abs(z); p = np.abs(np.fft.rfft(z)) ** 2; q = np.fft.rfftfreq(len(z), 1 / SR)
        print(f'{n:15} {os.path.getsize(f):6} bytes {len(z) / SR:.2f} s  begins {np.argmax(a > .1 * a.max()) / SR * 1000:3.0f} ms  peak {a.max():.2f}  LUFS {heard(z):.1f}  under 200 Hz {100 * p[q < 200].sum() / p.sum():2.0f} %  over 6 kHz {100 * p[q > 6000].sum() / p.sum():2.0f} %  middle {(p * q).sum() / p.sum():.0f} Hz')
    print(total, 'bytes')
