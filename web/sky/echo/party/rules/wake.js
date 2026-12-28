// PADDLE PAIR: two in a boat, each has one oar. A tap is a stroke: both row and it goes straight on, one rows and it turns to the side of the one who rests.
// Row over the lanterns: the boat gets them, so both of you do. A stroke at the same time as your friend goes a good bit further.
// s.w[b]: a boat: [x, z, vx, vz, which way it points, how fast it turns]   s.q: the lanterns: [x, z, gold, the step from which it may be taken]   s.o[i]: when you rowed last   s.p[i].c: rest before the next stroke
import { DT, base, rnd, between, emit, left, hypot, sin, cos } from './kit.js';
export const R = 6.6, SHIP = 1.05, REST = 9, SEAT = 0.62, WORTH = [1, 3], RISE = 18, MANY = 6;
const FROM = [[-3.4, 0, 0], [3.4, 0, Math.PI]], { atan2, PI, abs } = Math, turn = a => atan2(sin(a), cos(a));
export const secs = 40, hands = 'tap';
export const boat = (n, i) => (n === 4 ? i >> 1 : i % 2), side = (n, i) => (n === 4 ? (i % 2 ? 1 : -1) : i > 1 ? 1 : -1), mates = (n, b) => Array.from({ length: n }, (_, i) => i).filter(i => boat(n, i) === b); // side -1: the left hand of the boat
export const seat = (w, d) => [w[0] - cos(w[4]) * d * SEAT, w[1] + sin(w[4]) * d * SEAT];
function sit(s) { for (let i = 0; i < s.n; i++) { const p = s.p[i], w = s.w[boat(s.n, i)]; [p.x, p.z] = seat(w, side(s.n, i)); p.vx = w[2]; p.vz = w[3]; p.a = w[4]; } }
function float(s, gold) { let x = 0, z = 0; for (let k = 0; k < 9; k++) { const a = between(s, 0, 2 * PI), l = between(s, 1, R - 1.5); x = cos(a) * l; z = sin(a) * l; if (s.w.every(w => hypot(w[0] - x, w[1] - z) > 2.6) && s.q.every(q => hypot(q[0] - x, q[1] - z) > 2)) break; } s.q.push([x, z, gold ? 1 : 0, s.t + RISE]); }
export function start(seed, n) { const s = base(seed, n, secs, { w: FROM.map(([x, z, a]) => [x, z, 0, 0, a, 0]), q: [], o: Array(n).fill(-99), g: 0 }); for (let k = 0; k < MANY; k++) float(s, false); sit(s); return s; }
function stroke(w, d, much) { w[2] += sin(w[4]) * much; w[3] += cos(w[4]) * much; w[5] += d * 0.062; }
export function step(s, I) {
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i]; if (p.c > 0) p.c--; if (p.h > 0) p.h--; if (!I[i].tap || p.c) continue;
    const b = boat(s.n, i), w = s.w[b], all = mates(s.n, b), mate = all.find(j => j !== i), both = mate !== undefined && s.t - s.o[mate] <= 4; p.c = REST; s.o[i] = s.t; if (all.length > 1) stroke(w, side(s.n, i), both ? 1.9 : 1.15); else stroke(w, Math.max(-1.4, Math.min(1.4, aim(s, b) * 1.6)), 1.9); /* alone in a boat: both oars, and they mind the way */ emit(s, both ? 'both' : 'row', i, p.x, p.z);
  }
  for (const [b, w] of s.w.entries()) {
    w[4] = turn(w[4] + w[5]); w[5] *= 0.88; const f = w[2] * sin(w[4]) + w[3] * cos(w[4]), x = w[2] - sin(w[4]) * f, z = w[3] - cos(w[4]) * f; w[2] = sin(w[4]) * f * 0.968 + x * 0.86; w[3] = cos(w[4]) * f * 0.968 + z * 0.86; w[0] += w[2] * DT; w[1] += w[3] * DT;
    const d = hypot(w[0], w[1]), e = R - SHIP; if (d > e) { w[0] *= e / d; w[1] *= e / d; const o = (w[2] * w[0] + w[3] * w[1]) / (e * e); if (o > 0) { if (o * e > 2) emit(s, 'bank', mates(s.n, b)[0], w[0], w[1]); w[2] -= w[0] * o * 1.4; w[3] -= w[1] * o * 1.4; } w[5] += Math.sign(turn(atan2(-w[0], -w[1]) - w[4])) * 0.006; } // the reeds push the bow back to the middle
  }
  const [a, b] = s.w, x = b[0] - a[0], z = b[1] - a[1], d = hypot(x, z) || 1; if (d < SHIP * 2) {
    const u = x / d, v = z / d, o = SHIP - d / 2, hit = (a[2] - b[2]) * u + (a[3] - b[3]) * v; a[0] -= u * o; a[1] -= v * o; b[0] += u * o; b[1] += v * o;
    if (hit > 0) { const k = hit * 0.9; a[2] -= u * k; a[3] -= v * k; b[2] += u * k; b[3] += v * k; if (hit > 2.2) { const from = sin(a[4]) * u + cos(a[4]) * v > -(sin(b[4]) * u + cos(b[4]) * v) ? 1 : 0, w = s.w[from]; w[5] += (rnd(s) < 0.5 ? -1 : 1) * 0.09; for (const i of mates(s.n, from)) s.p[i].h = 14; emit(s, 'bonk', mates(s.n, from)[0], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } }
  }
  for (let k = s.q.length - 1; k >= 0; k--) { const q = s.q[k]; if (s.t < q[3]) continue; const b = s.w.findIndex(w => hypot(w[0] + sin(w[4]) * 0.4 - q[0], w[1] + cos(w[4]) * 0.4 - q[1]) < 1.3); if (b < 0) continue; for (const i of mates(s.n, b)) s.pts[i] += WORTH[q[2]]; emit(s, q[2] ? 'gold' : 'get', mates(s.n, b)[0], q[0], q[1]); s.q.splice(k, 1); }
  const T = left(s); while (s.q.length < MANY + (T < 10 ? 2 : 0) && T > 1) { const gold = ++s.g % 7 === 0; float(s, gold); if (gold) emit(s, 'shine', -1, s.q.at(-1)[0], s.q.at(-1)[1]); }
  sit(s); if (s.t >= s.end) s.over = 1;
}
export function aim(s, b) { // how far to turn for the best lantern (more than nothing: to the side of the left oar's rest)
  const w = s.w[b], x = w[0] + w[2] * 0.3, z = w[1] + w[3] * 0.3; let best = 0, m = 1e9; for (const q of s.q) { const d = hypot(q[0] - x, q[1] - z), t = turn(atan2(q[0] - x, q[1] - z) - w[4] - w[5] * 6), k = d + abs(t) * 1.6 - q[2] * 3; if (k < m) { m = k; best = t; } } return best;
}
export function bot(s, i) { // rows when the boat should not turn its way; dreams a little now and then
  const p = s.p[i], m = s.b[i]; if (s.t >= m[0]) { m[0] = s.t + 30 + Math.round(rnd(s) * 60); m[1] = rnd(s) < 0.22 ? 1 : 0; }
  const t = aim(s, boat(s.n, i)) * side(s.n, i); return { x: 0, y: 0, tap: !p.c && (s.n < 4 && mates(s.n, boat(s.n, i)).length < 2 || t > (m[1] ? 0.1 : -0.3)) };
}
