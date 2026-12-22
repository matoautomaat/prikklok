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
  north: [-3.4, -0.4, -2.0, -0.4, 2.2, 'glass'],     // from the entrance to the front room (north), brass handle: the ONLY way in from the entrance (the south wall of the entrance is a window, see INNER)
  archN: [-4.2, -4.4, -4.2, -1.3, 2.5, 'arch'],      // front room - bar room
  archS: [-4.2, 4.4, -4.2, 8.5, 2.6, 'arch'],        // south room - veranda; the clay warrior stands at its south side
  stone: [-8.2, 4.3, -6.2, 4.3, 2.3, 'open'],        // bar room - veranda, through the split-stone wall
  garden: [-12.4, 9.5, -10.6, 9.5, 2.3, 'glass'],    // veranda - terrace
  service: [-10.3, -0.15, -10.3, 0.95, 2.3, 'open'], // beside the bar: servers come out here with the food (behind it a short passage with the white kitchen door)
};
// windows in the outer walls: [x0, z0, x1, z1, bottom, top] (metres above the ground of the site); HOUSE and INSIDE make the hole at the same place
export const WINDOWS = {
  eastN: [0, -7.75, 0, -0.5, 1.0, 2.55], corner: [-0.9, -8.7, 0, -7.8, 1.0, 2.55], north: [-3.3, -8.7, -1.0, -8.7, 1.0, 2.55],
  eastS: [0, 2.5, 0, 8.6, 1.0, 2.55], south: [-3.7, 8.7, -0.15, 8.7, 1.0, 2.55],
  gardenE: [-10.5, 9.5, -4.9, 9.5, 1.0, 2.45], gardenW: [-13, 9.5, -12.5, 9.5, 1.0, 2.45], west: [-13, 4.8, -13, 9.0, 1.25, 2.3],
};
// holes in the inner walls you can look but not walk through: [x0, z0, x1, z1, bottom, top]
export const INNER = {
  goldN: [-1.75, -0.4, -0.45, -0.4, 1.05, 2.2],      // etched golden glass, entrance - front room
  hall: [-3.3, 2.4, -0.6, 2.4, 1.05, 2.2],           // window, entrance - south room
  hero: [-4.2, -0.15, -4.2, 1.35, 1.0, 2.3],         // the niche of the hero, golden glass to the entrance
  ledge: [-4.2, 2.55, -4.2, 3.95, 1.1, 2.3],         // marble ledge with four hanging lamps, bar room - south room
};
// the rooms you can walk in: [x0, z0, x1, z1], the floor they have
export const ROOMS = {
  entry: { box: [-4.2, -0.4, 0, 2.4], floor: 'white' },
  front: { box: [-4.2, -8.7, 0, -0.4], floor: 'white' },
  south: { box: [-4.2, 2.4, 0, 8.7], floor: 'white' },
  veranda: { box: [-13, 4.3, -4.2, 9.5], floor: 'white' },
  bar: { box: [-11.5, -5.5, -4.2, 4.3], floor: 'red' },          // south of the bar its west wall stands at WALL_W; the passage in its north-west corner (z -5.5 .. -4.4) ends at x -12.6
};
export const WALL_W = -10.3; // west wall of the bar room beside the bar: service opening, trolley, dark sliding doors
export const BAR = { box: [-10.6, -4.4, -9.9, -0.2], h: 1.12, behind: [-11.5, -4.4, -10.6, -0.2], back: [-12, -4.4, -11.5, -0.2] }; // white marble front with a light under the top; a server gets behind it at its south end, through the service opening
export const THINGS = { // where the special things stand: [x, z, yaw]
  warrior: [-4.35, 8.05, 2.3], hero: [-4.35, 0.6, -1.57], trolley: [-9.85, 1.62, 1.57], buffet: [-4.65, 0.25, -1.57], wardrobe: [-3.98, -4.52, 0], menutable: [-4.55, -1.0, 0], bell: [-10.2, -0.55, 1.57],
};
export const COOLERS = [[-1.5, -2.95], [-1.5, -5.37], [-2.55, 2.68], [-7.35, 8.6], [-11.9, 7.26], [-9.45, -4.95], [-10.13, 2.42]]; // brass wine coolers [x, z], out of the walkways: between chairs, at a table end or against a wall
export const BUFFET = { box: [-5.05, -0.85, -4.25, 1.55], h: 0.82, pans: 4 }; // along the east wall of the bar room, under the hero: you stand west of it (x -5.6) and look east
// tables: id, room, x, z, turn (radians; 0 = the long side along x), kind. small 0.8 x 0.8 (2 chairs), four 1.3 x 0.8, long 2.6 x 0.8 (8), round diameter 1.6 (8, turning plate), round4 diameter 1.2 (4 armchairs)
export const TABLES = [
  ['f1', 'front', -1.02, -1.75, 0, 'four'], ['f2', 'front', -1.02, -4.15, 0, 'four'], ['f3', 'front', -1.02, -6.6, 0, 'four'], ['f4', 'front', -3.5, -5.62, 0, 'four'], ['f5', 'front', -3.5, -7.6, 0, 'four'],
  ['s1', 'south', -1.02, 3.5, 0, 'four'], ['s2', 'south', -1.02, 5.52, 0, 'four'], ['s3', 'south', -1.02, 7.54, 0, 'four'], ['s4', 'south', -3.5, 3.5, 0, 'four'],
  ['v1', 'veranda', -6.2, 8.45, 1.571, 'four'], ['v2', 'veranda', -8.5, 8.45, 1.571, 'four'], ['v3', 'veranda', -11.9, 5.75, 1.571, 'long'], ['v4', 'veranda', -9.35, 5.4, 0, 'round4'], ['v5', 'veranda', -5.05, 5.05, 1.571, 'four'],
  ['b1', 'bar', -6.8, -3.4, 0, 'round'], ['b2', 'bar', -8.4, -1.35, 0, 'small'], ['b3', 'bar', -7.3, 1.05, 1.571, 'four'], ['b4', 'bar', -5.6, 3.1, 0, 'long'], ['b6', 'bar', -9.1, 3.2, 0, 'round4'],
];
export const KINDS = { small: { hx: 0.4, hz: 0.4, seats: [[0, 0.72, 0], [0, -0.72, 0]] }, four: { hx: 0.65, hz: 0.4, seats: [[-0.32, 0.72, 0], [0.32, 0.72, 0], [-0.32, -0.72, 0], [0.32, -0.72, 0]] },
  long: { hx: 1.3, hz: 0.4, seats: [-0.96, -0.32, 0.32, 0.96].flatMap(x => [[x, 0.72, 0], [x, -0.72, 0]]) }, round: { r: 0.8, seats: Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4) * 1.14, Math.cos(i * Math.PI / 4) * 1.14, 0]) },
  round4: { r: 0.6, seats: [[0.67, 0.67, 0], [0.67, -0.67, 0], [-0.67, -0.67, 0], [-0.67, 0.67, 0]] } };
export const TABLE_H = 0.76, SEAT_H = 0.46;
// every chair: { id, table, room, x, y, z, yaw } in metres of the site; yaw as everywhere in the game (0 looks to +z): you look at the table
export const SEATS = TABLES.flatMap(([t, room, x, z, turn, kind]) => KINDS[kind].seats.map(([a, b], i) => {
  const c = Math.cos(turn), s = Math.sin(turn), dx = a * c + b * s, dz = -a * s + b * c, lx = KINDS[kind].r ? 0 : a, lz = 0, tx = lx * c + lz * s, tz = -lx * s + lz * c;
  return { id: `${t}.${i}`, table: t, room, x: x + dx, y: FLOOR, z: z + dz, yaw: Math.atan2(tx - dx, tz - dz) }; }));
export const toWorld = (x, y, z, at = AT) => { const c = Math.cos(at.yaw), s = Math.sin(at.yaw); return { x: at.x + x * c + z * s, y: at.y + y, z: at.z - x * s + z * c }; };
export const inRoom = (x, z, m = 0) => { for (const k in ROOMS) { const b = ROOMS[k].box; if (x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) return k; } return null; }; // (x, z) in metres of the site
