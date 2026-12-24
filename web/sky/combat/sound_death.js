// What you hear when one goes down, by what beat it. Worked out by formulas like all the rest (sound_hits.js); each has the
// same course as the movement in view_death.js: what grips it, the moment it gives way, and how it dissolves.
const RATE = 32000, { sin, cos, PI, min, max, exp, abs, ceil } = Math, TAU = PI * 2;
const grain = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const bell = (t, a, b) => t > a && t < b ? sin(PI * (t - a) / (b - a)) : 0; // swells and goes
const fall = (from, to, k, t) => sin(TAU * (to * t + (from - to) / k * (1 - exp(-k * t)))), hit = (t, at, k) => t > at ? exp(-(t - at) * k) : 0;
function make(d, seed, fn, peak = .75, rms = .16) {
  const o = new Float32Array(ceil(d * RATE)), r = grain(seed), st = { a: 0, b: 0 };
  const air = (up, down) => { st.a += (r() - st.a) * up; st.b += (st.a - st.b) * down; return st.a - st.b; };
  let m = 0, e = 0, n = 0;
  for (let i = 0; i < o.length; i++) { const v = o[i] = fn(i / RATE, air, r) * min(1, i / 60) * min(1, (o.length - i) / 400); m = max(m, abs(v)); if (abs(v) > .004) { e += v * v; n++; } }
  const k = min(peak / (m || 1), rms / (Math.sqrt(e / (n || 1)) || 1)); for (let i = 0; i < o.length; i++) o[i] *= k; return o;
}
const chimes = (t, list, k) => { let s = 0; for (const [at, f, g] of list) if (t > at) s += g * exp(-(t - at) * k) * (sin(TAU * f * (t - at)) + .35 * sin(TAU * f * 2.76 * (t - at))); return s; };
export const FALLS = {
  // the edge right through, and a soft shimmer as it goes
  blade: () => make(.95, 41, (t, air) => 1.6 * air(.85, .3) * (exp(-t * 26) + .16 * bell(t, .6, .95)) + chimes(t, [[.01, 2610, .3], [.012, 3920, .16]], 11) + chimes(t, [[.62, 1568, .1], [.69, 2093, .09], [.76, 2637, .08]], 9)),
  // held stiff by a rattling current, then it lets go
  lightning: () => make(.95, 42, (t, air, r) => 1.5 * air(.9, .3) * (sin(TAU * 58 * t) > .15 ? 1 : .1) * (t < .4 ? .9 - t : 0) + .45 * (((t * 116) % 1) - .5) * (t < .4 ? 1 : exp(-(t - .4) * 40)) + (r() > .995 ? .9 : 0) * hit(t, .4, 7) + 1.3 * air(.7, .4) * hit(t, .4, 32)),
  // flares up, then crumbles with small crackles
  fire: () => make(1.15, 43, (t, air, r) => 2.4 * air(.13 + .2 * exp(-t * 5), .03) * (bell(t, 0, .62) + .22 * bell(t, .4, 1.15)) + (r() > .9972 ? r() * 1.4 : 0) * bell(t, .1, 1.15) + .3 * fall(210, 90, 6, t) * exp(-t * 6)),
  // freezes with a rising squeak, two ticks, and breaks like thin glass
  ice: () => make(1.35, 44, (t, air) => .22 * sin(TAU * (1500 * t + 1500 * t * t)) * bell(t, 0, .22) + .8 * air(.9, .5) * (exp(-t * 30) + .6 * hit(t, .4, 90) + .7 * hit(t, .56, 90) + 1.7 * hit(t, .72, 17))
    + (t > .72 ? chimes(t - .72, [[0, 3140, .4], [.012, 4210, .3], [.03, 5230, .24], [.07, 3710, .26], [.13, 4720, .2], [.21, 3390, .16], [.3, 5480, .12]], 12) : 0)),
  // one great breath that lifts it and runs away
  wind: () => make(1.05, 45, (t, air) => 2.6 * air(.07 + .34 * bell(t, 0, .8), .05) * (bell(t, 0, .85) ** .8 + .25 * bell(t, .6, 1.05)) + .16 * sin(TAU * (420 * t + 260 * t * t)) * bell(t, .02, .7)),
  // a weight that comes down slowly, and a small pop inwards
  gravity: () => make(1.1, 46, (t, air) => (.8 * fall(300, 74, 4, t) + .5 * fall(610, 150, 4, t)) * bell(t, 0, 1) ** .6 * (1 + .5 * sin(TAU * (14 + 30 * t) * t)) + .9 * air(.3, .1) * hit(t, .42, 24) + (t > .85 ? .7 * sin(TAU * (900 * (t - .85) + 2600 * (t - .85) ** 2)) * exp(-(t - .85) * 28) : 0)),
  // a low hum that opens, a sigh the wrong way round
  shadow: () => make(1.2, 47, (t, air) => (.5 * fall(290, 110, 2.6, t) + .36 * fall(437, 168, 2.6, t)) * bell(t, 0, 1.2) * (1 + .5 * sin(TAU * 7 * t)) + 1.7 * air(.16 + .25 * t, .07) * bell(t, .1, 1.15) ** 2),
  // a wave under it, and the bubbles it leaves
  water: () => make(1.2, 48, (t, air) => { let s = 1.8 * air(.12 + .3 * bell(t, 0, .7), .05) * (bell(t, 0, .75) + .4 * hit(t, .66, 9)); for (let i = 0; i < 7; i++) { const q = t - .5 - i * .087; if (q > 0) s += .32 * sin(TAU * ((420 + 95 * ((i * 5) % 7)) * q + 2700 * q * q)) * exp(-q * 32); } return s; }),
};
// The last one of all: three warm notes up, one after the other, a deep one under them.
export const triumph = () => make(1.5, 49, t => { let s = .5 * sin(TAU * 98 * t) * exp(-t * 3) * min(1, t / .02); for (const [i, f] of [392, 493.9, 587.3, 784].entries()) { const q = t - i * .075; if (q > 0) s += .34 * exp(-q * 3.2) * min(1, q / .01) * (sin(TAU * f * q) + .3 * sin(TAU * f * 2 * q) + .1 * sin(TAU * f * 3 * q)); } return s; }, .55, .14);
