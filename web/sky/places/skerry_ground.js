// WOLKENTUIN, the lands: the ground of the great Ebbstone Coast: dunes, a wood that rolls, a frozen sea floor, cliffs with a dry sea at their foot, a maze of
// pools and the hill of the lighthouse. heightOf(x, z) is what you stand on; nothing here is a picture. x east, z south. Plan: skerry_plan.js
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
import { EBB, LAMP, REGIONS, moved } from './skerry_plan.js';
import { COURT_FLOOR } from './skerry_court.js'; // DUEL
const { sin, hypot, min, max, floor } = Math;
const step = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };

// ---- round hills and hollows [x, z, r, h], and long ones [x0, z0, x1, z1, r, h]
export const POOLS = [ // round water between the stones: [x, z, r]
  ...moved('den', [[-21, 13, 4], [44, -4, 4]]),
  [198, -4, 3.2], [218, -26, 3.4], [248, -14, 3.4], [251, 4, 4], [244, 16, 4], [225, 24, 3.6], [186, -26, 4], [174, -14, 4.4], [178, -36, 3.4], [194, -34, 3], [242, -44, 3.4], [236, -4, 2.6], [222, 2, 2.8], [220, -12, 3.6], [240, -32, 2.8], [166, -28, 3.4], [156, -8, 3.2],
];
export const LAGOON = [[82, 13, 12], [94, 14, 10], [66, 28, 9], [79, 27, 10], [92, -2, 7], [48, 27, 7]]; // the salt lagoon, round pieces that run together
export const SEA = moved('den', [[-19, -40], [-9, -45.5], [3, -47.5], [15, -47], [26, -42], [34, -33.5]]); // the sea that has gone out behind the giant
export const WRECK = { x: -126, z: -30, r: 17 }; // a bay that fell dry
const HILLS = [
  ...POOLS.map(([x, z, r]) => [x, z, r + 3, -.95]), ...SEA.map(([x, z]) => [x, z, 8.4, -1.25]), ...LAGOON.map(([x, z, r]) => [x, z, r + 5, -.85]),
  [WRECK.x, WRECK.z, WRECK.r, -1.3], [148, 40, 9, .8], [206, 26, 10, 1.2], [128, 30, 12, 1.6], [24, 26, 15, 2.2], [40, -26, 16, 2.6], [6, -28, 18, 3.4], [-30, 14, 14, 2.4], [128, -34, 13, 1.8], [150, -44, 16, 2.6],
  [-52, -136, 14, 2.6], [-104, -132, 16, 3.2], [-88, -150, 12, 2], [-122, -100, 14, 2.4], [-66, -104, 13, 2.2], [-40, -120, 18, 3.4], [-108, -160, 13, 2.4], [-30, -150, 16, 2.6], [-34, -100, 13, 1.6],
  [6, -140, 20, 3], [18, -40, 14, 2], [118, -160, 15, 2.4], [160, -120, 20, 3.4], [186, -132, 16, 2.6], [200, -104, 16, 2.4], [150, -66, 16, 2.4], [196, -60, 13, 1.6], [30, -124, 14, 1.8],
  [104, -232, 13, 2.2], [150, -222, 14, 3], [240, -186, 14, 3.4], [176, -224, 12, 2], [6, -180, 13, 1.8], [74, -226, 10, 1.2],
];
const RIDGES = [ // the dunes: long, steep on the side away from the wind, and always one between two bends of the way
  [-104, 24, -94, 2, 11, 3.8], [-68, 24, -62, -4, 12, 4], [-100, 2, -120, -6, 9, 3.4], [-70, -14, -92, -28, 12, 3.4], [-62, -30, -58, -50, 13, 4], [-130, -52, -112, -66, 11, 3.8], [-98, -36, -94, -44, 8, 1.8], [-110, -78, -100, -72, 10, 3], [-44, -6, -46, -36, 13, 3.4], [-134, -4, -140, -46, 11, 3.2],
];
const CELL = 8, NX = 64, X0 = -180, Z0 = -290, near = Array.from({ length: NX * NX }, () => []);
const put = (q, x0, x1, z0, z1) => { for (let i = floor((x0 - X0) / CELL); i <= floor((x1 - X0) / CELL); i++) for (let j = floor((z0 - Z0) / CELL); j <= floor((z1 - Z0) / CELL); j++) if (i >= 0 && j >= 0 && i < NX && j < NX) near[j * NX + i].push(q); };
for (const [x, z, r, h] of HILLS) put([x, z, x, z, r, h], x - r, x + r, z - r, z + r);
for (const [a, b, c, d, r, h] of RIDGES) put([a, b, c, d, r, h], min(a, c) - r, max(a, c) + r, min(b, d) - r, max(b, d) + r);

// SPEED: every spot of the ground is asked while you wait for the land. So the hills of a square lie flat in one row, seven numbers each, and the old ways to the Ebb Rocks are only asked where they can reach. The answer is the same to the last digit (tests/sky/big/near.test.mjs)
let rows = null; const flat = () => near.map(l => Float64Array.from(l.flatMap(([a, b, c, d, r, h]) => { const dx = c - a, dz = d - b; return [a, b, dx, dz, dx * dx + dz * dz, r * r, h]; })));
let ebbs = null; const ebbing = () => { const o = new Uint8Array(NX * NX), mark = (x0, x1, z0, z1) => { for (let i = max(0, floor((x0 - X0) / CELL)); i <= min(NX - 1, floor((x1 - X0) / CELL)); i++) for (let j = max(0, floor((z0 - Z0) / CELL)); j <= min(NX - 1, floor((z1 - Z0) / CELL)); j++) o[j * NX + i] = 1; };
  for (const [a, b, r] of EBB.rocks) mark(a - r - 2, a + r + 2, b - r - 2, b + r + 2); for (const w of EBB.ways) for (let i = 1; i < w.length; i++) mark(min(w[i - 1][0], w[i][0]) - 9, max(w[i - 1][0], w[i][0]) + 9, min(w[i - 1][1], w[i][1]) - 9, max(w[i - 1][1], w[i][1]) + 9); return o; };

// ---- the cliffs in the east: from the west a slope up to 10 m, at the edge straight down to the floor of the sea
export const CLIFF = { h: 10, z0: -160, z1: -38, in: 226, low: -1.15 };
export const edgeOf = z => 275 + 3 * sin(z * .09) + 1.6 * sin(z * .23 + 1); // where it breaks off
export const cliffAt = z => CLIFF.h * step((z - CLIFF.z0) / 26) * step((CLIFF.z1 - z) / 24);
function cliff(x, z) {
  if (x < CLIFF.in || z < CLIFF.z0 || z > CLIFF.z1) return 0; const e = edgeOf(z), k = step((x - e) / 1.6), foot = CLIFF.low * step((z - CLIFF.z0) / 14) * step((CLIFF.z1 - z) / 14);
  return cliffAt(z) * step((x - CLIFF.in) / 32) * (1 - k) + foot * k;
}
// the Ebb Rocks: two flat rocks, and the ways to them on the floor of the sea. -> null: not here
export function ebbAt(x, z) {
  if (x < 212 || z < 2) return null; let rock = 0, way = 0; for (const [a, b, r] of EBB.rocks) rock = max(rock, step((r + 1 - hypot(x - a, z - b)) / 5));
  EBB.ways.forEach((w, n) => { let s = 0; for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], dx = w[i][0] - a, dz = w[i][1] - b, L = hypot(dx, dz), t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (L * L))), d = hypot(x - a - dx * t, z - b - dz * t); way = max(way, step((8 - d) / 3.5) * (n === 2 ? 1 : step((s + t * L - 3) / 7))); s += L; } });
  return { rock, way, y: .35 * rock + EBB.floor * (1 - rock) };
}
// the hill of the light: a flat top, and a shelf that winds round it once, so the way up never gets steep
export function lamp(x, z) { if (x > LAMP.x + LAMP.r || x < LAMP.x - LAMP.r || z > LAMP.z + LAMP.r || z < LAMP.z - LAMP.r) return 0; const d = hypot(x - LAMP.x, z - LAMP.z); return d >= LAMP.r ? 0 : LAMP.h * step((LAMP.r - d) / (LAMP.r - 9)); }

// level floors under what stands there (places/skerry_discover.js): [x, z, how wide, how high]
const FLOORS = [[-110, -84, 8, 2.1], [-44, -138, 7, 1.9], [204, -46, 7.6, 0], COURT_FLOOR /* DUEL: the Mirror Court */]; // the last: the shell of Neris (echo/tales/sea.js)
// in the west the dunes run flat before the hedge of the turtle: a dune against it would be a ramp over it, and off the world (tests/sky/big/over.test.mjs)
const calm = (x, z, v) => { if (v <= .2 || x > -78 || z > 16 || z < -64) return v; const d = (x + 141) * .8 - (z + 49) * .6, k = max(step((d - 2) / 11), step((z - 8) / 8)); return .2 + (v - .2) * k; };
const COURT2 = COURT_FLOOR[2] ** 2; // SPEED: a whole duel is fought on this floor, and the service plays it again: what lies under it need not be asked
export function heightOf(x, z) {
  { const a = x - COURT_FLOOR[0], b = z - COURT_FLOOR[1]; if (a * a + b * b < COURT2) return COURT_FLOOR[3]; }
  let v = calm(x, z, rough(x, z)); for (const [a, b, r, h] of FLOORS) { if (x > a + r + 9 || x < a - r - 9 || z > b + r + 9 || z < b - r - 9) continue; const u = 1 - max(0, hypot(x - a, z - b) - r) / 9; if (u > 0) { const k = min(1, u); v += (h - v) * k * k * (3 - 2 * k); } } return v;
}
function rough(x, z) {
  const i = floor((x - X0) / CELL), j = floor((z - Z0) / CELL); let v = cliff(x, z) + lamp(x, z); if (i < 0 || j < 0 || i >= NX || j >= NX) return v;
  rows ||= flat(); ebbs ||= ebbing(); const l = rows[j * NX + i]; for (let n = 0; n < l.length; n += 7) { const dx = l[n + 2], dz = l[n + 3], L = l[n + 4], h = l[n + 6], a = x - l[n], b = z - l[n + 1], t = L ? max(0, min(1, (a * dx + b * dz) / L)) : 0, px = a - dx * t, pz = b - dz * t, u = 1 - (px * px + pz * pz) / l[n + 5]; if (u > 0) v += L ? h * u * u * (1 - .34 * (2 * t - 1) * (2 * t - 1)) : h * u * u * (3 - 2 * u); } // a dune: a round crest, highest in its middle
  if (ebbs[j * NX + i]) { const e = ebbAt(x, z); if (e) v += (e.y - v) * max(e.way, e.rock); } return v;
}

// ---- what grows where: the regions of the plan with a ragged border, and in the pines three steps from needles to snow. For the picture only (nature.js: tones, sow)
const wave = (x, z) => 9 * sin(x * .061 + 2 * sin(z * .043)) + 7 * sin(z * .083 + 1.7 * sin(x * .057)) + 3 * sin(x * .21 + z * .17);
const reaches = (x, z) => { const i = floor((x - X0) / CELL), j = floor((z - Z0) / CELL); ebbs ||= ebbing(); return i < 0 || j < 0 || i >= NX || j >= NX || ebbs[j * NX + i] === 1; };
export function toneAt(x, z) {
  const w = wave(x, z), snow = -z - 118 + w - max(0, x + 40) * .22 - max(0, -210 - z) * .1; // more than 0: here lies snow
  if (cliff(x, z) < -.5) return 'sand'; if (reaches(x, z)) { const e = ebbAt(x, z); if (e && e.way > .3 && e.y < -.35) return 'sand'; } if (z > 38 && x < -24) return 'sand';
  let b = '', d = 1e9; for (let i = 0; i < REGIONS.length; i++) { const q = REGIONS[i], e = hypot(q[1] - x - w * .6, q[2] - z + w * .5) - q[3] * .35; if (e < d) { d = e; b = q[0]; } }
  if (b === 'sk_pines' || b === 'sk_snow' || b === 'sk_rime') return snow > 34 ? (b === 'sk_rime' && x + w > 8 ? 'ice' : 'snow') : snow > 12 ? 'thin' : b === 'sk_rime' ? 'frost' : 'sk_pines';
  // within a region paler and darker patches, so that no hill and no meadow is one even colour
  const q = sin(x * .115 + 1.9 * sin(z * .071)) + sin(z * .137 + 1.6 * sin(x * .083)) + .6 * sin(x * .31 - z * .27);
  if (b === 'sk_lamp') return q > .95 ? 'heath_pale' : q < -1 ? 'heath_deep' : q > -.12 && q < .16 ? 'heath_grass' : b;
  if (b === 'sk_stones') return q > .7 ? 'stones_moss' : q < -.9 ? 'stones_heath' : b;
  if (b === 'sk_dunes') return q > .1 ? 'dune_bare' : b;
  return b;
}
export const TONES = { sand: ['#E6CF9A', .96], snow: ['#CFDDFF', .99], thin: ['#BAC4FF', .99], frost: ['#AEC4D6', .92], ice: ['#A9CBDD', .98], sk_wharf: ['#C3BE72', .7], sk_salt: ['#B4BE74', .86], sk_beach: ['#DCCB8A', .85], sk_dunes: ['#DCCB92', .95], dune_bare: ['#EDDAB0', .97], sk_pines: ['#7E8752', .92], sk_shore: ['#9A8D6A', .9], sk_stones: ['#93997C', .9], stones_moss: ['#A3B26E', .88], stones_heath: ['#A08FA8', .9], sk_cliffs: ['#86B056', .75], sk_pools: ['#8FB59A', .82], sk_lamp: ['#A57FC0', .94], heath_pale: ['#CDA3C8', .92], heath_deep: ['#7C5E93', .94], heath_grass: ['#A5AC6C', .88], sk_ebb: ['#7FB08A', .85] };
const WHITE = [255, 252, 244, 255], HEATH = [[196, 120, 190, 255], [170, 104, 186, 255], [222, 150, 200, 255], WHITE];
export const FIELDS = { sand: { tall: .8, thin: .93, rich: -1 }, snow: { tall: .6, thin: .985, rich: -1 }, thin: { tall: .7, thin: .7, rich: -.2 }, frost: { tall: .8, thin: .5, rich: -.05 }, ice: { tall: .5, thin: .985, rich: -1 },
  sk_wharf: { tall: .9, thin: .35, rich: .02, heads: [WHITE, [255, 214, 70, 255]] }, sk_salt: { tall: 1.45, thin: .1, rich: .04, heads: [[214, 170, 220, 255], WHITE] }, sk_beach: { tall: .9, thin: .6, rich: 0 }, sk_dunes: { tall: 1.5, thin: .8, rich: -.1, heads: [[255, 222, 92, 255]] }, dune_bare: { tall: 1.3, thin: .97, rich: -1 }, sk_pines: { tall: .6, thin: .62, rich: -.04, heads: [WHITE, [150, 190, 255, 255]] },
  sk_shore: { tall: .8, thin: .7, rich: -.1 }, sk_stones: { tall: .7, thin: .6, rich: 0, heads: [[196, 176, 246, 255]] }, stones_moss: { tall: 1, thin: .3, rich: .12, heads: [WHITE, [196, 176, 246, 255]] }, stones_heath: { tall: .8, thin: .45, rich: .26, heads: HEATH }, sk_cliffs: { tall: .75, thin: .15, rich: .16, heads: [[255, 170, 196, 255], WHITE, [255, 150, 180, 255]] }, sk_pools: { tall: .8, thin: .45, rich: .02 }, sk_lamp: { tall: .95, thin: .3, rich: .3, heads: HEATH }, heath_pale: { tall: .8, thin: .45, rich: .36, heads: HEATH }, heath_deep: { tall: 1.25, thin: .2, rich: .2, heads: HEATH }, heath_grass: { tall: 1.2, thin: .15, rich: .1, heads: [WHITE, HEATH[2]] }, sk_ebb: { tall: .8, thin: .3, rich: .12, heads: [[170, 200, 255, 255], WHITE] } };
