// WOLKENTUIN, Bellwater as a country: what stands in the regions, in numbers, and the part of it that you bump into or walk on.
// echo/bellwater/country.js draws it from C.country, so you never walk through a wall you see. Nothing here stands on a road, a home, a find or a giant's ground.
//   country(K, C, { at, near })   at(x, z): the ground, near(x, z): metres to the nearest road. After the homes and finds, before K.seal
import { Math } from '../combat/rt_exact.js';
import { PARK, ROOM, lay } from './discover.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { BOAT, HIGHLAND, LAKES, TEMPLE, UP } from './bellwater_land.js';
const { PI, hypot, sin, cos, sqrt, atan2 } = Math, TAU = PI * 2, none = { look: 'none' };
const dice = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// houses: x, z, turned a quarter (1: its front looks east or west), half wide, half deep, front (+1 or -1)
const HOUSES = [[-166, -178, 0, 3.2, 2.7, 1], [-148, -185, 0, 3.6, 2.8, 1], [-160, -194, 0, 3, 2.6, 1], [-141, -158, 0, 3.2, 2.6, -1], [-162, -152, 0, 3.4, 2.7, -1], [-180, -170, 1, 3, 2.7, 1], [-138, -188, 1, 3, 2.6, -1], [-128, -152, 0, 2.8, 2.5, -1]];
const STILTS = [[-85.6, 7, 1, -1], [-142, -62, 1, 1], [-144.4, -23, 1, 1], [-183.5, -13, 1, 1]]; // houses over the water: x, z, turned, front
// planks over the lakes, where the road goes through them
const DECKS = [[[-94.4, 18], [-96, 8], [-92.5, -11.5]], [[-119, -61.7], [-131, -56], [-134.8, -42]], [[-133.9, -32], [-132, -16], [-137.6, -.5]], [[-162.5, -2.3], [-168, -6], [-174, -26], [-176.5, -32]], [[-97.7, -38], [-98, -40], [-108, -58], [-112.5, -59.5]]];
const GATES = [[-64, -160.6, .42], [-61, -120, 2.4], [-33, -103, .1]]; // round gates in the orchard: x, z, turn of the road through it
const WALLS = [[-24, 6, 9, 0], [-38, -18, 7, 1], [18, -34, 8, 0], [-12, -40, 10, 0], [36, 16, 6, 1], [84, -58, 7, 0], [92, 34, 6, 0]]; // low walls in the pastures: x, z, half long, turned
const HERDS = [[-16, -8, 5], [-34, -44, 4], [28, -50, 4], [94, -48, 3], [-168, -82, 5]]; // woolly ones that graze: x, z, how many

// things to discover, off the road and in sight of it (docs/echo-isles/DISCOVER.md): kind, x, z, hue, level, and the front's turn when it does not look at the road
export const FOUND = [['bench', -60, -236, 'basalt', 22, PI], ['nest', -136, 14, 'moss', 8], ['flock', 44, 8, 'moss', 6], ['cave', 160, -156, 'moss', 14], ['wreck', 123, 33, 'sand', 9], ['harp', -28, -232, 'basalt', 23], ['ruin', 36, -114, 'moss', 12], ['spring', 138, -206, 'basalt', 16], ['tree', -200, -144, 'moss', 13], ['shrine', -135, -80, 'moss', 8],
  ['gate', -10, -78.4, 'moss', 10, 0, 'bw_gate_orchard'], ['gate', 186, -77.4, 'moss', 16, 0, 'bw_gate_root']]; // they look south, down their stairs: you lift the bar from the north, above
export const SEEP = { x: 116.6, z: -44, r: 1.25, y: .3, wall: 114.9 }; // the ravine: a thin fall down the wall into a ring of stones, with a bench and flowers beside it
export const RAFT = { r: 1.7, y: -.2 }; // the reed boat: half as wide as it is, and its floor

export function country(K, C, { at, near, STAG }) {
  const R = dice(20261226), slopes = C.solids.filter(q => q.kind === 'ramp' || ['ledge', 'hanging', 'bridge'].includes(q.name)), things = [];
  // what is quickly said first: a thing further off in x or in z alone than it must be needs no root. Hundreds of spots are asked while you wait
  const apart = (x, z, r) => Math.abs(x) > r || Math.abs(z) > r || hypot(x, z) > r, pools = C.water.flatMap(q => q.blobs.map(([a, b, e]) => [q.x + a, q.z + b, e])), six = [0, 1, 2, 3, 4, 5].map(i => [sin(i * 1.05), cos(i * 1.05)]);
  const wet = (x, z, r) => pools.some(q => !(Math.abs(q[0] - x) > q[2] + r || Math.abs(q[1] - z) > q[2] + r) && hypot(q[0] - x, q[1] - z) < q[2] + r);
  const free = (x, z, r, road = 2.2) => apart(x + 128, z + 182, r + 4) && apart(x + 70, z + 118, r + 13) && C.guards.every(q => apart(q.x - x, q.z - z, r + (q.r || 12) + 1)) && C.homes.every(q => apart(q.x - x, q.z - z, r + q.r + 1.4)) && things.every(q => apart(q[0] - x, q[1] - z, r + q[2])) && C.finds.every(q => apart(q.x - x, q.z - z, r + 1.6))
    && C.checkpoints.every(q => apart(q.x - x, q.z - z, r + 4)) && C.lanterns.every(q => apart(q.x - x, q.z - z, r + 1.2)) && slopes.every(q => apart(Math.max(0, Math.abs(q.x - x) - q.hx), Math.max(0, Math.abs(q.z - z) - q.hz), r + 1)) && !wet(x, z, r) && near(x, z) > r + road
    && (y => six.every(([a, b]) => Math.abs(at(x + a * (r + .8), z + b * (r + .8)) - y) < 1))(at(x, z));
  const keep = (x, z, r) => things.push([x, z, r]), post = (x, z, r, h, name) => K.cyl(x, at(x, z) + h, z, r, { ...none, h: h + .5, name });
  // a few of a kind somewhere in a round: [x, z, size, turn]
  const strew = (n, spots, r, road, f, tries = 14) => { const l = []; for (let i = 0; i < n * tries && l.length < n; i++) { const [a, b, e] = spots[i % spots.length], u = R() * TAU, k = sqrt(R()) * e, x = a + sin(u) * k, z = b + cos(u) * k; const s = R(), t = R() * TAU; if (!free(x, z, r, road)) continue; keep(x, z, r); l.push([x, z, s, t]); f?.(x, z, s, t); } return l; };
  const tree = (name, lo, more) => (x, z, s, a) => { const k = lo + more * s; K.decor(name, x, at(x, z) - .05, z, a, k); post(x, z, .36 * k, 3, 'tree'); }, small = (name, lo, more) => (x, z, s, a) => { K.decor(name, x, at(x, z) - .04, z, a, lo + more * s); };
  const O = C.country = { houses: [], stilts: [], decks: [], gates: [], walls: [], fold: [], edges: [], crags: [], herds: HERDS, elders: [], blossoms: [], columns: [], stones: [], heather: [], hay: [], sills: [], ferns: [], shrooms: [], shells: [] };

  const front = (x, z) => { let best = 1e9, yaw = 0; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, d = near(x + sin(a) * 6, z + cos(a) * 6); if (d < best) { best = d; yaw = a; } } return yaw; };
  for (const [kind, x, z, hue, level, yaw = front(x, z), id = 'bw_' + kind] of FOUND) { lay(K, C, kind, { id, x, z, yaw, hue, level }); keep(x, z, ROOM[kind] + 1); if (kind === 'nest') for (const d of [5, 9, 13]) keep(x + sin(yaw) * d, z + cos(yaw) * d, 2);
    if (kind === 'gate') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = x + s * (5.9 - i * .5), b = z + .4 + i * 2.3; K.decor(['rock_b', 'rock_a', 'rock_c'][i], a, at(a, b) - .3, b, i * 1.7 + s, 2.2); post(a, b, 1.75, 3, 'rock'); } } // rocks from the gate to the edge: who comes up the stairs stands before it
  for (const [x, z] of [[-10, -72.1], [186, -70.7]]) { K.box(x, UP + .04, z, 2.3, 1.05, { ...none, h: .5, name: 'ledge', tread: true }); O.sills.push([x, UP + .04, z]); } // from the last step onto the grass: the edge of the cliff is not straight
  { const s = K.cyl(BOAT[0][0], RAFT.y, BOAT[0][1], RAFT.r, { ...none, h: .4, name: 'raft', reach: 150 }), p = { x: s.x, z: s.z }; s.move = (t, o) => { o.x = p.x; o.z = p.z; }; C.raft = Object.assign(p, { solid: s, way: BOAT, y: RAFT.y, r: RAFT.r }); } // where it is: echo/bellwater/boat.js

  // ---- the village and the lakes
  for (const [x, z, q, w, d, f] of HOUSES) { const [hx, hz] = q ? [d, w] : [w, d]; if (!free(x, z, Math.max(w, d) + .4, .4)) continue; keep(x, z, Math.max(w, d) + 1.2); K.box(x, at(x, z) + 3.5, z, hx, hz, { ...none, h: 4.2, wall: true, name: 'house' }); O.houses.push({ x, y: at(x, z), z, q, w, d, f }); }
  { const x = -156, z = -176; if (free(x, z, 1.3, .6)) { keep(x, z, 2); post(x, z, 1.05, .9, 'well'); O.well = [x, at(x, z), z]; } }
  for (const [x, z, q, f] of STILTS) { K.box(x, 1.3, z, 3.1, 3.1, { ...none, h: .3, name: 'deck' }); K.box(x, 4.4, z, 2.1, 2.1, { ...none, h: 3.1, wall: true, name: 'house' }); O.stilts.push({ x, y: 1.3, z, q, f }); keep(x, z, 3.6); }
  for (const l of DECKS) { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, e] = l[i], n = hypot(c - a, e - b), dx = c - a, dz = e - b, s = K.ramp((a + c) / 2, (b + e) / 2, Math.abs(dx) / 2 + Math.abs(dz / n) * 1.5, Math.abs(dz) / 2 + Math.abs(dx / n) * 1.5, .16, .16, { ...none, h: .3, name: 'planks' }); s.lhx = 1.5; s.lhz = n / 2; s.ux = dx / n; s.uz = dz / n; O.decks.push(s); if (i > 1) K.cyl(a, .16, b, 1.7, { ...none, h: .3, name: 'planks' }); } O.joints = (O.joints || []).concat(l.slice(1, -1)); }

  // the two landing stages of the reed boat: straight across the river, so that it never touches them
  for (const [i, j, e] of [[0, 1, -1], [BOAT.length - 1, BOAT.length - 2, 1]]) { const [a, b] = BOAT[i], [c, d] = BOAT[j], n = hypot(c - a, d - b), ux = (d - b) / n * e, uz = -(c - a) / n * e, x = a + ux * 4.35, z = b + uz * 4.35; O.decks.push(Object.assign(K.box(x, .16, z, 1.3, 2.35, { ...none, h: .3, name: 'planks', yaw: atan2(ux, uz), turns: true }), { ux: -ux, uz: -uz, lhx: 1.3, lhz: 2.35 })); keep(x, z, 3); }

  // ---- the drowned temple: a court with a ring of columns, some of them broken, and a roof that still stands out of the water
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13, x = TEMPLE.x + sin(a) * 17.6, z = TEMPLE.z + cos(a) * 17.6, h = [4.6, 4.6, 1.7, 4.6, 3, 4.6][i % 6]; if (!free(x, z, .6, 1.2)) continue; keep(x, z, 1.4); post(x, z, .55, h, 'column'); O.columns.push([x, at(x, z), z, h]); }
  K.box(TEMPLE.x, UP + .5, TEMPLE.z, 2.5, 2.5, { ...none, h: 4.4, name: 'temple' });

  // ---- the orchards
  for (const [x, z, a] of GATES) { const c = cos(a), s = sin(a); for (const e of [-1, 1]) { const u = x + c * 2.9 * e, v = z - s * 2.9 * e; K.cyl(u, at(u, v) + 3.4, v, .45, { ...none, h: 3.9, name: 'post' }); } O.gates.push([x, at(x, z), z, a]); keep(x, z, 4); }
  O.blossoms = strew(34, [[-40, -150, 26], [-62, -90, 14], [-22, -146, 22], [22, -146, 22], [-46, -104, 16], [24, -92, 14]], 1.6, 1.6, tree('tree_blossom', 1, .45));
  for (const [x, z, l, q] of WALLS) { if (!free(x, z, 1.2, .8) || near(x + (q ? 0 : l), z + (q ? l : 0)) < 3 || near(x - (q ? 0 : l), z - (q ? l : 0)) < 3) continue; K.box(x, at(x, z) + .75, z, q ? .35 : l, q ? l : .35, { ...none, h: 1.4, name: 'wall' }); O.walls.push([x, z, l, q]); keep(x, z, 3); }

  // ---- the old wood: trees as thick as a house, and what grows between them
  O.elders = strew(20, [[104, -146, 20], [128, -106, 13], [146, -146, 16], [172, -142, 14], [82, -84, 13], [168, -80, 10], [96, -120, 14], [196, -92, 9]], 2.6, 2, (x, z, s, a) => { K.decor('tree_elder', x, at(x, z) - .1, z, a, 3.3 + s * .7); post(x, z, 1.35 + .4 * s, 9, 'elder'); }, 30);
  O.ferns = strew(60, [[104, -140, 24], [130, -104, 16], [160, -140, 26], [168, -84, 14], [84, -92, 16]], .5, .4); O.shrooms = strew(26, [[106, -138, 24], [130, -110, 16], [156, -144, 22], [166, -86, 14]], .4, .5);
  strew(8, [[110, -156, 12], [92, -152, 10], [130, -194, 7]], 1, 1.4, tree('bamboo', 1.1, .5)); strew(14, [[120, -168, 14], [120, -100, 20]], .8, 1, small('bush', .8, .6));

  // ---- bare rock before the walls of the terraces: every 11 m or so a pillar with a lower one on either side. Vines hang loose between them
  { const D = dice(4177), seen = []; for (const name of ['field1', 'field2', 'village']) for (const [cx, cz, r] of HIGHLAND[name][2]) for (let a = 0; a < TAU; a += 1.6 / r) { const ox = sin(a), oz = cos(a), out = d => at(cx + ox * d, cz + oz * d), top = out(r - 2.5); let e = r - 2; while (e < r + 4 && out(e) > top - 1.5) e += .25;
    const foot = out(e + 1.6), x = cx + ox * e, z = cz + oz * e, high = top - foot; if (e >= r + 4 || high < 3.5 || high > 9 || foot < -.1) continue;
    if (seen.every(q => hypot(q[0] - x, q[1] - z) > 1.5)) { seen.push([x, z]); O.edges.push([x, top, z, ox, oz, high]); }
    if (O.crags.some(q => hypot(q[0] - x, q[2] - z) < 11) || near(x + ox * 2, z + oz * 2) < 4.6 || !free(x + ox * 3, z + oz * 3, 1.6, 1)) continue;
    const k = D(), h = high * (.62 + k * .3), side = k > .5 ? 1 : -1, sx = oz * side, sz = -ox * side, big = h / 2.9;
    K.decor('rock_b', x + ox * .5, foot - .5, z + oz * .5, k * 6, big); post(x + ox * .7, z + oz * .7, big * .85, h * .8, 'rock');
    K.decor('rock_a', x + sx * 2.7 + ox * .7, foot - .4, z + sz * 2.7 + oz * .7, k * 9, 1.1 + k * .5); post(x + sx * 2.7 + ox * .7, z + sz * 2.7 + oz * .7, 1.3, 1.4, 'rock'); K.decor('rock_c', x - sx * 2.5 + ox * 1.2, foot - .25, z - sz * 2.5 + oz * 1.2, k * 4, 1.1 + k * .4); post(x - sx * 2.5 + ox * 1.2, z - sz * 2.5 + oz * 1.2, .8, .5, 'rock');
    O.crags.push([x, foot, z]); keep(x, z, 3.4); } }

  // ---- the moor
  // a drystone wall round the ground of the stag. The small land ended there; who is outside for four seconds has left the fight, so something has to stop you both. Open for the road and the chime
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, x = STAG.x + sin(a) * STAG.wall, z = STAG.z + cos(a) * STAG.wall; if (hypot(x + 62.6, z + 206.6) < 4.2 || hypot(x + 97, z + 203) < 3.6 || Math.abs(at(x, z) - STAG.y) > .3) continue; K.box(x, STAG.y + 1.4, z, 2.3, .4, { ...none, h: 1.5, name: 'fold', yaw: a, turns: true }); O.fold.push([x, STAG.y, z, a]); keep(x, z, 2.4); }
  K.decor('rock_b', -73.9, STAG.y - .3, -195.9, .8, 1.7); post(-73.9, -195.9, 1.05, 1.6, 'rock'); // between its last stone and the cliff
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = -20 + sin(a) * 8.4, z = -225 + cos(a) * 8.4, h = 2.4 + (i * 5 % 4) * .7; if (!free(x, z, .9, 1.4)) continue; keep(x, z, 1.4); post(x, z, .75, h, 'stone'); O.stones.push([x, at(x, z), z, h, a]); }
  O.heather = strew(70, [[-50, -222, 26], [-22, -224, 20], [-108, -204, 13], [-2, -226, 10]], .7, .3, small('heath', .55, .4)); strew(9, [[-52, -218, 28], [-104, -202, 12], [-20, -224, 20]], 1.2, 1.4, (x, z, s, a) => { K.decor(['rock_a', 'rock_b', 'rock_c'][Math.floor(s * 2.99)], x, at(x, z) - .1, z, a, 1 + s * .6); post(x, z, .9, .9, 'rock'); });

  // ---- pastures, lakes and bay: trees in groups, hay, bushes, flowers
  O.hay = strew(9, [[-20, -14, 26], [22, -46, 20], [86, -56, 14], [-50, -48, 14]], 1.1, 1.4, (x, z) => post(x, z, .95, 1.3, 'hay'));
  O.hay.push(...strew(7, [[-162, -82, 20], [-186, -78, 12]], 1.1, 1.4, (x, z) => post(x, z, .95, 1.3, 'hay'))); strew(6, [[-160, -84, 24]], 1.5, 2, tree('tree_gold', .9, .4));
  strew(16, [[-30, 10, 34], [30, -30, 34], [-46, -40, 22], [90, 0, 22]], 1.5, 2, tree('tree_round', 1, .5)); strew(10, [[-154, -54, 24], [-106, -14, 26], [-190, -30, 14], [-158, 8, 14]], 1.5, 2, tree('tree_round', .9, .4)); strew(10, [[-184, -112, 22], [-150, -190, 22], [-152, -112, 20], [-196, -140, 14]], 1.4, 1.6, tree('tree_gold', .9, .4)); strew(10, [[176, -36, 16], [130, -40, 18], [130, 16, 14], [156, -56, 14]], 1.5, 2, tree('tree_maple', 1, .4));
  strew(12, [[150, -20, 40], [70, 10, 26]], .8, 1.2, small('bush', .8, .6)); strew(20, [[-20, -10, 40], [-30, -130, 40], [150, -30, 40], [-150, -30, 40]], .6, .6, small('flowers', .9, .5));
  lay(K, C, 'park', { id: 'bw_park', x: -14, z: 36, yaw: 1.29, hue: 'moss', level: 5 }); // the stone tables
  // ---- the ravine: something to walk towards. Last, so that nothing else changes its place
  lay(K, C, 'bench', { id: 'bw_bench_ravine', x: 118.6, z: -49.2, yaw: .45, hue: 'moss', level: 10 }); K.decor('rock_a', 116, at(116, -51.4) - .3, -51.4, 2.1, 1.3); post(116, -51.4, 1.2, 1.4, 'rock'); K.cyl(SEEP.x, SEEP.y + .12, SEEP.z, SEEP.r + .45, { ...none, h: .5, name: 'basin' });
  for (const [x, z, k] of [[118.9, -42.4, 1.1], [119.1, -45.6, .95], [116.2, -41.3, 1.2], [116.2, -47.2, 1], [121.2, -51.2, 1.1]]) K.decor('flowers', x, at(x, z) - .04, z, x * 3, k);
  O.shells = strew(9, [[176, -30, 14], [168, -12, 10]], .6, 1); O.lakes = LAKES;
  return O;
}
