// WOLKENTUIN: a small island with a house on it. Everybody has one. The same island for all; what stands in it differs and comes from the server (echo/house.js).
// x is east, z is south, the boat comes in the south. The room and the garden are the squares of echo/rules/house.js: those stay free here.
// No `land` in courses.js: it hangs nowhere in the sky and has no cats, finds or fights of its own. You get there by the corner "Houses" of the boat map (echo/houses.js).
import { createKit } from '../kit.js';
import { harbour } from './harbour.js'; // ship
import { ROOM, GARDEN } from '../echo/rules/house.js';

export const WORLD = 1, PACK = false, SHEET = false, PIECES = {};
export const TEXTS = { 'area.house': ['Island house', '小岛之家'] };
export const FLOOR = 0.12, WALL = 2.75; // as in echo/house_things.js

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 1, level }), { C, decor } = K; C.seed = WORLD; C.open = true; C.house = true; C.texts = TEXTS; C.live = ['./echo/house.js', 'createHouse'];
  for (const k of ['homes', 'finds', 'stones', 'perches', 'spots', 'wonders', 'trails', 'guards', 'cats', 'treasures']) C[k] = [];
  const ground = K.land({ x: 0, y: 0, z: 0, blobs: [[0, -4, 14], [-7, 4, 13.5], [7, 4, 13.5], [0, 9, 13], [0, -9, 10.5]], ragged: 0.5, h: 7 }); ground.area = 'house';
  C.start = { x: 0, y: 0, z: 11.4, yaw: Math.PI }; C.jetty = { x: 0, y: 0, z: 22, yaw: 0 }; harbour(C, 'house'); C.harbour.signs = [{ x: 3.6, z: 15.2, yaw: Math.PI }];
  K.checkpoint({ x: 0, y: 0, z: 11.4, hx: 3, hz: 3 });
  K.path(3.2, [0, 23], [0, 12], [0, 1.2]);
  // the walls: in pieces, so that the lens never stops at them (the picture opens a wall by itself, echo/house.js)
  const { x0, x1, z0, z1 } = ROOM, wall = (x, z, hx, hz) => K.box(x, WALL, z, hx, hz, { look: 'none', h: WALL + 0.4 });
  K.box((x0 + x1) / 2, FLOOR, (z0 + z1) / 2, (x1 - x0) / 2 + 0.45, (z1 - z0) / 2 + 0.45, { look: 'none', h: 0.4 });
  for (let i = 0; i < 6; i++) { const x = x0 + 1 + i * 2; wall(x, z0 - 0.12, 1, 0.12); if (i !== 2 && i !== 3) wall(x, z1 + 0.12, 1, 0.12); } for (let i = 0; i < 5; i++) for (const x of [x0 - 0.12, x1 + 0.12]) wall(x, z0 + 1 + i * 2, 0.12, 1);
  for (const s of [-1, 1]) wall(s * 1.5, z1 + 0.12, 0.5, 0.12);
  // what grows round it, outside the squares
  const tree = (name, x, z, s) => { decor(name, x, 0, z, x * 7 + z, s); K.cyl(x, 2.2 * s, z, 0.24 * s, { look: 'none', h: 2.2 * s + 0.3 }); };
  tree('tree_maple', -15.6, -1.2, 1.35); tree('tree_round', 15.4, -2.4, 1.3); tree('tree_gold', 9.4, -10.6, 1.4); tree('tree_round', -9.6, -10.2, 1.25); tree('tree_maple', 16.4, 7.6, 1.15); tree('tree_gold', -16.2, 8.4, 1.1);
  for (const [n, x, z, s] of [['bush', -8.6, -3.4, 1], ['bush', 8.6, -4.6, 1.1], ['bush', -3.6, -13.6, 1], ['bush', 3.2, -14, 1.2], ['bush', -9, 14, 1], ['bush', 9.4, 13.8, 0.9], ['flowers', -7.8, -1.4, 1], ['flowers', 7.9, -1.8, 1], ['flowers', -5, 13.6, 1], ['flowers', 6.2, 14.4, 1.1], ['flowers', -14.6, 3.2, 1], ['flowers', 14.6, 2, 1], ['reeds', -11.4, 15.6, 1], ['rock_a', 17.6, 2.6, 0.9], ['rock_a', -17.4, 3.4, 1.1], ['rock_a', -6.4, 17.2, 0.8]]) decor(n, x, 0, z, x + z, s);
  for (const x of [-2.6, 2.6]) K.lantern(x, 0, GARDEN.z1 + 0.8, { yaw: 0, lit: true });
  C.trails.push({ from: 'house', to: 'house', w: 3.2, pts: [[0, 0, 22], [0, 0, 1]] });
  C.areas = [{ key: 'house', x: 0, y: 0, z: 2, r: 26, mood: 'meadow' }]; C.areaAt = () => C.areas[0];
  K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 200, zones: [{ key: 'house', z1: 200, z0: -200 }] }); return C;
}
