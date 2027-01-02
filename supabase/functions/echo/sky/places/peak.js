// WOLKENTUIN, the lands: the mountain of the giants on the back of an old, dark, sleeping lion turtle. From the camp two roads.
// UP: round the mountain, over hanging bridges, along ledges in the wind, up the south face, through the clouds, to the nest on the top.
// DOWN: through a crack under the path, dark halls, the great door, a labyrinth of broken temple halls, a slide of water, the black lake.
//
// How to read it: x is east, z is south, y is up. M is the middle of the mountain; on the outside everything goes by angle and height:
// 0 = south, PI/2 = east, PI = north, 3/2 PI = west; R(a, y) = how far the rock is from the middle there. The caves lie by x, z in three
// storeys (A, B, C); a storey is one solid of rock with rooms cut out: sd() = how far you are from the nearest wall.
//   C.late()        after the picture is built: puts in everything nature.js would take for an island
//   C.tend(p)       once a step: which of the two roads you are on (its resting places are C.checkpoints)
//   C.inside(x,y,z) '' outside, or the room you are in: crack hall_a hall_b heart stairs holle descent maze krakel slide_a bowl slide_b lake
//   C.plan          everything the picture (art/sky/peak.py) and echo/peak.js need;  C.roads.up / .down  the two ways, for tests/sky/peak.test.mjs
import { layFoes } from './foes.js';
import { kingdom, kingTop, inKing, RESTS as KINGRESTS } from './bull_land.js'; // THE HORNED KINGDOM, east of her
import { outAt, outYaw, wentAlong, MOVED_TO } from './peak_turn.js';
import { PIT, inFog, eastOf, toneAt as eastTone, RESTS as EASTRESTS, heightOf as eastTop, HOMES as EASTHOMES, LAID as EASTLAID, SHORT as EASTSHORT } from './peak_east.js'; // the Daughter's Back, the young turtle beside this one
import { empressWay } from './peak_way.js';
import { hornedGate } from './peak_gate.js';
import { cowRoad, overGulf, FORE, MOVED, BACK } from './peak_road.js'; // THE LONG ROAD to Ashyoke
import { Math } from '../combat/rt_exact.js'; // SPEED: the same last digit on every phone
import { createKit, hideFood, PARK } from '../kit.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { lay } from './discover.js';
import { turtle, lawn } from './turtle.js';
import { shore as toRim } from './rim.js';
import { harbour } from './harbour.js'; // ship
import { FACE, A as FA, Y as FY, STEP as FSTEP } from './peak_face.js';
import { GIANT } from '../echo/rules/giants.js';

export const WORLD = 1, PACK = 'isles', TAU = Math.PI * 2, PI = Math.PI;
const { sin, cos, min, max, abs, hypot, atan2 } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const LAKE = -44.65; // under this you are lost
export const M = [0, -12], GIANTS = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle'];

// ------------------------------------------------------------ the shape of the mountain
const PROFILE = [[-14, 48], [0, 44], [12, 39.6], [24, 35], [38, 30.4], [50, 27], [62, 23.4], [76, 19.6], [90, 16.4], [104, 13.6], [111, 13.2], [117, 14.2], [122, 16.2], [126, 18.2], [140, 19]];
export const RAD = y => { let i = 1; while (i < PROFILE.length - 1 && PROFILE[i][0] < y) i++; const [a, b] = PROFILE[i - 1], [c, d] = PROFILE[i]; return mix(b, d, clamp((y - a) / (c - a))); };
// The empress's floor: its middle, how large, and at which angles the shed shells stand that close it off (open towards the mountain: 0 = south). Since 2027 over the west edge, where the
// bull's yard was: behind the mountain she lay right over the Hollow Emperor
export const TERRACE = { x: -68, z: -14, r: 15, shells: Array.from({ length: 27 }, (_, i) => PI / 2 + .72 + i * (TAU - 1.44) / 26) };
// Warlord Ashyoke's yard: behind his kingdom, at the end of the long road (peak_road.js). slag: the angles of the heaps that close it off (open to the west, where the last bridge comes in)
const slagOf = (from, n) => Array.from({ length: n }, (_, i) => from + .74 + i * (TAU - 1.48) / 24);
export const YARD = { ...outAt({ x: FORE.x + MOVED[0], z: FORE.z + MOVED[1] }), r: 15, slag: slagOf(1.5 * PI, 25) };
export const OLDSLAG = /* as at home: peak_turn.js */ slagOf(PI / 2, 23).map((a, i) => [a, i]).filter(([a]) => Math.abs(a - 1.5 * PI) > .5); // [angle, which one: that says how high]
// the heaps of the old yard: none where you come in through the Horned Gate, none where the road begins
const near = (a, b, w) => { const d = ((a - b) - TAU * Math.round((a - b) / TAU)) / w; return d > 5.3 || d < -5.3 ? 0 : Math.exp(-(d * d * d * d)); }, tall = (y, b, w) => { const d = (y - b) / w; return Math.exp(-(d * d * d * d)); };
// two ravines, where the bridges hang; the rest is a slow wobble
export const R = (a, y) => RAD(y) * (1 + 0.035 * sin(3 * a + 1.3 + y * 0.03) + 0.022 * sin(7 * a + y * 0.07)) * (1 - 0.055 * near(a, 0, 0.5)) - 9 * near(a, PI / 2, 0.21) * tall(y, 15, 15) - 6.5 * near(a, PI / 2, 0.42) * tall(y, 86, 11);
export const P = (a, y, off = 0) => { const r = R(a, y) + off; return [M[0] + r * sin(a), y, M[1] + r * cos(a)]; };

// The lens asks for the rock some hundreds of times in every picture, and R() with its exact powers and sines then took more time than anything else on this
// mountain (measured: up to 60 ms in one picture). So the lens and your feet read it from a table: every half a degree, every half a metre, filled when first asked
const RA = 720, RY = 2, table = new Float64Array(RA * (126 * RY)).fill(NaN), corner = (i, j) => { const k = j * RA + i, v = table[k]; return v === v ? v : (table[k] = R(i / RA * TAU, j / RY)); };
export function roundAt(a, y) { const u = ((a / TAU) % 1 + 1) % 1 * RA, v = y * RY, m = Math.floor(u), i = m % RA, k = (i + 1) % RA, j = Math.floor(v), t = u - m; return mix(mix(corner(i, j), corner(k, j), t), mix(corner(i, j + 1), corner(k, j + 1), t), v - j); } // y: 0..125

// The rock you see, at any height: how far (x, z) is outside it. Between the measured points of peak_face.js it goes over smoothly
const seen = (i, j) => (FACE.charCodeAt(j * FA + i) - 48) / 10 - 3;
export function rockAt(x, z, y = 0) {
  const dx = x - M[0], dz = z - M[1], d = hypot(dx, dz), h = clamp(y, 0, 124); if (d > 50) return d - 48; if (d < 9) return d - 11; // far from every edge: no need to know it better
  const a = atan2(dx, dz), u = ((a / TAU) % 1 + 1) % 1 * FA, v = h / FSTEP, i = Math.floor(u) % FA, k = (i + 1) % FA, j = min(Math.floor(v), FY - 2), t = u - Math.floor(u);
  return d - roundAt(a, h) - mix(mix(seen(i, j), seen(k, j), t), mix(seen(i, j + 1), seen(k, j + 1), t), v - j) - 0.2; // the measured points are the least of what is near them; the picture is on the whole that much further out
}

// ------------------------------------------------------------ outlines, in the plan
// Asked very often (every step of a fight, by the server too): the real distance is only worked out for the piece that can be the nearest. SURE: far more
// than rounding can do, so the answer stays the same to the last digit. least: what you have already; a line that cannot come under it says Infinity
const SURE = 1 + 1e-9;
function pieces(pts) { const l = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[2] - a[2]; l.push({ x: a[0], z: a[2], dx, dz, l: dx * dx + dz * dz || 1, y0: a[1], y1: b[1] }); } return l; }
function line(pts, w) {
  const l = pieces(pts), n = l.length, X = pts.map(p => p[0]), Z = pts.map(p => p[2]), x0 = min(...X), x1 = max(...X), z0 = min(...Z), z1 = max(...Z);
  return (x, z, least = Infinity) => {
    if (least !== Infinity) { const a = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, b = z < z0 ? z0 - z : z > z1 ? z - z1 : 0, r = least + w + 1e-6; if (r <= 0 || a * a + b * b > r * r) return Infinity; }
    let d = 1e9, dd = 1e18;
    for (let i = 0; i < n; i++) { const s = l[i], u = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l), a = x - s.x - s.dx * u, b = z - s.z - s.dz * u; if (a * a + b * b > dd) continue; const e = hypot(a, b); if (e < d) { d = e; dd = e * e * SURE; } }
    return d - w;
  };
}
// lo, hi: no point of this top lies lower or higher. A fight on the summit then does not ask about the caves (combat/profile_ground.js); says nothing new, only sooner
const between = (top, lo, hi) => Object.assign(top, { lo, hi }), flatAt = y => between(() => y, y, y);
function high(pts) {
  const l = pieces(pts), n = l.length, Y = pts.map(p => p[1]);
  return between((x, z) => {
    let d = 1e9, dd = 1e18, y = 0;
    for (let i = 0; i < n; i++) { const s = l[i], u = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l), a = x - s.x - s.dx * u, b = z - s.z - s.dz * u; if (a * a + b * b > dd) continue; const e = hypot(a, b); if (e < d) { d = e; dd = e * e * SURE; y = mix(s.y0, s.y1, u); } }
    return y;
  }, min(...Y), max(...Y));
}
const round = (cx, cz, r) => (x, z) => hypot(x - cx, z - cz) - r, rect = (cx, cz, hx, hz) => (x, z) => { const a = abs(x - cx) - hx, b = abs(z - cz) - hz; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0); };
const boxOf = (pts, m) => { const X = pts.map(p => p[0]), Z = pts.map(p => p[2]), x0 = min(...X) - m, x1 = max(...X) + m, z0 = min(...Z) - m, z1 = max(...Z) + m; return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, x0, x1, z0, z1 }; };

// ------------------------------------------------------------ the rooms of the caves: middle, radius, floor, how high
export const ROOM = {
  hall_a: { x: 11, z: -4, r: 12.5, y: -5, h: 13 }, hall_b: { x: -19, z: -8, r: 11, y: -9, h: 14 }, heart: { x: 0, z: -34, r: 16.5, y: -12, h: 22 }, holle: { x: 0, z: -94, r: 18, y: -24, h: 19 },
  maze: { x: -53, z: -50, hx: 21, hz: 21, y: -19, h: 10 }, krakel: { x: -53, z: -92, r: 17.5, y: -20, h: 15 }, bowl: { x: -41, z: 9, r: 6.2, y: -33, h: 9 }, lake: { x: 19, z: 8, r: 34, y: -44, h: 21 },
  quarry: { x: M[0] + 49 * sin(5.45), z: M[1] + 49 * cos(5.45), r: 16.5, y: 46, h: 40, wall: 21.5 }, nest: { x: M[0], z: M[1], r: 16.8, y: 126, h: 40 },
};
const WAYS = { // passages: points on the floor, half the width, how high
  crack: { p: [[45, 0, 19.5], [36, 0, 13.6], [29, -1.6, 8.5], [22, -4.6, 2.5]], w: 1.7, h: 5.4 }, gap: { p: [[-1, -5, -4.6], [-8.6, -9, -6]], w: 3.4, h: 11 }, down_a: { p: [[-17, -9, -17], [-15.4, -10.6, -23], [-13, -12, -27.5]], w: 2.4, h: 6 },
  descent: { p: [[-14, -12, -38], [-22, -15, -42], [-28, -17.6, -44], [-33, -19, -44]], w: 2.6, h: 6.5 }, stairs: { p: [[0, -12, -49], [0, -12, -53], [0, -24, -77]], w: 3.2, h: 9 },
  den: { p: [[-53, -19, -70], [-53, -20, -76]], w: 2.6, h: 6.5 }, slide_0: { p: [[-41, -19, -30], [-41, -19.4, -23.5]], w: 2.6, h: 6.5 }, slide_a: { p: [[-41, -19.6, -24], [-41, -32.8, 4]], w: 2.3, h: 6.5, slide: true }, slide_b: { p: [[-36.5, -33.1, 9], [-14.6, -43.8, 9]], w: 2.3, h: 6.5, slide: true },
};
const CELL = 6, N = 7, MX = ROOM.maze.x - ROOM.maze.hx, MZ = ROOM.maze.z - ROOM.maze.hz, IN = [6, 4], NORTH = [3, 0], SOUTH = [5, 6]; // the labyrinth: 7 x 7 squares of 6 m; the way in (east), to the lair (north), to the slide (south)
export const cell = (i, j) => [MX + CELL * (i + 0.5), MZ + CELL * (j + 0.5)];
function labyrinth() { // always the same one: a tree of ways, and four walls that have fallen so you can go round
  let s = 77; const R0 = () => (s = (s * 16807) % 2147483647) / 2147483647, id = (i, j) => j * N + i, open = new Set(), key = (a, b) => (a < b ? a + ':' + b : b + ':' + a), seen = new Set([id(...IN)]), st = [IN], D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (st.length) { const [i, j] = st.at(-1), l = D.map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(id(a, b))); if (!l.length) { st.pop(); continue; } const c = l[Math.floor(R0() * l.length)]; open.add(key(id(i, j), id(...c))); seen.add(id(...c)); st.push(c); }
  const shut = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (const [a, b] of [[1, 0], [0, 1]]) if (i + a < N && j + b < N && !open.has(key(id(i, j), id(i + a, j + b)))) shut.push([i, j, a, b]);
  for (let k = 0; k < 5; k++) { const [q] = shut.splice(Math.floor(R0() * shut.length), 1); open.add(key(id(q[0], q[1]), id(q[0] + q[2], q[1] + q[3]))); }
  const way = (from, to) => { const q = [from], was = new Map([[id(...from), null]]); while (q.length) { const c = q.shift(); if (c[0] === to[0] && c[1] === to[1]) { const l = []; let k = c; while (k) { l.unshift(k); k = was.get(id(...k)); } return l; } for (const [a, b] of D) { const n = [c[0] + a, c[1] + b]; if (n[0] < 0 || n[1] < 0 || n[0] >= N || n[1] >= N || was.has(id(...n)) || !open.has(key(id(...c), id(...n)))) continue; was.set(id(...n), c); q.push(n); } } return []; };
  return { walls: shut.map(([i, j, a]) => (a ? { x: MX + CELL * (i + 1), z: MZ + CELL * (j + 0.5), hx: 0.55, hz: CELL / 2 + 0.55 } : { x: MX + CELL * (i + 0.5), z: MZ + CELL * (j + 1), hx: CELL / 2 + 0.55, hz: 0.55 })), toDen: way(IN, NORTH), toSlide: way(NORTH, SOUTH), straight: way(IN, SOUTH) };
}

export const PIECES = {};
export const TEXTS = {
  'area.king': ['The Horned Kingdom', '牛角王国'], 'area.ember': ['The Ember Road', '烬火长路'],
  'area.east': ['The Daughter\'s Back', '幼龟之背'], 'area.e_fog': ['The Fog Hollows', '雾谷'],
  'pe.ring': ['Ring', '敲钟'], 'pe.answer': ['The whole valley answers.', '整个山谷都在回应。'], 'pe.light': ['Light', '点亮'], 'pe.lamps': ['{n} more lamps in the fog', '雾里还有 {n} 盏灯'], 'pe.last': ['One more lamp in the fog', '雾里还有一盏灯'], 'pe.face': ['It was asleep. Now it looks at you.', '它睡着了。现在，它在看你。'], 'pe.warm': ['Warm your hands', '烤烤火'], 'pe.map': ['Look at the map', '看看地图'],
  'pe.tale1': ['The shepherd is out. The fire says: sit a while.', '牧人不在。火说：坐一会儿吧。'], 'pe.tale2': ['Scratched in the wood: "She turns over once in a hundred years. Hold your cup."', '木头上刻着：“她一百年翻一次身。拿稳杯子。”'], 'pe.tale3': ['Wool on a nail, tea in the pot. Somebody comes back every evening.', '钉子上挂着羊毛，壶里有茶。每天傍晚都有人回来。'],
  'pe.h.bell': ['A cross in the lake: a bell on an island. The ice carries you.', '湖中间画着叉：岛上有一口钟。冰能托住你。'], 'pe.h.lamps': ['Seven dots in the fog. Somebody should light them.', '雾里有七个点。该有人把它们点亮。'], 'pe.h.face': ['A ring of stones below the scree. From there you see who sleeps.', '碎石坡下有一圈石头。站在那里，就看得见谁在睡。'], 'pe.h.rope': ['A post on the high rim, with a rope drawn down into the fog.', '高高的边缘上有根木桩，画着一条绳子垂进雾里。'], 'pe.h.ridge': ['High on the snow ridge: a rope lift, the same as at the camp.', '雪岭高处有一架绳梯，和营地的一样。'], 'pe.h.all': ['You have been everywhere on this map. Well walked.', '这张地图上的地方你都去过了。走得真好。'],
  'pe.rope': ['Let the rope down', '放下绳子'], 'pe.roped': ['The rope hangs. From now on it is a short way.', '绳子挂好了，以后这里就是近路。'], 'pe.down': ['Down into the fog', '下到雾里'], 'pe.up': ['Up to the rim', '上到边缘'], 'pk.roped': ['A rope lift to this market. From any lift you can come back here', '这里有绳梯直达集市，以后从任何绳梯都能回来'], 'pk.to.king': ['The Horned Market', '牛角王国集市'], 'pk.to.yoke': ['The bull\'s yard', '牛王的院子'], 'pk.to.ridge': ['The Snow Ridge', '雪岭'], 'pe.open': ['Seven lamps. The fog opens, and it stays open.', '七盏灯都亮了。雾散开了，以后也不会再合上。'],
  'area.camp': ['Last Campfire', '最后的营火'], 'area.peak': ['Giants\' Mountain', '巨兽山'], 'area.under': ['Under the Mountain', '山腹深处'],
  'pk.camp': ['The mountain is not asleep', '山，没有睡着'], 'pk.up': ['Up, to the clouds', '往上，穿过云层'], 'pk.down': ['It is dark here. Your lantern lights up', '好暗，灯笼亮了'], 'pk.again': ['Back to your resting place', '回到休息的地方'], 'pk.rest': ['You can rest here', '在这里歇一歇'], 'pk.crack': ['A crack in the rock', '岩石上有一道裂缝'],
  'pk.none': ['No rope lift anywhere yet', '还没找到别的绳梯'], 'pk.door': ['Closed door', '紧闭的门'], 'pk.door2': ['{n} more lights', '还差 {n} 盏光'], 'pk.open': ['The four lights are lit. The door opens', '四盏光都亮了，大门开了'], 'pk.lift': ['A rope lift: now you get back here fast', '绳梯好了，以后很快就能回来'], 'pk.liftgo': ['Rope lift', '绳梯'], 'pk.where': ['Where to?', '去哪里？'],
  'pk.to.camp': ['Last Campfire', '最后的营火'], 'pk.to.high': ['Your highest resting place', '你到过的最高处'], 'pk.to.nian': ['Ring of Stones', '石阵'], 'pk.to.krakel': ['Below the Temple', '残庙深处'], 'pk.to.diepbek': ['Black Lake', '黑湖'], 'pk.to.donderwiek': ['The Nest', '雷巢'], 'pk.to.holle': ['The Great Door', '大门'], 'pk.quiet': ['Suddenly it is very quiet', '忽然，一片寂静'], 'pk.go': ['Come closer', '走近它'],
  'pk.yard': ['Black cinder, still warm. Somebody works here.', '黑色的矿渣，还是热的。有谁在这里打铁。'], 'pk.ashyoke': ['The furnace is cold. Heart of 牛肉面: +{n} dust', '炉火熄了。牛肉面之心：+{n} 星尘'],
  'pk.horn': ['Black timber, and a bell under the skull. This road is guarded.', '黑色的木头，颅骨下挂着一口钟。这条路有人把守。'], 'pk.hornopen': ['The bell rings. The Horned Gate opens', '钟声响了，牛角关开了'], 'pk.wicket': ['Barred from the inside. The Horned Gate lies south, along the fence.', '里面上了闩。牛角关在南边，沿着木墙走。'],
  'pk.road': ['The road goes on, over the lava. Something hammers in the distance.', '路还在往前，越过熔岩。远处传来锤声。'], 'pk.lava': ['The lava throws you back', '熔岩把你抛了回来'], 'pk.rocks': ['Three rocks, three furnace mouths. The arrows show where each one rolls.', '三块巨石，三张炉口。箭头指着每一块滚去的方向。'], 'pk.rock.side': ['It only rolls along its groove', '它只能顺着凹槽滚'], 'pk.rock.block': ['Something lies in its way', '前面有东西挡着'], 'pk.gate2': ['The lava turns the wheel. The gate opens', '熔岩推动了轮子，门开了'],
  'pk.roadname': ['The Ember Road', '烬火长路'], 'pk.two': ['Two rocks, one on each side. They only move together.', '两块巨石，一边一块，只能一起动。'], 'pk.two.wait': ['It waits for the other rock', '它在等另一块巨石'], 'pk.two.pet': ['Push together', '一起推'], 'pk.two.friend': ['Somebody has to push the other rock: a friend, or your animal', '另一块巨石也要有人推：朋友，或者你的伙伴'], 'pk.gate3': ['Both rocks are home. The last gate opens', '两块巨石都归位了，最后一道门开了'], 'pk.chain': ['The chain lift runs now, from the first yard to here', '铁链吊台动了，从第一个院子直通这里'], 'pk.chaingo': ['Chain lift', '铁链吊台'],
  'pk.shells': ['Old shells everywhere. Whatever wore them is still growing.', '满地旧壳。穿过它们的东西，还在长大。'], 'pk.queen': ['The terrace is quiet. Shell of the empress: +{n} dust', '石台安静了。女皇之壳：+{n} 星尘'], 'pk.notyet': ['Not counted yet. It is waiting for the connection.', '还没有记录，正在等待网络。'],
  'pk.yours': ['{n} bows to you', '{n}向你低头了'], 'pk.five': ['All five bow. Someone with a mask saw it', '五只巨兽都低头了，有个戴面具的人看见了'], 'pk.w': ['Five giants, high and deep · {n}/{m}', '五只巨兽，在高处，在深处 · {n}/{m}'], 'pk.w4': ['The last one waits behind the great door', '大门后面，等着最后一只'],
};

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 23 + (0.5 - level) / 7919, level }), { C, decor, lantern } = K; C.seed = WORLD; C.open = true;
  C.homes = []; C.finds = []; C.stones = []; C.perches = []; C.spots = []; C.wonders = []; C.trails = []; C.guards = []; C.slip = true; C.live = ['./echo/peak.js', 'createPeak']; C.texts = TEXTS;
  const g = K.land({ x: 0, y: 0, z: 0, blobs: [...lawn(1).map(([x, z, r]) => [z, x, r]), ...toRim('peak', 3.5, 4.5, [[9, 51], [135, 168]])], hills: [[-24, 57, 14, .3] /* nearly level: the place of the small park */, [27, 54, 12, 1.6], [44, 20, 9, 1.4], [40, -44, 12, 2], [-42, -34, 12, 2.4]], h: 8, ragged: 0.25 }); g.area = 'camp';
  turtle(C, { x: 0, y: 0, z: 0, size: 1, yaw: PI / 2 });
  { const own = C.lawn = g.sd, most = RAD(0) * 1.06 - 3.5; g.sd = (x, z) => { const a = own(x, z), dx = x - M[0], dz = z - M[1], d = hypot(dx, dz); return d > 52 || most - d < a ? a : max(a, R(atan2(dx, dz), 0) - 3.5 - d); }; } // under the mountain there is no lawn: there are the caves
  g.vast = false; C.old = (x, z) => g.top(x, z); eastOf(C, K, { top: (x, z) => g.top(x, z) }); kingdom(C, K);
  const plan = C.plan = { ribbons: [], slabs: [], cyls: [], rocks: [], ROOM, WAYS, bridges: [], climbs: [], teeth: [], bones: [], claws: [], maze: null, rests: [], lifts: {}, glow: [], door: { x: 0, y: -12, z: -51.5, w: 6.4, h: 9 }, crack: null, cloud: [78, 95] };
  const wait = [], later = o => { const ref = { s: null, ...o }; wait.push(ref); return ref; }, up = [], down = []; let road = up; C.roads = { up, down };
  const cps = { up: [], down: [], east: [] }, rest = (key, x, y, z, r = 1.6, yaw = PI) => { K.checkpoint({ x, y, z, hx: r, hz: r }); const c = C.checkpoints.pop(); c.fx = sin(yaw); c.fz = cos(yaw); c.key = key; const l = cps[road === up ? 'up' : 'down']; l.push(c); plan.rests.push({ key, x, y, z, yaw, road: road === up ? 'up' : 'down', i: l.length - 1 }); road.push({ rest: l.length - 1, x, y, z }); };

  // ---- what you walk on
  const ribbon = (pts, w, o = {}) => { const s = later({ kind: 'land', look: 'none', ...boxOf(pts, w + 0.5), y: max(...pts.map(p => p[1])), h: o.h ?? 1.6, sd: line(pts, w), top: high(pts), surf: o.surf || 'normal' }); if (!o.hidden) plan.ribbons.push({ pts, w, inside: !!o.inside }); return s; };
  // a path along the mountain; the wall beside it is the rock itself (face, below)
  const arc = (a0, a1, y0, y1, w = 1.6, o = {}) => { const n = max(2, Math.ceil(abs(a1 - a0) * RAD(y0) / 2.2)), at = off => Array.from({ length: n + 1 }, (_, i) => P(mix(a0, a1, i / n), mix(y0, y1, i / n), off)), pts = at(w - 0.5), s = ribbon(pts, w); road.push({ walk: pts, s, jump: o.jump }); return s; };
  const tooth = (x, y, z, r = 1.25, o = {}) => { const { say, ...q } = o, s = K.cyl(x, y, z, r, { look: 'none', h: 1.5, ...q }); plan.teeth.push({ i: s.id, x, y, z, r, live: !!(q.move || q.crumble), wet: !!q.wet }); s.tooth = true; road.push({ jump: true, s: { s }, ...say }); return s; };
  const block = (x0, z0, x1, z1, y, h, o = {}) => K.box((x0 + x1) / 2, y, (z0 + z1) / 2, abs(x1 - x0) / 2, abs(z1 - z0) / 2, { look: 'none', h, ...o });

  // ---------------------------------------------------------- the camp
  C.jetty = { x: 0, y: 0, z: 72, yaw: 0 }; harbour(C, 'peak'); C.start = { x: 0, y: 0, z: 63, yaw: PI };
  const top = (x, z) => g.top(x, z), thing = (name, x, z, yaw = 0, s = 1) => decor(name, x, top(x, z), z, yaw, s), post = (x, z, yaw = 0) => lantern(x, top(x, z), z, { yaw });
  plan.camp = { x: 1.5, y: top(1.5, 47), z: 47 }; rest('camp', 0, top(0, 50), 50, 3); cps.down.push({ ...cps.up[0] });
  K.path(2.6, [0, 73], [0, 60], [-1, 51], [4, 43], [10, 37], [13.4, 30.5]);
  thing('campfire', 1.5, 47); K.cyl(1.5, top(1.5, 47) + 0.5, 47, 0.7, { look: 'none', h: 0.6 }); for (const [x, z, yaw] of [[-2.6, 56, 0], [3.4, 40, 0.4]]) post(x, z, yaw);
  plan.talus = [[-0.05, 1.9], [-0.17, 1.2], [-0.42, 2.7], [-0.52, 1.4], [-0.86, 2.0], [-1.18, 1.3], [-1.3, 2.8], [-1.75, 1.7], [-2.2, 2.4], [-2.33, 1.3], [-2.85, 2.1], [2.75, 1.5], [2.35, 2.6], [2.0, 1.4]].map(([a, r], i) => { const q = P(a, 0, 0.5 + (i % 3) * 0.8), y = top(q[0], q[2]), h = r * (0.85 + 0.3 * sin(i * 2.3)); K.cyl(q[0], y + h, q[2], r * 0.88, { look: 'none', h: h + 1.5 }); return { x: q[0], y: y + h, z: q[2], r, h }; }); // blocks that came down

  // ---------------------------------------------------------- UP: one broad path, four times round the mountain, that you can walk to the top without a jump
  // LAP: [angle, height, half the width from here on, the name of a resting place on this flat piece]. Between two points it rises evenly, 1 in 4 on the whole; bends and
  // slopes are then rounded off. On the outside a low wall of stones holds you (you can jump over it); where the path is level and wider you rest.
  road = up; const L1 = TAU, L2 = 2 * TAU, L3 = 3 * TAU, L4 = 4 * TAU, WP = 1.9, WR = 2.7, zf = y => M[1] + R(0, y), z1 = zf(52) + 1.6, z2 = z1 - 3.4, z3 = z2 - 3.6; C.top3 = z3;
  const LAP = [[-0.04, -0.1, 3], [0.15, -0.1, WP], [1.2, 14.8, WR, 'gate'], [1.33, 14.9, WP], [1.84, 17.3, WP], [2.6, 25.8, WR, 'claws'], [2.76, 25.8, WP], [3.7, 36, WR, 'wind'], [3.86, 36, WP], [4.46, 41.6, WR, 'lee'], [4.62, 41.6, WP], [5.1, 45.3, 1.7, 'canyon'], [5.22, 45.5, 1.7], [5.34, 46.4, 1.7], [5.56, 46.4, 1.7], [6.08, 49.8, WP, 'face'], [L1 + 0.18, 49.8, WP],
    [L1 + 1.9, 57.2, WR, 'halfway'], [L1 + 2.1, 57.2, WP], [L1 + 6.12, 75.6, WP, 'ledge'], [L2 + 0.27, 75.6, WP], [L2 + 0.98, 79.8, WR, 'mist'], [L2 + 1.14, 79.8, WP], [L2 + 2.0, 81.6, WP], [L2 + 3.0, 86.4, WR, 'storm'], [L2 + 3.22, 86.4, WP], [L3 - 0.5, 98.6, WR, 'tooth'], [L3 - 0.24, 98.6, WP], [L3 + 3.0, 111.6, WR, 'under'], [L3 + 3.26, 111.6, WP], [L4 - 0.22, 126, 2.2], [L4 + 0.16, 126, 2.2]];
  { // where the middle of the path runs: along the rock, but round what stands in the way (the first climbing wall, over the third, and outside the claws of the nest)
    const at = a => { let i = 1; while (i < LAP.length - 1 && LAP[i][0] < a) i++; const p = LAP[i - 1], q = LAP[i]; return mix(p[1], q[1], clamp((a - p[0]) / (q[0] - p[0]))); }, off = 1.8, full = LAP.at(-1)[0];
    const gone = (a, m, w) => max(0, 1 - max(0, abs(a - m) - w) / 0.22), bridges = [[1.33, 1.84, 0], [L2 + 1.14, L2 + 2.0, 1]];
    const far = a => { const y = at(a); let r = R(a, y) + (a > 5 && a < 5.9 ? 1.2 : off); r += 4 * clamp((0.24 - a) / 0.28) ** 2; /* it begins a little way out, towards the camp */ r = mix(r, (z1 + 1.95 - M[1]) / cos(a - L1 > -0.6 && a - L1 < 0.6 ? a - L1 : 0), gone(a, L1, 0.16)); r = mix(r, (z3 - 2.3 - M[1]) / cos(abs(a - L2) < 0.6 ? a - L2 : 0), gone(a, L2 + 0.06, 0.2)); return y > 107 ? mix(r, max(r, 21.4), clamp((y - 107) / 9)) : r; };
    const D = 0.012, n = Math.round((full - LAP[0][0]) / D), ra = [], ya = []; for (let i = 0; i <= n; i++) { const a = LAP[0][0] + (full - LAP[0][0]) * i / n; ra.push(far(a)); ya.push(at(a)); }
    const soft = (l, m) => { const s = [0]; for (const v of l) s.push(s.at(-1) + v); return l.map((v, i) => { const k = min(m, i, l.length - 1 - i); return (s[i + k + 1] - s[i - k]) / (2 * k + 1); }); }, rs = soft(soft(ra, 7), 7), ys = soft(ya, 4);
    const fine = rs.map((r, i) => { const a = LAP[0][0] + (full - LAP[0][0]) * i / n; return [M[0] + r * sin(a), ys[i], M[1] + r * cos(a), a]; });
    for (const [a0, a1, k] of bridges) { const i = fine.findIndex(q => q[3] >= a0), j = fine.findIndex(q => q[3] >= a1), p = fine[i], q = fine[j], px = p[0], qx = q[0], x = (px + qx) / 2 + (k ? 0.3 : 0.8), m = 40; // a bridge hangs straight: the path bends gently towards it
      for (let u = i - m; u <= j + m; u++) { const v = fine[u], t = u < i ? (u - i + m) / m : u > j ? (j + m - u) / m : 1; v[0] += (u < i ? x - px : u > j ? x - qx : x - v[0]) * t * t * (3 - 2 * t); } fine[i].bridge = k + 1; fine[j].bridge = -k - 1; }
    // the same line in steps of about a metre and a half; a step begins at every place of LAP
    const pts = [], marks = new Map(); let li = 1, run = 0; pts.push(fine[0]); marks.set(0, LAP[0]); for (let i = 1; i < fine.length; i++) { const p = fine[i - 1], q = fine[i]; run += hypot(q[0] - p[0], q[2] - p[2]); const here = li < LAP.length && q[3] >= LAP[li][0] - 1e-9; if (run > 1.5 || here || q.bridge) { if (here && run < 0.5 && !q.bridge && pts.length > 1) pts.pop(); pts.push(q); run = 0; if (here) marks.set(pts.length - 1, LAP[li++]); } }
    const width = []; { let w = WP; for (let i = 0; i < pts.length; i++) { w = marks.get(i)?.[2] ?? w; width.push(w); } } plan.way = pts.map((q, i) => [q[0], q[1], q[2], width[i], q[3]]);
    const side = i => { const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[2] - p[2]); return [-(q[2] - p[2]) / l, (q[0] - p[0]) / l]; }, xyz = q => [q[0], q[1], q[2]], N = pts.length;
    // in pieces of about eight steps: an outline, and a height that knows a little more of the path on both sides, so no piece ends in a step
    const cuts = [0]; let on = 0; const hang = new Set(); for (let i = 1; i < N; i++) { if (pts[i - 1].bridge > 0) on = 1; if (on) hang.add(i - 1); if (i === N - 1 || marks.has(i) || pts[i].bridge || i - cuts.at(-1) >= 8) cuts.push(i); if (pts[i].bridge < 0) on = 0; }
    plan.fires = []; const fire = (x, y, z) => { plan.fires.push({ x, y, z }); K.cyl(x, y + 1.5, z, 0.5, { look: 'none', h: 1.8 }); }; // a bowl of fire at every resting place, on the side of the mountain
    plan.edges = []; const edge = (l, h = 0.62) => { later({ kind: 'land', look: 'none', edge: true, ...boxOf(l, 0.7), y: max(...l.map(q => q[1])) + h, h: 1.5, sd: line(l, 0.17), top: (f => between((x, z) => f(x, z) + h, f.lo + h, f.hi + h))(high(l)) }); };
    const open = i => { const [, y, , a] = pts[i]; return y < 1.5 || a > 5.39 && a < 5.51; }, rim = (i, s = 1) => { const q = pts[i], [nx, nz] = side(i), w = (width[max(0, i - 1)] + width[i]) / 2 - 0.12; const x = q[0] + nx * s * w, z = q[2] + nz * s * w; return [x, q[1] > 44.5 && q[1] < 45.6 && hypot(x - ROOM.quarry.x, z - ROOM.quarry.z) < 23 ? 45.6 : q[1], z]; }; // beside the old quarry the wall stands on its foot, which lies a little higher than the path
    for (let c = 1; c < cuts.length; c++) {
      const i = cuts[c - 1], j = cuts[c], w = width[i], l = pts.slice(i, j + 1).map(xyz), more = pts.slice(max(0, i - 3), min(N, j + 4)).map(xyz), air = hang.has(i);
      // towards the mountain the floor goes on a bit, into the rock: no slot between path and rock to slip into
      const fills = []; for (let o = 1.3, room = max(...l.map((q, k) => hypot(q[0] - M[0], q[2] - M[1]) - R(pts[i + k][3], q[1]))); o === 1.3 || o < room + 0.6; o += 2.6) fills.push(l.map((q, k) => { const [nx, nz] = side(i + k); return [q[0] - nx * o, q[1], q[2] - nz * o]; })); const wide = line(l, w), deep = fills.map(f => line(f, w - 0.3));
      const s = later({ kind: 'land', look: 'none', ...boxOf(air ? l : [...l, ...fills.flat()], w + 0.5), y: max(...l.map(p => p[1])), h: air ? 0.5 : 1.6, sd: air ? wide : (x, z) => { let d = wide(x, z); for (const f of deep) d = min(d, f(x, z)); return d; }, top: high(more), surf: 'normal', way: true }); if (!air) { plan.ribbons.push({ pts: l, w, hi: more, inside: false, way: true }); for (const f of fills) (plan.fill ||= []).push({ pts: f, w: w - 0.3, hi: more }); }
      road.push({ walk: l.filter((_, k) => k % 2 === 0 || k === l.length - 1), s });
      for (const q of air ? [-1, 1] : [1]) { let e = []; for (let k = i; k <= j; k++) { if (!open(k)) e.push(rim(k, q)); if ((open(k) || k === j) && e.length) { if (e.length > 1) { edge(e); if (!air) plan.edges.push(e); } e = []; } } }
      const rest_ = marks.get(i)?.[3]; if (rest_) { const m = pts[Math.floor((i + (rest_ === 'canyon' ? i : j)) / 2)], q = pts[min(N - 1, j)]; const r = [m[0], m[1], m[2]]; road.pop(); road.push({ walk: [xyz(pts[i]), r], s }); rest(rest_, ...r, 1.5, atan2(q[0] - m[0], q[2] - m[2])); { const u = Math.floor((i + j) / 2), [nx, nz] = side(u), o = pts[u]; if (rest_ !== 'face' && rest_ !== 'canyon') fire(o[0] - nx * 2.2, o[1], o[2] - nz * 2.2); } road.push({ walk: [r, xyz(q)], s }); }
    }
    { const q = pts.at(-1), [nx, nz] = side(N - 1), e = [rim(N - 1), [q[0] - nx * 2.6, 126, q[2] - nz * 2.6]]; edge(e); plan.edges.push(e); for (const x of [-3, 3]) fire(x, 126, M[1] + 19.4); { const [nx, nz] = side(3); for (const u of [-3.6, 3.6]) fire(pts[3][0] + nx * u, top(pts[3][0] + nx * u, pts[3][2] + nz * u), pts[3][2] + nz * u); } } // the end of the path is closed: here you go in between the claws
    for (let i = 0; i < N; i++) if (pts[i].bridge) { const [nx, nz] = side(i), k = i - Math.sign(pts[i].bridge) * 0.35, j = Math.floor(k), u = k - j, o = [0, 1, 2].map(v => mix(pts[j][v], pts[j + 1][v], u)), e = [WP - 0.12, 8].map(w => [o[0] - nx * w, o[1], o[2] - nz * w]); edge(e); plan.edges.push(e); } // beside a bridge the floor ends at the ravine: there stands the same wall, from the path to the rock
    const canyon = plan.ribbons.filter(r => r.pts.some(q => q[2] > -25 && q[0] < -15 && q[1] > 43 && q[1] < 49.7)); plan.canyon = canyon.map(r => r.pts);
    for (const [a0, a1, k] of bridges) { const i = pts.findIndex(q => q.bridge === k + 1), j = pts.findIndex(q => q.bridge === -k - 1), p = pts[i], q = pts[j], B = { x: p[0], z0: p[2], z1: q[2], y0: p[1], y1: q[1], n: 0, miss: [], w: WP - 0.25, sag: 0, sway: 0.04, planks: [] }, f = high(pts.slice(i, j + 1).map(xyz)); void a0; void a1; B.n = Math.round(abs(B.z1 - B.z0) / 0.86); const st = (B.z1 - B.z0) / B.n;
      for (let u = 0; u < B.n; u++) { const z = B.z0 + st * (u + 0.5), s = K.box(B.x, f(B.x, z) - 0.03, z, B.w, abs(st) / 2 - 0.05, { look: 'none', h: 0.22 }); s.plank = true; B.planks.push(s.id); } plan.bridges.push(B); } // you walk on one floor just above the planks: nothing sways, nothing falls
  }
  plan.claws.push({ a: 2.42, y: 31.5, s: 1 }, { a: 5.62, y: 52, s: 1.25 }, { a: 0.5, y: 14, s: 0.9 }, { a: 3.7, y: 45, s: 1.1 });
  // for who wants to go faster: the three climbing walls on the south face skip the whole second lap
  { const t1 = [0.6, 58.2], t2 = [-2.6, 66.8], t3 = [0.8, 75.6], short = C.roads.short = [], C1 = (x, y0, y1, z) => { const s = K.box(x, y1, z - 1.7, 1.55, 1.7, { look: 'none', h: y1 - y0 + 1, climb: true, front: true }); plan.climbs.push({ x, y0, y1, z, w: 1.55 }); short.push({ climb: true, s: { s }, x, z }); return s; };
    block(-3.4, z1 - 2.4, 3.4, z1 + 2.1, 49.78, 2.4); plan.slabs.push({ x0: -3.4, z0: z1 - 2.4, x1: 3.4, z1: z1 + 2.1, y: 49.76, h: 2.4 }); short.push({ walk: [[0.6, 49.8, z1 + 1.9], [0.6, 49.8, z1 + 0.9]] });
    C1(t1[0], 49.8, t1[1], z1); block(-4.2, z1 - 3.4, 2.2, z1 - 1.2, 58.2, 2); plan.slabs.push({ x0: -4.2, z0: z1 - 3.4, x1: 2.2, z1: z1 - 1.2, y: 58.2, h: 2 }); short.push({ walk: [[t1[0], 58.2, z1 - 1.8], [t2[0], 58.2, z1 - 2]] });
    C1(t2[0], 58.2, t2[1], z2); block(-4.2, z2 - 4.4, 2.4, z2 - 1.2, 66.8, 2); /* on into the rock: no slot beside the ladder to fall into */ plan.slabs.push({ x0: -4.2, z0: z2 - 3.4, x1: 2.4, z1: z2 - 1.2, y: 66.8, h: 2 }); short.push({ walk: [[t2[0], 66.8, z2 - 1.8], [t3[0], 66.8, z2 - 2]] });
    C1(t3[0], 66.8, t3[1], z3); block(-1.2, z3 - 3.8, 5.6, z3 - 0.9, 75.58, 2); plan.slabs.push({ x0: -1.2, z0: z3 - 3.8, x1: 5.6, z1: z3 - 0.9, y: 75.56, h: 2 }); short.push({ walk: [[t3[0], 75.6, z3 - 1.8], [2.4, 75.6, z3 - 2.3]] }); }
  { const q = ROOM.nest, s = K.cyl(q.x, q.y, q.z, q.r + 0.4, { look: 'none', h: 3 }); { const e = [[0, 126, M[1] + 21.4], [0, 126, M[1] + 16]], s = ribbon(e, 2.6); road.push({ walk: e, s }); ribbon([[-4.4, 125.98, M[1] + 18.2], [4.4, 125.98, M[1] + 18.2]], 1.35); /* the threshold of the nest: no slot between the path and the claws */ } road.push({ walk: [[0, 126, M[1] + 16], [0, 126, M[1] + 12]], s }); rest('nest', 0, 126, M[1] + 12.6, 2.2, PI); const claw = []; for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * TAU, d = abs(a - TAU * Math.round(a / TAU)); if (d < 0.2) continue; const h = 3.2 + 3.4 * abs(sin(i * 1.7)); K.cyl(q.x + (q.r + 0.5) * sin(a), 126 + h, q.z + (q.r + 0.5) * cos(a), 2.05, { look: 'none', h: h + 2, wall: true }); claw.push([a, h]); } plan.nest = { ...q, claw }; }

  // the old quarry: a round of rock with the sky above it; the way in is a crack beside the canyon, behind a stone
  { const q = ROOM.quarry, a = 5.45, [px, , pz] = P(a, 46.4, 1.2), ux = (q.x - px) / hypot(q.x - px, q.z - pz), uz = (q.z - pz) / hypot(q.x - px, q.z - pz), sx = -uz, sz = ux, e = [[px, 46.4, pz], [px + ux * 2.2, 46.3, pz + uz * 2.2], [px + ux * 3.6 + sx * 1.6, 46.2, pz + uz * 3.6 + sz * 1.6], [px + ux * 7.6 + sx * 1.6, 46, pz + uz * 7.6 + sz * 1.6]], gate = line(e, 1.15), feet = plan.canyon.map(l => line(l, 1.9)); // so far you can go to the outer wall: where the picture has it
    K.cyl(q.x, q.y, q.z, q.r + 0.6, { look: 'none', h: 4 }); ribbon(e, 1.3); plan.crackUp = { pts: e, w: 1.15 }; plan.quarry = q;
    const s = later({ kind: 'land', look: 'none', x: q.x, z: q.z, hx: q.wall + 1, hz: q.wall + 1, y: 60, h: 14.4, wall: true, rim: true, sd: (x, z) => { const d = hypot(x - q.x, z - q.z); let m = max(d - q.wall, q.r - d); m = max(m, -gate(x, z, -m)); for (const f of feet) m = max(m, -f(x, z, -m)); return m; }, top: flatAt(60) }); plan.ring = s;
    plan.arch = later({ kind: 'land', look: 'none', x: q.x, z: q.z, hx: q.wall + 3, hz: q.wall + 3, y: 60, h: 8.4, wall: true, rim: true, sd: (x, z) => { const d = hypot(x - q.x, z - q.z); return max(d - q.wall, q.r - d, -plan.ring.sd(x, z)); }, top: flatAt(60) }); // the rock goes on above the canyon and above the way in: you fall ONTO it, not through it, and walk under it
    C.roads.nian = [{ walk: [[px, 46.4, pz], ...e.slice(1), [q.x - ux * 9, 46, q.z - uz * 9]] }]; plan.rests.push({ key: 'quarry', x: q.x - ux * 12.5, y: 46, z: q.z - uz * 12.5, yaw: atan2(ux, uz) });
    for (let i = 0; i < 11; i++) { const b = i * 0.62 + 0.4, r = 12.8 + 1.4 * sin(i * 3.1); if (hypot(q.x + r * sin(b) - (q.x - ux * 14), q.z + r * cos(b) - (q.z - uz * 14)) < 6) continue; const x = q.x + r * sin(b), z = q.z + r * cos(b); plan.bones.push({ x, y: 46, z, yaw: b * 2.3, s: 0.9 + 0.35 * abs(sin(i * 5)) }); K.cyl(x, 49, z, 0.5, { look: 'none', h: 3 }); } }
  // the rock itself, as far out as the picture has it at every height (peak_face.js): it keeps the lens out, and who falls slides down along it. No tops to
  // stand on: only what you see (a path, a stone, a ledge) holds you. face: its outline changes with the height, so sd() also wants to know how high (sim.js)
  const face = later({ kind: 'land', look: 'none', face: true, wall: true, rim: true, x: M[0], z: M[1], hx: 47, hz: 47, y: 125.9, h: 125.4, sd: (x, z, y) => { let d = rockAt(x, z, y); if (d > 1) return d; if (y < 7) return max(d, -split(x, z)); if (z > M[1] + 8) for (const q of plan.climbs) if (abs(x - q.x) < q.w + 0.9 && y > q.y0 - 1 && y < q.y1 + 2) d = max(d, z - q.z + 0.6); return d; }, top: flatAt(125.9) }), split = line(WAYS.crack.p, WAYS.crack.w); // open: the crack to the caves; and where you climb, the climbing wall is the front
  block(2.4, 6, 3.5, 7.45, 73.6, 9); // the rock right of the third climbing wall
  const foot = later({ kind: 'land', look: 'none', face: true, wall: true, x: ROOM.quarry.x, z: ROOM.quarry.z, hx: ROOM.quarry.wall + 2, hz: ROOM.quarry.wall + 2, y: 45.6, h: 46.2, top: flatAt(45.6), sd: (x, z, y) => { // what the old quarry stands on: a cone that hangs on the mountain, and under it a leg down to the grass (`base` in rockface(), art/sky/peak.py). It had no body: you walked into the stone
    if (y < 12.8) return hypot(x - ROOM.quarry.x, z - ROOM.quarry.z) - 18.6 + (46 - y) * 0.3; const low = max(0, 45.6 - y); let d = hypot(x - ROOM.quarry.x, z - ROOM.quarry.z) - ROOM.quarry.wall + 0.15 - min(1, low * 0.4) + low * 0.28; if (d < 1) for (const t of plan.teeth) if (y > t.y - 1.9 && y < t.y + 5) d = max(d, t.r + 0.7 - hypot(x - t.x, z - t.z)); return d; } });

  // ---------------------------------------------------------- DOWN
  road = down; const way = (k, o = {}, p = WAYS[k].p) => ribbon(p, WAYS[k].w + 0.35, { inside: true, h: 2.4, hidden: true, ...o }), go = (...pts) => road.push({ walk: pts }), floor = (k, r = ROOM[k].r + 0.6, h = 3) => K.cyl(ROOM[k].x, ROOM[k].y, ROOM[k].z, r, { look: 'none', h }), H = ROOM;
  way('crack'); floor('hall_a', undefined, 10); floor('hall_b', undefined, 6); /* down to under the pit between them, or you walk on from the pit into the rock under the floor */ K.cyl(-9.1, -9.02, -3, 1.35, { look: 'none', h: 6 }); /* the corner of the pit, where the picture has rock */ way('down_a'); floor('heart'); way('descent'); way('stairs'); floor('holle'); way('den'); floor('krakel'); way('slide_0', {}, [[-41, -19, -30], [-41, -19.3, -26.4]]); /* its round end stops where the slide begins, or you walk on air above it */ floor('bowl');
  block(MX - 0.6, MZ - 0.6, MX + 2 * H.maze.hx + 0.6, MZ + 2 * H.maze.hz + 0.6, H.maze.y, 3);
  go([0, 0, 50], [16, 0, 42], [36, 0, 30], [44, 0, 19], ...WAYS.crack.p.slice(1), [19, -5, 0.5]); rest('spleet', 17.5, -5, -0.5, 1.8, -2); go([17.5, -5, -0.5], [4, -5, -4.4], [0.2, -5, -4.6]);
  { const l = [[-2.7, -5.7, -3.6, 1.05], [-5.6, -6.9, -6.2, 1.05]]; for (const [x, y, z, r] of l) tooth(x, y, z, r, { h: 12 }); const s = K.cyl(-8.8, -8.6, -5.6, 1.4, { look: 'none', h: 5 }); road.push({ jump: true, s: { s } }); }
  go([-8.8, -8.6, -5.6], [-13, -9, -7]); rest('kristal', -15, -9, -7.5, 1.8, -2.4); go([-15, -9, -7.5], [-18.6, -9, -14.6], ...WAYS.down_a.p, [-8, -12, -31]); rest('hart', -6.5, -12, -32, 2.2, PI); go([-6.5, -12, -32], [-12, -12, -37], ...WAYS.descent.p, [...[cell(...IN)[0], -19, cell(...IN)[1]]]); rest('tempel', cell(...IN)[0], -19, cell(...IN)[1], 1.8, -PI / 2);
  const mz = plan.maze = labyrinth(); for (const q of mz.walls) K.box(q.x, H.maze.y + 5.4, q.z, q.hx, q.hz, { look: 'none', h: 5.6, wall: true }); const cells = l => l.map(([i, j]) => { const [x, z] = cell(i, j); return [x, -19, z]; });
  go(...cells(mz.toDen), [-53, -19, -72], [-53, -20, -77], [-53, -20, -80]); rest('krakel', -53, -20, -79.5, 2, PI); go([-53, -20, -79.5], [-53, -20, -76], ...cells(mz.toSlide), [-41, -19.2, -28]); rest('water', -41, -19.2, -27.4, 1.5, 0);
  for (const k of ['slide_a', 'slide_b']) { const [a, b] = WAYS[k].p, dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz), x = abs(dx) > 1; const s = K.ramp((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, x ? l / 2 : WAYS[k].w + 0.4, x ? WAYS[k].w + 0.4 : l / 2, a[1], b[1], { look: 'none', surf: 'slide', h: 2 }); Object.assign(s, { lhx: WAYS[k].w + 0.4, lhz: l / 2, ux: dx / l, uz: dz / l }); road.push({ slide: [a, b], s: { s } }); if (k === 'slide_a') { go([-41, -33, 6], [-40, -33, 9]); rest('kom', -41, -33, 9, 1.8, PI / 2); go([-41, -33, 9], [-37, -33, 9]); } }
  plan.fins = [[-42.1, -21.5, -14], [-39.9, -24.6, -6.6], [-41.9, -28.4, -1]].concat([[-29.6, -36.4, 8], [-22.6, -39.8, 10]]).map(([x, , z], i) => { const [a, b] = WAYS[i < 3 ? 'slide_a' : 'slide_b'].p, u = i < 3 ? (z - a[2]) / (b[2] - a[2]) : (x - a[0]) / (b[0] - a[0]), y = mix(a[1], b[1], u); K.cyl(x, y + 1.6, z, 0.55, { look: 'none', h: 3 }); return [x, y, z]; });
  plan.drops = [mz.toDen[3], mz.toDen[6], mz.toSlide[11], mz.toSlide[9]].map(([i, j], k) => { const [x, z] = cell(i, j), s = K.cyl(x, -19 + 0.7, z, 1.5, { look: 'none', h: 0.7 }); K.dropper(s, { P: 5.4 + k * 0.5, ph: k * 1.7, floor: -19, high: 7.6 }); return { i: s.id, x, z }; });
  const L = H.lake; plan.water = { y: -44.55, x: L.x, z: L.z, r: L.r }; const shore = K.cyl(-11.6, -44, 8.6, 4.6, { look: 'none', h: 3 }); plan.shore = { x: -11.6, y: -44, z: 8.6, r: 4.6 }; road.push({ walk: [[-14, -44, 9], [-10.5, -44, 8.6]], s: shore }); rest('oever', -11, -44, 8.6, 2, PI / 2);
  { const st = [[-4.3, 6], [-0.4, 8.3], [3.1, 5.6], [7, 7.6], [9.6, 11.2], [13, 8.4]]; for (const [x, z] of st) tooth(x, -44.05, z, 1.2, { h: 0.7, crumble: { hold: 0.95, back: 2.4 }, wet: true }); }
  plan.isle = { x: 24.5, y: -44, z: 8, r: 9 }; { const s = K.cyl(24.5, -44, 8, 9, { look: 'none', h: 3 }); road.push({ jump: true, s: { s } }); rest('eiland', 18.4, -44, 8.6, 1.8, PI / 2); }
  plan.rubble = [[-5.9, -12.6, -7.7, 1.9], [-3.1, -12.65, -7.2, 1.8], [-6, -12.62, -5, 1.9], [-3.2, -12.58, -4.6, 1.9], [-5.3, -12.66, -2.5, 1.8], [-2.8, -12.6, -2.3, 1.7]]; // the floor of the pit between the halls: fallen stones, as high as you stand there
  // the three storeys of rock
  const out = (y, off) => { const low = RAD(y) * 0.89 - 9 * tall(y, 15, 15) - 6.5 * tall(y, 86, 11) + off; return (x, z, least = Infinity) => { const dx = x - M[0], dz = z - M[1], d = hypot(dx, dz); return d > 56 ? 45 - d : low - d > least ? Infinity : R(atan2(dx, dz), y) + off - d; }; }, outside = out(1.4, -0.7), outside1 = out(1.4, -1.7), outside2 = out(6, -2.2), /* a bit behind the face: what stands out would be a ledge nobody sees */ W = k => line(WAYS[k].p, WAYS[k].w), O = k => round(H[k].x, H[k].z, H[k].r), part = (k, a, b) => line(WAYS[k].p.slice(a, b), WAYS[k].w), all = l => (x, z) => { let d = 1e9; for (let i = 0; i < l.length; i++) d = min(d, l[i](x, z, d)); return d; };
  const slideA = line([[-41, 0, -26], [-41, 0, 5]], WAYS.slide_a.w), slideB = line([[-37, 0, 9], [-14, 0, 9]], WAYS.slide_b.w), dig = {
    A2: { y: 6, h: 4.8, box: [-50, 50, -62, 38], u: all([(x, z) => (hypot(x - 36, z - 13.6) < 9 ? outside1(x, z) : outside2(x, z)), W('crack')]) } /* beside the cave mouth as wide as the storey below it: no step at 1.4 to stand on, inside the rock */,
    A: { y: 1.4, h: 14.4, box: [-50, 50, -62, 38], u: all([outside1, W('crack'), O('hall_a'), W('gap'), O('hall_b'), W('down_a'), O('heart'), W('descent'), W('stairs')]) },
    B: { y: -12.6, h: 16, box: [-78, 24, -116, 8], u: all([W('descent'), rect(H.maze.x, H.maze.z, H.maze.hx, H.maze.hz), W('den'), O('krakel'), W('slide_0'), slideA, W('stairs'), O('holle')]) },
    AB: { y: -7.6, h: 5.4, box: [-78, 24, -116, 8], u: all([(x, z) => 0.6 - outside1(x, z), O('heart'), W('descent'), W('stairs'), rect(H.maze.x, H.maze.z, H.maze.hx, H.maze.hz), W('den'), O('krakel'), W('slide_0'), slideA, O('holle')]) } /* A ends where the mountain ends; from there to the end of the caves there was nothing between the lawn (down to -8) and B: you jumped over the wall of the stairs onto a black floor */,
    C: { y: -26.8, h: 30, box: [-52, 58, -30, 46], u: all([slideA, O('bowl'), slideB, O('lake')]) } };
  C.rock = {}; for (const k in dig) { const { y, h, box: [x0, x1, z0, z1], u } = dig[k]; C.rock[k] = later({ kind: 'land', look: 'none', wall: true, name: 'high', storey: k, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y, h, sd: (x, z) => -u(x, z), top: flatAt(y), even: k === 'B' || k === 'C' /* only distances to lines, circles and a rectangle: combat/profile_ground.js */ }); }
  C.door = later({ kind: 'box', look: 'none', wall: true, name: 'door', x: 0, z: -51.5, hx: 3.6, hz: 0.6, y: -2, h: 11 });
  // the way into the caves is easy to find: a path from the camp, lamps along it, and a bowl of fire on either side of the opening
  { const [p, q] = WAYS.crack.p, l = hypot(p[0] - q[0], p[2] - q[2]), ox = (p[0] - q[0]) / l, oz = (p[2] - q[2]) / l; plan.mouth = { x: q[0], y: 0, z: q[2], ox, oz, out: 5 };
    for (const side of [-3.1, 3.1]) { let x = q[0] + oz * side - ox * 3, z = q[2] - ox * side - oz * 3; while (rockAt(x, z, 1) < 1.5) { x += ox * 0.1; z += oz * 0.1; } const y = top(x, z); plan.fires.push({ x, y, z }); K.cyl(x, y + 1.5, z, 0.5, { look: 'none', h: 1.8 }); }
    K.path(2.1, [3, 44], [15, 41], [28, 35], [39, 27], [44, 20.4], [38, 15.2]); post(17.5, 42.6, -0.4); post(40.6, 28.6, -0.8); }
  empressWay(C, K, { top, post }); // the third road, along the west foot to the empress: places/peak_way.js

  // where am I
  const IN_ = [['heart', O('heart'), -12], ['hall_a', O('hall_a'), -5], ['hall_b', O('hall_b'), -9], ['holle', O('holle'), -24], ['krakel', O('krakel'), -20], ['maze', rect(H.maze.x, H.maze.z, H.maze.hx, H.maze.hz), -19], ['bowl', O('bowl'), -33], ['lake', O('lake'), -44], ['gap', W('gap'), -7], ['down_a', W('down_a'), -10.5], ['descent', W('descent'), -15.5], ['stairs', W('stairs'), -18], ['den', W('den'), -19.5], ['slide_a', slideA, -26], ['slide_b', slideB, -38], ['crack', W('crack'), -2.5]];
  C.inside = (x, y, z) => { if (y > 6 || C.off || x > 52 && y > -1.2 || overGulf(x, z)) return ''; if (y > -1.2 && outside(x, z) < 1.4) return ''; let b = '', bd = 1e9; for (const [k, f, fy] of IN_) { const d = max(0, f(x, z)) + max(0, abs(y - fy) - (k === 'lake' || k === 'heart' ? 9 : 7)); if (d < bd - 0.01) { bd = d; b = k; } } return bd < 4 ? b : y < -3 ? b : ''; };

  // ---------------------------------------------------------- the giants: x, y, z = where it stands; stand = where you stand; r = the round. See gi/SHARED.md
  const old = {}, lair = (id, x, y, z, yaw, stand, r, name, first) => C.guards.push({ id, giant: true, x, y, z, yaw, stand, r, name, team: [[id, GIANT[id].level]], first });
  { const q = ROOM.quarry, ux = (q.x - P(5.45, 46)[0]) / 21.6, uz = (q.z - P(5.45, 46)[2]) / 21.6, l = hypot(ux, uz), X = ux / l, Z = uz / l;
    old.X = X; old.Z = Z; lair('nian', PIT.x, PIT.y, PIT.z + 5, PI, { x: PIT.x, y: PIT.y, z: PIT.z - 7, yaw: 0 }, PIT.r, ['The Old Nian', '老年兽'], { from: 'smoke', light: 'ember' }); // in the open since 2027, south of her lake; his old quarry on the mountain is a place to rest and to look for things
    lair('krakel', H.krakel.x, H.krakel.y, H.krakel.z - 5, 0, { x: H.krakel.x, y: H.krakel.y, z: H.krakel.z + 7.5, yaw: PI }, H.krakel.r, ['Krakel', '瓦蜈蚣'], { from: 'ceiling', light: 'cold' });
    lair('diepbek', 37, -44.6, 8, -PI / 2, { x: 21, y: -44, z: 8, yaw: PI / 2 }, 16, ['Diepbek', '渊灯兽'], { from: 'water', light: 'lure' });
    lair('donderwiek', M[0], 126, M[1] - 6, 0, { x: M[0], y: 126, z: M[1] + 6.5, yaw: PI }, H.nest.r, ['Donderwiek', '雷鹏'], { from: 'sky', light: 'storm' });
    lair('holle', H.holle.x, H.holle.y, H.holle.z - 6, 0, { x: H.holle.x, y: H.holle.y, z: H.holle.z + 7, yaw: PI }, H.holle.r, ['The Hollow Emperor', '空甲龙'], { from: 'still', light: 'moon' }); }
  // THE EMPRESS: a round floor of old stone that hangs over the edge behind the mountain. wild: she is none of the five (echo/peak.js, echo/peak_terrace.js)
  { const { x, z, r } = TERRACE, edge = (a, n, h) => K.cyl(x + n * sin(a), h, z + n * cos(a), 1.35, { look: 'none', h: h + 1 }); K.cyl(x, 0, z, r, { look: 'none', h: 2.6 });
    for (let i = 0; i < TERRACE.shells.length; i++) { const a = TERRACE.shells[i]; edge(a, r - .5, 1.5 + .5 * sin(i * 2.3)); }
    C.guards.push({ id: 'empress', giant: true, wild: true, x, y: 0, z, yaw: PI / 2, stand: { x: x + 8.4, y: 0, z, yaw: -PI / 2 }, r, name: ['Empress Ithrassa', '千足女皇'], team: [['empress', GIANT.empress.level]], notice: 8.5 }); }
  // WARLORD ASHYOKE: the Slag Yard (echo/peak_yard.js)
  { const { x, z, r } = YARD, yard = (q, slag) => { K.cyl(q.x, 0, q.z, q.r, { look: 'none', h: 2.6 }); for (const [a, i] of slag) { /* the angle in the world */ const h = 1.7 + .5 * sin(i * 2.7); K.cyl(q.x + (q.r - .5) * sin(a), h, q.z + (q.r - .5) * cos(a), 1.35, { look: 'none', h: h + 1 }); } }; yard({ ...outAt(FORE), r: FORE.r }, OLDSLAG.map(([a, i]) => [a + PI, i])); yard(YARD, YARD.slag.map((a, i) => [a, i]));
    C.guards.push({ id: 'ashyoke', giant: true, wild: true, x, y: 0, z, yaw: -PI / 2, stand: { x: x - 8.4, y: 0, z, yaw: PI / 2 }, r, back: outAt(BACK) /* too strong: you stand behind the last gate */, name: ['牛肉面', '牛肉面'], team: [['ashyoke', GIANT.ashyoke.level]], notice: 8.5 }); }
  // ---------------------------------------------------------- off the road: springs that throw you up to a shelf, ten small cats, two chests. Only the places; echo/finds.js makes what stands there
  plan.pads = []; plan.shelves = []; C.cats = []; C.treasures = []; C.roads.pads = []; const qx = ROOM.quarry.x, qz = ROOM.quarry.z, vx = old.X, vz = old.Z;
  const spring = (x, y, z, sx, sy, sz, v, inn, r = 1.5) => { const s = K.cyl(x, y + 0.55, z, 1.05, { look: 'none', h: 0.7, bounce: v }), q = K.cyl(sx, sy, sz, r, { look: 'none', h: sy - y + 0.4 }); plan.pads.push({ x, y: y + 0.55, z, r: 1.05, inn }); plan.shelves.push({ x: sx, y: sy, z: sz, r, h: sy - y + 0.4, inn }); C.roads.pads.push({ from: [x, y + 0.55, z], to: [sx, sy, sz], s, q }); };
  spring(-31, top(-31, 44), 44, -34.4, top(-31, 44) + 4.4, 46.4, 13.5, false, 1.8); spring(qx - vz * 9.6, 46, qz + vx * 9.6, qx - vz * 13.4, 50.6, qz + vx * 13.4, 14, false); spring(-24, -9, -2.4, -27.2, -4.9, -4.6, 13, true); spring(12.2, -12, -29, 13.6, -8.1, -32.6, 15, true);
  for (let i = 0; i < 3; i++) { const z = -4 - i * 3.3, s = K.cyl(24.6 + (i % 2 ? 1.6 : -1.2), -44.05, z, 1.15, { look: 'none', h: 0.7, crumble: { hold: 0.85, back: 2.4 } }); plan.teeth.push({ i: s.id, x: s.cx, y: -44.05, z, r: 1.15, live: true, wet: true }); } { const s = K.cyl(24, -44, -15, 2.4, { look: 'none', h: 3 }); void s; plan.shelves.push({ x: 24, y: -44, z: -15, r: 2.4, h: 3, inn: true }); }
  const cat = (x, y, z, yaw = 0) => C.cats.push({ id: 'k_peak' + (C.cats.length + 1), area: 'peak', x, y, z, yaw }), S0 = plan.shelves, mzc = (i, j) => [cell(i, j)[0], -19, cell(i, j)[1]];
  cat(10.5, top(10.5, 57), 57, -2); cat(S0[0].x, S0[0].y, S0[0].z, 2.4); cat(50, top(50, -8), -8, 1.4); cat(-3.6, 66.8, C.top3 + 1.1, 0.4); cat(18.6, -5, -10.8, -0.8); cat(S0[2].x, S0[2].y, S0[2].z, 1.4); cat(qx + vx * 14.4, 46, qz + vz * 14.4, atan2(-vx, -vz)); cat(...mzc(4, 0), 0); cat(25.4, -44, 15.6, PI); cat(3.4, 126, M[1] - 15, 0);
  C.treasures.push({ id: 't_peak1', area: 'peak', x: S0[1].x, y: S0[1].y, z: S0[1].z, yaw: atan2(vz, -vx) }, { id: 't_peak2', area: 'peak', x: 24, y: -44, z: -15.4, yaw: 0 });
  plan.rests.push({ key: 'nian', x: PIT.door[0], y: eastTop(...PIT.door), z: PIT.door[1], yaw: 0 }); const Q = plan.rests.find(q => q.key === 'quarry'), side = (x, y, z, yaw = 0) => ({ x, y, z, yaw });
  plan.lifts = { camp: side(-6.5, top(-6.5, 49), 49, 1.2), nian: side(PIT.door[0] + 3.4, eastTop(PIT.door[0] + 3.4, PIT.door[1]), PIT.door[1], 0), krakel: side(-48.6, -20, -78.6, PI), diepbek: side(-14.2, -44, 6, PI / 2), donderwiek: side(5.6, 126, M[1] + 13.4, PI), holle: side(10.4, -12, -25.4, PI) };

  // ---------------------------------------------------------- who lives here (moon: level 17-20, crown: 21-25), and what lies about
  const onWay = a => { let b = plan.way[0]; for (const q of plan.way) if (abs(q[4] - a) < abs(b[4] - a)) b = q; return [b[0], b[1], b[2]]; };
  const cnt = {}, id = (k, a) => { cnt[k + a] = (cnt[k + a] || 0) + 1; return 'pk_' + k + a + cnt[k + a]; }, home = (kind, area, x, y, z, r = 2.2, slots = 1) => C.homes.push({ id: id('', area), area, x, y, z, r, slots, kind }), KIND = { c: 'crystal', d: 'dumpling', x: 'chest' }, find = (k, x, y, z) => { const n = id('f_', 'peak'); if (k !== '-') C.finds.push({ id: n, area: 'camp', kind: KIND[k], x, y, z }); } /* '-': a number that is used no more */;
  // the strong ones live round the back; on the open ground in front, where everybody arrives, small ones to learn on (area 'meadow': level 2 to 4, almost all of them only fight back)
  for (const [x, z] of [[-18, -55], [16, -62], [46, -20], [-41, -35], [30, -50]]) home('grass', 'moon', x, top(x, z), z, 3, 2);
  for (const [x, z, n] of [[-9.5, 55, 2], [22, 33, 1] /* (11, 58) stays free, 16 by 16 m, for the training camp */, [-26, 37, 2] /* (-24, 56) stays free, 8 m round, for the small park */, [26, 48, 2], [37, 35, 2], [-38, 37, 1], [37, 21, 2]]) home('grass', 'meadow', x, top(x, z), z, 3, n);
  C.homes.find(h => h.id === 'pk_meadow6').fierce = true; C.homes.find(h => h.id === 'pk_meadow5').fierce = false; // the first does come at you, once you have learned to fight; at the second nobody does (rules/mood.js): so one or two red ones at a time
  for (const [a, y] of [[2.68, 25.8], [3.78, 36], [L2 + 3.11, 86.4]]) { const q = onWay(a); home('ledge', y > 60 ? 'crown' : 'moon', q[0], q[1], q[2], 1, 1); }
  for (const [k, x, z, n] of [['hall_a', 9, -10, 2], ['hall_a', 6, 3, 1], ['hall_b', -22, -12, 2], ['heart', 8, -40, 1]]) home('ledge', 'moon', x, ROOM[k].y, z, 2.4, n);
  for (const [i, j] of [[0, 0], [1, 5], [1, 2], [3, 3]]) { const [x, z] = cell(i, j); home('ledge', 'crown', x, -19, z, 1.6, 1); } home('ledge', 'crown', -42, -33, 10, 1.4, 1);
  for (const [k, x, y, z] of [['-', 40, 0.1, 6], ['c', 4.6, -5, 4.4], ['-', -26, -9, -8], ['x', 13.6, -8.1, -32.6], ['c', ...(q => [q[0], -19, q[1]])(cell(0, 6))], ['-', ...(q => [q[0], -19, q[1]])(cell(6, 6))], ['x', ...(q => [q[0], -19, q[1]])(cell(0, 1))], ['c', -45, -33, 7], ['x', 30, -44, 12.6], ['-', ...onWay(2.3)], ['c', ...onWay(4.6)], ['-', -3.4, 58.2, C.top3 + 4.6], ['-', ...onWay(L2 + 0.6)], ['x', -9, 126, M[1] - 6], ['c', Q.x + 1, 46, Q.z + 7]]) find(k, x, y + 0.05, z);

  // MONSTERS: more of them at the foot, on the path, and in the halls between the giants; never at a resting place, a spring or a lair
  for (const [area, x, z, n] of [['meadow', -14, 37, 2], ['meadow', -37, 47, 2], ['meadow', 38, 47, 2], ['meadow', 24, 62, 1], ['grove', -26, 24, 2], ['grove', -47, 27, 3], ['grove', -37, 15, 2], ['ember', 51, 1, 3], ['crags', -48, 17, 3], ['crags', -27, -51, 2], ['crags', 43, -38, 2], ['moon', -21, -65, 3], ['moon', -5, -55, 2]]) home('grass', area, x, top(x, z), z, 2.8, n);
  for (const [area, a, n] of [['ember', .75, 1], ['ember', 2.15, 1], ['crags', 3.2, 2], ['crags', 4.25, 1], ['crags', L1 + 1.2, 1], ['moon', L1 + 2.9, 2], ['moon', L1 + 4.2, 1], ['moon', L1 + 5.4, 1], ['moon', L2 + 2.5, 1], ['crown', L2 + 4.1, 2], ['crown', L2 + 5.1, 1], ['crown', L3 + .8, 1], ['crown', L3 + 2.2, 1]]) { const q = onWay(a); home('ledge', area, q[0], q[1], q[2], 1, n); }
  for (const [area, x, y, z, n] of [['crags', 21, -5, 3, 2], ['crags', -14, -9, 0, 2], ['moon', 1, -12, -21, 1], ['moon', -14, -12, -33, 2], ['moon', -7, -12, -46, 1], ['crown', -34, -19, -37, 1], ['crown', -52, -19, -70, 1], ['crown', -34, -19, -60, 1], ['crown', -53, -19, -36, 1]]) home('ledge', area, x, y, z, 1.8, n);
  for (const [area, x, z, n] of EASTHOMES) home('grass', area, x, eastTop(x, z), z, 2.6, n); // the new country: always last, so that nobody gets another number
  for (const [kind, id, x, z, yaw, hue, level] of EASTLAID) lay(K, C, kind, { id, x, z, y: eastTop(x, z), yaw, hue, level });
  for (const k of [8, 9, 10, 11]) C.homes.find(h => h.id === 'pk_meadow' + k).fierce = false; // more to learn on, not more that come at you
  hornedGate(C, K); // THE HORNED GATE: the way into Ashyoke's yard, and who guards it (places/peak_gate.js)
  cowRoad(C, K); // THE LONG ROAD, behind it
  layFoes(C, 'peak', eastTop); // ONLY TO FIGHT
  for (const h of C.homes) h.busy = 1; // never empty, and always back (echo/rules/wilds.js)
  C.areas = [{ key: 'camp', x: 0, y: 0, z: 52, r: 16, mood: 'haunted' }, { key: 'peak', x: M[0], y: 60, z: M[1], r: 45, mood: 'storm' }, { key: 'under', x: 0, y: -20, z: -300, r: 1, mood: 'cave' }, { key: 'east', x: 160, y: 0, z: -12, r: 90, mood: 'daybreak', tune: 'meadow' }, { key: 'e_fog', x: 180, y: 0, z: 42, r: 24, mood: 'hollow', tune: 'moon' }, { key: 'king', x: 336, y: 0, z: 0, r: 80, mood: 'daybreak' }, { key: 'ember', x: 430, y: 0, z: 16.4 /* solid ground, where the cinder road begins: the light leads there */, r: 90, mood: 'storm' }];
  { const own = (x, z) => C.areaAt(x, z)?.key; C.toneAt = (x, z) => (x > 276 ? 'king' : x > 50 && C.lawn(x, z) > -3 ? eastTone(x, z) : own(x, z)); }
  plan.lifts.king = side(293, kingTop(293, 10), 10, PI / 2); plan.lifts.yoke = side(564.6, 0, 26, 0); // at the market of the Horned Kingdom, and before its lord's yard: back in a moment, once you have walked there (echo/peak.js)
  { const q = EASTSHORT.lift; plan.lifts.ridge = { x: q.x, y: eastTop(q.x, q.z), z: q.z, yaw: q.yaw }; }
  for (const [key, x, z, yaw] of EASTRESTS) { K.checkpoint({ x, y: eastTop(x, z), z, hx: 1.6, hz: 1.6 }); const c = C.checkpoints.pop(); c.fx = sin(yaw); c.fz = cos(yaw); c.key = key; cps.east.push(c); }
  for (const [key, x, z, yaw] of KINGRESTS) { K.checkpoint({ x, y: kingTop(x, z), z, hx: 1.6, hz: 1.6 }); const c = C.checkpoints.pop(); c.fx = sin(yaw); c.fz = cos(yaw); c.key = key; cps.east.push(c); }
  C.edition = 2; C.moved = MOVED_TO; C.stays = (x, y, z) => !wentAlong(x, z); // old saves: places/big.js
  C.under = 0; C.areaAt = (x, z) => (C.under ? C.areas[2] : overGulf(x, z) ? C.areas[6] : inKing(x, z) ? C.areas[5] : x > 60 ? C.areas[!C.fogOpen && inFog(x, z) ? 4 : 3] : z > 36 ? C.areas[0] : C.areas[1]);
  // things to discover (docs/echo-isles/DISCOVER.md): at the foot of the mountain and at three resting places of the path up; the yard and the terrace stay as they are
  lay(K, C, 'park', { id: 'pk_park', x: -24, y: .3, z: 56, yaw: 1.29, hue: 'basalt' }); // the stone tables
  lay(K, C, 'nest', { id: 'pk_nest', x: -13, y: 0, z: 66.5, yaw: 1.5 }); lay(K, C, 'spring', { id: 'pk_spring', x: 26, y: 0, z: -59.5, yaw: -.42, size: .8, hue: 'basalt' }); lay(K, C, 'flock', { id: 'pk_birds', x: 14, y: 0, z: 66, size: .8 });
  lay(K, C, 'bench', { id: 'pk_bench', x: 36.65, y: 14.68, z: 1.67, yaw: 1.5, size: .9 }); lay(K, C, 'harp', { id: 'pk_harp', x: 23.87, y: 57.2, z: -23.77, yaw: -2.67, size: .9, hue: 'basalt' }); lay(K, C, 'bench', { id: 'pk_bench2', x: -2.5, y: 111.7, z: -28.4, yaw: 3.13, size: .9 });
  C.checkpoints.length = 0; C.checkpoints.push(...cps.up); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 200, zones: [] }); C.zones = C.areas; C.zoneAt = () => 0; C.cps = cps; C.road = 'up';
  C.cow.sealed(); hideFood(C, 'peak'); // FOOD
  C.late = () => { if (C.late.done) return; C.late.done = true; for (const q of wait) { const { s, ...o } = q; void s; q.s = C.more(o); if (o.storey) q.s.storey = o.storey; } C.walls = { rock: [face.s, foot.s], ring: plan.ring.s, arch: plan.arch.s, A: C.rock.A.s, A2: C.rock.A2.s, AB: C.rock.AB.s, B: C.rock.B.s, C: C.rock.C.s, door: C.door.s, maze: C.solids.filter(s => s.wall && s.kind === 'box' && s.y < -10 && s.name !== 'door'), claws: C.solids.filter(s => s.wall && s.kind === 'cyl'), pit: C.solids.filter(s => s.kind === 'cyl' && s.y < -4 && s.y > -10 && s.h >= 5 && s.x > -40) /* the pillars and the halls beside the pit: the lens down there stays before them */ }; for (const s of C.walls.pit) s.rim = true; };

  // ---------------------------------------------------------- no net: from every edge you fall as far as there is air, land on your feet and walk on. Only the black lake and the clouds under the turtle put you back
  C.wet = () => true; C.level = () => LAKE + 3.8; C.hints = [{ show: 'wall', x: 0.6, y: 49.8, z: M[1] + R(0, 52) + 2, r: 3.4, times: 2 }];
  C.settle = p => { let b = 0, bd = 1e9; C.checkpoints.forEach((k, i) => { const d = hypot(k.x - p.x, (k.y - p.y) * 1.5, k.z - p.z); if (d < bd) { bd = d; b = i; } }); p.cp = b; }; // where you come back: the nearest resting place of this road (after a lift, or when you come back to the game)
  // Past the edge of the turtle there is only air: the storeys of rock lie further out than the lawn, and you do not land on what nobody sees
  const none = [], all_ = C.near; C.off = null; C.near = (x, z) => (C.off ? none : all_(x, z));
  C.tend = p => {
    C.cow.air(p);
    if (C.king.hot(p) && !(p.dead > 0)) { p.dead = 0.6; p.ground = null; p.vx = p.vz = 0; } // the river of lava in the kingdom: the same
    if (C.cow.gulf(p) && !(p.dead > 0)) { p.dead = 0.6; p.ground = null; p.vx = p.vz = 0; C.cow.fall(p); } // the lava of the long road: back to where you last stood
    if (C.off) { if (p.y > C.off.y + 1.5 || p.y > -0.5) C.off = null; else C.off.y = min(C.off.y, p.y); } else if (!p.ground && p.y < -1.2 && p.y > -10 && C.lawn(p.x, p.z) > 0.2 && !overGulf(p.x, p.z)) C.off = { y: p.y };
    const r = p.x > 56 && p.y > -1 ? 'east' : p.y < 6 && C.inside(p.x, p.y, p.z) ? 'down' : 'up'; if (r === 'east' && r === C.road && p.ground) C.settle(p); /* there no order: always the nearest */ if (r !== C.road && p.ground) { C.road = r; const list = C.cps[r]; C.checkpoints.length = 0; C.checkpoints.push(...list); C.settle(p); p.fallsHere = 0; }
  };
  return C;
}
