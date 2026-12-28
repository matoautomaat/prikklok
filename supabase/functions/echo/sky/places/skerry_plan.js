// WOLKENTUIN, the lands: the plan of the great Ebbstone Coast. Numbers only: the page, the service, the tests and the map in docs/world/skerry.md all read this one table.
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone
const { sin, cos } = Math;
// x east, z south, metres. Coral Beach (places/skerry_beach.js) lies where it always lay; the other old places moved as a whole, each with its own MOVE.
export const TURTLE = { x: 75, y: 0, z: -99, size: 3, yaw: 0 }; // room for 450 x 330 m
export const MOVE = { beach: [0, 0], wharf: [170, -6], den: [199, -167], snow: [-29, -179], sea: [261, -64], sleet: [-24, -256.6] }; // from the old coast to this one
const by = ([a, b], l) => l.map(([x, z, ...q]) => [x + a, z + b, ...q]);
export const moved = (group, list) => by(MOVE[group], list);
export const LAMP = { x: 80, z: -100, r: 46, h: 13 }; // the hill in the middle, with the lighthouse on it

// what you travel through: [key, x, z, r]. The nearest one tells its name, and gives light, sound and animals
export const REGIONS = [
  ['sk_wharf', 170, 26, 46], ['sk_salt', 72, 8, 50], ['sk_beach', -60, 55, 40], ['sk_dunes', -98, -32, 52], ['sk_pines', -86, -122, 48], ['sk_snow', -83, -206, 44], ['sk_rime', 22, -214, 54],
  ['sk_shore', 205, -190, 44], ['sk_stones', 142, -192, 34], ['sk_cliffs', 262, -108, 48], ['sk_pools', 226, -26, 44], ['sk_lamp', 80, -100, 52], ['sk_ebb', 262, 46, 30],
];
// the Ebb Rocks before the coast: two rocks and three low ways. The sea lies over the ways and draws back, again and again (echo/skerry/tide.js); with the glider you are
// there any time. rocks: [x, z, r]. ways: from the shore out, or from rock to rock. low, high: how the sea stands; floor: the ways
export const EBB = { rocks: [[270, 28, 14], [246, 60, 14]], ways: [[[238, 9], [248, 10.5], [256, 18], [263, 24]], [[219, 27], [225, 36], [233, 46], [240, 54]], [[266, 36], [262, 44], [254, 51], [250, 55]]], floor: -1.3, low: -1.75, high: -.3 };
// the great round. From one main place to the next; every way bends, so what comes next is seen late
export const WAYS = {
  salt: [[170, 34], [160, 21], [143, 15], [128, 1], [121, -18], [106, -36], [88, -39], [77, -27], [71, -11], [66, 3], [56, 11], [46, 3], [42, -12], [35, -26], [24, -29], [15, -18], [9, 0], [5, 20], [2, 33], [-8, 38], [-24, 41], [-41, 45], [-60, 43]],
  dunes: [[-60, 43], [-78, 34], [-86, 20], [-80, 5], [-90, -10], [-108, -16], [-117, -32], [-104, -46], [-86, -53], [-66, -52], [-59, -64], [-66, -78], [-84, -86], [-102, -95], [-115, -108], [-106, -120], [-82, -121], [-60, -126], [-56, -139], [-65, -152], [-74, -164], [-84, -176], [-83, -193], [-83, -201]],
  rime: [[-83, -201], [-66, -196], [-52, -208], [-42, -225], [-24, -224], [-15, -206], [-10, -188], [2, -181], [16, -187], [32, -206], [46, -222], [61, -226], [75, -212], [86, -194], [97, -182], [112, -180], [126, -182], [142, -177], [158, -186], [174, -180], [194.5, -177.5]],
  cliffs: [[194.5, -177.5], [206, -160], [222, -150], [240, -152], [258, -145], [269, -138], [270, -124], [270, -106], [268, -88], [257, -74], [252, -60], [258, -44], [250, -30], [241, -18], [243, -2], [238, 9], [228, 15], [219, 10], [218, -4], [210, -18], [199, -17], [190, -12], [184, 4], [176, 20], [170, 34]],
};
// the spokes: from the round to the ring round the hill, and once round it up to the light. Down again: a slide, or the glider. Whoever knows them never walks back
export const SPOKES = {
  lampSouth: [[88, -39], [92, -50], [86, -61]],
  lampWest: [[-59, -64], [-40, -74], [-22, -90], [-2, -94], [16, -84], [30, -88], [42, -96]],
  lampNorth: [[16, -187], [28, -172], [40, -156], [52, -143], [70, -142], [84, -139]],
  lampEast: [[257, -74], [232, -84], [212, -78], [190, -90], [168, -86], [148, -98], [132, -96], [118, -104]],
  ring: Array.from({ length: 25 }, (_, i) => [80 + 39.5 * sin(i / 24 * 6.2832), -100 + 39.5 * cos(i / 24 * 6.2832)]),
  climb: Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 8.4, r = 38.5 - 28 * (i / 20); return [80 + r * sin(a), -100 + r * cos(a)]; }),
};
// the ridges: rock you go round, never over. They hang in from the sides in turn, so the straight line from one main place to the next is closed, and what comes
// next is seen at the last bend. { pts, w: how wide, h: how high }; ends and starts lie against the rim, the sea or the hill of the light
export const WALLS = [
  // between the wharf and the beach: the way goes north round the first, south round the second, north round the third, south round the last
  { key: 'comb', w: 9, h: 7, pts: [[112, 66], [112, 40], [113, 18], [110, -2], [101, -20], [97, -28]] },
  { key: 'finger', w: 7, h: 6, pts: [[62, -57], [62, -40], [59, -22], [57, -8], [56, 2]] },
  { key: 'chimney', w: 8, h: 7, pts: [[22, 66], [23, 44], [27, 24], [27, 15.7]] }, { key: 'chimney', w: 8, h: 7, pts: [[27, 4.3], [27, -4], [28, -18]] }, // between the two: a barred gate, that opens from the beach side
  { key: 'saddle', w: 7, h: 5.5, pts: [[-6, -46], [-3, -26], [-6, -8], [-7, 8], [-6, 24]] },
  // the dunes and the pines
  { key: 'bank', w: 9, h: 6, pts: [[-4, -32], [-20, -27], [-44, -20], [-72, -28], [-107, -32]] },
  { key: 'spine', w: 8, h: 6, pts: [[-158, -72], [-134, -72], [-110, -72], [-88, -69], [-68, -64]] },
  { key: 'root', w: 8, h: 6.5, pts: [[34, -112], [18, -110], [-4, -112], [-24, -108], [-46, -100], [-72, -106], [-105, -108]] },
  { key: 'hush', w: 8, h: 6.5, pts: [[-150, -136], [-124, -138], [-96, -132], [-67, -137]] },
  // the rime
  { key: 'tooth', w: 8, h: 7, pts: [[-24, -110], [-26, -140], [-32, -164], [-36, -186], [-36, -216]] },
  { key: 'fang', w: 8, h: 7.5, pts: [[-2, -268], [1, -244], [-2, -220], [2, -189]] },
  { key: 'molar', w: 8, h: 7, pts: [[57, -153], [52, -178], [57, -200], [58, -217]] },
  { key: 'horn', w: 9, h: 8, pts: [[104, -268], [106, -246], [103, -226], [107, -206], [107, -188]] },
  // between the wharf and the giant: north round the first, south round the second, then along the cliffs
  { key: 'quay', w: 8, h: 5.5, pts: [[217, 52], [213, 34], [209, 16], [208, -7]] },
  { key: 'weir', w: 7, h: 5, pts: [[240, -64], [234, -48], [229, -30], [230, -14], [228, 4]] },
  { key: 'reef', w: 8, h: 5.5, pts: [[122, -72], [150, -70], [178, -72], [206, -67], [238, -64]] },
  { key: 'anvil', w: 9, h: 8, pts: [[112, -134], [142, -138], [174, -134], [206, -124], [234, -128]] },
  { key: 'heel', w: 8, h: 7, pts: [[111, -137], [107, -152], [103, -168]] },
  { key: 'crest', w: 8, h: 6, pts: [[238, -129], [248, -131], [259, -130]] },
];
export const MAIN = [['Ebbstone Wharf', 170, 34], ['Coral Beach', -60, 43], ['Ice palace', -83, -201], ['Skerrok', 194.5, -177.5], ['Lighthouse', 89.1, -105.4]];

// what a ridge is made of: snow and ice in the north, dark basalt round the giant, wet rock by the pools. The others: green, as everywhere (nature.js: tint, bald)
const SNOWY = { tint: [.88, .98, 1.16], bald: true }, DARK = { tint: [.56, .62, .8], bald: true };
export const SKIN = { tooth: SNOWY, fang: SNOWY, molar: SNOWY, horn: { tint: [.68, .78, .98], bald: true }, hush: SNOWY, anvil: DARK, heel: DARK, crest: DARK, weir: { tint: [.68, .78, .84], bald: true }, bank: { bald: true } };
