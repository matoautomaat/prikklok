"""On top of storm_kit.py, for the tracks 8, 47, 48 and 49: a blow that is laid exactly on its cue, ears under water, a lake that sings, and an end that is as loud as the others.
Run: ULT_WORK=... ULT_LIB=... ULT_FILMS=... python3 47.py   (ULT_FILMS/<id>.mp4: the film without sound, ULT_FILMS/<id>.json: {"from": the second of the film at which it begins})."""
import json
from storm_kit import *
from storm_kit import _c
DOCS = ROOT + '/docs/spells/'


class Cues:
    """The cues of a film (docs/spells/<name>/cues.json) by their words: cues('strikes the ground') -> second on the clock"""
    def __init__(s, name): s.j = json.load(open(f'{DOCS}{name}/cues.json')); s.long = s.j['longReal']; s.all = [(c['real'], c['heavy'], c['what']) for c in s.j['cues']]
    def __call__(s, words): l = [r for r, _, w in s.all if words in w]; assert len(l) >= 1, words; return l[0]
    def every(s, words): return [r for r, _, w in s.all if words in w]


def onset(name, near, win=.1):
    """the exact moment at which a sound begins, near a second in the recording"""
    k = (name, near, win)
    if k not in _c:
        x = np.abs(clip(name)).max(1); a = max(0, int((near - win) * SR)); y = x[a:int((near + win) * SR)]; h = 24; e = y[:len(y) // h * h].reshape(-1, h).max(1); _c[k] = (a + int(np.argmax(e > .4 * e.max())) * h) / SR
    return _c[k]


class Film(Mix):
    def hit(s, name, t, near, post, L, sp=1., bus='hit', fi=.001, fo=None, win=.1, **k):
        """a blow: the beginning of the sound that lies near `near` in the recording falls on t"""
        o = onset(name, near, win); v = sp[0] if isinstance(sp, tuple) else sp
        return s.add(name, t, o, min(.004, o / v), post, L, sp, fi=fi, fo=post * .6 if fo is None else fo, bus=bus, **k)
    def under(s, a, b, hz=420, soft=.05):
        """ears under water from a to b"""
        g = np.clip((np.arange(s.n + SR) / SR - a) / soft + 1, 0, 1) * np.clip((b - np.arange(s.n + SR) / SR) / soft + 1, 0, 1)
        for k in ('bed', 'fx', 'hit', 'valley'): x = s.bus[k]; s.bus[k] = x + (filt(x, None, hz, 2) * 1.7 - x) * g[:, None]
    def sing(s, t, L, sp=1., pan=0., which=0, post=.5, **k):
        """lake ice that gives way: the high tones run ahead, the low ones come after (that is how ice carries sound), so every crack is a little falling 'piew'"""
        n, at = (('ice_pond_cracking', 1.56), ('ice_pond_cracking', 1.72), ('ice_pond_cracking', 2.22), ('ice_pond_cracking', 7.41), ('ice_boom_hydrophone', 5.40))[which]
        s.hit(n, t, at, post, L, sp, win=.05, pan=pan, **k)


def loudness(id, film, render, C, I=-16., top=-1.65):
    """writes f<id>.mp3 at the loudness of its brothers, the highest top under -1.5 dB, and lays it under the film"""
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK + '/out', exist_ok=True); wav = f'{WORK}/out/{id}.wav'; mp3 = f'{OUT}/f{id}.mp3'; g, ceil = 0., top - .3
    for _ in range(9):
        sf.write(wav, limit(render * db(g), db(ceil)), SR, 'PCM_24')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-map_metadata', '-1', '-id3v2_version', '0', mp3], check=True)
        a = lufs(mp3); d = I - a['I']; over = a['peak'] - top
        if abs(d) < .25 and over <= 0: break
        g += d * .9
        if over > 0: ceil -= over + .08
    w = f'{FILMS}/{film}'; start = json.load(open(w + '.json'))['from']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w + '.mp4', '-ss', str(start), '-i', mp3, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', f'{WORK}/out/{id}_with_sound.mp4'], check=True); os.remove(wav)
    tell(id, mp3)
