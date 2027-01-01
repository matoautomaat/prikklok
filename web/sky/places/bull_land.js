// WOLKENTUIN, the mountain of the giants: THE HORNED KINGDOM 牛角王国, east of the Daughter's Back. You come over her low rim, through the great gate, and the town lies before you: an upper
// town (6 m), a slope with a river of lava along its foot, a lower town (0 m), and at its far side the Horned Gate (peak_gate.js) with the long road to its lord. Ground and measures only.
// x east, z south, y up, metres, all of them places in the world. The picture: echo/bull/. The plan: docs/peak/SPREAD.md.
//   kingdom(C, K) -> C.king = { land, ROADS, WALLS, RIVER, BRIDGES, hot(p) }      kingTop(x, z): the ground      inKing(x, z)
import { town } from './bull_town.js'; // its houses
import { guard } from './bull_guard.js'; // its knights
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the service
const { hypot, max, min, abs } = Math, step = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
export const HIGH = 6, BOX = { x0: 279, x1: 393, z0: -84, z1: 84 }, GATE = { x: 279, z: 36, wide: 3.4, yaw: -Math.PI / 2 };
export const RIVER = { x: 334, half: 2.6, bed: 1.1, y: 2.35 }; // lava, from wall to wall, along the foot of the slope
export const BRIDGES = [{ z: -9, half: 4.2 }, { z: 46, half: 2.8 }];
export const ROADS = { // [x, z], and half as wide as they are
  main: { w: 3, pts: [[279, 36], [288, 34], [295, 27], [299, 16], [303, 4], [312, -4], [322, -8], [334, -9], [346, -10], [358, -12], [372, -18], [384, -23], [393, -25]] },
  north: { w: 2.1, pts: [[299, 0], [298, -14], [297, -30], [299, -46], [306, -58]] }, south: { w: 2.1, pts: [[291, 32], [298, 42], [310, 46], [322, 46], [334, 46], [346, 45], [360, 42], [372, 34]] },
  forge: { w: 2.1, pts: [[350, -11], [352, -26], [354, -42], [360, -56]] }, barracks: { w: 2.1, pts: [[362, -10], [364, 8], [366, 24], [372, 34]] },
};
export const SQUARE = { x: 302, z: -3, r: 13 }, PARADE = { x: 364, z: -2, hx: 15, hz: 13 }; // the market, and where the knights drill
const OUT = [[401, -28], [400, -11.5], [397.2, -1.4], [400, 5], [408, 14]]; // through the outer camp and the Horned Gate (peak_gate.js)
export const RESTS = [['k_gate', 284, 40, 1.57], ['k_square', 296, 6, 1.57], ['k_parade', 380, -12, 1.57]];
export const inKing = (x, z) => x > 262 && x < 424;
const over = z => BRIDGES.some(b => abs(z - b.z) < b.half);
export function kingTop(x, z) {
  if (x < 318) return HIGH; if (x > 352) return 0;
  const e = abs(x - RIVER.x), flat = x < RIVER.x ? 3 + 3 * step((329 - x) / 11) : 3 * step((352 - x) / 13);
  return over(z) || e > RIVER.half + .5 ? flat : RIVER.bed + (flat - RIVER.bed) * step((e - RIVER.half) / .5);
}
// the wall round it: [x, z, half along x, half along z, how high above the ground there]. The gate stands in the gap in the west; in the east the black palisade of the Horned Gate closes it
export const WALLS = [
  [BOX.x0, (BOX.z0 + GATE.z - 5.4) / 2, 1, (GATE.z - 5.4 - BOX.z0) / 2], [BOX.x0, (BOX.z1 + GATE.z + 5.4) / 2, 1, (BOX.z1 - GATE.z - 5.4) / 2],
  [(BOX.x0 + BOX.x1) / 2, BOX.z0, (BOX.x1 - BOX.x0) / 2 + 1, 1], [(BOX.x0 + BOX.x1) / 2, BOX.z1, (BOX.x1 - BOX.x0) / 2 + 1, 1], [BOX.x1, (BOX.z0 - 34) / 2, 1, (-34 - BOX.z0) / 2], [BOX.x1, (BOX.z1 + 24) / 2, 1, (BOX.z1 - 24) / 2],
];
export const TOP = 15; // how high the wall reaches, everywhere the same line; you never get over it
export function kingdom(C, K) {
  const mx = 335, blobs = []; for (const x of [300, 335, 367]) for (const z of [-58, -29, 0, 29, 58]) blobs.push([x - mx, z, 30]); blobs.push([276 - mx, 38, 14]);
  const land = K.land({ x: mx, y: 0, z: 0, blobs, h: 9, ragged: 0, look: 'none' }); land.top = kingTop; land.bare = true; land.area = 'king';
  for (const [x, z, hx, hz] of WALLS) K.box(x, TOP, z, hx, hz, { look: 'none', h: TOP + 3, wall: true, name: 'kingwall' });
  for (const s of [-1, 1]) K.box(GATE.x, TOP, GATE.z + s * 4.5, 1.6, 1.1, { look: 'none', h: TOP + 3, wall: true, name: 'kingwall' });
  town(C, K, kingTop); guard(C, kingTop);
  // for the map and the little light that shows the way: the roads, each tied to the great one, and that one on through the Horned Gate to where the long road begins
  // (a side road begins ON the great one, at a bend of its own: a bend beside it, and the light sends you to and fro between the two)
  const main = [...ROADS.main.pts], on = q => { let best = null, m = 1e9; for (let i = 1; i < main.length; i++) { const [ax, az] = main[i - 1], dx = main[i][0] - ax, dz = main[i][1] - az, t = max(0, min(1, ((q[0] - ax) * dx + (q[1] - az) * dz) / (dx * dx + dz * dz))), p = [ax + dx * t, az + dz * t], d = hypot(p[0] - q[0], p[1] - q[1]); if (d < m) { m = d; best = { i, p }; } } const old = main.find(b => hypot(b[0] - best.p[0], b[1] - best.p[1]) < 2.5); if (old) return old; main.splice(best.i, 0, best.p); return best.p; };
  const side = Object.entries(ROADS).filter(([k]) => k !== 'main').map(([k, { w, pts }]) => [k, w, [on(pts[0]), ...(hypot(on(pts[0])[0] - pts[0][0], on(pts[0])[1] - pts[0][1]) < 2.5 ? pts.slice(1) : pts)]]);
  for (const [k, w, pts] of [['main', ROADS.main.w, main], ...side]) C.trails.push({ from: 'king_' + k, to: 'king_' + k, w, east: true, pts: pts.map(([x, z]) => [x, kingTop(x, z), z]) });
  C.trails.push({ from: 'king_out', to: 'king_out', w: ROADS.main.w, east: true, held: true /* its guards stand on it: echo/bands_show.js */, pts: [ROADS.main.pts.at(-1), ...OUT].map(([x, z]) => [x, kingTop(x, z), z]) });
  const hot = p => p.x > RIVER.x - 4 && p.x < RIVER.x + 4 && abs(p.z) < 84 && p.y < RIVER.y - .15;
  return C.king = { land, ROADS, WALLS, RIVER, BRIDGES, hot };
}
