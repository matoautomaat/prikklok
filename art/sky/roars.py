"""WOLKENTUIN - the roars of six giants (entrance of a fight: web/sky/combat/entrance_lands.js). Every sample is worked out here: a throat (a row of pulses that is
never quite even), the shape of a mouth over it (resonances that move), breath, and the place it stands in. No recording, no model, no service.
    python3 roars.py [id ...]   ->   web/sky/assets/roar/<id>.mp3   (needs numpy, scipy and ffmpeg)
A phone speaker gives nothing below 200 Hz, so the deep ones carry their weight in what lies above it."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
R, TAU = 44100, 2*np.pi
OUT = Path(__file__).resolve().parents[2]/'web/sky/assets/roar'
line = lambda t, *p: np.interp(t, [a for a, _ in p], [b for _, b in p])
def smooth(x, ms):
    n = max(1, int(R*ms/1000)); k = np.hanning(n + 2)[1:-1]; return np.convolve(np.pad(x, n, mode='edge'), k/k.sum(), 'same')[n:-n]
def band(x, lo, hi, n=2):
    return sosfilt(butter(n, [lo, min(hi, R/2.1)], 'band', fs=R, output='sos'), x)
low = lambda x, f, n=2: sosfilt(butter(n, f, 'low', fs=R, output='sos'), x)
high = lambda x, f, n=2: sosfilt(butter(n, f, 'high', fs=R, output='sos'), x)
def throat(f0, rng, shake=.03, rough=0., sub=0., soft=.012):
    """f0: pitch at every sample. shake: how uneven; rough: every other pulse weaker; sub: a slow flutter of the folds"""
    n = len(f0); j = smooth(rng.standard_normal(n), 9); j /= j.std(); f = f0*(1 + shake*j); ph = np.cumsum(f)/R; p = ph % 1
    s = np.where(p < .6, .5 - .5*np.cos(TAU*p/.6), 0)*1.0; s = np.where(p > .6, -np.exp(-(p - .6)/max(1e-3, soft*f0.mean()/60)), s) # the folds open slowly and slap shut
    k = np.floor(ph).astype(int); weak = 1 - rough*(k % 2) - rough*.5*rng.random(k.max() + 2)[k]; s = s*weak
    if sub: s = s*(1 - sub*(.5 + .5*np.sin(TAU*np.cumsum(f0*.31 + 9)/R)))
    return s - low(s, 25)
def mouth(x, forms, t):
    """forms: [(track of Hz, width, gain)]. The resonances move, so it is worked out in short pieces that lie over each other"""
    n, h = len(x), 1024; w = np.hanning(2*h); y = np.zeros(n + 2*h); xp = np.pad(x, (h, 3*h)); fr = np.fft.rfftfreq(4*h, 1/R)
    for i in range(0, n + h, h):
        a = xp[i:i + 2*h]*w; g = np.full(len(fr), .04)*np.exp(-fr/4500); k = min(n - 1, i)
        for trk, wide, gain in forms: c = trk[k]; g = g + gain/(1 + ((fr - c)/wide)**2)
        o = np.fft.irfft(np.fft.rfft(a, 4*h)*g); b = i - h
        lo, hi = max(0, b), min(len(y), b + 4*h); y[lo:hi] += o[lo - b:hi - b]
    return y[:n]
def place(x, rng, secs, wet, dark, first=.045):
    """the echo of where it stands: noise that dies away, darker the longer it lasts"""
    n = int(R*secs); t = np.arange(n)/R; i = rng.standard_normal(n)*np.exp(-t*6.9/secs); i = low(i, dark); i[:int(R*first)] *= .15; i /= np.sqrt((i**2).sum())
    return np.concatenate([x, np.zeros(n - 1)]) + wet*fftconvolve(x, i)
norm = lambda x: x/(np.abs(x).max() + 1e-9)
drive = lambda x, k: np.tanh(norm(x)*k)/np.tanh(k)
def bell(t, f, slow=1.):
    s = 0
    for r, g, k in [(1, .8, 1.5), (2.01, .55, 2.1), (2.42, .34, 2.6), (3.02, .28, 3.4), (4.15, .2, 5), (5.4, .12, 8)]: s = s + g*np.sin(TAU*f*r*t)*np.exp(-k*slow*np.maximum(t, 0)) + .4*g*np.sin(TAU*f*r*1.011*t)*np.exp(-k*slow*np.maximum(t, 0))
    return s*(t > 0)
axis = lambda d: np.arange(int(R*d))/R

def ashyoke(g): # no longer used: his roar is made of real bulls now, bull_voice.py
    """a bull as large as a house, with a furnace in him: 'mm-OOAAAH', chains that jump, and fire that is drawn in"""
    t = axis(2.5); f = line(t, (0, 58), (.18, 74), (.6, 112), (1.3, 104), (2, 70), (2.5, 52)); v = throat(f, g, .035, .35, .5) + .55*throat(f*1.498, g, .05, .3)
    m = mouth(v + .10*g.standard_normal(len(t)), [(line(t, (0, 240), (.45, 520), (1.4, 560), (2.5, 300)), 90, 1), (line(t, (0, 620), (.45, 1020), (1.4, 980), (2.5, 640)), 130, .8), (line(t, (0, 2100), (.5, 2500), (2.5, 2000)), 260, .3)], t)
    e = line(t, (0, 0), (.08, .35), (.3, .75), (.55, 1), (1.45, .95), (2.1, .4), (2.5, 0)); fire = low(high(g.standard_normal(len(t)), 90), 700)*line(t, (0, .1), (.5, .5), (1.4, .6), (2.5, 0))
    chain = sum(np.sin(TAU*q*t*(1 + .002*i))*np.exp(-7*np.maximum(t - d, 0))*(t > d) for i, (q, d) in enumerate([(1840, .3), (2630, .34), (3310, .41), (2210, .62), (2950, .71), (1970, 1.05)]))
    return place(drive(m*e, 3.2) + .16*norm(fire) + .05*chain, g, 1.3, .5, 1900)

def empress(g):
    """a shriek of two throats that do not agree, with the rattle of a hundred legs under it"""
    t = axis(2.1); f = line(t, (0, 330), (.12, 560), (.4, 930), (.9, 1010), (1.35, 800), (2.1, 390)); wob = 1 + .035*np.sin(TAU*13*t)*line(t, (0, 0), (.5, 1), (2.1, 1)); a, b = throat(f*wob, g, .025, .2, 0, .2), throat(f*wob*.707, g, .04, .45, 0, .2)
    m = mouth(a + .8*b + .22*g.standard_normal(len(t)), [(line(t, (0, 900), (.4, 1500), (2.1, 1000)), 260, 1), (line(t, (0, 2600), (.4, 3300), (2.1, 2400)), 380, .8), (line(t, (0, 5200), (2.1, 4600)), 700, .35)], t)
    m = m*(1 - .45*(.5 + .5*np.sin(TAU*np.cumsum(line(t, (0, 38), (2.1, 62)))/R))); e = line(t, (0, 0), (.05, .6), (.3, 1), (1.2, .9), (1.7, .35), (2.1, 0)); hiss = high(g.standard_normal(len(t)), 3800)*line(t, (0, .1), (.3, .5), (1.4, .6), (2.1, 0))
    legs = np.zeros(len(t)); q = 0.
    while q < 2.0:
        i = int(q*R); n = min(900, len(t) - i); s = np.arange(n)/R; legs[i:i + n] += np.sin(TAU*(900 + 1300*g.random())*s)*np.exp(-s*260)*(.4 + .6*g.random()); q += .016 + .02*g.random()
    return place(drive(m*e, 2.2) + .12*norm(hiss) + .22*norm(legs)*line(t, (0, .3), (.8, .7), (2, 1)), g, 1.5, .55, 5200)

def bellhart(g):
    """a stag in the hills: a growl that breaks upwards into a long whistle, step by step, and falls; its bells sound along with it"""
    t = axis(2.6); f = line(t, (0, 150), (.22, 190), (.34, 390), (.5, 585), (.78, 600), (.86, 880), (1.5, 910), (1.62, 1180), (1.95, 1150), (2.2, 520), (2.6, 180)); f = f*(1 + .012*np.sin(TAU*6.5*t))
    w = np.sin(TAU*np.cumsum(f)/R)*.9 + .42*np.sin(2*TAU*np.cumsum(f)/R) + .22*np.sin(3*TAU*np.cumsum(f)/R); r = mouth(throat(f*.25, g, .05, .5, .3) + .12*g.standard_normal(len(t)), [(line(t, (0, 420), (.6, 760), (2.6, 420)), 150, 1), (line(t, (0, 1200), (.6, 1700), (2.6, 1100)), 240, .7)], t)
    air = band(g.standard_normal(len(t)), 1400, 5200)*line(t, (0, .05), (.6, .3), (1.8, .4), (2.6, 0)); e = line(t, (0, 0), (.07, .7), (.3, .85), (.55, 1), (1.9, .9), (2.25, .45), (2.6, 0))
    x = .62*norm(w*line(t, (0, .1), (.3, .5), (.5, 1), (2, 1), (2.25, .3), (2.6, 0))) + .75*drive(r, 2.6)*line(t, (0, 1), (.4, .8), (.9, .45), (2, .5), (2.3, 1), (2.6, .8)) + .10*norm(air)
    return place(x*e + .17*bell(t - .3, 233) + .15*bell(t - 1.5, 311), g, 2.0, .6, 3600, .09)

def croaker(g):
    """no scream: a croak. A drum skin of a throat that goes slack in slow, wet beats: brrr, and then BRRROOAAK"""
    t = axis(2.4); beat = line(t, (0, 34), (.45, 30), (.46, 44), (1.2, 30), (2.3, 15)); ph = np.cumsum(beat)/R; k = np.floor(ph).astype(int); s = (ph - k)/beat; amp = (.75 + .4*g.random(k.max() + 2))[k]
    f = line(t, (0, 170), (.45, 190), (.46, 205), (1, 260), (2.4, 150)); skin = amp*np.exp(-s*52)*(np.sin(TAU*f*s*(1 + 1.2*np.exp(-s*60))) + .6*np.sin(TAU*f*2.13*s) + .4*np.sin(TAU*f*3.4*s))*np.minimum(1, s*1500)
    m = mouth(skin + .05*g.standard_normal(len(t))*np.exp(-s*40), [(line(t, (0, 300), (.46, 340), (1, 620), (2.4, 380)), 110, 1), (line(t, (0, 780), (1, 1250), (2.4, 800)), 170, .8), (line(t, (0, 2300), (2.4, 1900)), 300, .25)], t)
    e = line(t, (0, 0), (.04, .5), (.34, .6), (.43, .04), (.5, .8), (.75, 1), (1.6, .95), (2.2, .4), (2.4, 0)); hum = np.sin(TAU*np.cumsum(f*.5)/R)*line(t, (0, .1), (.5, .3), (1.5, .5), (2.4, 0)); drops = np.zeros(len(t))
    for q in (.52, .81, 1.1, 1.36, 1.72, 1.98): i = int(q*R); n = min(3200, len(t) - i); u = np.arange(n)/R; drops[i:i + n] += np.sin(TAU*(420*u + 5200*u*u))*np.exp(-u*48)*(.5 + .5*g.random())
    return place(drive(m*e, 3.) + .2*hum*e + .16*drops, g, 1.1, .42, 2600)

def plough(g):
    """a boar: a scream that tears, wet and wide, and three short grunts after it"""
    t = axis(2.2); f = line(t, (0, 170), (.12, 300), (.35, 430), (.8, 400), (1.15, 470), (1.35, 230), (1.4, 120), (2.2, 95)); v = throat(f, g, .09, .55, .25, .05) + .5*throat(f*.5, g, .06, .4)
    m = mouth(v + .3*g.standard_normal(len(t)), [(line(t, (0, 600), (.3, 1050), (1.2, 1150), (1.4, 420), (2.2, 380)), 170, 1), (line(t, (0, 1500), (.3, 2150), (1.2, 2300), (1.4, 950), (2.2, 900)), 260, .85), (line(t, (0, 3300), (2.2, 2900)), 420, .4)], t)
    grunt = sum(np.exp(-((t - c)/.055)**2)*a for c, a in [(1.5, .85), (1.74, .7), (1.99, .5)]); e = line(t, (0, 0), (.05, .7), (.25, 1), (1.15, .95), (1.33, .15), (1.4, 0), (2.2, 0)) + grunt; tear = 1 - .4*(np.sin(TAU*np.cumsum(line(t, (0, 60), (1.3, 90), (2.2, 40)))/R) > .2)
    return place(drive(m*e*tear, 3.6) + .1*norm(band(g.standard_normal(len(t)), 700, 3000))*e, g, .9, .36, 3000)

def skerrok(g):
    """the oldest one: a bellow like a horn in fog, so low that you hear its beats, with the sea running back under it"""
    t = axis(3.2); f = line(t, (0, 40), (.5, 55), (1.1, 66), (2.2, 60), (3.2, 38)); v = throat(f, g, .02, .2, .35) + .8*throat(f*2.01, g, .025, .15) + .35*throat(f*3.02, g, .03, .1)
    m = mouth(v + .06*g.standard_normal(len(t)), [(line(t, (0, 210), (.9, 330), (2.2, 350), (3.2, 220)), 70, 1), (line(t, (0, 480), (.9, 720), (2.2, 760), (3.2, 500)), 110, .9), (line(t, (0, 1250), (1, 1500), (3.2, 1150)), 200, .4)], t)
    horn = np.sin(TAU*np.cumsum(f*3)/R + .6*np.sin(TAU*np.cumsum(f*3)/R)) + .5*np.sin(TAU*np.cumsum(f*4.5)/R); e = line(t, (0, 0), (.25, .45), (.8, .95), (1.1, 1), (2.3, .95), (2.8, .4), (3.2, 0)); sea = band(g.standard_normal(len(t)), 260, 2600)*line(t, (0, .05), (1.4, .5), (2.4, 1), (3.2, .3))
    gurgle = 1 - .3*(.5 + .5*np.sin(TAU*np.cumsum(line(t, (0, 9), (1.5, 17), (3.2, 7)))/R)); return place(drive(m*e*gurgle, 3.) + .22*norm(horn)*e + .10*norm(sea), g, 2.2, .6, 1700, .07)

def uninvited(g):
    """not a roar: a sigh that has waited a hundred years. Thread drawn over an edge, a breath that rises and lets go, and one clock that stops"""
    t = axis(2.7); f = line(t, (0, 165), (.3, 220), (.8, 294), (1.3, 277), (2, 208), (2.7, 156)); v = throat(f, g, .014, .12, .1) + .5*throat(f*1.189, g, .02, .1)
    m = mouth(v + .35*g.standard_normal(len(t)), [(line(t, (0, 320), (.8, 640), (2.7, 340)), 110, 1), (line(t, (0, 900), (.8, 1250), (2.7, 900)), 180, .6), (line(t, (0, 2500), (2.7, 2300)), 380, .25)], t); e = line(t, (0, 0), (.25, .4), (.8, 1), (1.4, .85), (2.2, .3), (2.7, 0))
    ph = np.cumsum(f*2.997*(1 + .006*np.sin(TAU*5.6*t)))/R; bow = band(sum(np.sin(TAU*ph*h)/h for h in range(1, 9))*(.75 + .25*smooth(g.standard_normal(len(t)), 12)*20), 600, 6500)*line(t, (0, .1), (.6, .7), (1.5, 1), (2.4, .2), (2.7, 0))
    tick = sum(np.where(t > d, np.sin(TAU*q*(t - d))*np.exp(-60*np.maximum(t - d, 0)), 0) for d, q in [(.05, 1500), (.45, 1200), (.85, 1500), (1.25, 1200)]); return place(drive(m*e, 1.6) + .3*norm(bow) + .22*tick + .16*bell(t - 1.25, 311), g, 2.2, .6, 4200, .06)

ALL = dict(uninvited=uninvited, empress=empress, bellhart=bellhart, croaker=croaker, plough=plough, skerrok=skerrok)
def make(k):
    x = high(ALL[k](np.random.default_rng(sum(map(ord, k)))), 45); x = norm(x); n = np.nonzero(np.abs(x) > .006)[0][-1]; x = x[:n]; f = int(R*.12); x[-f:] *= np.linspace(1, 0, f)**2; x[:120] *= np.linspace(0, 1, 120); return np.tanh(x*1.5)/np.tanh(1.5)*.89
if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for k in sys.argv[1:] or ALL:
        x = make(k); p = OUT/f'{k}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '32000', str(p)], input=(x*32767).astype('<i2').tobytes(), check=True)
        F = np.abs(np.fft.rfft(x))**2; q = np.fft.rfftfreq(len(x), 1/R); print(f'{k:9s} {len(x)/R:.2f} s {p.stat().st_size/1000:.0f} kB  rms {np.sqrt((x**2).mean()):.2f}  above 200 Hz {F[q > 200].sum()/F.sum():.0%}  middle {(F*q).sum()/F.sum():.0f} Hz')
