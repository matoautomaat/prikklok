// WOLKENTUIN, the lands: the plan of the great Ebbstone Coast. Numbers only: the page, the service, the tests and the map in docs/world/skerry.md all read this one table.
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone
const { sin, cos } = Math;
// x east, z south, metres. Coral Beach (places/skerry_beach.js) lies where it always lay; the other old places moved as a whole, each with its own MOVE.
export const TURTLE = { x: 75, y: 0, z: -99, size: 3, yaw: 0 }; // room for 450 x 330 m
export const MOVE = { wharf: [170, -6], den: [199, -167], snow: [-29, -179], sea: [261, -64], sleet: [-24, -256.6] }; // from the old coast to this one
const by = ([a, b], l) => l.map(([x, z, ...q]) => [x + a, z + b, ...q]);
export const moved = (group, list) => by(MOVE[group], list);
export const LAMP = { x: 80, z: -100, r: 46, h: 13 }; // the hill in the middle, with the lighthouse on it

// what you travel through: [key, x, z, r]. The nearest one tells its name, and gives light, sound and animals
export const REGIONS = [
  ['sk_wharf', 170, 26, 46], ['sk_salt', 72, 8, 50], ['sk_beach', -60, 55, 40], ['sk_dunes', -98, -32, 52], ['sk_pines', -86, -122, 48], ['sk_snow', -83, -206, 44], ['sk_rime', 22, -214, 54],
  ['sk_shore', 205, -190, 44], ['sk_stones', 142, -192, 34], ['sk_cliffs', 262, -108, 48], ['sk_pools', 226, -26, 44], ['sk_lamp', 80, -100, 52],
];
// the great round. From one main place to the next; every way bends, so what comes next is seen late
export const WAYS = {
  salt: [[170, 34], [160, 21], [143, 15], [128, 1], [124, -18], [108, -34], [87, -38], [68, -30], [58, -12], [44, 4], [26, -8], [12, 2], [6, 24], [-9, 36], [-24, 41], [-41, 45], [-60, 43]],
  dunes: [[-60, 43], [-78, 34], [-86, 20], [-78, 5], [-88, -10], [-108, -16], [-117, -32], [-106, -48], [-88, -56], [-82, -72], [-93, -86], [-104, -100], [-94, -116], [-76, -126], [-66, -142], [-72, -160], [-84, -174], [-83, -193], [-83, -201]],
  rime: [[-83, -201], [-66, -190], [-46, -186], [-32, -198], [-20, -214], [0, -222], [20, -212], [34, -196], [54, -194], [70, -207], [90, -214], [110, -204], [122, -188], [140, -178], [158, -186], [174, -180], [194.5, -177.5]],
  cliffs: [[194.5, -177.5], [206, -160], [222, -150], [240, -152], [254, -140], [262, -122], [272, -106], [268, -88], [254, -76], [252, -60], [262, -46], [258, -30], [242, -24], [232, -10], [216, -8], [204, -20], [190, -14], [184, 4], [176, 20], [170, 34]],
};
// the spokes: from the round to the ring round the hill, and once round it up to the light. Down again: a slide, or the glider. Whoever knows them never walks back
export const SPOKES = {
  lampSouth: [[87, -38], [92, -50], [86, -61]],
  lampWest: [[-82, -72], [-60, -66], [-40, -74], [-22, -90], [-2, -94], [16, -84], [30, -88], [42, -96]],
  lampNorth: [[54, -194], [58, -176], [70, -166], [76, -152], [84, -139]],
  lampEast: [[254, -76], [232, -84], [212, -78], [190, -90], [168, -86], [148, -98], [132, -96], [118, -104]],
  ring: Array.from({ length: 25 }, (_, i) => [80 + 39.5 * sin(i / 24 * 6.2832), -100 + 39.5 * cos(i / 24 * 6.2832)]),
  climb: Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 8.4, r = 38.5 - 28 * (i / 20); return [80 + r * sin(a), -100 + r * cos(a)]; }),
};
// what there is to find on the way, for echo/discover: [kind, x, z, free round, region]
export const SPOTS = [
  ['bench', 182, 12, 3], ['bottle', 128, 14, 1], ['flock', 92, 4, 6], ['nest', 40, -20, 7], ['stones', 10, -14, 2],
  ['wreck', -126, -30, 13], ['bottle', -96, 8, 1], ['cat', -100, -64, 1], ['tree', -110, -84, 9], ['nest', -58, -112, 7], ['spring', -48, -160, 7],
  ['ruin', 2, -196, 10], ['bench', 48, -226, 3], ['flock', 84, -194, 6], ['harp', 134, -218, 5], ['stones', 172, -158, 2],
  ['bell', 246, -168, 5], ['gate', 222, -122, 5], ['cave', 284, -86, 11], ['bench', 276, -118, 3], ['bottle', 246, -6, 1], ['cat', 206, 14, 1], ['flock', 168, -58, 6],
  ['slide', 80, -100, 2], ['bench', 62, -122, 3], ['spring', 132, -122, 7], ['harp', -8, -70, 5],
];
export const MAIN = [['Ebbstone Wharf', 170, 34], ['Coral Beach', -60, 43], ['Ice palace', -83, -201], ['Skerrok', 194.5, -177.5], ['Lighthouse', 89.1, -105.4]];
