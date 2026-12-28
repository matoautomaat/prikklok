// WOLKENTUIN, the lands: Bellwater Reach. A wharf, a marsh, a bridge, a maple grove, a high shelf in the mist and a split bell tower with the stag
// Bellhart before it. This file is the plan and what you stand on; echo/bellwater.js draws it from the same numbers and brings it to life.
// x east, z south (the wharf), y up. The road: wharf, marsh, bridge, grove, shelf, twin bells. Every step of it can be walked; whoever has the
// chime rung gets a lift straight up, and from the tower there are two quick ways home: a rail down its back, and over the roofs with the umbrella.
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone and on the server
import { createKit } from '../kit.js';
import { turtle, lawn } from './turtle.js';
import { harbour } from './harbour.js';
import { MID, TOPR, TOPY, TEXTS as SPIRE, raise, spire } from './bellspire.js'; // the climbing rock beside the harbour
import { GIANT } from '../echo/rules/giants.js';

const { PI, hypot, atan2, sqrt } = Math;
export const WORLD = 1, PACK = false, PIECES = {}; // no pack of its own: echo/bellwater/build.js makes its few shapes, the trees are the ones everybody has
export const SHELF = 11, BELLS = 6; // how high the shelf lies, and the ground of the stag
// The road as you walk it: [x, z]. The heights come from what lies under it.
export const ROAD = [[0, 40], [-2, 31], [-14, 24], [-28, 26], [-41, 21], [-46, 13], [-55, 6], [-54, -5], [-43, -9], [-30, -6], [-19, 2], [-8, 5], [4, 5], [16, 5], [29, 11], [42, 16], [54, 11], [59, 2], [55.6, -4], [55.4, -28.6], [46, -31], [38, -38], [28, -36], [19, -31.2], [-3.5, -31], [-12, -29]];
export const OUTER = [[17, 4], [25, -5], [38, -9], [49, -5.5], [55.4, -2.6]]; // past the grove, for who wants no trouble there
export const POOL = { x: -42, z: 4, r: 7.5, y: -.42 }, GROVE = { x: 45, z: 14, r: 11 }, TOWER = { x: -21, z: -43, y: BELLS, h: 21, gap: 1.5 };
export const STAG = { x: -22, y: BELLS, z: -27, r: 19, home: 20 }, STAND = { x: -9.5, y: BELLS, z: -26.5 };
export const TOAD = { x: -37, z: 1.5 };
export const BOAR = { x: 43.5, z: 8.6 }, ROOTS = [[37.4, 10.6, 1.2], [50, 9.4, 1.2], [46.8, 1.4, 1.25], [38.6, 1.8, 1.15], [46.4, 20.4, 1.25], [36.4, 19.4, 1.15]]; // x, z, half as wide as they are: what it runs its tusks into; .52 high: more than a step (.42) stops a run, more than .57 is no floor any more for combat/profile_ground.js, and it hides nobody
export const BASIN = { x: -22, z: -31.7, r: 2.1 };
export const RIVER = [[13, -17], [8.5, -10], [5, -2], [4, 6], [7, 13], [13, 19], [21, 25], [30, 31], [38, 38]];
export const BRIDGE = { x: 4, z: 5, hx: 10, w: 2.1, y: 1.3 };
export const LIFT = { x: -9, z: -4.5, r: 1.7, chime: [-8.5, -17] }, HOIST = { x: -13, z: -40.5, r: 1.5 }; // the lift you open with the chime; the draught that always blows up beside the tower
export const TOP = TOWER.y + TOWER.h; // the floor under the bells of the tower
export const RAIL = { x: -42, z0: 9, z1: -46, y0: 1.7, y1: TOP - 1.2 }; // 55 m, at 11 m a second
export const ROOFS = [[-8, -46, 24.6], [4.4, -39.5, 21.8], [10.5, -26.5, 18.8], [13.4, -12.4, 15.8], [19.5, .6, 12.8], [16.2, 14.6, 9.6], [8, 27, 6.4]]; // the way home over the roofs: never more than 11 m of air between two edges
export const ROOF = 2.7; // half of one roof
export const LAMPS = [[2.6, 36], [-5, 27.4], [-31, 22.8], [-49, 17], [-58, -2], [-27, -8.6], [-11, 8], [17, 8], [33, 15.6], [57, 13.4], [62.4, -5], [47.6, -26.4], [24, -38.6], [-5.6, -35.4], [-6.4, -17.4]];
export const TRACKS = [[-9, 27.5], [-11, 26.2], [-13.4, 25.6], [-15.6, 24.2], [-18, 24.6]]; // the first hoofprints: in the first bend, as long as your arm
export const FURROWS = [[36, 8, 50, 20], [34, 14, 48, 25], [41, 5, 55, 16]];
const TREES = [ // name, x, z, size, turn
  ['tree_round', 10, 41, 1.2, 0], ['tree_maple', -9, 37, 1.1, 1], ['tree_round', -20, 37, 1.3, 2], ['tree_gold', -34, 32, 1.15, 3], ['tree_round', -6, 19, 1.1, 4], ['tree_maple', -25, 18, 1.2, 5],
  ['tree_round', -62, 14, 1.2, 1], ['tree_round', -63, -8, 1.25, 2], ['tree_gold', -50, -15, 1.1, 3], ['tree_round', -36, 13.4, 1, 4],
  ['tree_maple', 35, 5, 1.35, 0], ['tree_maple', 41, 22.6, 1.45, 1], ['tree_gold', 50, 22, 1.4, 2], ['tree_maple', 48, 5.6, 1.3, 3], ['tree_maple', 60, 19, 1.3, 4], ['tree_gold', 33, 21, 1.3, 5], ['tree_maple', 66, 8, 1.2, 0], ['tree_gold', 29, 1.6, 1.15, 1],
  ['tree_maple', 24, 40, 1.2, 2], ['tree_round', 45, 31, 1.2, 3], ['tree_round', 39, -17, 1.15, 4], ['tree_gold', 26, -14, 1.1, 5],
];
const HIGH = [['tree_gold', 39.5, -29.5, .95, 0], ['tree_maple', 50.5, -35.8, 1, 2], ['tree_round', 30.5, -42.6, .95, 4]], RIM = [['tree_maple', -36.5, -20.5, 1, 1], ['tree_gold', -37.4, -34, 1.05, 3], ['tree_maple', -28, -11.8, .95, 5]];

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 41 + (.5 - level) / 7919, level }), { C } = K, none = { look: 'none' };
  Object.assign(C, { seed: WORLD, open: true, live: ['./echo/bellwater.js', 'createBellwater'], wishes: true, texts: TEXTS, homes: [], finds: [], stones: [], perches: [], spots: [], wonders: [], trails: [], guards: [], cats: [], treasures: [] });
  // ---- the ground: the lawn with a river bed and a pool in it, and on top of it the shelf and the ground of the stag
  const g = K.land({ x: 0, y: 0, z: 0, blobs: lawn(1), h: 7, ragged: .5, hills: [[POOL.x, POOL.z, POOL.r + 3.4, -.95], ...RIVER.map(([x, z]) => [x, z, 6.2, -1.05]), [-27, 42, 9, 1.1], [58, 25, 9, 1.4], [30, -8, 5, .6]] }); g.area = 'bw_wharf';
  const shelf = K.land({ x: 36, y: SHELF, z: -34, blobs: [[0, -1, 11], [13, 2, 8.5], [-11, 0, 8.4], [5, -4, 8]], h: 12, ragged: .3 }); shelf.area = 'bw_shelf';
  const bells = K.land({ x: STAG.x, y: BELLS, z: STAG.z, blobs: [[0, 0, 18.6], [1, -13, 9], [11, 3, 9.5]], h: 7, ragged: .25 }); bells.area = 'bw_bells';
  const at = (x, z) => (bells.sd(x, z) < 0 ? BELLS : shelf.sd(x, z) < 0 ? SHELF : g.top(x, z));
  C.ground = (x, z) => (hypot(x - MID.x, z - MID.z) < TOPR ? TOPY : at(x, z)); // SPIRE: its terrace
  K.water(POOL.x, POOL.y, POOL.z, [[0, 0, POOL.r], [-4, 3, 5], [4.5, -2.5, 5]]);
  K.water(0, -.5, 0, RIVER.map(([x, z]) => [x, z, 3.5]));
  K.water(BASIN.x, BELLS + .05, BASIN.z, [[0, 0, BASIN.r]]);
  K.path(2.8, ...ROAD.slice(0, 12)); K.path(2.8, ...ROAD.slice(13, 19)); K.path(1.7, ...OUTER); K.path(1.5, [-46, 13], [-42, 5], [-38, -2], [-31, -6]);
  // a slope from one place to another, whichever way it goes: a: [x, z, y] its foot, b: its head
  const slope = (a, b, w, o = {}) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), s = K.ramp((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.abs(dx) * .5 + Math.abs(dz / l) * w), (Math.abs(dz) * .5 + Math.abs(dx / l) * w), a[2], b[2], { ...none, h: .5, name: 'slope', ...o }); s.lhx = w; s.lhz = l / 2; s.ux = dx / l; s.uz = dz / l; return s; };
  C.slopes = { shelf: slope([55.5, -5.2, 0], [55.5, -27, SHELF], 2.3), bells: slope([-4.5, -31, BELLS], [17, -31, SHELF], 2.3) };
  // ---- the bridge: up, level, down
  { const B = BRIDGE; slope([B.x - B.hx, B.z, 0], [B.x - 5, B.z, B.y], B.w); K.box(B.x, B.y, B.z, 5.05, B.w, { ...none, h: .4, name: 'bridge' }); slope([B.x + B.hx, B.z, 0], [B.x + 5, B.z, B.y], B.w);
    for (const s of [-1, 1]) K.box(B.x, B.y + .85, B.z + s * (B.w + .1), 5, .1, { ...none, h: .9, name: 'rail' }); }
  // ---- the split bell tower: two halves with the sky between them, a floor under the bells, and what you need to get down again
  { const T = TOWER; for (const s of [-1, 1]) K.box(T.x + s * (T.gap + 1.6), T.y + T.h - .4, T.z, 1.6, 2.6, { ...none, h: T.h - .4, wall: true, name: 'tower' });
    K.box(T.x, TOP, T.z, 6.4, 3.4, { ...none, h: .5, name: 'floor' });
    K.box(-34.6, TOP - .2, -46, 7.8, 1.1, { ...none, h: .3, name: 'floor' }); K.box(RAIL.x, TOP - .2, -47.4, 1.5, 1.5, { ...none, h: .3, name: 'floor' }); // along the back, to where the rail begins
    K.lift(HOIST.x, HOIST.z, HOIST.r, BELLS, TOP + 1.6, { v: 9 }).on = () => !C.still; } // it stands on the ground of the stag: in a fight nothing blows
  K.rail(RAIL.x, RAIL.z0, RAIL.z1, RAIL.y0, RAIL.y1, none);
  for (const [x, z, y] of ROOFS) { K.box(x, y, z, ROOF, ROOF, { ...none, h: .5, name: 'roof' }); const f = Math.max(-1.2, at(x, z)); K.cyl(x, y - .5, z, .38, { ...none, h: y - .5 - f, name: 'post' }); }
  // the lift that the chime opens: nothing blows there until then (echo/bellwater.js sets C.risen)
  C.risen = C.still = false; { const l = K.lift(LIFT.x, LIFT.z, LIFT.r, 0, BELLS + 3.4, { v: 8 }); l.on = () => C.risen && !C.still; C.shortcut = l; }
  // ---- what stands in the way
  const post = (x, z, r, h, name) => K.cyl(x, at(x, z) + h, z, r, { ...none, h: h + .4, name });
  for (const [name, x, z, s, a] of [...TREES, ...HIGH, ...RIM]) { K.decor(name, x, at(x, z) - .05, z, a, s); post(x, z, .36 * s, 3, 'tree'); }
  for (const [x, z] of LAMPS) K.lantern(x, at(x, z), z, { yaw: 0, lit: true });
  for (const [n, x, z, s, a] of [['rock_a', -57, 13, 1, 0], ['rock_b', 63, 23, 1.2, 1], ['rock_c', 22, -8, 1.1, 2], ['rock_a', -30, -14, 1.2, 3], ['rock_b', 12, 24, .9, 4]]) { K.decor(n, x, at(x, z) - .1, z, a, s); post(x, z, .9 * s, .9, 'rock'); }
  for (const [x, z] of [[-17, 30], [-24, 22], [-6, 33], [6, 33], [21, 9], [-14, -1], [31, 26], [55, -1]]) K.decor('flowers', x, at(x, z), z, x, 1);
  for (const [x, z, hx, hz, h] of [[-7.5, 44.5, 1.1, 1.1, 1.2], [-9.6, 42.6, .8, .8, .9], [8.6, 45, 1.6, .8, .8]]) K.box(x, h, z, hx, hz, { ...none, h: h + .3, name: 'crate' });
  for (const [x, z, r] of ROOTS) post(x, z, r, .52, 'root');
  K.cyl(-6.6, 9, 48.5, .3, { ...none, h: 9.3, name: 'mast' });
  { const [x, z] = LIFT.chime; K.cyl(x, BELLS + 2, z, .3, { ...none, h: 2.2, name: 'chime' }); }

  K.path(2, [0, 41], [11, 42.4], [21.5, 43.6]); C.late = () => { if (C.late.done) return; C.late.done = true; raise(C); }; // SPIRE

  // ---- where you begin, and where you stand again after a fall
  C.start = { x: 0, y: 0, z: 40, yaw: PI }; C.jetty = { x: 0, y: 0, z: 50, yaw: 0 }; harbour(C, 'bellwater'); turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: 0 });
  for (const [x, z, y] of [[0, 40, 0], [-46, 14, 0], [-11, 5, 0], [30, 10, 0], [52, -31.5, SHELF], [STAND.x, STAND.z, BELLS]]) K.checkpoint({ x, y, z, hx: 3, hz: 3 });
  C.areas = [['bw_wharf', 0, 40, 0, 'meadow'], ['bw_marsh', -46, 3, 0, 'falls'], ['bw_bridge', 4, 5, 0, 'meadow'], ['bw_grove', 46, 12, 0, 'grove'], ['bw_shelf', 36, -34, SHELF, 'falls'], ['bw_bells', STAG.x, STAG.z, BELLS, 'meadow'], ['bw_spire', MID.x, MID.z, 4, 'crags']].map(([key, x, z, y, mood]) => ({ key, x, y, z, r: 24, mood, name: 'area_' + key }));
  C.areaAt = (x, z) => { let b = C.areas[0], d = 1e9; for (const a of C.areas) { const e = hypot(a.x - x, a.z - z); if (e < d) { d = e; b = a; } } return b; };
  C.trails.push({ from: 'bw_wharf', to: 'bw_bells', w: 2.8, pts: ROAD.map(([x, z]) => [x, at(x, z), z]) });
  C.trails.push({ from: 'bw_wharf', to: 'bw_spire', w: 2.8, pts: [[0, 0, 40], [12, 0, 38], [17, 0, 37], [20.5, 0, 37], [21.7, 0, 40], [21.7, 0, 43.4], [21.6, 1.6, 46.5], [21.5, 5.6, 54.5], [21.6, 4, 74]] }); // over the bridge to the foot of the rock; it comes straight at the bridge, so the light does not cut the corner beside it

  // ---- four small hunts beside the road, and a few things that lie there
  const home = (n, area, x, z, r, slots, kind) => C.homes.push({ id: 'bw_' + n, area, x, y: at(x, z), z, r, slots, kind });
  home('bend', 'meadow', -26, 31, 2.6, 2, 'grass'); home('reeds', 'falls', -54, -10, 2.6, 2, 'grass'); home('maple', 'grove', 61, 9, 2.8, 2, 'wood'); home('mist', 'crags', 33, -32, 2.6, 2, 'grass');
  // MONSTERS: more of them beside the road, in the grove, on the banks and on the shelf; none on the ground of the stag
  [['by', 'meadow', 2, 24, 2.6, 2, 'grass'], ['dune', 'meadow', -29, 46, 2.6, 2, 'grass'], ['weir', 'meadow', -22, 9, 2.8, 3, 'grass'], ['bank', 'meadow', 23, 30, 2.4, 2, 'grass'], ['marsh', 'falls', -46, 22, 2.4, 2, 'grass'], ['edge', 'falls', -70, -11, 2.6, 2, 'grass'], ['ford', 'falls', 17, -6, 2.6, 3, 'grass'], ['leaves', 'grove', 44, 28, 2.6, 2, 'wood'],
    ['row', 'grove', 60, 28, 2.6, 3, 'wood'], ['foot', 'ember', 44, -22, 2.6, 2, 'grass'], ['far', 'ember', 68, -18, 2.6, 2, 'grass'], ['under', 'ember', 31, -14, 2.6, 2, 'grass'], ['shelf', 'crags', 48, -38, 2.2, 2, 'grass'], ['north', 'crags', 2, -43, 2.6, 2, 'grass'], ['bush', 'grove', 44, 42, 2.6, 2, 'grass']].forEach(q => home(...q));
  const mine = C.finds.length; spire(K, C); const extra = C.finds.splice(mine); // SPIRE: before the seal
  for (const h of C.homes) { h.busy = 1; if (h.id === 'bw_mist' || h.id === 'bw_shelf') h.fierce = false; } // never empty, and always back (echo/rules/wilds.js); these two stand by the road up to the bells: they do not attack first
  [['dumpling', 10, 37], ['shard', -42, 3], ['crystal', -14, -4], ['dumpling', 52, 19], ['crystal', 47, -36], ['shard', -33, -38]].forEach(([kind, x, z], i) => C.finds.push({ id: 'bw_f' + (i + 1), area: 'camp', kind, x, y: at(x, z) + .05, z })); extra.forEach((f, i) => C.finds.push({ ...f, id: 'bw_f' + (7 + i) }));

  // ---- Bellhart. notice, begins: metres at which it lifts its head, and at which it comes (combat/lair.js)
  C.guards.push({ id: 'bellhart', giant: true, x: STAG.x, y: STAG.y, z: STAG.z, yaw: PI, stand: { ...STAND, yaw: atan2(STAG.x - STAND.x, STAG.z - STAND.z) }, r: STAG.r, name: ['Bellhart', '钟鹿'], team: [['bellhart', GIANT.bellhart.level]], notice: 10, begins: 6 });
  // ---- Pearl Croaker, at the east side of its pool: clear of the rail. The road goes round it: it only comes when you wade in
  { const { x, z } = TOAD, sx = x - 3, sz = z + 8.6; C.guards.push({ id: 'croaker', giant: true, x, y: at(x, z), z, yaw: 0, stand: { x: sx, y: at(sx, sz), z: sz, yaw: atan2(x - sx, z - sz) }, r: 15, name: ['Pearl Croaker', '珠蟾'], team: [['croaker', GIANT.croaker.level]], notice: 8, begins: 5.2 }); }
  // ---- Maple Plough, north of the road through the grove: who keeps to the road is left alone, and past the grove goes the outer road
  { const { x, z } = BOAR, sx = x - 4.6, sz = z + 6.6; C.guards.push({ id: 'plough', giant: true, x, y: at(x, z), z, yaw: 0, stand: { x: sx, y: at(sx, sz), z: sz, yaw: atan2(x - sx, z - sz) }, r: 15, name: ['Maple Plough', '枫犁'], team: [['plough', GIANT.plough.level]], notice: 7, begins: 4 }); }
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 200, zones: [{ key: 'bellwater', z1: 200, z0: -200 }] });
  return C;
}

// ------------------------------------------------------------------ the words: English and Chinese
export const TEXTS = {
  ...SPIRE,
  'area.bw_wharf': ['Bellwater Wharf', '钟水码头'], 'area.bw_marsh': ['Pearl Marsh', '珍珠沼泽'], 'area.bw_bridge': ['Old Bridge', '老桥'], 'area.bw_grove': ['Maple Scar', '枫痕林'], 'area.bw_shelf': ['The Eyrie', '云崖'], 'area.bw_bells': ['Twin Bells', '双钟台'],
  'bw.tracks': ['Hoofprints. Very big ones.', '蹄印，好大的蹄印。'], 'bw.bell': ['A bell rings behind the cliffs', '崖后传来钟声'], 'bw.grove': ['The broken branches point this way', '折断的树枝指向这边'],
  'bw.ring': ['Ring', '敲钟'], 'bw.chime': ['Wind chime', '风铃'], 'bw.lift': ['The lift is open. You can always take it back up.', '升风打开了，以后可以直接上来。'], 'bw.crew': ['Heave! The sail goes up before dusk.', '用力！天黑前把帆升起来。'], 'bw.crew2': ['The bells sounded by themselves, all night.', '昨晚钟自己响了。'], 'bw.talk': ['Talk', '聊聊'], 'bw.crewname': ['Repair crew', '修船工'],
  'bw.won': ['The bells are quiet now. Bell core: +{n} dust', '钟声安静了。钟心：+{n} 星尘'], 'bw.back': ['Bellhart went back to its water', '钟鹿回到水边了'], 'bw.home': ['The draught by the tower takes you to the rail and the roofs home', '塔边的上升风带你去滑轨和屋顶，从那里回家'],
  'bw.wonboar': ['The grove is quiet. Lacquer tusk: +{n} dust', '枫林安静了。漆牙：+{n} 星尘'],
  'bw.pool': ['Something big breathes between the lilies', '睡莲之间有个大家伙在呼吸'], 'bw.wonfrog': ['The pool is quiet. Wet pearl: +{n} dust', '水潭安静了。湿珍珠：+{n} 星尘'],
  'bw.later': ['Not counted yet. It is waiting for the connection.', '还没有记录，正在等待网络。'],
};
