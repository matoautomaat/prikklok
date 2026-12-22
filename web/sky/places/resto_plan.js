// CHEN'S GARDEN in real size: the measured plan of the house and its rooms. Everybody reads it, nobody copies numbers out of it.
// Taken from the view from above (one metre = one metre) and four 360-degree pictures. Metres of the site: x east (to the road), z south
// (to the garden), y up; 0,0,0 is the car park right before the middle of the front. AT says where that point stands in the world.
export const AT = { x: -4.5, y: 0.4, z: 90, yaw: 0 };
export const FLOOR = 0.15, CEIL = 2.95;                       // floor and ceiling of the rooms (the real ones are a little lower: the camera needs the air)
export const SITE = { x0: -46, z0: -24, x1: 17, z1: 23 };     // the island the site stands on

// the house from outside: boxes [x0, z0, x1, z1, height of the wall]
export const HOUSE = {
  front: [-4.2, -8.7, 0, 8.7, 2.9],       // the long glass front, flat light roof, its north-east corner cut off (0.9 m)
  main: [-15, -8.7, -4.2, 4.3, 3.0],      // under the big slate roof: ridge along z at x -9.4, 8.6 m high, three dormers and three roof windows on each side
  veranda: [-13, 4.3, -4.2, 9.5, 2.7],    // glass roof with white bars, windows to the garden
  wing: [-30, -4.2, -15, 1.6, 2.8],       // kitchen and stores, dark flat roof
  annex: [-28.6, -10.2, -16.4, -5, 3],    // the white flat roof on the car park side
};
// openings in the walls: [x0, z0, x1, z1, height, kind]; a door is always open in the game
export const DOORS = {
  street: [0, 0.4, 0, 2.0, 2.2, 'glass'],            // the front door, ramp before it, an elephant on each side
  north: [-3.4, -0.4, -2.0, -0.4, 2.2, 'glass'],     // from the entrance to the front room (north), brass handle
  south: [-3.4, 2.8, -2.0, 2.8, 2.2, 'open'],        // from the entrance to the south room
  archN: [-4.2, -7.6, -4.2, -4.0, 2.5, 'arch'],      // front room - bar room
  archS: [-4.2, 4.7, -4.2, 8.6, 2.6, 'arch'],        // south room - veranda; the clay warrior stands at its south side
  stone: [-8.2, 4.3, -5.6, 4.3, 2.3, 'open'],        // bar room - veranda, through the split-stone wall
  garden: [-12.4, 9.5, -10.6, 9.5, 2.3, 'glass'],    // veranda - terrace
};
// the rooms you can walk in: [x0, z0, x1, z1], the floor they have
export const ROOMS = {
  entry: { box: [-4.2, -0.4, 0, 2.8], floor: 'white' },
  front: { box: [-4.2, -8.7, 0, -0.4], floor: 'white' },
  south: { box: [-4.2, 2.8, 0, 8.7], floor: 'white' },
  veranda: { box: [-13, 4.3, -4.2, 9.5], floor: 'white' },
  bar: { box: [-11.5, -8.5, -4.2, 4.3], floor: 'red' },
};
export const BAR = { box: [-10.6, -4.6, -9.9, 1.0], h: 1.12, behind: [-11.5, -4.6, -10.6, 1.0], back: [-12, -4.6, -11.5, 1.0] }; // white marble front with a light under the top
export const THINGS = { // where the special things stand: [x, z, yaw]
  warrior: [-4.5, 9.0, 0.9], hero: [-4.7, 2.2, -1.57], trolley: [-10.7, 2.0, 1.57], buffet: [-10.9, 3.3, 1.57], wardrobe: [-4.6, -3.6, -1.57], menutable: [-4.9, -3.2, 0], bell: [-10.2, 0.6, 1.57],
};
// tables: id, room, x, z, turn (radians; 0 = the long side along x), kind. small 0.8 x 0.8 (2 chairs), four 1.3 x 0.8, long 2.6 x 0.8 (8), round diameter 1.6 (8)
export const TABLES = [
  ['f1', 'front', -1.05, -1.7, 0, 'four'], ['f2', 'front', -1.05, -4.1, 0, 'four'], ['f3', 'front', -1.05, -6.6, 0, 'four'], ['f4', 'front', -3.45, -2.1, 1.571, 'small'], ['f5', 'front', -3.3, -8.05, 0, 'small'],
  ['s1', 'south', -1.05, 4.2, 0, 'four'], ['s2', 'south', -1.05, 6.8, 0, 'four'],
  ['v1', 'veranda', -6.2, 8.5, 0, 'four'], ['v2', 'veranda', -8.8, 8.5, 0, 'four'], ['v3', 'veranda', -9.9, 5.6, 0, 'long'], ['v4', 'veranda', -12.2, 7.4, 1.571, 'four'],
  ['b1', 'bar', -6.6, -6.7, 0, 'round'], ['b2', 'bar', -8.6, -3.2, 1.571, 'small'], ['b3', 'bar', -5.6, -1.6, 1.571, 'four'], ['b4', 'bar', -7.3, 0.4, 1.571, 'long'], ['b5', 'bar', -5.3, 1.4, 1.571, 'four'], ['b6', 'bar', -9.6, 3.4, 0, 'four'],
];
export const KINDS = { small: { hx: 0.4, hz: 0.4, seats: [[0, 0.72, 0], [0, -0.72, 0]] }, four: { hx: 0.65, hz: 0.4, seats: [[-0.32, 0.72, 0], [0.32, 0.72, 0], [-0.32, -0.72, 0], [0.32, -0.72, 0]] },
  long: { hx: 1.3, hz: 0.4, seats: [-0.96, -0.32, 0.32, 0.96].flatMap(x => [[x, 0.72, 0], [x, -0.72, 0]]) }, round: { r: 0.8, seats: Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4) * 1.14, Math.cos(i * Math.PI / 4) * 1.14, 0]) } };
export const TABLE_H = 0.76, SEAT_H = 0.46;
// every chair: { id, table, room, x, y, z, yaw } in metres of the site; yaw as everywhere in the game (0 looks to +z): you look at the table
export const SEATS = TABLES.flatMap(([t, room, x, z, turn, kind]) => KINDS[kind].seats.map(([a, b], i) => {
  const c = Math.cos(turn), s = Math.sin(turn), dx = a * c + b * s, dz = -a * s + b * c, lx = kind === 'round' ? 0 : a, lz = 0, tx = lx * c + lz * s, tz = -lx * s + lz * c;
  return { id: `${t}.${i}`, table: t, room, x: x + dx, y: FLOOR, z: z + dz, yaw: Math.atan2(tx - dx, tz - dz) }; }));
export const toWorld = (x, y, z, at = AT) => { const c = Math.cos(at.yaw), s = Math.sin(at.yaw); return { x: at.x + x * c + z * s, y: at.y + y, z: at.z - x * s + z * c }; };
export const inRoom = (x, z, m = 0) => { for (const k in ROOMS) { const b = ROOMS[k].box; if (x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) return k; } return null; }; // (x, z) in metres of the site
