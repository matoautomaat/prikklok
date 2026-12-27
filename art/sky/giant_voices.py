#!/usr/bin/env python3
"""WOLKENTUIN: the voices of the eleven giants. Own work, nothing recorded, nothing from another game.
Eight are animals: throats made here by formula. Three can speak (Ashyoke, the Empress, Holle): short Japanese lines, written for this game,
spoken by the free voice model Kokoro (Apache 2.0) on this machine, and then made larger here.

  python3 art/sky/giant_voices.py <folder with model.onnx and voices.bin> [giants]     needs numpy, scipy, onnxruntime, ffmpeg

Writes web/sky/assets/say/giant-<id>.mp3 and, for all of them together, web/sky/combat/giant_lines.js (where each roar stands in its file, and the words below it).
Four roars each: start, act2, act3, great. Then: node art/sky/files.mjs"""
import json, os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, fftconvolve, iirpeak, lfilter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', '..', 'web', 'sky'); R = 24000
def curve(points, n): x, y = zip(*points); return np.interp(np.linspace(0, 1, n), x, y)
def band(s, lo, hi): return sosfilt(butter(2, [lo, hi], 'bandpass', fs=R, output='sos'), s)
def low(s, f): return sosfilt(butter(2, f, 'lowpass', fs=R, output='sos'), s)
def high(s, f): return sosfilt(butter(2, f, 'highpass', fs=R, output='sos'), s)
def norm(s, peak=.9): return s * peak / (np.abs(s).max() + 1e-9)
def edges(s, a=.012, b=.06): s = s.copy(); i, j = int(a * R), int(b * R); s[:i] *= np.linspace(0, 1, i); s[-j:] *= np.linspace(1, 0, j); return s
def cave(s, rng, wet=.25, long=.9): # the rock round it answers
    n = int(long * R); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / R * 6 / long); ir[:int(.02 * R)] = 0; w = fftconvolve(s, low(ir, 2600)); s = np.concatenate([s, np.zeros(n - 1)]); return norm(s) + wet * norm(w)
def add(*parts): # (sound, at seconds, how loud)
    n = max(int(t * R) + len(s) for s, t, _ in parts); o = np.zeros(n)
    for s, t, g in parts: i = int(t * R); o[i:i + len(s)] += g * s
    return o

def throat(rng, sec, pitch, shut, wide, rough=.6, breath=.5, shake=.03, env=((0, 0), (.06, 1), (.6, .9), (1, 0)), flutter=34):
    """A throat: a rough pulse, and a mouth that opens from the resonances `shut` to `wide` and closes again. Each resonance: Hz, width, loudness."""
    n = int(sec * R); f = curve(pitch, n) * (1 + shake * norm(low(rng.standard_normal(n), 11), 1)); ph = np.cumsum(f) / R
    puls = sum(np.sin(2 * np.pi * ph * h) / h ** .75 for h in range(1, 26) if h * f.max() < R * .45); half = sum(np.sin(np.pi * ph * h) / h for h in (1, 3, 5, 7))
    tear = 1 - rough * (.5 + .5 * norm(low(rng.standard_normal(n), flutter), 1)); air = rng.standard_normal(n) * (.4 + .6 * np.maximum(0, np.sin(2 * np.pi * ph)))
    src = (norm(puls) + .5 * rough * norm(half)) * tear + breath * .5 * air; bank = lambda l: sum(g * lfilter(*iirpeak(q, q / w, fs=R), src) for q, w, g in l)
    m = curve([(0, 0), (.28, 1), (.62, .85), (1, .1)], n); return edges(norm(np.tanh(2.2 * norm(bank(shut) * (1 - m) + bank(wide) * m + .12 * src))) * curve(env, n))
def hiss(rng, sec, lo, hi, env): n = int(sec * R); return norm(band(rng.standard_normal(n), lo, hi)) * curve(env, n)
def clicks(rng, sec, rate, f, env): # joints over stone
    n = int(sec * R); o = np.zeros(n); t = 0
    while t < sec - .03: k = int(.02 * R); i = int(t * R); q = np.arange(k) / R; o[i:i + k] += np.sin(2 * np.pi * f * (.8 + .5 * rng.random()) * q) * np.exp(-q * 260) * (.4 + .6 * rng.random()); t += (.7 + .6 * rng.random()) / np.interp(t / sec, *zip(*rate))
    return norm(o) * curve(env, n)
def bell(sec, f=233): t = np.arange(int(sec * R)) / R; return norm(sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-k * t) for r, g, k in ((1, .8, 1.5), (2.01, .55, 2.1), (2.42, .34, 2.6), (3.02, .28, 3.4), (4.15, .2, 5))))

# ---- the animals: what each of them does with a throat. k: 0 at the start of the fight, 1 and 2 a new act, 3 its great blow
UP = ((0, 0), (.08, .7), (.3, 1), (.7, .85), (1, 0))
def nian(g, k): # a burnt lion: a long roar that breaks, and two short breaths after it
    b = (92, 104, 116, 84)[k]; s = [2.1, 1.7, 1.9, 1.6][k]; a = throat(g, s, [(0, b), (.25, b * 1.55), (.6, b * 1.35), (1, b * .7)], [(300, 120, 1), (800, 260, .5)], [(560, 170, 1), (1180, 300, .8), (2500, 600, .35)], .75, .6, env=UP)
    return add((a, 0, 1), *([] if k == 3 else [(throat(g, .42, [(0, b * .9), (1, b * .6)], [(300, 120, 1)], [(430, 150, 1), (950, 260, .4)], .8, .9), s - .1 + i * .42, .5 - .15 * i) for i in range(2 if k == 0 else 1)]))
def krakel(g, k): # roof tiles that rub, and a cry between its jaws
    s = [1.9, 1.5, 1.8, 1.5][k]; b = (260, 300, 340, 280)[k]; a = throat(g, s, [(0, b), (.3, b * 1.7), (.7, b * 1.4), (1, b)], [(900, 300, 1)], [(1450, 350, 1), (2700, 500, .7), (520, 160, .5)], .9, .8, flutter=70, env=UP)
    return add((clicks(g, s + .5, [(0, 16), (.4, 60), (1, 20)], 2100, [(0, .3), (.2, 1), (1, 0)]), 0, .55), (a, .25, .9), (throat(g, s, [(0, 74), (.4, 96), (1, 60)], [(260, 110, 1)], [(420, 140, 1)], .8, .3), .25, .5))
def diepbek(g, k): # from under the water
    s = [2.5, 2, 2.2, 1.9][k]; b = (52, 58, 66, 50)[k]; a = throat(g, s, [(0, b), (.35, b * 1.5), (1, b * .8)], [(190, 80, 1), (420, 140, .6)], [(310, 110, 1), (680, 190, .9), (1500, 420, .25)], .85, .4, flutter=17, env=UP)
    n = len(a); q = np.arange(n) / R; return add((a * (.72 + .28 * np.sin(2 * np.pi * (8 + 3 * q) * q)), 0, 1), (hiss(g, s, 300, 1500, [(0, 0), (.4, 1), (1, 0)]), .1, .16))
def donderwiek(g, k): # a cry above the clouds, and the thunder that comes after it
    s = [1.5, 1.2, 1.4, 1.2][k]; b = (520, 580, 640, 560)[k]; a = throat(g, s, [(0, b * .8), (.18, b * 1.5), (.55, b * 1.35), (1, b * .6)], [(1100, 400, 1)], [(1500, 420, 1), (2900, 600, .8), (760, 220, .6)], .55, .7, .02, flutter=52)
    n = int(1.7 * R); q = np.arange(n) / R; t = norm(low(g.standard_normal(n), 420) * (np.exp(-2.4 * q) * (.5 + .5 * np.abs(norm(low(g.standard_normal(n), 9), 1))))); return add((a, 0, .9), (throat(g, s, [(0, 120), (.3, 170), (1, 90)], [(340, 130, 1)], [(620, 180, 1)], .7, .3), .03, .4), (t, s * .55, .75))
def plough(g, k): # three grunts, and then all of it
    s = [1.5, 1.2, 1.5, 1.2][k]; b = (128, 140, 156, 130)[k]; many = [3, 1, 2, 0][k]; gr = lambda i: throat(g, .24, [(0, b * .8), (1, b * .55)], [(330, 130, 1)], [(520, 170, 1), (1200, 300, .5)], .9, 1, env=((0, 0), (.15, 1), (1, 0)))
    a = throat(g, s, [(0, b), (.25, b * 2.1), (.6, b * 1.8), (1, b * .8)], [(420, 150, 1)], [(720, 210, 1), (1500, 320, .9), (2700, 520, .4)], .8, .7, flutter=46, env=UP); return add(*[(gr(i), i * .3, .75) for i in range(many)], (a, many * .3, 1))
def bellhart(g, k): # a stag in autumn, and its cracked bell
    s = [2, 1.6, 1.9, 1.5][k]; b = (150, 168, 186, 158)[k]; a = throat(g, s, [(0, b), (.22, b * 1.9), (.65, b * 1.75), (1, b * .8)], [(480, 160, 1)], [(700, 190, 1), (1250, 260, .8), (2300, 480, .3)], .5, .55, .025, env=UP); return add((a, 0, 1), (bell(2), s * .35, .34))
def croaker(g, k): # its throat fills, and lets go
    def one(sec, b): return throat(g, sec, [(0, b), (.6, b * 1.35), (1, b * 1.1)], [(300, 90, 1), (700, 160, .5)], [(420, 100, 1), (980, 190, .9), (1900, 380, .3)], .95, .25, .015, flutter=26, env=((0, 0), (.1, .7), (.75, 1), (1, 0)))
    l = [(.7, 30), (.55, 34), (1.1, 32)], [(.5, 36), (.9, 36)], [(.45, 40), (.45, 42), (1.2, 40)], [(1.2, 28)]; o, t = [], 0
    for sec, b in l[k]: o.append((one(sec, b), t, 1)); t += sec + .08
    return add(*o)
def skerrok(g, k): # a chest like a cave, and the sea in it
    s = [2.8, 2.2, 2.5, 2][k]; b = (58, 64, 72, 54)[k]; a = throat(g, s, [(0, b), (.4, b * 1.6), (.7, b * 1.4), (1, b * .75)], [(170, 70, 1), (390, 130, .6)], [(280, 100, 1), (610, 170, .9), (1250, 320, .4)], .6, .4, flutter=21, env=UP); return add((a, 0, 1), (hiss(g, s + .5, 400, 3200, [(0, 0), (.55, 1), (1, 0)]), .2, .2))
def uninvited(g, k): # no words: a long breath through closed lips, a thread that is drawn over an edge, and a clock that ticks once more and stops
    s = [2.6, 2, 2.3, 1.8][k]; b = (196, 220, 247, 185)[k]; f = [(0, b), (.18, b * 1.19), (.5, b * 1.12), (.8, b * .94), (1, b * .75)]; a = throat(g, s, f, [(310, 90, 1), (820, 160, .5)], [(420, 120, 1), (980, 200, .7), (2500, 420, .22)], .22, .55, .018, env=UP, flutter=9)
    n = int(s * R); p = np.cumsum(curve(f, n) * 1.498 * (1 + .006 * np.sin(np.arange(n) / R * 36))) / R; bow = norm(band(sum(np.sin(2 * np.pi * p * h) / h for h in range(1, 14)) * (.7 + .3 * norm(low(g.standard_normal(n), 60), 1)), 500, 5200)) * curve([(0, 0), (.3, .5), (.7, 1), (1, 0)], n)
    return add((a, 0, 1), (bow, 0, .32), *[(clicks_one(g, 1500 - 300 * (i % 2)), t, .5) for i, t in enumerate((.05, .4, .75)[:3 - (k > 1)])], (bell(1.4, 311), s * .55, .16))
def clicks_one(g, f): t = np.arange(int(.09 * R)) / R; return np.sin(2 * np.pi * f * t) * np.exp(-t * 70) + .4 * g.standard_normal(len(t)) * np.exp(-t * 300)
BEASTS = dict(uninvited=uninvited, nian=nian, krakel=krakel, diepbek=diepbek, donderwiek=donderwiek, plough=plough, bellhart=bellhart, croaker=croaker, skerrok=skerrok); KEYS = ['start', 'act2', 'act3', 'great']

# ---- who can speak: kana as it is said ('|' a breath), as it is written, English, Chinese
LINES = {
    'ashyoke': dict(voice='jm_kumo', speed=.86, deep=.84, says=dict(
        start=['わが くびきから|のがれた ものわ いない。', '我が軛から、逃れた者はいない。', 'No one has ever slipped my yoke.', '从没有人，逃得出我的枷锁。'],
        act2=['くさりよ。めお、さませ！', '鎖よ、目を覚ませ！', 'Chains, wake!', '锁链啊，醒来！'],
        act3=['すべて、はいに なれ！', 'すべて、灰になれ！', 'Let it all be ash!', '一切，都化为灰烬吧！'],
        great=['てっついお、うけてみよ！', '鉄槌を、受けてみよ！', 'Now feel the hammer!', '接我这一锤！'])),
    'empress': dict(voice='jf_alpha', speed=.88, deep=.92, says=dict(
        start=['わたしの いしの したで|しずかに おねむりなさい。', '私の石の下で、静かにお眠りなさい。', 'Sleep now, quietly, beneath my stones.', '在我的石头下面，静静地睡吧。'],
        act2=['わわ とじたわ。', '輪は、閉じたわ。', 'The ring is closed.', '圆环，已经合上了。'],
        act3=['もう、あそびわ おしまい。', 'もう、遊びはおしまい。', 'No more games.', '游戏，到此为止。'],
        great=['ひゃくの あしよ、おどりなさい！', '百の足よ、踊りなさい！', 'Dance, my hundred feet!', '百足啊，起舞吧！'])),
    'holle': dict(voice='jm_kumo', speed=.76, deep=.92, ghost=True, says=dict(
        start=['このなかにわ|だれも いない。', 'この中には、誰もいない。', 'There is no one inside.', '这斗篷里，空无一人。'],
        act2=['つきお|はんぶん あげよう。', '月を、半分あげよう。', 'Here. Take half the moon.', '月亮，分你一半。'],
        act3=['よるが、みちる。', '夜が、満ちる。', 'The night is full.', '夜，满了。'],
        great=['つきわ、もう みえない。', '月は、もう見えない。', 'The moon is gone.', '月亮，已经看不见了。'])),
}
# ---- who hums and has words under it all the same: nobody speaks them. Before, English, Chinese
HUMS = {'uninvited': dict(act2=['', '', 'Sit still, dear. It only takes one stitch.', '坐好别动，亲爱的。只要缝一针。'], act3=['', '', 'I only want what everybody has. More time.', '我只想要大家都有的东西。多一点时间。'])}
A = 'a i ɯ e o'.split(); K = {}
for row, sounds in {'あいうえお': A, 'かきくけこ': 'ka kʲi kɯ ke ko'.split(), 'がぎぐげご': 'ɡa ɡʲi ɡɯ ɡe ɡo'.split(), 'さしすせそ': 'sa ɕi sɨ se so'.split(), 'ざじずぜぞ': 'ʣa ʥi zɨ ʣe ʣo'.split(), 'たちつてと': 'ta ʨi ʦɨ te to'.split(), 'だぢづでど': 'da ʥi zɨ de do'.split(), 'なにぬねの': 'na ɲi nɯ ne no'.split(),
        'はひふへほ': 'ha çi ɸɯ he ho'.split(), 'ばびぶべぼ': 'ba bʲi bɯ be bo'.split(), 'まみむめも': 'ma mʲi mɯ me mo'.split(), 'やゆよ': 'ja jɯ jo'.split(), 'らりるれろ': 'ɾa ɾʲi ɾɯ ɾe ɾo'.split(), 'わ': ['βa'], 'っ': ['ʔ']}.items(): K.update(zip(row, sounds))
K.update({'ひゃ': 'ça', 'ひょ': 'ço', 'しゃ': 'ɕa', 'しょ': 'ɕo', 'ん': 'ɴ', '。': '.', '、': ',', '！': '!', ' ': ' '})
def sounds(kana):
    o, i = '', 0
    while i < len(kana): n = 2 if kana[i:i + 2] in K else 1; o += K[kana[i:i + n]]; i += n
    return o
class Mouth:
    def __init__(self, folder):
        import onnxruntime as rt
        self.net = rt.InferenceSession(os.path.join(folder, 'model.onnx'), providers=['CPUExecutionProvider']); self.voices = np.load(os.path.join(folder, 'voices.bin')); self.names = [i.name for i in self.net.get_inputs()]
        with open(os.path.join(folder, 'vocab.json')) as f: self.vocab = json.load(f)
    def say(self, kana, voice, speed):
        lost = [c for c in sounds(kana) if c not in self.vocab]; assert not lost, lost
        t = [self.vocab[c] for c in sounds(kana)]; style = self.voices[voice][len(t)]; feed = {self.names[0]: np.array([[0, *t, 0]], np.int64), 'style': style.astype(np.float32), 'speed': np.array([speed], np.float32)}
        s = self.net.run(None, feed)[0].reshape(-1).astype(np.float64); on = np.where(np.abs(s) > .012 * np.abs(s).max())[0]; return edges(s[max(0, on[0] - 400):on[-1] + 1200], .008, .05)
def speak(mouth, q, kana, g):
    parts, t = [], 0
    for piece in kana.split('|'): s = norm(mouth.say(piece, q['voice'], q['speed'] / q['deep'])); s = resample_poly(s, 100, int(round(100 * q['deep']))); parts.append((s, t, 1)); t += len(s) / R + .22
    s = add(*parts)
    if q.get('ghost'): env = low(np.abs(s), 24); air = norm(band(g.standard_normal(len(s)), 900, 5200)) * norm(env, 1); s = add((s, 0, .8), (air, .015, .18), (s, .15, .12), (s, .31, .07)) # somebody whispers along
    elif q['voice'][1] == 'm': n = len(s); s = add((np.tanh(1.2 * s), 0, .95), (norm(throat(g, n / R, [(0, 62), (.5, 74), (1, 56)], [(230, 90, 1)], [(360, 120, 1), (760, 210, .4)], .8, .5)) * norm(low(np.abs(s), 9), 1), 0, .2)) # a furnace under his words
    else: s = add((s, 0, .9), (s, .021, .3), (hiss(g, .5, 3200, 8000, [(0, 0), (.3, 1), (1, 0)]), len(s) / R - .1, .12))
    return high(s, 70)

def main():
    folder = sys.argv[1]; who = sys.argv[2:] or [*BEASTS, *LINES]; mouth = Mouth(folder) if any(w in LINES for w in who) else None; js = os.path.join(WEB, 'combat', 'giant_lines.js'); keep = os.path.join(folder, 'table.json'); table = json.load(open(keep)) if os.path.exists(keep) else {}
    for id in who:
        o, at, row = [np.zeros(int(.1 * R))], .1, {}
        for k, key in enumerate(KEYS):
            g = np.random.default_rng([ord(c) for c in id] + [k]); s = speak(mouth, LINES[id], LINES[id]['says'][key][0], g) if id in LINES else high(BEASTS[id](g, k), 45); dry = len(s) / R
            s = cave(norm(s), g, .16 if id in LINES else .22, 1.1 if id == 'holle' else .7); s = np.tanh((1.1 if id in LINES else 1.5) * norm(s)); s = edges(norm(s, .89), .004, .2); loud = np.sqrt((s[:int(dry * R)] ** 2).mean()); s *= min(1, .24 / loud); o += [s, np.zeros(int(.12 * R))]
            row[key] = [round(at, 3), round(len(s) / R, 3)]; at += len(s) / R + .12
        s = np.concatenate(o); raw = os.path.join(folder, id + '.wav')
        with wave.open(raw, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(s, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', '-fflags', '+bitexact', os.path.join(WEB, 'assets', 'say', f'giant-{id}.mp3')], check=True)
        table[id] = row; print(id, row, os.path.getsize(os.path.join(WEB, 'assets', 'say', f'giant-{id}.mp3')), 'bytes')
    json.dump(table, open(keep, 'w'))
    text = lambda l: '[' + ', '.join(json.dumps(x, ensure_ascii=False) for x in l[1:]) + ']'
    with open(js, 'w') as f:
        f.write('// Made by art/sky/giant_voices.py, not by hand. Where each roar stands in assets/say/giant-<id>.mp3: [from, how long] in seconds. Four for each giant: at the start, two new acts, its great blow.\nexport const ROARS = {\n')
        for id, row in table.items(): f.write(f'  {id}: {{ ' + ', '.join(f'{k}: [{a}, {b}]' for k, (a, b) in row.items()) + ' },\n')
        f.write('};\n// What the three who can speak say: Japanese as it is spoken, English, Chinese.\nexport const WORDS = {\n')
        for id, q in [*LINES.items(), *((id, dict(says=l)) for id, l in HUMS.items())]: f.write(f'  {id}: {{\n' + ''.join(f'    {k}: {text(l)},\n' for k, l in q['says'].items()) + '  },\n')
        f.write('};\n')
main()
