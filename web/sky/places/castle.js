// WOLKENTUIN, the lands: the sky castle on its own lion turtle. A village at the rim, a gate with a knight, and over the lake a rock that
// hangs in the air with a castle on it. You climb round it, over the stones, the mills, the chains, the great tower and the roofs.
//
// How to read it: x is east, z is south, y is up. The rock has its middle in RC; the climb goes round it once, by the angle:
// 0 = south, 90 = east, 180 = north, 270 = west. The floors of the castle: F0 the ground floor, F1 the first, F2 the roof terrace, F3 the room of the princess.
// For the picture: a solid with look 'none' is the body of a model in C.decor. Models: assets/castle.pack (art/sky/castle.py), sizes in PIECES.
//   C.tend(p)   call it once a step: it stretches the net under you, so you never fall further back than where you last stood
//   C.late()    call it when the picture is built: what nature.js would take for an island (the winding stairs, the round wall)
//   C.plan      where everything is, for echo/castle.js;  C.way  the way up, for the walker in tests/sky/castle.test.mjs
import { createKit } from '../kit.js';
import { turtle, lawn } from './turtle.js';

export const WORLD = 1, PACK = 'castle';
const box = (hx, hz, h, note = '') => ({ kind: 'box', hx, hz, h, note }), cyl = (r, h, note = '') => ({ kind: 'cyl', r, h, note }), none = (note = '', o = {}) => ({ kind: 'none', note, ...o });
export const PIECES = {
  // the climb. What you stand on: the top is y = 0
  sk_rock: cyl(1.6, 2.6, 'floating stone, flat top with grass'), sk_isle: cyl(3.6, 4.5, 'small floating island: a resting place'),
  sk_mill: none('mill on a floating rock, 15 high, axle at y = 0, sails to +z'), sk_sails: none('four sails, r 5, turns about z'), sk_seat: box(1.25, 1.25, 0.35, 'the seat at the end of a sail'),
  sk_wheel: none('lying wheel with four arms, r 4.6, turns about y; the hub hangs 5 m under it'),
  sk_plat: box(1.4, 1.4, 0.4, 'platform on chains'), sk_hang: none('four chains, from the hook at y = 0 down to the corners of a platform at y = -9'), sk_chain: box(0.3, 0.3, 5, 'a big chain you climb'),
  sk_deck: box(2, 2, 0.5, 'stone balcony'), sk_butt: box(0.45, 2.1, 9, 'buttress for wall jumps'), sk_ledge: cyl(1.15, 0.4, 'stone ledge on two brackets; the wall is at -z'),
  sk_roof: none('little house in the air, 5 x 6; the ridge of its roof at y = 0 along x'), sk_bell: none('resting place: bell in a little frame'), sk_arm: none('beam that holds a chain'), sk_puff: cyl(1.5, 0.9, 'big velvet cushion that bounces you up'),
  // the castle from outside, the village, and the room at the top. Rooms indoors (ci_...) are put up by echo/castle.js: only the ones you can see
  ck_rock: none('the rock, r 24.6, 27 deep, top y = 0'), ck_keep: none('the big house: outer walls, windows, terrace; origin in the middle of the ground floor'), ck_turret: none('corner tower; origin 10 m up'), ck_capb: none('its roof, blue; same origin'), ck_capr: none('red'),
  ck_spire: none('slender tower with a pointed foot'), ck_tipb: none('its roof, blue'), ck_tipr: none('red'), ck_gate: none('gate house, looks to +z'), ck_bridge: none('bridge along -z, 9 long'), ck_hut: none('house over a stair, door to +x'),
  ck_ptower: none('tower of the princess; origin: the floor of her room'), ck_great: none('the great tower; origin: its middle'), ck_greatr: none('its roof'), ck_well: none('well'), ck_grid: none('gate of iron bars, 2.6 x 3.1; it goes up'), ci_top: none('her room'),
  cv_housea: none('house 5.2 x 4.4'), cv_houseb: none('house 6.2 x 5'), cv_gate: none('gate of the village, 5 wide'), cv_stall: none('market stall'), cv_bench: none('bench, 1.9 wide, the seat at 0.44; you sit looking to +z'),
};

export const RC = [0, -30], F0 = 48, F1 = 54.4, F2 = 63.2, F3 = 77, TAU = Math.PI * 2, PI = Math.PI;

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 11 + (0.5 - level) / 7919, level }), { C, decor, lantern } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.guards = [];
  C.live = ['./echo/castle.js', 'createCastle'];
  C.texts = TEXTS;

  // ---------------------------------------------------------- the lawn on the shell
  const flat = (x, z, r) => [x, z, r];
  const g = K.land({ x: 0, y: 0, z: 0, blobs: lawn(1).map(([x, z, r]) => [z, x, r]), hills: [[-34, 34, 13, 2.2], [36, 30, 12, 1.8], [-38, -8, 13, 2.6], [40, -14, 12, 2.4], [0, -30, 19, -1.3], [26, 58, 9, 0.9], [-24, 60, 9, 0.8]], h: 8, ragged: 0.2 }); g.area = 'castle'; void flat;
  turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: PI / 2 });
  const top = (x, z) => g.top(x, z), put = (name, x, y, z, o = {}) => { const s = PIECES[name]; return s.kind === 'cyl' ? K.cyl(x, y, z, o.r || s.r, { look: name, h: s.h, ...o }) : K.box(x, y, z, s.hx, s.hz, { look: name, h: s.h, ...o }); };
  const body = (x, y, z, r, h, o = {}) => K.cyl(x, y, z, r, { look: 'none', h, ...o }), block = (x0, z0, x1, z1, y, h, o = {}) => K.box((x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, { look: 'none', h, ...o });
  const at = (deg, r = 34) => [RC[0] + r * Math.sin(deg * PI / 180), RC[1] + r * Math.cos(deg * PI / 180)];
  const tree = (name, x, z, s = 1.4, y = top(x, z)) => { decor(name, x, y, z, x * 7 + z, s); body(x, y + 2.2 * s, z, 0.26 * s, 2.2 * s + 0.3); };
  const thing = (name, x, z, yaw = 0, s = 1, y = top(x, z), o = {}) => decor(name, x, y, z, yaw, s, o);
  const count = {}, id = (k, a) => { count[k + a] = (count[k + a] || 0) + 1; return 'cs_' + k + a + count[k + a]; };
  const home = (kind, area, x, z, y, r = 2.4, slots = 2) => C.homes.push({ id: id('', area), area, x, y, z, r, slots, kind });
  const KIND = { c: 'crystal', d: 'dumpling', s: 'shard', x: 'chest' }, find = (k, x, y, z) => C.finds.push({ id: id('f_', 'castle'), area: 'castle', kind: KIND[k], x, y, z });
  const rests = [], rest = (key, x, y, z, h = 2.4, o = {}) => { K.checkpoint({ x, y, z, hx: h, hz: h }); rests.push({ key, x, y, z, ...o }); };

  // ---------------------------------------------------------- the rim and the village
  C.jetty = { x: 0, y: 0, z: 72, yaw: 0 }; C.start = { x: 0, y: 0, z: 63, yaw: PI }; rest('rim', 0, 0, 63, 3);
  K.path(4, [0, 71], [0, 60], [1.5, 50], [-1, 40], [0, 30], [0, 22], [0, 10]); K.path(2.4, [-1, 42], [-14, 41], [-20, 36]); K.path(2.4, [0, 38], [13, 40], [19, 36]);
  K.water(0, -0.35, RC[1], [[0, 0, 13], [8, 6, 8], [-7, 5, 8], [0, 12, 7], [13, 18, 6]]);
  for (const [x, z] of [[-3, 56], [3, 56], [-3.4, 46], [3.4, 45], [-3, 34], [3, 34], [-3.4, 25], [3.4, 25], [-14, 43.4], [13, 42.4]]) lantern(x, top(x, z), z, { yaw: x > 0 ? PI : 0 });
  for (const [n, x, z, s] of [['tree_round', -12, 58, 1.5], ['tree_gold', 14, 55, 1.6], ['tree_round', 25, 50, 1.7], ['tree_maple', -26, 50, 1.6], ['tree_round', -34, 40, 1.8], ['tree_round', 35, 38, 1.7], ['tree_gold', -30, 22, 1.5], ['tree_round', 31, 18, 1.6], ['tree_maple', 42, 4, 1.7], ['tree_round', -43, 4, 1.7], ['tree_round', -40, -26, 1.8], ['tree_gold', 41, -32, 1.7], ['tree_round', -20, -56, 1.6], ['tree_round', 22, -58, 1.6], ['tree_round', -14, 20, 1.3], ['tree_round', 15, 19, 1.3]]) tree(n, x, z, s);
  for (const [x, z, s] of [[-7, 60, 1], [8, 61, 1.1], [-20, 47, 1.2], [20, 45, 1], [-9, 30, 1], [9, 30, 1.1], [-24, 30, 1.2], [26, 26, 1], [-12, 12, 1.1], [13, 11, 1], [-28, -40, 1.2], [30, -44, 1.1]]) decor('bush', x, top(x, z), z, x + z, s);
  for (const [x, z] of [[-5, 52], [6, 50], [-8, 36], [8, 34], [-16, 32], [18, 31], [-6, 16], [7, 15], [-22, 12], [23, 10], [-33, -20], [34, -4], [-12, -52], [10, -54]]) decor('flowers', x, top(x, z), z, x, 1.2);

  for (const [n, x, z, yaw, r] of [['cv_houseb', -22.5, 33.5, 0.75, 2.9], ['cv_housea', 21.5, 32.5, -0.7, 2.6], ['cv_houseb', 13.5, 46.5, -2.5, 2.9], ['cv_housea', -13.5, 47.5, 2.4, 2.6], ['cv_housea', -29, 43, 1.5, 2.6], ['cv_housea', 27.5, 42, -1.6, 2.6]]) { decor(n, x, top(x, z), z, yaw); body(x, top(x, z) + 4.6, z, r, 5); }
  decor('ck_well', -9.5, top(-9.5, 38.2), 38.2, 0.3); body(-9.5, top(-9.5, 38.2) + 0.8, 38.2, 1.1, 1.2); decor('cv_stall', 9, top(9, 36.4), 36.4, -0.5); body(9, top(9, 36.4) + 0.9, 36.4, 1.1, 1.2);
  decor('cv_gate', 0, top(0, 21), 21, 0); for (const q of [-1, 1]) { body(q * 3.8, top(0, 21) + 8, 21, 1.3, 9); block(q * 4.8, 20.75, q * 8, 21.25, top(0, 21) + 2, 2.6); }

  // ---------------------------------------------------------- the way up. way: what the walker (and a guide) goes to, one after the other
  const way = C.way = [], go = (s, o = {}) => { way.push({ s, ...o }); return s; };
  // 1  the stones: single jumps, then the first that asks for two
  const stones = [[0, 34, 1.2, 2], [9, 34, 2.6, 1.7], [19.5, 34.5, 4.1, 1.5], [31.5, 35, 5.3, 1.4], [43.5, 35, 6, 1.4], [54, 34.5, 8.7, 1.6]];
  stones.forEach(([a, r, y, R], i) => { const [x, z] = at(a, r), s = put('sk_rock', x, y, z, { r: R, h: 2.6 * R / 1.6 }); if (i === 3) s.move = (t, o) => { o.y += 0.7 * Math.sin(t * 0.9); }; if (i === 4) s.move = (t, o) => { const k = 1.3 * Math.sin(t * 0.7); o.x += k * Math.cos(a * PI / 180); o.z -= k * Math.sin(a * PI / 180); }; go(s); if (i === 1 || i === 2) find('d', x, y, z); });
  // the resting places get the real grass of the meadow on top
  const green = (s, o = {}) => { const l = K.land({ x: s.x, y: s.y + 0.05, z: s.z, h: 0.95, ragged: 0.1, blobs: [[0, 0, s.r - 0.45]] }); l.area = 'castle'; go([s, l], o); return s; };
  const isle = (a, r, y, R = 3.6) => { const [x, z] = at(a, r), s = put('sk_isle', x, y, z, { r: R, h: 4.5 }); return s; };
  const r1 = green(isle(68, 34, 9.8), { rest: 'mills' }); rest('mills', r1.x, r1.y, r1.z, 2.6);

  // 2  the mills: a sail lifts you, a lying wheel carries you round
  const M = { x: 34, y: 14.4, z: -26.6, r: 4.6, w: 0.32 }; const seats = [];
  for (let k = 0; k < 4; k++) seats.push(put('sk_seat', M.x, M.y, M.z, { move: (t, o) => { const a = M.w * t + k * PI / 2; o.z = M.z + M.r * Math.cos(a); o.y = M.y + M.r * Math.sin(a); } }));
  decor('sk_sails', M.x + 1.5, M.y, M.z, -PI / 2, 1, { turn: { w: M.w, axis: 'z', ph: 0 } }); decor('sk_mill', M.x + 2.2, M.y, M.z, -PI / 2, 1); body(M.x + 5, M.y + 7, M.z, 2.4, 15);
  go(seats, { ride: true, up: true }); const m2 = go(put('sk_rock', 34, 17.4, -36.4, { r: 1.9, h: 3 }), { off: true }); find('c', 34, 17.4, -36.4);
  const H = { x: 29.6, y: 18, z: -46, r: 4.4, w: 0.36 }, arms = [];
  for (let k = 0; k < 4; k++) arms.push(put('sk_seat', H.x, H.y, H.z, { move: (t, o) => { const a = H.w * t + k * PI / 2; o.x = H.x + H.r * Math.cos(a); o.z = H.z - H.r * Math.sin(a); } }));
  decor('sk_wheel', H.x, H.y, H.z, 0, 1, { turn: { w: H.w, axis: 'y', ph: 0 } }); body(H.x, H.y + 1.6, H.z, 0.7, 7);
  go(arms, { ride: true }); const m3 = go(put('sk_rock', 24.6, 19, -53.8, { r: 1.7, h: 2.8 }), { off: true }); void m2; void m3;
  const r2 = green(isle(151, 34, 20), { rest: 'chains' }); rest('chains', r2.x, r2.y, r2.z, 2.6);

  // 3  the chains: under the castle. Platforms that swing, a chain to climb, a rope that swings you across
  const hang = (x, y, z, amp, w, ph, o = {}) => { const L = 9, s = put('sk_plat', x, y, z, { move: (t, q) => { const a = amp * Math.sin(w * t + ph); q.x += L * Math.sin(a); q.y += L * (1 - Math.cos(a)); }, ...o }); decor('sk_hang', x, y + L, z, 0, 1, { swing: { amp, w, axis: 'z', ph } }); decor('sk_rock', x, y + L + 2.6, z, x, 1.05); return s; };
  go(hang(10.2, 21, -60.6, 0.17, 1.3, 0)); go(hang(3.6, 22, -61.4, 0.2, 1.3, PI));
  const ch = go(put('sk_chain', -2.4, 27, -61.4, { climb: true, h: 5.6 }), { climb: true }); void ch;
  const c4 = go(put('sk_deck', -4.8, 27, -61.4, { })); find('s', -5.4, 27, -61.4); void c4;
  decor('sk_rock', -9.6, 36.5 + 2.6, -58, 1, 1.05); decor('sk_isle', -4.8, 26.6, -61.4, 0.4, 0.62); K.vine(-9.6, 36.5, -58, 10, { amp: 0.62, w: 1.45, ph: 0, look: 'rope' });
  go(C.vines[0], { vine: true, to: 1 });
  const c5 = go(put('sk_rock', -10.4, 27, -49.4, { r: 2.1, h: 3.4 }), { off: true }); void c5;
  go(hang(-17.6, 28, -49.4, 0.16, 1.25, 1));
  const r3 = green(put('sk_isle', -26, 29, -50, { r: 3.6, h: 4.5 }), { rest: 'tower' }); rest('tower', r3.x, r3.y, r3.z, 2.6);

  // 4  the great tower: ledges round the outside, then between two buttresses
  const T = { x: -33, z: -38, r: 4.6, y0: 20, y1: 60 }; body(T.x, T.y1, T.z, T.r, T.y1 - T.y0, { wall: true });
  [[160, 30.6], [208, 32.3], [256, 34], [300, 35.4], [300, 36.2]].forEach(([a, y], i) => { const q = i > 3 ? 0 : a * PI / 180, r = T.r + 1.0, x = i > 3 ? -41.6 : T.x + Math.sin(q) * r, z = i > 3 ? -28.4 : T.z + Math.cos(q) * r; const s = K.cyl(x, y, z, 1.15, { look: 'sk_ledge', h: 0.4, yaw: i > 3 ? 0.9 : q }); go(s); if (i === 2) find('d', x, y, z); });
  const bx = -36.1, bz = -31.3; // the middle of the shaft
  const floor4 = go(K.box(bx, 36.8, bz + 1.3, 2.4, 3.4, { look: 'sk_deck', h: 0.5 }), { aim: [bx, -27.9] }); void floor4;
  const w1 = put('sk_butt', bx - 2.05, 47.4, bz, { h: 11.5, wall: true }), w2 = put('sk_butt', bx + 2.05, 44.4, bz, { h: 8.5, wall: true }); block(bx - 2.5, bz - 2.3, bx + 2.5, bz - 1.9, 47.4, 11, { wall: true });
  const bal = K.box(bx + 5.0, 44.4, bz - 0.2, 2.5, 2.3, { look: 'sk_deck', h: 0.6 }); go(bal, { walls: [w1, w2], rest: 'roofs' }); rest('roofs', bal.x, bal.y, bal.z, 2);

  // 5  the roofs: the wind lifts you from one to the next
  const roof = (x, z, y, turned = false) => { const a = K.ramp(x, z + (turned ? 0 : 1.5), turned ? 1.5 : 2.6, turned ? 2.6 : 1.5, y - 1.3, y, { look: 'none', h: 0.5 }), b = K.ramp(x, z - (turned ? 0 : 1.5), turned ? 1.5 : 2.6, turned ? 2.6 : 1.5, y - 1.3, y, { look: 'none', h: 0.5 }); for (const [s, d] of [[a, 1], [b, -1]]) { s.lhx = 2.6; s.lhz = 1.5; s.ux = turned ? -d : 0; s.uz = turned ? 0 : -d; if (turned) s.x = s.cx = s.px = x + d * 1.5; s.yaw = s.cyaw = s.pyaw = Math.atan2(-s.ux, -s.uz); } return [a, b]; };
  const ra = roof(-28.2, -23.4, 45.6); go(ra); C.roofs = [{ x: -28.2, y: 45.6, z: -23.4 }];
  const L1 = K.lift(-26.4, -17.6, 1.9, 40, 53.5, { v: 9, look: 'steam' }); go(L1, { lift: true });
  const rb = roof(-17.6, -7.6, 48.4); go(rb, { off: true }); C.roofs.push({ x: -17.6, y: 48.4, z: -7.6 }); for (const q of C.roofs) decor('sk_roof', q.x, q.y, q.z, 0, 1); find('c', -17.6, 48.5, -7.6);
  const L2 = K.lift(-11.4, -3.4, 1.8, 44, 55, { v: 9, look: 'steam' }); go(L2, { lift: true });
  const r5 = green(K.cyl(0, F0, 2.6, 4, { look: 'sk_isle', h: 5 }), { off: true, rest: 'gate' }); rest('gate', 0, F0, 2.6, 3);

  // ---------------------------------------------------------- the rock and the castle on it
  body(0, F0, RC[1], 24, 5); body(0, F0 - 5, RC[1], 20, 7); body(0, F0 - 12, RC[1], 13, 8); body(0, F0 - 20, RC[1], 6, 9);
  const court = K.land({ x: 0, y: F0, z: RC[1], h: 3, ragged: 0.12, blobs: [[0, 18.2, 5.2], ...[1, -1].flatMap(q => [[q * 6.5, 17.6, 4.6], [q * 12.5, 16.6, 3.8], [q * 17.5, 12.6, 3.4], [q * 19.4, 7, 3.9], [q * 19.7, 0, 4.2], [q * 19.4, -7, 3.9], [q * 18, -12.5, 2.8]])] }); court.area = 'castle'; K.path(3.6, [0, -6.6], [0, -16.6]);
  for (const [x, z, k] of [[-7, -12.5, 1.1], [7.4, -11.8, 1], [-13.5, -12.6, 1.2], [19, -26, 1], [-19, -28, 1.1]]) decor('bush', x, F0, z, x, k); for (const [x, z] of [[-4.4, -10], [4.6, -10.4], [-10, -11.6], [10, -13.6], [-18.6, -20]]) decor('flowers', x, F0, z, x, 1.1);
  block(-2.2, -7, 2.2, 1.4, F0, 0.7);                                      // the bridge to the gate
  const CZ = -32; decor('ck_rock', 0, F0, RC[1], 0, 1); decor('ck_keep', 0, F0, CZ, 0, 1); decor('ck_bridge', 0, F0, 1.2, 0, 1); decor('ck_gate', 0, F0, -16.7, 0, 1); for (const q of [-1, 1]) { body(q * 3.9, F0 + 15, -16.2, 1.9, 16); block(q * 2.2, -7, q * 2.5, 1.4, F0 + 0.45, 1); }
  for (const [n, x, z, s, y] of [['ck_turret', -15, -16.9, 1, 10], ['ck_turretr', 15, -16.9, 1, 10], ['ck_turretr', -15, -47.2, 1.24, 12.4], ['ck_turret', 15, -47.2, 1.24, 12.4]]) { decor('ck_turret', x, F0 + y, z, x > 0 ? 0.6 : 0, s); decor(n === 'ck_turret' ? 'ck_capb' : 'ck_capr', x, F0 + y, z, x > 0 ? 0.6 : 0, s); body(x, F0 + 31 * s, z, 2.6 * s, 33 * s); }
  const spire = (n, x, y, z, s) => { decor('ck_spire', x, F0 + y, z, x, s); decor(n === 'ck_spire' ? 'ck_tipb' : 'ck_tipr', x, F0 + y, z, x, s); };
  for (const [n, x, y, z, s] of [['ck_spire', -20, 0, -20, 1], ['ck_spirer', 20.4, 0, -21, 1], ['ck_spirer', -21, 0, -33, 1.1], ['ck_spire', 21, 0, -37, 1.15], ['ck_spirer', 0, 0, -52, 1.2]]) { spire(n, x, y, z, s); body(x, F0 + y + 13 * s, z, 1.35 * s, 14 * s); }
  for (const [n, x, y, z, s] of [['ck_spire', 7.5, 9, -47.6, 1.05], ['ck_spire', -7.5, 9, -47.6, 1.05], ['ck_spirer', -15.4, 8.5, -32, 1], ['ck_spire', 15.4, 8.5, -32, 1], ['ck_spire', -20.4, -13, -14.5, 0.9], ['ck_spirer', 21.8, -12, -24, 0.9]]) spire(n, x, y, z, s);
  K.falls(14.6, F0 - 0.2, -10.6, 3.2, 47.6, 0.66); K.water(12.6, F0 + 0.03, -14.4, [[0, 0, 2], [2, 3, 1.7]]);
  const W = 0.3, DH = 3.1, G0 = F0 - 0.05; // half a wall, a door
  // a wall from one point to another (along x or z) with doors: [where along it, half its width, height]
  const wall = (x0, z0, x1, z1, y, h, doors = []) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), a0 = Math.min(ax ? x0 : z0, ax ? x1 : z1), a1 = Math.max(ax ? x0 : z0, ax ? x1 : z1), o = { wall: true }; let a = a0;
    const part = (u, v, yy, hh) => (ax ? block(u, z0 - W, v, z0 + W, yy, hh, o) : block(x0 - W, u, x0 + W, v, yy, hh, o));
    for (const [m, half, dh = DH] of [...doors].sort((p, q) => p[0] - q[0])) { if (m - half > a) part(a, m - half, y + h, h); part(m - half, m + half, y + h, h - dh); a = m + half; } if (a1 > a) part(a, a1, y + h, h); };
  const C0 = F1 - 0.8 - F0, C1 = F2 - 0.8 - F1; // how high the rooms are
  const X = 14.7, Z0 = -17, Z1 = -47;
  // outside, over both floors
  wall(-X, Z0, X, Z0, F0, C0, [[0, 1.7, 3.6]]); wall(-X, Z1, X, Z1, F0, C0); wall(-X, Z0, -X, Z1, F0, C0); wall(X, Z0, X, Z1, F0, C0);
  wall(-X, Z0, X, Z0, F1, C1); wall(-X, Z1, X, Z1, F1, C1); wall(-X, Z0, -X, Z1, F1, C1); wall(X, Z0, X, Z1, F1, C1);
  // ground floor
  wall(-7, -26, 7, -26, F0, C0, [[0, 1.5]]); wall(-7, Z0, -7, Z1, F0, C0, [[-39, 1.2]]); wall(7, Z0, 7, Z1, F0, C0, [[-39, 1.2]]); wall(-X, -33, -7, -33, F0, C0); wall(7, -33, X, -33, F0, C0, [[10.8, 1.3]]); wall(7, -25.6, X, -25.6, F0, C0, [[10.8, 1.3]]);
  // the floors: the hole of a staircase stays open
  const E = { x: 10.8, z: -22, half: 3.3 }, V = { x: -10.8, z: -22, half: 3.3 }, slab = (y, q) => { const o = { wall: true }, s = Math.sign(q.x), a = q.x - s * 3.5, b = s * X; block(-b, Z1, a, Z0, y, 0.8, o); block(a, Z1, b, q.z - 3.4, y, 0.8, o); block(a, q.z + 3.4, b, Z0, y, 0.8, o); };
  slab(F1, E); slab(F2, V); block(7.3, -25.4, X, -18.6, F2, 0.8, { wall: true }); block(-X, -25.4, -7.3, -18.6, F1, 0.8, { wall: true });
  // first floor
  wall(7, Z0, 7, -26, F1, C1, [[-22, 1.2]]); wall(-7, Z0, -7, -26, F1, C1); wall(-X, -26, X, -26, F1, C1, [[-10.8, 1.3], [0, 1.5]]); wall(-8, -26, -8, Z1, F1, C1, [[-31, 1.3]]); wall(8, -26, 8, Z1, F1, C1); wall(-X, -35, -8, -35, F1, C1);
  // the terrace: a low wall round it, the little houses over the stairs, the tower of the princess
  const rim = (x0, z0, x1, z1) => block(x0, z0, x1, z1, F2 + 1.05, 1.05, { name: 'rim' }); rim(-X - 0.3, Z0 - 0.35, X + 0.3, Z0 + 0.35); rim(-X - 0.3, Z1 - 0.35, X + 0.3, Z1 + 0.35); rim(-X - 0.35, Z0, -X + 0.35, Z1); rim(X - 0.35, Z0, X + 0.35, Z1);
  const hut = (q, door) => { const h = 4, a = 3.6; wall(q.x - a, q.z + a, q.x + a, q.z + a, F2, h); wall(q.x - a, q.z - a, q.x + a, q.z - a, F2, h); wall(q.x - a, q.z - a, q.x - a, q.z + a, F2, h); wall(q.x + a, q.z - a, q.x + a, q.z + a, F2, h, door ? [[q.z, 1.2]] : []); block(q.x - a, q.z - a, q.x + a, q.z + a, F2 + h + 0.6, 0.6, { wall: true }); };
  hut(V, true); hut(E, false); decor('ck_hut', V.x, F2, V.z, 0, 1); decor('ck_hut', E.x, F2, E.z, -PI / 2, 1);
  const PT = { x: 0, z: -42, r: 3.2, out: 4.5 }; body(PT.x, F3 - 0.6, PT.z, PT.r, F3 - 0.6 - F2, { wall: true }); body(PT.x, F3, PT.z, PT.out, 0.6); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; body(PT.x + Math.sin(a) * 4, F3 + 4.4, PT.z + Math.cos(a) * 4, 0.28, 4.4); } body(PT.x, F3 + 5.4, PT.z, 4.9, 1);

  decor('ck_ptower', PT.x, F3, PT.z, 0, 1); decor('ci_top', PT.x, F3, PT.z, 0, 1); body(PT.x, F3 + 17, PT.z, 2.6, 12); decor('ck_great', T.x, 40, T.z, 0, 1); decor('ck_greatr', T.x, 60, T.z, 0, 1); body(T.x, 66, T.z, 3.6, 7); body(T.x, 72, T.z, 1.6, 7);
  // furniture you cannot walk through: [x0, z0, x1, z1, floor, high]
  for (const [a, b, c, d, y, h] of [[-0.85, -43.2, 0.85, -33.8, F0, 0.9], [-1.7, -42.9, -1.2, -34.1, F0, 0.48], [1.2, -42.9, 1.7, -34.1, F0, 0.48], [-1.9, -47, 1.9, -45.6, F0, 5], [-12.7, -47, -8.9, -45.3, F0, 5], [-11.6, -42.1, -10, -37.9, F0, 0.9], [14, -46.4, 14.4, -33.6, F0, 2.4], [7.5, -46.2, 8.5, -44.6, F0, 1],
    [-6.5, -26, -2.3, -25.2, F1, 4.6], [2.3, -26, 6.5, -25.2, F1, 4.6], [-6.8, -17.8, 6.8, -17, F1, 4.6], [-6.8, -24.9, -6.2, -18.1, F1, 4.6], [6.2, -20.3, 6.8, -17.7, F1, 4.6], [0.3, -20.2, 2.9, -19, F1, 0.85], [-3.5, -46.7, 3.5, -42.6, F1, 0.15], [-2.8, -46.8, 2.8, -43.2, F1, 0.3], [-2.1, -46.8, 2.1, -43.8, F1, 0.45], [-0.75, -46.3, 0.75, -45, F1, 3]]) block(a, b, c, d, y + h, h, h > 2 ? { wall: true } : {});
  for (const [x, z, r, y, h] of [[-14, -34, 0.45, F0, 1], [-14, -34.95, 0.45, F0, 1], [-14, -35.9, 0.45, F0, 1], [-5.2, -43, 0.4, F1, C1], [5.2, -43, 0.4, F1, C1], [-5.2, -37.5, 0.4, F1, C1], [5.2, -37.5, 0.4, F1, C1], [-5.2, -32, 0.4, F1, C1], [5.2, -32, 0.4, F1, C1], [-3.8, -21.5, 0.5, F1, 1.6], [-1.9, -44.2, 0.85, F3, 0.6], [2.6, -43.6, 0.5, F3, 0.62], [-3, -41.1, 0.35, F3, 1.2]]) body(x, y + h, z, r, h);

  // ---------------------------------------------------------- the winding stairs and the round wall: kind land, so only when the picture is there
  const stairs = (q, y0, y1, turns, dir) => { const { x, z, half } = q, n = Math.ceil(turns * 2), rise = (y1 - y0) / (turns * TAU);
    for (let j = 0; j < n; j++) { const s = j % 2 ? -1 : 1; // the half on the side where a runs from 0 to PI
      const sd = (px, pz) => { const dx = px - x, dz = pz - z; return Math.max(Math.abs(dx) - half, Math.abs(dz) - half, 0.55 - Math.hypot(dx, dz), -s * dir * dx); };
      const over = (px, pz) => { let a = Math.atan2(dir * (px - x), -(pz - z)) - (j % 2 ? PI : 0); if (a < -PI / 2) a += TAU; if (a > 1.5 * PI) a -= TAU; return Math.min(y1, y0 + rise * (j * PI + Math.max(0, Math.min(PI, a)))); };
      C.more({ kind: 'land', look: 'none', x, y: y0, z, h: 0.35, hx: half, hz: half, x0: x - half, x1: x + half, z0: z - half, z1: z + half, sd, top: over }); }
    C.more({ kind: 'cyl', look: 'none', x, y: y1 + 1.2, z, r: 0.6, h: y1 - y0 + 1.2 }); };
  C.late = () => { if (C.late.done) return; C.late.done = true; stairs(E, F0, F1, 1.75, 1); stairs(V, F1, F2, 1.75, -1);
    C.more({ kind: 'land', look: 'none', x: PT.x, y: F3 + 0.9, z: PT.z, h: 0.9, hx: 4.5, hz: 4.5, x0: PT.x - 4.6, x1: PT.x + 4.6, z0: PT.z - 4.6, z1: PT.z + 4.6, sd: (px, pz) => Math.abs(Math.hypot(px - PT.x, pz - PT.z) - 4.3) - 0.15, top: () => F3 + 0.9 }); };

  // ---------------------------------------------------------- who lives there
  home('grass', 'meadow', -22, 26, top(-22, 26), 3, 3); home('grass', 'meadow', 24, 40, top(24, 40), 3, 2); home('grass', 'meadow', -30, -2, top(-30, -2), 3, 2); home('grass', 'falls', 27, 2, top(27, 2), 3, 2); home('water', 'falls', 0, -30, -0.4, 4, 2);
// every floor has its own, a little stronger than the one below: ground floor 8-10, first floor 11-13, terrace 14-16 (rules/wilds.js LEVELS)
  for (const [kind, area, x, z, y, r, n] of [['wood', 'falls', 4, -40, F0, 1.8, 2], ['wood', 'falls', -8.7, -42.5, F0, 1.2, 1], ['wood', 'falls', 11, -43, F0, 2, 2], ['wood', 'falls', -4, -21.5, F0, 1.4, 1], ['wood', 'ember', -3.4, -20, F1, 1.8, 2], ['wood', 'ember', 4.5, -40, F1, 2.2, 2], ['wood', 'ember', -12.4, -29.6, F1, 1.2, 1], ['ledge', 'crags', 10, -40, F2, 2.6, 2], ['ledge', 'crags', -11.4, -40, F2, 2.4, 2]]) home(kind, area, x, z, y, r, n);
  C.guards = [
    // who it is and with whom: echo/rules/guards.js. ring: the middle of the round and the direction you look in, so the eye stays in the room. once: he guards a door
    { id: 'cs_hall', x: 0, y: F0, z: -28.6, yaw: 0, name: ['Ridder Bram', '骑士布拉姆'], once: true, ring: { x: 0.6, y: F0, z: -30.9, a: -PI / 2 } },
    { id: 'cs_throne', x: -6.6, y: F1, z: -31, yaw: PI / 2, name: ['Ridder Roos', '骑士萝丝'], once: true, ring: { x: -2.2, y: F1, z: -31, a: -PI / 2 } },
    { id: 'cs_dragon', x: 0, y: F2, z: -34.5, yaw: 0, name: ['De draak', '巨龙'], once: true, ring: { x: 0, y: F2, z: -28.6, a: PI - 0.3 } },
  ];
  for (const [k, x, y, z] of [['x', -13.8, F0, -43.5], ['d', -8.6, F0, -36], ['c', 13, F0, -35], ['s', -5, F1, -18.6], ['x', 3.4, F1, -41], ['c', 11.4, F2, -43.4], ['d', -12.6, F2, -44], ['x', 22, top(22, -48), -48], ['s', -26, top(-26, -44), -44]]) find(k, x, y, z);

  // ---------------------------------------------------------- beside the way: cushions that bounce you up, hidden cats and two chests at the end of something difficult
  // C.side is for the walker of the test: { from, way: [goals] }
  C.cats = []; C.treasures = []; C.side = []; const cat = (x, y, z, yaw = 0) => C.cats.push({ id: 'k_castle' + (C.cats.length + 1), area: 'castle', x, y, z, yaw }), chest = (x, y, z, yaw = 0) => C.treasures.push({ id: 't_castle' + (C.treasures.length + 1), area: 'castle', x, y, z, yaw });
  const puff = (x, y, z, v) => K.cyl(x, y + 0.75, z, 1.5, { look: 'sk_puff', h: 0.9, bounce: v }), small = (x, y, z, r = 1.5) => put('sk_rock', x, y, z, { r, h: 2.2 });
  { const y = top(8, 53.5), a = puff(8, y, 53.5, 15), b = small(9.6, y + 4.7, 59.4, 1.6), c = small(16, y + 6, 63.6, 1.4); C.side.push({ name: 'village cushion', from: [7.6, y, 49.6], way: [{ pad: a, s: b }, { s: c }] }); cat(-11, top(-11, 39.8), 39.8, 2.4); cat(9.8, b.y, 59.9, 3.6); find('s', 16, c.y, 63.6); }
  cat(6.4, top(6.4, 19.2), 19.2, 0.3);
  { const y = top(-14, 9), a = puff(-14, y, 9, 15), b = small(-18.4, y + 4.7, 5, 1.6), c = small(-24.6, y + 6, 1.4, 1.4); C.side.push({ name: 'lake cushion', from: [-10, y, 11.5], way: [{ pad: a, s: b }, { s: c }] }); cat(-24.8, c.y, 1, 1.2); find('d', -18.4, b.y, 5); }
  { const m = rests[1], a = small(m.x + 7.4, m.y + 1.7, m.z + 3.4, 1.3); C.side.push({ name: 'look-out by the mills', from: [m.x, m.y, m.z], way: [{ s: a }] }); cat(a.x + 0.3, a.y, a.z, -1.2); }
  { const m = rests[2], a = small(m.x + 6.6, m.y - 2.6, m.z - 6, 1.4); C.side.push({ name: 'under the chains', from: [m.x, m.y, m.z], way: [{ s: a }] }); cat(a.x, a.y, a.z - 0.4, 0.4); }
  cat(-13.9, F0, -38.6, 1.6);
  { const a = puff(-11.6, F0, -11.4, 14), b = small(-16.4, F0 + 4.4, -7.4, 1.5); C.side.push({ name: 'cushion before the castle', from: [-7.6, F0, -11], way: [{ pad: a, s: b }] }); cat(-16.6, b.y, -7.2, 0.7); }
  { const a = puff(11.4, F2, -30.4, 14), b = small(9.4, F2 + 4.4, -35.6, 1.5); C.side.push({ name: 'cushion on the terrace', from: [7.4, F2, -29], way: [{ pad: a, s: b }] }); cat(9.4, b.y, -35.9, 0.2); }
  { decor('sk_rock', 11.6, top(11.6, -13.4) + 0.5, -13.4, 2, 0.62); body(11.6, top(11.6, -13.4) + 0.5, -13.4, 1.1, 0.8); cat(11.6, top(11.6, -13.4) + 0.5, -13.4, 0.8); } // behind the waterfall
  { const m = rests[3], a = small(m.x - 7, m.y + 1.4, m.z - 4.8, 1.4), b = small(m.x - 15.6, m.y + 2.6, m.z - 8.4, 1.6); C.side.push({ name: 'the far chest', from: [m.x, m.y, m.z], way: [{ s: a }, { s: b }] }); chest(b.x, b.y, b.z, 1.2); }
  { const b = small(-9.6, 50.6, 14.6, 1.7); C.side.push({ name: 'out of the wind', from: [-17.6, 48.4, -6.1], way: [{ s: L2, lift: true }, { s: b }] }); chest(b.x, b.y, b.z + 0.2, 0); }
  for (const q of [-1, 1]) decor('cv_bench', q * 5.4, top(q * 5.4, 9.2), 9.2, PI - q * 0.12, 1); decor('cv_bench', -17, top(-17, 39.4), 39.4, PI / 2, 1); decor('cv_bench', 5.6, top(5.6, 31.4), 31.4, -PI / 2, 1); block(4.45, 8.95, 6.35, 9.45, top(5.4, 9.2) + 0.42, 0.4); block(-6.35, 8.95, -4.45, 9.45, top(-5.4, 9.2) + 0.42, 0.4); block(-17.25, 38.45, -16.75, 40.35, top(-17, 39.4) + 0.42, 0.4); block(5.35, 30.45, 5.85, 32.35, top(5.6, 31.4) + 0.42, 0.4);

  for (const [i, dx, dz, yaw] of [[1, 1.4, -2, 0.6], [2, -1.6, -1.8, 0.2], [3, 1.6, -1.8, -0.4], [4, 1.9, 1.2, 0.8], [5, 2.6, -1.6, -0.5]]) decor('sk_bell', rests[i].x + dx, rests[i].y, rests[i].z + dz, yaw, 1);
  C.plan = { RC, F0, F1, F2, F3, C0, C1, E, V, T, PT, M, H, X, Z0, Z1, rests, bridge: [0, F0, 2.6], knight: { x: -3.2, y: 0, z: 23.4, yaw: 0.5 }, gate: { x: 0, z: 21 }, braid: { x: 0, y: F3 + 0.9, z: PT.z + 4.75, foot: F2 }, windows: null,
    armour: [[-5.9, F0, -29.5, PI / 2], [5.9, F0, -29.5, -PI / 2], [-5.9, F0, -34, PI / 2], [5.9, F0, -34, -PI / 2], [8.4, F0, -30.6, PI / 2], [13.2, F0, -28, -PI / 2], [-6.9, F1, -29, PI / 2], [6.9, F1, -33, -PI / 2], [6.9, F1, -38, -PI / 2], [-6.9, F1, -38, PI / 2]] };
  C.areas = [{ key: 'castle', x: 0, y: 0, z: 40, r: 40, mood: 'high' }]; C.areaAt = () => C.areas[0];
  K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 200, zones: [] }); C.zones = C.areas; C.zoneAt = () => 0;

  // ---------------------------------------------------------- the net: 8 m under where you last stood firmly, so nobody falls further back than that
  let who = null; const net = () => { const p = who, l = p?.last; return !p || C.free || !l || l.y < 1.5 && l.y > -2 && Math.hypot(p.x, p.z) < 80 && p.y > -3 ? -26 : l.y - 8; }; C.net = net; C.wet = () => true; C.level = () => net() + 3.8; // worked out when it is asked: after a hop to another place the old net is gone at once
  C.hints = [{ show: 'wall', x: -36.1, y: 36.8, z: -31.5, r: 4, times: 3 }, { show: 'rope', x: -5, y: 27, z: -61, r: 2, times: 2 }];
  C.free = false; // jumped off on purpose: then the lawn catches you
  C.tend = p => { who = p; if (p.ground && !p.ground.move) C.free = false; };
  return C;
}

// the words of this land: [Dutch, Chinese]
const TEXTS = {
  'area.castle': ['Hemelkasteel', '天空城堡'],
  'cs.talk': ['Praten', '聊聊'], 'cs.bell': ['Naar de laatste bel', '去最后的铃铛'], 'cs.up': ['Naar de prinses', '去找公主'], 'cs.up1': ['Klimmen', '爬上去'], 'cs.down': ['Naar beneden', '下去'],
  'cs.k1': ['Halt! O, een gast. Hoor je dat?', '站住！哦，是客人。你听见了吗？'], 'cs.help': ['Red mij!', '救命！'],
  'cs.k2': ['Dat is de prinses. Ze roept al dagen.', '那是公主，喊了好几天了。'], 'cs.k3': ['Mijn harnas is te zwaar om te springen. Ga jij?', '我的盔甲太重，跳不动。你能去吗？'],
  'cs.k4': ['Bij elke bel mag je uitrusten.', '每个铃铛都可以休息。'], 'cs.go': ['Klim naar het kasteel', '爬到城堡去'],
  'cs.r1': ['De molens', '风车'], 'cs.r2': ['De kettingen', '铁链'], 'cs.r3': ['De grote toren', '大塔楼'], 'cs.r4': ['De daken', '屋顶'], 'cs.r5': ['Het kasteel!', '城堡到了！'],
  'cs.half': ['Bijna! Niet naar beneden kijken.', '快到了！别往下看。'], 'cs.v1': ['De prinses roept al de hele week.', '公主已经喊了一个星期了。'], 'cs.v2': ['Op dat rode kussen spring je heel hoog!', '踩上那个红垫子，能跳得好高！'], 'cs.v3': ['Tikkie! Jij bent hem!', '抓到啦！轮到你了！'], 'cs.v4': ['Hier kijk ik graag naar de waterval.', '我喜欢在这里看瀑布。'], 'cs.v5': ['Vers brood! Voor als je gaat klimmen.', '新鲜面包！爬之前吃一点吧。'],
  'cs.boo': ['Boe!', '哇！'], 'cs.lost': ['Goed gevecht. Nog een keer?', '打得不错，再来一次？'], 'cs.g1b': ['Knap! De trap is open.', '厉害！楼梯开了。'], 'cs.g2b': ['Ga maar. Pas op voor de draak.', '去吧，小心那条龙。'],
  'cs.d1': ['Grrr. Wie maakt mij wakker?', '呼……谁把我吵醒了？'], 'cs.d2': ['Goed dan. Jij bent aardig.', '好吧，你人不错。'],
  'cs.p1': ['Je bent er! Hier, pak mijn haar!', '你来啦！抓住我的头发！'], 'cs.climb': ['Klim omhoog', '往上爬'],
  'cs.p2': ['Hoera! Er komt echt iemand!', '太好了！真的有人来了！'], 'cs.p3': ['Opgesloten? Ik? Nee hoor. De deur is open.', '被关着？没有呀，门开着呢。'], 'cs.p4': ['Ik verveelde me. Bij "kom spelen" kwam niemand.', '我好无聊。喊“来玩吧”，没人来。'], 'cs.p5': ['Bij "red mij" kwam jij wel!', '喊“救命”，你就来了！'], 'cs.p6': ['Mag ik een keer mee naar jouw kamp?', '我可以去你的营地玩吗？'],
  'cs.w1': ['Praat met de ridder', '去找城门口的骑士'], 'cs.w2': ['Versla ridder Bram', '打败骑士布拉姆'], 'cs.w3': ['Zoek ridder Roos', '去楼上找骑士萝丝'], 'cs.w4': ['Ga naar de draak', '去屋顶找那条龙'], 'cs.w5': ['Klim langs de vlecht', '顺着辫子爬上去'],
  'cs.friend': ['De prinses is je vriendin', '公主成了你的朋友'],
  'cs.c1': ['De draak snurkt. Hoor je het?', '龙在打呼噜，听见了吗？'], 'cs.c2': ['Van hier zie je alle schildpadden.', '从这里能看到所有的大龟。'], 'cs.c3': ['Mijn vlecht? Die is elf jaar oud.', '我的辫子？留了十一年了。'], 'cs.c4': ['Kom je snel weer?', '你很快会再来吗？'],
};
