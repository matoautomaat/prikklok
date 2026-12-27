// Bellwater Reach, the meadow between the wharf and the cherry trees: bands of flowers, each in one colour, stepping stones from the small gate along the
// brook to a place to sit, and three small finds beside them. Only what stands there; the picture of it: echo/bellwater/meadow.js.
import { Math } from '../combat/rt_exact.js';
const { hypot, ceil } = Math;
const CORAL = 0xf26a52, GOLD = 0xffc93c, ROSE = 0xf58bab, LILAC = 0xa77be0, BLUE = 0x6f9cf0;
export const REST = { x: -.4, z: -13.4, r: 2.1 }; // a round floor of flat stones
const LINE = [[-1.5, 29.5], [-2, 24], [-1.2, 18], [-.6, 12], [-1.4, 6], [-.9, 0], [.5, -5.5], [.1, -10.4]];
export const BANDS = [
  [CORAL, [[-10, 19.5], [-14, 14], [-20, 11.5], [-27, 12]]], [GOLD, [[2.2, 23], [2, 17], [1.7, 12]]], [ROSE, [[-4.4, 11.5], [-5.4, 4], [-5.2, -3], [-4.6, -10]]], [BLUE, [[-9, -11], [-13, -18], [-14, -27], [-9, -36]]],
  [LILAC, [[-20, 28], [-28, 28.5], [-36, 31]]], [CORAL, [[-1, -20], [0, -29], [-5, -38]]], [GOLD, [[19, 14.5], [24, 9], [31, 3]]],
  [ROSE, [[-5.6, 38.5], [-7.6, 33.5], [-10.6, 29.5]]], [LILAC, [[3.4, 31.5], [4.6, 26.5], [2.6, 25]]], [BLUE, [[7, 36], [12, 32.5], [16, 29]]], // round the small gate: the first thing you see
];
// a step every so many metres along a line of points: [x, z]
const along = (pts, step) => { const l = []; let left = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = hypot(c - a, d - b); for (; left < n; left += step) l.push([a + (c - a) * left / n, b + (d - b) * left / n]); left -= n; } return l; };
export function meadow(K, C, { at, near }) {
  const wet = (x, z, r) => C.water.some(q => q.blobs.some(([a, b, e]) => hypot(q.x + a - x, q.z + b - z) < e + r)), clear = (x, z, r) => C.solids.every(q => q.kind === 'land' || q.kind === 'ramp' || hypot(q.x - x, q.z - z) > r + Math.min(q.hx || q.r || 0, 2));
  const stones = along(LINE, 1.35).map(([x, z], i) => [x + (i % 2 ? .22 : -.22), z]).filter(([x, z]) => near(x, z) > 1.5 && !wet(x, z, .3) && clear(x, z, .3));
  const beds = []; for (const [hue, pts] of BANDS) along(pts, 1.5).forEach(([x, z], i) => { const u = x + (i % 3 - 1) * .5, v = z + (i % 2 ? .5 : -.5); if (near(u, v) < 2.7 || wet(u, v, 1) || !clear(u, v, .9) || hypot(u - REST.x, v - REST.z) < REST.r + 1.2) return; beds.push([u, v, hue]); });
  C.meadow = { stones: stones.map(([x, z]) => [x, at(x, z), z]), rest: { ...REST, y: at(REST.x, REST.z) }, beds };
  // MATERIALS in echo/rules/catch.js: they come back by themselves. A number never means something else
  for (const [id, kind, x, z] of [['bw_f14', 'reed', .9, 9], ['bw_f15', 'quartz', -2.4, -1.2], ['bw_f16', 'jade', -2.1, -15.6]]) C.finds.push({ id, area: 'camp', kind, x, y: at(x, z) + .05, z });
}
