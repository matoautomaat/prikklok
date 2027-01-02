// ECHO ISLES: the open world. One fixed group of floating islands, the same for everybody, that you walk through in any direction.
// Made with the bricks of kit.js; the looks are the names of pieces.js (things somebody built) and nature.js (what grows).
//
// How to read it: x is east, z is south, y is up; the great golden tree stands far away in the north (-z). Every place is written
// in metres of the world, never from the middle of an island. In the middle the camp, round it the meadow, and then:
//   north  the falls     north-east  the crags, and far below them the hidden moon isle     south-east  the ember hills     west  the grove
//   south  Chen's Garden: the restaurant in real size (resto_plan.js, resto_yard.js); its walls and tables come later, with the parts (echo/resto.js)
// The wide roads (C.trails) have no gaps: stairs, slopes and bridges only. Everything that asks for a jump is a short cut or a treasure.
//
// For the picture (world.js): a solid with look 'none' is the body of a model in C.decor: draw nothing for it.
// For the rules (echo/rules/homes.js): homes, finds, stones, wonders and spots as plain data; node tests/sky/isles.test.mjs --write makes that file.
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { createKit, lay, hideFood, PARK } from '../kit.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { AT, SITE, HOUSE, FLOOR, CEIL } from './resto_plan.js';
import { RIDGE } from './resto_front.js';
import { GROUND } from './resto_yard.js';
import { TRIALS } from '../echo/rules/trials.js';
import { harbour } from './harbour.js'; // ship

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
const AREAS = [['camp', 'morning'], ['meadow', 'clear'], ['grove', 'dusk'], ['falls', 'mist'], ['ember', 'golden'], ['crags', 'windy'], ['moon', 'moon'], ['resto', 'clear']];

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: WORLD + (0.5 - level) / 7919, level }), { C, decor, lantern, falls } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.cats = []; C.treasures = []; C.pads = [];

  // ---------------------------------------------------------- helpers
  let area = 'camp'; const lands = [], discs = [];
  // an island in metres of the world. blobs: [x, z, r]; hills: [x, z, r, h], a hollow when h < 0
  const isle = (y, blobs, hills = [], o = {}) => { const [x, z] = blobs[0], g = K.land({ x, y, z, blobs: blobs.map(b => [b[0] - x, b[1] - z, b[2]]), hills: hills.map(b => [b[0] - x, b[1] - z, b[2], b[3]]), ...o }); g.area = area; lands.push(g); if (!o.quiet) for (const b of blobs) discs.push([area, ...b]); return g; };
  const top = (x, z, max = 1e9) => { let y = -1e9; for (const g of lands) if (g.sd(x, z) < 0) { const t = g.top(x, z); if (t <= max && t > y) y = t; } return y > -1e8 ? y : 0; }; // the grass here
  const put = (name, x, y, z, o = {}) => { const s = SIZE[name]; return s.length === 3 ? K.box(x, y, z, s[0], s[1], { look: name, h: s[2], ...o }) : K.cyl(x, y, z, s[0], { look: name, h: s[1], ...o }); };
  const body = (x, y, z, r, h) => K.cyl(x, y, z, r, { look: 'none', h }), block = (x, y, z, hx, hz, h) => K.box(x, y, z, hx, hz, { look: 'none', h });
  const bite = (s, x1, z1, x2, z2, r) => { // take a piece out of an island, as wide as 2r from one point to another
    const sd = s.sd, dx = x2 - x1, dz = z2 - z1, l = dx * dx + dz * dz || 1; s.sd = (x, z) => { const u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l)); return Math.max(sd(x, z), r - Math.hypot(x - x1 - dx * u, z - z1 - dz * u)); }; return s; };
  // a road that climbs into the side of an island: the stairs lie in a cut of their own, up to their upper end (x2, z2)
  const cut = (s, x1, z1, x2, z2, r = 2.1) => { const l = Math.hypot(x2 - x1, z2 - z1), k = (l - r - 0.05) / l; return bite(s, x1, z1, x1 + (x2 - x1) * k, z1 + (z2 - z1) * k, r); };
  // A straight piece of road along x or z, from one end to the other. Level or not, the models keep their size: they are chained.
  const road = (look, x0, y0, z0, x1, y1, z1, w = 2) => {
    if (y1 < y0) return road(look, x1, y1, z1, x0, y0, z0, w); // always from low to high
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, step = look === 'bridge_w', n = Math.max(1, Math.round(step ? L / 8 : (y1 - y0) / RISE)), l = L / n / 2, yaw = Math.atan2(-ux, -uz), turned = Math.abs(ux) > 0.5;
    for (let i = 0; i < n; i++) { const m = (i + 0.5) / n, x = x0 + (x1 - x0) * m, z = z0 + (z1 - z0) * m, a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, o = { look, h: SIZE[look][2], yaw, walkway: true };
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
  const home = (kind, x, z, r = 2.6, slots = 3, y = top(x, z)) => C.homes.push({ id: id(''), area, x, y, z, r, slots, kind, ...(area === 'camp' ? {} : { busy: 1 }) }); // busy: always somebody to fight, and always back (echo/rules/wilds.js); only the camp stays quiet
  const KIND = { c: 'crystal', d: 'dumpling', x: 'chest' }; // '-': a number that is used no more (a star piece lay there until 27-12): the others keep their own
  const find = (k, x, z, y = top(x, z)) => { const n = id('f_'); if (k !== '-') C.finds.push({ id: n, area, kind: KIND[k], x, y, z }); };
  const stone = (x, z, yaw, rx, rz, r = 9) => { const y = top(x, z); put('echostone', x, y + SIZE.echostone[1] - 0.05, z, { yaw }); C.stones.push({ id: 's_' + area, area, x, y, z, yaw, r, rx, rz }); }; // (rx, rz): the middle of the open round
  const safe = (x, z, h = 3, y = top(x, z)) => K.checkpoint({ x, y, z, hx: h, hz: h });
  const wonder = (kind, x, y, z, yaw, r, o = {}) => { const w = { id: kind, kind, area, x, y, z, yaw, r, ...o }; C.wonders.push(w); return w; };
  const trail = (from, to, ...pts) => C.trails.push({ from, to, w: 4, pts: pts.map(([x, z, y]) => [x, y ?? top(x, z), z]) });

  // ---------------------------------------------------------- the islands
  area = 'meadow';
  const GATE = 2.12, brook = [[23, -25], [23.4, -22.6], [24.6, -20.6], [26, -18.6], [27, -16.4], [27.6, -14], [27.8, -11.6], [27.6, -9.2], [27, -6.8], [26.6, -4.4], [26.6, -2], [27, 0.4], [27.4, 2.8], [27.4, 5.2], [26.8, 7.6], [25.8, 9.8], [24.4, 11.8], [23, 13.8], [21.8, 16], [21, 18.4], [20.6, 20.8], [20.4, 23.2], [20, 25.6], [19.2, 28], [18.2, 30.2], [17.2, 32.4], [16.4, 34.8], [16, 37.2], [15.8, 39.6], [15.8, 42], [15.9, 44.4], [16, 46.8]];
  isle(0, [[0, 2, 33], [-26, 20, 16], [26, 24, 14.5], [27, -14, 15], [33, 4, 7], [35, 15, 6.5], [-35, -28, 6], [-24, -18, 15], [0, -29, 13], [3, 35, 14], [-34, 4, 9]], [
    [0, -17, 9, GATE], [18.5, -4, 8, GATE], [-17, -4, 8, GATE], [1, 23, 9, GATE], // the four roads up to the camp
    [-36, -29, 7.5, 2.2], [37, 17, 8, 1.8], [-10, 38, 8.5, 2.1], [35, -22, 7, 1.6], [-9, -36, 7, 1.2], [-38, 9, 6, 0.9], [9, -34, 6, 0.8], [6, 44, 6, 0.8],
    ...brook.map(([x, z]) => [x, z, 3.1, -0.42]), [22.6, -26, 4.4, -0.35], [-28, -5, 5.2, -0.72],
  ], { h: 9 });
  isle(2.7, [[17.6, -31.5, 6.6], [25.5, -32, 5.6]], [], { h: 3.4, flat: true, quiet: true }); // the low cliff where the brook begins
  isle(1.9, [[-33, 27, 5.4], [-37, 22, 4]], [], { h: 2.6, flat: true, quiet: true });
  isle(-0.8, [[-3, 56, 4.6], [1, 58, 3]], [], { h: 5 }); // for who jumps: the last lawn of the south
  area = 'camp';
  const A = isle(2.2, [[0, -4, 13], [-8, -7, 9.5], [8, -5, 9], [1, 11, 11.5], [-9, 4, 8.5]], [[-7.6, 1.8, 4.8, -0.72]], { h: 3, flat: true });
  area = 'grove';
  isle(-2.4, [[-66, 16, 16], [-70, -1, 12.5], [-60, 31, 12], [-78, 14, 9], [-55, 10, 8.5], [-61, -14, 8], [-60, -4, 7]], [[-48.5, 13, 8, 2.2], [-83, 18, 7, 1.4], [-76, 25, 5, -0.7], [-50, 30, 6, 1]], { h: 9 });
  isle(-0.4, [[-46, -37, 8], [-55, -33, 6.5]], [[-44, -40, 6, 0.8]], { h: 6 }); // two stepping isles between the grove and the falls
  area = 'falls';
  isle(0.2, [[-41, -59, 8], [-46, -55, 5]], [], { h: 6 });
  isle(-0.6, [[-4, -62, 13], [-18, -64, 9.5], [10, -60, 11], [0, -53, 6]], [[0, -50, 7, 0.5], [-7.4, -66.4, 5.6, -0.75]], { h: 9 });
  const F2 = isle(5.2, [[-8, -80, 10], [-20, -78, 8], [5, -80, 8.5], [11.4, -78.8, 6.2]], [[-9, -79, 4.4, -0.55]], { h: 8 });
  isle(10.8, [[-12, -90, 7.5], [-3, -92, 6]], [[-10, -86, 3.4, -0.4]], { h: 8 });
  isle(6.6, [[25, -82, 6.8]], [[25, -82, 5.2, -0.7]], { h: 6 }); // the isle of the water that flows up, and where it goes
  isle(26, [[33, -88, 4.6], [36, -85, 3]], [], { h: 6 });
  isle(1.4, [[33, -53, 8], [38, -43, 7.5], [40, -39, 6]], [], { h: 7 });
  area = 'crags';
  isle(2.4, [[57, -20, 10.5], [54, -32, 7], [66, -15, 7]], [[64, -26, 8.5, 3.2]], { h: 9 });
  isle(9, [[67, -49, 11], [77, -45, 7], [59, -53, 6], [72, -44, 8]], [[58, -56, 6.5, 2.4]], { h: 9 });
  const HIGH = isle(15, [[37, -64, 9], [33, -71, 6.5], [45, -58, 6], [41, -71, 6]], [[42, -71, 6.5, 2.4]], { h: 9 });
  const SUMMIT = isle(21, [[65, -74, 9.5], [72, -80, 6]], [], { h: 9 });
  isle(4.5, [[62.4, -87.4, 4.4]], [], { h: 5 }); // at the foot of the highest one: from here you see the forest that hangs upside down
  for (const [x, z, r, y, h] of [[82.2, -49.6, 3.6, 18, 9.6], [75.6, -57.6, 2.6, 14.6, 6.2], [30, -60, 3, 17.2, 3.4], [71.4, -71, 3, 29, 8.6], [67.6, -14.4, 2.8, 4.8, 3]]) isle(y, [[x, z, r]], [], { h, flat: true, quiet: true, ragged: 0.25 }); // rocks that stand on them
  isle(1.4, [[70, 1, 6.6], [74, 4, 4]], [], { h: 6 }); // between the crags and the ember hills
  area = 'ember';
  isle(0.6, [[60, 27, 13], [54, 30, 11], [70, 20, 10]], [[64, 15.4, 5, -0.7]], { h: 9 });
  const CLAY = isle(3.6, [[71, 38.4, 9.6], [60, 45.4, 7.2], [78, 31, 7]], [[60, 45, 4.6, -0.7]], { h: 7 });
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
  for (const [x, z, s] of [[-4, -3, 1], [12.8, 1, 1.1]]) C.perches.push({ x, y: rock('rock_a', x, z, s), z, yaw: 0.4, kind: 'rock' });
  for (const [x, y, z, yaw] of [[-12.6, 6.4, -1.6, 0.9], [13.6, 5.2, -8.2, -0.8]]) C.perches.push({ x, y, z, yaw, kind: 'branch' });
  for (const [k, x, z, yaw, size] of [[1, 9.4, -12.4, 0, 'l'], [2, -12.4, 8, 0.8, 'l'], [3, 11.2, 4.6, -0.8, 'm'], [4, 2.6, -13.2, 0, 'm'], [5, 12, -5.2, -1.2, 'm'], [6, -4.4, 7.4, 0.4, 's'], [7, 4.8, 0.4, 0, 's'], [8, -4.6, -6.4, 0.5, 's']]) C.spots.push({ id: 'p' + k, x, y: top(x, z), z, yaw, size });
  for (const [x, z] of [[-2.2, 20.4], [4.4, 20.4], [2.8, -15], [14.6, -1.2], [-14.8, 5.6], [-1.4, 1]]) lamp(x, z);
  find('-', -16, -6.4); find('c', 13.4, 9); find('c', 5, -15.6);
  K.path(3, [1, 20], [0.6, 12], [1.4, 5], [1.8, -4], [0.6, -14]); K.path(2.6, [1.8, -1.4], [9, -1.6], [16, -4]); K.path(2.6, [1.2, 6], [-4, 9], [-10, 8], [-13.6, 3], [-16, -3]);

  // ========================================================== the meadow
  area = 'meadow'; pool(-0.27, ...brook.map(([x, z]) => [x, z, 2.5]), [22.6, -26, 3]); pool(-0.26, [-28, -5, 4]); falls(21, 2.74, -25.4, 2.6, 3, 0.3); pool(2.74, [20.6, -27.6, 1.7]); falls(16, -0.3, 49.6, 3, 16, 0);
  road('bridge_w', 23.2, 0.16, -2, 31.2, 0.16, -2); road('bridge_w', 17, 0.16, 26.4, 25, 0.16, 26.4);
  stone(-15.6, -24.6, 0.6, -25, -18);
  for (let i = 1; i <= 8; i++) { const h = 0.35 * i; body(-23, h, 23, 6 * Math.sqrt(1 - (h / 3.1) * (h / 3.1)), 0.36); } wonder('sleeper', -23, 0, 23, 0.9, 6, { h: 2.8 }); // the body of the stone creature: a dome you walk up
  { const x = 0, z = -36.4, k = 1.35, y = top(4, z) - 0.05; decor('moongate', x, y, z, 0, k); for (const q of [-1, 1]) { block(x + q * 3.4 * k, y + 2.5 * k, z, 1.1 * k, 0.6 * k, 2.8 * k); block(x + q * 2.9 * k, y + 4.3 * k, z, 0.75 * k, 0.45 * k, 1.8 * k); } block(x, y + 5.85 * k, z, 2.3 * k, 0.45 * k, 0.85 * k); } // it frames the falls
  tree('tree_gold', -36, -29, 2.3); tree('tree_round', -37, -12, 1.6); tree('tree_round', 38, -8, 1.6); tree('tree_gold', 11, 40, 1.7); tree('tree_round', -8.6, -36, 1.4); tree('tree_round', 35.4, 31.4, 1.6); tree('tree_round', -14, 32, 1.5); tree('tree_round', 33, 33, 1.3); tree('tree_round', -20, 30, 1.7);
  for (const [x, z] of [[-39, 2], [-40.4, 4.6], [-38.4, 6.8], [-36.6, 1], [-34, -1.6]]) bamboo(x, z);
  grow('bush', [[-20, -31], [14.6, -31.6], [39, 2], [33, 36], [-8, 43], [-28, 33], [14, -20]]); grow('flowers', [[-12, -20], [10, -24], [35, 8], [34, 14], [8, 30], [-6, 28], [-24, 12], [-32, 14], [-22, 4], [22, 34], [30, -20], [-32, -17]]); grow('reeds', [[24, -16], [30, -8], [24, 6], [17.6, 22], [-31, -7]]);
  rock('rock_a', 36, -23, 0.9); rock('rock_a', -2.6, 46, 0.9); grow('flowers', [[-11.4, -32.4], [14, -24.4], [11, 24], [-28, 15]]); // two boulders for the whole meadow, flowers where the others were
  for (const [x, z] of [[-3, -23], [4.4, -40], [21.6, -5], [33, -6], [-22, -7.6], [-35, 14.6], [-2.6, 28], [16, 24], [27, 30]]) lamp(x, z);
  home('grass', 12, 33, 3, 4); home('grass', -12, 26, 3, 4); home('grass', 35, 17, 3, 4); home('grass', -6, -29, 3, 4); home('wood', -34.4, 4.4, 2.6, 4); home('water', -28, -5, 3, 4); home('water', 27.4, -12, 2.6, 4); home('ledge', 17.6, -32, 2.6, 4); home('air', 22, -15, 3, 4); home('ledge', -34, 26, 2.6, 2);
  for (const [k, x, z] of [['c', -38.6, -26.6], ['c', 25.6, -34], ['c', 36.6, 24], ['c', -10, 40], ['c', -40, 1], ['c', 12, -28], ['-', -23, 23], ['-', 14, -35], ['-', 37, -21], ['-', -38, 21], ['x', 28, -31], ['x', -2, 57]]) find(k, x, z, k === 'd' && x === -23 ? 2.8 : undefined);
  safe(0, -30); safe(34, 3); safe(-26, 3); safe(4, 31);
  K.path(3, [0, -16], [0, -28], [0, -41]); harbour(C, 'isles'); K.path(2.6, [0.2, -26.5], [2.8, -31.8], [7, -34.2], [10, -35.8]); /* to the ship */ K.path(3, [17, -4], [23, -2], [32, -2], [37, -10], [41, -18]); K.path(3, [-17, -4], [-24, 3], [-36, 13]); K.path(3, [1, 22], [4, 28], [16, 26.4], [26, 26.4], [41, 28]);

  // ========================================================== the grove
  area = 'grove'; road('bridge_w', -48, -0.12, 13, -40, 0.18, 13);
  thing('root_arch', -56, 13.4, PI / 2); for (const q of [-1, 1]) body(-56, 0.2, 13.4 + q * 2.75, 0.72, 2.8);
  for (const [k, x, z, yaw] of [['a', -59, 21.6, 0.3], ['a', -77, 9, 2], ['b', -58.4, 4.4, 1], ['a', -70, 25.6, 4], ['b', -57, -12, 5], ['b', -52, 33, 2.4], ['a', -68, 38, 1], ['b', -80, -5, 3]]) elder(k, x, z, yaw);
  pool(-2.62, [-76, 25, 3.8]); stone(-69, -11.4, 0, -69, 0.4);
  for (const [x, z] of [[-60.6, 9.6], [-74, 14], [-66, 28], [-77.6, 1], [-59, 35.6], [-63, -9]]) thing('shroom_m', x, z); for (const [x, z] of [[-54, 9.4], [-79, -1], [-62.6, 24.6], [-68, 18], [-55, 27], [-66, -15]]) thing('shroom_s', x, z);
  put('shroom_l', -82, top(-82, 10) + 1.5, 10, { bounce: 15 }); for (const [x, z] of [[-52, 16.4], [-61, 13.4], [-66, 20], [-72, 11], [-62, 1], [-57.6, 27], [-56, -20]]) lamp(x, z);
  for (const [x, z] of [[-63.6, 17.4], [-71, 14.6], [-61, 28], [-73, 3], [-64, -4]]) thing('lantern_float', x, z, 0, 1, 2.4);
  for (const [x, z] of [[-57.4, 17.2], [-53, 10.8], [-63.4, 10], [-68.8, 14.6], [-70.8, 6], [-61.2, -12.8], [-58.8, -17.2], [-64.4, 22.8]]) thing('shroom_s', x, z, x, 1.15); for (const [x, z] of [[-55, 16.4], [-58, 11], [-67.8, 9.4], [-66, 22.4], [-59.4, -14.4]]) thing('lantern_float', x, z, 0, 0.9, 2.7);
  home('wood', -55, 24.2, 2.6, 4); home('wood', -74, 5.4, 2.6, 4); home('wood', -58, -6, 2.6, 4); home('wood', -61, 38, 2.6, 4); home('water', -76, 25, 2.8, 4); home('grass', -64, 32, 2.8, 4); home('ledge', -83, 15, 2.6, 2); home('grass', -44, -34, 2.8, 2);
  for (const [k, x, z] of [['c', -85, 14], ['c', -78, -8], ['c', -49, 34], ['c', -50, 7], ['-', -80, 21], ['-', -53, 38], ['-', -82, 2], ['x', -73, 29], ['x', -56, -17], ['c', -58, -37]]) find(k, x, z);
  wonder('choir', -58, top(-58, 30), 30, 0.6, 5, { stones: [0, 1, 2, 3, 4].map(i => { const a = 0.6 + (i - 2) * 0.62, x = -58 + Math.sin(a) * 4, z = 30 + Math.cos(a) * 4; return [x, top(x, z), z, a + PI]; }) }); safe(-52, 13); safe(-66, 11); safe(-62, 27); safe(-47, -35);
  K.path(3, [-39, 13], [-50, 13], [-60, 15], [-66, 12], [-70, 2]); K.path(2.4, [-64, 14], [-62, 27]); K.path(2.6, [-69, -2], [-62, -10], [-57, -19]); K.path(2.6, [-57, -28], [-50, -36], [-44, -42]);

  // ========================================================== the falls
  area = 'falls'; road('bridge_w', 0, -0.08, -48.2, 0, 0.04, -40.2); road('bridge_w', -34, 0.1, -60, -26, -0.5, -60); road('bridge_w', -44, 0.1, -52, -44, 0.1, -43); road('bridge_w', -57, -0.36, -27.4, -57, -2.3, -19.4);
  // the great fall: what feeds it, and the cave behind it
  bite(F2, -7, -66.6, -7, -75.2, 2.1); isle(-0.98, [[-8.4, -74.2, 3.2], [-5.8, -74.8, 2.8]], [], { ragged: 0.2, h: 1.6, flat: true, quiet: true }); isle(5.16, [[-7, -73.4, 3.4], [-7, -74.6, 3]], [], { ragged: 0.25, h: 1.5, flat: true, quiet: true });
  pool(-0.82, [-7, -67.6, 4.6]); pool(5.21, [-7, -72.5, 2.6], [-6.5, -74.5, 1.9], [-8.6, -78.6, 3.6]); falls(-7, 5.2, -70, 4.6, 6, 0); falls(-9.6, 10.86, -82.4, 3.4, 5.8, 0.1); pool(10.8, [-10, -86, 2.6], [-9.8, -84, 1.7]);
  // three pools like steps, for who hops
  for (const [x, z, y, r, dx] of [[-26.6, -70.6, 0.85, 4, -2], [-30.6, -75.4, 2.3, 3.9, 2], [-28, -81, 3.75, 3.9, 1.6]]) isle(y, [[x, z, r], [x + dx, z - 1, r - 1.4]], [], { ragged: 0.25, h: 3, quiet: true }); falls(-24.6, 0.9, -67.2, 2.2, 1.5, 0.5); falls(-28.4, 2.36, -72, 2.2, 1.5, 0.5); falls(-29.6, 3.8, -77.2, 2.2, 1.5, -0.3); pool(0.89, [-25.2, -68.8, 1.7]); pool(2.34, [-29, -73.6, 1.8]); pool(3.79, [-29, -79, 1.8]);
  road('steps', 13, -0.55, -56.6, 13, 5.2, -73.6); cut(F2, 13, -60, 13, -73.6); road('bridge_w', 11.6, 5.2, -81, 19.6, 6.6, -81);
  pool(6.36, [25, -82, 4]); falls(28, 6.4, -76.6, 2.6, 14, 0.5); falls(-10, -0.6, -50, 2, 14, 0.2);
  stone(-8.6, -54, 0.9, 1.6, -58); tree('tree_round', -23, -58.6, 1.5); tree('tree_round', 19, -63.4, 1.4); tree('tree_round', -20, -84, 1.5); tree('tree_round', 38, -56, 1.5); tree('tree_round', -14.6, -93, 1.6); tree('tree_gold', 0, -94, 1.5); tree('tree_round', -40, -64, 1.5); tree('tree_round', 21, -86.6, 1.1); tree('tree_round', 35, -90, 1.1);
  rock('rock_a', -13, -69.4, 0.9, 0.4); grow('bush', [[-1, -69.8, 1.2], [8.2, -69.6], [-14, -73], [3, -88], [16, -68], [-37, -64.6], [40, -39], [8, -87]]); grow('flowers', [[-20, -62], [8, -52], [-14, -81], [30, -50], [-6, -90]]);
  for (const [x, z] of [[-2.4, -52], [9.6, -64], [15.4, -58], [9.6, -76], [-36, -57], [31, -58], [35, -40], [-15, -76]]) lamp(x, z);
  home('water', -7, -66, 2.8, 4); home('water', -10.4, -79.6, 2.2, 4); home('grass', -20, -66, 2.8, 4); home('ledge', 8, -85, 2.2, 4); home('water', -31.6, -74.4, 2, 2); home('grass', 1, -62, 2.6, 4); home('air', -10, -92, 2.8, 2); home('ledge', -47, -58, 2.6, 2);
  for (const [k, x, z, y] of [['c', -25, -61], ['c', 17, -66], ['c', 10, -86], ['c', -28, -82], ['-', -16, -94], ['-', 42, -46], ['-', -7, -75], ['x', 33, -89], ['x', -46, -60], ['c', 29, -86], ['-', -30.6, -76]]) find(k, x, z, y);
  { const l = wind(25, -82, 1.8, 5.5, 31, 'water', 8); wonder('upfall', 25, 6.36, -82, 0, 1.8, { y1: 31, lift: l.id }); } wind(2.8, -86.6, 1.7, 5.2, 14); safe(0, -54); safe(5, -78); safe(32, -52); safe(-41, -57); safe(22, -79);
  road('bridge_w', 18.4, -0.5, -55, 26.4, 1.45, -55);
  K.path(3, [0, -48], [0, -54], [8, -58], [21, -55]); K.path(3, [12, -56.4], [13, -58]); K.path(2.4, [13, -73], [10, -80], [0, -84], [-14, -78]); K.path(3, [-6, -57], [-14, -59.6], [-28, -60]); K.path(3, [26, -55], [33, -52], [37, -42], [43, -36]);

  // a thousand of them: over every edge that can be seen from a road. [x, y, z, width, drop, yaw], with the water it comes from just behind the brink
  for (const [x, y, z, w, h, a] of [[-18, 5.2, -70.2, 3, 5.8, 0], [4.4, 5.2, -71.7, 2.6, 5.8, 0], [-16.6, 10.8, -84.4, 2, 5.6, -0.7], [15.3, -0.6, -50.5, 3, 15, 0.5], [-21.7, -0.6, -55.4, 2.8, 15, -0.4], [-50.5, 0.2, -53.3, 2.4, 13, -1.2], [29.3, 1.4, -46.2, 2.8, 15, -0.5], [37.5, 26, -82.7, 2, 21, 0.6]]) { falls(x, y, z, w, h, a); pool(y + 0.04, [x - Math.sin(a) * 1.5, z - Math.cos(a) * 1.5, w * 0.58]); }
  pool(-0.56, [-18, -68, 2.3]); pool(-0.56, [4.6, -69.2, 2]); pool(5.24, [-17.6, -82.8, 1.8]);

  // ========================================================== the crags
  area = 'crags'; road('bridge_w', 39, 0.06, -18, 47, 2.44, -18); road('bridge_w', 42.6, 1.45, -36, 50.6, 2.42, -36);
  road('steps', 64, 5.5, -27, 64, 9, -38.6); road('steps', 57, 11.35, -56, 45, 15, -56); cut(HIGH, 57, -56, 45, -56); road('steps', 45, 17.2, -72, 56.4, 21, -72); cut(SUMMIT, 45, -72, 56.4, -72); road('bridge_w', 66, 2.4, -9.4, 66, 1.4, -3.4);
  stone(79.4, -41.6, -1.2, 69.6, -47.6); for (const [n, x, z] of [['gem_m', 48.6, -32], ['gem_l', 58.8, -47], ['gem_m', 70.8, -58.6], ['gem_l', 30.6, -66], ['gem_m', 35, -57.6], ['gem_l', 58, -80], ['gem_l', 74.6, -77], ['gem_m', 61, -11.4], ['gem_m', 47.4, -20.6]]) { const l = n === 'gem_l'; thing(n, x, z, x, 1); body(x, top(x, z) + (l ? 3.6 : 1.6), z, l ? 1.1 : 0.55, l ? 3.6 : 1.6); }
  for (const [x, z, y] of [[50.6, -14, 0], [83.2, -44.4, 0], [30, -73, 0]]) { thing('spire', x, z, x, 1, top(x, z) + y); body(x, top(x, z) + 6, z, 1.35, 6); body(x, top(x, z) + 11, z, 0.8, 5); }
  for (const [x, z] of [[49.6, -20], [61.4, -24], [61.6, -42], [56.6, -51], [43, -53.6], [44, -68.6], [58, -69.6], [66, -2]]) lamp(x, z);
  thing('windvane', 60, -67, 1); grow('bush', [[57.6, -35], [27.6, -70], [60, -29], [72, -40], [30, -62], [70, -66], [70.4, -9.6]]);
  home('ledge', 56, -13, 2.6, 4); home('grass', 55.5, -36, 2.6, 4); home('ledge', 71, -45, 2.6, 4); home('air', 67.6, -56.4, 2.4, 4); home('grass', 35, -66, 2.6, 4); home('air', 71, -80, 2.6, 4); home('ledge', 63, -79, 2.6, 2);
  for (const [k, x, z] of [['c', 71, -14], ['c', 50, -30], ['c', 63.4, -58.6], ['c', 58, -45], ['c', 31, -76], ['-', 60, -82], ['-', 30, -60], ['-', 82.2, -49.6], ['x', 71.4, -71], ['x', 75.6, -57.6], ['-', 67.6, -14.4], ['c', 63, -88.4]]) find(k, x, z);
  wind(58, -39.6, 1.9, -2, 13); wind(64, -62, 1.9, 5, 25); wind(67.4, -68.4, 1.5, 20.8, 32); wind(83, -87, 2.4, -9, 13); wind(56, -88, 2, 0, 25); wonder('under', 65, 10, -75, 0, 6, { ledge: [62.6, 4.5, -86.6] }); safe(56, -20); safe(66, -47); safe(38, -62); safe(65, -75); safe(70, 1);
  K.path(3, [41, -18], [49, -18], [57, -20], [64, -28]); K.path(3, [50, -36], [54, -30], [57, -21]); K.path(2.6, [64, -38], [63, -48], [58, -56]); K.path(2.6, [45, -56], [40, -64], [45, -72]); K.path(3, [58, -19], [66, -10]);

  for (const [x, z, r, y, h] of [[50, -66, 2.4, 24, 15], [85, -65, 2.8, 24, 16], [49, -45, 2.2, 11, 12], [78, -28, 2.6, 12, 14]]) { isle(y, [[x, z, r]], [], { h, flat: true, quiet: true, ragged: 0.25 }); grow('gem_m', [[x + 0.6, z + 0.5, 0.9]]); } // needles in the open sky
  grow('gem_s', [[63.6, -14.4], [47.9, -23], [61, -33], [62, -58], [55.4, -50], [30.4, -69], [40.4, -74.4], [48.4, -62], [58.6, -69.4], [73.6, -83], [66.6, -82], [54.4, -37], [77.4, -40.4], [84.4, -51]]);

  // ========================================================== the ember hills
  area = 'ember'; road('bridge_w', 37.6, 0.06, 28, 45.6, 0.64, 28); road('steps_clay', 64.8, 0.6, 22, 64.8, 3.6, 32.4); cut(CLAY, 64.8, 22, 64.8, 32.4); road('steps_clay', 76, 3.6, 30.4, 76, 6.6, 39.4); road('steps_clay', 72, 6.6, 52, 81, 9.6, 52); road('bridge_w', 69, 1.4, 6, 69, 0.6, 12.4);
  stone(46.4, 36.8, 1.9, 53, 29); pool(0.36, [64, 15.4, 3.6]); pool(3.36, [60, 45, 3.4]); falls(57, 3.4, 51.6, 2.4, 12, -0.3);
  const kiln = (n, x, z, yaw) => { const y = top(x, z); thing(n, x, z, yaw); if (n === 'kiln') { body(x, y + 1.35, z, 2.15, 1.35); body(x, y + 2.35, z, 1.55, 1); } else { body(x, y + 0.9, z, 1.12, 0.9); body(x, y + 1.4, z, 0.7, 0.5); } };
  kiln('kiln', 74, 19, -1.6); kiln('kiln', 71, 42, PI); kiln('kiln_s', 66.4, 47, 2.4); kiln('kiln', 87, 56, -2.4); kiln('kiln_s', 82, 45, -1.8);
  for (const [x, z, s] of [[52.4, 18.2, 1.5], [71, 12.6, 1.5], [56, 40.6, 1.6], [82, 28, 1.6], [66, 56, 1.4], [84.4, 48.6, 1.3], [90, 51.6, 1.5], [58, 15.6, 1.4]]) tree('tree_maple', x, z, s);
  for (const [x, z, n] of [[79, 22, 'jars'], [66, 40, 'jars'], [80, 49.4, 'jars']]) { thing(n, x, z, x); body(x, top(x, z) + 1, z, 0.95, 1); } put('jar_big', 63, top(63, 37.6) + 1.85, 37.6);
  for (const [x, z] of [[47.6, 23.4], [61, 20.4], [68.4, 31.6], [73.2, 31.6], [78.4, 40], [73.6, 54], [66, 10.6]]) lamp(x, z);
  home('ledge', 52, 22, 2.6, 4); home('grass', 70, 22.6, 2.4, 4); home('ledge', 71, 37, 2.4, 4); home('water', 60, 45, 2.6, 2); home('wood', 81, 32, 2.6, 4); home('water', 64, 15.4, 2.6, 2); home('grass', 78, 46, 2.6, 4);
  for (const [k, x, z] of [['c', 77, 15], ['c', 44.6, 34], ['c', 83, 32], ['c', 55, 46], ['-', 85, 45], ['-', 52, 39], ['-', 86, 51], ['x', 67, 51], ['x', 79, 34], ['c', 72, 56]]) find(k, x, z);
  wind(82.4, 36.4, 1.8, 0, 12); safe(56, 28); safe(68, 37); safe(75, 49);
  K.path(3, [44, 28], [54, 28], [60, 21], [64.8, 21]); K.path(2.6, [64.8, 32], [70, 32], [76, 31]); K.path(2.6, [76, 39.4], [76, 46], [71, 52]); K.path(2.6, [69, 12], [66, 20]);

  // ========================================================== the moon isle
  area = 'moon'; pool(-12.24, [98, -100, 5.4]); thing('inkgate', 91, -108, 0.6);
  for (const [x, z] of [[94.2, -102.4], [101.8, -97.6]]) put('inkstone', x, -12.1, z);
  for (const [n, x, z, s] of [['rock_b', 105, -103, 1.7], ['rock_a', 102.4, -106.6, 1.4]]) rock(n, x, z, s, x); grow('reeds', [[93, -98, 1.3], [102, -95, 1.4], [97, -106, 1.3], [88, -101, 1.2]]);
  home('water', 98, -100, 2.6, 4); home('grass', 91, -103, 2.6, 2); for (const [k, x, z] of [['-', 89, -109], ['x', 106, -97], ['-', 105, -91], ['c', 86, -104], ['c', 96, -108]]) find(k, x, z);
  wind(88, -98.4, 1.8, -12.2, 33, 'ink', 9); safe(93, -104);

  // ========================================================== Chen's Garden: made last, so everything before it stays exactly as it was
  area = 'resto';
  { const x0 = AT.x + SITE.x0 - 2.5, x1 = AT.x + SITE.x1 + 2.5, z0 = AT.z + SITE.z0 - 2.5, z1 = AT.z + SITE.z1 + 2.5, x = (x0 + x1) / 2, z = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, L = AT.y - 0.04; // a hand lower than what lies on it
    const g = K.land({ x, y: L, z, blobs: [[0, 0, 13], [-hx + 13, 0, 13], [hx - 13, 0, 13], [0, -hz + 13, 13], [0, hz - 13, 13]], h: 12, ragged: 0.45 }); g.area = area; lands.push(g);
    g.sd = (px, pz) => { const R = px > x && pz < z ? 4.5 : 9, a = Math.abs(px - x) - hx + R, b = Math.abs(pz - z) - hz + R, d = Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - R; return d > 6 || d < -6 ? d : d + 0.6 * Math.sin(px * 0.31 + 1) * Math.cos(pz * 0.27) + 0.4 * (Math.sin(px * 0.9) * Math.cos(pz * 0.7) + 0.5 * Math.sin(px * 2.1 - pz * 1.7)); };
    discs.push([area, AT.x + 6, AT.z, 14.5]); for (const i of [-1.6, -0.8, 0, 0.8, 1.6]) for (const j of [-0.7, 0.7]) discs.push([area, x + i * 14, z + j * 15, 14]); // whose light and name it is there
    const slab = ([a, b, c, d], y, h) => block(AT.x + (a + c) / 2, AT.y + y, AT.z + (b + d) / 2, (c - a) / 2, (d - b) / 2, h); for (const q of [...GROUND.tar, GROUND.road, GROUND.terrace]) slab(q, 0, 0.3); for (const k in HOUSE) slab(HOUSE[k], FLOOR, 0.45); // no grass where it lies, and a floor that is always there
    const X = AT.x + 15, G0 = z0 - 0.3; road('bridge_w', X, 0.44, G0 + 0.9, X, 0.4, G0 - 16.9); for (const [a, b] of [[-3.2, 2.4], [3.2, 2.4], [-3.4, -18.4]]) lamp(X + a, G0 + b);
    safe(AT.x + 9, AT.z - 12, 3, AT.y); }

  // ---------------------------------------------------------- the roads, for the map, the camera and lost companions
  trail('camp', 'falls', [1, 12], [0.6, -14], [0, -26], [0, -40.2], [0, -48.2], [0, -56]);
  trail('camp', 'crags', [1.8, -1.4], [9, -1.6], [16, -4], [23.2, -2], [31.2, -2], [37, -10], [39, -18], [47, -18], [57, -20]);
  trail('camp', 'ember', [1, 12], [1, 22], [4, 28], [16, 26.4], [26, 26.4], [37.6, 28], [45.6, 28], [56, 28]);
  trail('camp', 'grove', [1.2, 6], [-4, 9], [-10, 8], [-13.6, 3], [-16, -3], [-24, 3], [-36, 13], [-48, 13], [-60, 14], [-66, 11]);
  trail('grove', 'falls', [-66, 11], [-69, 2], [-62, -10], [-57, -19.4], [-57, -27.4], [-50, -36], [-44, -43], [-44, -52], [-41, -59], [-33, -60], [-26, -60], [-14, -59.6], [0, -56]);
  trail('falls', 'crags', [0, -56], [8, -57], [18.4, -55], [26.4, -55], [33, -52], [37, -42], [42.6, -36], [50.6, -36], [54, -30], [57, -20]);
  trail('crags', 'ember', [57, -20], [66, -10], [66, -3], [69, 6], [69, 12.4], [66, 19], [56, 28]);
  trail('crags', 'crags', [57, -20], [64, -27], [64, -38.6], [63, -48], [57, -56], [45, -56], [40, -64], [45, -72], [56.4, -72], [65, -74]);
  trail('ember', 'ember', [56, 28], [60, 21], [64.8, 21], [64.8, 32.6], [70, 32], [76, 30.4], [76, 39.4], [76, 46], [71, 52], [81, 52], [84, 53]);
  trail('falls', 'falls', [8, -57], [13, -56], [13, -73.6], [11, -80], [19.6, -81], [22, -79]);
  trail('camp', 'resto', [4, 28], [7, 38], [10.3, 45.5], [10.5, 64], [10.5, 73], [5, 80], [2, 91.2]);

  area = 'meadow';
  wonder('trail', 8, top(8, 32), 32, 0, 1.5, { routes: [[[8, 32], [-6, 28], [-24, 12], [-37, 4]], [[0, -30], [-12, -24], [-28, -5]]].map(r => r.map(([x, z]) => [x, top(x, z), z])) });
  area = 'crags'; wonder('giant', 100, 13, -86, 0, 12, { period: 1440, pts: [[14, 0, 134], [72, 2, 98], [112, 5, 40], [112, 8, -20], [100, 13, -70], [94, 14, -104], [60, 13, -114], [20, 9, -116], [-14, 6, -114], [-60, 3, -98], [-98, 0, -50], [-108, -1, 10], [-98, -2, 76], [-46, -1, 134]] });

  // ========================================================== found once and for ever: lucky cats, treasure chests, and the pads that throw you up to them
  // Made last too. What a chest holds, and how many cats an area has, stands in echo/rules/treasures.js; ids as with the finds: a new one at the end of its area.
  { const high = (x, y, z, r, h = 3) => isle(y, [[x, z, r]], [], { h, flat: true, quiet: true, ragged: 0.2 }); // a rock in the air
    const cat = (x, z, yaw = 0, y = top(x, z)) => { const n = 'k' + area; count[n] = (count[n] || 0) + 1; C.cats.push({ id: `k_${area}${count[n]}`, area, x, y, z, yaw }); };
    const chest = (x, z, yaw = 0, y = top(x, z)) => { const n = 't' + area; count[n] = (count[n] || 0) + 1; block(x, y + 0.86, z, Math.abs(Math.sin(yaw)) > 0.7 ? 0.5 : 0.72, Math.abs(Math.sin(yaw)) > 0.7 ? 0.72 : 0.5, 0.96); C.treasures.push({ id: `t_${area}${count[n]}`, area, x, y, z, yaw }); };
    const branch = (x, y, z) => { body(x, y, z, 1.15, 0.35); decor('nest', x, y - 0.1, z, x, 1.35, { free: true }); }; // a nest high in an old tree
    // look: drumskin, shroom_l (big mushroom), lily (lotus leaf), awning (cloth on four posts, drawn in echo/finds.js). to: where it brings you
    const pad = (look, x, z, v, to, y = null) => { let l = 1e9, m = -1e9; for (let i = 0; i < 8; i++) { const e = top(x + Math.cos(i * TAU / 8) * 1.7, z + Math.sin(i * TAU / 8) * 1.7); l = Math.min(l, e); m = Math.max(m, e); } // lowest and highest ground round it
      const g = top(x, z), Y = y ?? (look === 'drumskin' ? Math.max(l + 0.42, Math.min(m + 0.14, l + 0.85), g + 0.08) : look === 'shroom_l' ? g + 1.5 : g + 0.3), o = { bounce: v }, q = look === 'awning' ? K.cyl(x, Y, z, 1.5, { look: 'none', h: 0.3, ...o }) : put(look, x, Y, z, o); C.pads.push({ id: q.id, look, area, x, y: Y, z, v, to }); };

    area = 'camp'; branch(-12.4, 6.2, -1.4);
    for (const c of [[3.8, 9.4, -0.6], [-10.9, -12.4, 0.7, 2.66], [13.9, -11.2, -0.8], [-12.4, -1.4, 1.2, 6.3]]) cat(...c);
    pad('drumskin', -8.2, -6.4, 14, [-12.4, 6.2, -1.4]);

    area = 'meadow'; high(29, 4.7, 16.4, 2.5); high(10.5, -4, 55.6, 4.8, 5); /* under the long bridge */ const moonTop = top(4, -36.4) - 0.05 + 5.85 * 1.35;
    for (const c of [[6.6, 28.6, -0.4], [-5.4, -38.2, 2.4], [0, -36.4, 0, moonTop], [-38.9, 4.2, 1.4], [7.6, 56.6, 1, -4], [39.4, 5.4, -1.2], [0.6, 59.6, 3], [-19.6, -31.8, 0.6], [30.2, 17.4, -0.8]]) cat(...c);
    chest(28.4, 15.8); pad('drumskin', 6.6, -30.8, 15, [3.9, 5.8, -36.4]); pad('lily', 21.4, 17.4, 14, [29, 4.7, 16.4], -0.14); put('raft', 14.3, -1.7, 55.6); // and a step to climb back on it

    area = 'grove'; high(-79.5, 2.8, 25.5, 2.6); branch(-61, 3.4, 23.2);
    for (const c of [[-53.4, 15.6, 1.2], [-56.2, 31.8, 0.4], [-61, 23.2, -0.8, 3.5], [-72.6, 27.2, 0.6], [-84.6, 17.4, 1.6], [-75, 28.6, 2.6], [-43.4, -41.4, 0.4], [-56.8, -34.6, 0.8], [-80.4, 24.2, 0.9]]) cat(...c);
    chest(-79.6, 26.2); pad('shroom_l', -65.4, 23.2, 14.5, [-61, 3.4, 23.2]); pad('shroom_l', -74, 18.4, 14.5, [-79.5, 2.8, 25.5]);

    area = 'falls';
    for (const c of [[3.6, -55.6, -0.3], [-5.4, -75.9, 0.2, -0.98], [36.4, -85, -0.6, 26], [-29.4, -70.2, 0.5], [-31.4, -82.2, 0.7], [0.6, -95.6, -0.2], [39.6, -37.4, -0.6], [-48.8, -56.4, 1], [15.8, -77, -0.7]]) cat(...c);
    chest(-7.4, -95.4); pad('lily', -3.2, -68.6, 15, [-0.6, 5.2, -76], -0.68);

    area = 'ember'; high(71.6, 12.2, 60.4, 2.8);
    for (const c of [[51.4, 26.4, -0.5], [76.9, 17.4, 1.2], [63, 37.6, -0.6, top(63, 37.6) + 1.85], [71, 42, PI, top(71, 42) + 2.35], [54.2, 42.4, 0.6], [88.4, 51.6, -0.6], [59.6, 16.4, 0.9], [70.2, 61, 0.4]]) cat(...c);
    chest(72, 61.2); pad('drumskin', 70.4, 49.2, 15, [71.6, 12.2, 60.4]);

    area = 'crags'; high(46, 22.5, -90, 5.6, 8); // the tea terrace, where the wind of the lowest isle brings you
    { const y = 22.5; C.tea = { x: 47.7, y, z: -92.2, yaw: 0.35 }; decor('t_teatable', 45.9, y, -92.9, 0.2); body(45.9, y + 0.42, -92.9, 0.5, 0.42); decor('t_lanterntree', 42.6, y - 0.05, -92.3, 0.6, 1.25); body(42.6, y + 2.6, -92.3, 0.4, 2.6);
      tree('tree_gold', 49.9, -92.6, 0.8); decor('lantern_stone', 43.2, y, -87.4, 0.8, 0.85); body(43.2, y + 1.6, -87.4, 0.3, 1.6); grow('flowers', [[44.2, -94], [49.8, -90.4], [47.6, -94.4]]); }
    for (const c of [[54.2, -15.6, 0.4], [81.4, -41.8, -1], [60.4, -89.2, 0.5], [60.6, -68.2, 0.8], [29.8, -67.4, 0.9], [56.6, -58.4, 0.3], [69.6, -72.2, 0.7, 29], [74.6, -58.9, 0.4, 14.6]]) cat(...c);
    chest(73.6, -83); chest(48.9, -66.6, 0, 24); pad('drumskin', 69.6, -51.6, 14.5, [75.6, 14.6, -57.6]);

    area = 'moon'; high(108, -6.8, -105, 2.8);
    for (const c of [[91.6, -99.4, 0.5], [94.2, -102.4, 0.6, -12.1], [87, -109.8, 0.4], [105, -103, -0.6, top(105, -103) + 2.9], [97.6, -107.4, 0.1], [109, -95, -1], [84.4, -104.6, 1], [106.8, -106.2, -0.4]]) cat(...c);
    chest(108.6, -105.8); pad('lily', 102.2, -101.6, 14, [108, -6.8, -105]);

    area = 'resto'; const site = (x, z) => [AT.x + x, AT.z + z], ROOF = AT.y + CEIL + 0.25;
    for (const [x, z, yaw, y] of [[11.4, -20.4, 0.4], [-14.4, 21.8, 1], [RIDGE[0], 0.4, 1.57, AT.y + RIDGE[1]], [-40.4, 7.6, 0.8], [-4.2, 14, -0.6]]) cat(...site(x, z), yaw, y ?? AT.y);
    chest(...site(-1.7, -10.2), PI / 2, ROOF); pad('awning', ...site(5.6, 8.4), 14, [AT.x - 1.4, ROOF, AT.z + 8.4], AT.y + 0.75);
  }

  // ========================================================== trials: in every zone a board with rocks to push and a road of jumps to a flag
  // Made after everything above, in the free sky beside the edges. What they ask and give stands in echo/rules/trials.js; echo/trials.js plays them.
  C.trials = [];
  { const rule = (kind, area) => TRIALS.find(q => q.id === `${kind}_${area}`), CELL = 1.7;
    const deck = (x, z, y, turned, l = 2.5) => { const s = K.box(x, y + 0.07, z, turned ? 2 : l, turned ? l : 2, { look: 'deck', h: 0.35, yaw: turned ? PI / 2 : 0 }); s.lhx = l; s.lhz = 2; }; /* lhx, lhz: before it is turned, that is how it is drawn */ // over the seam between two islands
    // (x, z): the middle; the outer row of the drawing is a low rim of half a square. dx, dz: the deck that ties it to its zone
    const board = (key, x, y, z, dx, dz, turned, l) => {
      area = key; const q = rule('push', key), w = q.rows[0].length, h = q.rows.length, a = (w - 1) * CELL / 2, b = (h - 1) * CELL / 2, r = 2.6;
      isle(y, [[x, z, Math.min(a, b) + 0.6], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [x + i * (a - r + 1.5), z + j * (b - r + 1.5), r])], [], { h: 3.4, flat: true, quiet: true, ragged: 0.25 }); deck(dx, dz, y, turned, l);
      block(x, y + 0.08, z, a, b, 0.3); const at = (i, j) => [x + (i - (w - 1) / 2) * CELL, z + (j - (h - 1) / 2) * CELL];
      q.rows.forEach((l, j) => [...l].forEach((c, i) => { if (c === '#' && i && j && i < w - 1 && j < h - 1) { const [u, v] = at(i, j); block(u, y + 0.86, v, CELL / 2 - 0.06, CELL / 2 - 0.06, 0.8); } }));
      C.trials.push({ ...q, x, y: y + 0.08, z, w, h, cell: CELL, hx: a, hz: b, door: { x: dx, z: dz }, far: area === 'grove' }); // far: trees stand on the land side, so there you look at the board from the sky
    };
    // A loop round (x, z): from the start, a small island at the edge of the zone, along the list to the flag beside it. The gaps come out of what is left over.
    // list: [model, height above the start, how wide its gap is against the others, metres outwards, options]; `gate`: here hangs a lantern you have to pass
    const run = (key, x, y, z, a, b, from, way, far, dx, dz, turned, list) => {
      area = key; const q = rule('run', key), N = 720, on = k => [x + Math.cos(k) * a, z + Math.sin(k) * b], l = [0]; for (let i = 1; i <= N; i++) { const [p1, q1] = on(from + way * TAU * (i - 1) / N), [p2, q2] = on(from + way * TAU * i / N); l.push(l[i - 1] + Math.hypot(p2 - p1, q2 - q1)); }
      const turn = s => { let i = 1; while (i < N && l[i] < s) i++; return from + way * TAU * (i - 1 + (s - l[i - 1]) / (l[i] - l[i - 1])) / N; }, S = 3, F = 2.4, whole = l[N] - far;
      const [sx, sz] = on(from), [fx, fz] = on(turn(whole)); isle(y, [[sx, sz, S], [(sx + dx) / 2, (sz + dz) / 2, 2.4]], [], { h: 3, flat: true, quiet: true, ragged: 0.2 }); deck(dx, dz, y, turned);
      const last = list[list.length - 1], fy = y + last[1]; isle(fy, [[fx, fz, F]], [], { h: 2.8, flat: true, quiet: true, ragged: 0.15 });
      const half = (n, k) => { const s = SIZE[n], tx = Math.abs(Math.sin(k) * a), tz = Math.abs(Math.cos(k) * b), m = Math.hypot(tx, tz); return s.length < 3 ? s[0] : Math.min(s[0] * m / Math.max(tx, 0.01), s[1] * m / Math.max(tz, 0.01), Math.hypot(s[0], s[1])); };
      const road = list.slice(0, -1); let gap = 1, at = []; for (let n = 0; n < 12; n++) { let s = S; at = road.map(([m, , g]) => { s += g * gap; let r = half(m, turn(s + 1.6)); const c = s + r; r = half(m, turn(c)); s += r * 2; return c; }); s += last[2] * gap + F; gap += (whole - s) / list.reduce((v, e) => v + e[2], 0); } // the last few times only the corners still move
      const pts = road.map(([m, up, , out, o = {}], i) => { const k = turn(at[i]), nx = Math.cos(k) * b, nz = Math.sin(k) * a, n = Math.hypot(nx, nz), X = x + Math.cos(k) * a + nx / n * out, Z = z + Math.sin(k) * b + nz / n * out, { gate, wind: air, ...rest } = o; put(m, X, y + up, Z, { yaw: SIZE[m].length < 3 ? k * 3 : 0, ...rest }); if (air) wind(X, Z, 1.5, y + up, y + up + air, 'steam', 9); return { x: X, y: y + up, z: Z, gate: !!gate, bounce: rest.bounce || 0, wind: air || 0 }; });
      const yaw = Math.atan2(pts[0].x - sx, pts[0].z - sz), side = (r, k) => [sx + Math.sin(yaw + k) * r, sz + Math.cos(yaw + k) * r]; { const [u, v] = [1.9, -1.9].map(k => side(2, k)).sort((e, g) => Math.hypot(g[0] - dx, g[1] - dz) - Math.hypot(e[0] - dx, e[1] - dz))[0]; decor('gong', u, y, v, yaw + PI / 2, 0.8); body(u, y + 1.7, v, 0.5, 1.7); }
      { const u = fx + (fx - x) * 0.09, v = fz + (fz - z) * 0.09; decor('banner', u, fy, v, Math.atan2(sx - fx, sz - fz)); body(u, fy + 3, v, 0.16, 3); }
      C.trials.push({ ...q, x: sx, y, z: sz, start: { x: sx, y, z: sz, yaw, r: S }, flag: { x: fx, y: fy, z: fz, r: F }, gates: pts.filter(e => e.gate).map(e => ({ x: e.x, y: e.y, z: e.z })), pts, gap });
    };
    const G = { gate: true };

    board('meadow', 30, 0, 45.9, 30, 39.3, true); board('grove', -69, -2.4, 50.4, -66.6, 43, true); board('falls', -21, -0.6, -45.4, -17.5, -53.2, true);
    board('ember', 43.6, 0.6, 50.6, 47.8, 41.2, true, 3.1); board('crags', 54.6, 2.4, 0.4, 54.8, -8.2, true); board('moon', 120.4, -12, -95.6, 112.2, -94.4);

    run('meadow', -38, 0, 52, 11, 8.5, -0.75, 1, 6.6, -28.4, 37.9, true, [
      ['slab', 0.3, 0.9, 0], ['lily', 0.5, 1, 0.8], ['slab_l', 0.9, 1, 0, G], ['raft', 1.3, 1, -0.8], ['drumskin', 1.2, 0.9, 0, { bounce: 12.5 }], ['slab_l', 3.4, 0.9, 0, G],
      ['raft', 3, 1.1, 0.8], ['lily', 2.4, 1.1, 0, G], ['slab', 1.8, 1.1, -0.8], ['raft', 1.2, 1.1, 0], ['', 0.6, 1]]);
    run('grove', -76, -2.4, -33.5, 11.5, 10, 0.85, 1, 6.6, -67.6, -20.6, true, [
      ['drum', -0.1, 1, 0, G], ['shroom_l', 0.4, 0.9, 0.6, { bounce: 11.5 }], ['ledge', 2.2, 1, 0], ['deck', 2.8, 1, 0, G], ['shroom_l', 2.4, 0.9, -0.6, { bounce: 12.5 }], ['drum', 4.8, 1, 0, G],
      ['ledge', 4.2, 1.1, 0.9], ['ledge', 3.4, 1.1, -0.9], ['drum', 2.4, 1.1, 0, G], ['lily', 1.4, 1.1, 0.8], ['', 0.7, 1]]);
    run('falls', -64, 0, -76, 12.5, 11, 0.8, -1, 6.6, -50.6, -61.8, false, [
      ['lily', 0.2, 1, 0], ['lily', 0.6, 1, 0.9], ['raft', 1.1, 1, 0, G], ['lily', 1.4, 1, -0.9], ['vent', 1, 0.8, 0, { wind: 7 }], ['drum', 6, 1.1, 0, G], ['raft', 5.2, 1.4, 0.8],
      ['lily', 4.2, 1.3, 0, G], ['lily', 3.2, 1.2, -0.8], ['raft', 2.2, 1.2, 0, G], ['lily', 1.4, 1, 0.8], ['', 0.6, 1]]);
    run('ember', 94, 0.6, 20, 10, 13, 2.95, -1, 6.6, 81.2, 19.6, false, [
      ['slab_l', 0.4, 0.8, 0], ['jar_big', 1.3, 0.9, 0], ['jar_big', 2.3, 1, 0.6], ['deck', 2.8, 1.1, 0, G], ['vent', 2.6, 0.9, 0, { wind: 6 }], ['slab_l', 7, 1.2, 0, G], ['jar_big', 6.4, 1.2, 0.8],
      ['jar_big', 5.6, 1.1, -0.6], ['deck', 4.6, 1.2, 0, G], ['jar_big', 3.2, 1, 0], ['slab_l', 1.8, 1, 0, G], ['', 0.7, 0.8]]);
    run('crags', 87.5, 2.4, -14, 11.5, 11.5, 3.05, 1, 6.6, 73.9, -13, false, [
      ['ledge', 0.6, 0.6, 0], ['gem_step', 1.7, 0.9, 0.7], ['gem_step', 2.8, 0.9, -0.7], ['slab_l', 3.6, 0.9, 0, G], ['drumskin', 3.6, 0.8, 0, { bounce: 13.5 }], ['ledge', 6.4, 0.8, 0, G], ['gem_step', 7.2, 1.1, 0.8],
      ['gem_step', 6.4, 1.2, -0.8], ['slab_l', 5.2, 1.2, 0, G], ['gem_step', 3.9, 1.2, 0.6], ['ledge', 2.2, 1.1, 0, G], ['', 0.8, 0.8]]);
    run('moon', 67.5, -12, -113.5, 9.5, 11, 0.45, -1, 6.6, 82, -107.4, false, [
      ['inkstone', 0.6, 0.6, 0], ['gem_step', 1.7, 0.9, 0.8], ['inkstone', 2.6, 0.9, 0, G], ['shroom_l', 2.4, 0.8, 0, { bounce: 13.5 }], ['inkstone', 5.4, 0.8, 0, G],
      ['gem_step', 6.4, 1.1, 0.9], ['gem_step', 5.6, 1.2, -0.9], ['inkstone', 4.6, 1.3, 0, G], ['gem_step', 3.4, 1.2, 0], ['inkstone', 2.2, 1.1, 0.6, G], ['', 0.8, 0.9]]);
  }
  // ------ (end of the trials)






  // ========================================================== the six temples of the home zones, each a short walk beside the road
  // Only added, nothing moved. Who stands there and what they say: echo/rules/temples.js; the houses and the people: echo/temples.js.
  // yaw: where the open front looks. stands: the easy one, the hard one (on the floor, in the doorway), the rare one. ring: open grass where you play.
  C.temples = [];
  { const temple = (id, x, z, yaw, w, d, posts, ring, stands = [[-1.75, 3.45], [0, 1.35], [1.75, 3.45]]) => { const y = top(x, z), s = Math.sin(yaw), c = Math.cos(yaw), at = (a, b, up = 0) => { const X = x + a * c + b * s, Z = z - a * s + b * c; return { x: X, z: Z, y: up ? y + up : top(X, Z), yaw }; };
      if (d) block(x, y + 0.3, z, Math.abs(s) > 0.7 ? d : w, Math.abs(s) > 0.7 ? w : d, 0.5); else body(x, y + 0.3, z, w, 0.5); for (const [a, b, r = 0.16] of posts) { const q = at(a, b); body(q.x, y + 2.7, q.z, r, 2.5); }
      const [e, h, q] = stands.map((k, i) => at(k[0], k[1], i === 1 ? 0.3 : 0)); body(e.x, e.y + 1.6, e.z, 0.24, 1.6); body(h.x, h.y + 1.6, h.z, 0.24, 1.6); C.temples.push({ id, area: id, x, y, z, yaw, stands: [e, h, q], ring: at(...ring) }); };
    const four = (a, b, more = []) => [[-a, b], [a, b], [-a, -b], [a, -b], ...more], round = (r, n, ph) => Array.from({ length: n }, (_, i) => [Math.sin(ph + i * TAU / n) * r, Math.cos(ph + i * TAU / n) * r]), N = PI, W = -PI / 2;
    temple('meadow', -20, 10, N, 2.5, 2.1, four(1.95, 1.55, [[0, -0.35, 0.55]]), [0, 7.2]);
    temple('grove', -63, 18, N, 2.45, 0, round(1.95, 6, TAU / 12), [0, 6.4]);
    temple('falls', -1, -79, PI / 4, 2.4, 0, [...round(1.92, 8, TAU / 16), [0, 0, 0.6]], [0, 6.8]);
    temple('ember', 68.5, 55.5, -PI * 0.75, 2.6, 0, [...round(2.3, 14, TAU / 28).filter(q => q[1] < 1.8), [0, 0, 0.7]], [0, 5]);
    temple('crags', 74, 4, W, 2.15, 2.15, four(1.62, 1.62), [0, 5.8]);
    area = 'moon'; isle(-12, [[86.4, -115.4, 5.5]], [], { h: 3, flat: true, quiet: true, ragged: 0.2 }); temple('moon', 85.4, -117, 0.56, 2.4, 0, [...round(1.95, 8, TAU / 16), [0, 0, 0.7]], [0, 6]); }

  // ========================================================== the shell shore: the home of a visitor (echo/rules/habitat.js, echo/habitat.js)
  // Only added, nothing moved. A little lower than the meadow, at its quiet south-west coast. A spring runs down to it and off the edge;
  // the hollow beside the stream is dry until somebody helps. C.shore: sand and pebbles like at the water, without the water.
  { area = 'meadow'; const run = [[-13.7, 39.6], [-14.7, 40.3], [-15.6, 41.2], [-16.2, 42.4], [-16.4, 43.8], [-16.3, 45.2], [-16.1, 46.6]];
    isle(-0.35, [[-20.4, 40.2, 5.2], [-16.8, 43, 3.9], [-20.8, 35, 3.2], [-14.6, 39.8, 2.7]], [[-20.8, 41.4, 3.1, -0.66], [-18.2, 41.8, 1.1, -0.16], [-17.4, 41.9, 1, -0.14], ...run.map(([x, z]) => [x, z, 1.5, -0.24])], { h: 5, ragged: 0.35 });
    pool(-0.5, ...run.map(([x, z]) => [x, z, 0.8])); falls(-12.5, 1.3, 39.6, 1, 1.82, -PI / 2); falls(-16.1, -0.52, 47.1, 1.1, 11, 0);
    C.shore = [{ x: -20.8, y: -0.62, z: 41.4, blobs: [[0, 0, 2.35], [2, 0.3, 0.6], [3, 0.5, 0.45]] }, { x: -4, y: 0.03, z: 16.5, blobs: wetSpots([[-4, 16.5], [-9.6, 20.6], [-15.8, 25.4], [-16.8, 30.2], [-18.6, 32.6]], 1.75, 0.4) }]; // ... and small damp spots in the grass, from the camp to here: something walked there with wet feet
    function wetSpots(l, every, r) { const out = []; let left = 0, n = 0; for (let k = 0; k + 1 < l.length; k++) { const dx = l[k + 1][0] - l[k][0], dz = l[k + 1][1] - l[k][1], d = Math.sqrt(dx * dx + dz * dz); for (; left < d; left += every, n++) out.push([l[k][0] + dx * left / d - l[0][0], l[k][1] + dz * left / d - l[0][1], r * (n % 3 ? 0.85 : 1.1)]); left -= d; } return out; }
    rock('rock_b', -13.1, 37.9, 0.7, 0.6, -0.45); rock('rock_c', -13.2, 41.3, 0.8, 2, -0.45); rock('rock_c', -25, 39.4, 0.9, 1); rock('rock_a', -23.9, 44.2, 0.55, 2.2);
    grow('reeds', [[-14.9, 38.6, 0.9], [-17.9, 44.6, 0.8], [-24.4, 42.6, 0.9], [-23.7, 37.3, 0.7]]); grow('bush', [[-23.4, 35.4, 0.7], [-14.6, 44.6, 0.6]]); }

  // ========================================================== things to discover (docs/echo-isles/DISCOVER.md)
  // Only added, nothing moved. The home isles are full, so the large ones stand on small isles of their own, in the open sky beside the edge: you see them from the road, and a step or two brings you there.
  { area = 'grove'; isle(-2.6, [[-100, 5.6, 8.4]], [], { h: 6 }); put('lily', -89.2, -2.4, 10.4); lay(K, C, 'tree', { id: 'is_tree', x: -100, y: -2.6, z: 5.6, yaw: 1.3, size: .95, level: 6 });
    area = 'falls'; isle(4.4, [[-38.4, -97.4, 9.8]], [], { h: 7 }); put('raft', -31.5, 4.9, -86.6); lay(K, C, 'wreck', { id: 'is_ship', x: -38.4, y: 4.4, z: -97.4, yaw: .9, size: .9, level: 9 });
    area = 'ember'; isle(3, [[56.6, 61.4, 6.6]], [], { h: 5 }); lay(K, C, 'spring', { id: 'is_spring', x: 56.6, y: 3, z: 61.4, yaw: 2.9, hue: 'sand' });
    area = 'meadow'; isle(-.4, [[34.4, 71, 12]], [], { h: 8 }); put('slab_l', 20.4, .2, 70); lay(K, C, 'cave', { id: 'is_cave', x: 34.4, y: -.4, z: 71, yaw: -1.2, size: .95, level: 3 });
    isle(.1, [[-44.4, -7, 8.8]], [], { h: 6 }); put('slab_l', -34.4, .1, -5.4); lay(K, C, 'park', { id: 'is_park', x: -44.4, y: .1, z: -7, yaw: PI / 2 - .1 }); // the stone tables
    lay(K, C, 'nest', { id: 'is_nest', x: .5, y: top(.5, 44.6), z: 44.6, yaw: 3.0 }); lay(K, C, 'bench', { id: 'is_bench', x: 46.4, y: 22.5, z: -88.4, yaw: .5 }); lay(K, C, 'harp', { id: 'is_harp', x: -2.6, y: 10.8, z: -91.6, yaw: .3, size: .8 }); }

  // ---------------------------------------------------------- close the world
  C.areas = AREAS.map(([key, mood]) => { const l = discs.filter(d => d[0] === key), r = Math.max(...l.map(d => d[3])), [, x, z] = l.find(d => d[3] === r); return { key, x, z, r: Math.max(...l.map(d => Math.hypot(d[1] - x, d[2] - z) + d[3])), y: top(x, z), mood, name: 'area_' + key }; });
  Object.assign(C.areas.find(a => a.key === 'resto'), { view: { lx: AT.x - 3, ly: AT.y + 4, lz: AT.z } }); // the film looks at the front
  const areaOf = Object.fromEntries(C.areas.map(a => [a.key, a]));
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -30, wide: 200, zones: [] });
  hideFood(C, 'isles'); // FOOD
  const near = discs.filter(d => d[0] !== 'camp').map(d => ({ x: d[1], z: d[2], r: d[3], a: areaOf[d[0]] })); // every blade of grass asks this
  C.areaAt = (x, z) => { if (A.sd(x, z) < 1) return areaOf.camp; let best = areaOf.meadow, v = 1e9; for (let i = 0; i < near.length; i++) { const d = near[i], e = Math.sqrt((x - d.x) * (x - d.x) + (z - d.z) * (z - d.z)) - d.r; if (e < v) { v = e; best = d.a; } } return best; };
  C.zones = C.areas; C.zoneAt = (x, z) => C.areas.indexOf(C.areaAt(x, z));
  return C;
}
