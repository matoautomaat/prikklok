// ECHO ISLES: the open world. One fixed group of floating islands, the same for everybody, that you walk through in any direction.
// Made with the bricks of kit.js; the looks are the names of pieces.js (things somebody built) and nature.js (what grows).
//
// How to read it: x is east, z is south, y is up; the great golden tree stands far away in the north (-z). Every place is written
// in metres of the world, never from the middle of an island. In the middle the camp, round it the meadow, and then:
//   north  the falls     north-east  the crags, and far below them the hidden moon isle     south-east  the ember hills     west  the grove
// The wide roads (C.trails) have no gaps: stairs, slopes and bridges only. Everything that asks for a jump is a short cut or a treasure.
//
// For the picture (world.js): a solid with look 'none' is the body of a model in C.decor: draw nothing for it.
// For the rules (echo/rules/homes.js): homes, finds, stones, wonders and spots as plain data; node tests/sky/isles.test.mjs --write makes that file.
import { createKit } from '../kit.js';

export const WORLD = 1;        // raise this when anything in the world moves
export const PACK = 'isles';   // the models of this world: assets/isles.pack
export const PIECES = {};      // their sizes stand in pieces.js already; SIZE below repeats what the rules need (the test compares them)

// half sizes and heights, the same numbers as PIECES in pieces.js; the rocks are in nature.js
export const SIZE = {
  slab: [1.2, 1.2, 0.5], slab_l: [2.2, 2.2, 0.6], deck: [2.5, 2, 0.35], ledge: [1.6, 0.9, 0.5], raft: [1.6, 1.6, 0.5], crate: [0.5, 0.5, 1], notice: [0.9, 0.25, 1.6], bridge_w: [2, 4, 0.5], logseat: [1.2, 0.35, 0.45], steps: [2, 3, 0.8], steps_clay: [2, 3, 0.8],
  drum: [2.2, 0.8], lily: [1.5, 0.35], drumskin: [1.5, 0.9], vent: [1.6, 0.3], echostone: [0.9, 2.6], jar_big: [0.9, 1.9], shroom_l: [1.5, 1.6], gem_step: [1.3, 1], inkstone: [1.4, 0.6],
};
const ROCK = { rock_a: [1.5, 1.2, 1.35], rock_b: [1, 0.9, 1.9], rock_c: [0.8, 0.65, 0.55] }, RISE = 2, TAU = Math.PI * 2, PI = Math.PI;
// the areas, and the light of each (look.js, AREA)
const AREAS = [['camp', 'morning'], ['meadow', 'clear'], ['grove', 'dusk'], ['falls', 'mist'], ['ember', 'golden'], ['crags', 'windy'], ['moon', 'moon']];

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: WORLD + (0.5 - level) / 7919, level }), { C, decor, lantern, falls } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = [];

  // ---------------------------------------------------------- helpers
  let area = 'camp'; const lands = [], discs = [];
  // an island in metres of the world. blobs: [x, z, r]; hills: [x, z, r, h], a hollow when h < 0
  const isle = (y, blobs, hills = [], o = {}) => { const [x, z] = blobs[0], g = K.land({ x, y, z, blobs: blobs.map(b => [b[0] - x, b[1] - z, b[2]]), hills: hills.map(b => [b[0] - x, b[1] - z, b[2], b[3]]), ...o }); g.area = area; lands.push(g); if (!o.quiet) for (const b of blobs) discs.push([area, ...b]); return g; };
  const top = (x, z, max = 1e9) => { let y = -1e9; for (const g of lands) if (g.sd(x, z) < 0) { const t = g.top(x, z); if (t <= max && t > y) y = t; } return y > -1e8 ? y : 0; }; // the grass here
  const put = (name, x, y, z, o = {}) => { const s = SIZE[name]; return s.length === 3 ? K.box(x, y, z, s[0], s[1], { look: name, h: s[2], ...o }) : K.cyl(x, y, z, s[0], { look: name, h: s[1], ...o }); };
  const body = (x, y, z, r, h) => K.cyl(x, y, z, r, { look: 'none', h }), block = (x, y, z, hx, hz, h) => K.box(x, y, z, hx, hz, { look: 'none', h });
  const bite = (s, x1, z1, x2, z2, r) => { // take a piece out of an island, as wide as 2r from one point to another
    const sd = s.sd, dx = x2 - x1, dz = z2 - z1, l = dx * dx + dz * dz || 1; s.sd = (x, z) => { const u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l)); return Math.max(sd(x, z), r - Math.hypot(x - x1 - dx * u, z - z1 - dz * u)); }; return s; };
  // A straight piece of road along x or z, from one end to the other. Level or not, the models keep their size: they are chained.
  const road = (look, x0, y0, z0, x1, y1, z1, w = 2) => {
    if (y1 < y0) return road(look, x1, y1, z1, x0, y0, z0, w); // always from low to high
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, step = look === 'bridge_w', n = Math.max(1, Math.round(step ? L / 8 : (y1 - y0) / RISE)), l = L / n / 2, yaw = Math.atan2(-ux, -uz), turned = Math.abs(ux) > 0.5;
    for (let i = 0; i < n; i++) { const m = (i + 0.5) / n, x = x0 + (x1 - x0) * m, z = z0 + (z1 - z0) * m, a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, o = { look, h: SIZE[look][2], yaw };
      const s = b - a > 0.01 ? K.ramp(x, z, turned ? l : w, turned ? w : l, a, b, o) : K.box(x, b, z, turned ? l : w, turned ? w : l, o); s.lhx = w; s.lhz = l; s.ux = ux; s.uz = uz; }
  };
  const lamp = (x, z, yaw = 0, y = top(x, z)) => lantern(x, y, z, { yaw });
  // what grows. A trunk has a body, a rock is a rock you can climb; bushes, reeds and flowers let you through
  const tree = (name, x, z, s = 1.4, yaw = x * 7 + z) => { const y = top(x, z); decor(name, x, y, z, yaw, s); body(x, y + 2.2 * s, z, 0.26 * s, 2.2 * s + 0.3); };
  const elder = (k, x, z, yaw = 0, s = 1) => { const y = top(x, z) - 0.1; decor('elder_' + k, x, y, z, yaw, s); body(x, y + (k === 'a' ? 8 : 6) * s, z, (k === 'a' ? 1.55 : 1.15) * s, (k === 'a' ? 8 : 6) * s); };
  const rock = (name, x, z, s = 1, yaw = 0, y = top(x, z)) => { const [hx, hz, h] = ROCK[name]; y -= 0.1 * s; decor(name, x, y, z, yaw, s); block(x, y + h * s * 0.94, z, hx * s * 0.86, hz * s * 0.86, h * s); return y + h * s * 0.94; };
  const grow = (name, list) => { for (const [x, z, s = 1] of list) decor(name, x, top(x, z), z, x * 5 + z * 3, s); };
  const bamboo = (x, z, s = 1.2) => { const y = top(x, z); decor('bamboo', x, y, z, x + z, s); body(x, y + 2.4, z, 0.45 * s, 2.7); };
  const thing = (name, x, z, yaw = 0, s = 1, y = top(x, z)) => decor(name, x, y, z, yaw, s);
  const pool = (y, ...blobs) => K.water(blobs[0][0], y, blobs[0][1], blobs.map(b => [b[0] - blobs[0][0], b[1] - blobs[0][1], b[2]]));
  const drum = (x, z, v) => { let y = 1e9; for (let i = 0; i < 8; i++) y = Math.min(y, top(x + Math.cos(i * TAU / 8) * 1.7, z + Math.sin(i * TAU / 8) * 1.7)); put('drumskin', x, Math.max(y + 0.38, top(x, z) + 0.06), z, { bounce: v }); };
  const wind = (x, z, r, y0, y1, look = 'steam', v = 9) => K.lift(x, z, r, y0, y1, { v, look });
  // the facts of the world
  // (saved games know a find by its id: new ones only at the end of the list of their area)
  const count = {}, id = k => { const n = k + area; count[n] = (count[n] || 0) + 1; return n + count[n]; };
  const home = (kind, x, z, r = 2.6, slots = 3, y = top(x, z)) => C.homes.push({ id: id(''), area, x, y, z, r, slots, kind });
  const KIND = { c: 'crystal', d: 'dumpling', s: 'shard', x: 'chest' };
  const find = (k, x, z, y = top(x, z)) => C.finds.push({ id: id('f_'), area, kind: KIND[k], x, y, z });
  const stone = (x, z, yaw, rx, rz, r = 9) => { const y = top(x, z); put('echostone', x, y + SIZE.echostone[1] - 0.05, z, { yaw }); C.stones.push({ id: 's_' + area, area, x, y, z, yaw, r, rx, rz }); }; // (rx, rz): the middle of the open round
  const safe = (x, z, h = 3, y = top(x, z)) => K.checkpoint({ x, y, z, hx: h, hz: h });
  const wonder = (kind, x, y, z, yaw, r, o = {}) => { const w = { id: kind, kind, area, x, y, z, yaw, r, ...o }; C.wonders.push(w); return w; };
  const trail = (from, to, ...pts) => C.trails.push({ from, to, w: 4, pts: pts.map(([x, z, y]) => [x, y ?? top(x, z), z]) });

  // ---------------------------------------------------------- the islands
  area = 'meadow';
  const GATE = 2.12, brook = [[23, -25], [23.4, -22.6], [24.6, -20.6], [26, -18.6], [27, -16.4], [27.6, -14], [27.8, -11.6], [27.6, -9.2], [27, -6.8], [26.6, -4.4], [26.6, -2], [27, 0.4], [27.4, 2.8], [27.4, 5.2], [26.8, 7.6], [25.8, 9.8], [24.4, 11.8], [23, 13.8], [21.8, 16], [21, 18.4], [20.6, 20.8], [20.4, 23.2], [20, 25.6], [19.2, 28], [18.2, 30.2], [17.2, 32.4], [16.4, 34.8], [16, 37.2], [15.8, 39.6], [15.8, 42], [15.9, 44.4], [16, 46.8]];
  isle(0, [[0, 2, 33], [-26, 20, 16], [27, 24, 16], [27, -14, 15], [-24, -18, 15], [0, -29, 13], [3, 35, 14], [-34, 4, 9]], [
    [0, -17, 9, GATE], [18.5, -4, 8, GATE], [-17, -4, 8, GATE], [1, 23, 9, GATE], // the four roads up to the camp
    [-32, -23, 9.5, 2.5], [37, 17, 8, 1.8], [-10, 38, 8.5, 2.1], [35, -22, 7, 1.6], [-9, -36, 7, 1.2], [-38, 9, 6, 0.9], [9, -34, 6, 0.8], [6, 44, 6, 0.8],
    ...brook.map(([x, z]) => [x, z, 3.1, -0.42]), [22.6, -26, 4.4, -0.35], [-28, -5, 5.2, -0.72],
  ], { h: 9 });
  isle(2.7, [[17.6, -31.5, 6.6], [25.5, -32, 5.6]], [], { h: 3.4, flat: true, quiet: true }); // the low cliff where the brook begins
  isle(1.9, [[-33, 27, 5.4], [-37, 22, 4]], [], { h: 2.6, flat: true, quiet: true });
  isle(-0.8, [[-3, 58, 4.6], [1, 60, 3]], [], { h: 5 }); // for who jumps: the last lawn of the south
  area = 'camp';
  const A = isle(2.2, [[0, -4, 13], [-8, -7, 9.5], [8, -5, 9], [1, 11, 11.5]], [[-7.6, 1.8, 4.8, -0.72]], { h: 3, flat: true });
  area = 'grove';
  isle(-2.4, [[-66, 16, 16], [-70, -1, 12.5], [-60, 31, 12], [-78, 14, 9], [-55, 10, 8.5], [-61, -14, 8]], [[-48.5, 13, 8, 2.2], [-83, 18, 7, 1.4], [-76, 25, 5, -0.7], [-50, 30, 6, 1]], { h: 9 });
  isle(-0.4, [[-46, -37, 8], [-55, -33, 6.5]], [[-44, -40, 6, 0.8]], { h: 6 }); // two stepping isles between the grove and the falls
  area = 'falls';
  isle(0.2, [[-41, -59, 8], [-46, -55, 5]], [], { h: 6 });
  isle(-0.6, [[-4, -62, 13], [-18, -64, 9.5], [10, -60, 11]], [[0, -50, 7, 0.5], [-7, -66, 6, -0.75]], { h: 9 });
  const F2 = isle(5.2, [[-8, -80, 10], [-20, -78, 8], [5, -80, 8.5]], [[-9, -79, 4.4, -0.55]], { h: 8 });
  isle(10.8, [[-12, -90, 7.5], [-3, -92, 6]], [[-10, -86, 3.4, -0.4]], { h: 8 });
  isle(6.6, [[25, -82, 6.8]], [[25, -82, 5.2, -0.7]], { h: 6 }); // the isle of the water that flows up, and where it goes
  isle(26, [[33, -88, 4.6], [36, -85, 3]], [], { h: 6 });
  isle(1.4, [[33, -53, 8], [38, -43, 7.5]], [], { h: 7 });
  area = 'crags';
  isle(2.4, [[57, -20, 10.5], [54, -32, 7], [66, -15, 7]], [[64, -26, 8.5, 3.2]], { h: 9 });
  isle(9, [[67, -49, 11], [77, -45, 7]], [[57, -53, 6.5, 2.4]], { h: 9 });
  isle(15, [[37, -64, 9], [33, -71, 6.5]], [[42, -71, 6.5, 2.4]], { h: 9 });
  isle(21, [[65, -74, 9.5], [72, -80, 6]], [], { h: 9 });
  isle(4.5, [[64, -83, 4.4]], [], { h: 5 }); // under the highest one: from here you see the forest that hangs upside down
  for (const [x, z, r, y, h] of [[77, -51, 3.6, 18, 9.6], [72.4, -56, 2.6, 14.6, 6.2], [33, -58, 3.2, 24, 9.6], [71.4, -71, 3, 29, 8.6], [67, -13, 2.8, 9, 7.2]]) isle(y, [[x, z, r]], [], { h, flat: true, quiet: true, ragged: 0.25 }); // rocks that stand on them
  isle(1.4, [[70, 1, 6.6], [74, 4, 4]], [], { h: 6 }); // between the crags and the ember hills
  area = 'ember';
  isle(0.6, [[60, 27, 13], [54, 30, 11], [70, 20, 10]], [[64, 15.4, 5, -0.7]], { h: 9 });
  isle(3.6, [[70, 38, 10], [60, 44, 7.5], [78, 31, 7]], [[60, 45, 4.6, -0.7]], { h: 7 });
  isle(6.6, [[78, 47, 8], [70, 52, 6.5]], [], { h: 7 });
  isle(9.6, [[86, 55, 5.5]], [], { h: 7 });
  area = 'moon';
  isle(-12, [[98, -100, 9.5], [90, -105, 7], [104, -93, 6]], [[98, -100, 6.8, -0.8], [106, -99, 6, 1.6]], { h: 8 });

  // ========================================================== the camp
  area = 'camp'; C.start = { x: 1, y: 2.2, z: 13, yaw: PI }; safe(1, 13, 4);
  { const x = -9, y = 2.2, z = -10.6; decor('pavilion', x, y, z, 0, 1.15); block(x, y + 0.46, z, 3.45, 3.45, 0.46); for (const a of [-1, 1]) for (const b of [-1, 1]) body(x + a * 2.7, y + 4, z + b * 2.7, 0.24, 3.6); }
  elder('b', -14.6, -2.6, 0.6); pool(1.99, [-7.6, 1.8, 3.8], [-9.6, 3, 2]);
  thing('campfire', 5, -6); body(5, 2.5, -6, 0.7, 0.3); for (const dz of [-2.6, 2.6]) put('logseat', 5, 2.65, -6 + dz);
  put('notice', 6.4, 3.8, 3.4);
  stone(-9.4, 13.8, PI / 2, 1, 12.4);
  tree('tree_round', 14.6, -9, 1.5); tree('tree_gold', -2.6, -15.6, 1.3); grow('bush', [[-13.6, -12.6, 1.2], [15.4, -6.4], [-15.4, 3.4], [12.4, 6.4], [-9.6, 18.4], [11.8, 15.6]]); grow('flowers', [[10.4, -13], [-12.6, 7], [11, 12], [-3.4, -12.4], [-14.6, -7.8]]); grow('reeds', [[-11.2, 1.8], [-5.4, 4.8]]); grow('lotus_small', [[-8.6, 0.8], [-6.4, 2.8]]);
  for (const [x, z] of [[-9.2, 2.6], [-6.6, 0.6]]) C.perches.push({ x, y: 1.99, z, yaw: 1.2, kind: 'water' });
  for (const [x, z, yaw] of [[-11.9, -5, 1.2], [-11.4, -0.6, 1.5], [9.6, -9.6, -0.9], [-3.4, -9.4, 0.8]]) { thing('nest', x, z, yaw); C.perches.push({ x, y: 2.32, z, yaw, kind: 'nest' }); }
  for (const [x, z, yaw] of [[2.2, -8.2, 0.8], [8, -4.4, -2], [-3, 5.4, 0.3], [9.6, 1.4, -1]]) C.perches.push({ x, y: 2.2, z, yaw, kind: 'grass' });
  for (const [x, z, s] of [[-4, -3, 1], [13, -2.2, 1.1]]) C.perches.push({ x, y: rock('rock_a', x, z, s), z, yaw: 0.4, kind: 'rock' });
  for (const [x, y, z, yaw] of [[-12.6, 6.4, -1.6, 0.9], [13.6, 5.2, -8.2, -0.8]]) C.perches.push({ x, y, z, yaw, kind: 'branch' });
  for (const [k, x, z, yaw, size] of [[1, 9.4, -12.4, 0, 'l'], [2, -12.4, 8, 0.8, 'l'], [3, 11.2, 4.6, -0.8, 'm'], [4, 2.6, -13.2, 0, 'm'], [5, 12, -5.2, -1.2, 'm'], [6, -4.4, 7.4, 0.4, 's'], [7, 4.8, 0.4, 0, 's'], [8, -4.6, -6.4, 0.5, 's']]) C.spots.push({ id: 'p' + k, x, y: top(x, z), z, yaw, size });
  for (const [x, z] of [[-2.2, 20.4], [4.4, 20.4], [2.8, -15], [14.6, -1.2], [-14.8, 5.6], [-1.4, 1]]) lamp(x, z);
  find('d', -16, -6.4); find('c', 13.4, 9); find('c', 5, -15.6);
  K.path(3, [1, 20], [0.6, 12], [1.4, 5], [1.8, -4], [0.6, -14]); K.path(2.6, [1.8, -2], [9, -2.2], [16, -4]); K.path(2.6, [1.2, 6], [-4, 9], [-10, 8], [-13.6, 3], [-16, -3]);

  // ========================================================== the meadow
  area = 'meadow'; pool(-0.27, ...brook.map(([x, z]) => [x, z, 2.5]), [22.6, -26, 3]); pool(-0.26, [-28, -5, 4]); falls(21, 2.74, -25.4, 2.6, 3, 0.3); pool(2.74, [20.6, -27.6, 1.7]); falls(16, -0.3, 49.6, 3, 16, 0);
  road('bridge_w', 23.2, 0.16, -2, 31.2, 0.16, -2); road('bridge_w', 17, 0.16, 26.4, 25, 0.16, 26.4);
  stone(-14, -24.4, 0.6, -20, -16);
  for (let i = 1; i <= 8; i++) { const h = 0.35 * i; body(-23, h, 23, 6 * (1 - (h / 3.1) ** 2) ** 0.5, 0.36); } wonder('sleeper', -23, 0, 23, 0.9, 6, { h: 2.8 }); // the body of the stone creature: a dome you walk up
  { const x = 0, z = -36.4, k = 1.35, y = top(4, z) - 0.05; decor('moongate', x, y, z, 0, k); for (const q of [-1, 1]) { block(x + q * 3.4 * k, y + 2.5 * k, z, 1.1 * k, 0.6 * k, 2.8 * k); block(x + q * 2.9 * k, y + 4.3 * k, z, 0.75 * k, 0.45 * k, 1.8 * k); } block(x, y + 5.85 * k, z, 2.3 * k, 0.45 * k, 0.85 * k); } // it frames the falls
  tree('tree_gold', -33, -23.6, 2.3); tree('tree_round', -37, -12, 1.6); tree('tree_round', 38, -8, 1.6); tree('tree_gold', 11, 40, 1.7); tree('tree_round', -8.6, -36, 1.4); tree('tree_round', 38, 30, 1.6); tree('tree_round', -14, 32, 1.5); tree('tree_round', 33, 33, 1.3); tree('tree_round', -20, 30, 1.7);
  for (const [x, z] of [[-39, 2], [-40.4, 4.6], [-38.4, 6.8], [-36.6, 1], [-34, -1.6]]) bamboo(x, z);
  grow('bush', [[-20, -31], [9, -38], [39, 2], [33, 36], [-8, 43], [-28, 33], [14, -20]]); grow('flowers', [[-12, -20], [10, -24], [35, 8], [34, 14], [8, 30], [-6, 28], [-24, 12], [-32, 14], [-22, 4], [22, 34], [30, -20], [-32, -17]]); grow('reeds', [[24, -16], [30, -8], [24, 6], [17.6, 22], [-31, -7]]);
  rock('rock_b', -11, -38, 1.2); rock('rock_a', 14, -24.4, 1.2); rock('rock_b', 36, -23, 1.3); rock('rock_a', 11, 24, 1.1); rock('rock_c', 31, 12, 1.3); rock('rock_a', -40, 12, 1.1); rock('rock_a', -12, 44, 1.2);
  for (const [x, z] of [[-3, -23], [4.4, -40], [21.6, -5], [33, -6], [-22, -7.6], [-35, 14.6], [-2.6, 28], [16, 24], [27, 30]]) lamp(x, z);
  home('grass', 8, 32, 3, 4); home('grass', -12, 26, 3, 3); home('grass', 35, 17, 3, 4); home('grass', -6, -29, 3, 3); home('wood', -36.6, 4, 2.6, 3); home('water', -28, -5, 3, 3); home('water', 27.4, -12, 2.6, 3); home('ledge', 17.6, -32, 2.6, 3); home('air', 34, -13, 3, 3); home('ledge', -34, 26, 2.6, 2);
  for (const [k, x, z] of [['c', -33, -27], ['c', 25.6, -34], ['c', 38, 24], ['c', -10, 40], ['c', -40, 1], ['c', 12, -28], ['d', -23, 23], ['d', 14, -35], ['d', 37, -21], ['s', -38, 21], ['x', 28, -31], ['x', -2, 59]]) find(k, x, z, k === 'd' && x === -23 ? 2.8 : undefined);
  safe(0, -30); safe(34, 3); safe(-26, 3); safe(4, 31);
  K.path(3, [0, -16], [0, -28], [0, -41]); K.path(3, [17, -4], [23, -2], [32, -2], [37, -10], [41, -18]); K.path(3, [-17, -4], [-24, 3], [-36, 13]); K.path(3, [1, 22], [4, 28], [16, 26.4], [26, 26.4], [41, 28]);

  // ========================================================== the grove
  area = 'grove'; road('bridge_w', -48.4, -0.2, 13, -40, -0.2, 13);
  thing('root_arch', -56, 13.4, PI / 2); for (const q of [-1, 1]) body(-56, 0.2, 13.4 + q * 2.75, 0.72, 2.8);
  for (const [k, x, z, yaw] of [['a', -59, 21.6, 0.3], ['a', -77, 9, 2], ['b', -58.4, 4.4, 1], ['a', -70, 25.6, 4], ['b', -57, -12, 5], ['b', -52, 33, 2.4], ['a', -68, 38, 1], ['b', -80, -5, 3]]) elder(k, x, z, yaw);
  pool(-2.62, [-76, 25, 3.8]); stone(-69, -11.4, 0, -69, 0.4);
  for (const [x, z] of [[-60.6, 9.6], [-74, 14], [-66, 28], [-77.6, 1], [-59, 35.6], [-63, -9]]) thing('shroom_m', x, z); for (const [x, z] of [[-54, 9.4], [-79, -1], [-62.6, 24.6], [-68, 18], [-55, 27], [-66, -15]]) thing('shroom_s', x, z);
  put('shroom_l', -82, top(-82, 10) + 1.5, 10, { bounce: 15 }); for (const [x, z] of [[-52, 16.4], [-61, 13.4], [-66, 20], [-72, 11], [-62, 1], [-57.6, 27], [-56, -20]]) lamp(x, z);
  for (const [x, z] of [[-63.6, 17.4], [-71, 14.6], [-61, 28], [-73, 3], [-64, -4]]) thing('lantern_float', x, z, 0, 1, 2.4);
  home('wood', -53.6, 18.6, 2.6, 4); home('wood', -72, 7.4, 2.6, 3); home('wood', -60, -8, 2.6, 3); home('wood', -61, 38, 2.6, 3); home('water', -76, 25, 2.8, 3); home('grass', -64, 32, 2.8, 3); home('ledge', -83, 15, 2.6, 2); home('grass', -48, -38, 2.8, 2);
  for (const [k, x, z] of [['c', -85, 14], ['c', -78, -8], ['c', -49, 34], ['c', -50, 7], ['d', -80, 21], ['d', -72, 40], ['s', -82, 2], ['x', -73, 29], ['x', -56, -17], ['c', -58, -37]]) find(k, x, z);
  wonder('choir', -58, top(-58, 30), 30, 0.6, 5, { stones: [0, 1, 2, 3, 4].map(i => { const a = 0.6 + (i - 2) * 0.62, x = -58 + Math.sin(a) * 4, z = 30 + Math.cos(a) * 4; return [x, top(x, z), z, a + PI]; }) }); safe(-52, 13); safe(-66, 11); safe(-62, 27); safe(-47, -35);
  K.path(3, [-39, 13], [-50, 13], [-60, 15], [-66, 12], [-70, 2]); K.path(2.4, [-64, 14], [-62, 27]); K.path(2.6, [-69, -2], [-62, -10], [-57, -19]); K.path(2.6, [-57, -28], [-50, -36], [-44, -42]);

  // ========================================================== the falls
  area = 'falls'; road('bridge_w', 0, 0, -49, 0, 0, -41); road('bridge_w', -34, 0.1, -60, -26, -0.5, -60); road('bridge_w', -44, 0.1, -52, -44, 0.1, -43); road('bridge_w', -57, -0.5, -28, -57, -2.3, -19.6);
  // the great fall: what feeds it, and the cave behind it
  bite(F2, -7, -66.6, -7, -75.2, 2.1); isle(-0.98, [[-8.4, -74.2, 3.2], [-5.8, -74.8, 2.8]], [], { ragged: 0.2, h: 1.6, flat: true, quiet: true }); isle(5.16, [[-7, -73.4, 3.4], [-7, -74.6, 3]], [], { ragged: 0.25, h: 1.5, flat: true, quiet: true });
  pool(-0.82, [-7, -67.6, 4.6]); pool(5.21, [-7, -72.5, 2.6], [-6.5, -74.5, 1.9], [-8.6, -78.6, 3.6]); falls(-7, 5.2, -70, 4.6, 6, 0); falls(-9.6, 10.86, -82.4, 3.4, 5.8, 0.1); pool(10.8, [-10, -86, 2.6], [-9.8, -84, 1.7]);
  // three pools like steps, for who hops
  for (const [x, z, y, r, dx] of [[-26.6, -70.6, 0.85, 4, -2], [-30.6, -75.4, 2.3, 3.9, 2], [-28, -81, 3.75, 3.9, 1.6]]) isle(y, [[x, z, r], [x + dx, z - 1, r - 1.4]], [], { ragged: 0.25, h: 3, quiet: true }); falls(-24.6, 0.9, -67.2, 2.2, 1.5, 0.5); falls(-28.4, 2.36, -72, 2.2, 1.5, 0.5); falls(-29.6, 3.8, -77.2, 2.2, 1.5, -0.3); pool(0.89, [-25.2, -68.8, 1.7]); pool(2.34, [-29, -73.6, 1.8]); pool(3.79, [-29, -79, 1.8]);
  road('steps', 12.4, -0.6, -58, 12.4, 5.2, -73); road('bridge_w', 11.6, 5.2, -81, 19.6, 6.6, -81);
  pool(6.36, [25, -82, 4]); falls(28, 6.4, -76.6, 2.6, 14, 0.5); falls(-2, -0.6, -49.4, 2, 14, 0.1);
  stone(-15.6, -56.4, 0.4, 2, -58.4); tree('tree_round', -23, -58.6, 1.5); tree('tree_round', 19, -63.4, 1.4); tree('tree_round', -20, -84, 1.5); tree('tree_round', 38, -56, 1.5); tree('tree_round', -14.6, -93, 1.6); tree('tree_gold', 0, -94, 1.5); tree('tree_round', -40, -64, 1.5); tree('tree_round', 21, -86.6, 1.1); tree('tree_round', 35, -90, 1.1);
  rock('rock_b', -13, -69.4, 1.5, 0.4); rock('rock_b', -1, -69.8, 1.4, 2); rock('rock_a', 2, -72.6, 1.3); rock('rock_a', -22, -72.4, 1.2); rock('rock_a', 19, -56.6, 1.1); rock('rock_a', -5, -86, 1.2); grow('bush', [[-14, -73], [3, -88], [16, -68], [-32, -57], [40, -39], [8, -87]]); grow('flowers', [[-20, -62], [8, -52], [-14, -81], [30, -50], [-6, -90]]);
  for (const [x, z] of [[-2.4, -52], [9.6, -64], [15.4, -58], [9.6, -76], [-36, -57], [31, -58], [35, -40], [-15, -76]]) lamp(x, z);
  home('water', -7, -66, 2.8, 3); home('water', -9, -78.6, 2.6, 3); home('grass', -20, -61, 2.8, 3); home('ledge', 4, -84, 2.6, 3); home('water', 25, -82, 2.6, 2); home('grass', 34, -49, 3, 3); home('air', -10, -92, 2.8, 2); home('ledge', -41, -58, 2.8, 2);
  for (const [k, x, z, y] of [['c', -25, -61], ['c', 17, -66], ['c', 10, -86], ['c', -28, -82], ['d', -16, -94], ['d', 42, -46], ['s', -7, -75, -0.98], ['x', 33, -89], ['x', -46, -60], ['c', 29, -86], ['d', -30.6, -76]]) find(k, x, z, y);
  { const l = wind(25, -82, 1.8, 6.3, 31, 'water', 8); wonder('upfall', 25, 6.36, -82, 0, 1.8, { y1: 31, lift: l.id }); } safe(0, -54); safe(5, -78); safe(32, -52); safe(-41, -57); safe(22, -79);
  road('bridge_w', 19.6, -0.4, -55, 26.8, 1.3, -55);
  K.path(3, [0, -48], [0, -54], [8, -58], [21, -55]); K.path(3, [11.6, -57], [12.4, -60]); K.path(2.4, [12.4, -73], [10, -80], [0, -84], [-14, -78]); K.path(3, [-6, -57], [-14, -59.6], [-28, -60]); K.path(3, [26, -55], [33, -52], [37, -42], [43, -36]);

  // ========================================================== the crags
  area = 'crags'; road('bridge_w', 40.4, 0.7, -18, 48.4, 2.4, -18); road('bridge_w', 42, 1.4, -36, 50, 2.4, -36);
  road('steps', 64, 5.5, -27, 64, 9, -38.6); road('steps', 56, 11.3, -53, 45, 15, -64 + 11); road('steps', 45, 17.2, -72, 56.4, 21, -72); road('bridge_w', 66, 2.4, -9.4, 66, 1.4, -3.4);
  stone(80, -41.4, -1.2, 70, -47); for (const [n, x, z] of [['gem_m', 50, -26], ['gem_l', 63, -41.6], ['gem_m', 73, -53.4], ['gem_l', 30.6, -66], ['gem_m', 36, -56], ['gem_l', 58, -80], ['gem_l', 75, -73], ['gem_m', 61, -11.4], ['gem_m', 47.4, -20.6]]) { const l = n === 'gem_l'; thing(n, x, z, x, 1); body(x, top(x, z) + (l ? 3.6 : 1.6), z, l ? 1.1 : 0.55, l ? 3.6 : 1.6); }
  for (const [x, z, y] of [[50.6, -14, 0], [62, -39.4, 0], [30, -73, 0]]) { thing('spire', x, z, x, 1, top(x, z) + y); body(x, top(x, z) + 6, z, 1.35, 6); body(x, top(x, z) + 11, z, 0.8, 5); }
  for (const [x, z] of [[49.6, -20], [61.4, -24], [61.6, -42], [58, -56], [43, -56], [47, -69.6], [58, -69.6], [66, -2]]) lamp(x, z);
  thing('windvane', 60, -67, 1); rock('rock_a', 52, -37, 1.2); rock('rock_b', 27.6, -70, 1.3); rock('rock_a', 76, -84, 1.1); grow('bush', [[60, -29], [72, -40], [30, -62], [70, -66], [73, -9]]);
  home('ledge', 57, -13, 2.6, 3); home('grass', 53, -26, 2.6, 3); home('ledge', 74, -44, 2.6, 3); home('air', 64, -57, 2.4, 3); home('grass', 38, -63, 2.6, 3); home('air', 71, -80, 2.6, 3); home('ledge', 63, -74, 2.6, 2);
  for (const [k, x, z] of [['c', 71, -14], ['c', 50, -30], ['c', 82, -47], ['c', 58, -45], ['c', 31, -76], ['d', 60, -82], ['d', 33, -58], ['s', 77, -51], ['x', 71.4, -71], ['x', 72.4, -56], ['d', 67, -13], ['c', 64, -83]]) find(k, x, z);
  wind(58, -39.6, 1.9, -2, 13); wind(64, -62, 1.9, 5, 25); wind(67.4, -68.4, 1.5, 20.8, 32); wind(83, -87, 2.4, -9, 13); wind(56, -88, 2, 0, 25); wonder('under', 65, 10, -75, 0, 6, { ledge: [64, 4.5, -83] }); safe(56, -20); safe(66, -47); safe(38, -62); safe(65, -75); safe(70, 1);
  K.path(3, [41, -18], [49, -18], [57, -20], [64, -28]); K.path(3, [50, -36], [54, -30], [57, -21]); K.path(2.6, [64, -38], [63, -48], [57, -53]); K.path(2.6, [45, -57], [40, -64], [45, -72]); K.path(3, [58, -19], [66, -10]);

  // ========================================================== the ember hills
  area = 'ember'; road('bridge_w', 41.4, 0, 28, 49.4, 0.6, 28); road('steps_clay', 64, 0.6, 21.4, 64, 3.6, 30.4); road('steps_clay', 76, 3.6, 30.4, 76, 6.6, 39.4); road('steps_clay', 72, 6.6, 52, 81, 9.6, 52); road('bridge_w', 69, 1.4, 6, 69, 0.6, 12.4);
  stone(47.4, 38.6, 1.9, 54, 30); pool(0.36, [64, 15.4, 3.6]); pool(3.36, [60, 45, 3.4]); falls(57, 3.4, 51.6, 2.4, 12, -0.3);
  const kiln = (n, x, z, yaw) => { const y = top(x, z); thing(n, x, z, yaw); if (n === 'kiln') { body(x, y + 1.35, z, 2.15, 1.35); body(x, y + 2.35, z, 1.55, 1); } else { body(x, y + 0.9, z, 1.12, 0.9); body(x, y + 1.4, z, 0.7, 0.5); } };
  kiln('kiln', 74, 19, -1.6); kiln('kiln', 71, 42, PI); kiln('kiln_s', 66.4, 47, 2.4); kiln('kiln', 87, 56, -2.4); kiln('kiln_s', 82, 45, -1.8);
  for (const [x, z, s] of [[48, 24, 1.5], [70, 12.6, 1.5], [56, 40.6, 1.6], [82, 28, 1.6], [66, 56, 1.4], [84, 40.6, 1.3], [90, 51.6, 1.5], [58, 15.6, 1.4]]) tree('tree_maple', x, z, s);
  for (const [x, z, n] of [[79, 22, 'jars'], [66, 40, 'jars'], [80, 49.4, 'jars']]) { thing(n, x, z, x); body(x, top(x, z) + 1, z, 0.95, 1); } put('jar_big', 61, top(61, 33.4) + 1.85, 33.4);
  for (const [x, z] of [[50, 31], [61.6, 21], [66.6, 31], [73.6, 31], [78.4, 40], [73.6, 54], [66, 10.6]]) lamp(x, z);
  home('ledge', 56, 21, 2.6, 3); home('grass', 59, 36, 2.6, 3); home('ledge', 70, 36, 2.4, 3); home('water', 60, 45, 2.6, 2); home('wood', 78, 29, 2.6, 3); home('water', 64, 15.4, 2.6, 2); home('grass', 77, 46, 2.6, 3);
  for (const [k, x, z] of [['c', 77, 15], ['c', 44.6, 34], ['c', 83, 32], ['c', 55, 46], ['d', 85, 45], ['d', 52, 39], ['s', 86, 51], ['x', 67, 51], ['x', 79, 34], ['c', 72, 56]]) find(k, x, z);
  wind(82.4, 36.4, 1.8, 0, 12); safe(56, 28); safe(68, 37); safe(75, 49);
  K.path(3, [42, 28], [52, 28], [64, 21.6]); K.path(2.6, [64, 30], [70, 32], [76, 31]); K.path(2.6, [76, 39.4], [76, 46], [71, 52]); K.path(2.6, [69, 12], [66, 20]);

  // ========================================================== the moon isle
  area = 'moon'; pool(-12.24, [98, -100, 5.4]); thing('inkgate', 91, -108, 0.6);
  for (const [x, z] of [[96.4, -98.4], [99.4, -101.4]]) put('inkstone', x, -12.1, z);
  for (const [n, x, z, s] of [['rock_a', 93, -95, 1.2], ['rock_b', 105, -103, 1.7], ['rock_a', 102.4, -106.6, 1.4], ['rock_c', 92, -101, 1.4], ['rock_a', 106.6, -90, 1.2], ['rock_c', 99, -93.4, 1.3]]) rock(n, x, z, s, x); grow('reeds', [[93, -98, 1.3], [102, -95, 1.4], [97, -106, 1.3], [88, -101, 1.2]]);
  home('water', 98, -100, 2.6, 3); home('grass', 91, -103, 2.6, 2); for (const [k, x, z] of [['s', 89, -109], ['x', 106, -97], ['d', 105, -91], ['c', 86, -104], ['c', 96, -108]]) find(k, x, z);
  wind(88, -98.4, 1.8, -12.2, 33, 'ink', 9); safe(93, -104);

  // ---------------------------------------------------------- the roads, for the map, the camera and lost companions
  trail('camp', 'falls', [1, 12], [0.6, -14], [0, -26], [0, -40], [0, -49], [0, -56]);
  trail('camp', 'crags', [1.8, -2], [9, -2.2], [16, -4], [23.4, -2], [31, -2], [37, -10], [40.4, -18], [48.4, -18], [57, -20]);
  trail('camp', 'ember', [1, 12], [1, 22], [4, 28], [16, 26.4], [26, 26.4], [41, 28], [49.4, 28], [56, 28]);
  trail('camp', 'grove', [1.2, 6], [-4, 9], [-10, 8], [-13.6, 3], [-16, -3], [-24, 3], [-36, 13], [-49, 13], [-60, 14], [-66, 11]);
  trail('grove', 'falls', [-66, 11], [-69, 2], [-62, -10], [-57, -19], [-57, -28], [-50, -36], [-44, -43], [-44, -52], [-41, -59], [-33, -60], [-26, -60], [-14, -59.6], [0, -56]);
  trail('falls', 'crags', [0, -56], [8, -58], [19.6, -55], [26.8, -55], [33, -52], [37, -42], [42, -36], [50, -36], [54, -30], [57, -20]);
  trail('crags', 'ember', [57, -20], [66, -10], [66, -3], [69, 6], [69, 12.4], [66, 19], [56, 28]);
  trail('crags', 'crags', [57, -20], [64, -27], [64, -38.6], [63, -48], [56, -53], [45, -53], [40, -64], [45, -72], [56.4, -72], [65, -74]);
  trail('ember', 'ember', [56, 28], [64, 21.4], [64, 30.4], [70, 32], [76, 30.4], [76, 39.4], [76, 46], [72, 52], [81, 52], [84, 53]);
  trail('falls', 'falls', [8, -58], [12.4, -58], [12.4, -73], [11, -80], [19.6, -81], [22, -79]);

  const star = [[-10, 38], [37, 17], [-32, -21], [33, -49], [66, -47]]; area = 'meadow'; wonder('star', star[0][0], top(...star[0]), star[0][1], 0, 2, { pts: star.map(([x, z]) => [x, top(x, z), z]) });
  wonder('trail', 8, top(8, 32), 32, 0, 1.5, { routes: [[[8, 32], [-6, 28], [-24, 12], [-37, 4]], [[0, -30], [-12, -24], [-28, -5]]].map(r => r.map(([x, z]) => [x, top(x, z), z])) });
  area = 'crags'; wonder('giant', 100, 13, -86, 0, 12, { period: 1440, pts: [[0, 0, 86], [66, 2, 84], [112, 5, 40], [112, 8, -20], [100, 13, -70], [94, 14, -104], [60, 13, -114], [20, 9, -116], [-14, 6, -114], [-60, 3, -98], [-98, 0, -50], [-108, -1, 10], [-86, -2, 62], [-40, -1, 82]] });

  // ---------------------------------------------------------- close the world
  C.areas = AREAS.map(([key, mood]) => { const l = discs.filter(d => d[0] === key), r = Math.max(...l.map(d => d[3])), [, x, z] = l.find(d => d[3] === r); return { key, x, z, r: Math.max(...l.map(d => Math.hypot(d[1] - x, d[2] - z) + d[3])), y: top(x, z), mood, name: 'area_' + key }; });
  const areaOf = Object.fromEntries(C.areas.map(a => [a.key, a]));
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -30, wide: 200, zones: [] });
  C.areaAt = (x, z) => { if (A.sd(x, z) < 1) return areaOf.camp; let best = areaOf.meadow, v = 1e9; for (const d of discs) { if (d[0] === 'camp') continue; const e = Math.hypot(x - d[1], z - d[2]) - d[3]; if (e < v) { v = e; best = areaOf[d[0]]; } } return best; };
  C.zones = C.areas; C.zoneAt = (x, z) => C.areas.indexOf(C.areaAt(x, z));
  return C;
}
