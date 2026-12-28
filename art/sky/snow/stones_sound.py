"""The singing stones of the snow quest: every sound of them, in one file.  python3 art/sky/snow/stones_sound.py [--check] [--demo file.mp3]
Five tones of ice glass, a dull one, a low hum, the crack of the ice (all worked out here) and six lines of her own voice, cut from our own song (web/sky/assets/snow_song.mp3).
The notes stand in web/sky/echo/snow/stones_tune.js; --check reads the pitch out of the recording again and compares. Writes web/sky/assets/say/stones.mp3 and web/sky/echo/snow/stones_sounds.js.
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(HERE+'/../../..'); SONG = ROOT+'/web/sky/assets/snow_song.mp3'; SR = 32000; PAD = .2; R = np.random.default_rng(7)
def table():
    js = "import('file://%s/web/sky/echo/snow/stones_tune.js').then(m=>console.log(JSON.stringify({T:m.TONES,L:m.LINES,S:m.SLOW})))" % ROOT
    return json.loads(subprocess.check_output(['node', '-e', js]))
def read(sr, ch): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', SONG, '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-']), np.float32).reshape(-1, ch).astype(float)
def hz(m): return 440*2**((m-69)/12)
def write(x, out):
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        w = wave.open(f.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1)*32767).astype('<i2').tobytes()); w.close()
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '72k', out])
def room(x, len_=1.6, wet=.22): # a small hall of ice behind it
    n = int(SR*len_); t = np.arange(n)/SR; h = R.normal(size=n)*np.exp(-t*4.2)*np.minimum(1, t/.012); F = np.fft.rfftfreq(n, 1/SR); H = np.fft.rfft(h)/(1+(F/2600)**2); h = np.fft.irfft(H, n); h /= np.sqrt((h**2).sum())
    N = len(x)+n; q = np.fft.irfft(np.fft.rfft(x, N)*np.fft.rfft(h, N), N); return np.r_[x, np.zeros(n)]+wet*q
def tone(m, len_=2.6):
    f = hz(m+12); t = np.arange(int(SR*len_))/SR; y = np.zeros_like(t)
    for r, g, d, b in [(1, 1, 1.15, .7), (2.003, .30, .75, 1.1), (3.01, .10, .4, 0), (2.76, .10, .32, 0), (5.42, .05, .14, 0), (.5, .12, .9, 0)]: y += g*np.exp(-t/d)*np.sin(2*np.pi*f*r*t+(.25*np.sin(2*np.pi*4.3*t) if b else 0))
    y *= np.minimum(1, t/.004); y += .05*np.exp(-t/.012)*R.normal(size=len(t)); y = room(y)[:int(SR*3.1)]; y *= np.minimum(1, (len(y)-np.arange(len(y)))/(SR*.4)); return y/np.abs(y).max()*.62
def dull():
    t = np.arange(int(SR*.6))/SR; y = np.exp(-t/.11)*np.sin(2*np.pi*(116*t-18*t*t))+.35*np.exp(-t/.05)*np.sin(2*np.pi*171*t)+.10*np.exp(-t/.02)*R.normal(size=len(t)); y *= np.minimum(1, t/.004); return y/np.abs(y).max()*.42
def hum(): # it comes round without a click: whole turns only
    L = 6; t = np.arange(int(SR*L))/SR; y = np.zeros_like(t)
    for m, g in [(56, .5), (63, .34), (68, .22), (60, .14)]: v = round(hz(m)*L)/L; y += g*np.sin(2*np.pi*v*t)*(.62+.38*np.sin(2*np.pi*t*(1+m % 3)/L+m))
    return y/np.abs(y).max()*.3
def crack():
    n = int(SR*1.5); y = np.zeros(n); t = np.arange(n)/SR
    for at, g in [(0, .8), (.09, .4), (.17, .55), (.30, .5), (.42, 1), (.47, .7)]: # a few sharp breaks
        i = int(at*SR); k = np.arange(n-i)/SR; y[i:] += g*np.exp(-k/.018)*R.normal(size=n-i)
    F = np.fft.rfftfreq(n, 1/SR); y = np.fft.irfft(np.fft.rfft(y)*(F/(F+700))/(1+(F/6500)**2), n)
    for i in range(26): # and small pieces that ring as they fall
        a = .42+.75*R.random()**1.3; f = 1500+3800*R.random(); k = np.maximum(0, t-a); y += (t > a)*.13*np.exp(-k/.09)*np.sin(2*np.pi*f*k)*(1-a/1.5)
    y = room(y, .9, .3)[:int(SR*1.9)]; y *= np.minimum(1, (len(y)-np.arange(len(y)))/(SR*.3)); return y/np.abs(y).max()*.6
def line(x, cut):
    a, b = [int((c+PAD)*SR) for c in cut]; y = x[a:b].copy(); i, o = int(.05*SR), int(.45*SR); y[:i] *= np.linspace(0, 1, i)**2; y[-o:] *= np.linspace(1, 0, o)**1.5; return y*.95
def check(D):
    sr, N, NF = 22050, 2048, 16384; r = read(sr, 2); w = np.hanning(N); mids = np.arange(54, 66.01, .1); bad = 0
    def f0(t):
        i = int((t+PAD)*sr)-N//2; a, b = (np.fft.rfft(r[i:i+N, k]*w, NF) for k in (0, 1)); m = np.sqrt(np.maximum(0, np.minimum(abs(a), abs(b))-.6*abs(a-b))); v = []
        for n in mids: f = hz(n); v.append(sum(.9**(h-1)*(m[int(round(f*h*NF/sr))]-.5*m[int(round(f*(h-.5)*NF/sr))]) for h in range(1, 13)))
        return mids[int(np.argmax(v))]
    for l in D['L']:
        e = [n[0] for n in l['notes']]+[l['cut'][1]-.3]; print(l['zh'])
        for k, (t, s) in enumerate(l['notes']):
            p = np.array([f0(q) for q in np.arange(t+.02, min(e[k+1], t+1.1), .02)]); want = D['T'][s]; share = float(np.mean(abs(p-want) < .6)); near = [round(float(q)) for q in p]; others = {m: round(near.count(m)/len(near), 2) for m in set(near)}; ok = share >= .2; bad += not ok
            print('   %-3s %6.2f s  midi %d  heard %3d%% of the time%s   %s' % (l['zh'].replace('，', '')[k], t, want, share*100, '' if ok else '   <-- LOOK', dict(sorted(others.items(), key=lambda q: -q[1])[:3])))
    return bad
def main():
    D = table(); x = read(SR, 1)[:, 0]
    if '--check' in sys.argv: sys.exit(1 if check(D) else 0)
    S = {f'tone{i}': tone(m) for i, m in enumerate(D['T'])}; S |= {'dull': dull(), 'hum': hum(), 'crack': crack()}; S |= {f'line{i}': line(x, l['cut']) for i, l in enumerate(D['L'])}
    if '--demo' in sys.argv: # as you hear it in the game: our tones, then her voice; three rounds, a breath between
        out = np.zeros(int(SR*46)); at = .4
        for i, l in enumerate(D['L'][:3]):
            for t, s in l['notes']: a = int((at+(t-l['notes'][0][0])*D['S'][i])*SR); y = S[f'tone{s}']; out[a:a+len(y)] += y*.8
            at += (l['notes'][-1][0]-l['notes'][0][0])*D['S'][i]+2.0; a = int(at*SR); y = S[f'line{i}']; out[a:a+len(y)] += y; at += len(y)/SR+.9
        out = out[:int(at*SR)]; print('loudest', abs(out).max()); return write(out/max(1, abs(out).max()/.95), sys.argv[sys.argv.index('--demo')+1])
    out, at, idx = [], 0, {}
    for k, y in S.items(): out += [np.zeros(int(.12*SR)), y]; idx[k] = (at+int(.12*SR), len(y)); at += int(.12*SR)+len(y)
    f = ROOT+'/web/sky/assets/say/stones.mp3'; write(np.concatenate(out+[np.zeros(int(.2*SR))]), f)
    open(ROOT+'/web/sky/echo/snow/stones_sounds.js', 'w').write('// Written by art/sky/snow/stones_sound.py: where each sound of the singing stones begins in assets/say/stones.mp3 and how long it is, in seconds.\nexport const SOUNDS = {\n'+''.join(f'  {k}: [{a/SR:.3f}, {n/SR:.3f}],\n' for k, (a, n) in idx.items())+'};\n'); print(os.path.getsize(f)//1024, 'kB', at/SR, 's')
if __name__ == '__main__': main()
