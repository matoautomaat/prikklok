// CHEN'S GARDEN from outside: how the windows are divided and what you bump into on the street side. Metres of the site, as in resto_plan.js.
// The windows are real openings (WINDOWS in the plan). HOUSE makes what you see of them from outside and the glass, INSIDE what you see from the rooms.
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { HOUSE, DOORS, WINDOWS, ROOMS } from './resto_plan.js';
import { SIGNS, ELEPHANTS, RAMP, CARS, HEDGES } from './resto_yard.js';

export const CUT = 0.9; // how much of the north-east corner is cut off
const r = v => Math.round(v * 1000) / 1000, [X0, Z0, X1, Z1] = HOUSE.front, V = HOUSE.veranda, door = DOORS.street, garden = DOORS.garden;
// a window from its first to its last corner, in groups of one or two panes: narrow bars in a group, a wider post with a lamp between groups
const row = ([x0, z0, x1, z1], groups, back = false, bar = 0.1, post = 0.28) => { const L = Math.hypot(x1 - x0, z1 - z0), at = t => [r(x0 + (x1 - x0) * t / L), r(z0 + (z1 - z0) * t / L)], n = groups.reduce((q, k) => q + k, 0), w = (L - bar * (n - groups.length) - post * (groups.length - 1)) / n, panes = [], posts = []; let t = 0;
  (back ? [...groups].reverse() : groups).forEach((k, i) => { for (let j = 0; j < k; j++) { panes.push([...at(t), ...at(t + w)]); t += w + (j < k - 1 ? bar : 0); } if (i < groups.length - 1) posts.push(at(t + post / 2)); t += post; }); return { panes, posts }; };
const GROUPS = { eastN: [2, 2, 1], corner: [1], north: [2], eastS: [2, 2, 3], south: [2], gardenE: [2, 2], gardenW: [1], west: [2, 1] }, rows = Object.fromEntries(Object.entries(WINDOWS).map(([k, b]) => [k, row(b, GROUPS[k] || [1], k === 'eastN')])); // counted from the door
export const PANES = Object.fromEntries(Object.entries(rows).map(([k, q]) => [k, q.panes])); // window: its panes [x0, z0, x1, z1], from bottom to top of the window
export const LAMPS = [...[...rows.eastN.posts, ...rows.eastS.posts].map(p => [X1, 2.15, p[1], 1.571]), [X1, 2.15, r(door[1] - 0.36), 1.571], [X1, 2.15, r(door[3] + 0.34), 1.571], ...rows.gardenE.posts.map(p => [p[0], 2.1, V[3], 0])]; // wall lamps: x y z yaw
export const LETTERS = { x: SIGNS.letters[0], y: SIGNS.letters[1], z: SIGNS.letters[2], wide: 5.4, high: 0.66, knots: 3.2 }; // CHEN'S GARDEN on its frame above the door, a knot at both ends
export const POLE = [13, -22.9], POLE2 = [10.4, 22.4], CHARGER = [0.7, -7.2], LANTERN = [12.6, 14.9];                 // the telephone poles, the charging point, the stone lantern at the road
export const RIDGE = [(HOUSE.main[0] + HOUSE.main[2]) / 2, 12.4], EAVE = [HOUSE.main[2] + 0.3, HOUSE.front[4] + 0.2]; // the big roof: x and y of its ridge and of its lower edge at the front (at the back the same, mirrored)

const box = (x, y, z, hx, hz, h, yaw = 0) => ({ kind: 'box', x, y, z, hx, hz, h, yaw }), cyl = (x, y, z, rr, h) => ({ kind: 'cyl', x, y, z, r: rr, h });
const [tx, tz] = SIGNS.tower, [mx, mz] = SIGNS.machines;
// Walls from outside and from inside are the same boxes: 0.24 thick, a hole where a door is. A window stops you too.
const wall = (x0, z0, x1, z1, h, holes = []) => { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), a0 = along ? x0 : z0, a1 = along ? x1 : z1, l = []; let a = a0;
  for (const [p, q] of [...holes].sort((s, t) => s[0] - t[0]).concat([[a1, a1]])) { if (p - a > 0.05) { const m = (a + p) / 2, k = (p - a) / 2; l.push(along ? box(m, h, z0, k, 0.12, h) : box(x0, h, m, 0.12, k, h)); } a = q; } return l; };
const M = HOUSE.main, W = HOUSE.wing, back = DOORS.back, kitchen = ROOMS.kitchen.box, solid = b => box((b[0] + b[2]) / 2, b[4], (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, b[4]);
export const SOLIDS = [
  ...wall(X1, Z0 + CUT, X1, Z1, HOUSE.front[4], [[door[1], door[3]]]), ...wall(X0, Z0, X1 - CUT, Z0, HOUSE.front[4]), ...wall(X0, Z1, X1, Z1, HOUSE.front[4]), box(X1 - CUT / 2, HOUSE.front[4], Z0 + CUT / 2, 0.12, CUT * 0.71, HOUSE.front[4], 2.356),
  ...wall(M[0], M[1], X0, M[1], M[4]), ...wall(V[0], V[3], V[2], V[3], V[4], [[garden[0], garden[2]]]), ...wall(V[0], V[1], V[0], V[3], V[4]),
  ...wall(M[0], M[1], M[0], W[1], M[4]), ...wall(M[0], W[3], M[0], M[3], M[4]), ...wall(M[0], M[3], V[0], M[3], M[4]),                                       // the outer walls of the back of the house; what you can walk in there (kitchen, passage) stays open: its own walls come from the plan
  ...wall(W[0], W[1], M[0], W[1], W[4]), ...wall(W[0], W[3], M[0], W[3], W[4], [[back[0], back[2]]]), solid([W[0], W[1], kitchen[0] - 0.12, W[3], W[4]]), solid(HOUSE.annex), // the stores: nobody comes there
  { kind: 'ramp', x: (RAMP[0] + RAMP[2]) / 2, y: 0.15, z: (RAMP[1] + RAMP[3]) / 2, hx: (RAMP[2] - RAMP[0]) / 2, hz: (RAMP[3] - RAMP[1]) / 2, h: 0.15, yaw: 0, y0: 0.15, y1: 0, along: 'x' }, // from the door (y0) down to the car park (y1)
  ...ELEPHANTS.map(([x, z]) => box(x, 1.55, z, 0.5, 0.34, 1.55)),
  box(tx, 4.6, tz, 1.25, 0.25, 4.6), box(mx, 2.35, mz, 1.45, 0.55, 2.35), cyl(mx - 2.05, 0.95, mz - 1.5, 0.38, 0.95), cyl(LANTERN[0], 1.8, LANTERN[1], 0.32, 1.8), cyl(POLE2[0], 5, POLE2[1], 0.16, 5),
  ...SIGNS.boards.map(([x, z]) => box(x, 1.25, z, 1.05, 0.12, 1.25)),
  ...CARS.map(([x, z, yaw]) => box(x, 1.45, z, 0.9, 2.15, 1.45, yaw)),
  ...HEDGES.filter(q => q[5] === 'red').map(([a, b, c, d, h]) => box((a + c) / 2, h, (b + d) / 2, (c - a) / 2, (d - b) / 2, h)),
  cyl(POLE[0], 5, POLE[1], 0.16, 5), box(CHARGER[0], 1.4, CHARGER[1], 0.16, 0.12, 1.4),
];
