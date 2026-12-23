// ECHO ISLES, the great land round the old isles: river, forest, mountains and a hidden hamlet in the west, fields and a coast in the south.
// One land with K.wide (kit.js), so there are no seams; what stood there before stays exactly where it was (tests/sky/isles_wide.test.mjs).
// A switch for each release. Both off: the world of today. After turning one on: `node tests/sky/isles.test.mjs --write`, then `node tests/echo/copy.mjs`.
//   south: fields and coast, by the car park of the restaurant and by its own road     west: river, woods, range and vale, by a bridge from the grove
//
// How to read it: metres of the world, x east, z south. A road is a list of places; the line is made round, the ground under it is levelled so that it never climbs
// more than `steep`. Between two places where there is something to do lies a long piece of road with nothing at all: that is on purpose (the rhythm rule in the test).
import { WORLD as SMALL } from './life.js';
export const WIDE = { south: false, west: false };
export const WIDE_AREAS = { south: [['fields', 'clear'], ['coast', 'morning']], west: [['woods', 'dusk'], ['range', 'windy'], ['vale', 'golden']] };

// the outline: [x, z, r]
const BLOBS = {
  fields: [[-120, 125, 40], [-165, 120, 36], [-85, 135, 34], [-130, 165, 32], [-190, 140, 26], [-90, 100, 22], [-160, 90, 20], [-78, 86, 16]],
  coast: [[-50, 175, 28], [-10, 180, 26], [30, 182, 26], [70, 172, 26], [100, 150, 24], [60, 195, 22], [-20, 200, 20], [12, 161, 14]],
  woods: [[-150, 15, 30], [-150, -25, 28], [-172, 45, 30], [-185, 5, 32], [-205, 40, 24], [-180, -30, 24], [-150, 55, 24], [-108, 8, 13], [-112, -22, 13], [-112, 38, 13], [-124, 16, 12], [-126, 46, 12], [-102, 12, 10], [-116, 50, 10], [-102, 27, 9]],
  range: [[-130, -110, 34], [-170, -100, 34], [-100, -125, 26], [-150, -140, 30], [-125, -75, 20], [-155, -65, 20]],
  vale: [[-212, -95, 24], [-215, -120, 20], [-205, -68, 18]],
};
// round hills and hollows: [x, z, r, height]
const HILLS = {
  south: [[-174, 122, 30, 4.4], [-150, 104, 20, 1.8], [-126, 103, 26, 3], [-104, 134, 20, 1.6], [-144, 150, 28, 3.6], [-164, 160, 22, 2], [-84, 138, 26, 3], [-68, 124, 16, 2], [-118, 176, 24, 2.8], [-198, 146, 18, 2.2],
    [-20, 202, 40, -1.3], [40, 198, 40, -1.5], [94, 158, 30, -0.9], [-32, 164, 15, 1.7], [48, 166, 17, 2.1], [72, 156, 14, 1.8], [-62, 158, 16, 1.4], [-64, 190, 16, 1.2]],
  west: [[-160, 20, 24, 3.4], [-206, 30, 20, 2.6], [-148, -28, 20, 2], [-186, -20, 18, 3], [-138, 60, 17, 2.4], [-178, 62, 18, 1.8], [-148, 34, 12, 1.4], [-206, 52, 14, 1.8], [-134, -2, 14, 1.3],
    [-138, -112, 38, 14], [-138, -113, 22, 8.5], [-138, -113, 9, 5], [-130, -120, 11, 4.6], [-147, -109, 10, 4.4], [-133, -103, 9, 3.6], [-145, -121, 9, 3.4], [-102, -128, 26, 10], [-101, -130, 13, 6], [-95, -134, 8, 3], [-104, -124, 7, 2.4], [-164, -88, 26, 10], [-183, -79, 18, 9], [-120, -84, 22, 7], [-158, -142, 24, 8], [-176, -122, 20, 7], [-221, -70, 15, 9], [-190, -76, 15, 9], [-201, -83, 12, 10], [-206, -80, 9, 5], [-212, -64, 10, 9], [-233, -108, 14, 4], [-216, -136, 14, 5], [-190, -62, 12, 2.4]],
};
// places that are level: [x, z, height, r, soft]
const LEVEL = {
  south: [[-65, 76, 0.3, 2.6, 5], [11.5, 151, 0.2, 2.6, 5], [-182, 134, 2.6, 5, 8], [92, 158, -0.5, 8, 9], [-179, 108, 4.2, 5, 8], [-189, 110, 3.4, 3.4, 5]],
  west: [[-94, 12, -0.7, 2.4, 5], [-107, 10, 0.25, 2.6, 5], [-125, 10, 0.25, 2.6, 5], [-201, -48.6, 1.1, 2.4, 4], [-201, -59.4, 1.2, 2.4, 4], [-212, -98, 2, 14, 10], [-152, -104, 14, 6, 8], [-138, -34, 1.6, 7, 7], [-160, 21, 3.2, 6, 8], [-101, -117, 9, 4, 6], [-167, -119, 11, 3.6, 5]],
};
const RIVER = [[-118, -38], [-112, -28], [-104, -17], [-107, -5], [-116, 5], [-117.5, 16], [-111, 28], [-104.5, 39], [-109, 50], [-117, 58], [-119, 66]], STREAM = [[-176, -65], [-182, -57.5], [-190, -51.5], [-198, -53], [-204, -55], [-211, -51.5], [-218, -54], [-226, -60]];
const POND = [-107, 167, 0.9]; // still water in the fields: x, z, height of its bank
const BAY = [[14, 197], [24, 200], [34, 197.5], [43, 201], [48, 208], [50, 216]]; // the shallow bay behind the beach, and where it runs over the edge
// where the picture lays sand instead of grass (C.beach): [x, z, r]
export const BEACH = [[-20, 200, 22], [6, 198, 18], [32, 200, 22], [60, 194, 22], [-52, 188, 14], [84, 176, 14]];
// the roads: [x, z]; steep: how fast they may climb
const ROADS = {
  south: {
    cars: { w: 3, steep: 0.2, pts: [[-65, 76], [-74, 80], [-82, 92], [-91, 105], [-102, 117], [-114, 126], [-130, 120], [-146, 126], [-160, 118], [-172, 124], [-180, 133]] },
    sea: { w: 3, steep: 0.2, pts: [[-114, 126], [-108, 142], [-94, 152], [-78, 160], [-62, 171], [-44, 180], [-22, 187], [-2, 183], [12, 177], [32, 183], [52, 187], [72, 177], [88, 162]] },
    long: { w: 3, steep: 0.2, pts: [[11.5, 151], [11.5, 164], [12, 177]] },
  },
  west: {
    river: { w: 3, steep: 0.2, pts: [[-94, 12], [-101, 11], [-107, 10]] },
    forest: { w: 3, steep: 0.22, pts: [[-125, 10], [-132, 20], [-135, 36], [-147, 48], [-165, 50], [-183, 48], [-196, 38], [-198, 22], [-191, 8], [-180, -2], [-172, -13], [-173, -27], [-182, -37], [-194, -42], [-201, -48.6]] },
    pass: { w: 3, steep: 0.34, soft: 4, pts: [[-201, -59.4], [-198.5, -66], [-203, -72], [-212, -76], [-216, -83], [-212, -90], [-212, -97]] },
    climb: { w: 2.4, steep: 0.5, pts: [[-212, -97], [-202, -102], [-192, -111], [-180, -122], [-166, -128], [-152, -128], [-140, -133], [-124, -128], [-116, -114], [-123, -101], [-138, -98], [-152, -104]] },
    short: { w: 1.8, steep: 0.3, pts: [[-125, 10], [-132, -4], [-138, -20], [-140, -34], [-154, -42], [-172, -48], [-188, -46], [-201, -48.6]] },
    slide: { w: 1.8, steep: 0.6, pts: [[-152, -104], [-150, -86], [-145, -66], [-142, -48], [-140, -34]] },
  },
  both: { between: { w: 3, steep: 0.2, pts: [[-165, 50], [-167, 61], [-161, 74], [-164, 88], [-157, 102], [-160, 118]] } },
};

// ------------------------------------------------------------ lines
// a round line through the points, one about every `every` metres
function round(pts, every = 3) {
  const n = pts.length, out = [], q = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / every)); for (let k = 0; k < m; k++) out.push([q(a[0], b[0], c[0], d[0], k / m), q(a[1], b[1], c[1], d[1], k / m)]); }
  out.push(pts[n - 1].slice(0, 2)); return out;
}
const near = (x, z, l) => { let best = 1e9; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], u = l[i][0] - a, v = l[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(x - a - u * t, z - b - v * t)); } return best; };

// K: the kit. H: the helpers of isles.js (they know its lands and count its ids)
export function addWide(K, H, { south, west }) {
  const { C, falls, wood } = K, { decor, land, setArea, top, road, lamp, body, block, thing, grow, rock, tree, elder, bamboo, home, find, safe, trail, pool } = H, on = { south, west };
  const keys = [...(south ? ['fields', 'coast'] : []), ...(west ? ['woods', 'range', 'vale'] : [])], sides = [...(south ? ['south'] : []), ...(west ? ['west'] : [])];

  // ---------------------------------------------------------- the ground
  const hills = sides.flatMap(k => HILLS[k]), level = sides.flatMap(k => LEVEL[k]), ways = [];
  const bump = (x, z) => { let v = 0; for (const [a, b, r, h] of hills) { const u = 1 - ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (u > 0) v += h * u * u * (3 - 2 * u); } for (const [a, b, y, r, soft] of level) { const d = Math.hypot(x - a, z - b); if (d < r + soft) { const t = d <= r ? 1 : 1 - (d - r) / soft; v += (y - v) * t * t * (3 - 2 * t); } } return v; };
  if (west) { ways.push({ pts: round(RIVER, 6).map(q => [...q, 0]), r: 7, soft: 9 }); } // the valley of the river
  for (const [x, z, y, r, soft] of level) ways.push({ pts: [[x, z, y]], r, soft });
  // a road lies as the land lies, only softer: nowhere steeper than it may be
  const lines = {}, all = Object.assign({}, ...sides.map(k => ROADS[k]), south && west ? ROADS.both : {}), done = [];
  for (const key in all) {
    const { pts, w, steep, soft = steep > 0.4 ? 3.5 : 6 } = all[key], l = round(pts), n = l.length, y = l.map(([x, z]) => bump(x, z)), far = [0]; for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    for (const e of [0, n - 1]) for (const o of done) { let d = 1.5; for (const q of o) { const m = Math.hypot(q[0] - l[e][0], q[1] - l[e][1]); if (m < d) { d = m; y[e] = q[2]; } } } // where it leaves another road it is as high as that one
    const a = y[0], b = y[n - 1], up = Math.max(steep, Math.abs(b - a) / far[n - 1] * 1.05), low = y.map((v, i) => Math.min(...y.map((q, j) => q + up * Math.abs(far[i] - far[j])))), high = y.map((v, i) => Math.max(...y.map((q, j) => q - up * Math.abs(far[i] - far[j])))), v = y.map((q, i) => (low[i] + high[i]) / 2);
    for (let t = 0; t < 6; t++) for (let i = 1; i < n - 1; i++) v[i] = (v[i - 1] + 2 * v[i] + v[i + 1]) / 4;
    const ends = (i, e, to) => { const d = Math.abs(far[i] - far[e]); return Math.max(to - up * d, Math.min(to + up * d, v[i])); }; for (let i = 0; i < n; i++) { v[i] = ends(i, 0, a); v[i] = ends(i, n - 1, b); }
    done.push(lines[key] = l.map((q, i) => [q[0], q[1], v[i]])); ways.push({ pts: lines[key], r: w / 2 + 0.4, soft });
  }
  if (west) { ways.push({ pts: round(RIVER, 5).map(q => [...q, -1.15]), r: 2.6, soft: 5.4 }, { pts: round(STREAM, 4).map(q => [...q, 0.05]), r: 1.4, soft: 3.2 }); }
  if (west) ways.push({ pts: [[-85, 12, -2.55], [-93.6, 12, -0.74]], r: 2.6, soft: 2 }); // the bank goes down under the bridge from the grove
  if (south) ways.push({ pts: round(BAY, 5).map(q => [...q, -2.45]), r: 3.4, soft: 7.5 }, { pts: [[POND[0], POND[1], POND[2]]], r: 9, soft: 8 }, { pts: [[POND[0] - 2, POND[1], POND[2] - 1.1], [POND[0] + 3, POND[1] + 1, POND[2] - 1.1]], r: 3, soft: 5 });
  // the small cliffs where the river and the stream come out: isles of their own, like the one of the brook
  if (west) { setArea('woods'); land(3.4, [[-119, -45, 6.4], [-112, -45.6, 5]], [], { h: 5.4, flat: true, quiet: true }); land(4.2, [[-172, -70, 5]], [], { h: 5, flat: true, quiet: true }); }
  const blobs = keys.flatMap(k => BLOBS[k]), [x0, z0] = [-120, 40], g = K.wide({ x: x0, y: 0, z: z0, blobs: blobs.map(([x, z, r]) => [x - x0, z - z0, r]), hills: hills.map(([x, z, r, h]) => [x - x0, z - z0, r, h]), ways: ways.map(w => ({ ...w, pts: w.pts.map(([x, z, y]) => [x - x0, z - z0, y]) })), k: 8, ragged: 0.6, bays: 2, roll: 0.22, h: 9 });
  H.join(g, keys.flatMap(k => BLOBS[k].map(b => [k, ...b])));
  for (const key in lines) { K.path(all[key].w, ...lines[key].map(([x, z]) => [x, z])); }
  const along = (...parts) => parts.flatMap(p => (typeof p === 'string' ? (p[0] === '-' ? lines[p.slice(1)].slice().reverse() : lines[p]).filter((q, i, l) => i % 3 === 0 || i === l.length - 1).map(([x, z]) => [x, z]) : [p]));
  const part = (key, x, z, back) => { const l = lines[key], i = l.reduce((m, q, k) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(l[m][0] - x, l[m][1] - z) ? k : m), 0), s = back ? l.slice(0, i + 1).reverse() : l.slice(i); return s.filter((q, k) => k % 3 === 0 || k === s.length - 1).map(([a, b]) => [a, b]); }; // from the place on the road next to (x, z) to its end, or back to its beginning
  const spots = []; // what has to stay open
  const open = (x, z, r) => spots.push([x, z, r]), lone = (name, x, z, s, yaw) => { tree(name, x, z, s, yaw); };

  // ---------------------------------------------------------- the south: fields and coast
  if (south) {
    setArea('fields');
    road('bridge_w', -66.4, 0.36, 76, -50.4, 0.42, 76); lamp(-64, 79.2); lamp(-117.4, 129.6);
    // the old tree on the long hill: you see it from everywhere, and it is a good place to sit
    elder('a', -179, 108, 0.8, 1.05); for (const [x, z, a] of [[-172.6, 111, -1.1], [-179.6, 115, 0.1]]) K.box(x, top(x, z) + 0.45, z, 1.2, 0.35, { look: 'logseat', h: 0.45, yaw: a, turns: true }); lamp(-178.6, 128);
    home('grass', -182, 134, 3, 4); home('grass', -192, 122, 3, 4); home('wood', -189, 110, 2.6, 4); home('grass', -196, 137, 3, 4); home('ledge', -199, 148, 2.6, 2); find('c', -189, 145); find('d', -200, 128);
    for (const [n, x, z, s] of [['tree_gold', -139, 146, 2.2], ['tree_round', -96, 128, 1.9], ['tree_round', -72, 118, 1.7], ['tree_round', -124, 100, 2], ['tree_gold', -70, 96, 1.6], ['tree_round', -150, 172, 1.8], ['tree_round', -143, 177, 1.5], ['tree_round', -104, 172, 1.7], ['tree_gold', -196, 118, 1.6], ['tree_round', -146, 88, 1.6]]) lone(n, x, z, s);
    rock('rock_a', -128, 97, 1.8); rock('rock_b', -112, 180, 1.7, 0.6);
    grow('flowers', [[-68, 84, 1.3], [-84, 98, 1.4], [-98, 124, 1.5], [-122, 128, 1.4], [-138, 116, 1.5], [-150, 130, 1.4], [-166, 126, 1.4], [-140, 140, 1.5], [-112, 150, 1.4], [-88, 146, 1.5], [-188, 126, 1.3], [-130, 172, 1.4], [-162, 106, 1.3], [-108, 108, 1.4]]); grow('bush', [[-133, 98, 1.3], [-69, 120, 1.2], [-146, 174, 1.3], [-205, 134, 1.2], [-94, 90, 1.2]]);
    { const [x, z, y] = POND; pool(y - 0.4, [x, z, 5.4], [x - 4, z - 0.6, 4], [x + 5, z + 1.4, 4.4]); for (const [a, b] of [[-2, 1], [3, -1.4], [6, 2]]) decor('lotus_small', x + a, y - 0.36, z + b, a, 1.4); grow('reeds', [[x - 8, z + 1, 1.3], [x - 6, z + 4, 1.2], [x + 9.4, z + 3.4, 1.3], [x + 3, z - 6, 1.1]]); }
    safe(-68, 78); safe(-114, 128); safe(-176, 128);

    setArea('coast');
    road('bridge_w', 11.5, 0.42, 118, 11.5, 0.3, 150); lamp(8.6, 152.6); lamp(9, 180.4); lamp(88, 156.6);
    // still water behind the beach, and one bay that runs over the edge
    { const l = round(BAY, 4).filter(([x, z]) => g.sd(x, z) < 1.2), y = -1.95, [x, z] = l.at(-1); pool(y, ...l.map(([a, b], i) => [a, b, 6 + 1.3 * Math.sin(i * 1.3)])); falls(x, y - 0.02, z + 4.6, 8.4, 14, 0.2); C.beach = BEACH; }
    home('grass', 96, 150, 3, 4); home('grass', 84, 168, 3, 4); home('ledge', 104, 160, 2.6, 2); find('c', 101, 144); find('d', 76, 176); find('s', -24, 214);
    { const x = 94, z = 164, y = top(x, z) - 0.05, k = 1.1; thing('moongate', x, z, 0.6, k, y); for (const q of [-1, 1]) { const c = Math.cos(0.6), n = Math.sin(0.6); K.box(x + q * 3.4 * k * c, y + 2.5 * k, z - q * 3.4 * k * n, 1.1 * k, 0.6 * k, { look: 'none', h: 2.8 * k, yaw: 0.6, turns: true }); } } // a round gate that frames the sea of clouds
    for (const [x, z, a] of [[-14, 190.5, 0.1], [54, 190.6, -0.2], [84, 160.6, 0.6]]) K.box(x, top(x, z) + 0.45, z, 1.2, 0.35, { look: 'logseat', h: 0.45, yaw: a, turns: true });
    for (const [n, x, z, s] of [['tree_round', -36, 163, 1.6], ['tree_round', 50, 163, 1.7], ['tree_gold', 46, 168, 1.4], ['tree_round', 76, 153, 1.6], ['tree_round', -66, 187, 1.5]]) lone(n, x, z, s);
    rock('rock_a', -40, 196, 1.7); rock('rock_b', 70, 203, 1.6, 1); rock('rock_a', 113, 152, 1.5, 2); grow('reeds', [[16, 189.6, 1.4], [27, 191.4, 1.3], [52, 199, 1.3], [7, 190, 1.2], [36, 207.6, 1.3]]); grow('bush', [[-30, 168, 1.2], [54, 170, 1.3], [-56, 156, 1.2], [20, 168, 1.1]]); grow('flowers', [[-48, 170, 1.2], [4, 172, 1.2], [66, 162, 1.2]]);
    safe(11.5, 154); safe(-42, 178); safe(88, 163);
    trail('resto', 'fields', [5, 80], [-10, 75], [-46, 75], [-52, 76], [-66, 76], ...along('cars')); trail('resto', 'coast', [11.5, 73], [11.5, 100], [11.5, 117], [11.5, 150], ...along('long'), ...part('sea', 12, 177)); trail('fields', 'coast', ...along('sea'));
  }

  // ---------------------------------------------------------- the west: river, woods, range and vale
  if (west) {
    setArea('woods');
    road('bridge_w', -93.6, -0.62, 12, -85.6, -2.32, 12); road('bridge_w', -108, 0.32, 10, -124, 0.32, 10); road('bridge_w', -201, 1.16, -58, -201, 1.16, -50); K.path(3, [-66, 12], [-76, 12.4], [-81, 13], [-86, 12]);
    // the river falls out of a low cliff, winds through its valley and goes over the edge in the south
    { const l = round(RIVER, 3.6).filter(([x, z]) => z > -38.5 && g.sd(x, z) < 1.4); pool(-0.5, ...l.map(([x, z], i) => [x, z, 5.3 + 0.8 * Math.sin(i * 0.9)]));
      for (let i = 2; i < l.length - 2; i++) for (const q of [-1, 1]) { const u = l[i + 1][0] - l[i - 1][0], v = l[i + 1][1] - l[i - 1][1], m = Math.hypot(u, v), a = l[i][0] - v / m * 6.4 * q, b = l[i][1] + u / m * 6.4 * q; if ((i * 7 + q + 1) % 5 < 3 && Math.abs(b - 10) > 4 && g.sd(a, b) < -1.5) grow('reeds', [[a, b, 1.1 + 0.1 * (i % 5)]]); } const [x, z] = l.at(-1); falls(x, -0.52, z + 4.4, 8.6, 17, 0.1); pool(3.44, [-118.6, -45, 3.4], [-115, -45, 2.6]); falls(-118, 3.42, -39.4, 5, 4, 0.1);
      const s = round(STREAM, 2.6).filter(([a, b]) => g.sd(a, b) < 0.8); pool(0.42, ...s.map(([a, b]) => [a, b, 2.9])); const [a, b] = s.at(-1); falls(a - 2.2, 0.4, b - 0.6, 4, 14, -1.4); pool(4.24, [-173, -69, 2.4]); falls(-176.4, 4.22, -66.4, 2.6, 3.8, -0.9); }
    lamp(-101, 14.6); lamp(-126.6, 13.4); lamp(-198, -46.4); lamp(-205, -66);
    home('water', -117, -13, 2.6, 4); home('water', -120.4, 29, 2.6, 4); home('grass', -100.4, 24, 2.8, 4); home('wood', -142, -32, 2.8, 4); home('wood', -132, -29, 2.6, 4); find('c', -118, 42); find('d', -145, -23); find('x', -127, -38); find('s', -160, 21);
    elder('a', -136, -41, 1.2, 1); elder('b', -148, -36, 2.6, 1); elder('b', -166, 24, 0.4, 1.05); elder('a', -153, 14, 4, 0.95); elder('b', -190, 22, 3, 1); elder('a', -176, 34, 2.2, 1); elder('b', -212, 44, 5, 1);
    { const x = -160, z = 14.4; thing('root_arch', x, z, 0.2); for (const q of [-1, 1]) body(x + q * 2.75 * Math.cos(0.2), top(x, z) + 2.6, z - q * 2.75 * Math.sin(0.2), 0.72, 2.8); }
    for (const [x, z] of [[-134, -36], [-146, -40], [-128, -26], [-163, 27], [-155, 25], [-166, 16]]) thing('shroom_m', x, z); for (const [x, z] of [[-138.6, -29], [-149, -30], [-133, -44], [-157, 28], [-154, 18], [-168, 21], [-187, 18], [-173, 37], [-213, 40]]) thing('shroom_s', x, z);
    for (const [x, z] of [[-137, -28], [-143, -38], [-157, 17], [-164, 20]]) thing('lantern_float', x, z, 0, 1, top(x, z) + 4.4);
    grow('reeds', [[-194, -48.6, 1.1], [-208, -57, 1.1], [-184.6, -50, 1.1], [-214, -56.6, 1.2]]);
    for (const [x, z] of [[-97, 3], [-99, 1], [-95.6, 17.6], [-96, 28.6], [-121, -30], [-123, -27]]) bamboo(x, z); rock('rock_a', -108, -29, 1.6, 0.5); rock('rock_b', -124, 36, 1.5, 1);
    safe(-98, 11.4); safe(-128, 13); safe(-138, -34); safe(-197, 38); safe(-198, -46);

    setArea('range');
    home('ledge', -152, -104, 3, 4); home('air', -101, -117, 2.8, 4); home('grass', -167, -119, 2.8, 4); find('x', -138, -113); find('c', -101, -131); find('d', -176, -134);
    // bare rock that sticks out of the slopes: round every top, never on a road or in a home
    for (const [x, z, r, n] of [[-138, -113, 17, 22], [-101, -130, 12, 12], [-164, -88, 18, 12], [-183, -79, 14, 10], [-201, -81, 9, 6], [-218, -67, 10, 7], [-120, -86, 14, 6], [-158, -142, 15, 8], [-176, -122, 12, 5]]) for (let i = 0; i < n; i++) {
      const a = i * 2.4 + x, d = r * (0.3 + 0.7 * ((i * 0.618) % 1)), u = x + Math.cos(a) * d, v = z + Math.sin(a) * d, s = 1.7 + 1.7 * ((i * 0.37 + 0.3) % 1), slope = Math.hypot(top(u + 0.7, v) - top(u - 0.7, v), top(u, v + 0.7) - top(u, v - 0.7)) / 1.4; if (g.sd(u, v) > -4 || slope < 0.35 || slope > 1) continue; // where it is steeper the ground itself is rock
      if (Object.keys(lines).some(k => near(u, v, lines[k]) < s * 1.5 + 2.4) || [...C.homes, ...C.finds].some(h => Math.hypot(h.x - u, h.z - v) < (h.r || 1) + s * 1.5 + 0.6)) continue; rock(slope > 0.8 || i % 3 ? 'rock_b' : 'rock_a', u, v, s, a, top(u, v) - 0.4 * s), C.decor.at(-1).free = true; }
    for (const [x, z] of [[-92, -138], [-146, -156], [-176, -108]]) { thing('spire', x, z, x, 1.1, top(x, z) - 0.3).far = true; body(x, top(x, z) + 6, z, 1.5, 6.4); body(x, top(x, z) + 12, z, 0.9, 6); }
    { const x = -134, z = -107; thing('banner', x, z, 0.6); body(x, top(x, z) + 3, z, 0.16, 3); }
    for (const [n, x, z, s] of [['tree_gold', -128, -70, 1.7], ['tree_round', -118, -66, 1.6], ['tree_gold', -160, -60, 1.6], ['tree_gold', -190, -128, 1.5], ['tree_gold', -108, -106, 1.4]]) lone(n, x, z, s);
    safe(-152, -106); safe(-166, -127); safe(-124, -127);

    setArea('vale');
    hamlet(K, H); home('grass', -228, -100, 2.8, 4); find('x', -219, -128); find('c', -231, -88); safe(-211, -92); lamp(-206, -92.6); lamp(-216, -100);
    trail('grove', 'woods', [-66, 11], [-76, 12.4], [-81, 13], [-85.6, 12], ...along('river'), [-124, 10], ...along('forest').slice(0, 5)); trail('woods', 'vale', ...along('forest'), [-201, -58], ...along('pass'));
    trail('woods', 'woods', ...along('short')); trail('vale', 'range', ...along('climb')); trail('range', 'woods', ...along('slide'));
  }
  if (south && west) trail('woods', 'fields', ...along('between'));

  // ---------------------------------------------------------- the trees, last: they leave everything else free
  const mine = q => keys.includes(q.area); for (const h of C.homes) if (mine(h)) open(h.x, h.z, h.r + 1.6); for (const f of C.finds) if (mine(f)) open(f.x, f.z, 2.4);
  for (const d of C.decor) if (d.name !== 'flowers' && d.name !== 'reeds' && g.sd(d.x, d.z) < 2) open(d.x, d.z, d.name.startsWith('elder') ? 6 : 3); for (const l of C.lanterns) if (g.sd(l.x, l.z) < 2) open(l.x, l.z, 2.2); open(-160, 20, 9); open(-138, -33, 9);
  if (west) {
    const o = (every, seed, more = {}) => ({ every, seed, keep: spots, kinds: ['tree_round', 'tree_round', 'bush', 'tree_round', 'tree_maple'], ...more });
    wood(-152, 22, 36, o(6.4, 11)); wood(-196, 34, 34, o(6.4, 12)); wood(-190, -8, 34, o(6.6, 13)); wood(-150, -28, 30, o(6.2, 14)); wood(-184, -36, 20, o(6.6, 15));
    wood(-140, 62, 20, o(7.4, 16)); wood(-176, 66, 20, o(7.6, 17)); wood(-148, -62, 20, o(8.4, 18, { kinds: ['tree_gold', 'bush', 'tree_round'], steep: 0.7 })); wood(-105, -20, 14, o(7, 19, { kinds: ['bush', 'tree_round'] })); wood(-222, -122, 16, o(8, 20, { kinds: ['tree_gold', 'bamboo', 'bush'] })); wood(-196, -74, 16, o(8, 21, { kinds: ['tree_gold', 'bush'], steep: 0.8 }));
  }
  if (south) { const o = (every, seed, more = {}) => ({ every, seed, keep: spots, kinds: ['tree_round', 'bush', 'tree_round'], ...more }); wood(-150, 178, 14, o(8, 31)); wood(-206, 132, 12, o(8, 32)); wood(-74, 104, 9, o(8, 33, { kinds: ['tree_gold', 'bush'] })); wood(-60, 152, 10, o(8, 34)); wood(66, 154, 12, o(8, 35)); }
  return { lines };
}

// the hamlet behind the ridge: three houses with jade roofs, a pavilion, a mill, a pond and lights between them
function hamlet(K, H) {
  const { top, thing, body, block, tree, grow, bamboo } = H, at = (x, z, yaw) => (a, b) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)];
  { const x = -215.4, z = -107.4, y = top(x, z), k = 1.15; thing('pavilion', x, z, 0, k); block(x, y + 0.46, z, 3.45, 3.45, 0.46); for (const a of [-1, 1]) for (const b of [-1, 1]) body(x + a * 2.7, y + 4, z + b * 2.7, 0.24, 3.6); }
  for (const [x, z, yaw] of [[-203, -110, -0.5], [-222, -119, 0.5], [-209, -118, 0.1]]) house(x, z, yaw);
  function house(x, z, yaw) { // doors for walls (their origin is the upper edge), two roofs
    const y = top(x, z), q = at(x, z, yaw), k = 1.2, put = (name, a, b, r, s, up) => { const [u, v] = q(a, b); H.decor(name, u, up, v, yaw + r, s, { free: true }); };
    for (const s of [-1, 1]) { for (const b of [-1.8, 1.8]) put('door', s * 1.8, b, 0, k, y + 2.6 * k); put('door', s * 3.6, 0, Math.PI / 2, k, y + 2.6 * k); } put('roof', 0, 0, 0, 1.42, y + 3.75); put('roof', 0, 0, 0, 0.8, y + 4.6); put('lantern_string', 0, 2.5, 0, 1, y + 3);
    K.box(x, y + 3.75, z, 4.2, 2.8, { look: 'none', h: 0.7, yaw, turns: true }); K.box(x, y + 3.2, z, 3.7, 2, { look: 'none', h: 3.4, yaw, turns: true }); }
  thing('t_mill', -200, -92, -0.9, 1.5); body(-200, top(-200, -92) + 3.9, -92, 1.7, 3.9); thing('t_koi', -208, -101, 0, 1); body(-208, top(-208, -101) + 0.34, -101, 1.75, 0.34); thing('t_lanterntree', -222, -110, 0.4, 1.3); body(-222, top(-222, -110) + 2.6, -110, 0.45, 2.6);
  tree('tree_maple', -226, -106.6, 1.7); tree('tree_gold', -197, -103, 1.6); tree('tree_maple', -219, -84, 1.5); for (const [x, z] of [[-229, -112], [-230, -109], [-228, -115]]) bamboo(x, z); grow('flowers', [[-205, -100, 1.2], [-215, -93, 1.2], [-222, -98, 1.1], [-209, -112, 1.1]]);
}

// the great turtle swims round all of it: at least 20 m from the coast
export const GIANT = [[14, 0, 246], [84, 0, 236], [140, 2, 190], [148, 4, 120], [122, 6, 40], [114, 8, -20], [103, 13, -70], [101, 14, -100], [64, 13, -119], [20, 9, -122], [-20, 7, -144], [-70, 5, -176], [-130, 4, -202], [-196, 3, -184], [-256, 2, -140], [-266, 1, -70], [-256, 0, 0], [-258, 0, 70], [-248, -1, 140], [-218, -1, 196], [-150, -1, 226], [-80, 0, 236]];

// where you come down when you travel to a place (echo/gates.js); in the old areas too
export const GATES = { camp: [1, 13, Math.PI], meadow: [0, -30, Math.PI], grove: [-66, 11, -1.6], falls: [0, -54, Math.PI], ember: [56, 28, 1.2], crags: [56, -20, 0.6], moon: [93, -104, 0.9], resto: [10.5, 74, -2.6], fields: [-114, 128, -1.2], coast: [11.5, 154, 0], woods: [-98, 11.4, -1.6], range: [-152, -106, 0.6], vale: [-211, -90, -2.9] };
// the small life (echo/alive.js): the old places first, then those of the new land. Same shape as WORLD in life.js. people: who stands in the hamlet
export function lifeOf({ south, west }) {
  const L = { ...SMALL, birds: SMALL.birds.slice(), hares: SMALL.hares.slice(), heron: SMALL.heron.slice(), people: [] };
  if (south) { L.birds.push([-150, 118, 7, 3], [-92, 112, 6, 2.6], [-20, 192, 6, 3], [64, 184, 6, 2.6]); L.hares.push([-128, 140, 12], [-96, 118, 10], [-164, 138, 12], [-120, 160, 10]); L.heron.push([26, 198, 3]); }
  if (west) { L.birds.push([-103, 24, 6, 2.4], [-212, -90, 6, 2.6], [-172, 44, 5, 2.4]); L.hares.push([-138, 44, 8], [-196, 30, 8], [-222, -110, 7]); L.heron.push([-112, 0, 4], [-114, 28, 4]); L.people.push({ area: 'vale', x: -206, z: -104, yaw: -2.4, do: 'mill' }, { area: 'vale', x: -216.4, z: -101.6, yaw: 0.6, do: 'tea' }); }
  return L;
}
