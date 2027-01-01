// The formulas behind the sounds of a blow (sound_hits.js plays them). Nothing here but numbers, so another thread can work them out too (sound_maker.js).
import { FALLS, triumph } from './sound_death.js'; // DEATHS
import { strike } from './sound_strike.js'; // STRIKES

export const RATE = 32000;
const { sin, cos, PI, min, max, exp, abs, floor, random, pow } = Math, TAU = PI * 2;
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => min(b, max(a, x));
// The same grain every time it is made: a kind always sounds like itself.
const grain = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const make = d => new Float32Array(Math.ceil(d * RATE));

// ---- voices. f: its middle note as a young one (it drops by a third when grown) · way: how the sound is made ·
// mouth: two places where the throat rings · breath: air in it · grit: how rough · bend: how far it jumps up · extra: something of its own
export const VOICE = {
  vonkel:  { f: 820, way: 'throat', mouth: [1250, 2900], breath: .1, grit: .12, bend: .5 },
  snippo:  { f: 610, way: 'throat', mouth: [1050, 2500], breath: .16, grit: .28, bend: .62 },
  lumi:    { f: 1080, way: 'throat', mouth: [1700, 3600], breath: .2, grit: 0, bend: .34 },
  tingel:  { f: 700, way: 'throat', mouth: [1400, 3100], breath: .06, grit: .05, bend: .22, extra: 'bell' },
  trommo:  { f: 330, way: 'throat', mouth: [720, 1700], breath: .1, grit: .3, bend: .3, extra: 'drum' },
  mosso:   { f: 290, way: 'throat', mouth: [620, 1450], breath: .22, grit: .2, bend: .18 },
  dakko:   { f: 340, way: 'throat', mouth: [760, 1900], breath: .08, grit: .42, bend: .24, extra: 'stone' },
  geodor:  { f: 430, way: 'throat', mouth: [900, 2200], breath: .1, grit: .55, bend: .12, extra: 'glass' }, // bleats
  zegella: { f: 390, way: 'throat', mouth: [680, 1500], breath: .12, grit: .1, bend: .75 },
  bambas:  { f: 760, way: 'throat', mouth: [1150, 2700], breath: .08, grit: 0, bend: .85, extra: 'wood' },
  theepo:  { f: 1250, way: 'whistle', breath: .16, grit: 0, bend: .5, extra: 'steam' },
  sleet:   { f: 700, way: 'throat', mouth: [1400, 3000], breath: .1, grit: .5, bend: .5, extra: 'glass' }, // a horn with ice in it
  mooguard: { f: 150, way: 'throat', mouth: [430, 980], breath: .2, grit: .48, bend: .22 }, // deep and grumpy
  brinehound: { f: 250, way: 'throat', mouth: [620, 1500], breath: .34, grit: .6, bend: .4 }, wreckclaw: { f: 300, way: 'click', breath: .1, grit: .3, bend: .2, extra: 'wood' }, // ONLY TO FIGHT
  reedwraith: { f: 410, way: 'croak', mouth: [800, 2400], breath: .3, grit: .5, bend: .3, extra: 'wood' }, leafreaper: { f: 1150, way: 'whistle', breath: .42, grit: .7, bend: .4, extra: 'leaf' },
  thornboar: { f: 190, way: 'throat', mouth: [520, 1300], breath: .3, grit: .7, bend: .35, extra: 'wood' }, eavesfang: { f: 150, way: 'throat', mouth: [380, 900], breath: .2, grit: .8, bend: .2 }, shroudwing: { f: 1500, way: 'whistle', breath: .6, grit: .3, bend: .5 },
  weirfang: { f: 300, way: 'bubble', breath: .4, grit: .5, bend: .5 }, shearlynx: { f: 420, way: 'throat', mouth: [900, 2400], breath: .4, grit: .7, bend: .5, extra: 'leaf' }, hollowmount: { f: 240, way: 'throat', mouth: [600, 1500], breath: .2, grit: .6, bend: .3, extra: 'wood' },
  hornlance: { f: 185, way: 'throat', mouth: [480, 1080], breath: .2, grit: .4, bend: .26 }, ironyoke: { f: 118, way: 'throat', mouth: [360, 820], breath: .16, grit: .6, bend: .16, extra: 'stone' }, horncaptain: { f: 138, way: 'throat', mouth: [420, 940], breath: .22, grit: .36, bend: .3 },
  oeli:    { f: 520, way: 'whistle', breath: .3, grit: .1, bend: .28 },
  vliero:  { f: 1750, way: 'whistle', breath: .2, grit: .62, bend: .3 },
  porsela: { f: 940, way: 'click', breath: .04, grit: 0, bend: .4, extra: 'china' },
  kwaki:   { f: 470, way: 'croak', mouth: [980, 2100], breath: .05, grit: 0, bend: .45 },
  zijdra:  { f: 880, way: 'bubble', breath: .24, grit: 0, bend: .42 },
  inkra:   { f: 560, way: 'bubble', breath: .3, grit: .16, bend: .3 },
  lampio:  { f: 690, way: 'bubble', breath: .12, grit: 0, bend: .62, extra: 'bell' },
  lotil:   { f: 640, way: 'whistle', breath: .34, grit: 0, bend: .16, extra: 'leaf' },
  nian:    { f: 260, way: 'throat', mouth: [560, 1500], breath: .16, grit: .5, bend: .3 },
  krakel:  { f: 300, way: 'croak', mouth: [700, 2300], breath: .1, grit: .4, bend: .2, extra: 'stone' },
  diepbek: { f: 240, way: 'bubble', breath: .24, grit: .3, bend: .3 },
  donderwiek: { f: 540, way: 'whistle', breath: .3, grit: .55, bend: .5 },
  holle:   { f: 220, way: 'throat', mouth: [480, 1100], breath: .3, grit: .4, bend: .14, extra: 'stone' },
};
// The melody of a call: [moment 0..1, height]. Never a scream: short, round, and the last one goes up again like a question.
const SONG = {
  hit: [[[0, 1.2], [.2, 1.32], [1, .86]], [[0, .92], [.35, 1.24], [1, .98]], [[0, 1.34], [.5, 1.02], [1, .8]], [[0, 1.05], [.16, 1.4], [.5, 1.08], [1, .94]]],
  hurt: [[[0, .95], [.18, 1.5], [.55, 1.22], [1, .74]], [[0, 1.42], [.3, 1.14], [.45, 1.34], [1, .78]], [[0, 1.1], [.14, 1.62], [1, .82]]],
  wow: [[[0, .86], [.3, 1.02], [.8, 1.72], [1, 1.6]]],
  dizzy: [[[0, 1.22], [.2, 1.36], [.42, .98], [.6, 1.1], [.8, .76], [1, .66]]],
  bye: [[[0, 1.12], [.22, 1.02], [.5, .84], [.8, .68], [1, .6]]], // a sigh that runs out
};
const LONG = { hit: .17, hurt: .3, wow: .29, dizzy: .66, bye: .5 };
function height(song, t) { let i = 1; while (i < song.length - 1 && song[i][0] < t) i++; const [a, x] = song[i - 1], [b, y] = song[i], k = clamp((t - a) / (b - a), 0, 1); return mix(x, y, k * k * (3 - 2 * k)); }

function level(o, peak, rms) { // as loud as the others on a small speaker: judged by what it carries above 300 Hz
  let m = 0, e = 0, n = 0, last = 0, lp = 0; for (const v of o) { m = max(m, abs(v)); lp += (v - lp) * .057; last = v - lp; if (abs(v) > .004) { e += last * last; n++; } }
  const k = min(peak / (m || 1), rms / (Math.sqrt(e / (n || 1)) || 1)); for (let i = 0; i < o.length; i++) o[i] *= k; return o;
}
export function cry(species, stage = 0, call = 'hit', n = 0) {
  const v = VOICE[species] || VOICE.vonkel, songs = SONG[call], song = songs[n % songs.length], seed = [...species].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7 + n * 97 + call.length * 13), r = grain(seed);
  const D = LONG[call] * (stage ? 1.22 : 1) * (v.f < 400 ? 1.18 : v.f > 1000 ? .86 : 1), o = make(D + .05), f0 = v.f * (stage ? .68 : 1) * (1 + .05 * (n % 3 - 1));
  const mouth = v.mouth?.map(x => x * (stage ? .84 : 1)), wobble = call === 'dizzy' ? .07 : call === 'bye' ? .03 : .015, rate = call === 'dizzy' ? 6.5 : 19;
  let ph = 0, lp = 0, bp1 = 0, bp2 = 0, w1 = 0, w2 = 0, air = 0, air2 = 0;
  const amp = new Float32Array(18); // how much of every overtone the throat lets through, worked out once in a while
  for (let i = 0; i < o.length; i++) {
    const t = i / RATE, u = t / D; if (u >= 1) break;
    const bent = 1 + (height(song, u) - 1) * (.55 + v.bend), f = f0 * bent * (1 + wobble * sin(TAU * rate * t));
    ph += f / RATE; const p = TAU * (ph % 1000000);
    // In at once, a small dip where the mouth closes, out softly.
    let env = min(1, t / .009) * pow(1 - u, call === 'hit' ? 1.1 : .8); if (call === 'bye') env *= 1 - .5 * u;
    let s = 0;
    switch (v.way) {
      case 'throat': {
        if (i % 160 === 0) for (let h = 1; h <= 18; h++) { const x = f * h; amp[h - 1] = x > 11000 ? 0 : (1 / h) * (.32 + 1.5 * exp(-(((x - mouth[0] * mix(.86, 1.18, env)) / 420) ** 2)) + 1.05 * exp(-(((x - mouth[1]) / 650) ** 2))); }
        for (let h = 0; h < 18; h++) if (amp[h] > .004) s += amp[h] * sin(p * (h + 1));
        s *= 1 - v.grit * (.5 + .5 * sin(TAU * (v.grit > .5 ? 31 : 62) * t)); break;
      }
      case 'whistle': s = sin(p) + .22 * sin(2 * p) + .08 * sin(3 * p); s *= 1 - v.grit * (.5 + .5 * sin(TAU * 34 * t)); break;
      case 'click': s = .75 * sin(p) + .3 * sin(2.76 * p) * exp(-t * 26) + .2 * sin(5.4 * p) * exp(-t * 48); break;
      case 'croak': { // a string of little pops through the throat
        const g = (t * (54 - 14 * u)) % 1, pop = exp(-g * 5.5); if (i % 160 === 0) for (let h = 1; h <= 12; h++) { const x = f * h; amp[h - 1] = (1 / h) * (.3 + 1.6 * exp(-(((x - mouth[0]) / 380) ** 2)) + .9 * exp(-(((x - mouth[1]) / 520) ** 2))); }
        for (let h = 0; h < 12; h++) s += amp[h] * sin(p * (h + 1)); s *= .22 + 1.1 * pop; break;
      }
      case 'bubble': { const g = (t * 23) % 1; s = sin(p + 1.4 * sin(p * .5)) * .8 + .3 * sin(2 * p) + .35 * sin(TAU * f * (1.3 + g * 1.1) * (g / 23)) * exp(-g * 5); break; }
    }
    // Air: noise that rings around the note.
    const z = r(); air += (z - air) * .5; air2 += (air - air2) * clamp(f / 5200, .05, .6); s = s * (1 - v.breath * .5) + (air - air2) * v.breath * 1.6;
    o[i] = s * env;
  }
  const add = (d, fn) => { for (let i = 0, N = min(o.length, d * RATE); i < N; i++) o[i] += fn(i / RATE); };
  switch (v.extra) {
    case 'bell': add(.5, t => .2 * exp(-t * 11) * (sin(TAU * 2350 * t) + .6 * sin(TAU * 3910 * t))); break;
    case 'china': add(.3, t => .34 * exp(-t * 26) * (sin(TAU * 2740 * t) + .7 * sin(TAU * 4310 * t))); break;
    case 'glass': add(.3, t => .16 * exp(-t * 17) * (sin(TAU * 3180 * t) + .5 * sin(TAU * 5240 * t))); break;
    case 'wood': add(.12, t => .5 * exp(-t * 42) * (sin(TAU * 690 * t) + .4 * sin(TAU * 1490 * t))); break;
    case 'drum': add(.24, t => .6 * exp(-t * 17) * sin(TAU * (150 * t + 5 * (1 - exp(-t * 30))))); break;
    case 'stone': add(.08, t => .4 * exp(-t * 60) * sin(TAU * 960 * t)); break;
    case 'steam': { let q = 0; add(D, t => { const z = r(); q += (z - q) * .4; return .16 * (z - q) * min(1, t / .02) * max(0, 1 - t / D); }); break; }
    case 'leaf': { let q = 0; add(.12, t => { const z = r(); q += (z - q) * .3; return .3 * (z - q) * exp(-t * 34) * (sin(t * 700) > 0 ? 1 : .2); }); break; }
  }
  return level(round(o), .86, .2);
}
// A croak is all peaks and would stay softer than the others: its peaks are rounded off a little first.
function round(o) { let m = 0; for (const v of o) m = max(m, abs(v)); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] / m * 1.7); return o; }

// ---- the body, by what it is made of
const tones = (list, t) => { let s = 0; for (const [f, g, k] of list) s += g * exp(-t * k) * sin(TAU * f * t); return s; };
const drop = (from, to, k, t) => sin(TAU * (to * t + (from - to) / k * (1 - exp(-k * t)))); // a tone that falls
export const BODY = {
  fur: { d: .16, tone: t => .6 * drop(360, 150, 38, t) * exp(-t * 26) + .75 * drop(820, 390, 50, t) * exp(-t * 34), noise: [.62, 1900, 30] },
  feather: { d: .19, tone: t => .5 * drop(420, 190, 30, t) * exp(-t * 28) + .22 * drop(980, 520, 40, t) * exp(-t * 40), noise: [.85, 2600, 19] },
  shell: { d: .24, tone: t => .5 * drop(380, 180, 50, t) * exp(-t * 36) + tones([[1510, .42, 30], [2380, .32, 36], [3890, .2, 48]], t), noise: [.4, 4800, 90] },
  stone: { d: .2, tone: t => .6 * drop(300, 150, 60, t) * exp(-t * 30) + tones([[655, .5, 38], [1040, .42, 46], [1730, .3, 60]], t), noise: [.7, 3000, 52] },
  water: { d: .26, tone: t => .5 * drop(260, 130, 24, t) * exp(-t * 22) + .5 * sin(TAU * (420 * t + 1900 * t * t)) * exp(-t * 19) * min(1, t / .012), noise: [.8, 2300, 17] },
  plant: { d: .18, tone: t => .5 * drop(290, 140, 40, t) * exp(-t * 28) + tones([[540, .42, 40], [890, .34, 48]], t), noise: [.8, 3700, 34, 1] },
};
export function thump(kind, strong = false, n = 0) {
  const b = BODY[kind] || BODY.fur, k = strong ? .82 : 1, o = make(b.d * (strong ? 1.3 : 1)), r = grain(kind.length * 71 + n * 131 + (strong ? 9 : 0)), [g, cut, fall, crunch] = b.noise, a = 1 - exp(-TAU * cut / RATE), low = 1 - exp(-TAU * 320 / RATE);
  let x = 0, y = 0; const shift = [.97, 1.07, .91, 1.13][n % 4];
  for (let i = 0; i < o.length; i++) {
    const t = i / RATE; x += (r() - x) * a; y += (x - y) * low; let z = (x - y) * g * 2.1 * exp(-t * fall * k); if (crunch) z *= .35 + .9 * (sin(t * 1330 + 3 * sin(t * 410)) > .1);
    o[i] = (b.tone(t * shift * k) * min(1, t / .0012) + z) * (i > o.length - 200 ? (o.length - i) / 200 : 1);
  }
  return level(o, .88, .26);
}
// ---- the rest of the layers
const layer = (d, fn, peak, rms) => { const o = make(d); let st = {}; for (let i = 0; i < o.length; i++) o[i] = fn(i / RATE, st) * (i > o.length - 260 ? (o.length - i) / 260 : 1); return level(o, peak, rms); };
const hiss = (st, r, up, down) => { const z = r(); st.a = (st.a || 0) + (z - (st.a || 0)) * up; st.b = (st.b || 0) + (st.a - (st.b || 0)) * down; return st.a - st.b; };
export function ring(combo) { // the edge through something: a dry hiss and a short clear note
  const r = grain(combo * 17), f = [0, 2480, 2790, 2110][combo] || 2480, long = combo === 3;
  return layer(long ? .34 : .2, (t, st) => .9 * hiss(st, r, .8, .35) * exp(-t * (long ? 42 : 64)) + tones([[f, .3, long ? 13 : 24], [f * 1.51, .22, 26], [f * 2.33, .16, 38]], t), .62, .13);
}
export const low = () => layer(.34, t => (.8 * drop(170, 58, 26, t) * exp(-t * 12) + .85 * drop(520, 240, 26, t) * exp(-t * 15) + .5 * drop(980, 430, 40, t) * exp(-t * 24)) * min(1, t / .002), .92, .24); // the 240 and 430 Hz above it are what a phone lets you hear
export const tock = () => layer(.11, t => (.7 * sin(TAU * 330 * t) * exp(-t * 48) + .4 * sin(TAU * 512 * t) * exp(-t * 60)) * min(1, t / .001), .6, .2);
export const ping = () => layer(.42, t => tones([[2093, .5, 9], [3136, .34, 11], [4186, .16, 16]], t) * min(1, t / .002), .5, .12);
// The two best moments. The answer: your own two notes of the clear dodge struck together, a clean cut and weight under it. The last blow:
// one deep stroke that opens and rings on, with nothing sharp in it.
export function reply() { const r = grain(21); return layer(.62, (t, st) => 1.1 * hiss(st, r, .55 * exp(-t * 9) + .1, .1) * exp(-t * 26) + .75 * drop(560, 230, 24, t) * exp(-t * 12) + .5 * drop(1050, 470, 34, t) * exp(-t * 20) + min(1, t / .004) * tones([[587.3, .34, 7], [880, .34, 6], [1174.7, .3, 6.5], [1760, .15, 9]], t), .9, .2); }
export function boom() { const r = grain(22); return layer(.95, (t, st) => 1.2 * hiss(st, r, .34 * exp(-t * 7) + .06, .06) * exp(-t * 13) + (.8 * drop(210, 74, 14, t) * exp(-t * 6) + .8 * drop(640, 294, 20, t) * exp(-t * 7) + .4 * drop(980, 440, 22, t) * exp(-t * 9)) * min(1, t / .002) + tones([[293.7, .26, 3.6], [440, .2, 4]], t) * min(1, t / .03), .94, .22); }
export function snap() { const r = grain(5); return layer(.3, (t, st) => 1.5 * hiss(st, r, .7, .12) * (exp(-t * 70) + .55 * exp(-abs(t - .045) * 130) + .4 * exp(-abs(t - .08) * 150)) + tones([[1370, .3, 26], [2210, .26, 24], [3470, .2, 22]], max(0, t - .02)) * (t > .02), .82, .2); }
export const stars = () => layer(.95, t => { let s = 0; for (let i = 0; i < 6; i++) { const q = t - .12 - i * .1, f = [1568, 2093, 1760, 2349, 1976, 2637][i]; if (q > 0) s += (.5 - i * .05) * exp(-q * 12) * (sin(TAU * f * q) + .25 * sin(TAU * f * 2.01 * q)); } return s; }, .4, .09);
export const home = () => layer(1.05, t => { let s = 0; for (const [i, f] of [392, 587.3, 784, 1174.7].entries()) { const q = t - .06 - i * .055; if (q > 0) s += .4 * exp(-q * 3.4) * min(1, q / .012) * (sin(TAU * f * q) + .3 * sin(TAU * f * 2 * q) + .12 * sin(TAU * f * 3 * q)); } return s; }, .5, .13);
// The last small sound of each kind, when it lies still: a lid that settles, plates that click down one by one, bells from high to low.
const row = (list, each) => t => { let s = 0; for (const [i, f] of list.entries()) { const q = t - i * each; if (q > 0) s += f(q); } return s; }, bell = f => q => exp(-q * 8) * min(1, q / .003) * (.5 * sin(TAU * f * q) + .2 * sin(TAU * f * 2.76 * q)), click = (f, g = 1) => q => g * (sin(TAU * f * q) * exp(-q * 62) + .5 * sin(TAU * f * 1.83 * q) * exp(-q * 90));
const breath = (seed, d, up) => { const r = grain(seed); return layer(d, (t, st) => 1.5 * hiss(st, r, up, up * .4) * sin(PI * min(1, t / d)) ** 1.4, .4, .1); };
const CLOSE = {
  ember: () => { const r = grain(31); return layer(.5, (t, st) => 1.2 * hiss(st, r, .5 * exp(-t * 8) + .06, .1) * min(1, t / .01) * exp(-t * 9) + .3 * sin(TAU * (900 * t - 700 * t * t)) * exp(-t * 11), .45, .1); },
  whistle: () => { const r = grain(32); return layer(.62, (t, st) => .42 * sin(TAU * (1750 * t - 900 * t * t)) * min(1, t / .03) * exp(-t * 4.4) + .16 * hiss(st, r, .5, .2) * exp(-t * 5) + (t > .5 ? .8 * click(1240)(t - .5) : 0), .5, .12); },
  knock: () => layer(.4, t => .9 * drop(520, 330, 20, t) * exp(-t * 15) + .4 * sin(TAU * 905 * t) * exp(-t * 26), .6, .15),
  plates: () => layer(.56, row([click(1500, .5), click(1340, .55), click(1190, .6), click(1050, .65), q => .9 * drop(420, 190, 30, q) * exp(-q * 22)], .085), .6, .13),
  bells: () => layer(.95, row([2349, 1976, 1568, 1175].map(bell), .13), .45, .11),
  horn: () => layer(.9, t => { const f = 164 - 18 * t, e = min(1, t / .09) * exp(-t * 3); return e * (.4 * sin(TAU * f * t) + .5 * sin(TAU * f * 2 * t) + .36 * sin(TAU * f * 3 * t) + .22 * sin(TAU * f * 4 * t)); }, .55, .16),
  tap: () => layer(.3, t => .5 * drop(430, 310, 24, t) * exp(-t * 17) + .5 * sin(TAU * 640 * t) * exp(-t * 24) + .3 * sin(TAU * 1180 * t) * exp(-t * 40), .55, .14),
  pop: () => layer(.34, t => { const q = t - .2; return q > 0 ? .7 * sin(TAU * (520 * q + 5200 * q * q)) * exp(-q * 30) * min(1, q / .003) : .1 * sin(TAU * (300 + 500 * t) * t) * (t / .2); }, .5, .11),
  soft: () => breath(33, .6, .22), silk: () => breath(34, .5, .5), moss: () => breath(35, .6, .12),
  glint: () => layer(.7, row([1568, 1319, 988].map(bell), .11), .32, .07),
};
export const CLOSING = { vonkel: 'ember', theepo: 'whistle', porsela: 'knock', zijdra: 'silk', bambas: 'soft', mosso: 'moss', vliero: 'silk', tingel: 'bells', dakko: 'plates', geodor: 'horn', lumi: 'glint', inkra: 'glint', kwaki: 'pop', zegella: 'bells', lotil: 'soft', snippo: 'ember', trommo: 'tap', oeli: 'silk', lampio: 'glint', sleet: 'glint', mooguard: 'horn', brinehound: 'silk', wreckclaw: 'knock', reedwraith: 'tap', leafreaper: 'plates', thornboar: 'knock', eavesfang: 'plates', shroudwing: 'silk', weirfang: 'silk', shearlynx: 'plates', hollowmount: 'knock', hornlance: 'horn', ironyoke: 'plates', horncaptain: 'horn', nian: 'horn', krakel: 'plates', diepbek: 'pop', donderwiek: 'silk', holle: 'plates' };
export const closing = species => (CLOSE[CLOSING[species]] || CLOSE.soft)();
export const ELEMENTS = {
  fire: () => { const r = grain(11); return layer(.36, (t, st) => 1.6 * hiss(st, r, .16 + .25 * exp(-t * 14), .03) * min(1, t / .012) * exp(-t * 9) + (r() > .9965 ? .9 : 0) * exp(-t * 6), .7, .15); },
  water: () => { const r = grain(12); return layer(.34, (t, st) => 1.1 * hiss(st, r, .5 * exp(-t * 7) + .08, .06) * exp(-t * 11) + .4 * sin(TAU * (520 * t + 1500 * t * t)) * exp(-t * 14) + .3 * sin(TAU * (760 * t + 2600 * t * t)) * exp(-abs(t - .09) * 40), .7, .16); },
  ice: () => { const r = grain(13); return layer(.4, (t, st) => .8 * hiss(st, r, .9, .5) * exp(-t * 60) + tones([[2640, .34, 12], [3520, .28, 15], [4980, .2, 20], [6320, .12, 26]], t), .55, .12); },
  lightning: () => { const r = grain(14); return layer(.26, (t, st) => 1.3 * hiss(st, r, .85, .25) * (sin(TAU * (96 + 30 * r()) * t) > .1 ? 1 : .12) * exp(-t * 13) + .3 * (((t * 118) % 1) - .5) * exp(-t * 16), .72, .17); },
  wind: () => { const r = grain(15); return layer(.34, (t, st) => 1.8 * hiss(st, r, .12 + .4 * sin(PI * min(1, t / .3)), .08) * sin(PI * min(1, t / .34)), .6, .15); },
  shadow: () => layer(.42, t => (.6 * drop(520, 190, 8, t) + .4 * drop(780, 300, 7, t)) * min(1, t / .05) * exp(-t * 8) * (1 + .4 * sin(TAU * 13 * t)), .6, .16),
  gravity: () => layer(.44, t => (.7 * drop(240, 90, 9, t) + .5 * drop(610, 230, 9, t)) * exp(-t * 7) * (1 + .5 * sin(TAU * 21 * t)), .7, .17),
  poison: () => layer(.38, t => { let s = 0; for (let i = 0; i < 4; i++) { const q = t - i * .075; if (q > 0) s += .5 * sin(TAU * ((520 + i * 130) * q + 2600 * q * q)) * exp(-q * 34); } return s; }, .6, .17),
};
// Every sample by name: [what it is kept under, how it is made]. The same words go to the other thread.
export const SAMPLES = {
  strike: (k, n) => ['k' + k + n, () => strike(k, n)], // STRIKES
  body: (m, s, n) => ['b' + m + s + n, () => thump(m, s, n)], ring: n => ['r' + n, () => ring(n)], low: () => ['low', low], tock: () => ['tock', tock], ping: () => ['ping', ping], snap: () => ['snap', snap], reply: () => ['reply', reply], boom: () => ['boom', boom], stars: () => ['stars', stars], home: () => ['home', home], falls: k => ['f' + k, FALLS[k]], triumph: () => ['triumph', triumph], close: id => ['z' + (CLOSING[id] || 'soft'), () => closing(id)],
  element: k => ['e' + k, ELEMENTS[k]], cry: (id, st, call, n) => ['v' + id + st + call + n, () => cry(id, st, call, n)],
};
