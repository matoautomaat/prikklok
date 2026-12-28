"""《林子醒了》 "The Forest Awakes": the song of the second film of the Hundred-Year Night, made ready for the game.
   ROSE_LIB=... python3 art/sky/music/rose_song.py [out.wav] [--listen vocals.wav]       (ROSE_LIB: docs/ROSE-SOUND-SOURCES.md)
The song (rose_song_original.mp3: own words, made for this game with a paid music generator, approved by the owner) stays as it is, voice and melody untouched and not shifted: T = second in the recording.
Under it, softly, our own: wind in the dark opening, the drop and its crown of water just before the first word, one bird or a little water in the gaps between two lines, a swell into the full orchestra at 31.75, and birds
and water when she has ended. A gate closes everything of ours while she sings. The file begins PAD s before T = 0 and rings on for TAIL s after 75, so that the film can end in the awake day.
--listen vocals.wav (the voice alone, from a free stem separator such as demucs): measures how far her mouth is open and writes web/sky/echo/rose/words.js with rose_times.json"""
import json, subprocess, sys
from pathlib import Path
sys.dont_write_bytecode = True; HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]; sys.path.insert(0, str(HERE.parent / 'rose_sound'))
import numpy as np, soundfile as sf
D = json.loads((HERE / 'rose_times.json').read_text()); PAD, END, TAIL = .2, 75., 2.4; TOUCH = 9.30


def words(vocals):
    x, sr = sf.read(vocals, always_2d=True); x = x.mean(1); h = int(.1 * sr); e = np.array([np.sqrt((x[max(0, i * h - h // 2):i * h + h // 2] ** 2).mean()) for i in range(int(END * 10))]); e = np.clip((20 * np.log10(e + 1e-6) + 34) / 22, 0, 1)
    say = np.zeros(len(e), bool)
    for l in D['lines']: say[int(l[0] * 10):int(l[1] * 10) + 1] = True
    k = np.round(9 * np.where(say, e, 0) ** 1.2).astype(int); q = lambda s: "'" + s.replace("'", "\\'") + "'"
    out = '''// Written by art/sky/music/rose_song.py from art/sky/music/rose_times.json, not by hand: the words of 《林子醒了》 "The Forest Awakes", measured in the recording. T = second of the song = second of the film.
export const LINES = [ // [from, to, zh, pinyin, en, [start of every syllable]]
''' + ''.join(f"  [{l[0]}, {l[1]}, {q(l[2])}, {q(l[3])}, {q(l[4])}, {json.dumps(l[5])}],\n" for l in D['lines']) + f'''];
const M = '{"".join(map(str, k))}'; // how far her mouth is open, ten times a second, 0..9
export const lineAt = T => LINES.find(l => T >= l[0] - .1 && T < l[1]) || null;
export function mouth(T) {{ const i = Math.max(0, T * 10), a = Math.floor(i), v = n => (+M[n] || 0) / 9; return v(a) + (v(a + 1) - v(a)) * (i - a); }} // 0..1
'''
    (ROOT / 'web/sky/echo/rose/words.js').write_text(out)


def make(wav=None, game=True):
    from orchestra import Orchestra, SR, filt, loud, pack
    from nature import clip, struck
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(HERE / 'rose_song_original.mp3'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; o = np.frombuffer(raw, '<f4').reshape(-1, 2).T.astype(float); n = int((PAD + END + TAIL) * SR); song = np.zeros((2, n)); i = int(PAD * SR); m = min(o.shape[1], n - i); song[:, i:i + m] = o[:, :m]
    A, B = Orchestra(PAD + END + TAIL), Orchestra(PAD + END + TAIL); nat = lambda name, t, v, pan=0., O=A, **k: O.put(clip(name, **k), PAD + t, v, pan, .15)
    nat('wind', 0, .22, cut=(28, 38.6), fade=(1.2, 4), low=1700); nat('wind', 24.2, .22, cut=(70, 77.7), fade=(5.5, .5), high=300)
    nat('stream', 15.9, .30, cut=(40, 41.1), fade=(.3, .4)); nat('thrush', 23.45, .20, .4, cut=(33.6, 34.5), fade=(.08, .2)); nat('birds', 38.75, .30, cut=(38, 38.7), fade=(.15, .2)); nat('birds', 53.8, .30, cut=(43, 43.7), fade=(.15, .2)); nat('thrush', 61.2, .16, -.4, cut=(62, 62.7), fade=(.08, .2))
    nat('birds', 69.2, .34, cut=(12, 20.2), fade=(3, 2.6)); nat('stream', 69.6, .16, cut=(50, 57.8), fade=(3.5, 2.6)); nat('thrush', 71.2, .12, .4, cut=(5.4, 8.6), fade=(.4, .6))
    # the swell: free, for it has to carry her last note into the orchestra. D is the key of the song
    B.one('suscymb1-cresc-median', PAD + 31.75 - 2.62, .20, .1, .4, cut=2.8, rel=.25); B.play('TimpaniRolls', 45, PAD + 30.45, 1.25, .16, 0, .4, .5, .2, swell=(.2, .6, 1.4))
    s = [m for m in range(62, 99) if (m - 62) % 12 in (0, 2, 4, 7, 9)]
    for j, m in enumerate(s): B.play('Harp', m, PAD + 30.95 + .8 * (j / len(s)) ** .9, 1.2, .16 * (.5 + .5 * j / len(s)), -.3 + .5 * j / len(s), .45, rel=.7)
    # the drop: it is what she sings of (the painted film brings its own)
    for name, dt, v in (('drop', 0, .50), ('crown', .03, .16)) if game else (): B.put(struck(name, fade=(.002, .5)) if name == 'drop' else struck(name, cut=(0, 1.1), fade=(.002, .7)), PAD + TOUCH + dt, v, 0, .3)
    B.box(98, PAD + TOUCH, .10, 0, .9); B.box(90, PAD + 74.1, .10, .1, .9); B.box(86, PAD + 74.1, .10, -.1, .9)
    g = np.ones(n); u = np.arange(n) / SR - PAD
    for a, b, *_ in D['lines']: g *= 1 - np.clip((u - a + .12) / .12, 0, 1) * np.clip((b - .05 - u) / .25 + 1, 0, 1)
    gate = np.maximum(g, np.where((u > 24) & (u < 31.75), .30 * np.clip((u - 26) / 5, 0, 1), 0)); mine = A.mix(1.6) * gate + B.mix(2.4); mine[:, -int(2.6 * SR):] *= np.linspace(1, 0, int(2.6 * SR)) ** 1.4
    x = loud(song + .55 * mine, -16., .92); print('ours, against the song:', *(f'{a}-{b}: {20 * np.log10(np.sqrt((.55 * mine[:, int((a + PAD) * SR):int((b + PAD) * SR)] ** 2).mean() / (song[:, int((a + PAD) * SR):int((b + PAD) * SR)] ** 2).mean())):.0f} dB' for a, b in ((0, 1), (2, 8), (9.3, 9.8), (10, 15), (16, 16.8), (17, 23), (27, 30), (30.7, 31.7), (32, 38), (40, 46), (70, 75))))
    if wav: sf.write(wav, x.T, SR)
    if game: pack(x, str(ROOT / 'web/sky/assets/rose/song.mp3'), 112)
    return x


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--listen' in a: i = a.index('--listen'); words(a[i + 1]); del a[i:i + 2]
    make(a[0] if a else None)
