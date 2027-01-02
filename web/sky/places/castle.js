// WOLKENTUIN, the lands: the sky castle on its own lion turtle. A village at the rim, a gate with a knight, and over the lake a rock that
// hangs in the air with a castle on it. You climb up in front of it: stones over the lake, a tower with a path and steps, a door that lies there as a bridge,
// a beam that turns, floating stones, a second tower, a rope, and at the end the backs of the cloud whales. Nothing on the way up ever goes away: it only drifts a little.
//
// How to read it: x is east, z is south, y is up. The castle hangs behind the lake with its middle in RC. Angles round a tower: 0 = south, 90 = east,
// 180 = north, 270 = west. The floors of the castle: F0 the ground floor, F1 the first, F2 the roof terrace, F3 the room of the princess.
// For the picture: a solid with look 'none' is the body of a model in C.decor. Models: assets/castle.pack (art/sky/castle.py), sizes in PIECES.
//   C.fall      there is no net and no place that keeps you: you fall all the way and run on; past the rim a warm wind brings you back (sim.js calls it)
//   C.late()    call it when the picture is built: what nature.js would take for an island (the winding stairs, the round wall)
//   C.plan      where everything is, for echo/castle.js;  C.way  the way up, for the walker in tests/sky/castle.test.mjs
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { createKit, hideFood, PARK } from '../kit.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { lay } from './discover.js';
import { GIANT } from '../echo/rules/giants.js';
import { turtle, lawn } from './turtle.js';
import { shore } from './rim.js';
import { harbour } from './harbour.js'; // ship
import { layFoes } from './foes.js';
import { demonCastle, TEXTS as DEMON, EDGE } from './demon.js'; // DEMON: the way to the demon castle, west of the island

const DT = 1 / 60;
export const WORLD = 1, PACK = 'castle';
const box = (hx, hz, h, note = '') => ({ kind: 'box', hx, hz, h, note }), cyl = (r, h, note = '') => ({ kind: 'cyl', r, h, note }), none = (note = '', o = {}) => ({ kind: 'none', note, ...o });
export const PIECES = {
  // the climb. What you stand on: the top is y = 0
  sk_rock: cyl(1.6, 2.6, 'floating stone, flat top with grass'), sk_isle: cyl(3.6, 4.5, 'small floating island'),
  sk_seat: box(1.25, 1.25, 0.35, 'a red board, wide enough for two'), sk_step: cyl(1.3, 0.5, 'round step in a tower wall, tail to -z'), sk_ram: cyl(0.95, 2, 'lacquered drum that sticks out of the wall, to +z'),
  sk_spiral: none('the path round the first tower, 280 degrees, 7.8 up'), sk_door: none('temple door that lies flat: from the hinge x = 0 to x = 7.6'), sk_beam: box(7, 0.7, 0.5, 'beam that turns about its middle'),
  sk_deck: box(2, 2, 0.5, 'stone balcony'), sk_butt: box(0.45, 2.1, 9, 'buttress for wall jumps'), sk_ledge: cyl(1.15, 0.4, 'stone ledge on two brackets; the wall is at -z'),
  sk_bell: none('bell in a little frame: it rings when you pass'), sk_puff: cyl(1.5, 0.9, 'big velvet cushion that bounces you up'),
  sk_whale: box(2.8, 1.35, 2.2, 'cloud whale, looks to +x; you walk on its back'), sk_fluke: none('its tail, from the joint to -x: it goes up and down'), sk_fin: none('one fin, from the shoulder to +z'),
  // the castle from outside, the village, and the room at the top. Rooms indoors (ci_...) are put up by echo/castle.js: only the ones you can see
  ck_rock: none('the rock, r 24.6, 27 deep, top y = 0'), ck_keep: none('the big house: outer walls, windows, terrace; origin in the middle of the ground floor'), ck_turret: none('corner tower; origin 10 m up'), ck_capb: none('its roof, blue; same origin'), ck_capr: none('red'),
  ck_spire: none('slender tower with a pointed foot'), ck_tipb: none('its roof, blue'), ck_tipr: none('red'), ck_gate: none('gate house, looks to +z'), ck_bridge: none('bridge along -z, 9 long'), ck_hut: none('house over a stair, door to +x'),
  ck_ptower: none('tower of the princess; origin: the floor of her room'), ck_great: none('a great tower; origin: its middle, the top 19.6 higher'), ck_open: none('its open round roof, r 5: you walk on it'), ck_shaft: none('the wall behind the two buttresses'), ck_well: none('well'), ck_grid: none('gate of iron bars, 2.6 x 3.1; it goes up'), ci_top: none('her room'),
  cv_housea: none('house 5.2 x 4.4'), cv_houseb: none('house 6.2 x 5'), cv_gate: none('gate of the village, 5 wide'), cv_stall: none('market stall'), cv_bench: none('bench, 1.9 wide, the seat at 0.44; you sit looking to +z'),
};

// F0 says how high the castle is, DZ how far it hangs behind the lake; everything in it and on it goes along. BEAT: the clock of the climb, in seconds: everything that drifts takes a few beats.
export const F0 = 78, F1 = F0 + 6.4, F2 = F0 + 15.2, F3 = F0 + 29, DZ = -45, LAKE = [0, -30], RC = [0, LAKE[1] + DZ], BEAT = 5, TAU = Math.PI * 2, PI = Math.PI;

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 11 + (0.5 - level) / 7919, level }), { C, decor, lantern } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.guards = [];
  C.live = ['./echo/castle.js', 'createCastle'];
  C.texts = { ...TEXTS, ...DEMON };

  // ---------------------------------------------------------- the lawn on the shell
  const flat = (x, z, r) => [x, z, r];
  const g = K.land({ x: 0, y: 0, z: 0, blobs: [...lawn(1).map(([x, z, r]) => [z, x, r]), ...shore('castle', 3.5, 4.5)], hills: [[-34, 34, 13, 2.2], [36, 30, 12, 1.8], [-38, -8, 13, 2.6], [40, -14, 12, 2.4], [0, -30, 19, -1.3], [14.6, DZ - 8.4, 9, -1], [26, 58, 9, 0.9], [-24, 60, 9, 0.8]], h: 8, ragged: 0.2 }); g.area = 'castle'; void flat;
  turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: PI / 2 });
  const top = (x, z) => g.top(x, z), put = (name, x, y, z, o = {}) => { const s = PIECES[name]; return s.kind === 'cyl' ? K.cyl(x, y, z, o.r || s.r, { look: name, h: s.h, ...o }) : K.box(x, y, z, s.hx, s.hz, { look: name, h: s.h, ...o }); };
  const body = (x, y, z, r, h, o = {}) => K.cyl(x, y, z, r, { look: 'none', h, ...o }), block = (x0, z0, x1, z1, y, h, o = {}) => K.box((x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, { look: 'none', h, ...o });
    const tree = (name, x, z, s = 1.4, y = top(x, z)) => { decor(name, x, y, z, x * 7 + z, s); body(x, y + 2.2 * s, z, 0.26 * s, 2.2 * s + 0.3); };
  const thing = (name, x, z, yaw = 0, s = 1, y = top(x, z), o = {}) => decor(name, x, y, z, yaw, s, o);
  const count = {}, id = (k, a) => { count[k + a] = (count[k + a] || 0) + 1; return 'cs_' + k + a + count[k + a]; };
  const home = (kind, area, x, z, y, r = 2.4, slots = 2) => C.homes.push({ id: id('', area), area, x, y, z, r, slots, kind });
  const KIND = { c: 'crystal', d: 'dumpling', x: 'chest' }, find = (k, x, y, z) => { const n = id('f_', 'castle'); if (k !== '-') C.finds.push({ id: n, area: 'castle', kind: KIND[k], x, y, z }); } /* '-': a number that is used no more */;
  const bells = [], rest = (key, x, y, z, r = 2.4) => bells.push({ key, x, y, z, r }); // bells ring when you pass, that is all they do

  // ---------------------------------------------------------- the rim and the village
  C.jetty = { x: 0, y: 0, z: 72, yaw: 0 }; harbour(C, 'castle'); C.start = { x: 0, y: 0, z: 63, yaw: PI }; K.checkpoint({ x: 0, y: 0, z: 63, hx: 3, hz: 3 }); rest('rim', 0, 0, 63, 3);
  K.path(4, [0, 73], [0, 60], [1.5, 50], [-1, 40], [0, 30], [0, 22], [0, 10]); K.path(2.4, [-1, 42], [-14, 41], [-20, 36]); K.path(2.4, [0, 38], [13, 40], [19, 36]);
  K.water(0, -0.35, LAKE[1], [[0, 0, 13], [8, 6, 8], [-7, 5, 8], [0, 12, 7], [13, 18, 6]]); K.water(14.6, -0.3, DZ - 9, [[0, 0, 4.4], [4, 2.4, 3], [-4, 1.6, 2.6]]);
  for (const [x, z] of [[-3, 56], [3, 56], [-3.4, 46], [3.4, 45], [-3, 34], [3, 34], [-3.4, 25], [3.4, 25], [-14, 43.4], [13, 42.4]]) lantern(x, top(x, z), z, { yaw: x > 0 ? PI : 0 });
  for (const [n, x, z, s] of [['tree_round', -12, 58, 1.5], ['tree_gold', 14, 55, 1.6], ['tree_round', 25, 50, 1.7], ['tree_maple', -26, 50, 1.6], ['tree_round', -34, 40, 1.8], ['tree_round', 35, 38, 1.7], ['tree_gold', -30, 22, 1.5], ['tree_round', 31, 18, 1.6], ['tree_maple', 45, 14, 1.7], ['tree_round', -43, 4, 1.7], ['tree_round', -40, -26, 1.8], ['tree_gold', 41, -32, 1.7], ['tree_round', -20, -56, 1.6], ['tree_round', 22, -58, 1.6], ['tree_round', -14, 20, 1.3], ['tree_round', 15, 19, 1.3]]) tree(n, x, z, s);
  for (const [x, z, s] of [[-7, 60, 1], [8, 61, 1.1], [-20, 47, 1.2], [20, 45, 1], [-9, 30, 1], [9, 30, 1.1], [-24, 30, 1.2], [26, 26, 1], [-12, 12, 1.1], [13, 11, 1], [-28, -40, 1.2], [30, -44, 1.1]]) decor('bush', x, top(x, z), z, x + z, s);
  for (const [x, z] of [[-5, 52], [6, 50], [-8, 36], [8, 34], [-16, 32], [18, 31], [-6, 16], [7, 15], [-22, 12], [23, 10], [-36, -30], [38, -31], [-12, -52], [10, -54]]) decor('flowers', x, top(x, z), z, x, 1.2);

  for (const [n, x, z, yaw, r] of [['cv_houseb', -22.5, 33.5, 0.75, 2.9], ['cv_housea', 21.5, 32.5, -0.7, 2.6], ['cv_houseb', 13.5, 46.5, -2.5, 2.9], ['cv_housea', -13.5, 47.5, 2.4, 2.6], ['cv_housea', -29, 43, 1.5, 2.6], ['cv_housea', 27.5, 42, -1.6, 2.6]]) { decor(n, x, top(x, z), z, yaw); body(x, top(x, z) + 4.6, z, r, 5); }
  decor('ck_well', -9.5, top(-9.5, 38.2), 38.2, 0.3); body(-9.5, top(-9.5, 38.2) + 0.8, 38.2, 1.1, 1.2); decor('cv_stall', 9, top(9, 36.4), 36.4, -0.5); body(9, top(9, 36.4) + 0.9, 36.4, 1.1, 1.2);
  decor('cv_gate', 0, top(0, 21), 21, 0); for (const q of [-1, 1]) { body(q * 3.8, top(0, 21) + 8, 21, 1.3, 9); block(q * 4.8, 20.75, q * 8, 21.25, top(0, 21) + 2, 2.6); }

  // ---------------------------------------------------------- the way up. way: what the walker (and a guide) goes to, one after the other
  // Nothing here ever goes away and nothing pushes you: steps stand still, stones and whales only drift, slowly, by one clock. Every part asks a little more than the
  // one before it (part: its name, for the table of tests/sky/castle_human.mjs). No nets, no places that keep you: who falls, falls.
  const way = C.way = []; let part = ''; const go = (s, o = {}) => { way.push({ s, part, ...o }); return s; }, wave = (t, sec, ph = 0) => Math.sin((t / sec + ph) * TAU);
  // 1  over the lake: wide stones close together, one easy jump each; two of them float a little, and four broad red boards
  part = '1 stones'; const stones = [[0, 1.2, 4, 2.6], [6, 2.3, 2.4, 2.4], [12, 3.4, 0.4, 2.4], [18, 4.4, 1.6, 2.3], [24, 5.4, 4, 2.3], [30, 6.3, 4.4, 2.3]];
  stones.forEach(([x, y, z, r], i) => { const s = put('sk_rock', x, y, z, { r, h: 2.6 * r / 1.6 }); if (i === 3) s.move = (t, o) => { o.y += 0.3 * wave(t, 10); }; if (i === 4) s.move = (t, o) => { o.z += 0.9 * wave(t, 12, 0.3); }; go(s); if (i === 1 || i === 2) find('-', x, y, z); });
  [[35.8, 7.3, 2], [39.3, 8.3, -2.8], [39.6, 9.4, -8.6], [37, 10.6, -14.4]].forEach(([x, y, z], i) => { const s = put('sk_seat', x, y, z, { hx: 1.7, hz: 1.7, h: 0.42 }); s.move = (t, o) => { o.y += 0.16 * wave(t, 8, i * 0.3); }; go(s); });

  // 2  the first tower. A path winds up round it, with drums that stick out of the wall (hop over them or walk round them); then steps in the wall that stay where they are
  part = '2 first tower'; const A = { x: 28, z: -19, r: 4.6, y: 32 }, B = { x: -28, z: -26, r: 4.6, y: 64 }, tower = q => { decor('ck_great', q.x, q.y - 19.6, q.z, q.x, 1); decor('ck_open', q.x, q.y, q.z, 0, 1); body(q.x, q.y, q.z, q.r, 40, { wall: true }); body(q.x, q.y + 0.02, q.z, 5, 0.5); };
  tower(A); tower(B); const rad = a => a * PI / 180, ring = (q, a, r) => [q.x + r * Math.sin(rad(a)), q.z + r * Math.cos(rad(a))];
  const L = { x: A.x, z: A.z, a0: 76, a1: -204, y0: 11.8, y1: 19.6, r0: 4.5, r1: 6.5 }; // from a0 (east) over the south side to a1
  for (const a of [10, -75, -160]) { const [x, z] = ring(A, a, 4.8), y = L.y0 + (L.y1 - L.y0) * (a - L.a0) / (L.a1 - L.a0); K.cyl(x, y + 0.8, z, 0.55, { look: 'sk_ram', h: 1.16, yaw: rad(a) }); }
  go(null, { path: true, aim: ring(A, L.a0 - 10, 5.6) }); go(null, { path: true, along: { ...L, r: 5.95 } }); decor('sk_spiral', A.x, L.y0, A.z, 0, 1);
  const step = (q, a, y, r) => { const [x, z] = ring(q, a, q.r + r); return K.cyl(x, y, z, r, { look: 'sk_step', h: 0.5, yaw: rad(a) }); };
  for (let i = 0; i < 7; i++) go(step(A, -252 - 50 * i, 21.1 + 1.56 * i, 1.5));
  const roofA = C.solids.find(s => s.x === A.x && s.r === 5 && s.z === A.z); go(roofA); rest('tower', A.x, A.y, A.z, 2.6);

  // 3  the door of a temple that lies there as a bridge, and a beam that turns slowly
  part = '3 door and beam'; const door = { x: 12.4, y: 33.5, z: -17.6, L: 7.6 }; decor('sk_door', door.x, door.y, door.z, 0, 1); go(block(door.x, door.z - 1.35, door.x + door.L, door.z + 1.35, door.y, 0.45));
  const p1 = go(put('sk_rock', 10.2, 33.9, -17.6, { r: 2.5, h: 3.6 })); find('c', p1.x, p1.y, p1.z);
  const H = { x: -3.6, y: 35, z: -14, L: 7.8 }; K.cyl(H.x, H.y - 0.02, H.z, 1.2, { look: 'none', h: 2 }); const beam = K.box(H.x, H.y, H.z, H.L, 1, { look: 'sk_beam', h: 0.5, spin: TAU / 36, turns: true }); decor('sk_rock', H.x, H.y - 0.45, H.z, 1, 0.8);
  go(beam, { ride: true });

  // 4  floating stones: one goes round, some go up and down, some from side to side. Never far, never fast
  part = '4 floating stones'; const drift = (x, y, z, r, move, o = {}) => go(put('sk_rock', x, y, z, { r, h: r * 1.6, move }), o);
  drift(-14.4, 36.7, -6, 2, (t, o) => { o.x += 1.2 * wave(t, 12, 0.25); o.z += 1.2 * wave(t, 12); }, { off: true });
  drift(-21.8, 38.5, -1.4, 1.9, (t, o) => { o.y += 0.8 * wave(t, 10, 0.1); });
  drift(-29.4, 40.3, 0.6, 1.9, (t, o) => { o.x += 1.2 * wave(t, 12, 0.45); });
  drift(-35.6, 42.2, -5.6, 1.9, (t, o) => { o.y += 0.8 * wave(t, 10, 0.6); });
  drift(-34.4, 44.2, -13.4, 1.9, (t, o) => { o.z += 1.1 * wave(t, 12, 0.7); });

  // 5  the second tower: the steps are smaller and higher here; then up between two walls
  part = '5 second tower'; { const [x, z] = ring(B, -20, B.r + 1.1), s = K.cyl(x, 46.2, z, 1.35, { look: 'sk_ledge', h: 0.4, yaw: rad(-20) }); go(s); find('-'); rest('second', x, 46.2, z, 1.2); }
  [-84, -148, -212, -274].forEach((a, i) => go(step(B, a, 48.2 + 1.95 * i, 1.55)));
  const bx = B.x + 3.1, bz = B.z + 6.7, FL = 55.4, floor5 = go(K.box(bx + 0.9, FL, bz + 1.3, 3.3, 3.4, { look: 'sk_deck', h: 0.5 }), { aim: [bx + 3.5, bz + 0.4] }); go(floor5, { stroll: true, aim: [bx, bz + 3.6] }); find('-', bx, FL, bz + 3.4);
  const w1 = put('sk_butt', bx + 2.05, FL + 10.6, bz, { h: 11.5, wall: true }), w2 = put('sk_butt', bx - 2.05, FL + 7.6, bz, { h: 8.5, wall: true }); block(bx - 2.5, bz - 2.3, bx + 2.5, bz - 1.9, FL + 10.6, 11, { wall: true }); decor('ck_shaft', B.x, FL + 3.2, B.z, 0, 1);
  const bal = K.box(bx - 5, FL + 7.6, bz - 0.2, 2.5, 2.3, { look: 'sk_deck', h: 0.6 }); go(bal, { walls: [w2, w1] }); const roofB = C.solids.find(s => s.x === B.x && s.r === 5 && s.z === B.z); go(roofB); rest('high', B.x, B.y, B.z, 2.6); find('c', B.x, B.y, B.z);

  // 6  a rope over the deep. It swings slowly, and whoever comes near it in the air has it (grab: how much wider than usual). echo/castle_guide.js shows how: arrows, a ring, an arc
  part = '6 rope'; decor('sk_rock', -25.4, 76 + 2.6, -36, 1, 1.05); const V6 = K.vine(-25.4, 76, -36, 10.4, { amp: 0.5, w: TAU / 6, ph: 0, look: 'rope' }); V6.grab = 1.9; V6.wide = 1.9; go(V6, { vine: true, to: 1 });
  const n1 = go(put('sk_rock', -21, 64.6, -47.6, { r: 3.1, h: 4 }), { off: true }); V6.face = { x: n1.x, z: n1.z }; const rope6 = { v: V6, from: roofB, to: n1, sec: 6, good: [0.7, 1.6] }; // good: from when till when in every swing one press brings you to the stone

  // 7  three stones that drift: they are always there, but wait till they come to you
  part = '7 drifting stones'; drift(-10.6, 67.7, -47, 1.7, (t, o) => { o.x += 1.9 * wave(t, 12); }); drift(-13.4, 69.6, -37.6, 1.65, (t, o) => { o.z += 1.9 * wave(t, 12, 0.35); }); drift(-4.4, 71.4, -34.4, 1.65, (t, o) => { o.x += 1.2 * wave(t, 12, 0.7); o.y += 1 * wave(t, 12, 0.7); });

  // 8  the cloud whales. They swim against the wind, so they hang nearly still before the castle, and you go over their backs: four young ones, over the old one to her head, up in
  // the water she blows, back over four more that lie higher, with the castle before you, and with the umbrella to the green isle. They make a loop: from no whale you can glide past the last ones. A whale: its back (a solid) and its tail and fins, which are only for the picture
  part = '8 cloud whales'; C.whales = []; const whale = (x, y, z, yaw, k, sec, move, o = {}) => {
    const s = put('sk_whale', x, y, z, { hx: 2.8 * k, hz: 1.35 * (o.wide || k), h: 2.2 * k, yaw, turns: true, move }), w = o.wide || k, q = { x: 0, y: 0, z: 0 }, at = (t, u, v, n) => { q.x = x; q.y = y; q.z = z; move(t, q); const c = Math.cos(yaw), i = Math.sin(yaw); return [q.x + u * c + n * i, q.y + v, q.z - u * i + n * c]; }, ph = x * 0.13;
    const limb = (name, u, v, n, m, axis, amp, slow, rx = 0) => { const d = decor(name, x, y, z, yaw, k, { rx, sz: m, swing: { axis, ang: t => { [d.x, d.y, d.z] = at(t, u, v, n); return amp * Math.sin((t / slow + ph) * TAU); } } }); };
    limb('sk_fluke', -4.5 * k, -0.74 * k, 0, w, 'z', 0.2, sec / 4); limb('sk_fin', 1.5 * k, -1.35 * k, 1.5 * w, k, 'x', 0.22, sec / 3); limb('sk_fin', 1.5 * k, -1.35 * k, -1.5 * w, k, 'x', -0.22, sec / 3, PI); C.whales.push(s); go(s, o); return s; };
  whale(3.6, 71.8, -29.4, -0.5, 1, 12, (t, o) => { o.x += 0.9 * wave(t, 12); o.z -= 0.5 * wave(t, 12); }); rest('whales', 3.6, 71.8, -29.4, 2);
  whale(11, 72.4, -20.6, 0.35, 1.05, 12, (t, o) => { o.y += 0.7 * wave(t, 12, 0.2); });
  whale(21, 73, -16.4, -0.3, 1, 15, (t, o) => { o.z += 1.5 * wave(t, 15, 0.5); });
  whale(30.6, 73.5, -11, 0.2, 1.05, 12, (t, o) => { o.x += 1.3 * wave(t, 12, 0.1); });
  const old = { x: 41, y: 73.8, z: -6.6, yaw: -2.09, k: 2.35, wide: 1.7 }, head = [old.x + 4.4 * Math.cos(old.yaw), old.z - 4.4 * Math.sin(old.yaw)]; whale(old.x, old.y, old.z, old.yaw, old.k, 24, (t, o) => { o.y += 0.25 * wave(t, 24); }, { wide: old.wide });
  const LW = K.lift(head[0], head[1], 1.5, old.y - 0.5, 81.5, { v: 9, look: 'steam', hover: true }); go(LW, { lift: true });
  // these four are the hard bit: each lies higher than the one before, and they rise and sink like breathing. Jump when you are up and she is down; then, from the highest, one long glide to the grass
  whale(31, 76.8, 5, 3.0, 1.05, 12, (t, o) => { o.y += 0.9 * wave(t, 12, 0.4); });
  whale(20.4, 78.8, 5.4, 3.4, 0.95, 12, (t, o) => { o.y += 1 * wave(t, 12, 0.9); o.z += 0.8 * wave(t, 12, 0.1); });
  whale(12, 80.8, -3, 2.5, 0.95, 12, (t, o) => { o.y += 1.1 * wave(t, 12, 0.4); });
  whale(4, 82.8, -12, 2.2, 0.95, 12, (t, o) => { o.y += 1 * wave(t, 12, 0.9); o.x += 0.9 * wave(t, 12, 0.3); });
  // the real grass of the meadow on top
  const green = (s, o = {}) => { const l = K.land({ x: s.x, y: s.y + 0.05, z: s.z, h: 0.95, ragged: 0.1, blobs: [[0, 0, s.r - 0.45]] }); l.area = 'castle'; go([s, l], o); return s; };
  green(K.cyl(0, F0, RC[1] + 32.6, 4, { look: 'sk_isle', h: 5 }), { off: true, rest: 'gate' }); rest('gate', 0, F0, RC[1] + 32.6, 3);

  // ---------------------------------------------------------- the rock and the castle on it
  // It is written down as if it still hung over the lake; far() puts all of it DZ further.
  const far = (f, ...k) => (...a) => { for (const i of k) a[i] += DZ; return f(...a); }, body_ = far(body, 2), block_ = far(block, 1, 3), decor_ = far(decor, 3);
  body_(0, F0, LAKE[1], 24, 5); body_(0, F0 - 5, LAKE[1], 20, 7); body_(0, F0 - 12, LAKE[1], 13, 8); body_(0, F0 - 20, LAKE[1], 6, 9);
  const court = K.land({ x: 0, y: F0, z: RC[1], h: 3, ragged: 0.12, blobs: [[0, 18.2, 5.2], ...[1, -1].flatMap(q => [[q * 6.5, 17.6, 4.6], [q * 12.5, 16.6, 3.8], [q * 17.5, 12.6, 3.4], [q * 19.4, 7, 3.9], [q * 19.7, 0, 4.2], [q * 19.4, -7, 3.9], [q * 18, -12.5, 2.8]])] }); court.area = 'castle'; K.path(3.6, [0, DZ - 6.6], [0, DZ - 16.6]);
  for (const [x, z, k] of [[-5.4, -14.8, 1.1], [7.4, -11.8, 1], [-13.5, -12.6, 1.2], [19, -26, 1], [-19, -28, 1.1]]) decor_('bush', x, F0, z, x, k); for (const [x, z] of [[-3.4, -12.6], [4.6, -10.4], [-9.6, -9.4], [10, -13.6], [-18.6, -20]]) decor_('flowers', x, F0, z, x, 1.1);
  block_(-2.2, -7, 2.2, 1.4, F0, 0.7);                                      // the bridge to the gate
  const CZ = -32; decor_('ck_rock', 0, F0, LAKE[1], 0, 1); decor_('ck_keep', 0, F0, CZ, 0, 1); decor_('ck_bridge', 0, F0, 1.2, 0, 1); decor_('ck_gate', 0, F0, -16.7, 0, 1); for (const q of [-1, 1]) { body_(q * 3.9, F0 + 15, -16.2, 1.9, 16); block_(q * 2.2, -7, q * 2.5, 1.4, F0 + 0.45, 1); }
  for (const [n, x, z, s, y] of [['ck_turret', -15, -16.9, 1, 10], ['ck_turretr', 15, -16.9, 1, 10], ['ck_turretr', -15, -47.2, 1.24, 12.4], ['ck_turret', 15, -47.2, 1.24, 12.4]]) { decor_('ck_turret', x, F0 + y, z, x > 0 ? 0.6 : 0, s); decor_(n === 'ck_turret' ? 'ck_capb' : 'ck_capr', x, F0 + y, z, x > 0 ? 0.6 : 0, s); body_(x, F0 + 31 * s, z, 2.6 * s, 33 * s); }
  const spire = (n, x, y, z, s) => { decor_('ck_spire', x, F0 + y, z, x, s); decor_(n === 'ck_spire' ? 'ck_tipb' : 'ck_tipr', x, F0 + y, z, x, s); };
  for (const [n, x, y, z, s] of [['ck_spire', -20, 0, -20, 1], ['ck_spirer', -21, 0, -33, 1.1], ['ck_spire', 21, 0, -37, 1.15], ['ck_spirer', 0, 0, -52, 1.2]]) { spire(n, x, y, z, s); body_(x, F0 + y + 13 * s, z, 1.35 * s, 14 * s); }
  for (const [n, x, y, z, s] of [['ck_spire', 7.5, 9, -47.6, 1.05], ['ck_spire', -7.5, 9, -47.6, 1.05], ['ck_spirer', -15.4, 8.5, -32, 1], ['ck_spire', 15.4, 8.5, -32, 1], ['ck_spire', -20.4, -13, -14.5, 0.9], ['ck_spirer', 21.8, -12, -24, 0.9]]) spire(n, x, y, z, s);
  K.falls(14.6, F0 - 0.2, DZ - 10.6, 3.2, F0 - 0.4, 0.66); K.water(12.6, F0 + 0.03, DZ - 14.4, [[0, 0, 2], [2, 3, 1.7]]);
  const W = 0.3, DH = 3.1, G0 = F0 - 0.05; // half a wall, a door
  // a wall from one point to another (along x or z) with doors: [where along it, half its width, height]
  const wall = (x0, z0, x1, z1, y, h, doors = []) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), a0 = Math.min(ax ? x0 : z0, ax ? x1 : z1), a1 = Math.max(ax ? x0 : z0, ax ? x1 : z1), o = { wall: true }; let a = a0;
    const part = (u, v, yy, hh) => (ax ? block_(u, z0 - W, v, z0 + W, yy, hh, o) : block_(x0 - W, u, x0 + W, v, yy, hh, o));
    for (const [m, half, dh = DH] of [...doors].sort((p, q) => p[0] - q[0])) { if (m - half > a) part(a, m - half, y + h, h); part(m - half, m + half, y + h, h - dh); a = m + half; } if (a1 > a) part(a, a1, y + h, h); };
  const C0 = F1 - 0.8 - F0, C1 = F2 - 0.8 - F1; // how high the rooms are
  const X = 14.7, Z0 = -17, Z1 = -47;
  // outside, over both floors
  wall(-X, Z0, X, Z0, F0, C0, [[0, 1.7, 3.6]]); wall(-X, Z1, X, Z1, F0, C0); wall(-X, Z0, -X, Z1, F0, C0); wall(X, Z0, X, Z1, F0, C0);
  wall(-X, Z0, X, Z0, F1, C1); wall(-X, Z1, X, Z1, F1, C1); wall(-X, Z0, -X, Z1, F1, C1); wall(X, Z0, X, Z1, F1, C1);
  // ground floor
  wall(-7, -26, 7, -26, F0, C0, [[0, 1.5]]); wall(-7, Z0, -7, Z1, F0, C0, [[-39, 1.2]]); wall(7, Z0, 7, Z1, F0, C0, [[-39, 1.2]]); wall(-X, -33, -7, -33, F0, C0); wall(7, -33, X, -33, F0, C0, [[10.8, 1.3]]); wall(7, -25.6, X, -25.6, F0, C0, [[10.8, 1.3]]);
  // the floors: the hole of a staircase stays open
  const E = { x: 10.8, z: -22, half: 3.3 }, V = { x: -10.8, z: -22, half: 3.3 }, slab = (y, q) => { const o = { wall: true }, s = Math.sign(q.x), a = q.x - s * 3.5, b = s * X; block_(-b, Z1, a, Z0, y, 0.8, o); block_(a, Z1, b, q.z - 3.4, y, 0.8, o); block_(a, q.z + 3.4, b, Z0, y, 0.8, o); };
  slab(F1, E); slab(F2, V); block_(7.3, -25.4, X, -18.6, F2, 0.8, { wall: true }); block_(-X, -25.4, -7.3, -18.6, F1, 0.8, { wall: true });
  // first floor
  wall(7, Z0, 7, -26, F1, C1, [[-22, 1.2]]); wall(-7, Z0, -7, -26, F1, C1); wall(-X, -26, X, -26, F1, C1, [[-10.8, 1.3], [0, 1.5]]); wall(-8, -26, -8, Z1, F1, C1, [[-31, 1.3]]); wall(8, -26, 8, Z1, F1, C1); wall(-X, -35, -8, -35, F1, C1);
  // the terrace: a low wall round it, the little houses over the stairs, the tower of the princess
  const rim = (x0, z0, x1, z1) => block_(x0, z0, x1, z1, F2 + 1.05, 1.05, { name: 'rim' }); rim(-X - 0.3, Z0 - 0.35, X + 0.3, Z0 + 0.35); rim(-X - 0.3, Z1 - 0.35, X + 0.3, Z1 + 0.35); rim(-X - 0.35, Z0, -X + 0.35, Z1); rim(X - 0.35, Z0, X + 0.35, Z1);
  const hut = (q, door) => { const h = 4, a = 3.6; wall(q.x - a, q.z + a, q.x + a, q.z + a, F2, h); wall(q.x - a, q.z - a, q.x + a, q.z - a, F2, h); wall(q.x - a, q.z - a, q.x - a, q.z + a, F2, h); wall(q.x + a, q.z - a, q.x + a, q.z + a, F2, h, door ? [[q.z, 1.2]] : []); block_(q.x - a, q.z - a, q.x + a, q.z + a, F2 + h + 0.6, 0.6, { wall: true }); };
  hut(V, true); hut(E, false); decor_('ck_hut', V.x, F2, V.z, 0, 1); decor_('ck_hut', E.x, F2, E.z, -PI / 2, 1);
  const PT = { x: 0, z: -42, r: 3.2, out: 4.5 }; body_(PT.x, F3 - 0.6, PT.z, PT.r, F3 - 0.6 - F2, { wall: true }); body_(PT.x, F3, PT.z, PT.out, 0.6); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; body_(PT.x + Math.sin(a) * 4, F3 + 4.4, PT.z + Math.cos(a) * 4, 0.28, 4.4); } body_(PT.x, F3 + 5.4, PT.z, 4.9, 1);

  decor_('ck_ptower', PT.x, F3, PT.z, 0, 1); decor_('ci_top', PT.x, F3, PT.z, 0, 1); body_(PT.x, F3 + 17, PT.z, 2.6, 12); 
  // the great tower beside it. The festive cannon (C.cannon, echo/cannon.js) stands on the grass before the gate: you walk to it
  const T = { x: 28, z: LAKE[1] + 11, r: 4.6, y: F3 + 1 }; decor_('ck_great', T.x, T.y - 19.6, T.z, 0, 1); decor_('ck_open', T.x, T.y, T.z, 0, 1); body_(T.x, T.y, T.z, T.r, 40, { wall: true }); body_(T.x, T.y + 0.02, T.z, 5, 0.5);
  C.cannon = { x: -7.5, y: F0, z: DZ - 10.4, yaw: 0 };
  // furniture you cannot walk through: [x0, z0, x1, z1, floor, high]
  for (const [a, b, c, d, y, h] of [[-0.85, -43.2, 0.85, -33.8, F0, 0.9], [-1.7, -42.9, -1.2, -34.1, F0, 0.48], [1.2, -42.9, 1.7, -34.1, F0, 0.48], [-1.9, -47, 1.9, -45.6, F0, 5], [-12.7, -47, -8.9, -45.3, F0, 5], [-11.6, -42.1, -10, -37.9, F0, 0.9], [14, -46.4, 14.4, -33.6, F0, 2.4], [7.5, -46.2, 8.5, -44.6, F0, 1],
    [-6.5, -26, -2.3, -25.2, F1, 4.6], [2.3, -26, 6.5, -25.2, F1, 4.6], [-6.8, -17.8, 6.8, -17, F1, 4.6], [-6.8, -24.9, -6.2, -18.1, F1, 4.6], [6.2, -20.3, 6.8, -17.7, F1, 4.6], [0.3, -20.2, 2.9, -19, F1, 0.85], [-3.5, -46.7, 3.5, -42.6, F1, 0.15], [-2.8, -46.8, 2.8, -43.2, F1, 0.3], [-2.1, -46.8, 2.1, -43.8, F1, 0.45], [-0.75, -46.3, 0.75, -45, F1, 3]]) block_(a, b, c, d, y + h, h, h > 2 ? { wall: true } : {});
  for (const [x, z, r, y, h] of [[-14, -34, 0.45, F0, 1], [-14, -34.95, 0.45, F0, 1], [-14, -35.9, 0.45, F0, 1], [-5.2, -43, 0.4, F1, C1], [5.2, -43, 0.4, F1, C1], [-5.2, -37.5, 0.4, F1, C1], [5.2, -37.5, 0.4, F1, C1], [-5.2, -32, 0.4, F1, C1], [5.2, -32, 0.4, F1, C1], [-3.8, -21.5, 0.5, F1, 1.6], [-1.9, -44.2, 0.85, F3, 0.6], [2.6, -43.6, 0.5, F3, 0.62], [-3, -41.1, 0.35, F3, 1.2]]) body_(x, y + h, z, r, h);

  for (const q of [E, V, PT, T]) q.z += DZ; // from here on: where they really are

  // ---------------------------------------------------------- the winding stairs and the round wall: kind land, so only when the picture is there
  const stairs = (q, y0, y1, turns, dir) => { const { x, z, half } = q, n = Math.ceil(turns * 2), rise = (y1 - y0) / (turns * TAU);
    for (let j = 0; j < n; j++) { const s = j % 2 ? -1 : 1; // the half on the side where a runs from 0 to PI
      const sd = (px, pz) => { const dx = px - x, dz = pz - z; return Math.max(Math.abs(dx) - half, Math.abs(dz) - half, 0.55 - Math.hypot(dx, dz), -s * dir * dx); };
      const over = (px, pz) => { let a = Math.atan2(dir * (px - x), -(pz - z)) - (j % 2 ? PI : 0); if (a < -PI / 2) a += TAU; if (a > 1.5 * PI) a -= TAU; return Math.min(y1, y0 + rise * (j * PI + Math.max(0, Math.min(PI, a)))); };
      C.more({ kind: 'land', look: 'none', x, y: y0, z, h: 0.35, hx: half, hz: half, x0: x - half, x1: x + half, z0: z - half, z1: z + half, sd, top: over }); }
    C.more({ kind: 'cyl', look: 'none', x, y: y1 + 1.2, z, r: 0.6, h: y1 - y0 + 1.2 }); };
  C.late = () => { if (C.late.done) return; C.late.done = true; { // the path round the first tower: kind land too
      const w = (L.r1 - L.r0) / 2, m = (L.r1 + L.r0) / 2, along = (px, pz) => { let a = Math.atan2(px - L.x, pz - L.z) * 180 / PI; const c = (L.a0 + L.a1) / 2; a -= 360 * Math.round((a - c) / 360); return a; };
      const path = C.more({ kind: 'land', look: 'none', wall: true, x: L.x, y: L.y0, z: L.z, h: 0.7, hx: L.r1, hz: L.r1, x0: L.x - L.r1, x1: L.x + L.r1, z0: L.z - L.r1, z1: L.z + L.r1,
        sd: (px, pz) => { const a = along(px, pz), r = Math.hypot(px - L.x, pz - L.z); return Math.max(Math.abs(r - m) - w, (Math.max(a - L.a0, L.a1 - a)) * PI / 180 * r); }, top: (px, pz) => L.y0 + (L.y1 - L.y0) * Math.max(0, Math.min(1, (along(px, pz) - L.a0) / (L.a1 - L.a0))) }); for (const q of way) if (q.path) q.s = path; }
    stairs(E, F0, F1, 1.75, 1); stairs(V, F1, F2, 1.75, -1);
    C.more({ kind: 'land', look: 'none', x: PT.x, y: F3 + 0.9, z: PT.z, h: 0.9, hx: 4.5, hz: 4.5, x0: PT.x - 4.6, x1: PT.x + 4.6, z0: PT.z - 4.6, z1: PT.z + 4.6, sd: (px, pz) => Math.abs(Math.hypot(px - PT.x, pz - PT.z) - 4.3) - 0.15, top: () => F3 + 0.9 }); };

  // ---------------------------------------------------------- who lives there
  home('grass', 'meadow', -22, 26, top(-22, 26), 3, 3); home('grass', 'meadow', 24, 40, top(24, 40), 3, 2); home('grass', 'meadow', -30, -2, top(-30, -2), 3, 2); home('grass', 'falls', 27, 2, top(27, 2), 3, 2); home('water', 'falls', 0, -30, -0.4, 4, 2);
// every floor has its own, a little stronger than the one below: the last land of the ladder (echo/rules/wilds.js)
  for (const [kind, area, x, z, y, r, n] of [['wood', 'falls', 4, -40, F0, 1.8, 2], ['wood', 'falls', -8.7, -42.5, F0, 1.2, 1], ['wood', 'falls', 11, -43, F0, 2, 2], ['wood', 'falls', -4, -21.5, F0, 1.4, 1], ['wood', 'ember', -3.4, -20, F1, 1.8, 2], ['wood', 'ember', 4.5, -40, F1, 2.2, 2], ['wood', 'ember', -12.4, -29.6, F1, 1.2, 1], ['ledge', 'crags', 10, -40, F2, 2.6, 2], ['ledge', 'crags', -11.4, -40, F2, 2.4, 2]]) home(kind, area, x, z + DZ, y, r, n);
  // MONSTERS: more of them in the gardens round the castle; none before the gate, on the quay or at the dragon
  for (const [area, x, z, n] of [['meadow', -5, 47, 1], ['meadow', 11, 16, 2], ['meadow', -19, 53, 2], ['meadow', 31, 57, 2], ['meadow', -8, 14, 1], ['grove', -38, 33, 2], ['grove', -48, 18, 3], ['grove', 48, 22, 3], ['grove', 43, 42, 2], ['falls', 17.5, -8.5, 2], ['falls', -24, -26, 2], ['falls', 24, -25, 2], ['ember', 25, -44, 2], ['ember', 5, -50, 3], ['ember', -16, -50, 2], ['ember', 42, -20, 2], ['ember', -42, -44, 2]]) home('grass', area, x, z, top(x, z), 2.8, n);
  for (const h of C.homes) { h.busy = 1; if (h.area === 'meadow') h.fierce = false; } // never empty, and always back (echo/rules/wilds.js); in the village nobody attacks first: beginners walk there to the Hundred Wicks
  C.guards = [
    // who it is and with whom: echo/rules/guards.js. ring: the middle of the round and the direction you look in, so the eye stays in the room. once: he guards a door
    { id: 'cs_hall', x: 0, y: F0, z: DZ - 28.6, yaw: 0, name: ['Sir Bram', '骑士布拉姆'], once: true, ring: { x: 0.6, y: F0, z: DZ - 30.9, a: -PI / 2 } },
    { id: 'cs_throne', x: -6.6, y: F1, z: DZ - 31, yaw: PI / 2, name: ['Dame Roos', '骑士萝丝'], once: true, ring: { x: -2.2, y: F1, z: DZ - 31, a: -PI / 2 } },
    { id: 'cs_dragon', x: 0, y: F2, z: DZ - 34.5, yaw: 0, name: ['The dragon', '巨龙'], once: true, ring: { x: 0, y: F2, z: DZ - 28.6, a: PI - 0.3 } },
  ];
  for (const [k, x, y, z] of [['x', -13.8, F0, -43.5], ['-', -8.6, F0, -36], ['c', 13, F0, -35], ['-', -5, F1, -18.6], ['x', 3.4, F1, -41], ['c', 11.4, F2, -43.4], ['-', -12.6, F2, -44], ['x', 22, top(22, -48), -48], ['-', -26, top(-26, -44), -44]]) find(k, x, y, y > 9 ? z + DZ : z);

  // ---------------------------------------------------------- beside the way: cushions that bounce you up, hidden cats and two chests at the end of something difficult
  // C.side is for the walker of the test: { from, way: [goals] }
  C.cats = []; C.treasures = []; C.side = []; const cat = (x, y, z, yaw = 0) => C.cats.push({ id: 'k_castle' + (C.cats.length + 1), area: 'castle', x, y, z, yaw }), chest = (x, y, z, yaw = 0) => C.treasures.push({ id: 't_castle' + (C.treasures.length + 1), area: 'castle', x, y, z, yaw });
  const puff = (x, y, z, v) => K.cyl(x, y + 0.75, z, 1.5, { look: 'sk_puff', h: 0.9, bounce: v }), small = (x, y, z, r = 1.5) => put('sk_rock', x, y, z, { r, h: 2.2 });
  { const y = top(8, 53.5), a = puff(8, y, 53.5, 15), b = small(9.6, y + 4.7, 59.4, 1.6), c = small(16, y + 6, 63.6, 1.4); C.side.push({ name: 'village cushion', from: [7.6, y, 49.6], way: [{ pad: a, s: b }, { s: c }] }); cat(-11, top(-11, 39.8), 39.8, 2.4); cat(9.8, b.y, 59.9, 3.6); find('-'); }
  cat(6.4, top(6.4, 19.2), 19.2, 0.3);
  { const y = top(-14, 9), a = puff(-14, y, 9, 15), b = small(-18.4, y + 4.7, 5, 1.6), c = small(-24.6, y + 6, 1.4, 1.4); C.side.push({ name: 'lake cushion', from: [-10, y, 11.5], way: [{ pad: a, s: b }, { s: c }] }); cat(-24.8, c.y, 1, 1.2); find('-', -18.4, b.y, 5); }
  { const a = small(38.6, A.y + 1.6, -13.4, 1.3); C.side.push({ name: 'look-out by the first tower', from: [A.x, A.y, A.z], way: [{ s: a }] }); cat(a.x + 0.3, a.y, a.z, -1.2); }
  { const m = C.way.find(q => q.vine), n = C.way[C.way.indexOf(m) + 1].s, a = small(n.x - 8.6, n.y - 1.4, n.z - 4.6, 1.4); C.side.push({ name: 'under the castle', from: [n.x, n.y, n.z], way: [{ s: a }] }); cat(a.x, a.y, a.z - 0.4, 0.4); }
  cat(-13.9, F0, DZ - 38.6, 1.6);
  { const a = puff(-11.6, F0, DZ - 11.4, 14), b = small(-16.4, F0 + 4.4, DZ - 7.4, 1.5); C.side.push({ name: 'cushion before the castle', from: [-8, F0, DZ - 14], way: [{ pad: a, s: b }] }); cat(-16.6, b.y, DZ - 7.2, 0.7); }
  { const a = puff(11.4, F2, DZ - 30.4, 14), b = small(9.4, F2 + 4.4, DZ - 35.6, 1.5); C.side.push({ name: 'cushion on the terrace', from: [7.4, F2, DZ - 29], way: [{ pad: a, s: b }] }); cat(9.4, b.y, DZ - 35.9, 0.2); }
  { const y = top(11.6, DZ - 13.4) + 0.5; decor('sk_rock', 11.6, y, DZ - 13.4, 2, 0.62); body(11.6, y, DZ - 13.4, 1.1, 0.8); cat(11.6, y, DZ - 13.4, 0.8); } // behind the waterfall
  { const a = small(p1.x + 2.6, p1.y + 1, p1.z - 9, 1.4), b = small(p1.x + 8, p1.y + 2.2, p1.z - 16.2, 1.6); C.side.push({ name: 'the far chest', from: [p1.x, p1.y, p1.z], way: [{ s: a }, { s: b }] }); chest(b.x, b.y, b.z, 1.2); }
  { const b = small(51.4, 79.2, 3, 1.7); C.side.push({ name: 'out of the wind', from: [old.x, old.y, old.z], way: [{ s: LW, lift: true }, { s: b }] }); chest(b.x, b.y, b.z + 0.2, 0); }
  for (const q of [-1, 1]) decor('cv_bench', q * 5.4, top(q * 5.4, 9.2), 9.2, PI - q * 0.12, 1); decor('cv_bench', -17, top(-17, 39.4), 39.4, PI / 2, 1); decor('cv_bench', 5.6, top(5.6, 31.4), 31.4, -PI / 2, 1); block(4.45, 8.95, 6.35, 9.45, top(5.4, 9.2) + 0.42, 0.4); block(-6.35, 8.95, -4.45, 9.45, top(-5.4, 9.2) + 0.42, 0.4); block(-17.25, 38.45, -16.75, 40.35, top(-17, 39.4) + 0.42, 0.4); block(5.35, 30.45, 5.85, 32.35, top(5.6, 31.4) + 0.42, 0.4);

  for (const [i, dx, dz, yaw] of [[1, 2.4, -2.4, 0.8], [2, -0.4, 1, 0.2], [3, -2.4, -2.6, -0.4], [5, 2.6, -1.6, -0.5]]) decor('sk_bell', bells[i].x + dx, bells[i].y, bells[i].z + dz, yaw, i === 2 ? 0.7 : 1);
  C.plan = { rope: rope6, path: L, RC, DZ, F0, F1, F2, F3, C0, C1, E, V, T, PT, A, B, X, Z0: Z0 + DZ, Z1: Z1 + DZ, bells, bridge: [0, F0, RC[1] + 32.6], knight: { x: -3.2, y: 0, z: 23.4, yaw: 0.5 }, gate: { x: 0, z: 21 }, braid: { x: 0, y: F3 + 0.9, z: PT.z + 4.75, foot: F2 }, windows: null,
    armour: [[-5.9, F0, -29.5, PI / 2], [5.9, F0, -29.5, -PI / 2], [-5.9, F0, -34, PI / 2], [5.9, F0, -34, -PI / 2], [8.4, F0, -30.6, PI / 2], [13.2, F0, -28, -PI / 2], [-6.9, F1, -29, PI / 2], [6.9, F1, -33, -PI / 2], [6.9, F1, -38, -PI / 2], [-6.9, F1, -38, PI / 2]].map(([x, y, z, a]) => [x, y, z + DZ, a]) };
  // the race (echo/race.js): the gong beside the path, looking to the village; you are there when you stand on the green isle before the bridge
  C.race = { start: { x: -4.2, y: top(-4.2, 12.5), z: 12.5, yaw: 0 }, finish: { x: 0, y: F0, z: RC[1] + 32.6, r: 3.8 }, line: { x: 0, z: 9 } };
  demonCastle(K, { C, top });
  C.guards.push(...C.demon.COURTS.map(q => ({ id: q.id, giant: true, x: q.x, y: q.y, z: q.z, yaw: q.yaw, stand: q.stand, half: q.half, r: q.half, notice: 8, begins: 5, name: GIANT[q.id].name, team: [[q.id, q.level]] }))); // the lords of the demon castle, each in its court (echo/keep/foes.js)
  C.areas = [{ key: 'castle', x: 0, y: 0, z: 40, r: 40, mood: 'high' }, { key: 'demon', x: C.demon.LAKE.x, y: C.demon.LAVA, z: C.demon.LAKE.z, r: 60, mood: 'demon' }]; C.areaAt = x => C.areas[x < EDGE + 10 ? 1 : 0];
  // things to discover (docs/echo-isles/DISCOVER.md): behind the hills, under the castle in the air and along the edge; nothing on the way to the demon castle
  lay(K, C, 'cave', { id: 'cs_cave', x: -14.5, y: 0, z: -12, yaw: -2.36, size: .9, level: 38 }); lay(K, C, 'tree', { id: 'cs_tree', x: 39.5, y: 0, z: -39.5, yaw: -.78, size: .95, level: 42 }); lay(K, C, 'wreck', { id: 'cs_ship', x: -12, y: 0, z: -64, yaw: 2.2, size: .95, level: 42 });
  lay(K, C, 'bench', { id: 'cs_bench', x: 36, y: top(36, 30.5), z: 30.5, yaw: PI / 2 }); lay(K, C, 'harp', { id: 'cs_harp', x: 29, y: 0, z: -55, yaw: .8 }); lay(K, C, 'spring', { id: 'cs_spring', x: -34, y: 0, z: 50, yaw: 2.54 });
  lay(K, C, 'park', { id: 'cs_park', x: -10, y: 0, z: 29, yaw: PI / 2 }); // the stone tables
  lay(K, C, 'nest', { id: 'cs_nest', x: -36, y: 0, z: -31 }); lay(K, C, 'flock', { id: 'cs_birds', x: -34, y: 0, z: 12.5 });
  layFoes(C, 'castle', top); // ONLY TO FIGHT
  K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 200, zones: [] }); C.zones = C.areas; C.zoneAt = () => 0;
  hideFood(C, 'castle'); // FOOD

  // ---------------------------------------------------------- no net: who falls, falls all the way, comes down on their feet on the lawn or in the lake and runs on.
  // Past the rim of the turtle a warm wind takes you up again and puts you on the grass. sim.js calls this after every step in place of its own water; nobody is ever `dead` here.
  C.fall = (p, emit) => {
    if (C.demon.fall(p, emit)) return;
    if (!p.breeze) { if (p.y > -3.5 || p.ground) return; let x = p.x, z = p.z; for (let i = 0; i < 80 && g.sd(x, z) > -7; i++) { const l = Math.hypot(x, z) || 1; x -= x / l * 2; z -= z / l * 2; } p.breeze = { x, z, over: false }; emit('lift', p); }
    if (p.ground && p.y > -2) { p.breeze = null; return; }
    const q = p.breeze, d = g.sd(p.x, p.z), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; if (p.y > 3.4) q.over = true; p.lift = null; p.jumps = 2;
    if (q.soft ||= q.over && d < -4) { p.glide = false; p.vy = Math.max(p.vy, -5); if (d > -3) { p.vx += (dx / l * 5 - p.vx) * 0.2; p.vz += (dz / l * 5 - p.vz) * 0.2; } return; } // over the grass it lets you down softly, and you steer again
    { const h = C.harbour.ship; if (!q.over && p.y < 2 && Math.abs(p.x - h.x) < 12.5 && Math.abs(p.z - h.z) < 4.6) { p.glide = false; p.dive = p.stun = 0; p.vy = p.y < -4 ? 6 : 0; p.vx *= 0.8; p.vz += (9 - p.vz) * 0.2; return; } } // ship: under the hull the wind first takes you out from under it
    const v = q.over ? 13 : d < 1.8 ? -8 : 0; p.glide = false; p.dive = p.stun = 0; p.vy = q.over ? (p.y > 5.5 ? -1 : 3) : Math.min(19, Math.max(p.vy, -24) + 120 * DT); p.vx += (dx / l * v - p.vx) * 0.2; p.vz += (dz / l * v - p.vz) * 0.2;
  };
  C.hints = [{ show: 'wall', x: bx, y: FL, z: bz + 1, r: 4, times: 3 }];
  return C;
}

// the words of this land: [Dutch, Chinese]
const TEXTS = {
  'area.castle': ['Sky Castle', '天空城堡'],
  'cs.talk': ['Talk', '聊聊'], 'cs.up': ['To the princess', '去找公主'], 'cs.up1': ['Climb', '爬上去'],
  'cs.k1': ['Halt! Oh, a guest. Do you hear that?', '站住！哦，是客人。你听见了吗？'], 'cs.help': ['Save me!', '救命！'],
  'cs.k2': ['That is the princess. She has been calling for days.', '那是公主，喊了好几天了。'], 'cs.k3': ['My armor is too heavy for jumping. Will you go?', '我的盔甲太重，跳不动。你能去吗？'],
  'cs.k4': ['Take your time. The stones will not walk away.', '慢慢来，石头不会跑掉的。'], 'cs.go': ['Climb to the castle', '爬到城堡去'],
  'cs.r1': ['The first tower', '第一座塔'], 'cs.r2': ['The floating stones', '会飞的石头'], 'cs.r3': ['The second tower', '第二座塔'], 'cs.r4': ['The cloud whales', '云鲸'], 'cs.rope1': ['Jump to the rope. You grab it by yourself.', '跳向绳子，会自动抓住。'], 'cs.rope2': ['Wait until the arrow turns yellow. Then jump!', '等箭头变黄，再按跳跃！'], 'cs.r5': ['The castle!', '城堡到了！'],
  'cs.half': ['Almost! Do not look down.', '快到了！别往下看。'], 'cs.v1': ['The princess has been calling all week.', '公主已经喊了一个星期了。'], 'cs.v2': ['You jump really high on that red cushion!', '踩上那个红垫子，能跳得好高！'], 'cs.v3': ['Tag! You are it!', '抓到啦！轮到你了！'], 'cs.v4': ['I like to watch the waterfall from here.', '我喜欢在这里看瀑布。'], 'cs.v5': ['Fresh bread! For when you go climbing.', '新鲜面包！爬之前吃一点吧。'],
  'cs.boo': ['Boo!', '哇！'], 'cs.g1b': ['Well done! The stairs are open.', '厉害！楼梯开了。'], 'cs.g2b': ['Go on. Watch out for the dragon.', '去吧，小心那条龙。'],
  'cs.d1': ['Grrr. Who is waking me up?', '呼……谁把我吵醒了？'], 'cs.d2': ['All right then. You are nice.', '好吧，你人不错。'],
  'cs.p1': ['You made it! Here, grab my hair!', '你来啦！抓住我的头发！'], 'cs.climb': ['Climb up', '往上爬'],
  'cs.p2': ['Hooray! Someone is really coming!', '太好了！真的有人来了！'], 'cs.p3': ['Locked up? Me? Oh no. The door is open.', '被关着？没有呀，门开着呢。'], 'cs.p4': ['I was bored. Nobody came for "come and play".', '我好无聊。喊“来玩吧”，没人来。'], 'cs.p5': ['For "save me", you did!', '喊“救命”，你就来了！'], 'cs.p6': ['Can I come to your camp some time?', '我可以去你的营地玩吗？'],
  'cs.w1': ['Talk to the knight', '去找城门口的骑士'], 'cs.w2': ['Solve the puzzle of Sir Bram', '解开骑士布拉姆的谜题'], 'cs.w3': ['Find Dame Roos', '去楼上找骑士萝丝'], 'cs.w4': ['Go to the dragon', '去屋顶找那条龙'], 'cs.w5': ['Climb the braid', '顺着辫子爬上去'],
  'cs.friend': ['The princess is your friend', '公主成了你的朋友'],
  'cs.c1': ['The dragon is snoring. Can you hear it?', '龙在打呼噜，听见了吗？'], 'cs.c2': ['From here you see all the turtles.', '从这里能看到所有的大龟。'], 'cs.c3': ['My braid? It is eleven years old.', '我的辫子？留了十一年了。'], 'cs.c4': ['Will you come back soon?', '你很快会再来吗？'],
};
