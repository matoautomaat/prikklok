// CLOUD GARDEN: the world. One fixed garden of floating islands, always the same: everybody can learn it by heart.
// Made with the bricks of kit.js; the looks are the names of pieces.js (things somebody built) and nature.js (what grows).
//
// How to read it: x is to the side, y up, the way goes towards -z. Three lines run through the garden. They part and meet again:
//   safe      wide and easy, a little longer: only run, jump and second jump
//   balanced  the middle: umbrella, slide, steam, gears
//   short     dives, drums, wall jumps and rails: clearly quicker for who can
// The first garden teaches by playing: hop (the fence), leaf, second jump (with a floor under it), umbrella.
//
// For the picture (world.js):
// - a solid with look 'none' is the body of a piece of C.decor (a post, a trunk, a wall): draw nothing for it
// - C.decor[i].turn = { axis, w }: it turns, w radians a second (the millwheel; its buckets keep the same time)
import { Math } from './combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { createKit } from './kit.js';

export const WORLD = 1; // raise this when anything in the world moves: old records and ghosts no longer fit

// half sizes and heights, the same numbers as PIECES (tests/sky/world.test.mjs compares them); the rocks are in nature.js
export const SIZE = {
  slab: [1.2, 1.2, 0.5], slab_l: [2.2, 2.2, 0.6], deck: [2.5, 2, 0.35], walk: [1.3, 3, 0.4], roof: [3, 2, 0.6], ledge: [1.6, 0.9, 0.5], raft: [1.6, 1.6, 0.5], boat: [1.1, 2.4, 0.6], bucket: [0.9, 0.7, 0.35],
  wall: [0.5, 3, 7], tower: [1, 1, 9], door: [1.5, 0.3, 2.6], crate: [0.5, 0.5, 1],
  plinth: [1.4, 1.1], pillar: [0.8, 5], drum: [2.2, 0.8], gear: [2.6, 0.6], gear_l: [4.2, 0.7], lily: [1.5, 0.35], drumskin: [1.5, 0.9], jar: [0.8, 1.5], vent: [1.6, 0.3], hub: [0.8, 2],
};
const ROCK = { rock_a: [1.5, 1.2, 1.35], rock_b: [1, 0.9, 1.9], rock_c: [0.8, 0.65, 0.55] };

export function makeCourse({ level = 2 } = {}) {
  // the same dice on every level, so the outlines of the islands are the same too: only the dangers change
  const K = createKit({ seed: WORLD + (0.5 - level) / 7919, level }), { C, lv } = K; C.seed = WORLD;
  const { land, coin, line, lantern, gem, decor, water, falls, path, node, onto } = K, TAU = Math.PI * 2, PI = Math.PI;

  // ---------------------------------------------------------- helpers
  const put = (name, x, y, z, o = {}) => { const s = SIZE[name]; return s.length === 3 ? K.box(x, y, z, s[0], s[1], { look: name, h: s[2], ...o }) : K.cyl(x, y, z, s[0], { look: name, h: s[1], ...o }); };
  const body = (x, y, z, r, h) => K.cyl(x, y, z, r, { look: 'none', h }), block = (x, y, z, hx, hz, h) => K.box(x, y, z, hx, hz, { look: 'none', h });
  const bite = (s, x1, z1, x2, z2, r) => { // take a piece out of an island, as wide as 2r from one point to another
    const sd = s.sd, dx = x2 - x1, dz = z2 - z1, l = dx * dx + dz * dz || 1; s.sd = (x, z) => { const u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l)); return Math.max(sd(x, z), r - Math.hypot(x - x1 - dx * u, z - z1 - dz * u)); }; return s; };
  const jar = (g, x, z, n = 5) => { const y = g.top(x, z); put('jar', x, y + 1.5, z, { crack: 30 }); for (let i = 0; i < n; i++) coin(x + (i % 2 ? 0.25 : -0.25), y - 0.35 + i * 0.3, z); }; // a jar full of coins
  // a festival drum, sunk in the grass so far that you can run onto it from all sides
  const skin = (g, x, z, v) => { let y = 1e9; for (let i = 0; i < 8; i++) y = Math.min(y, g.top(x + Math.cos(i * TAU / 8) * 1.7, z + Math.sin(i * TAU / 8) * 1.7)); y = Math.max(y + 0.38, g.top(x, z) + 0.06); put('drumskin', x, y, z, { bounce: v }); return y; };
  // a ring of coins over a drum, a little further on: who runs onto the drum flies through it
  const ring = (x, y, z, r = 0.75, n = 5) => { for (let i = 0; i < n; i++) coin(x + Math.cos(i / n * TAU) * r, y - 0.9, z + Math.sin(i / n * TAU) * r); };
  const lamp = (g, x, z, yaw = 0) => lantern(x, g.top(x, z), z, { yaw }); // a lantern on the grass
  // what grows. A trunk has a body, a rock is a rock you can climb; bushes, reeds and flowers let you through
  const tree = (g, name, x, z, s = 1.4, yaw = x * 7 + z) => { const y = g.top(x, z); decor(name, x, y, z, yaw, s); body(x, y + 2.2 * s, z, 0.26 * s, 2.2 * s + 0.3); };
  const rock = (g, name, x, z, s = 1, yaw = 0) => { const [hx, hz, h] = ROCK[name], y = g.top(x, z) - 0.1 * s; decor(name, x, y, z, yaw, s); block(x, y + h * s * 0.94, z, hx * s * 0.86, hz * s * 0.86, h * s); };
  const grow = (g, name, list) => { for (const [x, z, s = 1] of list) decor(name, x, g.top(x, z), z, x * 5 + z * 3, s); };
  const bamboo = (g, x, z, s = 1.2) => { decor('bamboo', x, g.top(x, z), z, x + z, s); body(x, g.top(x, z) + 2.4, z, 0.45 * s, 2.7); };
  const far = (x, y, z, s, yaw = 0) => decor('islet_far', x, y, z, yaw, s);
  // a stone lying on a small rock of its own in the air
  const stone = (x, y, z, r = 2.15) => { land({ x, y: y - 0.35, z, h: 3.4, blobs: [[0, 0, r]], ragged: 0.2 }); return put('drum', x, y, z); };

  // ---------------------------------------------------------- the islands
  // z:   14 A -27 | leaves | -34 B -51 | V -57 -78 | the wide gap | D -94 -119 | E -124 -146 | up the cliff: F -146 -165 | gears | G -181 -205
  const A = land({ x: 0, y: 0, z: -6, h: 9, blobs: [[0, 6, 13], [-10, -4, 9], [10.5, -3, 11], [1, -13, 8.5], [-6, -13, 6.5]], hills: [[-14, -4, 9, 2.4], [9.2, -2.2, 6.2, -0.75], [19, 5, 9, 2.2], [0, -15, 8, 0.7]] });
  const A2 = land({ x: 29, y: 0.6, z: -13, h: 4, blobs: [[0, 0, 2.7], [1.6, -1.2, 2]], ragged: 0.3 }); // for the curious
  const B = land({ x: -11, y: 0.3, z: -42, h: 7, blobs: [[0, 0, 8], [-7, 3, 5.5], [2.5, -4, 5.5]], hills: [[-9, 2, 7, 1.2], [0, 0.6, 4.8, -0.7]] });
  const L = land({ x: -4, y: -2.6, z: -55, h: 3.5, blobs: [[0, 0, 4], [4.5, -0.5, 3]], ragged: 0.25 }); // under the gap: who falls, lands here
  const V = land({ x: 3, y: 0.5, z: -65, h: 9, blobs: [[0, 0, 8.5], [-8, 0.5, 6], [8, 1.6, 7.6], [1.5, -7, 6]], hills: [[2, -8, 11.5, 4.6]] });
  const Q = land({ x: -19, y: 0.6, z: -82, h: 6, blobs: [[0, 0, 5.4], [-3.4, 1.6, 4], [2.6, -2.4, 3.6]], hills: [[-4.6, 1, 4.6, 0.9]] });
  const D = land({ x: 0, y: -1.4, z: -106, h: 9, blobs: [[0, 2, 10], [-10, 1, 7], [10, 3, 8], [1, -6, 7], [-11, -3, 5.5], [-9, 5, 6]], hills: [[1, 8, 14, 4.5], [-14, 7, 8.5, 4]] });
  const E = land({ x: 0, y: -1.4, z: -136, h: 9, blobs: [[0, 1.4, 11], [-11.5, 5, 6.5], [-13, -3, 8], [11.5, -2, 8.5], [-2, -7, 8]], hills: [[13, -5, 7, 0.9], [-6, -7.4, 4.6, -0.7], [6, -7.6, 4, -0.65]] });
  // (F has a low y and one very wide hill, and so have the pools: bots take an island that lies higher for a rock)
  const F = land({ x: -2, y: 3.3, z: -156, h: 8, blobs: [[0, 0, 9.5], [-11.5, -1, 8.5], [10, 1, 9], [-5, 3, 8]], hills: [[0, 0, 90, 1.12]] });
  const H = land({ x: -19.5, y: 4.5, z: -174.6, h: 6, blobs: [[0, 0, 5], [-3, -1.5, 4]], hills: [[-4, -1, 5, 0.6]] });
  const M = land({ x: 1.4, y: -1.4, z: -173, h: 5, blobs: [[0, 0, 5.6], [-3.4, 1.4, 4.4], [3.6, -1, 4]] }); // under the gears
  const G = land({ x: 0, y: 4.6, z: -192, h: 9, blobs: [[0, 0, 11], [-10, 3.4, 7], [11, 3.6, 6.6]], hills: [[0, -5, 9, 0.8]] });

  // ========================================================== 1 LOTUS LANDING
  // the meadow: run, hop, coins. Nothing here can hurt you
  K.checkpoint(A, 2, { x: 0, hx: 7, hz: 5 }); node(0, 0, -6, { r: 2, spread: 1 });
  const fence = (x, z, y = 0) => { decor('fence', x, y, z); block(x, y + 1, z, 1, 0.1, 1); };
  for (const [x, z] of [[-7, -7], [-5, -7.2], [-3, -7.4], [-1, -7.6], [1, -7.6], [3, -7.4]]) fence(x, z);
  line(5, u => { const z = -4 - u * 6.6; return [0.7 * Math.sin(u * 3.1), 1.7 * Math.max(0, 1 - ((z + 7.6) / 2.6) * ((z + 7.6) / 2.6)), z]; }); // over the fence
  line(4, u => [-1.1 * Math.sin(u * 3), 0.15 + u * 0.35, -13 - u * 9.5]); // through the gate
  lamp(A, 1.6, -4.6); lamp(A, 1.65, -19); jar(A, -7.6, -17.4);
  // the moon gate, large enough for the camera behind you: it frames the golden tree
  { const x = 0, z = -14.4, k = 1.35, y = A.top(5, z) - 0.05; decor('moongate', x, y, z, 0, k); for (const q of [-1, 1]) { block(x + q * 3.4 * k, y + 2.5 * k, z, 1.1 * k, 0.6 * k, 2.8 * k); block(x + q * 2.9 * k, y + 4.3 * k, z, 0.75 * k, 0.45 * k, 1.8 * k); } block(x, y + 5.85 * k, z, 2.3 * k, 0.45 * k, 0.85 * k); }
  K.checkpoint(A, -21, { x: -4, y: 0.3, hx: 17, hz: 4 }); node(0, 0.5, -20.5, { r: 1 }); node(-1.5, 0.3, -26, { r: 1.2 });
  // to the right: a pond, a pavilion, and coins that lead to a small island with a golden dumpling
  water(9.2, -0.24, -8.2, [[0, 0, 5.4]]);
  { const x = 15.4, y = 0.05, z = -10.4; decor('pavilion', x, y, z); block(x, y + 0.4, z, 3, 3, 0.4); for (const a of [-1, 1]) for (const b of [-1, 1]) body(x + a * 2.35, y + 3.5, z + b * 2.35, 0.22, 3.1); coin(14.4, y + 0.4, -10.4); coin(16.6, y + 0.4, -10.8); }
  line(3, u => [21.4 + u * 4, 1.6 + Math.sin(u * 3.14) * 0.9, -12.3 - u * 0.5]); gem(29.6, 0.6, -13.6);
  // a gap with a lotus leaf in it
  const dip = (s, ph, a = 0.1) => { s.move = (t, o) => { o.y += a * Math.sin(t * 1.3 + ph); }; return s; };
  onto(dip(put('lily', -3.4, -0.2, -30.6), 0)); coin(-3.4, -0.2, -30.6); node(-8.5, 0.3, -37, { r: 1.6 });
  // straight on: a row of leaves (balanced)
  [[4.2, -30.8], [6.2, -36.8], [4, -42.8], [5.8, -48.9]].forEach(([x, z], i) => { dip(put('lily', x, -0.15, z), i * 1.7, 0.13); coin(x, -0.1, z); });
  // further right: two big stones far apart (short)
  stone(13, 0.7, -29.8); stone(12.2, 1.2, -43.6); line(3, u => [13 - u * 0.6, 2.6 + Math.sin(u * 3.1) * 0.7, -34 - u * 5]); lantern(13.9, 0.7, -30.6);
  // the pond island: a drum throws you up through a ring of coins, to a raft in the air with a golden dumpling
  K.checkpoint(B, -40.5, { x: -7.4, y: 0.3, hx: 10, hz: 7 }); lamp(B, -6.1, -37.6); water(-11, 0.02, -41.4, [[0, 0, 4.2]]);
  ring(-15.3, skin(B, -15, -46, 15.5) + 4, -46.5); put('raft', -18.4, 5, -51.4); gem(-18.4, 5, -51.4);
  line(4, u => [-8.2 + u * 1.6, 0.3, -42 - u * 7.5]); node(-7.6, 0.3, -45.6, { r: 1.6 }); node(-6.8, 0.3, -50, { r: 1.2 });
  // the first gap for the second jump. Under it an island, and two ledges on the rock to climb back
  put('ledge', 1, -1.5, -55.9); put('ledge', 3.9, -0.45, -55.5);
  line(3, u => [-6.4 + u * 1.2, 2.2 + Math.sin(u * 3.14) * 0.9, -52.4 - u * 4.4]); node(-4.6, 0.5, -60.5, { r: 1.5 });

  // the viewpoint: a hill, and at the top a deck above the clouds
  K.checkpoint(V, -60, { x: 5, y: 0.55, hx: 18, hz: 3 }); lamp(V, -5.4, -61.2, PI); lamp(V, 6.1, -67); lamp(V, 9.8, -61.8);
  put('deck', 4.5, V.top(4.5, -76.5) + 0.12, -78.2); line(3, u => [4 + u * 0.5, V.top(4 + u * 0.5, -65 - u * 8), -65 - u * 8]);
  ring(9.5, skin(V, 9, -73.4, 17) + 4.7, -74.5);
  // the great arc over the wide gap: the umbrella (balanced)
  [6.5, 8.1, 7.9, 7.1, 6.4, 5.7].forEach((y, i) => coin(4.2 - i * 0.5, y, -81 - i * 2.8));
  // round by the left: under a gate, over a stone to a small garden, and on (safe)
  { const x = -8, z = -67.4; decor('arch_small', x, 0.5, z); for (const q of [-1, 1]) body(x + q * 2.4, 4.5, z, 0.28, 4.2); }
  node(-7.8, 0.6, -66, { r: 1 }); node(-8.8, 0.6, -69, { r: 0.9 });
  const P1 = stone(-12.8, 0.3, -74.4), P3 = stone(-14.8, 1.15, -91); onto(P1); coin(P1.x, 0.3, P1.z); coin(P3.x, 1.15, P3.z);
  line(4, u => [-16.4 - Math.sin(u * 3.1) * 1.4, 0.65, -79 - u * 6.6]); jar(Q, -23.2, -80.6); lamp(Q, -18, -84.4);
  node(-17.4, 0.6, -80.5, { r: 1.4 }); node(-16.6, 0.6, -85.4, { r: 1.1 }); onto(P3);
  // the boat under the wide gap: it brings you to a raft with a dumpling, and steam brings you back up
  line(3, u => [2.6 - u * 1.8, 4.4 - u * u * 6, -81.6 - u * 3.6]); put('boat', -3, -3, -86.4, { hx: 2.4, hz: 1.1, yaw: PI / 2, move: (t, o) => { o.x += 4.2 * Math.sin(t * 0.55); } });
  put('raft', 5.6, -3.2, -87); gem(5.6, -3.2, -87.8); put('raft', 9.6, -3, -89.6); put('vent', 9.6, -2.7, -89.6); K.lift(9.6, -89.6, 1.4, -2.9, 4, { v: 8.5 }); line(3, u => [9.6, -0.5 + u * 3.4, -89.6]);

  // ========================================================== 2 WATERFALL TERRACES
  K.zone = 1;
  // the green slope: slide down between the jars, under the low roof, and a long jump
  K.checkpoint(D, -98, { x: 0, y: D.top(1, -98) - 0.15, hx: 15, hz: 3.2 }); // the hill of the slope, and the lower one on the safe way
  lamp(D, 2.7, -98.8);
  jar(D, -1.6, -105.5, 4); jar(D, 3.6, -107, 4); line(4, u => [1.2 + Math.sin(u * 5) * 0.9, D.top(1, -102 - u * 8), -102 - u * 8]);
  { const y = -1.4, z = -114.6; put('roof', 1, y + 1.7, z); for (const s of [-1, 1]) put('crate', 1 + s * 2.5, y + 1.1, z); line(2, u => [1, y - 0.45, z + 1 - u * 2]); }
  line(4, u => [1, -0.4 + 1.5 * Math.sin(u * 3.14), -119.6 - u * 5.4]);
  // to the left down to the curved bridge (safe)
  node(-10.4, D.top(-10.4, -99), -99, { r: 1.6 }); node(-11, D.top(-11, -106), -106, { r: 1.6 }); node(-11, -1.4, -112.4, { r: 1 }); lantern(-9.6, -1.4, -112); line(3, u => [-10.4 - u * 0.6, D.top(-10.4 - u * 0.6, -99.5 - u * 8), -99.5 - u * 8]);
  { const x = -11, z = -118.6, y = -1.36, arc = [0, 0.67, 1.07, 1.2, 1.07, 0.67, 0]; decor('bridge', x, y, z); for (let i = 0; i < 6; i++) K.ramp(x, z + 5 - i * 2, 1.3, 1, y + arc[i], y + arc[i + 1], { look: 'none', h: 0.4 }); line(3, u => [x, y + 1.2 * Math.sin((0.15 + u * 0.7) * 3.14), z + 4.4 - u * 8.8]); node(x, y + 1.1, z, { r: 0.9 }); node(x, -1.4, z - 6.8, { r: 1.2 }); }
  // to the right: up between two towers to the first rail, beside a waterfall (short). Who misses the drum can kick up between the towers
  for (const s of [-1, 1]) put('tower', 12.6 + s * 2.3, 5.2, -97.6);
  put('slab_l', 12.6, 4.5, -101.2); put('pillar', 12.6, 3.9, -101.2); lantern(14.1, 4.5, -102.4);
  K.rail(12.6, -103.7, -128, 3.75, 2); line(5, u => [12.6, 3.6 - u * 1.4, -107 - u * 16]);
  const W1 = land({ x: 19.5, y: 7.5, z: -115, h: 6, blobs: [[0, 0, 3.6], [0.6, -3, 2.6]], ragged: 0.3 }); falls(16, 7.4, -115, 3, 17, -PI / 2);

  // the falls: a garden below the cliff, and five ways up
  K.checkpoint(E, -130.6, { y: -1.4, hx: 15, hz: 4.4 }); lamp(E, 2.3, -130.6);
  // stepped pools on the left (safe)
  const T = [[-14.4, -1, -138, 4], [-18.4, 0.45, -143.4, 4.1], [-13.8, 1.9, -147.6, 3.9]].map(([x, y, z, r], i) => { const s = land({ x, y, z, h: 2.6 + i, blobs: [[0, 0, r], [i === 1 ? 2.4 : -2.4, 1, r - 1.4]], hills: [[0, 0, 20, 1]], ragged: 0.25 }); return s; });
  for (const [x, y, z] of [[-14.6, 0, -136.6], [-16, 0, -138.4], [-18.3, 1.45, -141.6], [-17.4, 1.45, -143], [-14.4, 2.9, -146.4], [-13.4, 2.9, -147]]) coin(x, y, z); lamp(T[0], -16.4, -136.8);
  node(-14, -1.4, -132.4, { r: 1 }); node(-14.2, 0, -134.8, { r: 1.1 }); node(-16.4, 0, -138.4, { r: 1.1 }); node(-17.4, 1.45, -141, { r: 1 }); node(-16.4, 1.45, -144.2, { r: 1 }); node(-14.6, 2.9, -146, { r: 1.1 }); node(-14, 4.4, -149.2, { r: 1.2 }); node(-13, 4.4, -152.5, { r: 1.5 });
  falls(-12, 0, -134.6, 2.2, 1.5, 0.35); falls(-21, 1.45, -139.6, 2.2, 1.6, -0.3); falls(-11.4, 2.9, -144.4, 2.4, 3, 0.5);
  water(-12.7, 0.03, -136.2, [[0, 0, 1.7]]); water(-20.4, 1.48, -141.2, [[0, 0, 1.7]]); water(-12.3, 2.93, -146, [[0, 0, 1.8]]); // what feeds them: ankle deep, you can walk through it
  // behind the great fall is a cave with a golden dumpling: look for the light
  bite(F, -6, -142, -6, -150.4, 2.1); land({ x: -7.4, y: -1.78, z: -149.4, h: 1.6, blobs: [[0, 0, 3.2], [2.6, -0.6, 2.8]], ragged: 0.2, flat: true }); /* closes the gap along the wall of the cave */ land({ x: -6, y: 4.38, z: -148.6, h: 1.5, blobs: [[0, 0, 3.4], [0, -1.2, 3]], ragged: 0.25, flat: true });
  water(-6, -1.62, -143.4, [[0, 0, 4]]); water(-6, 4.42, -147.7, [[0, 0, 2.6], [0.5, -2, 1.7]]); falls(-6, 4.4, -145.2, 4.6, 6.1); gem(-6, -1.4, -150.6); line(3, u => [-6, E.top(-6, -140.4 - u * 7.5), -140.4 - u * 7.5]);
  // steam in the middle (balanced)
  put('vent', 0.4, -1.1, -141.6); K.lift(0.4, -141.6, 1.45, -1.3, 5.2, { v: 9, period: lv(0, 3.4, 3), on: lv(1, 2.3, 1.7) }); line(4, u => [0.4, -0.4 + u * 5.4 + Math.max(0, u - 0.7) * 3, -141.6 - Math.max(0, u - 0.7) * 5]);
  // the millwheel under the second fall: four buckets carry you up
  { const x = 6, y = 1.8, z = -143, r = 2.75, w = lv(0.6, 0.72, 0.85); decor('millstand', x, y, z); decor('millwheel', x, y, z, 0, 1, { turn: { axis: 'x', w: -w } }); falls(x, 4.4, -146.7, 2, 6.1); water(x, -1.62, -143.6, [[0, 0, 3.4]]);
    for (let k = 0; k < 4; k++) put('bucket', x, y - 0.15, z, { move: (t, o) => { const a = w * t + k * TAU / 4; o.z += r * Math.cos(a); o.y += r * Math.sin(a); } }); }
  // the shaft on the right: from wall to wall, and from the top onto the second rail (short)
  for (const x of [11, 15]) put('wall', x, 6.2, -141.6); put('roof', 13, 6.8, -143.4); for (const [x, y, z] of [[12.2, 1.6, -139.5], [13.8, 3.2, -140], [12.2, 4.8, -140.5]]) coin(x, y - 0.9, z);
  K.rail(15, -145.9, -160, 5.9, 5.1); K.rail(15, -166, -181.6, 5.6, 5); line(3, u => [15, 5.3 - u * 0.4, -148 - u * 10]); line(3, u => [15, 5.3 - u * 0.4, -168 - u * 10]); lantern(13.9, 4.4, -154.4);

  // the machines: a pole that turns, gears that carry you, ladles that swing
  K.checkpoint(F, -152.6, { x: -5, y: 4.4, hx: 14, hz: 2.6 }); lamp(F, 2.6, -152.2); lamp(F, -12.5, -156.4, PI);
  K.hub(-0.6, 4.4, -158); K.sweeper(-0.6, 4.4, -158, 4.4, lv(0.9, 1.35, 1.8), { ph: 1, arms: lv(1, 1, 2) });
  // safe: over a bridge to the island of the great teapot, and over another one to the bell
  node(-13.6, 4.4, -158, { r: 1.5 }); node(-17, 4.4, -163.6, { r: 0.9 });
  put('walk', -17, 4.42, -167.5); put('walk', -14.6, 4.5, -178); put('walk', -14.6, 4.5, -184); coin(-17, 4.45, -166); coin(-17, 4.45, -169); line(3, u => [-14.6, 4.5, -176.6 - u * 7]); lamp(H, -18.2, -172.8);
  { const x = -22.6, z = -176, y = H.top(x, z) - 0.1; decor('teapot_giant', x, y, z, 0, 1); body(x, y + 3.9, z, 2.3, 3.9); }
  node(-17, 4.5, -171.6, { r: 0.9 }); node(-14.8, 4.5, -175.4, { r: 0.8 }); node(-14.6, 4.5, -182, { r: 0.8 }); node(-11, 4.6, -188, { r: 1.5 });
  // balanced: two gears and a ladle. Below them an island, and steam that brings you up again
  { const w = lv(0.35, 0.5, 0.65); put('gear_l', -1, 4.4, -171, { spin: w }); put('gear', 2.2, 4.4, -176.45, { spin: -w * 20 / 12 }); put('pillar', -1, 3.7, -171, { h: 5.2 }); put('pillar', 2.2, 3.8, -176.45, { h: 5.4 }); K.swing('ladle', 4.4, -171, -1, { ph: 0.6, w: 1.5 }); line(3, u => [-1 + u * 3, 4.4, -168.5 - u * 7.5]);
    put('vent', 5.9, -1.1, -175.2); K.lift(5.9, -175.2, 1.45, -1.3, 6.4, { v: 9 }); }
  // a drum at the edge: up through a ring, and with the umbrella over everything
  ring(5.1, skin(F, 5, -161.8, 17) + 4.7, -162.8); put('raft', 8.6, 9.2, -175); gem(8.6, 9.2, -175);
  // a courtyard: break the door
  put('door', 10.6, 7, -156, { crack: 20 }); for (const x of [8.8, 12.4]) put('wall', x, 7.4, -159, { h: 7 }); put('wall', 10.6, 7.4, -162.2, { h: 7, hx: 2.3, hz: 0.5, yaw: PI / 2 }); gem(10.6, 4.4, -160.2);

  // the bell garden: ring the gong
  K.checkpoint(G, -185.6, { x: 0, y: 4.6, hx: 14, hz: 3 }); lamp(G, 1.9, -186.2); line(4, u => [-1 + u, G.top(0, -188 - u * 6), -188 - u * 6]); node(0, 5, -192, { r: 2 }); node(0, 5.2, -200, { r: 3 });
  decor('gong', 0, G.top(0, -198), -198);
  // level 3: two more poles
  if (level === 3) { K.hub(-7, -1.4, -131); K.sweeper(-7, -1.4, -131, 4.2, 1.2, { ph: 0 }); K.hub(0, G.top(0, -190.5), -190.5); K.sweeper(0, G.top(0, -190.5), -190.5, 4, 1.4, { ph: 2, arms: 2 }); }

  // ========================================================== what grows and what stands beside the way
  // Every view has a frame (trees, a gate), a middle (the next island) and the golden tree at the end. Nothing tall stands behind a landing place: the camera is there.
  const look = (name, x, y, z, yaw = 0, s = 1) => decor(name, x, y, z, yaw, s), stand = (g, name, x, z, yaw = 0, r = 0.12, h = 2) => { const y = g.top(x, z); look(name, x, y, z, yaw); body(x, y + h, z, r, h + 0.2); };
  const sign = (g, x, z, dx, dz) => stand(g, 'signpost', x, z, Math.atan2(dz, -dx)); // the arrow points along (dx, dz)
  const festoon = (g, x, z, w = 3) => { const y = g.top(x, z); for (const q of [-1, 1]) { look('banner', x + q * w, g.top(x + q * w, z), z, 0); body(x + q * w, y + 4.4, z, 0.12, 4.6); } look('lantern_string', x, y + 4.1, z, 0, w / 3); }; // two flags with lanterns between them

  // Lotus Landing: a stone path from the first step to the gate
  path(2.1, [0.2, 5], [0.9, -1], [-0.6, -6], [0.3, -11], [0, -15], [0.5, -19], [-0.6, -23], [-3, -27]); path(1.5, [2.3, -17.8], [5, -17.6], [10, -16.2], [12.4, -13]); path(1.3, [18.4, -11.2], [20.6, -12]);
  tree(A, 'tree_round', -11.8, -6.4, 1.75); tree(A, 'tree_maple', -16.4, -11.4, 1.5); tree(A, 'tree_gold', 17, -2.6, 1.8); tree(A, 'tree_round', 12.6, 0.4, 1.35); tree(A, 'tree_round', -11.4, 3.2, 1.5); tree(A, 'tree_gold', -8.4, 9, 1.4); tree(A, 'tree_maple', 8.6, 8, 1.3); tree(A, 'tree_round', -9.6, -20.8, 1.15);
  bamboo(A, -17, -7.2, 1.25); bamboo(A, -14.9, -4.6, 1.1); bamboo(A, 19.2, -5.8, 1);
  rock(A, 'rock_a', -8.2, -7.2, 1.25, 0.3); rock(A, 'rock_b', -6.4, -21.6, 0.8, 0.5); rock(A, 'rock_a', 6.4, -20.2, 0.9, 2.9); rock(A, 'rock_a', 13.2, -3.6, 1.05); rock(A, 'rock_c', 4.5, -4.6, 1); rock(A, 'rock_c', 13.9, -15.7, 1.1, 1); rock(A, 'rock_b', 3.6, -10.4, 0.5, 2); rock(A, 'rock_a', -12.6, -15.4, 1);
  grow(A, 'bush', [[-9.8, -8.2, 1.2], [-7, -5.4, 0.9], [-5.6, -20, 1], [5, -21.4, 1.1], [7.6, -19, 0.9], [14.4, -2.6, 1.2], [18.2, -14.6, 1], [-13.6, -14.2, 1.3], [-10.6, -20, 1], [11, -17.2, 0.8], [-4.8, 7, 1.1], [6.8, 6.4, 1.2]]);
  grow(A, 'flowers', [[-3.6, -3.4, 1.3], [3.4, -5.6, 1.1], [-5.4, -9, 1.2], [3, -9.4, 1.2], [-3.4, -18.6, 1.2], [3.4, -19.4, 1], [-9.6, -19.4, 1.3], [12.4, -13.8, 1.2], [3.8, -22.6, 1.1], [-5.2, -24, 1], [-1.8, 1.4, 1.2], [2.8, 1, 1]]);
  grow(A, 'reeds', [[5.6, -5.4, 1], [6.4, -12.2, 1.1], [12.6, -5.2, 1.1], [4.4, -8.8, 0.9], [11.4, -12.6, 0.9]]); for (const [x, z, s] of [[8, -10.4, 1.2], [11, -7, 1.1], [7.2, -6.6, 0.9], [10.2, -11.2, 0.8]]) look('lotus_small', x, -0.24, z, x, s);
  for (const [x, z] of [[4.4, -11.2], [12.2, -15.2]]) stand(A, 'lantern_stone', x, z, 0, 0.36, 1.9); tree(A2, 'tree_maple', 30.6, -14.6, 0.95); grow(A2, 'flowers', [[28, -12, 0.8]]); grow(A2, 'bush', [[29.8, -11.6, 0.8]]);
  // the pond island, and the one under the gap
  path(1.7, [-8.6, -34.8], [-7.4, -39], [-7, -45], [-6.6, -50.6]); tree(B, 'tree_round', -20.6, -38.2, 1.5); tree(B, 'tree_gold', -16.2, -35.8, 1.35); tree(B, 'tree_maple', -17.6, -43.6, 1.05); bamboo(B, -22, -41, 1.05); rock(B, 'rock_a', -14.8, -37.8, 0.9, 0.4);  rock(B, 'rock_a', -11, -48.2, 0.7, 3);
  grow(B, 'bush', [[-18.6, -36.4, 1.1], [-12.8, -35.6, 1], [-9.6, -48.6, 0.9], [-20.6, -42.6, 0.9]]); grow(B, 'flowers', [[-9.4, -36, 1.1], [-4.6, -47.6, 1], [-11.8, -46.4, 1.1], [-18.8, -40.8, 1.2]]); grow(B, 'reeds', [[-14.4, -39.8, 1], [-8.4, -43.4, 0.9]]); for (const [x, z, s] of [[-12, -40, 1.1], [-10.2, -42.6, 0.9], [-12.6, -42.6, 0.8]]) look('lotus_small', x, 0.02, z, z, s);
  grow(L, 'flowers', [[-5.6, -53.4, 1], [-2, -56.6, 0.9]]); grow(L, 'bush', [[-6.4, -57, 0.9]]); rock(L, 'rock_c', -6.6, -54.4, 0.9);
  // the viewpoint: the arrow shows the easy way
  path(1.8, [-4.4, -57.6], [-4.8, -61], [-7.6, -65], [-8.8, -69.4]); path(1.6, [-3, -61.4], [0.6, -62.6], [3.6, -67], [4.5, -74]); sign(V, -3.2, -62.6, -0.8, -0.6);
  tree(V, 'tree_gold', -0.4, -59.8, 1.35); tree(V, 'tree_round', 16, -60.4, 1.55); tree(V, 'tree_maple', 15.6, -66.6, 1.25); bamboo(V, 13.6, -58.6, 1); tree(V, 'tree_round', -1.6, -71.6, 1.1); rock(V, 'rock_a', 13.4, -68, 1, 0.4); rock(V, 'rock_b', -0.6, -74, 0.8, 1); rock(V, 'rock_a', -2.4, -66, 0.8, 2.8); rock(V, 'rock_c', 7.4, -64, 1);
  grow(V, 'bush', [[14.2, -62.6, 1.2], [-3.6, -68, 1.1], [0.2, -72.4, 1], [12.4, -66, 1], [7.6, -76, 0.8], [1.2, -76.4, 0.8]]); grow(V, 'flowers', [[1.6, -64, 1.2], [6.8, -68.6, 1.2], [2.2, -70.4, 1.1], [-6.4, -63, 1], [10.6, -64.6, 1.1], [6.6, -75, 1]]);
  // the small garden on the way round
  path(1.4, [-16.2, -78], [-17.2, -81], [-16.6, -85], [-15.8, -87.6]); tree(Q, 'tree_maple', -22, -85, 1.45); tree(Q, 'tree_round', -24.8, -79.4, 1.15); rock(Q, 'rock_b', -21, -78, 0.8, 0.6); rock(Q, 'rock_a', -19.6, -86.6, 0.7); stand(Q, 'lantern_stone', -20.2, -83.2, 0, 0.36, 1.9); grow(Q, 'bush', [[-23.6, -83.2, 1], [-20.8, -76.9, 0.8]]); grow(Q, 'flowers', [[-19.4, -80.6, 1.2], [-21.2, -82, 1], [-14.6, -83.6, 0.9]]);

  // Waterfall Terraces. The slope: flags and lanterns over the slide
  path(1.8, [-9.6, -96.4], [-10.6, -101], [-11, -107], [-11, -114]); festoon(D, 1, -111.4); sign(D, -4.4, -97.4, -0.8, -0.6); tree(D, 'tree_gold', -15.2, -103, 1.6); tree(D, 'tree_maple', -6.2, -104.4, 1.1); tree(D, 'tree_round', 15.8, -105.6, 1.2); tree(D, 'tree_maple', 7.8, -106.4, 1.15); bamboo(D, -15.8, -107.8, 1.1); bamboo(D, 7.4, -96.2, 0.9);
  rock(D, 'rock_a', -5.4, -109.2, 1, 0.3); rock(D, 'rock_b', 7.2, -110.2, 0.9, 1); rock(D, 'rock_a', 15.8, -100.4, 0.8); rock(D, 'rock_c', -7.4, -112.6, 1); grow(D, 'bush', [[-6.8, -110.4, 1.1], [6, -109.4, 1], [-14.4, -110.6, 1.1], [16.4, -102.4, 1], [-13.4, -100.2, 1]]); grow(D, 'flowers', [[-3.6, -101.4, 1.2], [5.8, -101.6, 1.2], [-8.4, -105, 1.1], [-13, -108.6, 1.1], [9.6, -103.6, 1], [5.2, -113.4, 1]]);
  tree(W1, 'tree_maple', 21, -117, 1); grow(W1, 'bush', [[19.4, -112.8, 0.9]]); grow(W1, 'flowers', [[18.6, -116.8, 0.9]]);
  // the falls
  path(1.9, [-11, -125.4], [-11.6, -129.6], [-14, -133]); path(1.8, [1, -125.4], [1, -131], [0.4, -138.6]); path(1.5, [2.7, -132], [8, -133.4], [13, -137.6]); tree(E, 'tree_maple', -8.2, -131.6, 1.15); tree(E, 'tree_gold', 19.2, -137.5, 1.25); tree(E, 'tree_round', -5.8, -127.2, 1); bamboo(E, 18.4, -141, 1.1); bamboo(E, -2.4, -145.6, 0.9);
  rock(E, 'rock_a', -9.6, -141, 1, 0.5); rock(E, 'rock_b', -2.4, -142.8, 0.8, 1); rock(E, 'rock_a', 8.7, -139.4, 0.7, 2.6); rock(E, 'rock_a', 15.4, -132.6, 1); rock(E, 'rock_c', 3, -139.6, 0.9); grow(E, 'bush', [[-10, -139.4, 1], [16.8, -134.4, 1.2], [-17, -131.4, 1], [-7, -127.4, 0.8], [9.2, -145.6, 0.9]]); grow(E, 'reeds', [[-3, -141.2, 1.1], [-8.6, -139.9, 1], [3.6, -145, 1], [8.6, -142.4, 1]]);
  grow(E, 'flowers', [[-3.4, -133.4, 1.2], [5.4, -130.4, 1.2], [-8.4, -134, 1.1], [9.4, -136, 1], [14.6, -133.6, 1.1], [3.4, -136, 1]]); for (const [x, z, s] of [[-7.4, -142.4, 1], [-4.4, -143.2, 0.8], [5.2, -140.9, 0.7]]) look('lotus_small', x, -1.62, z, x, s); stand(E, 'lantern_stone', -3.4, -139.2, 0, 0.36, 1.9);
  for (const [i, x, z] of [[0, -15.6, -140.6], [1, -21, -144.6], [1, -16.6, -145.8]]) grow(T[i], 'reeds', [[x, z, 0.9]]); grow(T[1], 'bush', [[-21.6, -142.4, 0.9]]); grow(T[2], 'flowers', [[-11.6, -147, 0.9]]); grow(T[0], 'flowers', [[-12.4, -136.6, 0.9]]);
  // the machines, and the garden of the teapot
  path(2, [-13.4, -150.4], [-13.6, -156], [-15.4, -161], [-17, -164.6]); path(1.8, [0.4, -149], [1.6, -153], [2.4, -158], [0, -164.6]); tree(F, 'tree_gold', -20.4, -154.6, 1.45); tree(F, 'tree_round', -8, -163, 1.15); put('crate', 7.4, 5.4, -154.4); put('crate', 7.3, 5.4, -153.2); put('crate', 7.4, 6.4, -153.8); put('crate', -4.8, 5.4, -163.4);
  rock(F, 'rock_a', -20, -159.4, 0.9, 0.4); rock(F, 'rock_b', -9.2, -152.2, 0.7); stand(F, 'banner', 8.6, -155.2, 0, 0.12, 4.4); stand(F, 'banner', 12.6, -155.2, 0, 0.12, 4.4); grow(F, 'bush', [[-18.4, -152.8, 1.1], [-9.6, -162.4, 1], [14.2, -157, 0.9], [-10.8, -152.8, 0.9]]); grow(F, 'flowers', [[-10.4, -158.4, 1.1], [-16.8, -157.4, 1.1], [4.6, -156, 1], [-6, -160.6, 1]]); sign(F, -9.6, -154.4, -0.8, -0.6);
  grow(H, 'bush', [[-24.6, -173.4, 1], [-19.6, -178.2, 0.9]]); grow(H, 'flowers', [[-17.6, -175.8, 1.1], [-19.4, -173.4, 1]]); path(1.3, [-17, -170.6], [-16.4, -173.4], [-14.8, -176]); rock(H, 'rock_c', -20.6, -178.4, 0.9);
  grow(M, 'bush', [[-4, -170.6, 1], [3.6, -168.6, 0.9]]); grow(M, 'flowers', [[3.4, -174, 1.1], [-2.6, -174.4, 1]]); rock(M, 'rock_a', -4.6, -173.4, 0.8, 0.4); rock(M, 'rock_c', 5.4, -170, 0.9);
  // the bell garden
  path(2.4, [-11, -186], [-5.4, -188.4], [0, -191], [0, -197]); path(1.8, [1, -181.6], [0.8, -185], [0.4, -188.2]); festoon(G, 0, -193.4, 3.4); tree(G, 'tree_gold', -13, -192.2, 1.6); tree(G, 'tree_maple', 8.6, -195.8, 1.5); tree(G, 'tree_round', 14.6, -190.4, 1.3); tree(G, 'tree_round', -8, -197, 1.1); bamboo(G, 12.6, -193, 1); tree(G, 'tree_gold', 5.2, -199.9, 1.2); tree(G, 'tree_round', -5.8, -199.9, 1.25);
  rock(G, 'rock_a', -5.4, -197.4, 1, 0.4); rock(G, 'rock_a', 5.2, -197.2, 0.9, 2.8); for (const x of [-2.6, 2.6]) stand(G, 'lantern_stone', x, -197.2, 0, 0.36, 1.9); grow(G, 'bush', [[-7.4, -196.8, 1.1], [7.4, -197.6, 1.1], [12, -188.2, 1], [-13, -188.6, 0.9], [-3.4, -200.6, 1], [3.2, -201, 1]]); grow(G, 'flowers', [[-4.2, -191.6, 1.2], [4.4, -190.6, 1.2], [-7.4, -190.8, 1.1], [8.4, -190, 1.1], [3.6, -195.6, 1], [-3.6, -195.4, 1]]);
  // far away: small islands to both sides, some high and some low, and a tower beside the bell
  far(-46, 9, -52, 1.5, 1); far(44, -8, -66, 1.7, 2); far(-54, -10, -112, 1.9, 4); far(48, 13, -128, 1.5, 5); far(-50, 15, -168, 1.6, 0.6); far(40, -4, -176, 1.4, 3); far(33, 9, -224, 1.6, 1.6); far(-30, 0, -232, 2, 2.4); far(12, -14, -262, 2.2, 0); far(-44, 4, -6, 1.6, 5.2); far(52, 6, -18, 1.4, 3.6); look('pagoda', -30, 0.6, -232, 0.4, 0.9);

  return K.seal({ finish: { x: 0, y: G.top(0, -195), z: -195 }, wide: 40, sea: z => -11 + 6 * Math.max(0, Math.min(1, (-152 - z) / 12)), zones: [{ key: 'lotus', z1: 30, z0: -92 }, { key: 'falls', z1: -92, z0: -230 }] });
}
export { dailySeed } from './kit.js';
