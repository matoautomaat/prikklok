// Coral Beach: a warm crowd that cheers, worked out here (no recording). Voices of men and women with open mouths ("yaaay", "hooray"), clapping hands under them; soft above 4 kHz.
import { RECIPE } from '../lands_sound.js';
const SR = 32000, { sin, exp, PI, min, max, cos } = Math; let s = 4711; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, mix = (a, b, k) => a + (b - a) * k;
const VOWEL = { e: [480, 1750], a: [760, 1220], o: [480, 860], u: [340, 760] }; // two rooms of the mouth: what makes it a voice and not a horn
// one voice: from vowel to vowel, up a little and down again, with breath in it
function voice(b, t, d, f, way, v) {
  const i0 = t * SR | 0, n = min(b.length - i0, d * SR | 0); if (n <= 0) return; let p = rnd(), a1 = 0, a2 = 0, c1 = 0, c2 = 0, lp = 0; const vr = 4.6 + rnd() * 1.4, up = .10 + .14 * rnd(), rough = .5 + .5 * rnd(); let k1 = 0, k2 = 0, r1 = 0, r2 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n; if (i % 64 === 0) { const q = u * (way.length - 1), j = min(way.length - 2, q | 0), A = VOWEL[way[j]], B = VOWEL[way[j + 1]], k = q - j; k1 = 2 * cos(2 * PI * mix(A[0], B[0], k) / SR); k2 = 2 * cos(2 * PI * mix(A[1], B[1], k) / SR); r1 = exp(-PI * 110 / SR); r2 = exp(-PI * 170 / SR); }
    p += f * (1 + up * sin(PI * min(1, u * 1.25)) - .10 * max(0, u - .7) + .010 * sin(2 * PI * vr * i / SR)) / SR; const w = p % 1, puls = (w < .42 ? sin(PI * w / .42) ** 2 : 0) - .21 + (rnd() - .5) * .10 * rough; lp += .8 * (puls - lp);
    const y1 = lp + k1 * r1 * a1 - r1 * r1 * a2; a2 = a1; a1 = y1; const y2 = lp + k2 * r2 * c1 - r2 * r2 * c2; c2 = c1; c1 = y2; b[i0 + i] += v * ((y1 - .93 * a2) * .09 + (y2 - .97 * c2) * .55) * min(1, u * 14) * (1 - u) ** .8;
  }
}
function clap(b, t, v) { const i0 = t * SR | 0, n = min(b.length - i0, .05 * SR | 0), h = .22 + .16 * rnd(); let x = 0, y = 0; for (let i = 0; i < n; i++) { x += h * (rnd() * 2 - 1 - x); y += .08 * (x - y); b[i0 + i] += v * (x - y) * min(1, i / 30) * exp(-i / SR / .010); } }
const YAY = ['e', 'a', 'e'], HEY = ['e', 'e'], WOO = ['u', 'o', 'u'], HOORAY = ['o', 'u', 'e', 'a'];
function* crowd(b, long, n, claps) {
  for (let i = 0; i < n; i++) { const man = i % 2, d = min(long - .1, 1.1 + 1.0 * rnd()), t = i < 5 ? .02 + .10 * rnd() : (long - d) * rnd(); voice(b, t, d, man ? 150 + 60 * rnd() : 255 + 95 * rnd(), [YAY, WOO, YAY, HOORAY][i % 4], .55 + .35 * rnd()); yield; }
  for (let i = 0; i < claps; i++) { const t = .15 + (long - .4) * i / claps + .05 * rnd(); clap(b, t, 11 * (1 - .6 * i / claps)); if (i % 12 === 11) yield; }
}
Object.assign(RECIPE, {
  joy_big: [4.6, .55, b => crowd(b, 4.6, 26, 90)], joy_small: [2.4, .4, b => crowd(b, 2.4, 9, 30)], joy_hey: [.7, .2, function* (b) { voice(b, 0, .55, 262, HEY, .8); yield; voice(b, .05, .5, 178, HEY, .6); }],
});
