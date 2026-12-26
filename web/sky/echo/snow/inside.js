// WOLKENTUIN, the palace of ice: the inside. The great hall (floor, columns, walls, galleries, ceiling, lamps) and the sky terrace with the seat of the moon.
//   ZONES of castle.js: floor(m), hall(m), sky(m), each a row of small works; what they paint is one sheet, assets/snow_inside.webp (art/sky/snow/inside_sheet.py)
//   const I = createInside(K, ice.u)   I.dress(name, mesh)   I.after(hang)   I.time(T, mode)   I.dispose()
//   The hall lights itself: cool light through the ice, warm light of the lamps (worked out once, per corner), a shine that moves with you. The floor is a mirror: first of all the
//   hall is drawn upside down, under the floor; then the floor as half clear ice over it. So no second picture is needed, and everything else covers it as usual.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { LIFT } from './cues.js';
import { mix, clamp, smooth, dice, EXTRA } from './shapes.js';
import { AXIS, WELL, GATE, LEVEL } from './castle_plan.js';
import { GROWTH } from './ice.js';

const { sin, cos, PI, abs, min, max, hypot, floor, sqrt, ceil } = Math, TAU = PI * 2, D = PI / 180, SIDES = [-1, 1];
// where each picture lies on the sheet: x, y, w, h in dots of 1024. The same list as in inside_sheet.py
const CELLS = { lotus: [0, 0, 512, 512], tile: [512, 0, 256, 256], screen: [768, 0, 256, 512], moonwin: [512, 256, 256, 256], mural: [0, 512, 384, 512], coffer: [384, 512, 256, 256], shaft: [384, 768, 256, 256], petal: [640, 512, 192, 256], ice: [832, 512, 192, 192], gold: [832, 704, 192, 64], frieze: [640, 768, 384, 128], rail: [640, 896, 192, 128], moon: [832, 896, 192, 128] };
const X0 = -9.6, X1 = 9.6, Z0 = -9.3, Z1 = 5.6, Y0 = LEVEL.hall, FL = 4.225, G0 = 9, G1 = 9.42, TOP = 13.48, AZ = AXIS.z, COLS = [3.9, .3, -3.3, -6.9], BAY = (Z1 - Z0) / 6, DOME = 15.3;
const WHITE = [1, 1, 1], tone = (k, w = 0) => [k * (1 + w), k, k * (1 - w)];

// what every zone needs beside the builder: which picture a corner wears, what stands in the mirror
function brush(m) {
  const runs = [], back = []; let cell = 'ice', from = 0, t0 = -1; const close = () => { if (m.corners > from) runs.push([from, m.corners, cell]); from = m.corners; };
  const b = { wear(c) { close(); cell = c; return b; }, mirror(on) { if (on) t0 = m.tris; else if (t0 >= 0) { back.push([t0, m.tris]); t0 = -1; } return b; } };
  m.finish = g => { close(); const U = g.attributes.uv, F = g.attributes.aFx, P = g.attributes.position, N = g.attributes.normal, E = .003;
    for (const [a, z, c] of runs) { const [x, y, w, h] = CELLS[c]; for (let i = a; i < z; i++) U.setXY(i, (x + w * mix(E, 1 - E, clamp(U.getX(i)))) / 1024, 1 - (y + h * mix(1 - E, E, clamp(U.getY(i)))) / 1024); }
    for (let i = 0; i < P.count; i++) F.array[i * 4 + 3] = 255 * warmth(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); g.userData.back = back; };
  return b;
}
// how much lamplight comes to a place: the great lotus, the two of the galleries, lanterns; above: the crown of lights round the terrace
const LAMPS = [[0, 10.6, AZ, 7.4, 1], [-8.4, 11.6, -1.6, 3.2, .7], [8.4, 11.6, -1.6, 3.2, .7], ...SIDES.flatMap(s => COLS.map(z => [s * 7.05, 7.9, z - 1.8, 2.6, .62])), ...[-4.7, 4.7].map(x => [x, 8.2, -7, 2.9, .75]), [0, 27.9, 2.2, 2.6, .8], ...[6.5, 11, 15.5, 20, 24.5].map(y => [0, y, WELL.z + 1.6, 2.4, .5]), [-5.35, 1.1, 15.3, 1.7, .8], [5.35, 1.1, 15.3, 1.7, .8]];
function warmth(x, y, z, a, b, c) { let s = 0; for (const [X, Y, Z, R, k] of LAMPS) { const dx = X - x, dy = Y - y, dz = Z - z, d = hypot(dx, dy, dz) || 1, f = (dx * a + dy * b + dz * c) / d; s += k * (.36 + .64 * max(0, f)) / (1 + (d / R) ** 2 * 3); } return clamp(s * .95) ** 1.25; }

// ---------------------------------------------------------------- small works
const ring = (m, x, z, y, r0, r1, n, { up = true, u = 1, v0 = 0, v1 = 1, y1 = y, nv = 1, turn = 0, part = 4 } = {}) => { for (let i = 0; i < n; i++) m.grid(part, nv, (p, w) => { const a = turn + (i + p) / n * TAU, r = mix(r0, r1, w); return [x + sin(a) * r, mix(y, y1, w), z + cos(a) * r]; }, { flip: up, uv: (p, w) => [p * u, mix(v0, v1, w)] }); }; // a flat or upright ring of n equal pictures
const petals = (m, name, x, y, z, r, n, l, wide, bend, { r0 = 0, r1 = 1, turn = 0, open = false, time = null, nv = 3, tilt = 0, drop = 0 } = {}) => { // bend(w) -> [out, up], both in lengths of the petal
  for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, s = sin(a), c = cos(a); m.piece(name, mix(r0, r1, i / n), [x + s * r, y - drop, z + c * r], time); m.open = open; m.grid(2, nv, (u, w) => { const k = (u - .5) * 2, h = l * wide * sin(PI * min(.985, w * .82 + .12)) ** .8 * k, [o, q] = bend(w), e = r + l * o - k * k * l * wide * .3, Y = y + l * q + tilt * k; return [x + s * e + c * h, Y, z + c * e - s * h]; }); m.open = false; } };
const gem = (m, x, y, z, r, h) => m.lathe(x, z, 4, [[0, y - h], [r, y], [0, y + h * .55]], { flat: true, turn: x * 3 + z });
// a panel in a wall: a deep frame and the picture behind it. at(u, v, d) gives the place: u, v metres, d metres into the wall
function panel(m, b, at, w, h, pic, { edge = .16, deep = .22, face = null, gold = true } = {}) {
  const q = (u0, v0, u1, v1, d0, d1 = d0) => [at(u0, v0, d0), at(u1, v0, d0), at(u1, v1, d1), at(u0, v1, d1)]; b.wear(pic); m.quad(...q(0, 0, w, h, deep));
  b.wear('ice'); const i = m.ink; i(() => tone(.62, .04)); m.quad(at(0, 0, 0), at(w, 0, 0), at(w, 0, deep), at(0, 0, deep)); m.quad(at(0, h, deep), at(w, h, deep), at(w, h, 0), at(0, h, 0)); m.quad(at(0, 0, 0), at(0, 0, deep), at(0, h, deep), at(0, h, 0)); m.quad(at(w, 0, deep), at(w, 0, 0), at(w, h, 0), at(w, h, deep));
  if (gold) { b.wear('gold'); const e = edge * .5; for (const [a, c, d, f] of [[-e, -e, w + e, 0], [-e, h, w + e, h + e], [-e, 0, 0, h], [w, 0, w + e, h]]) m.quad(...q(a, c, d, f, -.03)); } i(() => WHITE);
}
const strip = (m, at, u0, u1, v0, v1, n, d = 0) => { for (let i = 0; i < n; i++) { const a = mix(u0, u1, i / n), b = mix(u0, u1, (i + 1) / n); m.quad(at(a, v0, d), at(b, v0, d), at(b, v1, d), at(a, v1, d)); } };

// ---------------------------------------------------------------- the floor: a great lotus frozen in clear dark ice, cracked ice with plum blossom round it
export const floorZone = m => { const b = brush(m); m.ink(() => WHITE).fx(0, 1); return [
  () => { b.wear('lotus'); m.piece('floor', 0, p => [p[0] * .4, FL - .02, AZ + (p[2] - AZ) * .4]); ring(m, 0, AZ, FL + .006, 2.82, 7.1, 10, { part: 5, nv: 2 });
    b.wear('moon').mirror(false); m.piece('floor', 0, [0, 4.1, AZ], { t0: EXTRA.pane.hall, sec: 1.2 }); ring(m, 0, AZ, FL, 0, 2.84, 10, { part: 3 }); },
  () => { b.wear('tile'); const n = 8, k = 6, w = (X1 - X0) / n, d = (Z1 - Z0) / k; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const x = X0 + i * w, z = Z1 - j * d; if ([[x, z], [x + w, z], [x + w, z - d], [x, z - d]].every(([a, c]) => hypot(a, c - AZ) < 7)) continue; m.piece('floor', .2 + .6 * hypot(x + w / 2, z - d / 2 - AZ) / 12, [x + w / 2, FL - .03, z - d / 2]); const o = (i * 3 + j) % 4, t = [(u, v) => [u, v], (u, v) => [v, 1 - u], (u, v) => [1 - u, 1 - v], (u, v) => [1 - v, u]][o]; m.quad([x, FL, z], [x + w, FL, z], [x + w, FL, z - d], [x, FL, z - d], { uv: t }); }
    for (let i = 0; i < 3; i++) { const x = -3.6 + i * 2.4; m.piece('floor', .9, [x + 1.2, FL - .03, -10.9]); m.quad([x, FL, Z0], [x + 2.4, FL, Z0], [x + 2.4, FL, WELL.z], [x, FL, WELL.z]); } b.wear('ice'); m.ink(() => tone(.55)); m.lathe(0, WELL.z, 12, [[3.7, FL], [0, FL]], { from: .25, to: .75 }); m.ink(() => WHITE); },
]; };
export const discZone = m => { const b = brush(m); b.wear('moon'); m.ink(() => WHITE).fx(.2, .2).piece('floor', 0, [0, 0, 0], { t0: 54, sec: 2.4 }); ring(m, 0, 0, .032, 0, 2.8, 10, { part: 3 }); b.wear('frieze'); ring(m, 0, 0, -.2, 2.76, 2.8, 8, { up: true, y1: .03 }); b.wear('ice'); m.lathe(0, 0, 28, [[0, -.22], [2.76, -.2]]); };

// ---------------------------------------------------------------- the great hall
const SIDE = s => (u, v, d = 0) => [s * (9.36 + d), v, s < 0 ? Z1 - u : Z0 + u], BACK = (u, v, d = 0) => [u, v, -9.08 - d], FRONT = (u, v, d = 0) => [-u, v, 5.4 + d];
export const hallZone = m => { const b = brush(m); m.ink(() => WHITE).fx(0, .2); return [
  ...COLS.flatMap((z, j) => SIDES.map((s, e) => () => { // a column: it stands in a lotus, clouds climb round it, above it opens like a fan of ice
    const x = s * 5.6, t = EXTRA.col(j * 2 + e), q = { t0: t.t0, sec: t.sec }, late = d => ({ t0: t.t0 + d, sec: max(.3, t.sec - d) }), low = p => [mix(x, p[0], .4), 4.1, mix(z, p[2], .4)]; b.mirror(true);
    b.wear('ice'); m.piece('cols', 0, low, q); m.lathe(x, z, 12, [[.66, 4.2], [.68, 4.42], [.52, 4.5], [.6, 4.72], [.43, 4.95]]);
    b.wear('shaft'); for (let i = 0; i < 3; i++) m.lathe(x, z, 12, [[.42 - i * .014, 4.95 + i * 1.8], [.406 - i * .014, 6.75 + i * 1.8]], { turn: i * .2 }); b.mirror(false);
    b.wear('gold'); m.lathe(x, z, 12, [[.4, 10.32], [.54, 10.4], [.54, 10.5], [.4, 10.58]]); m.lathe(x, z, 12, [[.43, 4.9], [.5, 4.96], [.43, 5.02]]);
    b.wear('petal'); petals(m, 'cols', x, 4.32, z, .56, 9, .82, .3, w => [.34 * sin(w * 2.4), .72 * w - .12 * w * w], { time: late(.3) });
    b.mirror(true); petals(m, 'cols', x, 10.45, z, .4, 10, 3.05, .17, w => [.44 * w * w + .06 * w, .985 * w - .02], { time: late(1.1), nv: 4, turn: .2 }); b.mirror(false);
    petals(m, 'cols', x, 10.4, z, .42, 10, 1.6, .26, w => [.6 * w * w + .08 * w, .9 * w - .18 * w * w], { time: late(1.2), turn: .2 + PI / 10 }); })),
  ...SIDES.map(s => () => { const at = SIDE(s); b.mirror(true); // the long walls: six windows below, six moons above
    for (let i = 0; i < 6; i++) { const u = i * BAY, mid = u + BAY / 2, foot = at(mid, 4.1); m.piece('walls', .1 + i / 9, p => [p[0], 4.1, mix(foot[2], p[2], .6)]); const inner = (a, c, d = 0) => at(u + a, c, d); panel(m, b, (a, c, d) => inner(a + .24, c + 4.5, d), BAY - .48, 4.0, 'screen');
      b.wear('ice'); for (const [a, c, d, e] of [[0, 4.2, .24, 9], [BAY - .24, 4.2, BAY, 9], [.24, 4.2, BAY - .24, 4.5], [.24, 8.5, BAY - .24, 9]]) m.quad(inner(a, c), inner(d, c), inner(d, e), inner(a, e));
      m.piece('walls', .4 + i / 12, p => [p[0], 9.2, mix(foot[2], p[2], .6)]); b.wear('moonwin'); m.quad(inner(.19, 10.2, .1), inner(BAY - .19, 10.2, .1), inner(BAY - .19, 12.3, .1), inner(.19, 12.3, .1)); b.wear('ice'); m.quad(inner(0, 9.4), inner(BAY, 9.4), inner(BAY, 9.7), inner(0, 9.7)); m.quad(inner(0, 10.2, .1), inner(.19, 10.2, .1), inner(.19, 12.3, .1), inner(0, 12.3, .1)); m.quad(inner(BAY - .19, 10.2, .1), inner(BAY, 10.2, .1), inner(BAY, 12.3, .1), inner(BAY - .19, 12.3, .1)); m.quad(inner(0, 12.3, .1), inner(BAY, 12.3, .1), inner(BAY, 12.75, .02), inner(0, 12.75, .02));
      b.wear('frieze'); m.quad(inner(0, 9.7), inner(BAY, 9.7), inner(BAY, 10.24, -.05), inner(0, 10.24, -.05)); m.quad(inner(0, 12.72, -.05), inner(BAY, 12.72, -.05), inner(BAY, 13.5, -.2), inner(0, 13.5, -.2)); }
    b.mirror(false); b.wear('shaft'); for (let i = 0; i <= 6; i++) { const u = clamp(i * BAY, .14, 14.76), p = at(u, 0); m.piece('walls', .1 + i / 9, [p[0], 4.1, p[2]]); for (const [y, Y] of [[4.2, 6.6], [6.6, 9], [9.42, 11.46], [11.46, 13.5]]) m.lathe(p[0] + s * .04, p[2], 6, [[.17, y], [.17, Y]]); } }),
  () => { // the wall of the gate, seen from inside
    const P = PI - Math.asin(2.1 / GATE.r); b.wear('ice').mirror(true); m.piece('walls', .1, p => [p[0], 4.1, p[2]]); m.grid(36, 3, (u, w) => { const f = (u * 2 - 1) * P, k = u < .25 ? [-9.6, mix(Y0, 13.5, u * 4)] : u > .75 ? [9.6, mix(13.5, Y0, (u - .75) * 4)] : [mix(-9.6, 9.6, (u - .25) * 2), 13.5]; return [mix(sin(f) * GATE.r, k[0], w), mix(GATE.y + cos(f) * GATE.r, k[1], w), 5.42]; }, { flip: true, uv: (u, w) => [abs((u * 8) % 2 - 1), w] });
    b.wear('frieze'); for (let i = 0; i < 8; i++) m.grid(4, 1, (u, w) => { const f = ((i + u) / 8 * 2 - 1) * P, r = mix(2.62, 3.2, w); return [sin(f) * r, max(4.2, GATE.y + cos(f) * r), 5.34 - .06 * w]; }, { flip: true }); b.wear('gold'); for (const r of [2.62, 3.24]) m.grid(36, 4, (u, w) => { const f = (u * 2 - 1) * P, a = w * TAU, R = r + .06 * cos(a); return [sin(f) * R, max(4.2, GATE.y + cos(f) * R), 5.3 + .06 * sin(a)]; }); m.ink(() => WHITE);
    b.wear('moonwin'); for (const s of SIDES) for (const [x, y, r] of [[5.9, 10.9, 1.45], [8.3, 6.7, .95]]) { m.piece('walls', .6, [s * x, y, 5.45]); const c = -s * x; m.quad(FRONT(c - r, y - r, -.03), FRONT(c + r, y - r, -.03), FRONT(c + r, y + r, -.03), FRONT(c - r, y + r, -.03)); } b.mirror(false);
    b.wear('frieze'); m.piece('walls', .7, p => [p[0], 13, p[2]]); strip(m, FRONT, X0, X1, 12.72, 13.5, 8, -.06); },
  () => { b.mirror(true); for (const s of SIDES) { // beside the way up: the crane that comes home over the mountains; above, two windows
      const L = s < 0 ? -7.16 : 3.72, at = (u, v, d) => { const k = s < 0 ? L + 3.44 - u : L + u; return BACK(k, v, d); }; m.piece('walls', .5, p => [p[0], 4.1, p[2]]); panel(m, b, (u, v, d) => at(u + .06, v + 4.32, d), 3.3, 4.4, 'mural', { deep: .12, edge: .2 }); b.wear('ice'); { const A = s < 0 ? -9.6 : 7.1, B = A + 2.5; m.quad(BACK(A, 4.2), BACK(B, 4.2), BACK(B, 9), BACK(A, 9)); }
      m.quad(BACK(L, 4.2, .02), BACK(L + 3.44, 4.2, .02), BACK(L + 3.44, 4.34, .02), BACK(L, 4.34, .02)); m.quad(BACK(L, 8.7, .02), BACK(L + 3.44, 8.7, .02), BACK(L + 3.44, 9, .02), BACK(L, 9, .02)); m.piece('walls', .8, p => [p[0], 9.4, p[2]]);
      const M = s < 0 ? -9.6 : 3.6; m.quad(BACK(M, 9.42, .16), BACK(M + 6, 9.42, .16), BACK(M + 6, 13.5, .16), BACK(M, 13.5, .16)); for (let i = 0; i < 3; i++) panel(m, b, (u, v, d) => BACK(M + .16 + i * 1.95 + u, 9.62 + v, d - .06), 1.72, 3.44, 'screen', { deep: .16 }); }
    b.mirror(false).wear('shaft'); for (const s of SIDES) { m.piece('walls', .5, [s * 3.6, 4.1, -9.1]); for (const [y, Y] of [[4.2, 6.6], [6.6, 9], [9.42, 11.46], [11.46, 13.5]]) m.lathe(s * 3.6, -9.05, 10, [[.26, y], [.26, Y]]); }
    b.mirror(true).wear('ice'); m.ink((x, y) => tone(mix(.9, .5, clamp((y - 4) / 9)))).fx(0, .5).piece('walls', .5, p => [p[0], 4, p[2]]); m.lathe(0, WELL.z, 8, [[3.8, 4], [3.8, 14]], { from: .25, to: .75 }); m.ink(() => WHITE).fx(0, .2); b.mirror(false); // only for the mirror (deep .5): what lies behind the way up
    // over the opening a hanging lattice with a curved edge, twice: under the gallery and under the ceiling
    b.wear('rail'); for (const [y, h, z] of [[9.02, .62, -9.02], [13.5, .8, -9.05]]) for (let i = 0; i < 6; i++) { const a = -3.4 + i * 6.8 / 6, c = a + 6.8 / 6, low = x => y - h * (.75 + .9 * (abs(x) / 3.4) ** 3); m.piece('gallery', .8, [(a + c) / 2, y, z]); m.grid(3, 1, (u, w) => { const x = mix(a, c, u); return [x, mix(low(x), y, w), z]; }, { uv: (u, w) => [u, 1 - w] }); } },
  () => { // the galleries: a carved edge, boxes of ice under them, a fringe of icicles
    for (const s of SIDES) { const a = s * 7.2; b.mirror(true); for (let i = 0; i < 6; i++) { const z0 = Z1 - i * BAY, z1 = z0 - BAY, c = [s * 9.6, 9.1, (z0 + z1) / 2], O = s > 0 ? [z1, z0] : [z0, z1]; m.piece('gallery', i / 8, c); b.wear('frieze'); m.quad([a, 8.72, s > 0 ? z0 : z1], [a, 8.72, s > 0 ? z1 : z0], [a, G1 + .02, s > 0 ? z1 : z0], [a, G1 + .02, s > 0 ? z0 : z1]); b.wear('coffer'); m.quad([a, 8.98, z0], [s * 9.4, 8.98, z0], [s * 9.4, 8.98, z1], [a, 8.98, z1]); b.wear('tile'); m.quad([s * 7.2, G1, z0], [s * 9.5, G1, z0], [s * 9.5, G1, z1], [s * 7.2, G1, z1]); }
      b.mirror(false).wear('petal'); for (let i = 0; i < 40; i++) { const z = Z1 - .2 - i * 12.45 / 40, l = .3 + .26 * abs(sin(i * 2.1)); m.piece('gallery', .3 + i / 60, [a, 8.74, z]); m.tri([a, 8.74, z + .15], [a, 8.74, z - .15], [a, 8.74 - l, z]); } }
    b.mirror(true); for (let i = 0; i < 6; i++) { const x = -7.2 + i * 2.4, X = x + 2.4; m.piece('gallery', .7 + i / 24, [x + 1.2, 9.1, -9.2]); b.wear('frieze'); m.quad([x, 8.72, -7.1], [X, 8.72, -7.1], [X, G1 + .02, -7.1], [x, G1 + .02, -7.1]); b.wear('coffer'); m.quad([x, 8.98, -7.1], [X, 8.98, -7.1], [X, 8.98, -9.3], [x, 8.98, -9.3]); b.wear('tile'); m.quad([x, G1, -7.1], [X, G1, -7.1], [X, G1, -9.3], [x, G1, -9.3]); }
    b.mirror(false).wear('petal'); for (let i = 0; i < 46; i++) { const x = -7.05 + i * 14.1 / 45, l = .3 + .26 * abs(sin(i * 1.7)); m.piece('gallery', .8, [x, 8.74, -7.1]); m.tri([x - .15, 8.74, -7.1], [x + .15, 8.74, -7.1], [x, 8.74 - l, -7.1]); } },
  () => { for (const s of SIDES) rail(m, b, 'gallery', [s * 7.3, 9.4, 5.4], [s * 7.3, 9.4, -6.95], .95, 8, .3, .9); rail(m, b, 'gallery', [-7.2, 9.4, -7.2], [7.2, 9.4, -7.2], .95, 9, .6, 1); },
  () => { // the ceiling: boxes of ice, and in the middle it climbs in three rings to a moon
    const T = { t0: 62.8, sec: 1.8 }; b.wear('coffer'); const n = 15, k = 12, w = (X1 - X0) / n, d = (Z1 - Z0) / k; for (let j = 0; j < k; j++) { m.piece('eaves', 0, p => [p[0], 13.5, p[2]], T); for (let i = 0; i < n; i++) { const x = X0 + i * w, z = Z1 - j * d; if ([[x, z], [x + w, z], [x + w, z - d], [x, z - d]].every(([a, c]) => hypot(a, c - AZ) < 7)) continue; m.quad([x, TOP, z - d], [x + w, TOP, z - d], [x + w, TOP, z], [x, TOP, z]); } }
    b.mirror(true).wear('lotus'); m.piece('eaves', 0, p => [p[0], 13.5, p[2]], T); ring(m, 0, AZ, TOP - .02, 5, 7.06, 10, { up: false, v0: .5, v1: .99 });
    const L = [[5, TOP - .02], [4.85, 14.05], [4.2, 14.1], [4.05, 14.65], [3.45, 14.7], [3.3, 15.25], [3, DOME]]; for (let i = 0; i < 6; i++) { b.wear(i % 2 ? 'petal' : 'frieze'); const [r0, y0] = L[i], [r1, y1] = L[i + 1]; ring(m, 0, AZ, y0, r0, r1, i % 2 ? 30 : 10, { up: false, y1, part: i % 2 ? 1 : 4, turn: i * .1, v0: i % 2 ? .95 : 0, v1: i % 2 ? .1 : 1 }); }
    b.wear('moon'); m.piece('eaves', 0, [0, DOME, AZ], { t0: 66.6, sec: 1.1 }); ring(m, 0, AZ, DOME, 0, 3.05, 10, { up: false, part: 3 }); b.mirror(false);
    b.wear('gold'); for (const [r, y] of [[5.02, TOP - .03], [4.2, 14.08], [3.45, 14.68]]) m.lathe(0, AZ, 40, [[r + .08, y], [r, y - .08], [r - .08, y], [r, y + .06], [r + .08, y]]); m.ink(() => WHITE); },
  () => greatLamp(m, b),
  () => { for (const s of SIDES) small(m, b, s * 8.4, 11.75, -1.6, 13.45, 1, .7); for (const [x, y, z] of LANTERNS) small(m, b, x, y, z, 8.98, .52, .9); },
]; };
export const LANTERNS = [...SIDES.flatMap(s => COLS.map(z => [s * 7.05, 7.85, z - 1.8])), [-5.4, 8, -8.1], [5.4, 8, -8.1], [-2.2, 8, -8.1], [2.2, 8, -8.1]].filter(([, , z]) => z > -8.6);

// a railing: cracked ice between posts that end in a bud
function rail(m, b, name, A, B, h, n, r0, r1, bud = .13) {
  const L = hypot(B[0] - A[0], B[2] - A[2]), dx = (B[0] - A[0]) / L, dz = (B[2] - A[2]) / L, p = (t, y, o = 0) => [mix(A[0], B[0], t) - dz * o, A[1] + y, mix(A[2], B[2], t) + dx * o];
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n; m.piece(name, mix(r0, r1, a), p((a + c) / 2, 0)); b.wear('rail'); m.quad(p(a, .05), p(c, .05), p(c, h - .06), p(a, h - .06)); b.wear('ice'); m.quad(p(a, h - .08, .09), p(c, h - .08, .09), p(c, h, .06), p(a, h, .06)); m.quad(p(c, h - .08, -.09), p(a, h - .08, -.09), p(a, h, -.06), p(c, h, -.06)); m.quad(p(a, h, .06), p(c, h, .06), p(c, h, -.06), p(a, h, -.06)); }
  for (let i = 0; i <= n; i++) { const q = p(i / n, 0); m.piece(name, mix(r0, r1, i / n), q); b.wear('ice'); m.lathe(q[0], q[2], 6, [[.12, q[1]], [.09, q[1] + h + .06]]); b.wear('petal'); m.lathe(q[0], q[2], 6, [[.08, q[1] + h + .06], [bud, q[1] + h + .18], [.07, q[1] + h + .32], [0, q[1] + h + .46]]); }
}
// a small lotus on a cord
function small(m, b, x, y, z, up, k, r) { b.wear('petal'); petals(m, 'lamps', x, y - .3 * k, z, .1 * k, 8, .72 * k, .3, w => [.62 * sin(w * 1.75), .72 * w - .3 * sin(w * PI) + .1], { r0: r * .8, r1: r }); m.piece('lamps', r, [x, up, z]); m.lathe(x, z, 6, [[0, y - .62 * k], [.16 * k, y - .28 * k], [.2 * k, y + .05 * k], [0, y + .42 * k]]); b.wear('ice'); m.lathe(x, z, 3, [[.018, y + .3 * k], [.018, up]]); gem(m, x, y - .86 * k, z, .07 * k, .17 * k); }
// the great lotus: four wreaths of petals over each other, the lowest one nine metres wide, with strings of clear drops. The three inner ones open for the disc (uOpen)
function greatLamp(m, b) {
  const W = [[4.25, 9.75, 26, 1.55, 0, false], [2.95, 10.75, 20, 1.4, .3, true], [2.05, 11.65, 14, 1.2, .55, true], [1.2, 12.45, 10, 1, .75, true]];
  for (const [r, y, n, l, k, open] of W) { b.mirror(true).wear('petal'); petals(m, 'lamps', 0, y, AZ, r - .1, n, l, .27, w => [.5 * sin(w * 1.9) - .16 * w, .92 * w - .34 * sin(w * PI) + .1 * w * w], { r0: k, r1: k + .25, open, turn: k * 2 });
    petals(m, 'lamps', 0, y + .06, AZ, r - .22, n, l * .72, .27, w => [.12 * sin(w * 2) - .3 * w * w, .95 * w], { r0: k, r1: k + .25, open, turn: k * 2 + PI / n }); b.mirror(false).wear('gold'); m.piece('lamps', k, [0, y + 1.5, AZ]); m.open = open ? 'ring' : false; m.tube(n * 2, q => [sin(q * TAU) * (r - .12), y, AZ + cos(q * TAU) * (r - .12)], .075, 5); b.wear('ice');
    for (let i = 0; i < n; i++) { const a = k * 2 + (i + .5) / n * TAU, c = k * 2 + (i + 1.5) / n * TAU, R = r - .1, len = (i % 2 ? .62 : .95) * (open ? .6 : 1); m.piece('lamps', min(1, k + .2), [sin(a) * R, y, AZ + cos(a) * R]); m.open = open ? 'ring' : false; for (let j = 0; j < (open ? 2 : 3); j++) gem(m, sin(a) * R, y - .22 - j * len * .34, AZ + cos(a) * R, .055 + (j === (open ? 1 : 2)) * .035, .13 + (j === (open ? 1 : 2)) * .08);
      if (!open) for (let j = 1; j < 5; j++) { const f = j / 5, e = mix(a, c, f), S = r + .42; gem(m, sin(e) * S, y + .28 - 1.6 * f * (1 - f), AZ + cos(e) * S, .05, .1); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + k, R = max(3.3, r * .85), f = q => [sin(a) * mix(r - .12, R, q), mix(y, r > 4 ? 14.1 : 15.2, q), AZ + cos(a) * mix(r - .12, R, q)]; m.piece('lamps', k, f(.3)); m.open = open ? 'ring' : false; m.tube(1, f, .022, 3); } m.open = false; }
}

// ---------------------------------------------------------------- the sky terrace: a moon in an open lotus, and the seat of her who came home
export const skyZone = m => { const b = brush(m), Y = LEVEL.sky; m.ink(() => WHITE).fx(0, .2); return [
  () => { b.wear('lotus'); m.piece('sky', 0, p => [p[0] * 1.02, 25.6, p[2]]); ring(m, 0, AZ, Y + .012, 2.82, 4.62, 10, { part: 4, v0: 0, v1: .43 }); b.wear('frieze'); ring(m, 0, AZ, Y + .012, 4.62, 4.72, 14, { up: true, y1: 25.7, v0: 1, v1: 0, part: 3 }); b.wear('ice'); m.lathe(0, AZ, 32, [[2.82, 25.55], [4.72, 25.7]]);
    m.piece('sky', 0, [0, Y, AZ], { t0: LIFT.t1 - .05, sec: .06 }); m.lathe(0, AZ, 24, [[0, 25.6], [2.84, 25.56]]); b.wear('moon'); ring(m, 0, AZ, Y + .016, 0, 2.84, 10, { part: 3 }); },
  () => { b.wear('petal'); petals(m, 'sky', 0, 25.62, AZ, 4.5, 16, 2.1, .4, w => [.62 * sin(w * 2.1) - .06 * w, .86 * w * w - .1 * w], { r0: .3, r1: .8, turn: 11.25 * D, nv: 4 }); petals(m, 'sky', 0, 25.4, AZ, 4.2, 16, 2.0, .4, w => [.8 * sin(w * 1.7), .5 * w * w - .14 * w], { r0: .3, r1: .8, nv: 3 }); }, // it holds the terrace like a flower
  () => { for (let i = 0; i < 16; i++) if (i !== 8) { const a = 22.5 * i * D, c = a + 22.5 * D, P = (e, y) => [4.45 * sin(e), Y + y, AZ + 4.45 * cos(e)], q = P(a, 0); m.piece('sky', .3 + abs(i / 16 - .5), q); b.wear('ice'); m.lathe(q[0], q[2], 7, [[.17, Y], [.1, Y + .16], [.085, Y + .66], [.15, Y + .76]]); b.wear('petal'); m.lathe(q[0], q[2], 7, [[.1, Y + .74], [.19, Y + .92], [.12, Y + 1.1], [0, Y + 1.3]]); if (i !== 7) { b.wear('rail'); m.grid(2, 1, (u, w) => P(mix(a, c, u), mix(.08, .64, w))); b.wear('ice'); m.grid(2, 1, (u, w) => { const e = mix(a, c, u), r = 4.39 + .12 * w; return [r * sin(e), Y + .67, AZ + r * cos(e)]; }); } } },
  () => { m.piece('sky', .5, [0, 25.8, -6]); b.wear('ice'); m.box(-.85, 25.8, -9.4, .85, Y + .008, -5.95, 'ft'); m.quad([-.85, 25.8, -9.4], [.85, 25.8, -9.4], [.85, 25.8, -5.95], [-.85, 25.8, -5.95], { flat: true }); b.wear('tile'); for (let i = 0; i < 2; i++) m.quad([-.85, Y + .01, -5.95 - i * 1.72], [.85, Y + .01, -5.95 - i * 1.72], [.85, Y + .01, -7.67 - i * 1.72], [-.85, Y + .01, -7.67 - i * 1.72]); for (const s of SIDES) rail(m, b, 'sky', [s * .95, Y, -6.1], [s * .95, Y, -8.8], .65, 2, .5, 1, .11); },
  () => { // the seat: two wings of a crane, made of feathers of ice, hold a small moon. It stands against the rail, where nobody could walk before either
    const z = 2.42, T = r => ({ t0: 69.4 + r * .9, sec: .7 }), wing = [[.1, 3.0, 0], [.34, 2.95, .1], [.6, 2.75, .2], [.86, 2.45, .3], [1.08, 2.05, .4], [1.24, 1.6, .52], [1.32, 1.15, .66]];
    b.wear('petal'); for (const s of SIDES) wing.forEach(([x, h, r], i) => { m.piece('sky', 0, [s * .3, Y + .5, z + .3], T(r)); const lean = .1 + i * .11, w0 = .2; m.grid(2, 4, (u, w) => { const k = (u - .5) * 2, wd = w0 * sin(PI * min(.98, .16 + w * .8)) ** .7; return [s * (x * mix(.45, 1, w) + lean * w * w + k * wd * cos(lean)), Y + .45 + (h - .45) * w - k * s * lean * .2, z + .34 + .02 * i + .22 * w * w - .05 * k * k]; }); });
    b.wear('moon'); m.piece('sky', 0, [0, Y + .8, z + .3], T(.5)); for (let i = 0; i < 10; i++) m.grid(2, 1, (u, w) => { const a = (i + u) / 10 * TAU, r = .52 * w; return [sin(a) * r, Y + 1.72 + cos(a) * r, z + .26]; }); b.wear('gold'); m.tube(24, q => [sin(q * TAU) * .55, Y + 1.72 + cos(q * TAU) * .55, z + .25], .045, 5);
    m.ink(() => WHITE); m.piece('sky', 0, [0, Y, z + .2], T(0)); b.wear('frieze'); m.quad([.72, Y, z - .22], [-.72, Y, z - .22], [-.66, Y + .42, z - .2], [.66, Y + .42, z - .2]); b.wear('ice'); m.box(-.7, Y, z - .2, .7, Y + .44, z + .4, 'bfk'); m.ink(() => [1.1, .8, .84]); m.lathe(0, z + .06, 12, [[.62, Y + .43], [.66, Y + .5], [.5, Y + .56], [0, Y + .57]]); m.ink(() => WHITE); // a cushion of rose
    b.wear('shaft'); for (const s of SIDES) { m.piece('sky', 0, [s * .7, Y, z + .2], T(.2)); m.tube(8, q => { const a = q * 4.6; return [s * .74, Y + .44 + .32 * min(1, q * 3) + (q > .33 ? .1 * sin(a) : 0), z + .34 - .5 * q + (q > .6 ? .06 * cos(a * 2) : 0)]; }, q => mix(.09, .07, q), 6); b.wear('petal'); gem(m, s * .74, Y + .98, z - .16, .09, .15); b.wear('shaft'); } },
]; };

// ---------------------------------------------------------------- the wide stairs before the gate and the round stairs at the end of the hall (one mesh, seen from inside and outside)
export const stairZone = m => { const b = brush(m); m.ink(() => WHITE).fx(0, .2); const Q = [[4.2, 7], [9.1, 12], [17.2, 20.1], [25.9, 40]], way = (g, y) => abs(((g + 540) % 360 + 360) % 360 - 180) <= 36 && Q.some(([a, c]) => y > a - 1.3 && y < c); return [
  () => { for (let i = 0; i < 14; i++) { const z = 15 - i * .5, y = i * .3; for (const s of SIDES) { const a = s < 0 ? -5 : 1.2, c = s < 0 ? -1.2 : 5; m.piece('stair', i / 13, [s * 3.1, y - .3, z + .5]); for (let k = 0; k < 2; k++) { const A = mix(a, c, k / 2), B = mix(a, c, (k + 1) / 2); b.wear('frieze'); m.quad([A, y, z], [B, y, z], [B, y + .3, z], [A, y + .3, z]); b.wear('ice'); m.quad([A, y + .3, z], [B, y + .3, z], [B, y + .3, z - .5], [A, y + .3, z - .5], { uv: (u, w) => [u, (i % 4 + w) / 4] }); } b.wear('gold'); m.quad([a, y + .305, z + .02], [c, y + .305, z + .02], [c, y + .305, z - .05], [a, y + .305, z - .05]); } } },
  () => { const f = t => [15.05 - t * 7, t * 4.2 + .36], L = [[0, .3, 'shaft'], [.3, .7, 'mural'], [.7, 1, 'shaft']]; for (const [t0, t1, c] of L) { m.piece('stair', t0, [0, t0 * 4.2 - .1, 15.4 - t0 * 7]); b.wear(c); m.grid(2, 2, (u, w) => { const [z, y] = f(mix(t0, t1, w)); return [mix(-1.12, 1.12, u), y, z]; }); b.wear('gold'); for (const s of SIDES) m.grid(1, 1, (u, w) => { const [z, y] = f(mix(t0, t1, w)); return [s * 1.16 + (u - .5) * .1, y + .02, z]; }); for (const t of [t0, t1]) m.grid(1, 1, (u, w) => { const [z, y] = f(t + (w - .5) * .016); return [mix(-1.2, 1.2, u), y + .02, z]; }); } b.wear('frieze'); m.piece('stair', 0, [0, -.1, 15.2]); m.quad([-1.2, 0, 15.06], [1.2, 0, 15.06], [1.2, .37, 15.05], [-1.2, .37, 15.05]); }, // a carved slab lies in the middle: the crane over the waves
  () => { b.wear('ice'); const S = [[5.95, -.1, 1], [5.78, .45, 0], [5.62, .82, 0], [5.3, 1, 0], [5.02, .82, 0], [5.06, .5, 0], [5, -.1, 0]]; for (const s of SIDES) { for (let i = 0; i < 8; i++) { m.piece('stair', i / 7.5, [s * 5.4, i / 8 * 4.2 - .2, 15.3 - i * .875]); m.grid(6, 1, (u, w) => { const k = min(5, floor(u * 6 + 1e-6)), f = u * 6 - k, A = S[k], B = S[k + 1], t = (i + w) / 8, y = t * 4.2, q = p => (p[2] ? 0 : y + p[1] + (p[1] > .7 ? .07 * sin(t * 30 + s) : 0)); return [s * mix(A[0], B[0], f), mix(q(A), q(B), f), 15 - t * 7]; }, { flip: s < 0 }); } b.wear('petal'); petals(m, 'stair', s * 5.35, .1, 15.3, .3, 9, .9, .36, w => [.36 * sin(w * 2.4), .8 * w], { r0: 0, r1: .1 }); m.lathe(s * 5.35, 15.3, 8, [[.3, .2], [.42, .8], [.22, 1.25], [0, 1.6]]); b.wear('ice'); } }, // rails like a lip of water that froze, a lotus lamp at their foot
  () => { for (let i = 1; i <= 61; i++) { const a = (-45 + 30 * i) * D, y = 4.2 + .36 * i, w = 17 * D, P = (r, f, h) => [sin(a + f) * r, y - h, WELL.z + cos(a + f) * r]; m.piece('spiral', i / 61, [sin(a) * .7, y - .4, WELL.z + cos(a) * .7]); b.wear('tile'); m.grid(2, 1, (u, k) => P(mix(.8, 3.36, k), mix(-w, w, u), 0), { flip: true }); b.wear('ice'); m.grid(2, 1, (u, k) => P(mix(.8, 3.36, k), mix(-w, w, u), .3)); b.wear('frieze'); m.quad(P(3.36, -w, .3), P(3.36, w, .3), P(3.36, w, 0), P(3.36, -w, 0)); m.quad(P(.8, -w, .3), P(3.36, -w, .3), P(3.36, -w, 0), P(.8, -w, 0)); b.wear('gold'); m.quad(P(.8, -w, -.006), P(3.36, -w, -.006), P(3.36, -w * .82, -.006), P(.8, -w * .82, -.006)); if (!way(-45 + 30 * i, y)) { b.wear('rail'); m.grid(2, 1, (u, k) => { const g = a + (u - .5) * 30 * D; return [sin(g) * 3.42, y + (u - .5) * .36 + mix(.02, .92, k), WELL.z + cos(g) * 3.42]; }); } } },
  () => { b.wear('shaft'); for (let k = 0; k < 10; k++) { const y0 = mix(4.2, 27.4, k / 10), y1 = mix(4.2, 27.4, (k + 1) / 10); m.piece('spiral', k / 10, [0, y0 - .1, WELL.z]); for (const h of [0, .5]) m.lathe(0, WELL.z, 6, [[.82, y0], [.82, y1]], { from: h, to: h + .5 }); } b.wear('petal'); petals(m, 'spiral', 0, 27.3, WELL.z, .6, 12, 1.5, .28, w => [.5 * w * w, .9 * w], { r0: 1, r1: 1 }); m.piece('spiral', 1, [0, 27.3, WELL.z]); m.lathe(0, WELL.z, 10, [[.9, 27.4], [.6, 28], [0, 28.7]]); },
  () => { for (let j = 0; j < 24; j++) { const g = (j * 15 + 540) % 360 - 180, a = j * 15 * D, x = 3.6 * sin(a), z = WELL.z + 3.6 * cos(a); for (const [lo, hi] of abs(g) <= 30 ? [[7, 9.1], [12, 17.2], [20.1, 25.9]] : [[4.2, 10], [10, 16], [16, 22], [22, 27.2]]) { m.piece('spiral', clamp((lo - 4.2) / 23) * .9 + .1, [x, lo - .1, z]); b.wear('ice'); m.lathe(x, z, 5, [[.13, lo], [.07, mix(lo, hi, .3)], [.07, mix(lo, hi, .7)], [.13, hi]]); if (abs(g) <= 30) { b.wear('petal'); gem(m, x, lo - .1, z, .11, .3); } } }
    b.wear('gold'); for (const [y, f] of [[6.9, 1], [9.2, 1], [12, 1], [17.3, 1], [20.1, 1], [25.9, 1], [27.3, .17]]) for (let i = 0; i < 8; i++) { const q = f === 1 ? 0 : 30 * D, s = q + i / 8 * (TAU - q * 2), e = q + (i + 1) / 8 * (TAU - q * 2); m.piece('spiral', clamp((y - 4.2) / 23), [sin(s) * 3.6, y - .1, WELL.z + cos(s) * 3.6]); m.tube(3, k => { const g = mix(s, e, k); return [sin(g) * 3.6, y, WELL.z + cos(g) * 3.6]; }, .1, 4); } },
]; };

// ---------------------------------------------------------------- how it is lit
const VERT = `attribute vec3 aAnchor, aBirth, color; attribute vec4 aFx; uniform float uT, uMelt, uOpen; varying float vEdge, vGlow, vY, vWarm, vClear; varying vec2 vU; varying vec3 vW, vN, vC;
void main() { vec3 transformed = position; ${GROWTH}
  #ifndef MIRROR
    if ( abs( aFx.y - .5 ) < .01 ) transformed = vec3( 0. );
  #endif
  vWarm = aFx.w; vClear = aFx.y; vU = uv; vC = color; vN = normal; vec4 q = modelMatrix * vec4( transformed, 1. ); vW = q.xyz;
  #ifdef MIRROR
    q.y = ${(FL * 2).toFixed(3)} - q.y; vW.y = transformed.y;
  #endif
  gl_Position = projectionMatrix * viewMatrix * q; }`;
const FRAG = pars => `${pars}
uniform sampler2D map; uniform float uLit; uniform vec3 uLamp; varying float vEdge, vGlow, vY, vWarm, vClear; varying vec2 vU; varying vec3 vW, vN, vC;
void main() { vec4 t = texture2D( map, vU ); float g = clamp( ( t.a - .06 ) / .94, 0., 1. ), on = smoothstep( 0., 2.5, uLit - vY );
  vec3 cool = mix( vec3( .56, .68, .82 ), vec3( .15, .24, .52 ), skNight ), warm = vec3( 1.25, .80, .42 ) * mix( .5, 1.2, skNight ) * on;
  #ifdef MIRROR
    vec3 c = t.rgb * vC * ( cool * .55 + warm * vWarm ) + t.rgb * g * mix( .55, 1., skNight ) * mix( .25, 1., on );
    gl_FragColor = vec4( mix( c, vec3( .03, .10, .2 ) * cool, 1. - exp( - max( 0., vW.y - ${FL} ) * .05 ) ), 1. ); // the higher it is, the deeper it lies in the ice
  #else
    vec3 N = normalize( vN ) * ( gl_FrontFacing ? 1. : -1. ), V = normalize( cameraPosition - vW ), R = reflect( - V, N ); float f = 1. - max( dot( N, V ), 0. ); f *= f * f;
    vec3 L = uLamp - vW; float s = max( dot( R, normalize( L ) ), 0. ); s *= s; s *= s; s *= s; float h = s * s; 
    vec3 c = t.rgb * vC * ( cool * ( .74 + .26 * N.y ) + warm * vWarm );
    c += t.rgb * g * mix( .6, 1.12, skNight ) * mix( .22, 1., on );                       // what shines by itself
    c += f * mix( cool * .4, vec3( 1., .82, .6 ) * .34, smoothstep( -.2, .9, R.y ) * on ); // ice is bright at its edges
    c += ( s * .16 + h * h * .75 ) * warm;                                                // the lamp in the ice: it moves with you
    vec3 p = vW * 7.; vec3 i = floor( p ); float r = fract( sin( dot( i, vec3( 12.99, 78.23, 37.72 ) ) ) * 43758.5 ), d = length( fract( p ) - .5 ); c += step( .965, r ) * smoothstep( .16, .02, d ) * pow( .5 + .5 * sin( r * 900. + dot( V, vec3( 21., 17., 25. ) ) * 3. + skTime * .7 ), 8. ) * 1.3; // sparks of frost
    c += vec3( .30, .62, .85 ) * vEdge * .3;
    gl_FragColor = vec4( skFog( c, vW ), 1. );
    #ifdef FLOOR
      float m = 1. - abs( V.y ); gl_FragColor.a = 1. - mix( .22, .58, m * m ) * vClear;
    #endif
  #endif
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const HVERT = `attribute vec4 aAt; attribute vec3 aCol; attribute vec2 aHow; uniform float uT, uLit, skTime, skNight; varying vec2 q; varying vec3 vC; varying float vK;
void main() { q = position.xy; vK = aHow.y; vec3 p = aAt.xyz; float a = 1.;
  if ( aHow.y > .5 ) { float t = skTime * .16 + aAt.x * 3.; p += vec3( sin( t * 1.3 + aAt.z ) * .5, mod( aAt.y * 7. - skTime * .11, 8.6 ) - ( aAt.y - 4.4 ), cos( t + aAt.x ) * .5 ); a = pow( .5 + .5 * sin( skTime * 1.7 + aAt.x * 40. ), 5. ); }
  vC = aCol * a * smoothstep( aHow.x, aHow.x + 1.5, uT ) * mix( .12, 1., smoothstep( 0., 2.5, uLit - aAt.y ) ) * mix( .55, 1., skNight ); vec4 m = modelViewMatrix * vec4( p, 1. ); m.xy += q * aAt.w; m.z += aAt.w * .5; gl_Position = projectionMatrix * m; }`;
const HFRAG = `varying vec2 q; varying vec3 vC; varying float vK; void main() { float r = length( q ); if ( r > 1. ) discard; float d = 1. - r; d = vK > .5 ? d * d * d + smoothstep( .3, .0, r ) : d * d * .8 + pow( d, 7. ) * .6; gl_FragColor = vec4( vC * d, 0. );
  #include <colorspace_fragment>
}`;

let sheet = null; // one picture for everybody who asks
const picture = () => (sheet ||= new Promise(ok => { const t = new THREE.TextureLoader().load(new URL('../../assets/snow_inside.webp', import.meta.url).href, () => ok(t), undefined, () => { sheet = null; ok(null); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }));

export function createInside(K, u) {
  const node = typeof document === 'undefined', blank = new THREE.DataTexture(new Uint8Array([170, 205, 222, 40]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true; const map = { value: blank }, H = K.places.H, own = [], g = K.look.glsl || { pars: '', uniforms: {} }; let mirror = null, halo = null, gone = false;
  const make = (lamp, more = {}) => { const m = new THREE.ShaderMaterial({ name: 'snow inside', vertexShader: VERT, fragmentShader: FRAG(g.pars), side: THREE.DoubleSide, uniforms: { ...g.uniforms, ...u, map, uLamp: { value: new THREE.Vector3(H.x + lamp[0], lamp[1], H.z + lamp[2]) } }, ...more }); own.push(m); return m; };
  const hall = make([0, 10.5, AZ]), ground = make([0, 10.5, AZ], { defines: { FLOOR: 1 }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), sky = make([0, 28, 2.4]);
  return {
    ready: node ? Promise.resolve() : picture().then(t => { if (t && !gone) map.value = t; }),
    material: name => ({ sky, floor: ground }[name] || hall),
    after(mesh, hang) { // the second look at the hall, in the floor; the halos of the lamps and the frost in the air
      mesh.floor.renderOrder = -9; const G = mesh.hall.geometry, tag = new Set(G.userData.back.flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i))), when = G.userData.when, first = G.userData.order, I = [], w = []; for (let i = 0; i < when.length; i++) if (tag.has(first[i])) { w.push(when[i]); for (let k = 0; k < 3; k++) I.push(G.index.getX(i * 3 + k)); }
      const M = new THREE.BufferGeometry(); for (const n in G.attributes) M.setAttribute(n, G.attributes[n]); M.setIndex(new THREE.BufferAttribute(G.index.array instanceof Uint32Array ? new Uint32Array(I) : new Uint16Array(I), 1)); M.userData = { lite: { full: I.length, forms: [] }, when: w }; M.boundingSphere = G.boundingSphere; M.name = 'snow mirror';
      mirror = hang('mirror', M, make([0, 10.5, AZ], { defines: { MIRROR: 1 }, })); mirror.renderOrder = -10;
      const P = [], A = [], C = [], W = [], J = [], put = (x, y, z, s, c, t, k = 0) => { const n = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(a, b, 0); A.push(x, y, z, s); C.push(...c); W.push(t, k); } J.push(n, n + 1, n + 2, n, n + 2, n + 3); }, gold = k => [.95 * k, .58 * k, .24 * k];
      for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; put(sin(a) * 4.25, 10.2, AZ + cos(a) * 4.25, 1.15, gold(.34), 61); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(sin(a) * 2.5, 11.5, AZ + cos(a) * 2.5, 1.3, gold(.26), 62); } put(0, 11, AZ, 6.2, gold(.17), 62); for (const s of SIDES) put(s * 8.4, 11.8, -1.6, 1.7, gold(.5), 63); for (const [x, y, z] of LANTERNS) put(x, y, z, 1, gold(.5), 63);
      for (let i = 0; i < 16; i++) if (i !== 8) { const a = 22.5 * i * D; put(4.45 * sin(a), 27.2, AZ + 4.45 * cos(a), .5, gold(.42), 71); } put(0, 27.92, 2.55, 1.7, [.55, .5, .42], 71); const R = dice(77); for (let i = 0; i < (K.low ? 60 : 110); i++) put(-9 + R() * 18, 4.6 + R() * 8.4, -8.8 + R() * 14, .035 + R() * .04, [.8, .95, 1.1], 60, 1);
      const Q = new THREE.BufferGeometry(); Q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); Q.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 4)); Q.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); Q.setAttribute('aHow', new THREE.Float32BufferAttribute(W, 2)); Q.setIndex(J); Q.boundingSphere = G.boundingSphere; Q.userData.lite = { full: J.length, forms: [] }; Q.name = 'snow halo';
      const m = new THREE.ShaderMaterial({ name: 'snow halo', vertexShader: HVERT, fragmentShader: HFRAG, uniforms: { ...g.uniforms, uT: u.uT, uLit: u.uLit }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }); own.push(m); halo = hang('halo', Q, m); halo.renderOrder = 5;
    },
    dispose() { gone = true; for (const m of own) m.dispose(); blank.dispose(); },
  };
}
