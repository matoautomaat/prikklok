// WOLKENTUIN, Bellwater as a country: only numbers. Where every region lies, how high, and the road through it. places/bellwater.js builds the ground
// from it, echo/bellwater/ paints it, docs/world/bellwater-map.mjs draws the map and works out the walking times. x east, z south (the wharf), y up, metres.
// The southern rim stays exactly where it was (harbour, Bell Spire, the trader's stall): the land grew to the north, the east and the west.
export const SIZE = 3, MID = { x: 0, z: -108 };              // the turtle: three times as long and wide, its middle 108 m to the north
export const ORCHARD = 7, FIELDS = [5, 10, 15], GORGE = 15, MOOR = 21, EYRIE = 26; // heights
// High ground with cliffs: [name, y, thickness, middle x, z, blobs [dx, dz, r]]
export const HIGHLAND = {
  heron: [8, 9, -70, -22, [[0, 26, 8], [-2, 12, 9], [2, -4, 10], [-1, -20, 9]]],            // the ridge between the pastures and the lakes
  fox: [8, 9, 64, -8, [[0, 24, 9], [3, 8, 11], [-1, -9, 10], [2, -25, 9]]],                  // the ridge between the pastures and the wood
  orchard: [ORCHARD, 9, -20, -106, [[0, 0, 40], [28, 4, 34], [-34, -4, 34], [-44, -30, 22], [14, -26, 24], [-28, 20, 24]]],
  field1: [FIELDS[0], 7, -160, -112, [[0, 0, 24], [-26, -4, 20], [26, -4, 20], [0, -30, 40]]],
  field2: [FIELDS[1], 7, -160, -138, [[0, 0, 24], [-26, -4, 20], [26, -4, 20], [0, -26, 36]]],
  village: [FIELDS[2], 6, -154, -172, [[0, 0, 28], [-18, 4, 22], [24, 2, 22], [4, -16, 24]]],
  gorgeE: [GORGE, 17, 160, -176, [[0, 0, 22], [2, -14, 20], [-2, 12, 18]]],
  gorgeW: [GORGE, 17, 84, -178, [[0, 0, 18], [-10, -14, 16], [4, 12, 14], [6, -16, 14]]],
  gorgeN: [GORGE, 17, 121, -213, [[0, 0, 11], [-14, 2, 12], [14, 2, 12]]],                  // the wall the water falls from
  eyrie: [EYRIE, 28, 50, -228, [[0, -1, 11], [13, 2, 8.5], [-11, 0, 8.4], [5, -4, 8]]],
  moor: [MOOR, 23, -52, -218, [[-28, 3, 18.6], [-27, -10, 9], [0, 0, 32], [30, -6, 26], [52, -8, 14], [-44, 2, 20]]],
};
// The road, main place to main place. Each leg is walked by itself in the test.
export const LEGS = [
  { id: 'lakes', from: ['Bellwater Wharf', '钟水码头'], to: ['Pearl Croaker', '珠蟾'], pts: [[0, 40], [-5, 27], [-22, 20], [-40, 27], [-60, 38], [-84, 31], [-98, 14], [-86, -8], [-94, -28], [-112, -34], [-124, -18], [-136, -2], [-154, -2], [-174, -12], [-186, -30], [-181, -46], [-168, -48.5]] },
  { id: 'fields', from: ['Pearl Croaker', '珠蟾'], to: ['Terrace Village', '梯田村'], pts: [[-168, -48.5], [-181, -46], [-190, -62], [-182, -78], [-160, -80], [-134, -84], [-126, -90], [-126, -108], [-148, -102], [-172, -102], [-190, -112], [-190, -130], [-170, -126], [-148, -128], [-130, -134], [-130, -152], [-142, -164], [-154, -168]] },
  { id: 'orchard', from: ['Terrace Village', '梯田村'], to: ['Drowned Temple', '沉水寺'], pts: [[-154, -168], [-134, -176], [-116, -166], [-106, -152], [-84, -138], [-66, -146], [-52, -134], [-58, -114], [-72, -100], [-64, -82], [-46, -76], [-32, -88], [-36, -108], [-30, -128], [-10, -140], [8, -132], [16, -114], [0, -101]] },
  { id: 'wood', from: ['Drowned Temple', '沉水寺'], to: ['Maple Plough', '枫犁'], pts: [[0, -101], [18, -92], [36, -97], [58, -97], [76, -97], [94, -88], [100, -68], [90, -48], [100, -28], [120, -22], [138, -32], [140, -52], [124, -64], [124, -82], [142, -92], [160, -68.4]] },
  { id: 'gorge', from: ['Maple Plough', '枫犁'], to: ['Hanging Bridge', '悬桥'], pts: [[160, -68.4], [178, -78], [198, -90], [206, -110], [196, -130], [176, -136], [160, -126], [144, -118], [128, -126], [120, -142], [116, -162], [118, -184], [129, -190], [133, -186], [133, -156], [137, -152], [141, -156], [144, -168], [120, -168]] },
  { id: 'bells', from: ['Hanging Bridge', '悬桥'], to: ['Bellhart', '钟鹿'], pts: [[120, -168], [98, -168], [84, -176], [72, -188], [69.5, -199.2], [69.5, -221], [60, -230], [46, -234], [31, -225], [9.5, -225], [-3, -237], [-20, -245], [-37, -239], [-35, -221], [-20, -206], [-35, -193], [-54, -191], [-66, -201], [-67.5, -214.5]] },
];
// Quick ways: [name, how, seconds, points]
export const SHORT = [
  [['Bell rail', '钟塔滑轨'], 'rail', 19, [[-100, -234], [-100, -24]]],
  [['Over the roofs', '屋顶小路'], 'glide', 22, [[-66, -234], [-46.5, -214.5], [-44.6, -187.4], [-41.8, -161], [-50, -140]]],
  [['Wind chime lift', '风铃升风'], 'lift', 4, [[-104, -192], [-96, -206]]],
  [['Reed boat', '芦苇小船'], 'boat', 30, [[-100, 16], [-126, -30], [-160, -36], [-186, -66]]],
  [['River boat', '河上小船'], 'boat', 34, [[108, -142], [80, -112], [70, -84], [44, -50], [18, -18], [6, 8]]],
  [['Orchard gate', '果园小门'], 'gate', 8, [[-10, -40], [-6, -66]]],
];
export const RIVER = [[121, -199], [118, -178], [112, -158], [104, -140], [92, -124], [78, -110], [70, -94], [66, -76], [56, -60], [42, -46], [28, -32], [14, -18], [6, -4], [5, 8], [10, 18], [20, 27], [32, 34], [44, 44], [52, 52]];
export const LAKES = [[-110, 4, 13], [-124, -44, 13], [-146, -26, 14], [-150, -58, 12], [-196, -44, 12], [-170, -56, 7.5]];
export const PLACES = [ // [name, x, z, what]
  [['Bellwater Wharf', '钟水码头'], 0, 40, 'main'], [['Bell Spire', '钟石峰'], 30, 92, 'main'], [['Pearl Croaker', '珠蟾'], -165, -58.5, 'giant'], [['Terrace Village', '梯田村'], -154, -168, 'main'], [['Drowned Temple', '沉水寺'], 0, -101, 'main'],
  [['Maple Plough', '枫犁'], 165, -75, 'giant'], [['Seven Small Beds', '七张小床'], 150, -10, 'princess'], [['Trader from the Palace', '宫里来的小贩'], 16.5, 40.5, 'princess'], [['Hanging Bridge', '悬桥'], 120, -168, 'main'], [['The Eyrie', '云崖'], 50, -228, 'main'], [['Bellhart', '钟鹿'], -80, -215, 'giant'], [['Twin Bells', '双钟塔'], -79, -231, 'main'],
];
