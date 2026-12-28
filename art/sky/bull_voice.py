"""WOLKENTUIN - the voice of Warlord Ashyoke. He does not speak (the owner, 27-12-2026: "remove his voice ... a roar that's suitable for a mad bull").
Made of real bulls, slowed down until they are as large as a house, with a furnace and a yard of rock round them. The recordings (docs/CREDITS.md):
  field.wav   a field with a dozen bulls, one of them furious     iNaturalist observation 68281846, CC0
  bison.mp3   a bison bull in the rut, close by                   U.S. National Park Service (yell-YELLMM8K2005914Bison), public domain
    python3 bull_voice.py <new empty folder>       fetches the two recordings into it when they are not there -> web/sky/assets/say/giant-ashyoke.mp3, web/sky/assets/roar/ashyoke.mp3
and writes the line of `ashyoke` for web/sky/combat/giant_lines.js on the screen. Needs numpy, scipy, ffmpeg."""
import subprocess, sys, urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
R = 32000; WEB = Path(__file__).resolve().parents[2]/'web/sky/assets'; TAU = 2*np.pi
FROM = {'field.wav': 'https://static.inaturalist.org/sounds/159343.wav', 'bison.mp3': 'https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/yell-YELLMM8K2005914Bison.mp3'}
def read(p, extra): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-af', extra, '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
band = lambda x, lo, hi, n=2: sosfilt(butter(n, [lo, hi], 'band', fs=R, output='sos'), x)
low = lambda x, f, n=2: sosfilt(butter(n, f, 'low', fs=R, output='sos'), x)
high = lambda x, f, n=2: sosfilt(butter(n, f, 'high', fs=R, output='sos'), x)
norm = lambda x, p=.9: x*p/(np.abs(x).max() + 1e-9)
axis = lambda d: np.arange(int(R*d))/R
line = lambda t, *p: np.interp(t, [a for a, _ in p], [b for _, b in p])
def even(x, ms=60, k=.6): # the loud and the soft of an old recording come closer together
    n = int(R*ms/1000); e = np.sqrt(np.convolve(x**2, np.ones(n)/n, 'same')) + .02*np.abs(x).max(); return x/e**k
def slow(x, *speeds): # speeds: how fast it runs, from its beginning to its end: lower and longer below 1
    v = np.interp(np.linspace(0, 1, len(x)), np.linspace(0, 1, len(speeds)), speeds); at = np.concatenate([[0], np.cumsum(1/v)]); return np.interp(np.arange(int(at[-1])), at[:-1], x)
def edge(x, a=.02, b=.12):
    x = x.copy(); i, j = int(a*R), min(len(x) - 1, int(b*R)); x[:i] *= np.linspace(0, 1, i)**1.5; x[-j:] *= np.linspace(1, 0, j)**1.5; return x
def mix(*parts): # (sound, at seconds, how loud)
    o = np.zeros(max(int(at*R) + len(s) for s, at, _ in parts)); [o.__setitem__(slice(int(at*R), int(at*R) + len(s)), o[int(at*R):int(at*R) + len(s)] + s*k) for s, at, k in parts]; return o
def rock(x, g, secs=1.2, wet=.4, dark=1700): # the yard answers
    t = axis(secs); i = low(g.standard_normal(len(t))*np.exp(-t*6.5/secs), dark); i[:int(.03*R)] *= .1; i /= np.sqrt((i**2).sum()); return np.concatenate([x, np.zeros(len(t) - 1)]) + wet*fftconvolve(x, i)
drive = lambda x, k: np.tanh(norm(x, 1)*k)/np.tanh(k)
def under(x, k=.5): # an octave under it, that follows its loudness: weight on a good speaker, a growl on a phone
    e = low(np.abs(x), 14); half = np.sign(np.sin(np.pi*np.cumsum(np.diff(np.sign(low(x, 260)), prepend=0) > 0))+.5); f = low(low(np.where(half > 0, 1., -1.)*low(np.abs(x), 300), 420), 420); return x + k*norm(f, np.abs(x).max())*norm(e, 1)

def main():
    d = Path(sys.argv[1]); d.mkdir(parents=True, exist_ok=True)
    for f, u in FROM.items():
        if not (d/f).exists(): urllib.request.urlretrieve(u, d/f)
    g = np.random.default_rng(43); F = read(d/'field.wav', 'highpass=f=80,afftdn=nr=18:nf=-34,lowpass=f=6500'); B = read(d/'bison.mp3', 'highpass=f=60,afftdn=nr=10:nf=-45')
    field = lambda a, b, *v: norm(edge(even(slow(F[int(a*R):int(b*R)], *v)))); bison = lambda a, b, *v: norm(edge(even(slow(B[int(a*R):int(b*R)], *v), k=.4)))
    def fire(sec): t = axis(sec); return norm(low(high(g.standard_normal(len(t)), 120), 900))*line(t, (0, 0), (.25*sec, 1), (.7*sec, .7), (sec, 0))
    def snort(sec=.42, deep=1.): # air through a nose as wide as a bucket: twice, wet
        t = axis(sec); e = line(t, (0, 0), (.02, 1), (.12, .75), (.6*sec, .35), (sec, 0)); flap = 1 - .55*(.5 + .5*np.sin(TAU*np.cumsum(line(t, (0, 46), (sec, 24)))/R)); n = g.standard_normal(len(t))
        return norm((band(n, 260*deep, 900*deep) + .7*band(n, 1300*deep, 3400*deep) + .25*high(n, 4200))*e*flap)
    def scrape(sec=.62): # a hoof that tears over the slag, and the grit that flies
        t = axis(sec); n = g.standard_normal(len(t)); e = line(t, (0, 0), (.05, .7), (.55*sec, 1), (.8*sec, .5), (sec, 0)); x = band(n, 500, 2600)*e*(.35 + .65*np.clip(low(g.standard_normal(len(t)), 45)*14, -1, 1)**2); 
        for _ in range(26): i = int(R*sec*(.2 + .75*g.random())); k = min(500, len(t) - i); x[i:i + k] += g.normal()*2.2*np.sin(TAU*(1500 + 3200*g.random())*np.arange(k)/R)*np.exp(-np.arange(k)/60)
        return norm(x)
    roar = lambda x, k=2.6, heat=.12: drive(under(high(x, 70)), k) + heat*fire(len(x)/R)[:len(x)]
    S = {}
    # the huge one: from the ground up, two bulls in one throat, and it breaks at the end
    S['start'] = rock(roar(mix((bison(1.6, 2.72, .5, .62, .5), .0, 1.), (field(40.45, 41.35, .42, .56, .4), .12, .8), (bison(5.6, 6.15, .42, .36), 1.75, .55)), 3.), g, 1.4, .5)
    S['act2'] = rock(mix((snort(.4), 0, .5), (roar(mix((field(33.55, 34.2, .56, .66, .5), 0, .9), (bison(5.62, 6.15, .52, .6, .46), .03, .9)), 2.8), .34, 1), (roar(field(36.1, 36.75, .5, .58, .42), 3.), 1.36, .85)), g, 1., .42)
    # out of his mind: short, short, and then all of it, lower than before
    S['act3'] = rock(mix((roar(field(37.5, 38.05, .66, .6), 3.4), 0, .75), (roar(field(38.95, 39.5, .62, .54), 3.6), .74, .85), (roar(mix((bison(1.6, 2.72, .4, .54, .36), 0, 1.), (field(40.45, 41.35, .36, .5, .34), .08, .9)), 4.2, .2), 1.5, 1)), g, 1.5, .5)
    S['great'] = rock(mix((snort(.34, .8)[::-1], 0, .4), (roar(mix((bison(5.62, 6.15, .44, .54, .4), 0, 1), (field(34.8, 35.45, .42, .56, .4), .05, .8)), 3.8, .2), .3, 1)), g, 1.1, .46)
    # the call: long and open, and three answer it from under the slag
    S['herd'] = rock(mix((roar(mix((field(40.45, 41.35, .4, .5, .54), 0, 1), (bison(1.7, 2.6, .46, .5, .56), .06, .7)), 2.6), 0, 1), (low(field(26.0, 26.6, .7), 900), 1.95, .34), (low(field(29.9, 30.5, .62), 900), 2.35, .3), (low(field(31.1, 31.75, .76), 1000), 2.8, .34)), g, 1.5, .55, 1500)
    S['snort'] = rock(mix((snort(.4), 0, 1), (snort(.34, .85), .44, .8)), g, .35, .2); S['scrape'] = rock(mix((scrape(), 0, 1), (snort(.4), .42, .75)), g, .4, .2)
    o = [np.zeros(int(.1*R))]; at = .1; say = {}
    for k, x in S.items():
        x = high(x, 75); x = x if k in ('snort', 'scrape') else x + 1.5*band(x, 380, 2400) - .35*low(x, 170) # a phone gives nothing below 200 Hz: his weight has to lie above it
        n = np.nonzero(np.abs(x) > .012*np.abs(x).max())[0][-1]; x = edge(x[:n], .003, .25); want = .2 if k in ('snort', 'scrape') else .31; e = np.sqrt(np.sort(x**2)[len(x)//3:].mean()); x = np.tanh(x*want/e*1.15)/1.15; x = norm(x, min(.89, np.abs(x).max()))
        say[k] = [round(at, 3), round(len(x)/R, 3)]; o += [x, np.zeros(int(.12*R))]; at += len(x)/R + .12
        F2 = np.abs(np.fft.rfft(x))**2; q = np.fft.rfftfreq(len(x), 1/R); c = np.cumsum(F2)/F2.sum(); print(f'{k:7s} {len(x)/R:5.2f} s  rms {20*np.log10(np.sqrt((x**2).mean())):6.1f} dB  peak {20*np.log10(np.abs(x).max()):5.1f}  above 200 Hz {F2[q > 200].sum()/F2.sum():.0%}  half of it below {q[np.searchsorted(c, .5)]:.0f} Hz')
    def write(x, p, rate): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', '-fflags', '+bitexact', str(p)], input=x.astype('<f4').tobytes(), check=True); print(p.name, p.stat().st_size)
    x = np.concatenate(o); write(x, WEB/'say/giant-ashyoke.mp3', '44k'); a, n = say['start']; write(np.concatenate([np.zeros(200), x[int(a*R):int((a + n)*R)]]), WEB/'roar/ashyoke.mp3', '56k')
    print('  ashyoke: { ' + ', '.join(f'{k}: [{a}, {b}]' for k, (a, b) in say.items()) + ' },')
main()
