// WOLKENTUIN, the palace of ice: the raw blocks and the frozen wave at its foot stop you, so that nobody stands inside the ice. One body for all of it, a little inside what you see and leaning with it
// (the shapes: castle.js, zones rock and foot). Its outline changes with the height (face: sim.js), so whoever comes down on a block slides off it and nobody stands on one. Local metres, both sides alike.
//   iceBody() -> a row for solids() in castle_plan.js    GROW.k 0..1: how far it has come    iceComes(dt, H, bodies): it comes, in two and a half seconds (run.js), and whoever stands there is put aside softly:
//   you by sim.js, who walks with you (bodies of nav.js: the princess, the bear, a pet) here
const { abs, min, max, hypot } = Math, IN = .8, HALF = .56;
export const GROW = { k: 1 };
// [x, z, from, how high, how thick, leaning x, z: as they stand in castle.js; what stands on the roof has its own bodies (castle_plan.js, 'raw')
const REAR = [[12.3, -10.2, 33, 3.1, 1.6], [15, -11.4, 21, 2.4, 3.2], [12.4, -13.4, 17, 2.3, 1.8], [15.4, -8.4, 13, 2, 3.2], [9.6, -13, 13, 1.8, .3], [17.2, -10.4, 9, 1.7, 2.8], [13.4, -6.6, 10, 1.6, 1.8], [16.4, -13.4, 11, 1.7, 2.8], [8, -14.2, 7.3, 1.4, .2], [16.6, -6.4, 5.6, 1.4, 2.2]].map(([x, z, y, r, l], i) => [x, z, -1.2, y + 1.2, r, i ? l : l / 2, z < -9 ? -l * .35 : l * .2]);
const TEETH = [[10.6, 6.3, 15.2, 1.7], [10.9, -9.7, 16.6, 1.9], [12.1, 4.2, 9.6, 1.3], [11.9, -3.4, 8.6, 1.25], [12.1, .6, 7.4, 1.15], [9, 7.5, 7.6, 1.05], [14.2, 2.6, 6.2, 1.5], [14.8, -2.6, 7.6, 1.6]].map(([x, z, y, r], i) => { const y0 = x > 13 ? -1.4 : 2.6; return [x, z, y0, y - y0, r, .4 + i * .12, z > 0 ? .3 : -.3]; });
export const BLOCKS = [...REAR, ...TEETH];
// the ways that stay free, right through the ice where it leaves no room: along the wall on the ledge, out of its corner at the back, and round the foot. [height from, to, points x, z, half as wide as this if not HALF]
export const LANES = [[4.1, 7.5, [[6, 7.5], [8, 8.15], [10.1, 8.15], [11.05, 6.7], [10.95, 5], [10.95, -7.8]]], [4.1, 7.5, [[8.4, -11.2], [11, -12.1], [11.2, -13.8]], .8], [-3, 4.1, [[15.4, 1], [15.9, -.5], [16.6, -2.6], [16.2, -4.6], [15.1, -6.4], [14.6, -8], [14.5, -10.6], [13.6, -13.2], [12.2, -14.7], [9.5, -16.8], [7, -17.6]]]];
const line = (P, x, z) => { let d = 99; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], X = P[i][0] - a, Z = P[i][1] - b, k = max(0, min(1, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z))); d = min(d, hypot(x - a - X * k, z - b - Z * k)); } return d; };
const thick = [[0, 1], [.36, 1], [.77, .88], [1, .62]], at = (L, t) => { let i = 1; while (i < L.length - 1 && t > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * max(0, min(1, (t - a[0]) / (b[0] - a[0]))); };
const WAVE = [[-1, 1.1], [.5, .95], [1.1, .6], [1.7, .3], [2.9, .1], [3.75, .3], [4.1, .2]]; // how far it stands out, by height
const both = (a, b, k = .35) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k / 4; }; // the nearest of two, with the corner between them filled a little: nobody sticks in it
export function iceAt(x, z, y = 1) { // metres to the ice at this height, < 0: in it
  const a = abs(x); let d = 9; if (a < 5 && z > -12) return d;
  for (const [X, Z, y0, h, r, lx, lz] of BLOCKS) { const t = (y - y0) / h; if (t < 0 || t > .97) continue; const q = t * t, u = hypot(a - X - lx * q, z - Z - lz * q) - r * IN * at(thick, t) * min(1, (.97 - t) * h / .8); if (u < d + .35) d = both(d, u); }
  if (y < 4.1) { const w = at(WAVE, y), u = a - 13, v = abs(z + 2.5) - 10.5, b = u > 0 && v > 0 ? hypot(u, v) : max(u, v); d = both(d, max(min(b, hypot(a, z + 12.9) - 4.4) - w, z - 8)); d = min(d, hypot(max(0, abs(a - 9.4) - 3.4), max(0, abs(z - 8) - .35)) - .05); } // the wave round the hall, the curtain beside the stair
  if (d < .8) for (const [lo, hi, P, w = HALF] of LANES) if (y >= lo && y < hi) d = max(d, w - line(P, a, z));
  return d + max(0, 1 - GROW.k) * 4;
}
export const iceBody = () => ({ kind: 'land', name: 'ice', face: true, x: 0, z: -3.5, y: 99, h: 102, hx: 21.5, hz: 13.5, sd: iceAt, top: () => 99 });
export function iceComes(dt, H, bodies = []) {
  if (GROW.k >= 1.4) return; GROW.k = min(1.4, GROW.k + dt / 2.5); // a second longer, for who walks with you
  for (const b of bodies) { const x = b.x - H.x, z = b.z - H.z, y = b.y + .6; if (b.off || abs(x) > 22 || abs(z) > 20 || y > 34) continue; const d = iceAt(x, z, y) - b.r - .06; if (d >= 0) continue;
    const step = f => { const u = f(x + .05, z) - f(x - .05, z), v = f(x, z + .05) - f(x, z - .05), l = hypot(u, v) || 1, k = min(-d, 3 * dt) / l; return [u * k, v * k]; }; let [u, v] = step((a, c) => iceAt(a, c, y));
    if (y > 4.1 && y < 7.5 || iceAt(x + u, z + v, y) - b.r - .06 < d + hypot(u, v) * .3) [u, v] = step((a, c) => -min(...LANES.map(([lo, hi, P]) => (y >= lo && y < hi ? line(P, abs(a), c) : 99)))); // between two blocks, and on the ledge (nobody falls off it): to the way that stays free
    b.x += u; b.z += v; }
}
