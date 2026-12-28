// WOLKENTUIN, the lands: Ebbstone Coast. A wharf, a beach with tide pools, a field of basalt columns and a flat shore where the sea has gone out. One of the
// rocks on that shore breathes: Skerrok, a sea reptile as long as a ship. This file is the plan and what you stand on; echo/skerry.js brings it to life.
// x east, z south (the wharf), y up. Two ways to the shore, along the basalt (west) and along the pools (east); neither takes a minute.
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
import { createKit } from '../kit.js';
import { turtle, lawn } from './turtle.js';
import { harbour } from './harbour.js';
import { HUMP, HUMPS } from '../combat/rt_skerrok.js';
import { BEACH_TEXTS, dig, layBeach, widen } from './skerry_beach.js'; // Coral Beach, in the south-west
import { layBay, wet as inBay } from './skerry_bay.js'; // the round water of the Rime Flats, in the north-west
import { GIANT } from '../echo/rules/giants.js';

const { PI, hypot, atan2 } = Math;
export const WORLD = 1, PACK = false, PIECES = {}; // no pack of its own: echo/skerry/build.js makes its few shapes
export const DEN = { x: 6, y: 0, z: -23, r: 20 }, STAND = { x: -4.5, y: 0, z: -10.5 }; // the shore of the giant, and where you come to stand before it
export const WEST = [[0, 40], [-4, 31], [-15, 24.5], [-28, 20], [-35, 11], [-32, 0], [-21, -5], [-10, -8]], EAST = [[0, 40], [9, 32], [22, 28], [33, 19], [34, 6], [27, -4], [20, -10]];
export const POOLS = [[21, 17, 4.6], [27.5, 9.5, 3.4], [-21, 13, 4], [44, -4, 4]], SEA = [[-19, -40], [-9, -45.5], [3, -47.5], [15, -47], [26, -42], [34, -33.5]]; // round water between the rocks; the sea that has gone out
export const ROCKS = HUMPS.map(([x, z]) => ({ x: DEN.x + x, z: DEN.z + z, r: HUMP.r })); // the three humps that stay dry
// columns of basalt: [x, z, half width of the group, how high, how many]
export const STACKS = [[-27, 5.5, 3, 5.4, 9], [-39.5, 4, 2.6, 4.2, 7], [-42, 17, 3, 6.4, 10], [-15.5, -14.5, 2.6, 7.2, 9], [-17, .6, 2, 4.6, 6], [-23, -23, 3.4, 9, 11], [27, -14.5, 2.2, 5.6, 7], [31.5, -22, 3, 8.4, 10], [40, 12, 2.6, 4.4, 7], [14, 9, 2, 2.6, 5], [-70, 4, 3, 6.6, 9], [48, -16, 3, 5.2, 7]];
export const PRINTS = [[-8.5, 28.6], [-11.4, 26.6], [-14.6, 25.2], [-18, 23.6], [-21.4, 22.4]]; // where it once walked: five feet deep in the sand
const LAMPS = [[2.6, 36], [-6.6, 27.6], [-24.6, 23.4], [-38.4, 13.4], [-30, -4.4], [12, 33.2], [35.8, 21], [37, 4], [-13.2, -4.6]];
const PALMS = [['tree_round', 11, 41, 1.2, 0], ['tree_round', -12, 38, 1.3, 1], ['tree_gold', -28, 34, 1.1, 2], ['tree_round', 27, 37, 1.25, 3], ['tree_round', -56, 6, 1.2, 4], ['tree_gold', 46, 24, 1.15, 5], ['tree_round', 58, 6, 1.2, 0], ['tree_round', -44, 28, 1.1, 1], ['tree_gold', -74, -2, 1, 2], ['tree_round', 60, -10, 1.1, 3]];

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 57 + (.5 - level) / 7919, level }), { C } = K, none = { look: 'none' };
  Object.assign(C, { seed: WORLD, open: true, live: ['./echo/skerry.js', 'createSkerry'], wishes: 'ground', texts: TEXTS, homes: [], finds: [], stones: [], perches: [], spots: [], wonders: [], trails: [], guards: [], cats: [], treasures: [] });
  // ---- the ground: one lawn with pools and the bed of the sea in it, three humps of rock on the shore, a few dunes
  const g = K.land({ x: 0, y: 0, z: 0, blobs: widen(lawn(1)), h: 7, ragged: .5, hills: [...POOLS.map(([x, z, r]) => [x, z, r + 3, -.95]), ...SEA.map(([x, z]) => [x, z, 8.4, -1.25]), ...ROCKS.map(q => [q.x, q.z, q.r, HUMP.h]), [-47, 24, 9, 1.3], [16, 42, 8, .9], [52, 12, 10, 1.4], [-52, -4, 10, 1.6]] }); g.area = 'sk_wharf'; dig(g); layBay(K, C, g);
  const at = (x, z) => g.top(x, z); C.ground = at;
  for (const [x, z, r] of POOLS) K.water(x, -.4, z, [[0, 0, r]]);
  K.water(0, -.5, 0, SEA.map(([x, z]) => [x, z, 6]));
  C.shore = [{ x: 0, y: 0, z: 0, blobs: [[DEN.x, DEN.z, 16.5], [DEN.x - 9, DEN.z - 5, 13], [DEN.x + 9, DEN.z - 5, 13], [DEN.x - 5, DEN.z + 8, 10], [DEN.x + 7, DEN.z + 7, 11], [-18, 28, 5], [-10, 45, 5], [8, 45, 6]] }]; // sand without grass: where the sea was, and by the boats
  K.path(3.4, ...WEST); K.path(3.4, ...EAST);
  // ---- what stands in the way
  const post = (x, z, r, h, name) => K.cyl(x, at(x, z) + h, z, r, { ...none, h: h + .4, name });
  for (const [x, z, r, h] of STACKS) post(x, z, r, h * .72, 'basalt');
  for (const [name, x, z, s, a] of PALMS) { K.decor(name, x, at(x, z) - .05, z, a, s); post(x, z, .36 * s, 3, 'tree'); }
  for (const [x, z] of LAMPS) K.lantern(x, at(x, z), z, { yaw: 0, lit: true });
  for (const [n, x, z, s, a] of [['rock_a', 25, 22.6, .9, 0], ['rock_b', 16.4, 13, .8, 1], ['rock_c', -25.6, 15.4, .9, 2], ['rock_a', 39, -8, 1.2, 3], ['rock_c', 51, 2, 1.1, 5]]) { K.decor(n, x, at(x, z) - .1, z, a, s); post(x, z, .9 * s, .9, 'rock'); }
  for (const [x, z] of [[-8, 34], [5, 34], [-34, 26], [30, 30], [-50, 14], [44, 19]]) K.decor('flowers', x, at(x, z), z, x, 1);
  for (const [x, z, hx, hz, h] of [[-7, 45, 1.2, .8, .9], [8.4, 44.6, 1.5, .9, .8]]) K.box(x, h, z, hx, hz, { ...none, h: h + .3, name: 'crate' });

  layBeach(K, C, at); { const sea = C.bay; C.bay = (x, z) => sea(x, z) || inBay(x, z); } // two seas: the beach and the bay of the ice palace

  // ---- where you begin, and where you stand again after a fall
  C.start = { x: 0, y: 0, z: 40, yaw: PI }; C.jetty = { x: 0, y: 0, z: 50, yaw: 0 }; harbour(C, 'skerry'); turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: 0 });
  for (const [x, z] of [[0, 40], [-29, 19], [-28, -2.6], [33, 14]]) K.checkpoint({ x, y: 0, z, hx: 3, hz: 3 });
  C.areas = [['sk_wharf', 0, 40, 'meadow'], ['sk_pools', 30, 14, 'falls'], ['sk_stones', -33, 8, 'crags'], ['sk_shore', DEN.x, DEN.z, 'falls'], ['sk_rime', -46, -26, 'crags'], ['sk_beach', -60, 55, 'meadow']].map(([key, x, z, mood]) => ({ key, x, y: 0, z, r: 24, mood, name: 'area_' + key }));
  C.areaAt = (x, z) => { let b = C.areas[0], d = 1e9; for (const a of C.areas) { const e = hypot(a.x - x, a.z - z); if (e < d) { d = e; b = a; } } return b; };
  C.trails.push({ from: 'sk_wharf', to: 'sk_shore', w: 3.4, pts: WEST.map(([x, z]) => [x, at(x, z), z]) });

  // ---- three small meetings beside the ways, and a few things the sea left
  const home = (n, area, x, z, r, slots, kind) => C.homes.push({ id: 'sk_' + n, area, x, y: at(x, z), z, r, slots, kind, busy: 1 }); // busy: never empty, and always back (echo/rules/wilds.js)
  home('dune', 'meadow', -34, 28, 2.6, 2, 'grass'); home('pools', 'falls', 35, 28, 2.6, 2, 'grass'); home('stones', 'crags', -44, 9, 2.6, 2, 'grass');
  home('palms', 'meadow', 21, 34, 2.6, 2, 'grass'); home('hill', 'falls', 50, 17, 2.6, 2, 'grass'); home('east', 'falls', 46, 8, 2.6, 2, 'grass'); home('wharf', 'meadow', 14, 22, 2.6, 1, 'grass');
  home('rime1', 'rime', -62, -8, 3, 1, 'grass'); home('rime2', 'rime', -34, -18, 3, 1, 'grass'); // the Rime Flats: only the Sleet Crane, away from the headland of the snow quest (levels: echo/rules/wilds.js)
  [['dumpling', 11, 37], ['shard', 28, 15.4], ['crystal', -35, -7], ['dumpling', -47, 0], ['crystal', 40, -11]].forEach(([kind, x, z], i) => C.finds.push({ id: 'sk_f' + (i + 1), area: 'camp', kind, x, y: at(x, z) + .05, z }));

  // ---- Skerrok. notice, begins: metres at which it opens its eyes, and at which it comes (combat/lair.js)
  C.guards.push({ id: 'skerrok', giant: true, x: DEN.x, y: 0, z: DEN.z, yaw: atan2(STAND.x - DEN.x, STAND.z - DEN.z), stand: { ...STAND, yaw: atan2(DEN.x - STAND.x, DEN.z - STAND.z) }, r: DEN.r, name: ['Skerrok', '礁古蜥'], team: [['skerrok', GIANT.skerrok.level]], notice: 12.5, begins: 9 });
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 200, zones: [{ key: 'skerry', z1: 200, z0: -200 }] });
  return C;
}

// ------------------------------------------------------------------ the words: English and Chinese
export const TEXTS = {
  ...BEACH_TEXTS,
  'area.sk_wharf': ['Ebbstone Wharf', '退潮码头'], 'area.sk_pools': ['Tide Pools', '潮池'], 'area.sk_stones': ['Basalt Field', '玄武石林'], 'area.sk_shore': ['Sleeping Shore', '沉睡海岸'], 'area.sk_rime': ['Rime Flats', '霜滩'],
  'sk.prints': ['Five deep pits in the sand. No, footprints.', '沙地上五个深坑……不，是脚印。'], 'sk.breath': ['The shore is breathing', '海岸在呼吸'],
  'sk.talk': ['Talk', '聊聊'], 'sk.crewname': ['Net mender', '补网人'], 'sk.crew': ['The sea went out three days ago. It has not come back.', '海水三天前退了，一直没回来。'], 'sk.crew2': ['That row of rocks was not there last year.', '那排石头去年还没有呢。'],
  'sk.won': ['The sea comes back to the coast. Tide core: +{n} dust', '海水回到岸边了。潮心：+{n} 星尘'], 'sk.later': ['Not counted yet. It is waiting for the connection.', '还没有记录，正在等待网络。'],
};
