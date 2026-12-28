"""The sound of the film, all made here with numpy: no recordings. python3 art/anime/altar/sound.py <out.wav> ; times follow film.js (frame / 24)."""
import sys, wave
import numpy as np
R, END = 48000, 41; N = R*END; rg = np.random.default_rng(1); dry, wet = np.zeros((2, N)), np.zeros((2, N))
T = lambda s: np.arange(int(s*R))/R
def put(t, x, g=1, pan=0, room=.5):
    i = int(t*R); x = x[:N-i]*g
    for c, k in enumerate((np.cos((pan+1)*np.pi/4), np.sin((pan+1)*np.pi/4))): dry[c, i:i+len(x)] += x*k*1.2; wet[c, i:i+len(x)] += x*k*room
def bell(f, s, bright=1):
    t = T(s); P = [(.5, .55, .7), (1, 1, 1), (1.004, .6, 1.05), (1.19, .5, 1.5), (1.504, .32, 2), (2, .45, 2.2), (2.007, .25, 2.3), (2.66, .25*bright, 3.4), (4.1, .13*bright, 6), (5.4, .07*bright, 9)]
    return sum(a*np.exp(-t*k*4/s)*np.sin(2*np.pi*f*m*t+i) for i, (m, a, k) in enumerate(P))*np.minimum(1, t/.004)
def noise(s, lo, hi, tilt=0):
    n = int(s*R); X = np.fft.rfft(rg.normal(size=n)); f = np.fft.rfftfreq(n, 1/R); X *= 1/(1+(lo/np.maximum(f, 1))**6)/(1+(f/hi)**6)/np.maximum(f, 20)**tilt; x = np.fft.irfft(X, n); return x/np.abs(x).max()
def drop(p=1): t = T(.22); return np.sin(2*np.pi*p*(850*t+2400*t*t))*np.exp(-t*24)*np.minimum(1, t/.001)
hump = lambda s: np.sin(np.pi*np.linspace(0, 1, int(s*R)))**2
# the hall: drips, the breath of the giant; it all stops when he asks his question
for t, p, l in ((.5, 1, -.6), (1.7, 1.3, .5), (2.9, .9, -.2), (3.6, 1.5, .7), (39.0, 1.1, -.5), (39.9, .9, .4), (40.5, 1.3, 0)): put(t, drop(p), .16, l, 1)
for t in (.3, 2.1, 3.95): put(t, noise(1.7, 70, 420, .4)*hump(1.7), .42, .35, .5); put(t, noise(1.7, 28, 90)*hump(1.7), .35, .35, .2)
put(0, noise(9, 40, 260, .5)*np.minimum(1, np.minimum(T(9), 9-T(9))/1.2), .10)
# hands meet; eyes open
put(9.86, noise(.12, 200, 2500)*np.exp(-T(.12)*40), .30); put(9.86, noise(2.2, 60, 700, .5)*np.exp(-T(2.2)*2.4), .20)
t = T(1.5); put(11.92, sum(np.sin(2*np.pi*f*t)*a for f, a in ((660, 1), (990, .5), (1323, .3)))*np.minimum(1, t/.3)*np.exp(-t*3), .035, 0, 1)
# one drop, one ring: the bell
put(13.8, drop(.8), .34, 0, 1); put(13.86, bell(92.5, 11), .30, 0, .8)
# the world goes: low drone, a wave that passes
t = T(9); put(16, (np.sin(2*np.pi*46.25*t)+.55*np.sin(2*np.pi*69.4*t+.6*np.sin(t*2))+.25*np.sin(2*np.pi*138.6*t))*hump(9), .16)
put(16.2, noise(2.6, 60, 1500, .5)*np.linspace(0, 1, int(2.6*R))**2*np.minimum(1, (2.6-T(2.6))/.5), .26)
# candles from bottom to top, small bells, the stone breathes in
for i in range(26): put(20+i*.075+.03*rg.random(), bell(1050*2**(rg.integers(0, 6)*2/12), 1.5), .013, rg.random()*1.6-.8, 1); put(20+i*.085, noise(.12, 500, 4000)*hump(.12), .035, rg.random()*1.6-.8)
put(21.7, noise(1.9, 28, 210, .4)*hump(1.9), .55, 0, .5)
for t in (22.05, 22.72): put(t, bell(277.2, 3), .035, 0, 1)
# his heart, two times, then none
th = T(.35); beat = np.sin(2*np.pi*(64*th-52*th*th))*np.exp(-th*13)*np.minimum(1, th/.004)
for t in (24.35, 24.62, 25.25, 25.52): put(t, beat, 1.0, 0, .25)
put(24.3, noise(1.5, 25, 70)*np.minimum(1, T(1.5)/.4)*np.minimum(1, (1.5-T(1.5))/.04), .3)
# the line of light, silence, stone that slides
t = T(1.1); put(27, (np.sin(2*np.pi*3135*t)+.4*np.sin(2*np.pi*4710*t))*np.exp(-t*7)*np.minimum(1, t/.0015), .085, 0, .7); put(27, noise(.16, 3000, 12000)*np.exp(-T(.16)*30), .12)
s = 1.5; put(28.2, noise(s, 120, 900, .3)*hump(s)*(.75+.25*np.sin(2*np.pi*11*T(s))), .26); put(28.2, noise(s, 35, 110)*hump(s), .3)
# the snap, sparks, the fire with a low choir
t = T(.06); put(30.5, noise(.06, 900, 7000)*np.exp(-t*85), 1.0, 0, .9)
for i in range(18): put(30.55+1.2*rg.random(), noise(.09, 900, 6000)*np.exp(-T(.09)*45), .13, rg.random()*1.6-.8)
s = 5.9; t = T(s); env = np.minimum(1, t/.35)*np.minimum(1, (s-t)/3.2)**1.4; fl = 1+.35*np.interp(t, np.arange(0, s+.2, .11), rg.normal(size=len(np.arange(0, s+.2, .11))))
for l in (-.7, .7): put(31.85, noise(s, 45, 900, .55)*env*fl, .62, l, .15); put(31.85, noise(s, 1500, 7000)*env*(noise(s, 1, 30) > .28), .10, l)
for f, l in ((92.5, -.4), (138.6, .4), (185, -.2), (220, .3), (277.2, 0)):
    x = sum(np.sin(2*np.pi*f*d*t+.02*f*np.sin(2*np.pi*4.6*t+l*3)/10+i)*(1+.4*(i == 1)) for i, d in enumerate((.996, 1, 1.004, 2, 3)))*np.minimum(1, t/1.1)*np.minimum(1, (s-t)/2.6); put(32.0, x, .021, l, 1)
# altar and fire go down into the water; far away the same bell
put(35.4, noise(2.6, 30, 320, .3)*hump(2.6), .4); put(38.05, bell(92.5, 7, .3), .085, 0, 1.4)
# the big room: noise that dies away
n = int(3.2*R); out = np.zeros((2, N))
for c in (0, 1):
    h = rg.normal(size=n)*np.exp(-np.arange(n)/R*2.1); H = np.fft.rfft(h); f = np.fft.rfftfreq(n, 1/R); h = np.fft.irfft(H/(1+(f/3200)**2)/(1+(90/np.maximum(f, 1))**4), n); h /= np.sqrt((h*h).sum()); h[:int(.018*R)] = 0
    m = N+n; out[c] = dry[c]+.42*np.fft.irfft(np.fft.rfft(wet[c], m)*np.fft.rfft(h, m), m)[:N]
# silences stay silent: after the question the breath is gone, and for one second after the cut nothing may ring on
g = np.interp(np.arange(N)/R, [0, 13.55, 13.75, 13.8, 25.75, 26.1, 26.98, 27, 27.35, 27.7, 28.15, 28.2, 40.2, 41], [1, 1, 0, 1, 1, 0, 0, 1, 1, .06, .06, 1, 1, 0]); out *= g
out = np.tanh(out/np.abs(out).max()*1.5); out *= .84/np.abs(out).max()
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((out.T*32767).astype('<i2').tobytes())
for a in range(0, END, 1): print(f'{a}:{20*np.log10(np.sqrt((out[:, a*R:(a+1)*R]**2).mean())+1e-9):.0f}', end=' ')
