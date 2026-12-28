"""THE LAST GUEST: the sound of the film in which the Uninvited is beaten and the truth comes out (docs/stories/last-guest.md). Writes web/sky/assets/rose/guest.mp3 and web/sky/echo/rose/guest_cues.js.
   ROSE_LIB=/folder python3 art/sky/rose_sound/guest.py [out.wav]        Every sound hangs on a moment of guest_times.json: move the moment and render again.
Loud things are rare. Close and small is the rule: thread through cloth, a needle on glass, one clock. Between the last candle and the first chair there is nothing at all.
The music box plays the waltz of the lawn (SONG in theme.py): right in the memory, then slower and a quarter tone too low. The one who hums at the end is a few cellos and a viola behind a closed mouth of filters, no voice."""
import json, sys
from pathlib import Path
from orchestra import *; from theme import *; from nature import clip
ROOT = Path(__file__).resolve().parents[3]; Z = json.loads((Path(__file__).with_name('guest_times.json')).read_text()); END = Z['end']; PAD, TAIL = .2, 1.0; r = np.random.default_rng(13)
O = Orchestra(PAD + END + TAIL); H = Orchestra(PAD + END + TAIL)  # O: the room   H: right at your ear, hardly any hall
nat = lambda name, t, v, pan=0., wet=.2, o=None, **k: (o or O).put(clip(name, **k), PAD + t, v, pan, wet)


def tone(t, d, vol, pan=0., wet=.4):  # the lamp: a hum of our own under the hum of an old machine
    u = tt(d); y = sum(g * np.sin(2 * np.pi * 50 * k * u + k) for k, g in ((1, .5), (2, 1), (3, .25), (4, .5), (6, .22), (8, .22), (12, .16), (15, .10), (18, .09), (24, .05))) * (1 + .06 * np.sin(2 * np.pi * .7 * u)); O.put(filt(y, 'low', 1600) * .10 * np.clip(u / .03, 0, 1) * np.clip((d - u) / .02, 0, 1), PAD + t, vol, pan, wet)
def glide(name, m, t, d, to, vol, pan=0., wet=.4, att=.3, rel=.3, shape=1.):  # a string that is pulled: from note m to note `to`
    x, off = sample(table(name)[int(np.argmin([abs(b[0] - m) for b in table(name)]))][3], min((b[0] for b in table(name)), key=lambda b: abs(b - m))); base = min((b[0] for b in table(name)), key=lambda b: abs(b - m)); u = tt(d); n = m + (to - m) * (u / d) ** shape
    q = np.cumsum(2 ** ((n - base - off) / 12)); L = len(x) * .8; a = len(x) * .25; q = np.where(q < L, q, a + np.abs((q - L) % (2 * (L - a)) - (L - a))); y = np.interp(q, np.arange(len(x)), x); O.put(y * np.clip(u / att, 0, 1) * np.clip((d - u) / rel, 0, 1), PAD + t, vol, pan, wet)
def stitch(t, v=.3, pan=0., pull=.28, o=None):  # the needle goes in, the thread comes after
    q = tt(.03); (o or H).put(filt(r.standard_normal(len(q)), 'high', 3800) * np.exp(-q / .004), PAD + t, v * .20, pan, .05); a = r.uniform(.25, 1.5); nat('drag', t + .05, v, pan, .06, o or H, cut=(a, a + pull), fade=(.05, pull * .5), high=900, rate=1.5)
def wood(t, v, low=1., pan=-.35):  # the click of the clock that a small loudspeaker can play
    q = tt(.06); O.put(sum(g * np.sin(2 * np.pi * f * low * q) * np.exp(-q / k) for f, g, k in ((1180, 1, .011), (1930, .7, .007), (2760, .45, .004))) * np.clip(q / .0006, 0, 1), PAD + t, v, pan, .3)
def prick(t, v=.05):  # a line of the teller: so soft that you only know whose hand it was when you see the needle
    q = tt(.05); H.put(np.sin(2 * np.pi * 5200 * q) * np.exp(-q / .006) + .3 * filt(r.standard_normal(len(q)), 'high', 5000) * np.exp(-q / .003), PAD + t, v, -.15, .25); a = r.uniform(.3, 1.4); nat('drag', t + .04, v * 1.3, .1, .1, H, cut=(a, a + .35), fade=(.08, .2), high=1500, rate=1.7)
def waltz(bars, t, beat, off=0., vol=.2, drag=0., until=1e9, k=62, pan=.1, wet=.35):  # the music box; drag: every bar a little slower than the one before
    s = t
    for b, bar in enumerate(bars):
        L = beat * (1 + drag * b)
        for a, d, n in bar:
            if s + a * L < until: O.box(n + k + 12 + off, PAD + s + a * L, vol * (1 if a == 0 else .8), pan, wet)
        for a, n in ((0, -12), (1, 0), (2, 4)):
            if s + a * L < until: O.box(CS[b % len(CS)][0] % 12 + k + n % 12 + off, PAD + s + a * L, vol * .22, -pan, wet)
        s += 3 * L
    return s


def scene():
    t = Z; last4 = t['candles']
    # the room: a lamp that hums, one clock, wood
    on = 0.
    for a, b in t['lamp']: tone(on, a - on, .34, .2); nat('click', a, .10, .2, .3, cut=(.1, .4), fade=(.001, .1)); nat('click', b, .14, .2, .3, cut=(.1, .4), fade=(.001, .1)); on = b
    tone(on, t['party'] - on, .34, .2); f = t['truth']; tone(t['back'], f - t['back'], .26, .2); nat('click', f, .12, .2, .3, cut=(.1, .4), fade=(.001, .1)); tone(f + .16, last4[-1] - f - .16, .26, .2); nat('hum', 0, .10, 0, .1, cut=(0, 14), fade=(1.5, 2)); nat('hum', 13, .10, 0, .1, cut=(0, t['party'] - 13), fade=(2, .4)); nat('hum', t['back'], .08, 0, .1, cut=(0, last4[2] - t['back']), fade=(.8, 1.4))
    clock = [s for s in np.arange(.55, t['party'] - .2, 1.0)] + [s for s in np.arange(t['back'] + .45, t['thread'] - .2, 1.13)]
    for i, s in enumerate(clock): nat('tock' if i % 2 else 'old', s, .20 if s < t['party'] else .24, -.35, .3); wood(s, .075, 1 if i % 2 else 1.13)
    nat('chair', t['hat'] - .5, .10, .1, .3, cut=(.4, 1.2), fade=(.05, .3), low=2500); nat('drag', t['hat'] + .3, .15, .1, .1, H, cut=(1.2, 3.0), fade=(.3, .6)); nat('board', t['wave'] + .5, .20, -.1, .4, cut=(.2, 1.1), fade=(.02, .3)); nat('board', t['wave'] + 1.6, .16, 0, .4, cut=(1.6, 2.4), fade=(.02, .3))
    nat('drag', t['crown'] - .1, .24, 0, .05, H, cut=(1.6, 2.9), fade=(.15, .6), low=5000)
    waltz(SONG, 1.3, K_BEAT * 1.7, -.5, .06, .02, t['eye'] + .2, wet=.6)  # far away in the house, already wrong
    # her eye: a glass that sings, held too long, and the point of the needle on it
    glide('SViolinVib-Quiet', 86, t['eye'] + .6, t['shadow'] - t['eye'] - .5, 87.0, .055, .1, .6, 2.4, .15); nat('sing', t['eye'] + 1.2, .10, -.2, .6, cut=(0, 3.3), fade=(1, .6), rate=1.5); nat('squeak', t['needle'] - .2, .055, 0, .3, H, cut=(.7, 2.4), fade=(.5, .05), high=2200, rate=1.9)
    q = tt(1.6); H.put(sum(g * np.sin(2 * np.pi * f * q) * np.exp(-q / k) for f, g, k in ((4310, .5, .5), (6930, .3, .3), (9120, .15, .2))), PAD + t['needle'] + .9, .05, .1, .5)
    # the shadow with all its arms
    for m, v in ((26, .30), (33, .16)): O.play('ContrabassSusVB', m, PAD + t['shadow'], 3.6, v, 0, .5, 1.2, .8, dark=1100)
    O.play('ViolinEnsTrem', 63, PAD + t['shadow'] + .8, 2.8, .035, -.4, .6, 1.4, .5); O.play('ViolinEnsTrem', 62, PAD + t['shadow'] + 1.2, 2.4, .035, .4, .6, 1.4, .5)
    # the memory: warm, right, and nobody makes a sound
    e = t['pull']; twelve = t['strokes'] + 11 * t['beat']; waltz(SONG, t['party'] + .1, K_BEAT, 0, .30, 0, twelve); bars = int((e - t['party']) / (3 * K_BEAT)) + 1
    for b in range(bars):
        s = PAD + t['party'] + .1 + b * 3 * K_BEAT; root, ch = CS[b % len(CS)][0], CS[b % len(CS)][1]
        if s + 1.8 < PAD + twelve + .1: O.play('CelloEnsSusVib-Quiet', 62 + root - 24 if root > 0 else 62 + root - 12, s, 1.9, .10, .2, .4, .5, .5); [O.play('ViolaEnsSusVib-Quiet', 62 + n % 12 - 12, s, 1.9, .05, -.2, .4, .6, .5) for n in ch]
    for i in range(12):
        s = t['strokes'] + i * t['beat']
        nat('tower', s, .12 + .014 * i, 0, .5, rate=.84)
    for i in range(6): glide('SViolinVib-Quiet', 74 + i * 1.7, t['strokes'] + 1.2 + .8 * i, twelve + .04 - t['strokes'] - 1.2 - .8 * i, 86 + i * .9, .022, -.6 + .24 * i, .4, .8, .02, 2.2)  # a thread from every hat to her finger
    nat('snap', e, .34, 0, .35); O.play('ContrabassPizz', 26, PAD + e, 1.4, .5, 0, .4); nat('puff', e + .06, .16, .1, .5, rate=.6)
    # sewn shut; the clock gets a thirteenth hour; from here the box is slow and a quarter tone too low
    for i in range(5): stitch(t['sew'] + .34 * i, .30, -.5 + .25 * i, .26)
    for i in range(3): stitch(t['thirteen'] + .22 * i, .36, 0, .2)
    nat('tower', t['midnight'], .22, 0, .6, rate=.62)  # the hour hand jumps onto the thirteen
    waltz(SONG, t['sew'] + .5, K_BEAT * 1.45, -.5, .16, .05, t['smile'][0] - .3); waltz(SONG[8:], t['smile'][0] + .3, K_BEAT * 2.0, -.5, .10, .12, last4[1])
    for m, p in ((50, -.4), (51, .4), (56.5, 0)): O.play('ViolaEnsSusVib-Quiet', m, PAD + t['back'] + .3, t['smile'][0] - t['back'], .045, p, .6, 2.2, 1., dark=1400)  # the eyes that beg
    # her smile goes on, stitch after stitch, faster
    a, b = t['smile']; n = 11
    for i in range(n): stitch(a + (b - a) * (i / (n - 1)) ** .78, .30 + .02 * i, (-1) ** (i + 1) * (.12 + .5 * i / (n - 1)), .3 - .012 * i)  # from the middle to both ears
    glide('CelloEnsSusVib-Quiet', 38, a, t['thread'] - a, 39.5, .13, 0, .5, 2, .2)
    for i in range(10): stitch(t['card'] + .08 + .1 * i, .20, -.3 + .07 * i, .09)  # YOU, and the same word in Chinese
    # the thread out of your chest: your heart, one string pulled higher and higher
    d = last4[-1] + .12 - t['thread']; glide('SViolinVib', 62, t['thread'], d, 81, .11, 0, .35, .5, .04, 1.7); glide('ViolaEnsSusVib-Quiet', 50, t['thread'], d, 56, .10, -.3, .35, .8, .04, 1.4); nat('squeak', last4[-1] - 1.7, .05, 0, .2, H, cut=(.5, 2.2), fade=(.8, .05), high=1800, rate=1.4)
    s = t['thread'] + .2; g = .95
    while s < last4[-1] - .1: u = tt(.5); [H.put(np.sin(2 * np.pi * (46 * v + 30 * np.exp(-u / .03)) * u) * np.exp(-u / .10), PAD + s + dd, .34 * v, 0, .1) for dd, v in ((0, 1), (.22, .7))]; s += g; g *= 1.12
    for i, s in enumerate(last4): nat('puff', s - (.24 if i == 3 else .05), .34, (-.55, -.28, .15, .4)[i], .25)  # one after the other, from left to right
    # chairs, in the dark
    c1, c2, c3 = t['chairs']; W = (20.3, 23.6, 17.2, 24.0, 4.5, 8.15, 11.75)  # a chair moves for half a second, and so does its sound
    nat('push', c1, .46, .5, .55, cut=(W[0], W[0] + .55), fade=(.03, .22)); nat('push', c2, .50, -.5, .55, cut=(W[1], W[1] + .52), fade=(.03, .22), rate=.92)
    for i in range(12): a = W[i % 7]; nat('push', c3 + r.uniform(0, .12), .17 + .05 * r.uniform(), -.9 + 1.8 * i / 11, .6, cut=(a, a + .5), fade=(.03, .2), rate=r.uniform(.86, 1.16))
    # the last candle; they stand behind her
    nat('match', t['last'], .10, 0, .3, fade=(.02, .4)); o = t['place']; h = t['hand']
    for m, v, p in ((38, .15, .1), (50, .10, -.3), (57, .09, .3), (62, .08, -.2), (65, .06, .2)): O.play('ViolaEnsSusVib-Quiet' if m > 48 else 'CelloEnsSusVib-Quiet', m, PAD + o - 1.0, h - o + .6, v, p, .5, 1.8, .4, swell=(.6, 1, .75))
    for i, n in enumerate(LULLABY): O.play('SViolinVib-Quiet', 62 + n, PAD + o + .2 + .72 * i, .85 if i < 4 else h - o - 3.1, .085, .15, .55, .2, .4)
    nat('old', h - 1.15, .34, 0, .3); wood(h - 1.15, .13, 1, 0); j, l = t['strike']; nat('snap', j, .22, 0, .4, rate=.7)  # the hands jump, once around, and land on one o'clock: there it strikes
    for i in range(4): nat('old', j + (l - j) * (i + .5) / 4, .10 + .04 * i, 0, .2, rate=1.3 + .1 * i)
    nat('tower', l, .44, 0, .7, rate=.84); O.play('ContrabassPizz', 26, PAD + l, 1.5, .5, 0, .4)
    # a hundred years at once
    a, b = t['unravel']; d = b - a; s = 0.; g = .20
    while s < d - .02: nat('tock' if int(s * 97) % 2 else 'old', a + s, .12 + .34 * s / d, np.sin(9 * s) * .7, .15, rate=1 + .8 * s / d); g = max(.022, g * .93); s += g
    u = tt(d); z = r.standard_normal((2, len(u))); y = sum(filt(z, 'band', (f, f * 1.7), 2) * np.exp(-((u / d - c) / .28) ** 2) for f, c in ((220, .2), (500, .45), (1200, .7), (3000, .92))); O.put(y * (u / d) ** 1.7 * .5, PAD + a, 1.9, 0, .3)
    for i in range(7): glide(('ViolinEnsTrem', 'ViolaEnsSusVib', 'CelloEnsSusVib')[i % 3], (74, 57, 45)[i % 3] + i, a + .1, d - .1, (74, 57, 45)[i % 3] + i + (-1) ** i * 11, .11, -.8 + .26 * i, .3, 1.6, .02, 1.6)
    nat('cloth', a + .2, .30, 0, .2, cut=(0, 2.7), fade=(.8, .05), rate=2.8 / d if d > 2.8 else 1.); B = 'suscymb1-cresc-median'; O.one(B, PAD + b - 2.55, .42, 0, .3, cut=2.55, rel=.02)
    # the hat; nothing; the hat again; twelve people breathe
    q = tt(.18); s = t['hatfall']; H.put(np.sin(2 * np.pi * 150 * q) * np.exp(-q / .03) + .5 * filt(r.standard_normal(len(q)), 'band', (500, 3000)) * np.exp(-q / .02), PAD + s, .15, -.1, .5); H.put(filt(r.standard_normal(len(q)), 'band', (600, 3500)) * np.exp(-q / .014), PAD + s + .27, .07, 0, .5)
    nat('drag', t['boot'] - .7, .10, .45, .2, H, cut=(.4, 1.1), fade=(.1, .2), high=500); H.put(np.sin(2 * np.pi * 180 * q) * np.exp(-q / .02), PAD + t['boot'], .12, .15, .3)
    for i in range(5): stitch(t['open'] + .125 * i, .13, -.6 + .3 * i, .12)
    for i, (n, rt) in enumerate((('in1', 1), ('in2', .9), ('in3', 1), ('in1', .84), ('in2', 1.08), ('in3', .86), ('in1', 1.14), ('in2', .8), ('in3', 1.12), ('in1', .93), ('in2', .97), ('in3', .93))): nat(n, t['breath'] + (0 if i == 0 else r.uniform(.03, .24)), .16, -.85 + 1.7 * i / 11, .35, fade=(.12, .25), rate=rt)
    for i in range(4): nat('drag', t['window'] + .3 + .14 * i, .035, -.5 + .33 * i, .3, cut=(.4 + .4 * i, .8 + .4 * i), fade=(.12, .25), high=700)  # the hats slip off
    # the threads leave through the window, and outside it gets light
    w = t['window']
    for i, n in enumerate((0, 4, 7, 9, 12, 16, 19, 21, 24, 28)): O.play('Harp', 62 + n - 12, PAD + w + .19 * i, 2.2, .14, -.5 + .1 * i, .6, rel=1.2)
    for m, p in ((50, 0), (57, -.3), (66, .3), (69, -.1)): O.play('ViolinEnsSusVib-Quiet' if m > 56 else 'CelloEnsSusVib-Quiet', m, PAD + w - .2, t['empty'] - w + .6, .07, p, .6, 1.2, 1.0)
    nat('birds', w + .4, .26, cut=(12, 12 + t['empty'] - w + .8), fade=(1.2, 1.2))
    # the empty chair; a spool in the dark; somebody hums
    a, b = t['spool']; nat('board', t['empty'] + .3, .10, .2, .5, cut=(1.6, 2.4), fade=(.02, .3))
    x = clip('roll', cut=(0, min(2.6, b - a + .3)), fade=(.05, .8), low=2600, rate=.8)[:int((b - a) * SR)]; u = np.arange(len(x)) / len(x); y = np.stack([x * np.sqrt(.5 + .05 * u), x * np.sqrt(.5 - .05 * u)]) * (1 - .75 * u); O.put(y * np.clip((1 - u) / .1, 0, 1), PAD + a, .30, 0, .35)
    s = PAD + t['hum']; Q = Orchestra(PAD + END + TAIL)
    for bar in SONG[:2]:
        for p, d, n in bar: Q.play('CelloEnsSusVib-Quiet', 62 + n, s + p * .52, d * .52 + .1, .3, 0, 0, .09, .12); Q.play('ViolaEnsSusVib-Quiet', 74 + n, s + p * .52, d * .52 + .1, .09, 0, 0, .09, .12)
        s += 3 * .52
    x = Q.dry; y = filt(x, 'low', 620) + 2 * filt(x, 'band', (700, 1500)) + 1.6 * filt(x, 'band', (1500, 3500)); O.put(y, 0, .55, 0, .45)
    for s in t['teller']:
        if not twelve < s < e: prick(s, .05 if s < t['needle'] else .075)


def cut_to_dark(x):  # nothing at all, and the last cut
    u = np.arange(x.shape[1]) / SR - PAD; a, b = Z['candles'][-1] + .06, Z['chairs'][0] - .004; f = np.clip((a - u) / .16, 0, 1) ** 1.5; x = x * np.where((u > a - .16) & (u < b), f, 1); p = Z['strokes'] + 11 * Z['beat']; x = x * np.where((u > p + .2) & (u < Z['pull'] - .003), np.clip((p + .5 - u) / .3, 0, 1) ** 1.5, 1); h = Z['hatfall'] - .22; x = x * np.where((u > h) & (u < Z['hatfall'] - .003), np.clip((h + .06 - u) / .06, 0, 1), 1)
    return x * np.clip((END + .05 - u) / .05, 0, 1)


def ride(x):  # the first shots are quiet, not lost: louder until the memory, back to nothing extra before the first blow
    u = np.arange(x.shape[1]) / SR - PAD; return x * 10 ** (np.interp(u, (0, Z['shadow'], Z['party'], Z['back'], Z['smile'][0], Z['thread'], Z['candles'][-1], Z['spool'][0] - .5, Z['spool'][0]), (5, 5, 0, 0, 2.5, 0, 0, 0, 4)) / 20)


def cues():
    T = {k: v for k, v in Z.items() if k not in ('about', 'end', 'teller', 'lamp', 'beat')}
    (ROOT / 'web/sky/echo/rose/guest_cues.js').write_text('// Written by art/sky/rose_sound/guest.py from guest_times.json, not by hand: the moments the sound of The Last Guest hangs on, in seconds. film.T = song.T (guest_song.js).\n' + f'export const END = {END};\nexport const GUEST = {json.dumps(T)};\n')


if __name__ == '__main__':
    K_BEAT = .625; scene(); x = cut_to_dark(ride(O.mix(2.0, 4200) + H.mix(.9, 6000, .5))); x = loud(x, -21, .92); x = cut_to_dark(x)
    if len(sys.argv) > 1: sf.write(sys.argv[1], x.T, SR)
    pack(x, str(ROOT / 'web/sky/assets/rose/guest.mp3'), 96); cues()
