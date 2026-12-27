// THE DREAM CLIMB: how its pieces look. Round forms with painted points, made here: nothing to load. Everything has +z ahead and its floor on y = 0.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../finds_shapes.js';
import { WALL } from './dream_plan.js';

const { sin, cos, PI, min, max, hypot, sqrt } = Math, TAU = PI * 2, C = h => new THREE.Color(h), mix = (a, b, k) => C(a).lerp(C(b), max(0, min(1, k)));
const GOLD = '#e8b04a', DARK = '#6b4a3a', WOOD = '#9a6a4c', RED = '#b8384a', CREAM = '#fbf0d8', GRASS = '#7fae6a', DEEP = '#4f7f5c', STONE = '#b9b4c8', ROSE = ['#f0a7b8', '#fff1ea', '#d9566e'];
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), rod = (r, h, n = 6, r1 = r) => new THREE.CylinderGeometry(r1, r, h, n, 1), ball = (a = 7, b = 5) => new THREE.SphereGeometry(1, a, b), lathe = (l, k = 20) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), k), hoop = (r, t, a = 5, b = 28, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const dice = n => { let a = n * 9301 + 49297; return () => ((a = (a * 9301 + 49297) % 233280) / 233280); };

function rose(m, x, y, z, s, c) { m.add(ball(6, 4), c, { at: [x, y, z], size: [s, s * .8, s] }).add(ball(5, 3), mix(c, '#8d2440', .35).getStyle(), { at: [x, y + s * .55, z], size: [s * .5, s * .4, s * .5] }); }
export function garden(q) { // a round of the garden, torn out with its earth and its roots
  const m = maker(), r = q.r, R = dice(q.i + 3), c = ROSE[(q.bush || 1) - 1];
  m.add(lathe([[0, -r * .95], [r * .22, -r * .8], [r * .5, -r * .52], [r * .86, -.42], [r, -.16], [r * 1.0, -.03], [r * .96, 0], [0, 0]], 22), (x, y, z) => (y > -.1 ? mix(GRASS, DEEP, .5 + .5 * sin(x * 2.1 + q.i) * cos(z * 1.7)) : mix('#8b6a58', '#4b3a48', -y / r)));
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + q.i, l = .7 + R() * .8; m.add(new THREE.ConeGeometry(.07, l, 4), '#6a5046', { at: [cos(a) * r * .45, -r * .62 - l * .3, sin(a) * r * .45], turn: [PI + .2 * cos(a), 0, .25 * sin(a)] }); }
  for (let z = -r + .7; z < r - .3; z += .95) m.add(rod(.42, .07, 7), mix(STONE, '#dcd6e4', R()).getStyle(), { at: [(R() - .5) * .25, .01, z], turn: [0, R() * 3, 0], size: [1.15, 1, .85] }); // the way over it
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s * (.85 + i * .5), x = sin(a) * (r - .42), z = cos(a) * (r - .42), k = .3 + R() * .12; if (q.door && z > WALL - .7) continue; m.add(ball(7, 5), (X, Y) => mix(DEEP, '#8dbb74', (Y - .1) * 1.6), { at: [x, k * .75, z], size: [k * 1.15, k, k * 1.15] }); for (let j = 0; j < 4; j++) { const b = R() * TAU; rose(m, x + cos(b) * k * .85, k * (.95 + R() * .6), z + sin(b) * k * .85, .11 + R() * .04, c); } }
  const wall = (x0, x1, h) => m.add(box(x1 - x0, h, .4), (x, y) => mix('#8f89a6', STONE, y / h + .15 * sin(x * 7)), { at: [(x0 + x1) / 2, h / 2, WALL] }).add(box(x1 - x0 + .12, .14, .56), '#d6d0e0', { at: [(x0 + x1) / 2, h + .05, WALL] });
  if (q.door) { const s = sqrt(r * r - WALL * WALL); wall(-s, -.86, 2.3); wall(.86, s, 2.3); arch(m, WALL, .86, 2.55, .13); for (const x of [-s + .3, -1.5, 1.5, s - .3]) for (let j = 0; j < 5; j++) rose(m, x + (R() - .5) * .7, 1.1 + R() * 1.4, WALL - .27, .13, c); }
  if (q.last) { arch(m, 2.6, 1.75, 3.9, .24); for (let i = 0; i < 26; i++) { const a = i / 25 * PI, x = -cos(a) * 2.02, y = 2.15 + sin(a) * 2.02; rose(m, x + (R() - .5) * .3, i < 1 || i > 24 ? 1 + R() : y, 2.6 - .28, .17, ROSE[i % 3]); } m.add(rod(2.2, .16, 24), '#d6d0e0', { at: [0, .02, 1.9], size: [1, 1, .62] }); }
  return m.done();
}
function arch(m, z, hx, h, t) { const top = h - hx; for (const s of [-1, 1]) m.add(rod(t, top, 8), GOLD, { at: [s * hx, top / 2, z] }).add(ball(8, 6), GOLD, { at: [s * hx, .08, z], size: [t * 1.6, .16, t * 1.6] }); m.add(hoop(hx, t, 6, 18, PI), GOLD, { at: [0, top, z] }); }
export function step(q) { // a tread of the great stair, with its red runner
  const m = maker(), a = q.hx, b = q.hz; m.add(box(a * 2, .16, b * 2), (x, y, z) => mix(WOOD, DARK, .3 + .3 * sin(x * 9)), { at: [0, -.081, 0] }).add(box(a * 2 - .16, .2, b * 2 - .2), DARK, { at: [0, -.26, 0] }).add(box(a * 1.2, .03, b * 2 + .02), RED, { at: [0, -.002, 0] });
  for (const s of [-1, 1]) m.add(box(.07, .034, b * 2 + .03), GOLD, { at: [s * a * .6, .001, 0] }).add(rod(.05, .62, 6), WOOD, { at: [s * (a - .1), .3, b - .12] }).add(ball(7, 5), GOLD, { at: [s * (a - .1), .66, b - .12], size: [.09, .09, .09] }); return m.done();
}
export function flight(q) { // a piece of the stair as you would walk it: from low, at -z, up to y = 0 at +z
  const m = maker(), n = Math.round(q.len / .62), rise = q.y - q.low, d = q.len / n; for (let i = 0; i < n; i++) { const y = -rise + rise * (i + .72) / n, z = -q.hz + d * (i + .5); m.add(box(q.hx * 2, .3, d + .03), (x, Y) => mix(DARK, WOOD, (Y - y) * 6 + 1), { at: [0, y - .15, z] }).add(box(q.hx * 1.2, .02, d + .035), RED, { at: [0, y + .006, z] }); }
  const l = hypot(rise, q.len), a = Math.atan2(rise, q.len); for (const s of [-1, 1]) { m.add(box(.1, .09, l), GOLD, { at: [s * q.hx, -rise / 2 + .78, 0], turn: [-a, 0, 0] }); for (let i = 0; i <= 4; i++) m.add(rod(.04, .85, 5), CREAM, { at: [s * q.hx, -rise * (1 - i / 4) + .34, -q.hz + q.len * i / 4 * .98 + .03] }); } return m.done();
}
export function clock(q) { // the face of a clock, big enough to stand on: it turns under you
  const m = maker(), r = q.r; m.add(lathe([[0, -.62], [r * .3, -.56], [r * .74, -.36], [r, -.2], [r, 0], [r * .93, .0], [0, 0]], 28), (x, y, z) => { const d = hypot(x, z) / r; return y < -.03 ? mix('#7d5a3c', GOLD, y + 1) : d > .9 ? C(GOLD) : mix('#fff8e6', '#f3dfc0', d); }).add(hoop(r - .05, .07, 5, 30), GOLD, { turn: [PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, k = i % 3 ? .55 : 1; m.add(box(.07 + .07 * k, .024, .2 + .2 * k), '#4a3a58', { at: [sin(a) * r * .76, .008, cos(a) * r * .76], turn: [0, a, 0] }); }
  for (const [l, w, a] of [[.62, .13, .5], [.42, .2, 2.7]]) m.add(box(w, .03, r * l), '#4a3a58', { at: [sin(a) * r * l * .42, .022, cos(a) * r * l * .42], turn: [0, a, 0] }).add(new THREE.ConeGeometry(w * 1.3, w * 2.4, 4), '#4a3a58', { at: [sin(a) * r * (l * .92 + .02), .02, cos(a) * r * (l * .92 + .02)], turn: [PI / 2, 0, -a], size: [1, 1, .2] }); m.add(rod(.17, .08, 10), RED, { at: [0, .03, 0] }); return m.done();
}
export function bed(q) { // a big old bed: its head at the side you go to is low, so you see where you fly
  const m = maker(), a = q.hx, b = q.hz; m.add(box(a * 2 + .1, .3, b * 2 + .1), (x, y) => mix(DARK, WOOD, y * 3 + 1.6), { at: [0, -.5, 0] }).add(ball(16, 8), (x, y, z) => (z < b * .42 ? ((Math.floor(x * 2.4 + 20) + Math.floor(z * 2.4 + 20)) % 2 ? C('#f2b5c0') : C('#fbe3d8')) : C(CREAM)), { at: [0, -.24, 0], size: [a * 1.12, .3, b * 1.1] }).add(box(a * 2, .34, b * 2), (x, y, z) => (z < b * .42 ? C('#e594a6') : C(CREAM)), { at: [0, -.23, 0] });
  for (const s of [-1, 1]) m.add(ball(9, 6), '#ffffff', { at: [s * a * .46, .04, b * .72], size: [a * .4, .13, .3] }); for (const [z, h] of [[b + .06, .62], [-b - .06, .3]]) { m.add(box(a * 2, h, .1), WOOD, { at: [0, h / 2 - .35, z] }); for (const s of [-1, 1]) m.add(rod(.08, h + .75, 7), DARK, { at: [s * a, h / 2 - .55, z] }).add(ball(8, 6), GOLD, { at: [s * a, h - .12, z], size: [.13, .13, .13] }); } return m.done();
}
export const FLAMES = 8, flameAt = (q, i) => { const a = (i + .5) / FLAMES * TAU; return [sin(a) * (q.r + .22), .5, cos(a) * (q.r + .22)]; };
export function lamp(q) { // the chandelier: a round of wood in a ring of brass, candles outside it
  const m = maker(), r = q.r; m.add(lathe([[0, -.5], [.25, -.42], [r * .6, -.24], [r, -.2], [r, 0], [0, 0]], 24), (x, y, z) => (y < -.03 ? mix('#8a6233', GOLD, y + 1) : mix(WOOD, '#c08a5e', .5 + .5 * sin(hypot(x, z) * 9)))).add(hoop(r, .09, 6, 28), GOLD, { turn: [PI / 2, 0, 0] }).add(ball(9, 7), GOLD, { at: [0, -.62, 0], size: [.26, .3, .26] });
  for (let i = 0; i < FLAMES; i++) { const [x, , z] = flameAt(q, i); m.add(rod(.05, .34, 6), CREAM, { at: [x, .2, z] }).add(rod(.13, .05, 8, .16), GOLD, { at: [x, .03, z] }).add(new THREE.ConeGeometry(.045, .15, 5), '#ffd46a', { at: [x, .44, z] }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + PI / 6; m.add(rod(.02, 6.4, 3), '#ffdf94', { at: [sin(a) * r * .5, 3.1, cos(a) * r * .5], turn: [-cos(a) * r / 6.2, 0, sin(a) * r / 6.2] }); } m.add(rod(.025, 9, 3, .004), '#ffdf94', { at: [0, 10.6, 0] }); return m.done();
}
export function leaf(w, h, s = 1, whole = false) { // a leaf of a door, its hinge at x = 0, it reaches to x = w * s. whole: round on both sides, else half of a round door
  const m = maker(); m.add(new THREE.ShapeGeometry(shape(w, h, s, whole), 1), (x, y) => mix('#7a4a5c', '#b56f7c', y / h), { at: [0, 0, .05] }).add(new THREE.ShapeGeometry(shape(w, h, -s, whole), 1), (x, y) => mix('#7a4a5c', '#b56f7c', y / h), { turn: [0, PI, 0], at: [0, 0, -.05] });
  for (const z of [-.07, .07]) { for (const y of [.2, .5]) m.add(hoop(w * .24, .028, 4, 14), GOLD, { at: [w * .5 * s, y * h, z] }); m.add(ball(7, 5), GOLD, { at: [w * .86 * s, h * .36, z], size: [.07, .07, .05] }); } return m.done();
}
function shape(w, h, s, whole) { const g = new THREE.Shape(), r = whole ? w / 2 : w, n = whole ? 12 : 8; g.moveTo(0, 0); g.lineTo(0, h - r); for (let i = 1; i <= n; i++) { const a = i / n * (whole ? PI : PI / 2); g.lineTo(s * (r - r * cos(a)), h - r + r * sin(a)); } g.lineTo(s * w, 0); return g; }

export function arena(r) { // the round floor of the Uninvited: the face of a clock with thirteen hours, roses along its edge, open to the side you come from (+z)
  const m = maker(), R = dice(5), N = 13; m.add(lathe([[0, -3.4], [r * .3, -3.1], [r * .62, -2.3], [r * .9, -1.2], [r, -.5], [r, 0], [r * .955, 0], [r * .93, -.0], [r * .66, 0], [r * .64, 0], [r * .3, 0], [0, 0]], 52), (x, y, z) => { const d = hypot(x, z) / r; return y < -.03 ? mix('#4b3a5c', '#a98a68', 1 + y / 2.6) : d > .945 ? C(GOLD) : d > .65 ? mix('#efe4ea', '#cfc3dc', .5 + .5 * sin(Math.atan2(x, z) * N)) : d > .6 ? C('#d9b468') : mix('#8f84b4', '#b9aed2', d * 1.6); });
  for (let i = 0; i < N; i++) { const a = i / N * TAU, k = i % 3 ? .6 : 1; m.add(box(.34 + .3 * k, .03, 1.2 + 1.2 * k), '#4a3a68', { at: [sin(a) * r * .8, .012, cos(a) * r * .8], turn: [0, a, 0] }); }
  for (let i = 0; i < 34; i++) { const a = (i + .5) / 34 * TAU; if (cos(a) > .93) continue; const k = .55 + R() * .3, x = sin(a) * (r - .5), z = cos(a) * (r - .5); m.add(ball(7, 5), (X, Y) => mix('#3d6a62', '#86b0a0', Y / k), { at: [x, k * .7, z], size: [k * 1.7, k, k * 1.2], turn: [0, a, 0] }); for (let j = 0; j < 3; j++) { const b = R() * TAU; rose(m, x + cos(b) * k, k * (1 + R() * .5), z + sin(b) * k * .8, .2 + R() * .06, ROSE[(i + j) % 3]); } }
  return m.done();
}

// many shapes in one: [[geometry, matrix], ...]
export function merged(l) {
  let n = 0, k = 0; for (const [g] of l) { n += g.attributes.position.count; k += g.index.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint32Array(k), v = new THREE.Vector3(), N = new THREE.Matrix3(); n = k = 0;
  for (const [g, M] of l) { N.getNormalMatrix(M); const a = g.attributes; for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M).toArray(pos, (n + i) * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize().toArray(nor, (n + i) * 3); } col.set(a.color.array, n * 3); for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.getX(i) + n; n += a.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
}

// The golden thread: over all the pieces in one line (at = which piece, 3.5 = halfway from 3 to 4), and the threads they hang on (thin: 0 at the top)
export function thread(P) {
  const pts = P.map(q => new THREE.Vector3(q.x, q.kind === 'flight' ? (q.y + q.low) / 2 + 1.5 : q.y + 1.25, q.z)), way = new THREE.CatmullRomCurve3(P.flatMap((q, i) => { const a = pts[i], b = pts[i + 1]; return b ? [a, a.clone().lerp(b, .5).add(new THREE.Vector3(0, q.kind === 'bed' ? 2 : .5, 0))] : [a]; }), false, 'catmullrom', .5);
  const pos = [], at = [], thin = [], idx = [], n = (P.length - 1) * 10, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3(), W = .032;
  for (let i = 0; i <= n; i++) { way.getPoint(i / n, a); way.getPoint(min(1, i / n + .001), b); if (i < n) d.subVectors(b, a).normalize(); s.set(d.z, 0, -d.x).normalize(); u.crossVectors(d, s); for (const [p, q] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { pos.push(a.x + (s.x * p + u.x * q) * W, a.y + (s.y * p + u.y * q) * W, a.z + (s.z * p + u.z * q) * W); at.push(i / n * (P.length - 1)); thin.push(1); } if (i) for (let k = 0; k < 4; k++) { const e = (i - 1) * 4 + k, f = (i - 1) * 4 + (k + 1) % 4; idx.push(e, f, e + 4, f, f + 4, e + 4); } }
  for (const q of P) { if (q.kind === 'lamp' || q.sway) continue; const many = q.kind === 'garden' ? 3 : q.kind === 'clock' ? 3 : 4; for (let i = 0; i < many; i++) { const c = many === 4 ? [[1, 1], [-1, 1], [-1, -1], [1, -1]][i] : [sin(i * TAU / 3 + PI), cos(i * TAU / 3 + PI)], lx = c[0] * (q.hx - .05), lz = c[1] * (q.hz - .05), x = q.x + lx * cos(q.h) + lz * sin(q.h), z = q.z - lx * sin(q.h) + lz * cos(q.h), y = q.kind === 'flight' && c[1] < 0 ? q.low : q.y, w = .018; for (const [ax, az] of [[w, 0], [0, w]]) { const e = pos.length / 3; pos.push(x - ax, y, z - az, x + ax, y, z + az, x - ax, y + 15, z - az, x + ax, y + 15, z + az); at.push(-9, -9, -9, -9); thin.push(.9, .9, 0, 0); idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } } }
  const g = new THREE.BufferGeometry(), f = (l, k) => new THREE.Float32BufferAttribute(l, k); g.setAttribute('position', f(pos, 3)); g.setAttribute('at', f(at, 1)); g.setAttribute('thin', f(thin, 1)); g.setIndex(idx); return { g, way };
}
