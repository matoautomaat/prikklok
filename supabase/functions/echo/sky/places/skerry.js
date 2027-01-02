// WOLKENTUIN, the lands: the great Ebbstone Coast. A round of five main places along the edge of a turtle as long as nine streets: the wharf, Coral Beach, the ice
// palace, the shore of Skerrok, and in the middle the hill with the lighthouse. Between two of them always lies another country. This file is what you stand on and
// who lives where; skerry_plan.js is the plan, skerry_ground.js the ground; echo/skerry.js brings it to life. x east, z south, y up. docs/world/skerry.md
import { layFoes } from './foes.js';
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
import { createKit, hideFood } from '../kit.js';
import { turtle, lawn } from './turtle.js';
import { harbour } from './harbour.js';
import { beads } from './big.js';
import { HUMP, HUMPS } from '../combat/rt_skerrok.js';
import { BEACH_TEXTS, dig, layBeach, widen } from './skerry_beach.js'; // Coral Beach, in the south-west
import { EBB, LAMP, MOVE, REGIONS, SKIN, SPOKES, TURTLE, WALLS, WAYS, moved } from './skerry_plan.js';
import { feet, shore } from './rim.js';
import { FIELDS, LAGOON, POOLS, SEA, TONES, ebbAt, heightOf, toneAt } from './skerry_ground.js';
import { laySmall } from './skerry_small.js'; // pillars of ice, a niche with a light
import { layFinds } from './skerry_discover.js';
import { COURT_TEXTS, layCourt } from './skerry_court.js'; // DUEL: the Mirror Court
import { chartOf } from './skerry_map.js'; // its colours and names on the map
import { layClimbs } from './skerry_climb.js'; // three small climbs with a chest on top
import { layBay, wake, wet as inBay } from './skerry_bay.js'; // the round water of the Rime Flats, in the north-west
import { GIANT } from '../echo/rules/giants.js';

const { PI, hypot, atan2 } = Math;
export { LAGOON, POOLS, SEA };
export const WORLD = 2, PACK = false, PIECES = {}; // 2: the great coast. No pack of its own: echo/skerry/build.js makes its few shapes
const [WX, WZ] = MOVE.wharf, [DX, DZ] = MOVE.den, [SX, SZ] = MOVE.snow;
export const DEN = { x: 6 + DX, y: 0, z: -23 + DZ, r: 20 }, STAND = { x: -4.5 + DX, y: 0, z: -10.5 + DZ }; // the shore of the giant, and where you come to stand before it
export const ROCKS = HUMPS.map(([x, z]) => ({ x: DEN.x + x, z: DEN.z + z, r: HUMP.r })); // the three humps that stay dry
// columns of basalt: [x, z, half width of the group, how high, how many]
export const STACKS = [...moved('den', [[-15.5, -14.5, 2.6, 7.2, 9], [-17, .6, 2, 4.6, 6], [-23, -23, 3.4, 9, 11], [27, -14.5, 2.2, 5.6, 7], [31.5, -22, 3, 8.4, 10], [-28, -38, 3, 7, 9], [40, 6, 3, 8, 10]]),
  [118, -196, 3, 5.4, 9], [126, -200, 3.4, 9.4, 12], [130, -170, 3, 7.4, 10], [144, -190, 3, 8.4, 10], [152, -170, 2.6, 6.2, 8], [148, -206, 3.2, 10, 12], [164, -198, 3, 8, 10], [168, -168, 2.6, 6.6, 8], [118, -218, 2.6, 5, 7], [100, -200, 2, 3.4, 6], // the Basalt Field
  [216, -138, 2.6, 6, 8], [232, -162, 3, 7.4, 9], [250, -160, 2.6, 5.4, 8], [200, 4, 1.8, 2.6, 5], [236, -26, 2, 3.6, 7], [252, -18, 2.6, 4.4, 7], [190, -2, 2, 2.4, 5], [220, -28, 1.8, 2.6, 5], [180, -48, 2.4, 3.4, 6], [164, -2, 2, 2.4, 5],
  [281, 34, 2.2, 5.2, 7], [276, 17.5, 1.7, 3.2, 5], [236, 68, 2.2, 5.8, 7], [254, 70.5, 1.7, 3, 5]]; // and on the Ebb Rocks
export const PRINTS = [[126, -181], [131.4, -178.4], [136.8, -177], [142.6, -179.4], [148.4, -183]]; // where it once walked: five feet deep in the sand of the Basalt Field
export const HUTS = [[150, 30, .5], [143, 39, .2], [192, 30, -.4], [200, 18, -.9], [186, 41, -.1], [156, 8, 1.2]]; // the fishing huts: x, z, yaw (the door looks that way: 0 is +z)
export const HOUSE = { x: LAMP.x, z: LAMP.z, r: 3.1, h: 24 }; // the lighthouse
export const WALK = { x0: 90, z0: -16, x1: 40, z1: 30, w: 1.1, y: .28 }; // planks over the lagoon: the short way for who sees it
// lanterns: one on each second bend, on the outer side
const lamps = () => { const l = []; for (const w of [...Object.values(WAYS), SPOKES.lampWest, SPOKES.lampEast, SPOKES.lampNorth, SPOKES.climb]) for (let i = 2; i < w.length - 1; i += w === SPOKES.climb ? 4 : 2) { const [ax, az] = w[i - 1], [x, z] = w[i], [bx, bz] = w[i + 1], d = hypot(bx - ax, bz - az), s = (x - ax) * (bz - z) - (z - az) * (bx - x) > 0 ? 1 : -1, X = x + (bz - az) / d * 2.6 * s, Z = z - (bx - ax) / d * 2.6 * s; if (hypot(X - DEN.x, Z - DEN.z) > 17 && !(X < -31 && Z > 30) && hypot(X - (-54 + SX), Z - (-43 + SZ)) > 39) l.push([X, Z]); } return l; };
const TREES = [ // [kind, x, z, size, turn]; the pine wood is echo/skerry/wood.js, its trunks stand in PINES
  ['tree_round', 181, 33, 1.2, 0], ['tree_round', 136, 20, 1.3, 1], ['tree_gold', 122, 26, 1.1, 2], ['tree_round', 206, 40, 1.25, 3], ['tree_round', 18, 14, 1.2, 4], ['tree_gold', 48, -36, 1.15, 5], ['tree_round', 112, -52, 1.2, 0], ['tree_round', -14, 20, 1.1, 1], ['tree_gold', -22, -10, 1, 2], ['tree_round', 146, -30, 1.1, 3],
  ['tree_round', 4, -56, 1.2, 1], ['tree_gold', 26, -66, 1.1, 2], ['tree_round', 150, -106, 1.2, 3], ['tree_gold', 160, -98, 1.1, 4], ['tree_round', 126, -62, 1.1, 5], ['tree_round', 218, -98, 1, 0], ['tree_gold', 10, -84, 1.1, 1], ['tree_round', 30, -150, 1.2, 2], ['tree_round', 108, -174, 1, 3]];
// the trunks of the Hush Pines: laid in a net, each a little off, never on a way or in a clearing: [x, z, size, how far in the snow 0..1]
export const PINES = (() => {
  const l = [], some = n => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); }, ways = [WAYS.dunes, WAYS.rime.slice(0, 7), SPOKES.lampWest.slice(0, 4)];
  const road = (x, z) => { let d = 99; for (const w of ways) for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], dx = w[i][0] - a, dz = w[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); d = Math.min(d, hypot(x - a - dx * t, z - b - dz * t)); } return d; };
  const rock = WALLS.map(q => q.pts), wall = (x, z) => { let d = 99; for (const w of rock) for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], dx = w[i][0] - a, dz = w[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); d = Math.min(d, hypot(x - a - dx * t, z - b - dz * t)); } return d; };
  const clear = [[-110, -84, 11], [-46, -118, 7], [-44, -138, 7], [-48, -160, 9], [-118, -120, 6], [-80, -96, 6], [-40, -136, 6], [-53, -144, 5]]; // for what is there to find and who lives there
  let n = 0; for (let z = -76; z > -196; z -= 7.6) for (let x = -138; x < -16; x += 7.6) { n++; const X = x + (some(n) - .5) * 5.6, Z = z + (some(n + 500) - .5) * 5.6, thin = Math.max(0, Z + 92) / 26 + Math.max(0, X + 34) / 26; if (some(n + 900) < .12 + thin) continue;
    if (road(X, Z) < 3.6 || wall(X, Z) < 5.6 || clear.some(([a, b, r]) => hypot(X - a, Z - b) < r) || hypot(X - 75 + 123, Z + 99) > 103 && X < -48 || hypot(X - (-54 + SX), Z - (-43 + SZ)) < 47 || X > -88 && X < -46 && Math.abs(X - (-54 + SX) - (Z - (-43 + SZ)) * .385) < 4.4) continue; // the last one: the film looks through here
    l.push([X, Z, .85 + .5 * some(n + 1300), Math.max(0, Math.min(1, (-104 - Z) / 46))]); } return l;
})();

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 57 + (.5 - level) / 7919, level }), { C } = K, none = { look: 'none' };
  Object.assign(C, { seed: WORLD, open: true, live: ['./echo/skerry.js', 'createSkerry'], texts: TEXTS, homes: [], finds: [], stones: [], perches: [], spots: [], wonders: [], trails: [], guards: [], cats: [], treasures: [] });
  // ---- the ground: one lawn as wide as the turtle, and Coral Beach beside it; the three humps of the giant are the only hills of the kit, all else is heightOf
  const g = K.land({ x: 0, y: 0, z: 0, blobs: widen([...lawn(TURTLE.size).map(([x, z, r]) => [x + TURTLE.x, z + TURTLE.z, r]), [-86, 24, 19], [-102, 10, 18], [-68, 26, 16], [-114, 17, 13], [-108, 27, 9], [-117, 30, 9], [115, 61, 7.5], [-21, 50, 6.5], [-21, 56, 6.5], [-22, 62, 6.5], [-24, 68, 5.5], [-28.5, 72.5, 4.6], /* between the lawn, the hedge and Coral Beach */ [30, -253, 8.5], /* under the frost of the second camp of the Rime Flats */ ...[[-30, 12], [108, 117], [144, 192], [285, 297]].flatMap(([a, b]) => feet('skerry', TURTLE, a, b).map(([x, z]) => [x, z, 8])) /* to the foot of the hedge */, ...shore('skerry', 7, 10, [[111, 192], [261, 294]]).map(([x, z, r]) => [x + TURTLE.x, z + TURTLE.z, r]) /* and under its moss: no ditch to stand in */, ...EBB.rocks, ...EBB.ways.flatMap(w => beads(w, 2.4).map(([x, z]) => [x, z, 2.7]))]), h: 7, ragged: .5, hills: ROCKS.map(q => [q.x, q.z, q.r, HUMP.h]) }); g.area = 'sk_wharf';
  C.big = { key: 'skerry', size: TURTLE.size }; g.vast = true; g.plain = .32; // near and far form for each piece of 24 m (nature.js)
  { const humps = g.top; g.top = (x, z) => (x > DEN.x - 20 && x < DEN.x + 20 && z > DEN.z - 20 && z < DEN.z + 20 ? humps(x, z) : 0) + heightOf(x, z); } dig(g);
  const at = (x, z) => g.top(x, z); C.ground = at; Object.assign(C, { toneAt, tones: TONES, fields: FIELDS });
  for (const [x, z, r] of POOLS) K.water(x, -.4, z, [[0, 0, r]]);
  K.water(0, -.5, 0, SEA.map(([x, z]) => [x, z, 6])); K.water(0, -.42, 0, LAGOON);
  layBay(K, C, g); // the bay of the ice palace, cut out of the ground; round it no grass, flowers or stones (C.bare)
  C.shore = [{ x: 0, y: 0, z: 0, blobs: [[DEN.x, DEN.z, 16.5], [DEN.x - 9, DEN.z - 5, 13], [DEN.x + 9, DEN.z - 5, 13], [DEN.x - 5, DEN.z + 8, 10], [DEN.x + 7, DEN.z + 7, 11], // sand without grass: where the sea was,
    [160, 38, 9], [178, 40, 9], [168, 24, 7], [192, 34, 8], // by the boats,
    [-124, -30, 12], // under the wreck (the dunes are sand by their colour, skerry_ground.js: a shore is painted as wet ground, with a hard edge),
    [292, -128, 9], [290, -114, 9], [291, -100, 9], [290, -86, 9], [289, -72, 8], [286, -58, 8], [284, -142, 7], ...EBB.ways.flatMap(w => w.map(([x, z]) => [x, z, 4]))] }]; // and at the foot of the cliffs
  for (const l of Object.values(WAYS)) K.path(3.4, ...l); K.path(2.6, ...SPOKES.lampSouth); K.path(2.6, ...SPOKES.lampWest); K.path(2.6, ...SPOKES.lampNorth); K.path(2.6, ...SPOKES.lampEast); K.path(2.4, ...SPOKES.ring); K.path(2.2, ...SPOKES.climb);
  // ---- what stands in the way
  const post = (x, z, r, h, name) => K.cyl(x, at(x, z) + h, z, r, { ...none, h: h + .4, name });
  // the ridges: each a row of round pieces that melt together (as bigLand makes them), its top a little up and down and its foot in the ground
  C.ridges = WALLS.map(({ key, pts, w, h, look }) => { const l = beads(pts, w * .42).filter(p => K.C.solids[0].sd(...p) < .5), [x, z] = l[l.length >> 1], low = Math.min(...l.map(p => at(...p))), top = Math.max(low + h, Math.max(...l.map(p => at(...p))) + h * .6); return Object.assign(K.land({ x, y: top, z, h: top - low + 1.5, blobs: l.map(([a, b], i) => [a - x, b - z, w * (.5 + .07 * Math.sin(i * 2.3))]), ragged: .6, look: look || 'grass', hills: l.filter((_, i) => i % 5 === 2).map(([a, b], i) => [a - x, b - z, w * .7, i % 2 ? .9 : .4]) }), { ridge: true, name: 'ridge ' + key }, SKIN[key]); });
  C.ridges.push(Object.assign(K.land({ x: 27, y: 7.6, z: 10, h: 3.1, blobs: [[0, -3.4, 3], [0, 0, 2.7], [0, 3.4, 3]], ragged: .4, look: 'grass' }), { ridge: true, name: 'ridge arch' })); // the arch over the barred gate (skerry_discover.js)
  for (const [x, z, r, h] of STACKS) post(x, z, r, h * .72, 'basalt');
  for (const [name, x, z, s, a] of TREES) { K.decor(name, x, at(x, z) - .05, z, a, s); post(x, z, .36 * s, 3, 'tree'); }
  for (const [x, z, s] of PINES) post(x, z, .34 * s, 3.4, 'tree');
  for (const [x, z] of lamps()) K.lantern(x, at(x, z), z, { yaw: 0, lit: true });
  for (const [n, x, z, s, a] of [['rock_a', 170, -46, 1.2, 0], ['rock_b', 214, -52, 1.1, 1], ['rock_c', 148, -160, .9, 2], ['rock_a', 238, -8, 1.2, 3], ['rock_b', 90, -208, 1.3, 4], ['rock_c', 263, -34, 1.1, 5], ['rock_a', 60, -130, 1.1, 0], ['rock_b', 108, -66, 1.2, 1], ['rock_c', 130, -112, 1.1, 2]]) { K.decor(n, x, at(x, z) - .1, z, a, s); post(x, z, .9 * s, .9, 'rock'); }
  for (const [x, z] of [[163, 26], [176, 24], [134, 8], [116, -24], [52, -16], [30, 14], [14, -6], [100, -52], [68, -56], [112, -112], [140, -84], [204, -88], [-32, -62], [14, -92]]) K.decor('flowers', x, at(x, z), z, x, 1);
  for (const [x, z, hx, hz, h] of [[-7 + WX, 45 + WZ, 1.2, .8, .9], [8.4 + WX, 44.6 + WZ, 1.5, .9, .8]]) K.box(x, h, z, hx, hz, { ...none, h: h + .3, name: 'crate' });
  for (const [x, z, yaw] of HUTS) K.box(x, at(x, z) + 3.4, z, 2.1, 1.7, { ...none, yaw, turns: true, h: 3.9, name: 'hut' });
  post(HOUSE.x, HOUSE.z, HOUSE.r, HOUSE.h, 'lighthouse');
  laySmall(post, (x, z) => K.lantern(x, at(x, z), z, { yaw: 0, lit: true }));
  { const { x0, z0, x1, z1, w, y } = WALK, l = hypot(x1 - x0, z1 - z0); K.box((x0 + x1) / 2, y, (z0 + z1) / 2, w, l / 2, { ...none, yaw: atan2(x1 - x0, z1 - z0), turns: true, h: .3, name: 'planks' }); }

  // the surf before the two ways to the Ebb Rocks: it stands in your way only while the sea is in and you are not out there (echo/skerry/tide.js)
  C.surf = EBB.ways.slice(0, 2).map(w => { const [a, b] = w[1], [c, d] = w[2], yaw = atan2(c - a, d - b); return Object.assign(K.box(a, 3.2, b, 4, .5, { h: 6, yaw, turns: true, look: 'none', name: 'surf' }), { gone: true }); });
  C.wake = wake; layBeach(K, C, at); { const sea = C.bay; C.bay = (x, z) => sea(x, z) || inBay(x, z) || ebbAt(x, z)?.way > .3 && at(x, z) < -.6; } // two seas: the beach and the bay of the ice palace

  // ---- where you begin, and where you stand again after a fall
  C.start = { x: 0, z: 40 }; { const H = harbour(C, 'skerry'); /* a signpost looks at where you start: worked out in the old numbers, then moved as a whole */ for (const q of [H, H.gate, H.ship, ...H.signs]) { q.x += WX; q.z += WZ; } for (const q of [H, H.gate, H.ship]) q.z += 2; } C.start = { x: WX, y: 0, z: 40 + WZ, yaw: PI }; C.jetty = { x: WX, y: 0, z: 52 + WZ, yaw: 0 }; turtle(C, { ...TURTLE, rim: .43 }); // a low rim: the land looks out over it
  for (const [x, z] of [[WX, 40 + WZ], [88, -39], [35, -26], [-24, 41], [-117, -32], [-102, -95], [-65, -152], [-10, -188], [61, -226], [112, -180], [174, -180], [240, -152], [268, -88], [219, 10], [80, -61.5]]) K.checkpoint({ x, y: at(x, z), z, hx: 3, hz: 3 });
  const MOOD = { sk_wharf: 'meadow', sk_salt: 'salt', sk_beach: 'meadow', sk_dunes: 'dune', sk_pines: 'pine', sk_snow: 'snow', sk_rime: 'rime', sk_shore: 'basalt', sk_stones: 'basalt', sk_cliffs: 'windy', sk_pools: 'mist', sk_lamp: 'heath', sk_ebb: 'windy' };
  // old saves (places/big.js, settle): who stood on a piece of the old coast stands on the same piece again
  C.edition = WORLD; C.moved = [['wharf', 0, 40, 26], ['den', 6, -23, 24], ['snow', -54, -40, 22], ['sea', -57, 18, 14], ['beach', -60, 55, 32]].map(([key, x, z, r]) => ({ key, from: [x, z], r, to: moved(key, [[x, z]])[0] }));
  C.areas = REGIONS.map(([key, x, z, r]) => ({ key, x, y: at(x, z), z, r, mood: MOOD[key], name: 'area_' + key }));
  C.areaAt = (x, z) => { let b = C.areas[0], d = 1e9; for (const a of C.areas) { const e = hypot(a.x - x, a.z - z); if (e < d) { d = e; b = a; } } return b; };
  for (const [k, from, to] of [['salt', 'sk_wharf', 'sk_beach'], ['dunes', 'sk_beach', 'sk_snow'], ['rime', 'sk_snow', 'sk_shore'], ['cliffs', 'sk_shore', 'sk_wharf']]) C.trails.push({ from, to, w: 3.4, pts: WAYS[k].map(([x, z]) => [x, at(x, z), z]) });

  // ---- meetings beside the ways, and a few things the sea left. The first nine and the first five are those of the old coast: their names never change
  const home = (n, area, x, z, r, slots, kind = 'grass') => C.homes.push({ id: 'sk_' + n, area, x, y: at(x, z), z, r, slots, kind, busy: 1 }); // busy: never empty, and always back (echo/rules/wilds.js)
  home('dune', 'meadow', -72, -42, 2.6, 2); home('pools', 'falls', 220, 18, 2.6, 2); home('stones', 'crags', 134, -192, 2.6, 2);
  home('palms', 'meadow', 36, -40, 2.6, 2); home('hill', 'falls', -118, -120, 2.6, 2); home('east', 'falls', 238, -104, 2.6, 2); home('wharf', 'meadow', 142, 28, 2.6, 2);
  home('rime1', 'rime', -12, -236, 3, 1); home('rime2', 'rime', 14, -208, 3, 1); // the Rime Flats: only the Sleet Crane, away from the headland of the snow quest (levels: echo/rules/wilds.js)
  home('salt1', 'meadow', 130, 18, 2.6, 2); home('salt2', 'meadow', 15, 29, 2.6, 2); home('dune2', 'ember', -106, -2, 2.6, 2); home('dune3', 'ember', -124, -60, 2.6, 2); home('pine1', 'grove', -80, -96, 2.6, 2); home('pine2', 'grove', -46, -118, 2.6, 2);
  home('stones2', 'crags', 158, -208, 2.6, 2); home('stones3', 'crags', 122, -168, 2.6, 2); home('cliff1', 'crags', 264, -66, 2.6, 2); home('cliff2', 'crags', 216, -110, 2.6, 2); home('pools2', 'falls', 186, -52, 2.6, 2); home('pools3', 'falls', 250, -4, 2.6, 1); /* one alone, so that the pools are never empty */ home('heath1', 'meadow', 24, -100, 2.6, 2); home('heath2', 'meadow', 142, -112, 2.6, 2); home('heath3', 'meadow', 120, -60, 2.6, 2);
  [['', 184, 22], ['', 242, -38], ['crystal', 160, -192], ['', -112, -20], ['crystal', 236, -168], ['', 70, -4], ['', -94, -140], ['crystal', 40, -204], ['', 270, -100], ['', 74, -92], ['crystal', -52, -50], ['', 176, -112]].forEach(([kind, x, z], i) => kind && C.finds.push({ id: 'sk_f' + (i + 1), area: 'camp', kind, x, y: at(x, z) + .05, z }));

  home('salt3', 'meadow', 122, -32, 2.6, 2); home('cliff3', 'crags', 262, -118, 2.6, 2); layClimbs(C, post, at); C.finds.push({ id: 'sk_f16', area: 'camp', kind: 'crystal', x: -28, y: at(-28, -230) + .05, z: -230 }); // where a walk was too empty

  // ---- Skerrok. notice, begins: metres at which it opens its eyes, and at which it comes (combat/lair.js)
  C.guards.push({ id: 'skerrok', giant: true, x: DEN.x, y: 0, z: DEN.z, yaw: atan2(STAND.x - DEN.x, STAND.z - DEN.z), stand: { ...STAND, yaw: atan2(DEN.x - STAND.x, DEN.z - STAND.z) }, r: DEN.r, name: ['Skerrok', '礁古蜥'], team: [['skerrok', GIANT.skerrok.level]], notice: 12.5, begins: 9 });
  layCourt(C, post); // DUEL: Sivarre, in the Mirror Court
  C.chart = chartOf({ planks: WALK, den: DEN });
  layFinds(K, C); // what there is to discover on the way
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 320, zones: [{ key: 'skerry', z1: 200, z0: -300 }] });
  hideFood(C, 'skerry'); // FOOD
  layFoes(C, 'skerry', at);
  return C;
}

// ------------------------------------------------------------------ the words: English and Chinese
export const TEXTS = {
  ...BEACH_TEXTS, ...COURT_TEXTS,
  'area.sk_wharf': ['Ebbstone Wharf', '退潮码头'], 'area.sk_pools': ['Tide-pool Maze', '潮池迷宫'], 'area.sk_stones': ['Basalt Field', '玄武石林'], 'area.sk_shore': ['Sleeping Shore', '沉睡海岸'], 'area.sk_rime': ['Rime Flats', '霜滩'],
  'area.sk_salt': ['Saltgrass', '盐草滩'], 'area.sk_dunes': ['Wreck Dunes', '沉船沙丘'], 'area.sk_pines': ['Hush Pines', '静松林'], 'area.sk_snow': ['Snow Headland', '雪岬'], 'area.sk_cliffs': ['Gull Cliffs', '鸥崖'], 'area.sk_lamp': ['Lamp Hill', '灯塔山'], 'area.sk_ebb': ['Ebb Rocks', '落潮礁'],
  'sk.ebb': ['The sea draws back. A path lies bare.', '海水退去，露出一条小路。'], 'sk.flood': ['The path is under water. The sea will draw back.', '小路被海水淹没了，等潮水退去吧。'],
  'sk.prints': ['Five deep pits in the sand. No, footprints.', '沙地上五个深坑……不，是脚印。'], 'sk.breath': ['The shore is breathing', '海岸在呼吸'],
  'sk.talk': ['Talk', '聊聊'], 'sk.crewname': ['Net mender', '补网人'], 'sk.crew': ['The sea went out three days ago. It has not come back.', '海水三天前退了，一直没回来。'], 'sk.crew2': ['That row of rocks was not there last year.', '那排石头去年还没有呢。'],
  'sk.won': ['The sea comes back to the coast. Tide core: +{n} dust', '海水回到岸边了。潮心：+{n} 星尘'], 'sk.later': ['Not counted yet. It is waiting for the connection.', '还没有记录，正在等待网络。'],
};
