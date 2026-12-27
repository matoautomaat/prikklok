"""Rebuilds the folder of recordings (ULT_LIB) from the tables of sources: fetches every recording from its page and cuts it the way the table says.
Run: ULT_LIB=... python3 fetch.py docs/ULT-SOUND-SOURCES-8-47-48-49.md [name,name]     It leaves alone what is already there and says what it could not get.
freesound asks programs not to walk through its pages: its CC0 clips come out of the open dataset FSD50K. A clip that is not in there you download by hand. Slowly, one after the other: the servers are not ours."""
import json, os, re, subprocess, sys, time, urllib.parse
import numpy as np, soundfile as sf
LIB = os.environ['ULT_LIB']; RAW = LIB + '/raw'; os.makedirs(RAW, exist_ok=True); FSD = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips'


def get(url, f):
    if os.path.exists(f) and os.path.getsize(f) > 2000: return f
    for k in range(4):
        code = subprocess.run(['curl', '-s', '-L', '-m', '300', '-o', f, '-w', '%{http_code}', url], capture_output=True, text=True).stdout
        if code == '200': time.sleep(.6); return f
        if os.path.exists(f): os.remove(f)
        if code in ('403', '404'): return None
        time.sleep(8 * (k + 1))


def recording(row):
    fs = re.search(r'freesound\.org/(?:s|people/[^/]+/sounds)/(\d+)', row); nps = re.search(r'https://www\.nps\.gov/\S+\.mp3', row); page = re.search(r'https://www\.nps\.gov/\S+\.htm', row); ia = re.search(r'archive\.org/details/([^\s|]+)', row)
    if fs: return get(f'{FSD}/dev/{fs[1]}.wav', f'{RAW}/fs{fs[1]}.wav') or get(f'{FSD}/eval/{fs[1]}.wav', f'{RAW}/fs{fs[1]}.wav')
    if nps: return get(nps[0], f'{RAW}/{os.path.basename(nps[0])}')
    if ia:
        j = get(f'https://archive.org/metadata/{ia[1]}', f'{RAW}/{ia[1]}.json'); l = [x for x in json.load(open(j)).get('files', []) if re.search(r'\.(wav|flac|mp3|ogg|aiff?)$', x['name'], re.I)] if j else []
        l.sort(key=lambda x: ((0 if x.get('source') == 'original' else 1) if x['name'].lower().endswith('.mp3') else 2, -float(x.get('size', 0))))
        return get(f'https://archive.org/download/{ia[1]}/' + urllib.parse.quote(l[0]['name']), f'{RAW}/{ia[1]}{os.path.splitext(l[0]["name"])[1]}') if l else None
    if page:
        h = get(page[0], f'{RAW}/{re.sub("[^a-z0-9]", "_", page[0][-40:].lower())}.html'); u = re.findall(r'["\'(]([^"\'()\s]+\.mp3)', open(h, errors='ignore').read()) if h else []
        return get(urllib.parse.urljoin(page[0], u[0]), f'{RAW}/{os.path.basename(u[0])}') if u else None


def cut(name, f, row):
<<<<<<< ours
    c = re.search(r'cut ([\d.]+)-([\d.]+)', row); hp = re.search(r'high-pass (\d+)|hp=(\d+)', row); nr = re.search(r'nr=(\d+)', row); nf = re.search(r'nf=(-\d+)', row); rate = re.search(r'rate=([\d.]+)', row); q = ['aresample=48000']
=======
    c = re.search(r'cut ([\d.]+)-([\d.]+)', row); hp = re.search(r'high-pass (\d+)|hp=(\d+)', row); nr = re.search(r'nr=(\d+)', row); rate = re.search(r'rate=([\d.]+)', row); q = ['aresample=48000']
>>>>>>> theirs
    if c: q += [f'atrim={float(c[1])}:{float(c[2])}', 'asetpts=PTS-STARTPTS']
    q.append(f'highpass=f={(hp[1] or hp[2]) if hp else 30}')
    if nr: q.append(f'afftdn=nr={nr[1]}:nf={nf[1] if nf else -40}')
    if rate: q += [f'asetrate={int(48000 * float(rate[1]))}', 'aresample=48000']
    t = f'{RAW}/cut.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', ','.join(q), '-c:a', 'pcm_s24le', t], check=True); x, sr = sf.read(t, always_2d=True); os.remove(t)
    if c: x = x / np.abs(x).max() * .85; n, m = min(len(x) // 2, 240), min(len(x) // 3, 2400); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None]
    if x.shape[1] == 2 and np.corrcoef(x[::50, 0], x[::50, 1])[0, 1] < -.6: x = x[:, :1]
    sf.write(f'{LIB}/{name}.wav', x[:, :2], sr, 'PCM_24')


if __name__ == '__main__':
    want = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
    for row in open(sys.argv[1]):
        n = re.match(r'\| ([a-z0-9_]+?)(\.wav)? \|', row)
        if not n or 'http' not in row or want and n[1] not in want or os.path.exists(f'{LIB}/{n[1]}.wav'): continue
        f = recording(row)
        if f: cut(n[1], f, row); print('ok', n[1], flush=True)
        else: print('--- NOT GOT', n[1], flush=True)
