// WOLKENTUIN, Bellwater as a country: only numbers. places/bellwater.js builds the ground from them, echo/bellwater/ paints it and
// docs/world/bellwater-map.mjs draws the map. x east, z south (the wharf), y up, metres.
// Two storeys: the low country in the south (pastures, lakes, bay) and the high country in the north, with a cliff of 8 m between them. Ridges close
// the straight lines, so the shortest way between two main places is still a real walk. What shortens it opens from the far side.
// The wharf stays exactly where it was; every other old piece moves as a whole, with everything on it (MOVED), and keeps its ids.
export const SIZE = 3, MIDDLE = { x: 0, z: -108 };
export const UP = 8, FIELDS = [5, 10], VILLAGE = 15, GORGE = 20, MOOR = 26, EYRIE = 31, RIDGE = 8; // heights; a ridge stands so much above its ground
// old middle -> new middle. go() takes an old spot of that piece along
export const MOVED = { croaker: [[-37, 1.5], 20, [-190, -58]], plough: [[43.5, 8.6], 20, [185, -118]], bells: [[-22, -27], 30, [-80, -215]], eyrie: [[36, -34], 20, [50, -228]], spire: [[30, 92], 62, [190, 18.5]], beds: [[52, 36], 13, [-70, -118]] };
export const go = (k, x, z) => { const [a, , b] = MOVED[k]; return [x + b[0] - a[0], z + b[1] - a[1]]; };
const row = (x0, x1, z, r, step) => { const l = []; for (let x = x0; x <= x1; x += step) l.push([x, z, r]); return l; };
// High ground: [y, thickness, [x, z, r] ...]. Its edge stays 13 m or more inside the hedge: who jumps off lands before it, not over it (tests/sky/big/meadows.test.mjs)
export const HIGHLAND = {
  field1: [FIELDS[0], 8, [[-190, -116, 25], [-197, -107.5, 18.5], [-180, -116, 24], [-160, -116, 24], [-140, -116, 24]]],
  field2: [FIELDS[1], 13, [[-186, -140, 22.5], [-178, -140, 24], [-160, -140, 24], [-140, -140, 24]]],
  village: [VILLAGE, 17, [[-174, -159, 20.5], [-186, -149.5, 8.5], [-154, -166, 28], [-132, -162, 22], [-150, -184, 24]]],
  upper: [UP, 12, [...row(-56, 154, -110, 40, 30), [173, -110, 40], [186, -88, 18], [-10, -165, 84], [40, -178, 80], [60, -160, 86], [120, -140, 72], [144, -135, 61]]],
  gorgeE: [GORGE, 22, [[160, -160, 18], [157, -176, 17], [156, -188, 13]]],
  gorgeW: [GORGE, 22, [[86, -172, 18], [80, -184, 18], [74, -193, 16], [90, -190, 14]]],
  gorgeN: [GORGE, 22, [[121, -213, 11], [106, -209, 12], [136, -209, 12]]],
  eyrie: [EYRIE, 30, [[50, -229, 11], [63, -226, 8.5], [39, -228, 8.4], [55, -232, 8]]],
  moor: [MOOR, 28, [[-80, -215, 18.6], [-79, -228, 9], [-69, -212, 9.5], [-52, -218, 32], [-22, -224, 26], [0, -226, 14], [-110, -202, 18]]],
};
// Ridges: [name, height of the foot, [x, z] ...], 16 m broad
export const RIDGES = {
  heron: [0, [-74, -68], [-70, -46], [-74, -22], [-70, 2], [-75, 29]], dyke: [0, [-120, 4], [-116, -14], [-120, -47]], otter: [0, [-152, -92], [-156, -70], [-151, -46], [-153, -12]],
  fox: [0, [58, 18], [63, -6], [60, -34]], drum: [0, [110, -70], [106, -46], [110, -20], [107, 12]], gull: [0, [147, -12], [145, -22], [147, -45]],
  root1: [UP, [114, -73], [111, -94], [118, -129]], root2: [UP, [146, -146], [149, -124], [146, -83]],
};
// where a ridge runs into the hedge it ends in a headland, too high to climb from the ridge: the way round it stays shut and nobody walks off over the hedge. Fox ridge just stops: a headland there would stand before the park in the sky, seen from the wharf
export const HEADS = { dykehead: [14, 17, [[-118, 15, 8], [-116, 23, 9], [-114, 28, 7.5]]], gullhead: [16, 19, [[148.5, -1, 8.5], [147, 6, 9], [143, 13, 8]]] };
export const SLOPES = { // foot [x, z, y], head [x, z, y]; the head runs a little into the cliff: a crack of a hand there is a hole for the light that shows the way
  field1: [[-200, -75, 0], [-200, -89.6, FIELDS[0]]], field2: [[-124, -107, FIELDS[0]], [-124, -122.4, FIELDS[1]]], village: [[-190, -128, FIELDS[1]], [-190, -142.6, VILLAGE]], down: [[-86, -158, UP], [-110.6, -162.17, VILLAGE]],
  orchard: [[-10, -53.6, 0], [-10, -71.1, UP]], root: [[186, -52.2, 0], [186, -69.7, UP]], // through the cliff; a gate at the head of each opens from above (bellwater_country.js)
  ledge1: [[133.4, -155, UP], [133.4, -184, 14]], ledge2: [[137.8, -184, 14], [137.8, -156, GORGE]], shelf: [[69.5, -199.2, GORGE], [69.5, -221, EYRIE]], bells: [[9.5, -225, MOOR], [31, -225, EYRIE]],
};
export const HANGING = { x: 122, z: -172, y: GORGE, hx: 19.2, w: 1.7 }, TEMPLE = { x: 0, z: -104, r: 13, deep: 3.4 };
export const LEGS = [
  { id: 'lakes', from: ['Bellwater Wharf', '钟水码头'], to: ['Pearl Croaker', '珠蟾'], pts: [[0, 40], [-5, 27], [-22, 20], [-42, 28], [-58, 38], [-78, 39.5], [-92, 28], [-96, 8], [-92, -14], [-98, -40], [-108, -58], [-120, -62], [-131, -56], [-135, -40], [-132, -16], [-139, 3], [-153, 4], [-168, -6], [-174, -26], [-180, -40]] },
  { id: 'fields', from: ['Pearl Croaker', '珠蟾'], to: ['Terrace Village', '梯田村'], pts: [[-180, -40], [-172, -52], [-172, -68], [-186, -72], [-200, -73], [-200, -96], [-186, -106], [-160, -104], [-138, -105], [-124, -105], [-124, -127], [-140, -132], [-164, -130], [-182, -127], [-190, -126], [-190, -148], [-174, -158], [-154, -168]] },
  { id: 'garden', from: ['Terrace Village', '梯田村'], to: ['Seven Small Beds', '七张小床'], pts: [[-154, -168], [-136, -172], [-122, -164], [-109.6, -162], [-86, -158], [-72, -164], [-54, -156], [-46, -140], [-56, -128], [-65, -112]] },
  { id: 'temple', from: ['Seven Small Beds', '七张小床'], to: ['Drowned Temple', '沉水寺'], pts: [[-65, -112], [-72, -98], [-60, -84], [-42, -82], [-32, -94], [-34, -112], [-26, -128], [-8, -132], [2, -120]] },
  { id: 'wood', from: ['Drowned Temple', '沉水寺'], to: ['Maple Plough', '枫犁'], pts: [[2, -120], [18, -118], [28, -104], [44, -96], [60, -98], [84, -98], [98, -108], [105, -132], [121, -141], [131, -120], [130, -94], [137, -75.5], [155, -75.5], [166, -90], [175, -108]] },
  { id: 'gorge', from: ['Maple Plough', '枫犁'], to: ['Hanging Bridge', '悬桥'], pts: [[175, -108], [166, -90], [155, -75.5], [137, -75.5], [130, -94], [131, -120], [122, -141], [112, -150], [110, -170], [116, -188], [127, -184], [128, -164], [133.4, -154], [133.4, -186], [137.8, -186], [137.8, -154], [146, -156], [148, -170], [122, -172]] },
  { id: 'bells', from: ['Hanging Bridge', '悬桥'], to: ['Bellhart', '钟鹿'], pts: [[122, -172], [100, -172], [84, -176], [72, -186], [69.5, -199.2], [69.5, -221], [60, -230], [46, -234], [31, -225], [9.5, -225], [-3, -232], [-18, -243], [-36, -240], [-38, -222], [-24, -208], [-38, -195], [-56, -196], [-67.5, -214.5]] },
  { id: 'bay', from: ['Bellwater Wharf', '钟水码头'], to: ['Spire Bay', '钟石湾'], pts: [[0, 40], [12, 26], [28, 14], [40, -4], [44, -26], [56, -48], [72, -48], [84, -34], [80, -12], [88, 8], [98, 22], [112, 25], [126, 14], [128, -10], [124, -34], [134, -56], [150, -60], [164, -50], [176.5, -36]] },
];
export const ROADS = Object.fromEntries(LEGS.map(l => [l.id, l.pts]));
export const RIVERS = { upper: [[121, -199], [118, -180], [112, -160], [100, -141], [84, -124], [74, -108], [72, -92], [70, -75]], lower: [[67, -62], [54, -52], [42, -42], [28, -32], [14, -18], [6, -4], [5, 8], [10, 18], [20, 27], [32, 36], [42, 46]] };
export const LAKES = [[-94, 4, 10], [-134, -58, 10], [-136, -20, 9], [-176, -14, 9], [-100, -52, 8]]; // broad and shallow; the pool of the Croaker is POOL
// the reed boat: down the river from under the waterfall to the ford by the wharf, and back; its corners cut twice, so that it goes in bends
const round = l => [l[0], ...l.slice(1).flatMap(([c, d], i) => { const [a, b] = l[i]; return [[a + (c - a) / 4, b + (d - b) / 4], [a + (c - a) * .75, b + (d - b) * .75]]; }), l.at(-1)];
export const BOAT = round(round([[60, -57], ...RIVERS.lower.slice(1, -2), [27, 32]]));
export const SHORT = [
  [['Bell rail', '钟塔滑轨'], 'rail', [[-100, -234], [-100, -34]]], [['Over the roofs', '屋顶小路'], 'glide', [[-66, -234], [-46.5, -214.5], [-44.6, -187.4], [-50, -161]]], [['Wind chime lift', '风铃升风'], 'lift', [[-128, -182], [-112, -198]]],
  [['Orchard gate', '果园小门'], 'gate', [[-10, -53.6], [-10, -78]]], [['Root gate', '树根小门'], 'gate', [[186, -52.2], [186, -77]]], [['Reed boat', '芦苇小船'], 'boat', BOAT],
];
export const PLACES = [
  [['Bellwater Wharf', '钟水码头'], 0, 40, 'main'], [['Bell Spire', '钟石峰'], 190, 18.5, 'main'], [['Pearl Croaker', '珠蟾'], -190, -58, 'giant'], [['Terrace Village', '梯田村'], -154, -168, 'main'], [['Drowned Temple', '沉水寺'], 0, -104, 'main'], [['Seven Small Beds', '七张小床'], -70, -118, 'princess'],
  [['Trader from the Palace', '宫里来的小贩'], 176.5, -33, 'princess'], [['Maple Plough', '枫犁'], 185, -118, 'giant'], [['Hanging Bridge', '悬桥'], 122, -172, 'main'], [['The Eyrie', '云崖'], 50, -228, 'main'], [['Bellhart', '钟鹿'], -80, -215, 'giant'],
];
