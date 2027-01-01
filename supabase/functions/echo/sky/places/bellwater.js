// WOLKENTUIN, the lands: Bellwater Reach. A wharf, a marsh, a bridge, a maple grove, a high shelf in the mist and a split bell tower with the stag
// Bellhart before it. This file is the plan and what you stand on; echo/bellwater.js draws it from the same numbers and brings it to life.
// x east, z south (the wharf), y up. The road: wharf, marsh, bridge, grove, shelf, twin bells. Every step of it can be walked; whoever has the
// chime rung gets a lift straight up, and from the tower there are two quick ways home: a rail down its back, and over the roofs with the umbrella.
import { layFoes } from './foes.js';
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone and on the server
import { createKit, hideFood } from '../kit.js';
import { turtle, lawn } from './turtle.js';
import { harbour } from './harbour.js';
import { shore } from './rim.js';
import { MID, TOPR, TOPY, TEXTS as SPIRE, raise, spire } from './bellspire.js'; // the climbing rock beside the harbour
import { GIANT } from '../echo/rules/giants.js';
import * as L from './bellwater_land.js'; // the plan in numbers: how the land lies
import { MOVED, UP, go } from './bellwater_land.js';
import { country, SEEP } from './bellwater_country.js'; // what stands in the regions
import { lay as hotpot } from './hotpot_plan.js'; // HOTPOT: the restaurant on the east bank
import { meadow } from './bellwater_meadow.js'; // flowers, stones and finds behind the wharf

const { PI, hypot, atan2, sqrt } = Math, { GORGE } = L;
export const WORLD = 2, PACK = false, PIECES = {}; // no pack of its own: echo/bellwater/build.js makes its few shapes, the trees are the ones everybody has
export const SHELF = L.EYRIE, BELLS = L.MOOR; // how high the shelf lies, and the ground of the stag
// Everything of the first, small Bellwater stands where it stood in its own piece; the pieces lie further apart now (MOVED in bellwater_land.js)
const to = (k, x, z, ...rest) => [...go(k, x, z), ...rest], X = (k, x) => go(k, x, 0)[0], Z = (k, z) => go(k, 0, z)[1];
// The road as you walk it, from the wharf to the stag: [x, z]. The heights come from what lies under it.
export const ROAD = [...L.ROADS.lakes, ...['fields', 'garden', 'temple', 'wood', 'gorge', 'bells'].flatMap(k => L.ROADS[k].slice(1))];
export const BAY = L.ROADS.bay; // the other road from the wharf: to the Bell Spire
export const OUTER = [[17, 4], [25, -5], [38, -9], [49, -5.5], [55.4, -2.6]].map(q => to('plough', ...q)); // past the grove, for who wants no trouble there
export const POOL = { x: X('croaker', -42), z: Z('croaker', 4), r: 7.5, y: -.42 }, GROVE = { x: X('plough', 45), z: Z('plough', 14), r: 11 }, TOWER = { x: X('bells', -21), z: Z('bells', -43), y: BELLS, h: 21, gap: 1.5 };
export const STAG = { x: X('bells', -22), y: BELLS, z: Z('bells', -27), r: 19, home: 20, wall: 20.2 }, STAND = { x: X('bells', -9.5), y: BELLS, z: Z('bells', -26.5) };
export const TOAD = { x: X('croaker', -37), z: Z('croaker', 1.5) };
export const BOAR = { x: X('plough', 43.5), z: Z('plough', 8.6) }, ROOTS = [[37.4, 10.6, 1.2], [50, 9.4, 1.2], [46.8, 1.4, 1.25], [38.6, 1.8, 1.15], [46.4, 20.4, 1.25], [36.4, 19.4, 1.15]].map(q => to('plough', ...q)); // x, z, half as wide as they are: what it runs its tusks into; .52 high: more than a step (.42) stops a run, more than .57 is no floor any more for combat/profile_ground.js, and it hides nobody
export const BASIN = { x: X('bells', -22), z: Z('bells', -31.7), r: 2.1 };
export const RIVER = L.RIVERS.lower, STREAM = L.RIVERS.upper; // below the cliff, and above it
// a river as one bed: a spot every 5 m (hollows that lie over each other add up, so each is shallow), and a ford where a road goes through it
const bed = pts => { const l = []; let d = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], n = hypot(c - a, e - b); for (; d < n; d += 5) l.push([a + (c - a) * d / n, b + (e - b) * d / n]); d -= n; } return l; };
const near = (x, z) => { let d = 1e9; for (const { pts } of L.LEGS) for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], u = pts[i][0] - a, v = pts[i][1] - b, k = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, hypot(a + u * k - x, b + v * k - z)); } return d; };
const BED = bed(RIVER), BED2 = bed(STREAM), hollow = ([x, z]) => [x, z, 6.2, near(x, z) < 5 && hypot(x - 72, z + 98) > 12 ? -.42 : -.62];
export const BRIDGE = { x: 72, z: -98, hx: 10, w: 2.1, y: 1.3, foot: UP };
export const LIFT = { x: -128, z: -182, r: 1.7, y: L.VILLAGE, chime: [-97, -203] }, HOIST = { x: X('bells', -13), z: Z('bells', -40.5), r: 1.5 }; // the lift you open with the chime; the draught that always blows up beside the tower
export const TOP = TOWER.y + TOWER.h; // the floor under the bells of the tower
export const RAIL = { x: X('bells', -42), z0: -34, z1: Z('bells', -46), y0: 1.7, y1: TOP - 1.2 }; // 200 m, at 11 m a second: over the whole west of the land
export const ROOFS = [[-8, -46, 18.6], [4.4, -39.5, 15.8], [10.5, -26.5, 12.8], [13.4, -12.4, 9.8], [19.5, .6, 6.8], [16.2, 14.6, 3.6], [8, 27, .4]].map(([x, z, y]) => to('bells', x, z, BELLS + y)); // the way home over the roofs: never more than 11 m of air between two edges
export const ROOF = 2.7; // half of one roof
export const TRACKS = [[-40, 25], [-42.6, 26], [-45.2, 27.4], [-47.8, 28.6], [-50.6, 29.8]]; // the first hoofprints: in the first bend, as long as your arm
export const FURROWS = [[36, 8, 50, 20], [34, 14, 48, 25], [41, 5, 55, 16]].map(([a, b, c, d]) => [...to('plough', a, b), ...to('plough', c, d)]);
const TREES = [ // name, x, z, size, turn
  ['tree_round', 10, 41, 1.2, 0], ['tree_maple', -9, 37, 1.1, 1], ['tree_round', -20, 37, 1.3, 2], ['tree_gold', -34, 34, 1.15, 3], ['tree_round', -6, 17, 1.1, 4],
  ...[['tree_maple', 35, 5, 1.35, 0], ['tree_maple', 41, 22.6, 1.45, 1], ['tree_gold', 50, 22, 1.4, 2], ['tree_maple', 48, 5.6, 1.3, 3], ['tree_gold', 33, 21, 1.3, 5], ['tree_gold', 29, 1.6, 1.15, 1]].map(([n, x, z, s, a]) => [n, ...to('plough', x, z), s, a]),
];
const HIGH = [['tree_gold', 39.5, -29.5, .95, 0], ['tree_maple', 50.5, -35.8, 1, 2], ['tree_round', 30.5, -42.6, .95, 4]].map(([n, x, z, s, a]) => [n, ...to('eyrie', x, z), s, a]), RIM = [['tree_maple', -36.5, -20.5, 1, 1], ['tree_gold', -37.4, -34, 1.05, 3], ['tree_maple', -28, -11.8, .95, 5]].map(([n, x, z, s, a]) => [n, ...to('bells', x, z), s, a]);
// a lamp every 44 m beside the roads, now left, now right; none where a slope, the water or a wall is
export const LAMPS = []; for (const l of L.LEGS) { let d = 14, side = 1; for (let i = 1; i < l.pts.length; i++) { const [ax, az] = l.pts[i - 1], [bx, bz] = l.pts[i], n = hypot(bx - ax, bz - az); while (d < n) { const k = d / n; LAMPS.push([ax + (bx - ax) * k + (bz - az) / n * 2.7 * side, az + (bz - az) * k - (bx - ax) / n * 2.7 * side]); side = -side; d += 44; } d -= n; } }

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 41 + (.5 - level) / 7919, level }), { C } = K, none = { look: 'none' };
  Object.assign(C, { seed: WORLD, open: true, live: ['./echo/bellwater.js', 'createBellwater'], texts: TEXTS, homes: [], finds: [], stones: [], perches: [], spots: [], wonders: [], trails: [], guards: [], cats: [], treasures: [] });
  // ---- the ground: the low country with its river and lakes, the high country on top of it, and what stands on that
  const g = K.land({ ...L.MIDDLE, y: 0, blobs: [...lawn(L.SIZE), [-57, 0, 163], [57, 0, 163], [0, -3, 162], [-42, 0, 164.5], [30, 0, 165], [110, -30, 100], ...shore('bellwater', 9, 11)] /* between the round ends the lawn left a gap before the moss; shore: all along the bank it runs on to under the moss */, h: 7, ragged: .5, hills: [[POOL.x, POOL.z, POOL.r + 3.4, -.95], ...BED.map(hollow), ...L.LAKES.map(([x, z, r]) => [x, z, r + 4, -.9]), [-27, 44, 9, 1.1], [30, -8, 12, .9], [-34, -34, 16, 1.6], [26, 4, 14, 1.2], [84, -52, 9, .8], [-20, -2, 15, 1.1]].map(([x, z, r, h]) => [x - L.MIDDLE.x, z - L.MIDDLE.z, r, h]) }); g.area = 'bw_wharf'; g.vast = true; g.plain = .32; // near and far form for each piece of 24 m (nature.js)
  const lands = [g], plateau = (name, y, h, blobs, hills = [], o = {}) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z, r] of blobs) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); } const x = (x0 + x1) / 2, z = (z0 + z1) / 2, s = K.land({ x, z, y, h, ragged: .3, blobs: blobs.map(([a, b, r]) => [a - x, b - z, r]), hills: hills.map(([a, b, r, v]) => [a - x, b - z, r, v]), ...o }); s.part = name; lands.push(s); return s; };
  const { TEMPLE } = L; for (const [name, [y, h, blobs]] of Object.entries(L.HIGHLAND)) plateau(name, y, h, blobs, name === 'upper' ? [...BED2.map(hollow), [TEMPLE.x, TEMPLE.z, TEMPLE.r + 3, -TEMPLE.deep], [30, -140, 14, 1.2], [-20, -152, 14, 1.4], [166, -140, 12, 1]] : []);
  for (const [name, [foot, ...pts]] of Object.entries(L.RIDGES)) { const blobs = []; for (let i = 0; i < pts.length; i++) { blobs.push([...pts[i], 7.4 + (i % 2)]); if (i + 1 < pts.length) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.ceil(hypot(c - a, d - b) / 8); for (let k = 1; k < n; k++) blobs.push([a + (c - a) * k / n, b + (d - b) * k / n, 7 + (k % 2) * .8]); } } plateau(name, foot + L.RIDGE, foot + L.RIDGE + 3, blobs).ridge = true; }
  for (const [name, [y, h, blobs]] of Object.entries(L.HEADS)) plateau(name, y, h, blobs).ridge = true;
  // old saves go along with the piece they stood on (settle in big.js); the wharf is a piece that stays
  C.moss = .55; C.edition = 2; C.moved = [{ key: 'wharf', from: [0, 40], r: 26, to: [0, 40] }, ...Object.entries(MOVED).map(([key, [from, r, to]]) => ({ key, from, r, to }))]; C.big = { key: 'bellwater', size: L.SIZE, passes: [], mains: L.PLACES.filter(q => q[3] !== 'main').map(([name, x, z]) => ({ key: name[0], x, z })) };
  { const part = k => lands.find(s => s.part === k); part('upper').vast = true; part('upper').plain = .32; part('eyrie').area = 'bw_shelf'; part('moor').area = 'bw_bells'; }
  const at = (x, z) => { let y = -1e9; for (const s of lands) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.sd(x, z) < 0) { const v = s.top(x, z); if (v > y) y = v; } return y > -1e8 ? y : g.top(x, z); };
  // what nobody can see, for nature.js: inside a higher terrace and under its top, where the wall of that terrace comes down to ground well away from the edge of the turtle.
  // Two metres in from its edge; its own wall, that ripples in and out, seven metres or below the ground at its foot. The deck keeps its underside, that you see from the sky
  // asked for every corner of the ground and the rock: so first which lands lie over a square of 8 m at all, and the ripples of an edge only where they could matter (deep). The answer is the same
  const deep = (s, x, z) => { const d = s.sd(x, z, undefined, 1); return d < -8 ? d : s.sd(x, z); }, over = new Map(); let many = 0; const above = (x, z) => { if (many !== lands.length) { over.clear(); many = lands.length; } const i = Math.floor(x / 8), j = Math.floor(z / 8), k = i * 4096 + j; let l = over.get(k); if (!l) over.set(k, l = lands.filter(s => s !== g && i * 8 < s.x1 && i * 8 + 8 > s.x0 && j * 8 < s.z1 && j * 8 + 8 > s.z0)); return l; };
  C.hides = (x, y, z, of) => { let any = false; const l = above(x, z); for (const s of l) if (s.y >= y + .6 && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { any = true; break; } /* nothing higher here: that is quickly said */ if (!any || deep(g, x, z) > -6 || of === g && y < g.top(x, z) - 1.5) return false; const here = l.filter(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1);
    for (const b of here) { if (b.y < y + .6 || b.top(x, z) < y + .6) continue; const d = deep(b, x, z); if (d > -2) continue; let foot = g.y < b.y && deep(g, x, z) < 0 ? g.top(x, z) : -1e9; for (const s of here) if (s !== b && s.y < b.y && deep(s, x, z) < 0) foot = Math.max(foot, s.top(x, z));
      if (foot > b.y - b.h && (b !== of || d < -7 || y < foot - 2)) return true; } return false; };
  C.lands = lands; C.ground = (x, z) => (hypot(x - MID.x, z - MID.z) < TOPR ? TOPY : at(x, z)); // SPIRE: its terrace
  K.water(POOL.x, POOL.y, POOL.z, [[0, 0, POOL.r], [-4, 3, 5], [4.5, -2.5, 5]]);
  K.water(0, -.5, 0, BED.map(([x, z]) => [x, z, 3.8])); K.water(0, UP - .5, 0, BED2.map(([x, z]) => [x, z, 3.8]));
  for (const [x, z, r] of L.LAKES) K.water(x, -.4, z, [[0, 0, r], [-r * .5, r * .4, r * .7], [r * .5, -r * .3, r * .7]]);
  K.water(TEMPLE.x, UP - 2.2, TEMPLE.z, [[0, 0, TEMPLE.r]]); K.water(BASIN.x, BELLS + .05, BASIN.z, [[0, 0, BASIN.r]]);
  K.falls(69, UP - .4, -69.4, 6, UP, 0); K.falls(121, GORGE - .2, -201.4, 7, GORGE - UP, 0); K.water(SEEP.x, SEEP.y, SEEP.z, [[0, 0, SEEP.r]]); K.falls(SEEP.wall, UP - .25, SEEP.z, 1.1, UP - .25 - SEEP.y, PI / 2);
  for (const k of ['lakes', 'garden', 'temple', 'wood', 'bay']) K.path(2.8, ...L.ROADS[k]); K.path(2.6, ...L.ROADS.fields); K.path(2.6, ...L.ROADS.gorge.slice(0, 13)); K.path(2.6, ...L.ROADS.gorge.slice(15, 18)); K.path(2.6, ...L.ROADS.bells.slice(1, 5)); K.path(2.4, ...L.ROADS.bells.slice(5, 9)); K.path(2.6, ...L.ROADS.bells.slice(9)); K.path(1.7, ...OUTER);
  // a slope from one place to another, whichever way it goes: a: [x, z, y] its foot, b: its head
  const slope = (a, b, w, o = {}) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), s = K.ramp((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.abs(dx) * .5 + Math.abs(dz / l) * w), (Math.abs(dz) * .5 + Math.abs(dx / l) * w), a[2], b[2], { ...none, h: .5, name: 'slope', ...o }); s.lhx = w; s.lhz = l / 2; s.ux = dx / l; s.uz = dz / l; return s; };
  C.slopes = {}; for (const [k, [a, b]] of Object.entries(L.SLOPES)) C.slopes[k] = slope(a, b, k[0] === 'l' ? 1.9 : 2.3);
  // the ledge where the way up the wall of the gorge turns, and the hanging bridge from wall to wall
  K.box(135.6, 14, -186, 4.4, 2.2, { ...none, h: .5, name: 'ledge', tread: true }); K.box(140, GORGE, -154.4, 4.2, 1.8, { ...none, h: .5, name: 'ledge', tread: true });
  { const H = L.HANGING; K.box(H.x, H.y, H.z, H.hx, H.w, { ...none, h: .3, name: 'hanging', tread: true }); for (const s of [-1, 1]) K.box(H.x, H.y + .9, H.z + s * (H.w + .08), H.hx - 1.5, .08, { ...none, h: .9, name: 'rail' }); }
  // ---- the bridge: up, level, down
  { const B = BRIDGE; slope([B.x - B.hx, B.z, B.foot], [B.x - 5, B.z, B.foot + B.y], B.w); K.box(B.x, B.foot + B.y, B.z, 5.05, B.w, { ...none, h: .4, name: 'bridge' }); slope([B.x + B.hx, B.z, B.foot], [B.x + 5, B.z, B.foot + B.y], B.w);
    for (const s of [-1, 1]) K.box(B.x, B.foot + B.y + .85, B.z + s * (B.w + .1), 5, .1, { ...none, h: .9, name: 'rail' }); }
  // ---- the split bell tower: two halves with the sky between them, a floor under the bells, and what you need to get down again
  { const T = TOWER; for (const s of [-1, 1]) K.box(T.x + s * (T.gap + 1.6), T.y + T.h - .4, T.z, 1.6, 2.6, { ...none, h: T.h - .4, wall: true, name: 'tower' });
    K.box(T.x, TOP, T.z, 6.4, 3.4, { ...none, h: .5, name: 'floor' });
    K.box(X('bells', -34.6), TOP - .2, Z('bells', -46), 7.8, 1.1, { ...none, h: .3, name: 'floor' }); K.box(RAIL.x, TOP - .2, RAIL.z1 - 1.4, 1.5, 1.5, { ...none, h: .3, name: 'floor' }); // along the back, to where the rail begins
    K.lift(HOIST.x, HOIST.z, HOIST.r, BELLS, TOP + 1.6, { v: 9 }).on = () => !C.still; } // it stands on the ground of the stag: in a fight nothing blows
  K.rail(RAIL.x, RAIL.z0, RAIL.z1, RAIL.y0, RAIL.y1, none);
  for (const [x, z, y] of ROOFS) { K.box(x, y, z, ROOF, ROOF, { ...none, h: .5, name: 'roof' }); const f = Math.max(-1.2, at(x, z)); K.cyl(x, y - .5, z, .38, { ...none, h: y - .5 - f, name: 'post' }); }
  // the lift that the chime opens: nothing blows there until then (echo/bellwater.js sets C.risen)
  C.risen = C.still = false; { const l = K.lift(LIFT.x, LIFT.z, LIFT.r, LIFT.y, BELLS + 3.4, { v: 8 }); l.on = () => C.risen && !C.still; C.shortcut = l; }
  // ---- what stands in the way
  const post = (x, z, r, h, name) => K.cyl(x, at(x, z) + h, z, r, { ...none, h: h + .4, name });
  for (const [name, x, z, s, a] of [...TREES, ...HIGH, ...RIM]) { K.decor(name, x, at(x, z) - .05, z, a, s); post(x, z, .36 * s, 3, 'tree'); }
  for (const [x, z] of LAMPS) if (!C.solids.some(q => (q.name === 'slope' || q.name === 'ledge' || q.name === 'hanging') && hypot(q.x - x, q.z - z) < Math.max(q.hx, q.hz) + 2) && !C.water.some(q => q.blobs.some(([a, b, e]) => hypot(q.x + a - x, q.z + b - z) < e + 1))) K.lantern(x, at(x, z), z, { yaw: 0, lit: true });
  for (const [n, x, z, s, a] of [['rock_a', -84, -30, 1, 0], ['rock_b', 90, -58, 1.2, 1], ['rock_c', 29, -22, 1.1, 2], ['rock_a', -36, -12, 1.2, 3], ['rock_b', 16, 33, .9, 4], ['rock_a', -30, -198, 1.2, 1], ['rock_b', -4, -216, 1.3, 2]]) { K.decor(n, x, at(x, z) - .1, z, a, s); post(x, z, .9 * s, .9, 'rock'); }
  for (const [x, z] of [[-17, 30], [-24, 24], [-6, 33], [6, 33], [34, -2], [-14, -1], [-40, -20], [-52, 4]]) K.decor('flowers', x, at(x, z), z, x, 1);
  for (const [x, z, hx, hz, h] of [[-7.5, 44.5, 1.1, 1.1, 1.2], [-9.6, 42.6, .8, .8, .9], [8.6, 45, 1.6, .8, .8]]) K.box(x, h, z, hx, hz, { ...none, h: h + .3, name: 'crate' });
  for (const [x, z, r] of ROOTS) post(x, z, r, .52, 'root');
  K.cyl(-6.6, 9, 48.5, .3, { ...none, h: 9.3, name: 'mast' });
  { const [x, z] = LIFT.chime; K.cyl(x, BELLS + 2, z, .3, { ...none, h: 2.2, name: 'chime' }); }

  C.late = () => { if (C.late.done) return; C.late.done = true; raise(C); }; // SPIRE

  // ---- where you begin, and where you stand again after a fall
  C.start = { x: 0, y: 0, z: 40, yaw: PI }; C.jetty = { x: 0, y: 0, z: 50, yaw: 0 }; harbour(C, 'bellwater'); turtle(C, { ...L.MIDDLE, y: 0, size: L.SIZE, yaw: 0, rim: .43 });
  for (const [x, z] of [[0, 40], ...L.LEGS.filter(l => l.id !== 'bay' && l.id !== 'bells').map(l => l.pts.at(-1)), [54.5, -223.5], [STAND.x, STAND.z]]) K.checkpoint({ x, y: x === L.HANGING.x ? GORGE : at(x, z), z, hx: 3, hz: 3 });
  const AREA = [['bw_wharf', 0, 30, 'meadow'], ['bw_marsh', -134, -34, 'mist'], ['bw_village', -154, -166, 'golden'], ['bw_orchard', -20, -112, 'morning'], ['bw_grove', 166, -112, 'dusk'], ['bw_gorge', 120, -158, 'mist'], ['bw_bridge', 122, -174, 'windy'], ['bw_shelf', 50, -228, 'windy'], ['bw_bells', STAG.x, STAG.z, 'mist'], ['bw_spire', MID.x, MID.z - 20, 'windy']];
  const TUNE = { bw_wharf: 'camp', bw_marsh: 'falls', bw_village: 'ember', bw_orchard: 'meadow', bw_grove: 'grove', bw_gorge: 'falls', bw_bridge: 'crags', bw_shelf: 'crags', bw_bells: 'moon', bw_spire: 'crags' }; // which of the tunes of echo/music.js, with its birds and leaves
  C.big.regions = C.areas = AREA.map(([key, x, z, mood]) => ({ key, x, y: key === 'bw_bridge' ? GORGE : key === 'bw_spire' ? 4 : at(x, z), z, r: 24, mood, tune: TUNE[key], name: 'area_' + key }));
  // a region is broader than one round spot: more middles for the same name
  const wide = C.areas.concat([['bw_wharf', -40, 0], ['bw_wharf', 30, -30], ['bw_wharf', 84, -20], ['bw_marsh', -96, -30], ['bw_marsh', -180, -40], ['bw_village', -180, -128], ['bw_village', -140, -128], ['bw_orchard', -60, -140], ['bw_orchard', 28, -112], ['bw_grove', 100, -110], ['bw_grove', 130, -100], ['bw_grove', 190, -140], ['bw_shelf', 82, -188], ['bw_bells', -20, -226], ['bw_spire', 180, -40], ['bw_spire', 130, -10], ['bw_spire', 140, -56]].map(([key, x, z]) => ({ ...C.areas.find(a => a.key === key), x, z })));
  C.areaAt = (x, z) => { let b = C.areas[0], d = 1e9; for (const a of wide) { const e = hypot(a.x - x, a.z - z); if (e < d) { d = e; b = a; } } return C.areas.find(a => a.key === b.key); };
  C.trails.push({ from: 'bw_wharf', to: 'bw_bells', w: 2.8, pts: ROAD.map(([x, z]) => [x, at(x, z), z]) }); C.trails.push({ from: 'bw_wharf', to: 'bw_spire', w: 2.8, pts: BAY.map(([x, z]) => [x, at(x, z), z]) });

  // ---- four small hunts beside the road, and a few things that lie there
  const home = (n, area, x, z, r, slots, kind) => C.homes.push({ id: 'bw_' + n, area, x, y: at(x, z), z, r, slots, kind });
  [['bend', 'meadow', -44, 8, 2.6, 2, 'grass'], ['reeds', 'falls', -138, -44, 2.6, 3, 'grass'], ['maple', 'grove', 204, -104, 2.8, 2, 'wood'], ['mist', 'crags', ...to('eyrie', 33, -32), 2.6, 2, 'grass'],
    // MONSTERS: more of them beside the road; none on the ground of the stag, none in the village and round the temple
    ['by', 'meadow', 22, 2, 2.6, 2, 'grass'], ['dune', 'meadow', -26, -32, 2.6, 2, 'grass'], ['weir', 'meadow', 92, -14, 2.8, 3, 'grass'], ['bank', 'meadow', 36, -20, 2.4, 2, 'grass'], ['marsh', 'falls', -100, -22, 2.4, 3, 'grass'], ['edge', 'falls', -166, -34, 2.6, 2, 'grass'], ['ford', 'falls', 116, -166, 2.6, 3, 'grass'], ['leaves', 'grove', 34, -132, 2.6, 2, 'wood'],
    ['row', 'grove', 100, -92, 2.6, 3, 'wood'], ['foot', 'ember', 160, -178, 2.6, 2, 'grass'], ['far', 'ember', 162, -192, 2.6, 2, 'grass'], ['under', 'ember', 88, -188, 2.6, 2, 'grass'], ['shelf', 'crags', ...to('eyrie', 48, -38), 2.2, 2, 'grass'], ['north', 'crags', -8, -222, 2.6, 2, 'grass'], ['bush', 'grove', 134, -136, 2.6, 2, 'grass']].forEach(q => home(...q));
  const mine = C.finds.length; spire(K, C); const extra = C.finds.splice(mine); // SPIRE: before the seal
  for (const h of C.homes) { h.busy = 1; if (h.id === 'bw_mist' || h.id === 'bw_shelf') h.fierce = false; } // never empty, and always back (echo/rules/wilds.js); these two stand by the road up to the bells: they do not attack first
  [['', 10, 37], ['', ...to('croaker', -42, 3)], ['crystal', -186, -186], ['', ...to('plough', 52, 19)], ['crystal', ...to('eyrie', 47, -36)], ['', ...to('bells', -33, -38)]].forEach(([kind, x, z], i) => kind && C.finds.push({ id: 'bw_f' + (i + 1), area: 'camp', kind, x, y: at(x, z) + .05, z })); extra.forEach((f, i) => f.kind && C.finds.push({ ...f, id: 'bw_f' + (7 + i) })); // '': a number that is used no more

  // ---- Bellhart. notice, begins: metres at which it lifts its head, and at which it comes (combat/lair.js)
  C.guards.push({ id: 'bellhart', giant: true, x: STAG.x, y: STAG.y, z: STAG.z, yaw: PI, stand: { ...STAND, yaw: atan2(STAG.x - STAND.x, STAG.z - STAND.z) }, r: STAG.r, name: ['Bellhart', '钟鹿'], team: [['bellhart', GIANT.bellhart.level]], notice: 10, begins: 6 });
  // ---- Pearl Croaker, at the east side of its pool: clear of the rail. The road goes round it: it only comes when you wade in
  { const { x, z } = TOAD, sx = x - 3, sz = z + 8.6; C.guards.push({ id: 'croaker', giant: true, x, y: at(x, z), z, yaw: 0, stand: { x: sx, y: at(sx, sz), z: sz, yaw: atan2(x - sx, z - sz) }, r: 15, name: ['Pearl Croaker', '珠蟾'], team: [['croaker', GIANT.croaker.level]], notice: 8, begins: 5.2 }); }
  // ---- Maple Plough, north of the road through the grove: who keeps to the road is left alone, and past the grove goes the outer road
  { const { x, z } = BOAR, sx = x - 4.6, sz = z + 6.6; C.guards.push({ id: 'plough', giant: true, x, y: at(x, z), z, yaw: 0, stand: { x: sx, y: at(sx, sz), z: sz, yaw: atan2(x - sx, z - sz) }, r: 15, name: ['Maple Plough', '枫犁'], team: [['plough', GIANT.plough.level]], notice: 7, begins: 4 }); }
  country(K, C, { at, near, STAG });
  hotpot(K, C, at); // HOTPOT: after everything else, before the seal
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 320, zones: [{ key: 'bellwater', z1: 200, z0: -340 }] });
  hideFood(C, 'bellwater'); // FOOD
  meadow(K, C, { at, near }); // last: nothing else changes its place
  layFoes(C, 'bellwater', at);
  return C;
}

// ------------------------------------------------------------------ the words: English and Chinese
export const TEXTS = {
  ...SPIRE,
  'area.bw_wharf': ['Bellwater Wharf', '钟水码头'], 'area.bw_marsh': ['Reed Lakes', '芦苇湖'], 'area.bw_bridge': ['Hanging Bridge', '悬桥'], 'area.bw_village': ['Terrace Village', '梯田村'], 'area.bw_orchard': ['Bell Orchards', '铃花果园'], 'area.bw_gorge': ['Waterfall Gorge', '飞瀑峡'], 'area.bw_grove': ['Maple Scar', '枫痕林'], 'area.bw_shelf': ['The Eyrie', '云崖'], 'area.bw_bells': ['Twin Bells', '双钟台'],
  'bw.tracks': ['Hoofprints. Very big ones.', '蹄印，好大的蹄印。'], 'bw.bell': ['A bell rings behind the cliffs', '崖后传来钟声'], 'bw.grove': ['The broken branches point this way', '折断的树枝指向这边'],
  'bw.villager': ['Someone from Bellwater', '钟水乡人'], 'bw.v1': ['The barley is nearly ripe. You can smell it from the lakes.', '大麦快熟了，在湖边都能闻到。'], 'bw.v1b': ['Behind the orchard is a gate with stairs down to the pastures. The bar is on our side.', '果园后头有道门，下去就是牧场。门闩在我们这一边。'],
  'bw.v2': ['Mind the well, the bucket has a will of its own.', '小心那口井，水桶脾气大。'], 'bw.v2b': ['In the old wood the mushrooms glow. Nobody needs a lamp there.', '老林子里的蘑菇会发光，不用点灯。'], 'bw.v3': ['And then the bell sounded, all by itself!', '然后钟就自己响了！'], 'bw.v3b': ['When the mist hangs low, you hear the stag before you see him.', '雾低的时候，先听见鹿，才看得见它。'],
  'bw.v4': ['You tell that story every day.', '这故事你天天讲。'], 'bw.v4b': ['My grandmother remembers the temple when it was dry.', '我奶奶还记得神殿没被淹的时候。'], 'bw.v5': ['Shh. The big frog is asleep, further along.', '嘘，前面那只大蛙在睡觉。'], 'bw.v5b': ['Living on the water, your feet are never bored.', '住在水上，脚丫子从不无聊。'],
  'bw.v6': ['They follow whoever walks slowly.', '谁走得慢，它们就跟着谁。'], 'bw.v6b': ['Twenty feet of wool and not one thought. Lovely animals.', '一身厚毛，什么都不想，真可爱。'],
  'bw.ring': ['Ring', '敲钟'], 'bw.chime': ['Wind chime', '风铃'], 'bw.lift': ['The lift is open. You can always take it back up.', '升风打开了，以后可以直接上来。'], 'bw.crew': ['Heave! The sail goes up before dusk.', '用力！天黑前把帆升起来。'], 'bw.crew2': ['The bells sounded by themselves, all night.', '昨晚钟自己响了。'], 'bw.talk': ['Talk', '聊聊'], 'bw.crewname': ['Repair crew', '修船工'],
  'bw.won': ['The bells are quiet now. Bell core: +{n} dust', '钟声安静了。钟心：+{n} 星尘'], 'bw.back': ['Bellhart went back to its water', '钟鹿回到水边了'], 'bw.home': ['The draught by the tower takes you to the rail and the roofs home', '塔边的上升风带你去滑轨和屋顶，从那里回家'],
  'bw.wonboar': ['The grove is quiet. Lacquer tusk: +{n} dust', '枫林安静了。漆牙：+{n} 星尘'],
  'bw.pool': ['Something big breathes between the lilies', '睡莲之间有个大家伙在呼吸'], 'bw.wonfrog': ['The pool is quiet. Wet pearl: +{n} dust', '水潭安静了。湿珍珠：+{n} 星尘'],
  'bw.later': ['Not counted yet. It is waiting for the connection.', '还没有记录，正在等待网络。'],
};
