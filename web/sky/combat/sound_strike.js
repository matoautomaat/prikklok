// STRIKES: the short dull sound of a plain blow on you, one for each kind (view_strike.js): teeth, claw, horn, beak, flat hand, shot, and a shot that leaves.
// Only formulas, like all the rest (sound_hit_made.js), so the other thread can work them out. Under a quarter of a second, no ring, no tail: an ability is always bigger.
const RATE = 32000, { sin, PI, min, max, exp, abs, ceil } = Math, TAU = PI * 2;
const grain = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const drop = (t, from, to, k) => sin(TAU * (to * t + (from - to) / k * (1 - exp(-k * t)))), at = (t, t0, k) => t > t0 ? exp(-(t - t0) * k) : 0, swell = (t, a, b) => t > a && t < b ? sin(PI * (t - a) / (b - a)) : 0;
// d: seconds; f(t, air, r): one moment of it. air(up, down): the grain between two heights..
const FORM = {
  bite: [.17, (t, air) => .8 * at(t, .004, 42) * drop(t, 210, 95, 40) + (at(t, 0, 260) + .9 * at(t, .034, 210)) * air(.85, .3) * 2.2 + .35 * at(t, .034, 90) * sin(TAU * 640 * t)], // two rows of teeth, one just behind the other, on something soft
  claw: [.19, (t, air) => .6 * at(t, .03, 38) * drop(t, 180, 90, 36) + air(.62, .16) * (swell(t, 0, .05) + .8 * swell(t, .026, .08) + .6 * swell(t, .052, .115)) * 1.9], // three short scratches through cloth
  butt: [.24, (t, air) => 1.1 * at(t, 0, 21) * drop(t, 165, 58, 26) + .5 * at(t, 0, 95) * air(.3, .05) * 2 + .25 * at(t, 0, 70) * sin(TAU * 330 * t)], // a head against your ribs
  peck: [.12, (t, air) => .75 * at(t, 0, 95) * sin(TAU * 880 * t) + .4 * at(t, 0, 150) * sin(TAU * 1490 * t) + .5 * at(t, 0, 55) * drop(t, 260, 130, 60) + at(t, 0, 420) * air(.9, .4)], // a hard point, dry
  slap: [.18, (t, air) => at(t, 0, 48) * air(.5, .09) * 2.4 + .7 * at(t, .003, 40) * drop(t, 240, 110, 45)], // flat and broad
  shot: [.2, (t, air) => .7 * at(t, 0, 34) * drop(t, 420, 120, 55) + .8 * at(t, .002, 60) * air(.4, .1) * 1.8], // a small thing that bursts on you
  fly: [.2, (t, air) => swell(t, 0, .19) * air(.42 - t * 1.1, .12) * 1.6 + .3 * swell(t, 0, .07) * drop(t, 300, 520, 20)], // it leaves
};
export const STRIKES = Object.keys(FORM);
// EVEN: equal samples are not equally loud to an ear. With these every one lands about 2 dB under your own light blow (tests/sky/tools/strike-loudness.mjs): the claw was 3 dB above it, the beak 7 below.
export const EVEN = { bite: 1.12, claw: .55, butt: .94, peck: 1.88, slap: 1.07, shot: 1.17, fly: .8 };
export function strike(kind, n = 0) {
  const [d, f] = FORM[kind], o = new Float32Array(ceil(d * RATE)), r = grain(907 + STRIKES.indexOf(kind) * 131 + n * 17), pace = 1 + (n - .5) * .09; let a = 0, b = 0, m = 0, e = 0, c = 0;
  const air = (up, down) => { a += (r() - a) * up; b += (a - b) * down; return a - b; };
  for (let i = 0; i < o.length; i++) { const v = o[i] = f(i / RATE * pace, air) * min(1, i / 40) * min(1, (o.length - i) / 700); m = max(m, abs(v)); if (abs(v) > .004) { e += v * v; c++; } }
  const k = min(.72 / (m || 1), .17 / (Math.sqrt(e / (c || 1)) || 1)); for (let i = 0; i < o.length; i++) o[i] *= k; return o;
}
