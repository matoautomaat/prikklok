// WOLKENTUIN, the mountain of the giants: THE DAUGHTER'S BACK. Beside the old turtle sleeps a younger one; their shells have grown together. On her back: scree, dwarf pines, a cold lake,
// hollows full of fog and a long ridge above the snow line. x east, z south, y up, metres. The old mountain is not touched: all of this is x > 46. The plan and the map: docs/world/peak.md.
// Only numbers and what stands in your way (the service uses it as well); the picture is in echo/peak_east.js and echo/peak_east/.
//   eastOf(C, K, { top })     lays it all down: C.east, C.ground, C.toneAt, C.eastAreas      heightOf(x, z)     the ground
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the service
import { lawn } from './turtle.js';
const { hypot, max, min, abs, floor, ceil, sin, cos, PI } = Math, TAU = PI * 2, step = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
export const DAUGHTER = { x: 160, z: -12, size: 1.5, yaw: 0 };
export const LAKE = { y: 4.6, deep: .85, blobs: [[146, -8, 21], [163, -1, 15], [132, -16, 12]] }; // you wade: nowhere deeper than your chest
export const ISLE = { x: 146, z: -8, r: 4.2, y: 5.3 }; // with the bell
export const BELL = { h: 3.1 }, FLOAT = .16; // how high the bell hangs; how far a floe stands out of the water
export const FLOES = [[122.6, -10.6, 1.35], [125.9, -12, 1.2], [129.2, -10.4, 1.4], [132.5, -11.6, 1.15], [135.6, -9.6, 1.3], [138.9, -10.6, 1.2], [152.9, -6.4, 1.25], [156.2, -7.6, 1.35], [159.4, -5.6, 1.15], [162.6, -6.6, 1.4], [165.9, -4.6, 1.2], [169.2, -5.4, 1.3], [172.6, -3.4, 1.25]]; // [x, z, r]: two rows, from both shores to the island
export const SHARDS = [[128, -4, .8], [134, -17.5, .9], [137.5, -2.6, .7], [141, -20, 1], [150.6, 2.6, .9], [154.4, -15, .8], [161, 2.8, .7], [148.8, -18, .6], [167, 3.6, .8]]; // too small to stand on
export const LAMPS = [[164, 31.6], [170.6, 47.4], [178, 35.6], [181.6, 48.6], [189.4, 32.8], [203, 30.6], [208.6, 41.6]]; // seven, in the fog
export const ANSWERS = [[219, 40, -60, 1.26], [104, 8, 40, 1.5], [0, 30, -12, .75], [262, 14, -8, .5]]; // who answers the bell: the Split Peak, the hut, the old mountain, the young turtle
export const inFog = (x, z) => HOLLOWS.some(([a, b, r]) => hypot(x - a, z - b) < r * .92);
export const HOLLOWS = [[176, 42, 17, -5], [198, 34, 15, -4], [156, 52, 13, -4]]; // full of fog
export const HORN = { x: 219, z: -64, h: 80, yaw: -.27, apart: 7.4, foot: 11 }; // the Split Peak: two halves, and room to walk through the crack
export const CRAGS = [[188, -81, 60, 12.5], [174, -85, 44, 12], [203, -80, 48, 11.5], [237, -59, 66, 12.5], [252, -43, 54, 11.5], [260, -27, 34, 8.5], [131, -78, 27, 9], [118, -73, 15, 6.5], [186, -45, 17, 9], [143, -51, 14, 8], [209, -27, 14, 8], [226, -6, 14, 8], [229, 7, 10, 6]]; // [x, z, how high, how wide]: the chain behind the ridge road, and from LEAN on those that lean on its wall
export const LEAN = 8;
export const WINGS = { 0: [[-1.85, 1.2, .3], [1.3, .9, .46]], 2: [[-1.6, .8, .5], [1.05, 1.3, .32]], 3: [[-1.9, 1.35, .3], [.75, 1, .44]], 4: [[-2.4, .9, .5], [.45, 1.1, .3]] }; // the shoulders of four of them, along the chain, so that it is one range: [which way, how far out, up to where]
export const FALL = { x0: 155, x1: 176, z0: -57, z1: -46, y0: 22.4, y1: 7.4 }; // where the water of the ridge came down, before it froze
export const ROADS = { // [x, z, y?]: with a y the road is cut into the slope at that height
  valley: [[7, 38], [17, 36.4], [28, 33.6], [39, 30], [50, 27], [61, 23], [75, 18], [92, 27], [110, 31], [126, 24], [142, 25], [158, 28]],
  hollows: [[158, 28], [170, 38], [184, 42], [198, 36], [210, 34]],
  climb: [[210, 34, 7], [224, 40, 11], [238, 32, 15.5], [236, 17, 20], [246, 4, 24], [240, -12, 28], [228, -26, 31], [214, -38, 33]],
  crest: [[214, -38, 33], [199, -50, 32], [182, -62, 29], [164, -66, 25], [146, -66, 21], [128, -60, 17], [110, -52, 13], [92, -44, 9], [76, -35, 5], [62, -29, 1.5], [50, -24, 0]],
  shore: [[110, 31], [108, 14], [110, -6], [114, -24], [124, -40], [128, -60, 17]],
  pit: [[142, 25], [141, 38], [138, 52], [132, 64], [130, 72]], // to the Old Nian
  pass: [[224, 40, 11], [236, 46, 11], [248, 46, 10], [260, 42, 8], [270, 38, 6.1], [280, 36, 6.1]], // over the low south end of the ridge, to the Horned Kingdom (bull_land.js)
};
export const SHORT = { rope: { top: [237.5, 13], foot: [211.5, 24.5] }, slide: { x: 199, z0: -44.4, z1: -21.6, w: 1.7, y0: 0, y1: 0 }, lift: { x: 224, z: -27, yaw: 2.4 } }; // a rope from the rim into the fog, a chute of ice from the ridge to the cave (straight south: the slopes of the game only run along an axis), and the rope lift of the mountain on the ridge
export const chuteAt = (x, z) => { const q = SHORT.slide; return hypot(max(0, abs(x - q.x) - q.w), max(0, q.z0 - 3 - z, z - q.z1 - 6)); }; // how far from the chute: no rock and no tree there
export const HUT = { x: 104, z: 40, y: 9.1, hx: 2.7, hz: 2.1, h: 2.5 }; // three walls and a roof, open to the north, to the road
export const FACE_LOW = 1.75; // how deep the sleeping head lies in the scree
export const FACE = { x: 88, z: 2, yaw: .42, from: [96.5, 23, 3.2] }; // the sleeping face in the scree, and from where it is one
export const FINDS = [['face', 88, 2], ['hut', 104, 40], ['bell', 146, -8], ['lamps', 176, 44], ['spring', 159, 54], ['eye', 262, -8], ['cairns', 243, -16.5], ['cave', 183, -22]];
export const LAID = [['spring', 'pk_warm', 159, 54, 2.2, 'moss', 6], ['bench', 'pk_cairns', 243, -16.5, -PI / 2, 'basalt', 1], ['cave', 'pk_cave', 183, -22, -1.21, 'basalt', 18]]; // what is set down with places/discover.js: [kind, id, x, z, where its front looks, stone, level]
export const HOMES = [['grove', 95, 16, 2], ['grove', 116, 17.5, 2], ['grove', 146, 19, 1], ['grove', 107.5, 50, 2], ['crags', 90.5, -5, 2], ['crags', 161, -31, 2], ['crags', 147.5, -34, 1], ['moon', 206.5, 18.5, 2], ['moon', 215, 10, 1], ['moon', 157.5, -58.5, 1]]; // who lives here: [area, x, z, how many]; the six clearings stay empty for the packs
export const PACKS = [[78, 34, 10], [122, 40, 10, 8.4], [196, 50, 10, 5.4], [106, -28, 8.5, 7.4], [150, -78, 9, 19.6], [223.5, 25.5, 8, 12]]; // six clearings beside the road, never on it; the last two are levelled at that height
export const RESTS = [['e_valley', 112, 26, 2.4], ['e_fog', 206, 30, 1], ['e_ridge', 232, -20, 4], ['e_shore', 113.5, -17, 3]]; // x, z, where you look
export const PIT = { x: 130, z: 86, r: 16.5, y: 6.2, door: [131, 64.5] }; // the open quarry of the Old Nian, on the rim south of her lake: a round floor, open to the north
const RIDGE = [[236, 44, 12], [246, 22, 24], [248, -4, 31], [234, -32, 36], [208, -52, 36], [180, -66, 31], [152, -70, 23], [126, -62, 15]], W = 31;
const HILLS = [[82, -10, 27, 11], [70, 44, 16, 3], [104, 50, 20, 4], [104, -34, 20, 3], [134, 48, 15, .8], [186, 8, 20, 5], [206, -8, 16, 5], ...HOLLOWS, ...LAKE.blobs.map(([x, z, r]) => [x, z, r + 5, -3.6])];
export function curve(pts, n = 8) { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const p = pts[max(0, i - 1)], a = pts[i], b = pts[i + 1], q = pts[min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(a.map((v, j) => { if (b[j] === undefined) return v; const P = p[j] ?? v, B = b[j], Q = q[j] ?? B; return .5 * (2 * v + (B - P) * t + (2 * P - 5 * v + 4 * B - Q) * t * t + (3 * v - P - 3 * B + Q) * t * t * t); })); } } o.push(pts[pts.length - 1]); return o; }
const cut = [...curve(ROADS.climb), ...curve(ROADS.crest), ...curve(ROADS.pass)], near = (l, x, z) => { let d = 1e9, y = 0, s = 0, u = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), e = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (e < d) { d = e; y = a[2] + (b[2] - a[2]) * t; s = u + hypot(dx, dz) * t; } u += hypot(dx, dz); } return [d, y, s]; }, saw = q => abs((q - floor(q)) * 2 - 1); // s: how far along the line;
// SPEED: every corner of the net is asked while you wait for the land. So only what can matter there is looked at; the answer is the same to the last digit (tests/sky/big/near.test.mjs)
const RX0 = min(...RIDGE.map(q => q[0])) - W, RX1 = max(...RIDGE.map(q => q[0])) + W, RZ0 = min(...RIDGE.map(q => q[1])) - W, RZ1 = max(...RIDGE.map(q => q[1])) + W, NONE = [1e9, 0, 0]; // beyond this the ridge does nothing
const parts = new Map(), CELL = 8, REACH = 9.01, cutAt = (x, z) => { const i = floor(x / CELL), j = floor(z / CELL), k = i * 4096 + j; let l = parts.get(k); if (l === undefined) { l = []; for (let n = 1; n < cut.length; n++) { const a = cut[n - 1], b = cut[n]; if (max(a[0], b[0]) > i * CELL - REACH && min(a[0], b[0]) < i * CELL + CELL + REACH && max(a[1], b[1]) > j * CELL - REACH && min(a[1], b[1]) < j * CELL + CELL + REACH) l.push([a, b]); } parts.set(k, l = l.length ? l : null); } return l; }; // the pieces of the road that can come within nine metres
const road9 = (x, z) => { const l = cutAt(x, z); if (!l) return NONE; let d = 1e9, y = 0; for (let i = 0; i < l.length; i++) { const a = l[i][0], b = l[i][1], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), e = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (e < d) { d = e; y = a[2] + (b[2] - a[2]) * t; } } return [d, y]; };
function shapeOf(x, z) {
  let v = 7 * step((x - 58) / 50); const [d, h, s] = x < RX0 || x > RX1 || z < RZ0 || z > RZ1 ? NONE : near(RIDGE, x, z), k = max(0, 1 - d / W), r = h * (.35 * step(k) + .65 * k * k * (2 - k)) * step((x - 60) / 50); v = max(v, r + v * (1 - k));
  if (k > 0) { const on = step(k * 3.2) * step((1 - k) * 3.6) * min(1, h / 24) * step((x - 60) / 50), q = s / 19 + .32 * sin(s * .055) + (1 - k) * .16; v += on * (6.4 * (saw(q) - .56) + 2 * (saw(q * 2.7 + .3 + k * .5) - .5)); } // ribs and gullies run down the wall, sharp above and below
  for (let i = 0; i < HILLS.length; i++) { const a = HILLS[i][0], b = HILLS[i][1], q = HILLS[i][2], h = HILLS[i][3], u = 1 - ((x - a) * (x - a) + (z - b) * (z - b)) / (q * q); if (u > 0) v += h * u * u * (3 - 2 * u) * step((x - 54) / 14); }
  if (x > 66) v += (.5 * sin(x * .21 + z * .13) + .4 * sin(z * .29 - x * .11)) * step((x - 66) / 20) * (1 + k * 2);
  { const e = min(x - FALL.x0, FALL.x1 - x), side = step((e + 5) / 5); if (side > 0 && z > -62 && z < -36) { const u = (z - FALL.z0) / (FALL.z1 - FALL.z0), c = FALL.y0 + (FALL.y1 - FALL.y0) * step((u - .12) / .62), on = side * step((z + 62) / 4) * step((-36 - z) / 6); v += (c - v) * on; } } // the wall under the frozen fall
  { const e = hypot((x - HORN.x) * cos(HORN.yaw) - (z - HORN.z) * sin(HORN.yaw), ((x - HORN.x) * sin(HORN.yaw) + (z - HORN.z) * cos(HORN.yaw)) * 1.5) / 24; if (e < 1) v += max(0, 35 - v) * step((1 - e) * 1.9); } // the summit the peak stands on
  for (const [a, b, q, y] of PACKS) if (y) { const e = hypot(x - a, z - b); if (e < q + 6) v += (y - v) * step((q + 6 - e) / 6); }
  { const e = hypot(x - PIT.x, z - PIT.z); if (e < PIT.r + 7) v += (PIT.y - v) * step((PIT.r + 7 - e) / 6); }
  { const e = hypot(x - HUT.x, z - HUT.z); if (e < 12) v += (HUT.y - v) * step((12 - e) / 8); }
  if (LAKE.blobs.some(([a, b, q]) => hypot(x - a, z - b) < q + 1)) v = max(v, LAKE.y - LAKE.deep); { const e = hypot(x - ISLE.x, z - ISLE.z); if (e < ISLE.r + 1.6) v += (ISLE.y - v) * step((ISLE.r + 1.6 - e) / 2.6); }
  if (x > 104 || z < -20) { const [e, y] = road9(x, z); if (e < 9) v += (y - v) * step((9 - e) / 6.6); } return v;
}
// asked for thousands of times a picture: every corner of a net of one metre is worked out once, when somebody first comes there
const GX = 40, GZ = -110, NX = 250, NZ = 220, net = new Float64Array(NX * NZ).fill(NaN), corner = (i, j) => { const k = j * NX + i; let v = net[k]; if (v !== v) v = net[k] = shapeOf(GX + i, GZ + j); return v; };
export function heightOf(x, z) { const u = max(0, min(NX - 1.001, x - GX)), v = max(0, min(NZ - 1.001, z - GZ)), i = floor(u), j = floor(v), a = u - i, b = v - j; if (!a) return b ? corner(i, j) * (1 - b) + corner(i, j + 1) * b : corner(i, j); if (!b) return corner(i, j) * (1 - a) + corner(i + 1, j) * a; /* on a line of the net: the same sum, half the corners */ return (corner(i, j) * (1 - a) + corner(i + 1, j) * a) * (1 - b) + (corner(i, j + 1) * (1 - a) + corner(i + 1, j + 1) * a) * b; }
export const NECKS = [[242, 46, 11], [55, 26, 9], [64, 22, 9], [53, -26, 8], [61, -28, 7], [77, 36, 18], [52, 15, 6], [131, 66, 13], [130, 86, 21], [258, 44, 13], [268, 40, 12]]; // where the two shells have grown together
export const BLOBS = lawn(DAUGHTER.size).map(([x, z, r]) => [x + DAUGHTER.x, z + DAUGHTER.z, r]).concat(NECKS);
export function toneAt(x, z) { const y = heightOf(x, z), w = 2.2 * sin(x * .17 + 2 * sin(z * .11)) + 1.6 * sin(z * .23 + x * .07);
  if (y + w > 17) return 'pe_snow'; if (y + w > 13) return 'pe_thin'; if (hypot(x - 82, z + 10) < 30 + w * 2 && x < 104) return 'pe_scree'; if (HOLLOWS.some(([a, b, r]) => hypot(x - a, z - b) < r + 3 + w)) return 'pe_fog'; if (LAKE.blobs.some(([a, b, r]) => hypot(x - a, z - b) < r + 6 + w)) return 'pe_shore'; return 'pe_pine'; }
export const FIELDS = { pe_snow: { tall: .4, thin: 1, rich: -1 }, pe_thin: { tall: .5, thin: .6, rich: -.05, heads: [[240, 246, 255, 255]] }, pe_scree: { tall: .5, thin: .72, rich: -.04, heads: [[196, 176, 246, 255], [244, 240, 255, 255]] }, pe_fog: { tall: .95, thin: .1, rich: .02, heads: [[214, 236, 255, 255], [196, 208, 255, 255]] }, pe_shore: { tall: .7, thin: .4, rich: 0, heads: [[214, 228, 255, 255]] }, pe_pine: { tall: .7, thin: .2, rich: .05, heads: [[255, 252, 244, 255], [196, 160, 255, 255], [150, 190, 255, 255]] } }; // what grows there
export const TONES = { pe_snow: ['#CFDDFF', .99], pe_thin: ['#AEBCD6', .97], pe_scree: ['#8E8C92', .95], pe_fog: ['#5E7F78', .9], pe_shore: ['#7F96A0', .93], pe_pine: ['#7C9A5C', .85] };

// ------------------------------------------------------------ what stands there: numbers only, so you never walk through what you see
const some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };
const lines = Object.values(ROADS).map(l => curve(l)), road = (x, z) => { let d = 99; for (const l of lines) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), e = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (e < d) d = e; } return d; }; export { road, some };
export const inside = (x, z, m = 3) => BLOBS.some(b => hypot(x - b[0], z - b[1]) < b[2] - m);
const wet = (x, z, m = 2) => LAKE.blobs.some(b => hypot(x - b[0], z - b[1]) < b[2] + m) && heightOf(x, z) < LAKE.y + .4;
const room = (x, z, r) => inside(x, z) && !wet(x, z) && !PACKS.some(p => hypot(p[0] - x, p[1] - z) < p[2] + r) && !FINDS.some(f => hypot(f[1] - x, f[2] - z) < 7 + r) && !RESTS.some(q => hypot(q[1] - x, q[2] - z) < 3 + r) && !HOMES.some(q => hypot(q[1] - x, q[2] - z) < 3.4 + r) && hypot(x - PIT.x, z - PIT.z) > PIT.r + 2 + r && !LAID.some(q => hypot(q[2] - x, q[3] - z) < (q[0] === 'cave' ? 11 : 5) + r) && !LAMPS.some(q => hypot(q[0] - x, q[1] - z) < 2.4 + r) && hypot(x - HORN.x, z - HORN.z) > 23 + r && !CRAGS.some((q, i) => hypot(q[0] - x, q[1] - z) < q[3] * (i < LEAN ? 1.1 : 1.5) + r) && !(x > FALL.x0 - 4 && x < FALL.x1 + 4 && z > -64 && z < -30) && hypot(x - SHORT.rope.foot[0], z - SHORT.rope.foot[1]) > 4 && !(abs(x - SHORT.slide.x) < 4 + r && z > SHORT.slide.z0 - 4 && z < SHORT.slide.z1 + 16) && !(z > FACE.z - 2 && z < FACE.from[1] + 8 && abs(x - FACE.x - (FACE.from[0] - FACE.x) * (z - FACE.z) / (FACE.from[1] - FACE.z)) < 3.4 + r) && hypot(x - SHORT.lift.x, z - SHORT.lift.z) > 3 + r && hypot(x - SHORT.rope.top[0], z - SHORT.rope.top[1]) > 4 && road(x, z) > 2.7 + r;
// [x, z, size, snow, dwarf]: the tall ones stand in the wood at the snow line, the dwarfs where the wind is
export const SIGN = { x: 14.6, z: 44.2, yaw: -.62 }; // at the fork by the camp: the board that points to the valley
export const PINES = (() => { const o = []; for (let i = 0; i < 1500 && o.length < 132; i++) { const x = 60 + 205 * some(i + 11), z = -92 + 160 * some(i + 2011), y = heightOf(x, z), snow = max(0, min(1, (y - 11.5) / 6)); if (y > 29 || hypot(x - 82, z + 10) < 24 || road(x, z) < 4.6 || !room(x, z, .6)) continue; const tall = y > 8.5 && y < 26 && some(i + 77) < .62 && z < 10 || some(i + 77) < .42; if (o.some(q => hypot(q[0] - x, q[1] - z) < (tall ? 4 : 3))) continue; o.push([x, z, tall ? .8 + .4 * some(i + 5) : .95 + .55 * some(i + 5), snow, tall ? 0 : 1]); } return o; })();
// [x, z, size, turn]: what broke off the mountain
export const STONES = (() => { const o = []; for (let i = 0; i < 900 && o.length < 96; i++) { const a = some(i + 5) * TAU, r = 30 * some(i + 905) ** .6, x = 82 + sin(a) * r * 1.1, z = -8 + cos(a) * r, s = .4 + 1.6 * some(i + 1805) ** 3; if (x < 60 || !room(x, z, s)) continue; o.push([x, z, s, a]); }
  for (let i = 0; i < 90; i++) { const l = lines[2 + (i & 1)], p = l[floor(some(i) * (l.length - 1))], e = 4.5 + 6 * some(i + 60), a = some(i + 90) * TAU, x = p[0] + sin(a) * e, z = p[1] + cos(a) * e, s = .7 + 1.4 * some(i + 30); if (x < 70 || s > 1.1 && road(x, z) < 6 + s || !room(x, z, s)) continue; o.push([x, z, s, a]); } return o; })();

// the cut blocks that stand round his floor, high enough that no fight leaves it: [x, z, r, h, turn]; open where the road comes in
export const PITROCKS = Array.from({ length: 27 }, (_, i) => { const a = PI + .62 + i * (TAU - 1.24) / 26, r = PIT.r + .5; return [PIT.x + sin(a) * r, PIT.z + cos(a) * r, 1.9, 2.4 + 2.6 * some(i + 400), a]; });

export function eastOf(C, K, { top }) {
  const D = DAUGHTER, e = C.east = K.land({ x: D.x, y: 0, z: D.z, blobs: BLOBS.map(([x, z, r]) => [x - D.x, z - D.z, r]), h: 8, ragged: .5 }); e.area = 'camp'; e.vast = e.afar = true; e.plain = .34; e.top = heightOf; C.big = { key: 'peak', size: 1 };
  K.water(0, LAKE.y, 0, LAKE.blobs); for (const [k, l] of Object.entries(ROADS)) { const c = curve(l).filter((_, i, a) => i % 3 === 0 || i === a.length - 1); K.path(1.9, ...c.map(p => [p[0], p[1]])); C.trails.push({ from: k, to: k, w: 1.9, east: true, pts: c.map(([x, z]) => [x, heightOf(x, z), z]) }); }
  C.tones = TONES; C.fields = FIELDS; C.crag = { x: 54, y: 14 }; C.skyOff = x => 1 + 1.3 * step((x - 48) / 50); C.young = { ...D, rim: .55 }; C.ground = (x, z) => (x > 50 && e.sd(x, z) < 0 ? heightOf(x, z) : top(x, z));
  const post = (x, z, r, h, y = heightOf(x, z)) => K.cyl(x, y + h, z, r, { look: 'none', h: h + 1 });
  K.cyl(SIGN.x, C.old(SIGN.x, SIGN.z) + 2, SIGN.z, .3, { look: 'none', h: 2.2 });
  for (const [x, z, s, , dwarf] of PINES) post(x, z, (dwarf ? .22 : .3) * s, dwarf ? 1.2 : 3.4);
  for (const [x, z, s] of STONES) if (s > .8) post(x, z, s * .95, s * .72);
  for (const m of [-1, 1]) { const q = HORN.apart + 4.4, x = HORN.x + cos(HORN.yaw) * m * q, z = HORN.z - sin(HORN.yaw) * m * q, y = min(heightOf(x + 4, z), heightOf(x - 4, z), heightOf(x, z + 4), heightOf(x, z - 4)) - 1; K.cyl(x, y + 13, z, min(8.4, road(x, z) - 3.6), { look: 'none', h: 15 }); K.cyl(x, y + 32, z, HORN.foot * .5, { look: 'none', h: 20 }); }
  for (const [x, z, h, r] of CRAGS) post(x, z, min(r * 1.32, road(x, z) - 3.6, chuteAt(x, z) - 1.2), h * .4); for (const i in WINGS) for (const [w, big, hi] of WINGS[i]) { const [x, z, h, r] = CRAGS[i], d = r * (1 + big * .45), X = x + sin(w) * d, Z = z + cos(w) * d, q = min(r * .85, road(X, Z) - 3.6); if (q > 1.5) post(X, Z, q, h * hi * .9); }
  for (const [x, z, r] of FLOES) K.cyl(x, LAKE.y + FLOAT, z, r, { look: 'none', h: .5 }); for (const [x, z] of LAMPS) post(x, z, .36, 1.9);
  { const { x, z, y, hx, hz, h } = HUT, wall = (X, Z, HX, HZ) => K.box(X, y + h, Z, HX, HZ, { look: 'none', h: h + 1, wall: true }); wall(x, z + hz, hx + .2, .22); wall(x - hx, z, .22, hz); wall(x + hx, z, .22, hz); K.cyl(x, y + .35, z + .1, .55, { look: 'none', h: 1 }); } // the hut, and its hearth
  { const q = FACE; post(q.x, q.z, 3.1, 3.6 - FACE_LOW); } { const q = SHORT.slide; q.y0 = heightOf(q.x, q.z0) + .12; q.y1 = heightOf(q.x, q.z1) + .1; K.ramp(q.x, (q.z0 + q.z1) / 2, q.w, (q.z1 - q.z0) / 2, q.y1, q.y0, { look: 'none', surf: 'slide', h: .8, name: 'snowslide' }); for (const s of [-1, 1]) K.ramp(q.x + s * (q.w + .16), (q.z0 + 1 + q.z1) / 2, .16, (q.z1 - q.z0 - 1) / 2, q.y1 + .45, q.y0 - (q.y0 - q.y1) / (q.z1 - q.z0) + .45, { look: 'none', surf: 'slide', h: 1.2, name: 'snowrail' }); }
  for (const [x, z, r, h] of PITROCKS) post(x, z, r, h);
  for (const q of [SHORT.rope.top, SHORT.rope.foot]) post(q[0], q[1], .16, 2.6);
  for (const a of [-1, 1]) for (const b of [-1, 1]) post(ISLE.x + a * 2, ISLE.z + b * .85, .24, BELL.h, ISLE.y);
  return e;
}
