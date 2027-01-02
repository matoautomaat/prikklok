// THE HERD: a patrol of the Horned Kingdom walks its road, there and back (places/bull_guard.js: path). The leader in front, the others one step behind him on both sides; at each end they stand and look round.
// Where they are comes from the shared clock and the name of their home, so every phone shows the same without a message (as in same_wild.js). Only a picture: who they are is said by rules/wilds.js.
//   legOf(home, ms) -> { way: 1 | -1, u: 0..1 how far on that way }      placeAt(home, slot, ms) -> { x, z } where it would be now      nextOf(home, slot, b, ms) -> { x, z } | null (at the end: stand)
//   chase(way, b, ms) -> { x, z, pace, late } who walks it alone and is held up now and then: a point just ahead on the road, and how fast, to be where the clock says again; pace 0: wait for it (bull/people.js)
import { hash } from './rules/rand.js';
const PACE = 1.05, STAND = 7, BACK = 1.9, SIDE = 1.25, { hypot, max, min, floor } = Math; // m/s, seconds at an end, metres
const long = P => P.reduce((n, p, i) => i ? n + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);
const beside = (slot, dx, dz) => { const n = hypot(dx, dz) || 1, s = slot ? (slot % 2 ? 1 : -1) : 0, b = slot ? BACK * Math.ceil(slot / 2) : 0; return [(-dx * b + -dz * s * SIDE) / n, (-dz * b + dx * s * SIDE) / n]; };
export function legOf(h, ms) { const walk = long(h.path) / PACE, turn = walk + STAND, t = ms / 1000 + hash('march', h.id) % 977, k = floor(t / turn); return { way: k % 2 ? -1 : 1, u: min(1, (t - k * turn) / walk), left: max(0, (k + 1) * turn - t) }; }
export function placeAt(h, slot, ms) {
  const { way, u } = legOf(h, ms), P = way > 0 ? h.path : [...h.path].reverse(); let m = u * long(P);
  for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = hypot(dx, dz); if (m > l && i < P.length - 1) { m -= l; continue; } const k = min(1, m / l), [a, b] = beside(slot, dx, dz); return { x: P[i - 1][0] + dx * k + a, z: P[i - 1][1] + dz * k + b }; }
}
export function nextOf(h, slot, b, ms) {
  const { way } = legOf(h, ms), P = way > 0 ? h.path : [...h.path].reverse(); let near = 0, d = 1e9; for (let i = 0; i < P.length; i++) { const j = min(i + 1, P.length - 1), k = max(0, j - 1), [x, z] = beside(slot, P[j][0] - P[k][0], P[j][1] - P[k][1]), q = hypot(P[i][0] + x - b.x, P[i][1] + z - b.z); if (q < d) { d = q; near = i; } }
  const i = d > 2.2 ? near : near + 1; if (i >= P.length) return null; const k = max(1, i), [x, z] = beside(slot, P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return { x: P[i][0] + x, z: P[i][1] + z, far: d > 5 };
}
const on = (P, m) => { for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = hypot(dx, dz); if (m > l && i < P.length - 1) { m -= l; continue; } const k = max(0, min(1, m / l)); return [P[i - 1][0] + dx * k, P[i - 1][1] + dz * k]; } };
export function chase(h, b, ms) {
  const P = h.path, all = long(P), { way, u } = legOf(h, ms); let own = 0, best = 1e9, sum = 0;
  for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = hypot(dx, dz), k = max(0, min(1, ((b.x - ax) * dx + (b.z - az) * dz) / (l * l))), q = hypot(ax + dx * k - b.x, az + dz * k - b.z); if (q < best) { best = q; own = sum + k * l; } sum += l; }
  const late = ((way > 0 ? u : 1 - u) * all - own) * way, [x, z] = on(P, max(0, min(all, own + way * 1.6))), end = way > 0 ? all - own : own; return { x, z, late, pace: late < -.5 || end < .4 ? 0 : max(.7, min(2, PACE + late)) };
}
