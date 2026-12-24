// WOLKENTUIN: the shed of scales of Dakko, on the river bank. Three rows of his roof have a hole; the loose scales lie along the water. You lay each one in
// the row of its colour, rub two stones warm, and it is a home again. Asked: ../rules/homes_a.js; what does what: ../habitat.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bench, maker, hex, blend, rock, branch, motes, clamp } from './shapes_a.js';
import { sheet, stone, leaf } from './shells.js';
const { sin, cos, PI, max } = Math, SLOPE = 0.52, HUE = [['#3f8f86', '#a7e0cd'], ['#cf5b3c', '#ffc49a'], ['#4d6aa8', '#b9d0f5']]; // the colours of the scales 0, 1, 2

export function build({ row, look, U, low, ground, step }) {
  const B = bench({ row, look, ground }), m = maker(), bark = hex('#5d4636'), wood = hex('#ab8058'), clay = hex('#8c6a56'), dust = hex('#bfa58a'), straw = hex('#e3c98d'), P = step('place'), H = P.holes, S = step('light').spots.map(s => s.at), y0 = ground(17.9, -20.6), EAVE = H[0].up, Z = H[0].at[1];
  // one scale: a curved shield, its round end to you, going up and away. 1 wide, 1 long
  const shield = (nu = 14, nv = 9) => sheet(nu, nv, (u, v, V) => { const s = (u - 0.5) * 2, end = v < 0.3 ? Math.sqrt(max(0, 1 - Math.pow(1 - v / 0.3, 2))) : 1, w = 0.5 * (0.22 + 0.78 * end); V.set(s * w, 0.17 * (1 - s * s) * Math.min(1, w * 2) + 0.05 * (1 - v), -v); });
  const ink = (a, b, dull = 0) => (x, y, z, raw) => { const w = Math.abs(raw.x) * 2, r = -raw.z; return blend(blend(blend(hex(a), hex(b), 0.25 + 0.5 * raw.y * 4 - r * 0.25), hex(b), r < 0.1 ? 0.75 : Math.abs(((r * 5) % 1) - 0.5) < 0.09 ? 0.45 : w < 0.07 ? 0.4 : 0), clay, dull); };
  const tile = (q, x, y, z, s, c, dull, len = 1) => q.add(shield(low ? 8 : 12, low ? 6 : 8), ink(...c, dull), { at: [x, y, z], size: [s, s * 0.9, s * len], turn: [SLOPE, 0, 0] });
  // the frame: four curved ribs like those of an animal that lies there, a ridge, a floor of straw
  for (const x of [15.25, 17.05, 18.75, 20.55]) { const h = EAVE - 0.06; branch(m, [[0, -0.1, 0.05], [0.0, h * 0.55, 0.1], [0, h, 0], [0, h + 0.62, -1.05], [0, h + 0.72, -1.9], [0, h * 0.8, -2.55], [0, -0.1, -2.75]], 0.09, bark, wood, { thin: 0.75, seg: 18, sides: 7, at: [x, y0, Z] }); rock(m, ground, x + 0.05, Z + 0.12, 0.2, Math.round(x)); }
  for (const [dy, dz, r] of [[-0.08, 0.02, 0.055], [0.67, -1.45, 0.065]]) branch(m, [[-2.95, 0, 0], [-1, 0.05, 0], [1, -0.03, 0], [2.95, 0.03, 0]], r, bark, wood, { thin: 0.85, seg: 10, sides: 6, at: [17.9, y0 + EAVE + dy, Z + dz] });
  // what is left of the roof: the upper rows are whole, the lowest has three holes, with a rim in the colour that fits
  const COLS = [16.2, 17.9, 19.6]; COLS.forEach((x, i) => { const c = HUE[H[i].takes]; for (let r = 0; r < 2; r++) for (const s of [-0.43, 0.43]) tile(m, x + s, y0 + EAVE + 0.4 + r * 0.3, Z - 0.78 - r * 0.55, 0.92, c, 0.25 + 0.2 * ((i + r) % 2)); for (const s of [-1, 1]) m.add(new THREE.SphereGeometry(0.06, 8, 6), c[0], { at: [x + s * 0.72, y0 + EAVE - 0.05, Z + 0.08] }); m.add(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 7), c[1], { at: [x, y0 + EAVE - 0.05, Z + 0.07], turn: [0, 0, PI / 2] }); });
  for (const [x, s] of [[15.18, 0.5], [17.05, 0.42], [18.75, 0.42], [20.62, 0.5]]) tile(m, x, y0 + EAVE + 0.05, Z - 0.05, s, ['#8c6a56', '#d9bd9c'], 0.1, 2);
  for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.2 * Math.sqrt(i); m.add(new THREE.CylinderGeometry(0.016, 0.016, 0.7, 4), blend(wood, straw, 0.45 + 0.13 * (i % 5)).getStyle(), { at: [17.9 + cos(a) * r * 1.45, y0 + 0.03 + 0.002 * i, Z - 1.25 + sin(a) * r * 0.75], turn: [PI / 2, 0, a] }); }
  for (let i = 0; i < 4; i++) m.add(leaf(0.4, 0.05), blend(straw, hex('#7ea04c'), 0.3 * i).getStyle(), { at: [17.5 + 0.25 * i, y0 + 0.1, Z - 1.4], size: [0.6, 0.6, 0.6], turn: [0, i * 1.4, 0] });
  for (const [x, z, s, k] of [[14.4, -20.9, 0.42, 3], [21.3, -21.7, 0.36, 6], [14.6, -22.4, 0.3, 5], [22.7, -18.4, 0.34, 9], [22.5, -16.6, 0.24, 4], [22.9, -19.6, 0.22, 12]]) rock(m, ground, x, z, s, k);
  // a low nest of pebbles under each warm stone
  for (const [x, z] of S) for (let i = 0; i < 7; i++) { const a = i * 0.9; rock(m, ground, x + cos(a) * 0.36, z + sin(a) * 0.36, 0.11 + 0.02 * (i % 3), i + 2, { light: dust, dark: clay, moss: 0 }); }
  B.still(B.mesh(m, { name: 'shed of scales' }));

  const scales = P.things.map((t, i) => { const q = maker(); q.add(shield(20, 12), ink(...HUE[i]), { size: [1.5, 1.25, 1.35], turn: [SLOPE, 0, 0] }).add(new THREE.SphereGeometry(0.07, 9, 6), HUE[i][1], { at: [0, 0.3, -0.18] }); return B.mesh(q, { at: t.at, up: 0.02, name: 'scale ' + i }); });
  // the warm stones: grey with cracks; the cracks and the light in them are a part of their own
  const cold = hex('#564742'), hot = hex('#ffa24d'), mats = [], warm = S.map((p, i) => { const o = B.mesh(maker().add(stone(i + 5, 0.8, 2), (x, y, z, raw) => blend(hex('#6d625c'), hex('#c2ab95'), 0.45 + raw.y * 0.6), { at: [0, 0.2, 0], size: [0.27, 0.27, 0.25] }), { at: p, name: 'warm stone ' + i }), g = maker(); for (let k = 0; k < 5; k++) g.add(new THREE.TorusGeometry(0.262 + 0.004 * k, 0.014, 4, 12, 1.3 + 0.3 * (k % 3)), k % 2 ? '#ffd18a' : '#ff9a4a', { at: [0, 0.21, 0], turn: [k * 0.9 + i, k * 1.7, 0.4 * k], size: [1.02, 0.9, 1] }); const mt = B.bulb('#ffffff'); mt.color.copy(cold); mats.push(mt); const c = new THREE.Mesh(B.keep(g.done()), mt); o.add(c); return o; });
  const lampM = B.bulb('#4a3d38'), lamp = maker(); for (const x of [17.05, 18.75]) lamp.add(new THREE.SphereGeometry(0.11, 10, 8), '#ffd18a', { at: [x, y0 + EAVE - 0.3, Z + 0.02], size: [1, 1.15, 1] }); B.mesh(lamp, { mat: lampM, shadow: false, name: 'lamps' });
  const air = motes(B, U, Array.from({ length: low ? 12 : 20 }, (_, i) => ({ x: 17.9 + 2.3 * sin(i * 2.4), z: Z - 0.4 + 1.3 * cos(i * 2.4), y: y0 + 0.4 + 1.5 * ((i * 0.37) % 1), r: 0.35, c: i % 2 ? '#ffb15e' : '#ffdf9a', s: 0.55 })));
  const pin = B.mesh(maker().add(shield(10, 7), ink(...HUE[0]), { at: [0, -0.03, 0.09], size: [0.22, 0.22, 0.24], turn: [0.7, 0, 0] }), { shadow: false, name: 'pin' }); pin.visible = false; let heat = 0;
  return { group: B.G, pin, things: { place: scales, light: warm }, bodies: [...S.map(([x, z]) => ({ x, z, y: ground(x, z) + 0.4, r: 0.3, h: 0.45 })), ...[15.25, 17.05, 18.75, 20.55].flatMap(x => [{ x, z: Z + 0.05, y: y0 + EAVE, r: 0.12, h: EAVE + 0.1 }, { x, z: Z - 2.6, y: y0 + EAVE, r: 0.14, h: EAVE + 0.1 }])], time: { roof: 1, warm: 4 },
    lit(i, k, kind) { if (kind === 'light') mats[i].color.copy(cold).lerp(hot, clamp(k * 1.4)); }, keep: { warm(k) { heat = k; air.set(k); } }, update(T) { lampM.color.setScalar(0.3 + heat * (0.68 + 0.05 * sin(T * 2.3))); }, dispose: B.dispose };
}
