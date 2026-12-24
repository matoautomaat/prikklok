// CHEN'S GARDEN in real size: the measured plan of the house and its rooms. Everybody reads it, nobody copies numbers out of it.
// Taken from the view from above (one metre = one metre) and four 360-degree pictures. Metres of the site: x east (to the road), z south
// (to the garden), y up; 0,0,0 is the car park right before the middle of the front. AT says where that point stands in the world.
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
export const AT = { x: -4.5, y: 0.4, z: 90, yaw: 0 };
export const K = 1.25;                                        // the house is this much bigger than the real one: every place in it, so the walkways are wide; people and furniture keep their real size
export const FLOOR = 0.15, CEIL = 3.6;                        // floor and ceiling of the rooms
export const SITE = { x0: -46, z0: -24, x1: 17, z1: 25.5 };   // the island the site stands on
const big = ([x0, z0, x1, z1, ...rest]) => [x0, z0, x1, z1].map(v => Math.round(v * K * 1000) / 1000).concat(rest); // real metres -> metres of the site; heights are already those of the game

// the house from outside: boxes [x0, z0, x1, z1, height of the wall]
export const HOUSE = {
  front: big([-4.2, -8.7, 0, 8.7, 3.6]),       // the long glass front, flat light roof, its north-east corner cut off (0.9 m)
  main: big([-15, -8.7, -4.2, 4.3, 3.7]),      // under the big slate roof: ridge along z in the middle, about 10 m high, three dormers and three roof windows on each side
  veranda: big([-13, 4.3, -4.2, 9.5, 3.4]),    // glass roof with white bars, windows to the garden
  wing: big([-30, -4.2, -15, 1.6, 3.6]),       // kitchen (KITCHEN) and stores, dark flat roof
  annex: big([-28.6, -10.2, -16.4, -5, 3.7]),  // the white flat roof on the car park side
};
export const WALL_W = -12.875; // west wall of the bar room beside the bar: service opening, trolley, dark sliding doors
// openings in the walls: [x0, z0, x1, z1, height, kind]; a door is always open in the game, a 'swing' door gives way to who comes
export const DOORS = {
  street: big([0, 0.4, 0, 2.0, 2.7, 'glass']),            // the front door, ramp before it, an elephant on each side
  north: [-4.3, -0.5, -2.5, -0.5, 2.7, 'glass'],          // from the entrance to the front room (north), brass handle: the ONLY way in from the entrance (the south wall of the entrance is a window, see INNER)
  archN: big([-4.2, -4.4, -4.2, -1.3, 3.0, 'arch']),      // front room - bar room
  archS: big([-4.2, 4.4, -4.2, 8.5, 3.1, 'arch']),        // south room - veranda; the clay warrior stands at its south side
  stone: big([-8.2, 4.3, -6.2, 4.3, 2.8, 'open']),        // bar room - veranda, through the split-stone wall
  garden: big([-12.4, 9.5, -10.6, 9.5, 2.8, 'glass']),    // veranda - terrace
  service: [WALL_W, -0.22, WALL_W, 1.5, 2.7, 'open'],     // beside the bar: the passage to the kitchen; servers come out here with the food and get behind the bar here
  kitchen: [-15.2, -0.22, -15.2, 1.5, 2.7, 'swing'],      // the end of the passage: the swing door of the kitchen
  back: [-24.1, 1.9, -22.3, 1.9, 2.7, 'door'],            // the back door of the kitchen, to the herb garden and the path to the terrace
};
// windows in the outer walls: [x0, z0, x1, z1, bottom, top] (metres above the ground of the site); HOUSE and INSIDE make the hole at the same place
export const WINDOWS = {
  eastN: big([0, -7.75, 0, -0.5, 1.05, 3.1]), corner: [-0.9, -10.875, 0, -9.975, 1.05, 3.1], north: big([-3.3, -8.7, -1.0, -8.7, 1.05, 3.1]),
  eastS: big([0, 2.5, 0, 8.6, 1.05, 3.1]), south: big([-3.7, 8.7, -0.15, 8.7, 1.05, 3.1]),
  gardenE: big([-10.5, 9.5, -4.9, 9.5, 1.05, 2.95]), gardenW: big([-13, 9.5, -12.5, 9.5, 1.05, 2.95]), west: big([-13, 4.8, -13, 9.0, 1.3, 2.8]),
  herb: [-21.7, 1.9, -19.1, 1.9, 1.2, 2.75],              // the kitchen looks at its herb garden
};
// holes in the inner walls you can look but not walk through: [x0, z0, x1, z1, bottom, top]
export const INNER = {
  goldN: big([-1.75, -0.4, -0.45, -0.4, 1.15, 2.7]),      // etched golden glass, entrance - front room
  hall: big([-3.3, 2.4, -0.6, 2.4, 1.15, 2.7]),           // window, entrance - south room
  hero: big([-4.2, -0.15, -4.2, 1.35, 1.1, 2.8]),         // the niche of the hero, golden glass to the entrance
  ledge: big([-4.2, 2.55, -4.2, 3.95, 1.2, 2.8]),         // marble ledge with four hanging lamps, bar room - south room
  moon: [-15.2, -3.95, -15.2, -2.55, 1.2, 2.6],           // round window behind the bar (middle z -3.25, y 1.9, r 0.7): from the bar you see the fire of the kitchen
  hatch: [-15.2, -2.05, -15.2, -0.6, 1.15, 2.15],         // the hatch where the full plates are put
};
// the rooms you can walk in: [x0, z0, x1, z1], the floor they have
export const ROOMS = {
  entry: { box: big([-4.2, -0.4, 0, 2.4]), floor: 'white' },
  front: { box: big([-4.2, -8.7, 0, -0.4]), floor: 'white' },
  south: { box: big([-4.2, 2.4, 0, 8.7]), floor: 'white' },
  veranda: { box: big([-13, 4.3, -4.2, 9.5]), floor: 'white' },
  bar: { box: big([-11.5, -5.5, -4.2, 4.3]), floor: 'red' },          // south of the bar its west wall stands at WALL_W
  pass: { box: [-15.2, -0.22, WALL_W, 1.5], floor: 'tile' },          // the short passage behind the service opening, swing door at its west end
  kitchen: { box: [-25, -5.1, -15.2, 1.9], floor: 'tile' },
};
// the kitchen: where the cooks stand [x, z, yaw], and lines you can walk along from door to back door
export const KITCHEN = { box: ROOMS.kitchen.box, door: DOORS.kitchen, back: DOORS.back,
  stations: { wok1: [-23.4, -3.9, -Math.PI / 2], wok2: [-23.4, -2.7, -Math.PI / 2], steam: [-22.3, -3.95, Math.PI], chop: [-19.6, 0.8, 0], plate: [-16.25, -1.35, Math.PI / 2], wash: [-21.0, 0.8, 0] },
  walk: [[[-15.2, 0.64], [-17.2, 0.2], [-21.8, 0.2], [-23.2, 1.0], [-23.2, 1.9]], [[-16.9, 0.2], [-16.9, -3.1], [-22.2, -3.1], [-22.6, 0.2]]] };
export const BAR = { box: big([-10.6, -4.4, -9.9, -0.2]), h: 1.12, behind: big([-11.5, -4.4, -10.6, -0.2]), back: big([-12, -4.4, -11.5, -0.2]) }; // white marble front with a light under the top; a server gets behind it at its south end, through the service opening
export const THINGS = { // where the special things stand: [x, z, yaw]
  warrior: [-5.4, 10.15, 2.3], hero: [-5.44, 0.75, -1.57], trolley: [-12.38, 2.35, 1.57], buffet: [-5.72, 0.44, -1.57], wardrobe: [-5.0, -5.64, 0], menutable: [-5.6, -1.34, 0], bell: [-12.75, -0.69, 1.57],
};
export const COOLERS = [[-1.1, -3.72], [-1.1, -6.74], [-3.3, 3.3], [-9.2, 11.3], [-15, 8.72], [-11.85, -6.35], [-12.6, 3.14]]; // brass wine coolers [x, z], out of the walkways: between chairs, at a table end or against a wall
export const BUFFET = { box: [-6.15, -1.03, -5.3, 1.9], h: 0.82, pans: 4 }; // along the east wall of the bar room, under the hero: you stand west of it (x -6.7) and look east
// tables: id, room, x, z, turn (radians; 0 = the long side along x), kind. small 0.8 x 0.8 (2 chairs), four 1.3 x 0.8, long 2.6 x 0.8 (8), round diameter 1.6 (8, turning plate), round4 diameter 1.2 (4 armchairs)
// They stand close to their wall: at least 1.7 m free on the main ways (door - front room - arch - bar room - stone opening - veranda - south room), 1.2 m elsewhere.
export const TABLES = [
  ['f1', 'front', -1.05, -2.2, 0, 'four'], ['f2', 'front', -1.05, -5.22, 0, 'four'], ['f3', 'front', -1.05, -8.25, 0, 'four'], ['f4', 'front', -4.45, -6.9, 0, 'four'], ['f5', 'front', -4.45, -9.6, 0, 'four'],
  ['s1', 'south', -1.05, 4.2, 0, 'four'], ['s2', 'south', -1.05, 6.96, 0, 'four'], ['s3', 'south', -1.05, 9.72, 0, 'four'], ['s4', 'south', -4.45, 4.2, 0, 'four'],
  ['v1', 'veranda', -7.8, 10.8, 1.571, 'four'], ['v2', 'veranda', -10.7, 10.8, 1.571, 'four'], ['v3', 'veranda', -14.95, 7.05, 1.571, 'long'], ['v4', 'veranda', -11.65, 6.6, 0, 'round4'], ['v5', 'veranda', -6.35, 6.25, 1.571, 'four'],
  ['b1', 'bar', -8.45, -4.7, 0, 'round'], ['b2', 'bar', -10.15, -1.6, 0, 'small'], ['b3', 'bar', -9.15, 1.05, 1.571, 'four'], ['b4', 'bar', -6.6, 3.95, 0, 'long'], ['b6', 'bar', -11.65, 4.3, 0, 'round4'],
];
export const KINDS = { small: { hx: 0.4, hz: 0.4, seats: [[0, 0.72, 0], [0, -0.72, 0]] }, four: { hx: 0.65, hz: 0.4, seats: [[-0.32, 0.72, 0], [0.32, 0.72, 0], [-0.32, -0.72, 0], [0.32, -0.72, 0]] },
  long: { hx: 1.3, hz: 0.4, seats: [-0.96, -0.32, 0.32, 0.96].flatMap(x => [[x, 0.72, 0], [x, -0.72, 0]]) }, round: { r: 0.8, seats: Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4) * 1.14, Math.cos(i * Math.PI / 4) * 1.14, 0]) },
  round4: { r: 0.6, seats: [[0.67, 0.67, 0], [0.67, -0.67, 0], [-0.67, -0.67, 0], [-0.67, 0.67, 0]] } };
export const TABLE_H = 0.74, SEAT_H = 0.50;
// every chair: { id, table, room, x, y, z, yaw } in metres of the site; yaw as everywhere in the game (0 looks to +z): you look at the table
export const SEATS = TABLES.flatMap(([t, room, x, z, turn, kind]) => KINDS[kind].seats.map(([a, b], i) => {
  const c = Math.cos(turn), s = Math.sin(turn), dx = a * c + b * s, dz = -a * s + b * c, lx = KINDS[kind].r ? 0 : a, lz = 0, tx = lx * c + lz * s, tz = -lx * s + lz * c;
  return { id: `${t}.${i}`, table: t, room, x: x + dx, y: FLOOR, z: z + dz, yaw: Math.atan2(tx - dx, tz - dz) }; }));
export const toWorld = (x, y, z, at = AT) => { const c = Math.cos(at.yaw), s = Math.sin(at.yaw); return { x: at.x + x * c + z * s, y: at.y + y, z: at.z - x * s + z * c }; };
export const inRoom = (x, z, m = 0) => { for (const k in ROOMS) { const b = ROOMS[k].box; if (x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) return k; } return null; }; // (x, z) in metres of the site
