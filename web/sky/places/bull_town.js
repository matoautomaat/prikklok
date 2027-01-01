// WOLKENTUIN, the mountain of the giants: THE TOWN of the Horned Kingdom 牛角王国: which house stands where, and what of it you cannot walk through. Measures only; the picture: echo/bull/houses.js,
// the models: art/sky/forge/bulltown.py. x east, z south, metres. Everything stands in quarter turns: 0 = the front looks south (+z), 1 = east, 2 = north, 3 = west.
//   town(C, K, top) lays the solid boxes      PLACED: [model, x, z, quarter]      LAMPS: where a lantern burns      half(model, quarter) -> [x, z]
const SIZE = { house: [3.6, 2.95, 5.4], tall: [3.6, 3.2, 8.5], barracks: [8.2, 3.45, 6], stall: [2, 1.1, 2.6], stall2: [2, 1.1, 2.6], kitchen: [2.5, 1.5, 3.2], well: [1.25, 1.25, 1], lantern: [.2, .2, 3], dummy: [.4, .4, 2], target: [.7, .5, 2], pile: [1.3, .9, 1.5], trough: [1.6, .45, .85], hay: [1.4, 1.3, 1.5], anvil: [.4, .4, 1.1], table: [1.1, .55, .9], fence: [2, .12, 1.2], tower: [2.1, 2.1, 7.4], statue: [1.45, 1.45, 4.4] };
export const half = (n, q) => { const [a, b] = SIZE[n] || (n === 'court' ? [10.5, 6.6] : [4.6, 3.4]); return q % 2 ? [b, a] : [a, b]; };
export const PLACED = [
  // ---- the upper town. North: the street to the court of the bull, his hall at its end
  ['court', 305, -70, 0], ['house', 289.5, -20, 1], ['tall', 289, -31, 1], ['house', 290, -42, 1], ['tall', 289.5, -53, 1], ['tall', 307, -25, 3], ['house', 306.5, -36.5, 3], ['house', 312, -47.5, 3], ['lantern', 294.3, -25.5, 0], ['lantern', 301.3, -41, 2], ['lantern', 302.2, -58.6, 0], ['lantern', 309.8, -58.6, 2], ['pile', 288, -25.8, 1], ['well', 303.8, -17.6, 0], ['pile', 307, -41.8, 3],
  // the market: the first bull in its middle, stalls round him, the noodle kitchen with its tables in the corner
  ['statue', 304.6, -7.4, 0], ['kitchen', 291.6, -9, 1], ['table', 295, -5.2, 0], ['table', 294.6, -11.6, 0], ['stall', 290.8, -1.6, 1], ['stall2', 305.6, -14, 0], ['stall', 311, -12.6, 0], ['stall2', 311.8, 3.6, 2], ['lantern', 294.3, -14.4, 0], ['lantern', 308.3, 4.4, 2], ['pile', 288, 2.6, 1],
  // south of it: houses on both sides of the great road
  ['tall', 286.5, 11, 1], ['house', 286, 21.5, 1], ['house', 309.5, 14.5, 3], ['tall', 308.5, 25, 3], ['house', 306.5, 36.2, 3], ['lantern', 292.2, 16.6, 0], ['lantern', 302.3, 30, 2], ['pile', 309.5, 19.8, 3],
  // the farms along the south wall: hay, water, a field with a fence
  ['house', 289, 54.5, 1], ['tall', 302, 54.5, 2], ['house', 312.5, 55, 2], ['hay', 288.5, 62, 0], ['hay', 307, 62.2, 2], ['trough', 300, 68, 0], ['hay', 311.5, 72.5, 1], ['well', 294.6, 60, 0], ...[294, 298, 302, 306, 310, 314].map(x => ['fence', x, 65.2, 0]).filter(f => f[1] !== 298), ...[67.3, 71.3, 75.3].flatMap(z => [['fence', 291.8, z, 1], ['fence', 316.2, z, 1]]), ['tower', 285, 76, 0], ['lantern', 296, 49.6, 0], ['lantern', 306.5, 49.8, 2],
  // ---- the lower town, over the river. North: the street of the smiths
  ['forge', 360, -29, 3], ['forge', 362.5, -41.5, 3], ['forge', 361, -65, 0], ['pile', 357.4, -35.4, 1], ['anvil', 360.3, -48.8, 1], ['tall', 372.5, -31.5, 0], ['house', 382, -33.5, 0], ['house', 373, -47, 1], ['tall', 374.5, -60, 3], ['house', 384.5, -53, 3], ['hay', 350.2, -62, 1], ['lantern', 357.7, -23.2, 0], ['lantern', 350.3, -38, 0], ['lantern', 356.4, -55.4, 2], ['tower', 386, -76, 0], ['well', 379, -42, 0], ['pile', 383, -45.6, 0],
  // the parade ground: dummies and targets at its edges, the middle is free
  ['dummy', 353, 8.4, 2], ['dummy', 356, 9, 2], ['dummy', 359, 8.4, 2], ['target', 371.5, 9.8, 2], ['target', 374.5, 9.8, 2], ['tower', 383.5, 9, 3], ['lantern', 350.4, 12, 0], ['lantern', 378.8, 12.4, 2],
  // south of it: where the knights sleep and eat
  ['barracks', 357.5, 24.5, 1], ['barracks', 375.6, 21.5, 3], ['barracks', 374.5, 46, 2], ['barracks', 354.5, 54, 2], ['table', 364, 43.8, 0], ['pile', 384.6, 43, 2], ['house', 383, 60, 3], ['tall', 368.6, 61.5, 2], ['trough', 377, 54.6, 0], ['hay', 376.5, 66, 0], ['tower', 386, 77, 0], ['lantern', 362.3, 17.6, 0], ['lantern', 375, 36.8, 2], ['lantern', 350.3, 40.4, 0],
];
export const LAMPS = PLACED.filter(p => p[0] === 'lantern').map(([, x, z, q]) => ({ x: x + [.75, 0, -.75, 0][q], z: z + [0, -.75, 0, .75][q], high: 2.7 }));
export const FIRES = PLACED.filter(p => p[0] === 'forge').map(([, x, z, q]) => ({ x: x + [-2.2, -.5, 2.2, .5][q], z: z + [-.5, 2.2, .5, -2.2][q], high: 1.2, top: [x + [-2.2, -2.1, 2.2, 2.1][q], 7.7, z + [-2.1, 2.2, 2.1, -2.2][q]] })); // the hearths; top: where the smoke comes out
export const ground = (top, n, x, z, q) => { const [a] = half(n, q); return Math.min(top(x - a, z), top(x + a, z), top(x, z)); }; // on a slope a house stands on its lowest corner
export function town(C, K, top) {
  const turn = (x, z, q) => [(a, b) => [x + [a, b, -a, -b][q], z + [b, -a, -b, a][q]], (a, b) => (q % 2 ? [b, a] : [a, b])];
  const solid = (x, z, hx, hz, y, h, o = {}) => K.box(x, y + h, z, hx, hz, { look: 'none', h: h + 1, name: 'kinghouse', ...o });
  for (const [n, x, z, q] of PLACED) {
    const y = ground(top, n, x, z, q), [at, size] = turn(x, z, q), part = (a, b, hx, hz, h, o) => solid(...at(a, b), ...size(hx, hz), y, h, o);
    if (n === 'forge') { part(0, -3.2, 4.55, .2, 5.5, { wall: true }); for (const s of [-1, 1]) part(4.35 * s, 0, .2, 3.3, 5.5, { wall: true }); part(-2.2, -2.05, 1.3, 1.1, 5.5, { wall: true }); part(.6, .8, .45, .4, 1.1); part(2.6, .3, .4, .4, 1.15); part(3.3, -1.9, .6, .6, 1.05); for (const s of [-1, 1]) part(1.6 * s, 3.2, .2, .2, 3.2); }
    else if (n === 'court') { part(0, .05, 10.4, 6.45, 1.2); part(0, 6.95, 3.8, .55, 1); part(0, 7.7, 3.8, .55, .6); part(0, 8.45, 3.8, .55, .25); part(0, -.3, 8.7, 4.6, 12, { wall: true }); for (const a of [-9.4, -5.6, -2.3, 2.3, 5.6, 9.4]) part(a, 5.7, .3, .3, 5); }
    else { const [a, b, h] = SIZE[n]; part(0, 0, a, b, h, h > 5 ? { wall: true } : {}); }
  }
}
