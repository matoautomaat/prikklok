// CHEN'S GARDEN from outside: where the windows sit and what you bump into on the street side. Metres of the site, as in resto_plan.js.
// The windows are real openings: HOUSE makes frame, glass, blind and orchid (seen from both sides), INSIDE leaves the hole open in its wall.
import { HOUSE, DOORS } from './resto_plan.js';
import { SIGNS, ELEPHANTS, RAMP, CARS, HEDGES } from './resto_yard.js';

export const SILL = 1.0, LINTEL = 2.45, CUT = 0.9; // lower and upper side of every window; how much of the north-east corner is cut off
const r = v => Math.round(v * 1000) / 1000, [X0, Z0, X1, Z1] = HOUSE.front, V = HOUSE.veranda, door = DOORS.street, garden = DOORS.garden;
// a row from a to b (the way you go), in groups of one or two; narrow bars in a group, a wider post with a lamp between groups
const row = (a, b, groups, bar = 0.1, post = 0.28) => { const s = Math.sign(b - a), n = groups.reduce((q, k) => q + k, 0), w = (Math.abs(b - a) - bar * (n - groups.length) - post * (groups.length - 1)) / n, l = [], lamps = []; let t = a;
  groups.forEach((k, i) => { for (let j = 0; j < k; j++) { l.push([t, t + s * w].sort((p, q) => p - q).map(r)); t += s * (w + (j < k - 1 ? bar : 0)); } if (i < groups.length - 1) lamps.push(r(t + s * post / 2)); t += s * post; }); return { l, lamps }; };
const north = row(door[1] - 0.22, Z0 + CUT + 0.16, [2, 2, 1]), south = row(door[3] + 0.22, Z1 - 0.2, [2, 2, 1]);
export const WINDOWS = [ // [x0, z0, x1, z1]: all from SILL to LINTEL
  ...[...north.l, ...south.l].map(([a, b]) => [X1, a, X1, b]),
  ...row(X0 + 0.65, X1 - CUT - 0.2, [2]).l.map(([a, b]) => [a, Z0, b, Z0]),                                          // the north wall
  ...row(garden[2] + 0.24, V[2] - 0.25, [2, 2]).l.map(([a, b]) => [a, V[3], b, V[3]]),                                // the veranda: to the terrace
  ...row(V[1] + 0.45, V[3] - 0.3, [2, 1]).l.map(([a, b]) => [V[0], a, V[0], b]),                                      // and to the lawn
];
export const LAMPS = [...[...north.lamps, r(door[1] - 0.11), r(door[3] + 0.11), ...south.lamps].map(z => [X1, 1.9, z, 1.571]), [X1 - CUT / 2, 1.9, Z0 + CUT / 2, 2.356], [-9, 1.9, V[3], 0]]; // wall lamps: x y z yaw
export const LETTERS = { x: X1 - 0.3, y: 3.62, z: 1.3, wide: 4.5, knots: 2.62 };                                       // CHEN'S GARDEN on its frame above the door, a knot at both ends
export const TREE = [2.1, 13.6], POLE = [10.8, -21.4], CHARGER = [0.7, -5.0];                                          // the dark tree with many stems, the telephone pole, the charging point

const box = (x, y, z, hx, hz, h, yaw = 0) => ({ kind: 'box', x, y, z, hx, hz, h, yaw }), cyl = (x, y, z, rr, h) => ({ kind: 'cyl', x, y, z, r: rr, h });
const [tx, tz] = SIGNS.tower, [mx, mz] = SIGNS.machines, [ox, oz] = SIGNS.old;
// Walls from outside and from inside are the same boxes: 0.24 thick, a hole where a door is. A window stops you too.
const wall = (x0, z0, x1, z1, h, holes = []) => { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), a0 = along ? x0 : z0, a1 = along ? x1 : z1, l = []; let a = a0;
  for (const [p, q] of [...holes].sort((s, t) => s[0] - t[0]).concat([[a1, a1]])) { if (p - a > 0.05) { const m = (a + p) / 2, k = (p - a) / 2; l.push(along ? box(m, h, z0, k, 0.12, h) : box(x0, h, m, 0.12, k, h)); } a = q; } return l; };
const M = HOUSE.main;
export const SOLIDS = [
  ...wall(X1, Z0 + CUT, X1, Z1, HOUSE.front[4], [[door[1], door[3]]]), ...wall(X0, Z0, X1 - CUT, Z0, HOUSE.front[4]), ...wall(X0, Z1, X1, Z1, HOUSE.front[4]), box(X1 - CUT / 2, HOUSE.front[4], Z0 + CUT / 2, 0.12, CUT * 0.71, HOUSE.front[4], 2.356),
  ...wall(M[0], M[1], X0, M[1], M[4]), ...wall(V[0], V[3], V[2], V[3], V[4], [[garden[0], garden[2]]]), ...wall(V[0], V[1], V[0], V[3], V[4]),
  box((M[0] - 12) / 2, 3, (M[1] + M[3]) / 2, (-12 - M[0]) / 2, (M[3] - M[1]) / 2, 3),                                 // the back of the house: nobody comes there
  ...[HOUSE.wing, HOUSE.annex].map(b => box((b[0] + b[2]) / 2, b[4], (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, b[4])),
  { kind: 'ramp', x: (RAMP[0] + RAMP[2]) / 2, y: 0.15, z: (RAMP[1] + RAMP[3]) / 2, hx: (RAMP[2] - RAMP[0]) / 2, hz: (RAMP[3] - RAMP[1]) / 2, h: 0.15, yaw: 0, y0: 0.15, y1: 0, along: 'x' }, // from the door (y0) down to the car park (y1)
  ...ELEPHANTS.map(([x, z]) => box(x, 1.35, z, 0.42, 0.3, 1.35)),
  box(tx, 4.6, tz, 1.25, 0.25, 4.6), box(mx, 2.35, mz, 1.45, 0.55, 2.35), cyl(mx - 2.05, 0.95, mz - 0.1, 0.36, 0.95), box(ox, 2.6, oz - 3.2, 0.14, 0.14, 2.6),
  ...SIGNS.boards.map(([x, z]) => box(x, 1.25, z, 1.05, 0.12, 1.25)),
  ...CARS.map(([x, z, yaw]) => box(x, 1.45, z, 0.9, 2.15, 1.45, yaw)),
  ...HEDGES.map(([a, b, c, d, h]) => box((a + c) / 2, h, (b + d) / 2, (c - a) / 2, (d - b) / 2, h)),
  cyl(TREE[0], 2.5, TREE[1], 0.5, 2.5), cyl(POLE[0], 5, POLE[1], 0.16, 5), box(CHARGER[0], 1.4, CHARGER[1], 0.16, 0.12, 1.4),
];
