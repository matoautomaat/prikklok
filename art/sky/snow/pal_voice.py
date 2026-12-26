"""Tuantuan's voice. No words and nobody's voice: a small ocarina whose tone slides through water ("bu-lu"), all of it worked out here.
    python art/sky/snow/pal_voice.py     -> web/sky/assets/say/pal.mp3 (eight sounds in one file) and web/sky/echo/snow/pal_sounds.js (where each begins, how long)"""
import os, subprocess, tempfile, wave
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); SR = 44100; R = np.random.default_rng(11)
f = lambda n: 440*2**((n-69)/12)                                                              # A5 = 81, D6 = 86
def low(x, hz): a = np.exp(-2*np.pi*hz/SR); y = np.empty_like(x); v = 0.; k = 1-a; o = x.tolist(); r = []; [r.append(v := v*a+s*k) for s in o]; y[:] = r; return y
def blow(points, long, loud=(), bub=0., breath=.05, vib=.10, wide=1.):
    """points: [(second, note)], a slide between them; loud: [(second, 0..1)]; bub: how watery (fast small swings of the tone, a bubble under it)."""
    n = int(long*SR); t = np.arange(n)/SR; T, V = zip(*points); k = np.interp(t, T, V); k = np.convolve(np.pad(k, 400, mode='edge'), np.hanning(801)/np.hanning(801).sum(), 'valid')[:n]
    k = k+vib*np.sin(2*np.pi*5.6*t)*np.clip(t*4-.5, 0, 1)+bub*1.15*np.sin(2*np.pi*(19+5*np.sin(2*np.pi*2.3*t))*t); ph = 2*np.pi*np.cumsum(f(k))/SR; x = np.sin(ph)+.115*wide*np.sin(2*ph+.4)+.050*wide*np.sin(3*ph)+.012*np.sin(4*ph)
    a = np.interp(t, *zip(*(loud or [(0, 0), (.025, 1), (long-.09, .8), (long, 0)]))); a = np.convolve(np.pad(a, 200, mode='edge'), np.hanning(401)/np.hanning(401).sum(), 'valid')[:n]; a = a*(1-.42*min(1, bub)*(.5+.5*np.sin(2*np.pi*19*t+1)))
    air = R.standard_normal(n); air = low(air, 5200)-low(air, 1500); chiff = np.exp(-t*38); return x*a*.62+air*a*breath*(1+4*chiff)*1.6+bub*.20*a*np.sin(ph*.25)*np.clip(np.sin(2*np.pi*19*t), 0, 1)
def drop(at, hz, long=.07, a=.35):                                                            # one bubble: "blip"
    t = np.arange(int(long*SR))/SR; return at, a*np.sin(2*np.pi*np.cumsum(hz*(1+t/long*.9))/SR)*np.exp(-t*46)*np.clip(t*600, 0, 1)
def mix(long, *parts):
    o = np.zeros(int(long*SR))
    for at, x in parts: i = int(at*SR); x = x[:len(o)-i]; o[i:i+len(x)] += x
    return o
def sneeze():
    n = int(.24*SR); t = np.arange(n)/SR; air = R.standard_normal(n); hiss = (low(air, 7600)-low(air, 1700))*np.exp(-t*19)*np.clip(t*260, 0, 1)*2.3
    return mix(1.42, (0, blow([(0, 76), (.16, 79)], .19, [(0, 0), (.05, .32), (.19, 0)], .25, .16)), (.40, blow([(0, 79), (.24, 84.5)], .30, [(0, 0), (.08, .45), (.30, .1)], .4, .20)), (.86, hiss), (.87, blow([(0, 91), (.07, 78), (.22, 72)], .26, [(0, 0), (.008, 1), (.10, .55), (.26, 0)], .2, .20)), drop(1.12, 700), drop(1.21, 980, a=.28), drop(1.29, 1300, a=.2))
SOUNDS = {
    'hello': mix(.78, (0, blow([(0, 79), (.09, 81), (.22, 81)], .25, bub=.55)), (.25, blow([(0, 82), (.10, 86), (.40, 85.7)], .47, [(0, 0), (.02, 1), (.28, .75), (.47, 0)], .18)), drop(.22, 900, a=.22)),                             # "bu-luu?"
    'happy': mix(1.02, *[(i*.135, blow([(0, n-1.6), (.045, n), (.13, n)], .145, [(0, 0), (.012, .95), (.10, .7), (.145, 0)], .35)) for i, n in enumerate((81, 84, 82, 86, 84))], (.68, blow([(0, 84), (.09, 88), (.28, 86)], .32, [(0, 0), (.015, 1), (.17, .7), (.32, 0)], .55)), drop(.92, 1500, a=.18)),
    'sad': mix(1.75, (0, blow([(0, 81), (.18, 80), (.62, 76.4)], .72, [(0, 0), (.09, .72), (.45, .6), (.72, 0)], .10, .08, .22)), (.86, blow([(0, 77), (.15, 76.6), (.80, 71.2)], .87, [(0, 0), (.10, .62), (.5, .42), (.87, 0)], .22, .09, .30))),
    'sneeze': sneeze(),
    'look': mix(.62, (0, blow([(0, 80), (.12, 80)], .15, bub=.30)), (.20, blow([(0, 80), (.12, 82), (.34, 87)], .40, [(0, 0), (.03, .8), (.24, .8), (.40, 0)], .12))),                                                      # "hm?"
    'tired': mix(1.30, (0, blow([(0, 78), (.38, 84), (.62, 83), (1.2, 72.5)], 1.26, [(0, 0), (.20, .42), (.50, .62), (.85, .35), (1.26, 0)], .08, .17, .18))),
    'wow': mix(.92, (0, blow([(0, 77), (.11, 78), (.42, 88.2), (.62, 87.6), (.85, 84)], .88, [(0, 0), (.04, .7), (.35, 1), (.60, .75), (.88, 0)], .16)), drop(.02, 620, a=.25)),
    'la': mix(.74, (0, blow([(0, 80.4), (.05, 81), (.26, 81)], .32, [(0, 0), (.02, .9), (.2, .7), (.32, 0)], .20)), (.33, blow([(0, 85.2), (.05, 86), (.30, 86)], .39, [(0, 0), (.02, .95), (.2, .7), (.39, 0)], .20))),            # his two notes in the song
}
out, table, at = [np.zeros(int(.06*SR))], {}, .06
for k, x in SOUNDS.items():
    echo = np.zeros(len(x)+int(.10*SR)); echo[:len(x)] = x
    for d, g in ((.031, .20), (.053, .13), (.079, .08)): i = int(d*SR); echo[i:i+len(x)] += x[:len(echo)-i]*g      # a small round room: the clay itself
    echo[-900:] *= np.linspace(1, 0, 900); echo *= {'sad': .74, 'tired': .66, 'sneeze': .95}.get(k, .85)/np.abs(echo).max(); table[k] = [round(at, 3), round(len(echo)/SR, 3)]; gap = np.zeros(int(.12*SR)); out += [echo, gap]; at += (len(echo)+len(gap))/SR
x = np.concatenate(out); wav = os.path.join(tempfile.mkdtemp(), 'pal.wav')
with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1)*32000).astype('<i2').tobytes())
mp3 = os.path.join(ROOT, 'web', 'sky', 'assets', 'say', 'pal.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-ac', '1', '-ar', '32000', '-b:a', '40k', mp3], check=True)
# mp3 puts a little silence in front: measured, not guessed
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout; y = np.frombuffer(raw, '<i2')/32768; m = min(len(x), len(y), SR*3)
c = np.fft.irfft(np.fft.rfft(y[:m], 2*m)*np.conj(np.fft.rfft(x[:m], 2*m))); s = int(np.argmax(c)); s = (s-2*m if s > m else s)/SR
js = ',\n'.join(f"  {k}: [{max(0, a+s-.01):.3f}, {l+.02:.3f}]" for k, (a, l) in table.items())
open(os.path.join(ROOT, 'web', 'sky', 'echo', 'snow', 'pal_sounds.js'), 'w').write(f"// Written by art/sky/snow/pal_voice.py: where each sound of Tuantuan begins in assets/say/pal.mp3 and how long it is, in seconds.\nexport const SOUNDS = {{\n{js},\n}};\n")
print(os.path.getsize(mp3), 'bytes', round(at, 2), 's, shifted', round(s, 4)); print(js)
