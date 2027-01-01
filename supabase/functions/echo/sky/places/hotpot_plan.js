// THE DANCING LADLE (舞勺火锅), the hotpot restaurant of Bellwater, in numbers: where it stands, its rooms, tables, sauce bar and bridge. Everything about it is our own.
// Metres of the house: a to the right of who stands in the door and looks OUT over the water (north), b into the house (east), its front at b = 0.
// places/bellwater.js puts the solids down (so the server knows the walls as well), echo/hotpot/ draws it from the same numbers: you never walk through what you see.
//   at(a, b) -> [x, z] in the world      back(x, z) -> [a, b]      YAW: turn of the house: a figure that looks along +b has this yaw
export const AT = { x: 49, y: 0, z: 38 }, YAW = 1.5707963267948966, FLOOR = .16, WIDE = 10, DEEP = 15, CEIL = 4.5, WALL = .18;
export const at = (a, b) => [AT.x + b, AT.z - a], back = (x, z) => [AT.z - z, x - AT.x];
export const DOOR = { a: 0, w: 1.5, h: 2.9 }; // half as wide as it is
export const PLAZA = { b0: -6.6, b1: 0, a: 6.4, y: .08 }; // the floor before the door, where they dance
export const DANCERS = [[-1.95, -3.1], [1.95, -3.1], [-3.5, -4.2], [3.5, -4.2]], JOIN = [0, -4.6]; // the way in between them stays free
// the tables: booths with their short side to the wall, the pot in the middle, benches on both long sides, open to the room. a, b of the middle
export const TABLE = { ha: .98, hb: .52, h: .76 }, SEAT = { b: 1.06, h: .46, a: .46 };
export const TABLES = [{ id: 't1', a: 7.7, b: 3.3 }, { id: 't2', a: 7.7, b: 7.1, guests: true }, { id: 't3', a: 7.7, b: 10.9, guests: true }, { id: 't4', a: -7.7, b: 10.9, guests: true }, { id: 't5', a: -7.7, b: 7.1 }]; // where guests sit you cannot
export const SEATS = TABLES.flatMap(t => [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([s, e], i) => ({ id: t.id + '.' + i, table: t.id, a: t.a + e * SEAT.a * Math.sign(t.a), b: t.b + s * SEAT.b, yaw: s > 0 ? -YAW : YAW }))); // yaw in the world: you look at the pot; 0 and 2 sit at the side of the room
export const BAR = { a: 0, b: 7.6, ha: .62, hb: 1.9, h: .94 }; // the sauce bar: an island in the middle of the room
export const DESK = { a: 2.5, b: 1.7, ha: .7, hb: .34, h: 1.06 }, HOST = [2.5, 2.55]; // who welcomes you stands behind it
export const WAIT = { a: -6.4, b: 1.1, ha: 2.2, hb: .3, h: .46 }, SNACKS = { a: -6.4, b: 2.5, ha: .8, hb: .36, h: .62 }; // the bench for who waits, and the table with snacks and games
export const COUNTER = { a: 0, b: 12.6, ha: 3.6, hb: .42, h: 1.0 }, CHEF = [0, 13.5]; // the open kitchen along the back
export const PLANTS = [[-9.2, 5], [9.2, 9.3], [-9.2, 14.2], [9.2, 14.2], [-2.5, 1]];
// over the brook, straight from the ship: two slopes and a level piece. x, z, half long, half wide, y
export const BRIDGE = { x: 34.4, z: 38, hx: 4.4, slope: 3.4, w: 1.35, y: .62 };
// the walls with their openings: [a0, b0, a1, b1, y0, y1]
const W = WALL, H = CEIL, D = DOOR;
export const WALLS = [[-WIDE, 0, -D.a - D.w, W, 0, H], [D.a + D.w, 0, WIDE, W, 0, H], [-D.w, 0, D.w, W, D.h, H], [-WIDE, 0, -WIDE + W, DEEP, 0, H], [WIDE - W, 0, WIDE, DEEP, 0, H], [-WIDE, DEEP - W, WIDE, DEEP, 0, H]];
export const ROOF = [[WIDE + .9, -1.6, DEEP + .9, CEIL + .35], [WIDE - 2, 1.4, DEEP - 2, CEIL + 1.5], [WIDE - 5, 4.2, DEEP - 4.4, CEIL + 2.6]]; // half wide, b0, b1, top: steps under the tiles, for who lands on it
const mid = (name, a0, b0, a1, b1, y, h) => { const [x, z] = at((a0 + a1) / 2, (b0 + b1) / 2); return { name, x, z, hx: (b1 - b0) / 2, hz: (a1 - a0) / 2, y, h }; };
const block = (name, q, h = q.h) => mid(name, q.a - q.ha, q.b - q.hb, q.a + q.ha, q.b + q.hb, FLOOR + h, h);
export const BOXES = [
  mid('hotpot floor', -WIDE - .3, -.5, WIDE + .3, DEEP + .3, FLOOR, .7), mid('hotpot plaza', -PLAZA.a, PLAZA.b0, PLAZA.a, PLAZA.b1, PLAZA.y, .6),
  ...WALLS.map(([a0, b0, a1, b1, y0, y1]) => mid('hotpot wall', a0, b0, a1, b1, FLOOR + y1, y1 - y0)),
  ...ROOF.map(([a, b0, b1, y], i) => mid('hotpot roof', -a, b0, a, b1, FLOOR + y, i ? 1.15 : .35)),
  ...TABLES.flatMap(t => [mid('hotpot table', t.a - TABLE.ha, t.b - TABLE.hb, t.a + TABLE.ha, t.b + TABLE.hb, FLOOR + TABLE.h, TABLE.h), ...[1, -1].map(s => mid('hotpot bench', t.a - 1, t.b + s * (SEAT.b + .12) - .32, t.a + 1, t.b + s * (SEAT.b + .12) + .32, FLOOR + 1.05, 1.05))]),
  block('hotpot bar', BAR), block('hotpot desk', DESK), block('hotpot wait', WAIT), block('hotpot snacks', SNACKS), block('hotpot counter', COUNTER, 1.0),
];
export const POSTS = [...[-9.6, -5.4, 5.4, 9.6].map(a => [a, -1.2, .16, CEIL]), ...PLANTS.map(([a, b]) => [a, b, .34, 1.3])]; // the posts of the porch, and the plants: a, b, r, h
// is somebody in the house: 0 outside, 1 inside
export const inside = (x, y, z) => { const [a, b] = back(x, z); return Math.abs(a) < WIDE && b > .09 && b < DEEP && y < CEIL + FLOOR - .2 ? 1 : 0; };
// where nothing else may stand: [a0, b0, a1, b1]
export const GROUND = [-WIDE - 2.2, -8.4, WIDE + 2.2, DEEP + 1.6];
export const clear = (x, z, more = 0) => { const [a, b] = back(x, z); return !(a > GROUND[0] - more && a < GROUND[2] + more && b > GROUND[1] - more && b < GROUND[3] + more || Math.abs(z - BRIDGE.z) < 2.6 + more && Math.abs(x - BRIDGE.x) < 9 + more); };
// into the land, by the kit of places/kit.js: after everything else of the land stands, before the seal
export function lay(K, C, ground) {
  const none = { look: 'none' }, off = q => clear(q.x, q.z, .4);
  for (const k of ['decor', 'lanterns']) C[k] = C[k].filter(off); for (const s of C.solids) if ((s.name === 'tree' || s.name === 'rock') && !off(s)) s.gone = true;
  for (const { name, x, z, hx, hz, y, h } of BOXES) K.box(x, y, z, hx, hz, { ...none, h, name, ...(name === 'hotpot wall' && { wall: true }) });
  for (const [a, b, r, h] of POSTS) { const [x, z] = at(a, b); K.cyl(x, (b < 0 ? PLAZA.y : FLOOR) + h, z, r, { ...none, h, name: 'hotpot post' }); }
  const B = BRIDGE; for (const s of [-1, 1]) { const x = B.x + s * (B.hx + B.slope / 2), low = ground(B.x + s * (B.hx + B.slope), B.z) - .02; s < 0 ? slope(x, low, B.y) : slope(x, B.y, low); } function slope(x, y0, y1) { const r = K.ramp(x, B.z, B.slope / 2, B.w, y0, y1, { ...none, h: .3, name: 'slope' }); r.lhx = B.w; r.lhz = B.slope / 2; r.ux = 1; r.uz = 0; }
  K.box(B.x, B.y, B.z, B.hx + .05, B.w, { ...none, h: .3, name: 'bridge', tread: true }); for (const s of [-1, 1]) K.box(B.x, B.y + .85, B.z + s * (B.w + .08), B.hx, .08, { ...none, h: .85, name: 'rail' });
  C.hotpot = true;
}
