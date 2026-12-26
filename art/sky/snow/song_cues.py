"""Writes LINES and MOUTH of web/sky/echo/snow/cues.js. The times stand in one place: song_times.json beside this file.
   python3 art/sky/snow/song_cues.py                      song_times.json -> cues.js
   python3 art/sky/snow/song_cues.py --listen vocals.wav  first measure the mouth again: vocals.wav is the voice alone (any free stem separator), cut like the original recording
In song_times.json: `start` = where T = 0 lies in the recording; `lines` = [from, to, Chinese, pinyin, English, [when each syllable begins]]; `hum` = where she sings without words; `mouth` = what was measured.
Another recording: fill in the lines (a speech recogniser with word times, then a forced aligner), run --listen, and look at the beat grid: a bar must fall on T = 0, 3, 6 ..."""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; TABLE = HERE / 'song_times.json'; CUES = HERE.parents[2] / 'web/sky/echo/snow/cues.js'; STEP = 1 / 30
OPEN = dict(a=1, **{'in': .3}, ia=.95, ua=.95, ai=.9, uai=.9, ao=.85, iao=.8, ang=.9, iang=.85, uang=.85, an=.8, ian=.65, uan=.7, van=.6, e=.55, o=.6, uo=.6, ie=.55, ve=.5, ei=.5, uei=.45, ou=.55, iou=.5, eng=.5, ing=.35, iong=.4, ong=.4, en=.45, uen=.45, i=.28, u=.22, v=.22)
PLAIN = str.maketrans('āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü', 'aaaaeeeeiiiioooouuuuvvvvv')
def sound(p):  # 'xuě' -> ('x', 've')
    p = p.translate(PLAIN)
    if p in ('you', 'wo', 'yuan', 'yi'): return '', dict(you='iou', wo='uo', yuan='van', yi='i')[p]
    c = re.match(r'zh|ch|sh|[bpmfdtnlgkhjqxrzcs]?', p).group(); f = p[len(c):]
    if c in ('j', 'q', 'x') and f[0] == 'u': f = 'v' + f[1:]
    return c, dict(ui='uei', iu='iou', un='uen').get(f, f)
def listen(path, d):  # how open: the vowel she sings, as far as she is heard
    import numpy as np, soundfile as sf
    v, sr = sf.read(path); v = v.mean(1) if v.ndim > 1 else v; w = int(.05 * sr); t = np.arange(0, 96, STEP); L = []
    for x in t: i = int((x + d['start']) * sr); s = v[max(0, i - w // 2):i + w // 2]; L.append(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-6) if len(s) else -120)
    L = np.array(L); k = np.zeros(len(t)); near = np.array([L[max(0, i - 9):i + 10].max() for i in range(len(L))]); heard = np.clip((L + 38) / 14, 0, 1) * np.clip((L - near + 17) / 9, 0, 1)  # what only rings on in the room is not her mouth
    for a, b, zh, py, en, on in d['lines']:
        for i, p in enumerate(py.replace(',', '').split()):
            c, f = sound(p); s, e = on[i], on[i + 1] if i + 1 < len(on) else b; z = (t >= s - .02) & (t < e); k[z] = OPEN[f] * np.clip((t[z] - s) / .09, .35, 1)
            if c in ('b', 'p', 'm', 'f'): k[(t >= s - .05) & (t < s + .03)] = 0
    for a, b in d['hum']: k[(t >= a) & (t < b)] = .16
    m = np.convolve(k * heard, [.25, .5, .25], 'same'); m[-1] = 0; keep = [0]
    def cut(i, j):  # fewer moments, never more than .05 beside what was measured
        q = np.arange(i, j + 1); e = np.abs(m[i:j + 1] - np.interp(q, [i, j], [m[i], m[j]])); n = int(e.argmax())
        if e[n] > .05: cut(i, i + n); cut(i + n, j)
        else: keep.append(j)
    cut(0, len(t) - 1); d['mouth'] = [[round(float(t[i]), 2), round(float(m[i]), 2)] for i in keep]; return d
def dump(d): return '{\n' + ',\n'.join(f'"{k}": ' + ('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in v) + '\n]' if k == 'lines' else json.dumps(v, ensure_ascii=False)) for k, v in d.items()) + '\n}\n'
def write(d):
    r = lambda v: re.sub(r'\.?0+$', '', f'{v:.2f}') or '0'; s = CUES.read_text(); q = lambda x: "'" + x.replace("'", "\\'") + "'"
    lines = 'export const LINES = [ // [from, to, zh, pinyin, en]\n' + ''.join(f'  [{r(a)}, {r(b)}, {q(zh)}, {q(py)}, {q(en)}],\n' for a, b, zh, py, en, _ in d['lines']) + '];'
    m = [f'[{r(a)}, {r(k)}]' for a, k in d['mouth']]; mouth = 'export const MOUTH = [\n' + ''.join('  ' + ', '.join(m[j:j + 14]) + ',\n' for j in range(0, len(m), 14)) + '];'
    s = re.sub(r'export const LINES = \[.*?\n\];', lambda _: lines, s, flags=re.S); s = re.sub(r'export const MOUTH = \[.*?\n\];', lambda _: mouth, s, flags=re.S); CUES.write_text(s); print(len(d['lines']), 'lines,', len(m), 'moments of the mouth')
if __name__ == '__main__':
    d = json.loads(TABLE.read_text())
    if '--listen' in sys.argv: d = listen(sys.argv[sys.argv.index('--listen') + 1], d); TABLE.write_text(dump(d))
    write(d)
