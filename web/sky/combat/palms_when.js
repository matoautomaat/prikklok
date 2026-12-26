// The beats of Summon Enlightenment (61). No imports: the rules' numbers go in, picture, lens and sound all read the same moments (the thread that makes the sounds too).
// short(s): in a fight, seconds from the first tick, from the numbers in spells_more.js. LONG: the finale, seconds from its first picture.
//   join: the palms meet · sky: it gets quiet and violet · open: the cloud parts · arms: [the first pair unfolds, the last one stands] · hush: nothing moves · first: one heavy palm ·
//   rain: [the first of the storm lands, the last one] · all: every arm open, light over everything · end: the figure is gone again
const { sin, cos, min, max, PI, floor, sqrt } = Math, K = 1 / 60, clamp = x => min(1, max(0, x)), noise = n => { const x = sin(n * 91.3 + 4.7) * 15731.743; return x - floor(x); };
export const span = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const short = s => { const rain = s.first + s.wait, over = rain + s.beats * s.every; return { join: .12, sky: .3, open: .75, arms: [1.05, 2.25], hush: s.quiet * K, first: s.first * K, rain: [rain * K, (over - s.every) * K], all: s.last * K, end: s.last * K + 1.5 }; };
export const LONG = { join: .5, sky: 1.5, open: 2.5, arms: [3.4, 5.6], hush: 7.05, first: 7.8, rain: [8.45, 10.1], all: 10.55, end: 12.4 };

// The storm: so many palms, each with its place (in radii of the crater), its moment and its size; faster and faster. The same list every time.
export const PALMS = 100, FALL = .34, GONE = .42; // how many, seconds from the sky to the ground, seconds until its light is spent
export const palms = Array.from({ length: PALMS }, (_, i) => { const u = i / (PALMS - 1), a = i * 2.39996 + noise(i) * .7, r = sqrt(noise(i + 40)) * (.35 + .65 * min(1, u * 1.6)); return { u: u ** .62, x: sin(a) * r, z: cos(a) * r, size: .75 + .5 * noise(i + 80), turn: (noise(i + 120) - .5) * 1.1, lean: .12 + .22 * noise(i + 160) }; });
export const landsAt = (B, i) => B.rain[0] + (B.rain[1] - B.rain[0]) * palms[i].u;

// The wheel: so many arms in three rings, seen from the front. turn: from straight up, long: in heights of the body, back: how far behind it; when: 0..1, its place in the row. Always in pairs, left and right.
export const WHEEL = []; for (const [n, long, back, off] of [[20, .66, .05, 0], [17, .55, .025, .5], [12, .43, 0, .25]]) for (let i = 0; i < n; i++) for (const side of [-1, 1]) WHEEL.push({ side, turn: (.018 + (i + off) / n * .84) * PI, long, back, bow: .10 + .05 * noise(i + n) });
{ const row = WHEEL.filter(q => q.side > 0).map(q => q.turn).sort((a, b) => b - a); for (const q of WHEEL) q.when = row.indexOf(q.turn) / (row.length - 1); }

// How everything stands at t. Pure: the same t gives the same picture, so a film can also be looked at out of order.
export function state(t, B) {
  const gone = span(t, B.all + .35, B.end), k = span(t, B.open + .05, B.open + .75) * (1 - gone), all = span(t, B.all - .1, B.all + .12) * (1 - span(t, B.all + .5, B.end));
  return { t, k, gone, all, join: span(t, B.join, B.join + .45), sky: span(t, B.sky, B.sky + .55) * (1 - span(t, B.all + .3, B.end - .1)), cloud: span(t, B.sky + .1, B.open) * (1 - span(t, B.open + .7, B.open + 1.5)), part: span(t, B.open, B.open + .8),
    hush: span(t, B.hush, B.hush + .12) * (1 - span(t, B.first - .06, B.first)), lit: .55 + .3 * span(t, B.arms[0], B.arms[1]) - .25 * span(t, B.hush, B.hush + .2) * (1 - span(t, B.first - .1, B.first)) + .3 * all + .35 * max(0, 1 - max(0, t - B.first) / .35) * (t >= B.first ? 1 : 0),
    first: t < B.first - .34 || t > B.first + 1 ? null : { y: 1 - clamp((t - B.first + .34) / .34) ** 2.4, k: span(t, B.first - .34, B.first - .26) * (1 - span(t, B.first + .3, B.first + .75)) },
    hit: t - B.first, crater: t < B.first ? 0 : .55 * span(t, B.first, B.first + .1) + .45 * clamp((t - B.rain[0]) / (B.rain[1] - B.rain[0])) };
}
// One arm of the wheel at t: { turn, long: 0..1 of its own length, k }, or null before it is there.
export function armAt(q, t, B, out) { const each = (B.arms[1] - B.arms[0]) * .42, from = B.arms[0] + q.when * (B.arms[1] - B.arms[0] - each), u = clamp((t - from) / each); if (u <= 0) return null; const e = 1 - (1 - u) ** 3; out.turn = (.05 + (q.turn / PI - .05) * e) * PI; out.long = .5 + .5 * min(1, e * 1.15); out.k = min(1, u * 4); return out; }
