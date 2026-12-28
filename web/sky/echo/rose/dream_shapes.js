// THE DREAM CLIMB: how its pieces look. Simple forms, painted with the one sheet of dream_paint.js; the roses are cut out of it, in a mesh of their own (hedge). Everything has +z ahead and its floor on y = 0.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { WALL } from './dream_plan.js';
import { put } from './dream_paint.js';

const { sin, cos, PI, min, max, hypot, sqrt, abs } = Math, TAU = PI * 2, C = h => new THREE.Color(h), mix = (a, b, k) => C(a).lerp(C(b), max(0, min(1, k))), V = (x, y, z) => new THREE.Vector3(x, y, z);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), rod = (r, h, n = 6, r1 = r) => new THREE.CylinderGeometry(r1, r, h, n, 1), ball = (a = 7, b = 5) => new THREE.SphereGeometry(1, a, b), lathe = (l, k = 20) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), k), hoop = (r, t, a = 5, b = 28, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const flat = (r, n = 24) => { const g = new THREE.CircleGeometry(r, n); g.rotateX(-PI / 2); return g; }, cloth = (nu, nv, f) => { const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) P.setXYZ(i, ...f(1 - U.getX(i), 1 - U.getY(i))); g.computeVertexNormals(); return g; };
const dice = n => { let a = n * 9301 + 49297; return () => ((a = (a * 9301 + 49297) % 233280) / 233280); }, fold = x => abs(((x % 2) + 2) % 2 - 1); // fold: to and fro over a picture, so that it has no seam

// Puts forms together in one. add(form, cell of the sheet, { at, turn, size, tint, uv }): tint a colour or f(x, y, z) -> colour, the paint is multiplied with it; uv(u, v, raw point) -> where on the cell, else as the form has it
export function maker() {
  const pos = [], nor = [], col = [], uvs = [], idx = []; let n = 0; const M = new THREE.Matrix4(), N = new THREE.Matrix3(), p = V(), q = V();
  return {
    add(g, cell, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], tint = '#ffffff', uv = null } = {}) {
      M.compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(...size)); N.getNormalMatrix(M); const P = g.attributes.position, O = g.attributes.normal, U = g.attributes.uv, one = typeof tint === 'function' ? null : C(tint);
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const a = U ? U.getX(i) : 0, b = U ? 1 - U.getY(i) : 0; uvs.push(...put(cell, ...(uv ? uv(a, b, p) : [a, b]))); p.applyMatrix4(M); q.fromBufferAttribute(O, i).applyMatrix3(N).normalize(); const c = one || tint(p.x, p.y, p.z); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); col.push(c.r, c.g, c.b); }
      const I = g.index; for (let i = 0; i < (I ? I.count : P.count); i++) idx.push(n + (I ? I.getX(i) : i)); n += P.count; g.dispose(); return this;
    },
    get size() { return n; },
    done() { const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(col, 3)); g.setAttribute('uv', f(uvs, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; },
  };
}
// one leafy picture: it stands at p, looks to `out`, and its light is that of a round bush and not of a board
function card(m, cell, [x, y, z], w, h, yaw, lean, tint) { const g = new THREE.PlaneGeometry(w, h); m.add(g, cell, { at: [x, y, z], turn: [lean, yaw, 0], tint }); }
const cards = m => { const add = m.add; return Object.assign(m, { add(g, c, o) { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const v = V(g.attributes.position.getX(i) * .9, .75, .55).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return add.call(m, g, c, o); } }); };

export function garden(q) { // a round of the garden, torn out with its earth
  const m = maker(), r = q.r, R = dice(q.i + 3), GR = q.last ? 28 : 24;
  m.add(lathe([[.02, -r * .98], [r * .2, -r * .8], [r * .5, -r * .52], [r * .86, -.46], [r, -.2], [r * .985, 0]], GR), 'earth', { uv: (u, v) => [fold(u * 8), v * .97], tint: (x, y) => mix('#8a7a9a', '#ffffff', 1 + y / r * 1.1) }).add(flat(r * .985, GR), 'grass', { uv: (u, v, p) => [abs(p.x) / r, abs(p.z) / r], tint: (x, y, z) => mix('#ffffff', '#a9b8c8', hypot(x, z) / r) });
  for (let z = -r + .7; z < r - .3; z += .95) m.add(rod(.42, .07, 8), 'stone', { at: [(R() - .5) * .25, .01, z], turn: [0, R() * 3, 0], size: [1.15, 1, .85], uv: (u, v) => [.3 + u * .24, .34 + v * .16], tint: mix('#d8d4ea', '#ffffff', R()).getStyle() }); // the way over it
  for (const s of [-1, 1]) if (!q.door) m.add(hoop(r - .4, .13, 5, 9, 1.72), 'white', { turn: [PI / 2, 0, s > 0 ? -.86 : PI - .86], at: [0, .22, 0], size: [1, 1, 2.6], tint: '#3c6b50' }); // the dark heart of the hedge
  const wall = (x0, x1, h) => m.add(box(x1 - x0, h, .4), 'stone', { at: [(x0 + x1) / 2, h / 2, WALL], tint: (x, y) => mix('#9c98b4', '#ffffff', y / h) }).add(box(x1 - x0 + .12, .14, .56), 'white', { at: [(x0 + x1) / 2, h + .05, WALL], tint: '#dcd6ec' });
  if (q.door) { const s = sqrt(r * r - WALL * WALL); wall(-s, -.86, 2.3); wall(.86, s, 2.3); arch(m, WALL, .86, 2.55, .13); }
  if (q.last) { arch(m, 2.6, 1.75, 3.9, .24); m.add(rod(2.2, .16, 24), 'stone', { at: [0, .02, 1.9], size: [1, 1, .62], uv: (u, v) => [fold(u * 3), fold(v * 3)] }); }
  return m.done();
}
export function hedge(q, m) { // its roses and its roots, all cut out: together in one mesh, see dream_climb.js
  const r = q.r, R = dice(q.i + 7), c = 'rose' + (q.bush || 1), a = cards(maker()), n = Math.round(r * 3.1), k = q.last ? 1.25 : 1;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const b = s * (.86 + 1.7 * (i + .5) / n), x = sin(b), z = cos(b), h = (.86 + R() * .34) * k, w = 1.12 * k; if (q.door && z * r > WALL - .7) continue; for (const o of [-1, 1]) card(a, c, [x * (r - .4 + o * .2), h * .44, z * (r - .4 + o * .2)], w * 1.1, h, b + (o < 0 ? PI : 0) + (i % 2 ? .62 : -.62) + (R() - .5) * .3, -.22 - R() * .16, mix('#c4cfe2', '#ffffff', R()).getStyle()); }
  for (let i = 0; i < 9; i++) { const b = i / 9 * TAU + q.i, l = r * (.62 + R() * .3); card(a, 'roots', [sin(b) * r * .8, -.4 - l / 2, cos(b) * r * .8], r * .75, l, b, .32, mix('#8f86a8', '#d8cfe0', R()).getStyle()); }
  if (q.door) { const s = sqrt(r * r - WALL * WALL); for (const x of [-s + .45, -1.5, 1.5, s - .45]) for (let j = 0; j < 2; j++) card(a, c, [x, .7 + j * .95, WALL - .27], 1.25, 1.35, PI, 0, '#ffffff'); }
  if (q.last) for (const o of [-1, 1]) { for (let i = 0; i < 13; i++) { const b = (i + .5) / 13 * PI, x = -cos(b) * 2.0, y = 2.15 + sin(b) * 2.0; a.add(new THREE.PlaneGeometry(.95, .95), 'rose' + (1 + i % 3), { at: [x, y, 2.6 + o * .27], turn: [0, o > 0 ? 0 : PI, (PI / 2 - b) * -o] }); } for (const s of [-1, 1]) for (let j = 0; j < 2; j++) card(a, 'rose' + (1 + (j + (s > 0)) % 3), [s * 1.95, .5 + j * .9, 2.6 + o * .27], 1.0, 1.1, o > 0 ? 0 : PI, 0, '#ffffff'); }
  return a.done();
}
function arch(m, z, hx, h, t) { const top = h - hx; for (const s of [-1, 1]) m.add(rod(t, top, 8), 'brass', { at: [s * hx, top / 2, z] }).add(ball(8, 6), 'brass', { at: [s * hx, .08, z], size: [t * 1.6, .16, t * 1.6] }); m.add(hoop(hx, t, 6, 18, PI), 'brass', { at: [0, top, z], uv: (u, v) => [fold(u * 4), v] }); }
const runner = (m, w, z0, z1, y, h = .03) => { const n = max(1, Math.round((z1 - z0) / .8)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) m.add(box(w, h, d), 'carpet', { at: [0, y - h / 2, z0 + d * (i + .5)] }); };
export function step(q) { // a tread of the great stair, with its red runner
  const m = maker(), a = q.hx, b = q.hz; m.add(box(a * 2, .16, b * 2), 'wood', { at: [0, -.081, 0] }).add(box(a * 2 - .16, .2, b * 2 - .2), 'dark', { at: [0, -.26, 0] }); runner(m, a * 1.24, -b - .012, b + .012, .014, .19);
  for (const s of [-1, 1]) { for (const z of [-1, 1]) m.add(ball(6, 4), 'brass', { at: [s * (a - .13), -.36, z * (b - .16)], size: [.09, .12, .09] }); m.add(lathe([[.07, 0], [.075, .06], [.035, .14], [.06, .3], [.035, .46], [.06, .56], [.03, .62]], 7), 'dark', { at: [s * (a - .1), 0, b - .12], tint: '#ffe6cc' }).add(ball(8, 6), 'brass', { at: [s * (a - .1), .68, b - .12], size: [.09, .09, .09] }); } return m.done();
}
export function flight(q) { // a piece of the stair as you would walk it: from low, at -z, up to y = 0 at +z
  const m = maker(), n = Math.round(q.len / .62), rise = q.y - q.low, d = q.len / n; for (let i = 0; i < n; i++) { const y = -rise + rise * (i + .72) / n, z = -q.hz + d * (i + .5); m.add(box(q.hx * 2, .34, d + .03), 'wood', { at: [0, y - .17, z], uv: (u, v) => [u, v * .4 + (i % 3) * .2] }).add(box(q.hx * 1.24, .36, d + .05), 'carpet', { at: [0, y - .166, z] }); }
  const l = hypot(rise, q.len), a = Math.atan2(rise, q.len); for (const s of [-1, 1]) { m.add(box(.12, .09, l), 'brass', { at: [s * q.hx, -rise / 2 + .78, 0], turn: [-a, 0, 0] }).add(box(.09, .3, l), 'dark', { at: [s * (q.hx + .03), -rise / 2 - .2, 0], turn: [-a, 0, 0] }); for (let i = 0; i <= 6; i++) m.add(rod(.045, .85, 5, .028), 'white', { tint: '#f3e6d4', at: [s * q.hx, -rise * (1 - i / 6) + .34, -q.hz + q.len * i / 6 * .98 + .03] }); } return m.done();
}
export function clock(q) { // the face of a clock, big enough to stand on: it turns under you. thirteen: an hour that is on no other clock
  const m = maker(), r = q.r; m.add(lathe([[.02, -.62], [r * .3, -.56], [r * .74, -.36], [r, -.2], [r, 0]], 28), 'brass', { uv: (u, v) => [fold(u * 6), v], tint: (x, y) => mix('#a58aa0', '#ffffff', 1.1 + y * 1.6) }).add(flat(r * .985, 28), q.thirteen ? 'dial13' : 'dial', { uv: (u, v, p) => [.5 - p.x / r / 1.98, .5 - p.z / r / 1.98] }).add(hoop(r - .05, .07, 5, 30), 'brass', { turn: [PI / 2, 0, 0], uv: (u, v) => [fold(u * 6), v] });
  for (const [l, w, a] of [[.62, .1, .5], [.42, .15, 2.7]]) { const at = (k, y) => [sin(a) * r * l * k, y, cos(a) * r * l * k]; m.add(box(w, .035, r * l * .8), 'white', { tint: '#3d2f50', at: at(.4, .022), turn: [0, a, 0] }).add(hoop(w * 1.1, .035, 4, 12), 'white', { tint: '#3d2f50', at: at(.72, .024), turn: [PI / 2, 0, 0] }).add(new THREE.ConeGeometry(w * 1.3, w * 2.8, 4), 'white', { tint: '#3d2f50', at: at(.96, .02), turn: [PI / 2, 0, -a], size: [1, 1, .2] }); } m.add(ball(9, 5), 'brass', { at: [0, .03, 0], size: [.17, .08, .17] }); return m.done();
}
export function bed(q) { // a big old bed: its head at the side you go to is low, so you see where you fly. guest: one has been made for somebody
  const m = maker(), a = q.hx, b = q.hz, e = .42; m.add(box(a * 2 + .1, .26, b * 2 + .1), 'dark', { at: [0, -.52, 0] }).add(box(a * 2, .34, b * 2), 'linen', { at: [0, -.22, 0] });
  const top = (x, z) => .05 * (1 - (x / a) ** 4) + .018 * sin(x * 5 + z * 3) * cos(z * 4), over = 1.24; // the covers hang over both sides and the foot
  m.add(cloth(10, 4, (u, v) => { const x = (u * 2 - 1) * a, z = b * (.98 - v * .72); return [x, top(x, z) - .035, z]; }), 'linen');
  m.add(cloth(12, 10, (u, v) => { const X = (u * 2 - 1) * a * over, x = max(-a - .05, min(a + .05, X)), Z = b * e - v * b * (1 + e) * 1.14, z = max(-b - .05, Z), d = (abs(X) - a - .05), f = -b - .05 - Z, D = max(0, d, f), turned = q.guest && X > a * .1 && v < .5 ? max(0, X / a - .1 - v * 1.6) : 0; return [x - turned * a * .8 + (d > 0 ? Math.sign(X) * .03 * sin(Z * 9) : 0), top(x, z) + .02 - D + (turned ? .05 + .03 * sin(turned * 5) : 0), z - turned * .35 * b]; }), 'quilt', { uv: (u, v) => [u, v] });
  m.add(cloth(10, 3, (u, v) => { const x = (u * 2 - 1) * a * (q.guest ? .56 : 1.03) - (q.guest ? a * .47 : 0), z = b * (e + .1) - v * b * .2; return [x, top(x, z) + .03 + .035 * sin(v * PI), z]; }), 'linen'); // the sheet, folded back over them
  for (const s of [-1, 1]) m.add(ball(10, 7), 'linen', { at: [s * a * .46, .06, b * .72], size: [a * .42, .14, .3], turn: [.12, s * .06, 0] });
  for (const [z, h] of [[b + .06, .62], [-b - .06, .3]]) { m.add(box(a * 2, h, .1), 'dark', { at: [0, h / 2 - .35, z], tint: '#ffe2c4' }).add(box(a * 2 + .06, .07, .15), 'brass', { at: [0, h - .34, z] }); for (const s of [-1, 1]) m.add(rod(.08, h + .75, 7), 'dark', { at: [s * a, h / 2 - .55, z] }).add(ball(8, 6), 'brass', { at: [s * a, h - .12, z], size: [.13, .13, .13] }); }
  if (q.guest) { const at = [a * .46, .49, b * .72], T = [.14, .4, -.24], tip = [at[0] + .1, at[1] + .38, at[2] + .055]; m.add(new THREE.ConeGeometry(.29, .78, 14, 1, true), 'hat', { at, turn: T }).add(ball(7, 5), 'white', { tint: '#ffd9a0', at: tip, size: [.1, .1, .1] }).add(hoop(.05, .012, 4, 8, 4.4), 'white', { tint: '#dfe6f4', at: [tip[0], tip[1] + .14, tip[2]] }).add(rod(.009, 9, 3), 'white', { tint: '#c4162e', at: [tip[0], tip[1] + 4.68, tip[2]] }); } // whose hat is that?
  return m.done();
}
export const FLAMES = 8, flameAt = (q, i) => { const a = (i + .5) / FLAMES * TAU; return [sin(a) * (q.r + .22), .5, cos(a) * (q.r + .22)]; };
export function lamp(q) { // the chandelier: a round of wood in a ring of brass, candles outside it, drops of glass under it
  const m = maker(), r = q.r; m.add(lathe([[.02, -.5], [.25, -.42], [r * .6, -.24], [r, -.2], [r, 0]], 24), 'brass', { uv: (u, v) => [fold(u * 6), v], tint: (x, y) => mix('#a58aa0', '#ffffff', 1.1 + y * 1.8) }).add(flat(r, 24), 'wood', { uv: (u, v, p) => [abs(p.x) / r, abs(p.z) / r] }).add(hoop(r, .09, 6, 28), 'brass', { turn: [PI / 2, 0, 0], uv: (u, v) => [fold(u * 6), v] }).add(ball(9, 7), 'brass', { at: [0, -.62, 0], size: [.26, .3, .26] });
  for (let i = 0; i < FLAMES; i++) { const [x, , z] = flameAt(q, i); m.add(rod(.05, .34, 6), 'white', { tint: '#fbf0d8', at: [x, .2, z] }).add(rod(.09, .06, 8, .16), 'brass', { at: [x, .03, z] }).add(new THREE.ConeGeometry(.045, .15, 5), 'white', { tint: '#ffd46a', at: [x, .44, z] }).add(new THREE.OctahedronGeometry(1), 'white', { tint: '#c9d8ff', at: [x * .97, -.26, z * .97], size: [.05, .15, .05] }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + PI / 6; m.add(rod(.011, 6.4, 3), 'white', { tint: '#ffdf94', at: [sin(a) * r * .5, 3.1, cos(a) * r * .5], turn: [-cos(a) * r / 6.2, 0, sin(a) * r / 6.2] }); } m.add(rod(.025, 9, 3, .004), 'white', { tint: '#ffdf94', at: [0, 10.6, 0] }); return m.done();
}
export function leaf(w, h, s = 1, whole = false) { // a leaf of a door, its hinge at x = 0, it reaches to x = w * s. whole: round on both sides, else half of a round door
  const m = maker(), uv = (u, v, p) => [abs(p.x) / w, 1 - p.y / h]; m.add(new THREE.ShapeGeometry(shape(w, h, s, whole), 1), 'door', { at: [0, 0, .05], uv }).add(new THREE.ShapeGeometry(shape(w, h, -s, whole), 1), 'door', { turn: [0, PI, 0], at: [0, 0, -.05], uv });
  for (const z of [-.07, .07]) { for (const y of [.36, .58]) m.add(hoop(w * .2, .028, 4, 14), 'brass', { at: [w * .5 * s, y * h, z] }); m.add(ball(7, 5), 'brass', { at: [w * .86 * s, h * .36, z], size: [.07, .07, .05] }); } return m.done();
}
function shape(w, h, s, whole) { const g = new THREE.Shape(), r = whole ? w / 2 : w, n = whole ? 12 : 8; g.moveTo(0, 0); g.lineTo(0, h - r); for (let i = 1; i <= n; i++) { const a = i / n * (whole ? PI : PI / 2); g.lineTo(s * (r - r * cos(a)), h - r + r * sin(a)); } g.lineTo(s * w, 0); return g; }

const HALL = 13; // the hours of the round floor
export function arena(r) { // the round floor of the Uninvited: the face of a clock with thirteen hours, open to the side you come from (+z)
  const m = maker(); m.add(lathe([[.02, -3.4], [r * .3, -3.1], [r * .62, -2.3], [r * .9, -1.2], [r, -.5], [r, 0]], 52), 'brass', { uv: (u, v) => [fold(u * 26), v], tint: (x, y) => mix('#5f4d74', '#ffffff', 1 + y / 2.6) }).add(lathe([[r, 0], [r * .955, 0], [r * .93, 0], [r * .66, 0], [r * .64, 0], [r * .3, 0], [.02, 0]], 52), 'white', { tint: (x, y, z) => { const d = hypot(x, z) / r; return d > .945 ? C('#e8b04a') : d > .65 ? mix('#efe4ea', '#cfc3dc', .5 + .5 * sin(Math.atan2(x, z) * HALL)) : d > .6 ? C('#d9b468') : mix('#8f84b4', '#b9aed2', d * 1.6); } });
  for (let i = 0; i < HALL; i++) { const a = i / HALL * TAU, k = i % 3 ? .6 : 1; m.add(box(.34 + .3 * k, .03, 1.2 + 1.2 * k), 'white', { tint: '#4a3a68', at: [sin(a) * r * .8, .012, cos(a) * r * .8], turn: [0, a, 0] }); }
  m.add(hoop(r - .5, .2, 5, 40, TAU - .8), 'white', { tint: '#3c6b50', at: [0, .3, 0], turn: [PI / 2, 0, PI / 2 + .4], size: [1, 1, 2.8] }); return m.done();
}
export function ring(r) { // and the roses along its edge
  const a = cards(maker()), R = dice(5), n = 58; for (let i = 0; i < n; i++) { const b = (i + .5) / n * TAU; if (cos(b) > .925) continue; const h = 1.5 + R() * .6; for (const o of [-1, 1]) card(a, 'rose' + (1 + (i / 4 | 0) % 3), [sin(b) * (r - .5 + o * .3), h * .45, cos(b) * (r - .5 + o * .3)], 2.2, h, b + (o < 0 ? PI : 0) + (i % 2 ? .45 : -.45) + (R() - .5) * .3, -.2 - R() * .14, mix('#c4cfe2', '#ffffff', R()).getStyle()); } return a.done();
}

// many shapes in one: [[geometry, matrix], ...]. moon: from where it shines: what looks at it is lit cold
export function merged(l, moon = null) {
  let n = 0, k = 0; for (const [g] of l) { n += g.attributes.position.count; k += g.index.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array(k), v = V(), N = new THREE.Matrix3(); n = k = 0;
  for (const [g, M] of l) { N.getNormalMatrix(M); const a = g.attributes; col.set(a.color.array, n * 3); uv.set(a.uv.array, n * 2); for (let i = 0; i < a.position.count; i++) { const e = (n + i) * 3; v.fromBufferAttribute(a.position, i).applyMatrix4(M).toArray(pos, e); v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize().toArray(nor, e); if (moon) { const s = max(0, v.x * moon[0] + v.y * moon[1] + v.z * moon[2]); col[e] *= 1 + .35 * s; col[e + 1] *= 1 + .5 * s; col[e + 2] *= 1 + .95 * s; } } for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.getX(i) + n; n += a.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(a, k); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(col, 3)); g.setAttribute('uv', f(uv, 2)); g.setIndex(f(idx, 1)); g.computeBoundingSphere(); return g;
}

// The golden thread: over all the pieces in one line (at = which piece, 3.5 = halfway from 3 to 4), and the threads they hang on (thin: 0 at the top)
export function thread(P) {
  const pts = P.map(q => new THREE.Vector3(q.x, q.kind === 'flight' ? (q.y + q.low) / 2 + 1.5 : q.y + 1.25, q.z)), way = new THREE.CatmullRomCurve3(P.flatMap((q, i) => { const a = pts[i], b = pts[i + 1]; return b ? [a, a.clone().lerp(b, .5).add(new THREE.Vector3(0, q.kind === 'bed' ? 2 : .5, 0))] : [a]; }), false, 'catmullrom', .5);
  const pos = [], at = [], thin = [], idx = [], n = (P.length - 1) * 10, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3(), W = .032;
  for (let i = 0; i <= n; i++) { way.getPoint(i / n, a); way.getPoint(min(1, i / n + .001), b); if (i < n) d.subVectors(b, a).normalize(); s.set(d.z, 0, -d.x).normalize(); u.crossVectors(d, s); for (const [p, q] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { pos.push(a.x + (s.x * p + u.x * q) * W, a.y + (s.y * p + u.y * q) * W, a.z + (s.z * p + u.z * q) * W); at.push(i / n * (P.length - 1)); thin.push(1); } if (i) for (let k = 0; k < 4; k++) { const e = (i - 1) * 4 + k, f = (i - 1) * 4 + (k + 1) % 4; idx.push(e, f, e + 4, f, f + 4, e + 4); } }
  for (const q of P) { if (q.kind === 'lamp' || q.sway) continue; const many = q.kind === 'garden' ? 3 : q.kind === 'clock' ? 3 : 4; for (let i = 0; i < many; i++) { const c = many === 4 ? [[1, 1], [-1, 1], [-1, -1], [1, -1]][i] : [sin(i * TAU / 3 + PI), cos(i * TAU / 3 + PI)], lx = c[0] * (q.hx - .05), lz = c[1] * (q.hz - .05), x = q.x + lx * cos(q.h) + lz * sin(q.h), z = q.z - lx * sin(q.h) + lz * cos(q.h), y = q.kind === 'flight' && c[1] < 0 ? q.low : q.y, w = .018; for (const [ax, az] of [[w, 0], [0, w]]) { const e = pos.length / 3; pos.push(x - ax, y, z - az, x + ax, y, z + az, x - ax, y + 15, z - az, x + ax, y + 15, z + az); at.push(-9, -9, -9, -9); thin.push(.9, .9, 0, 0); idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } } }
  // and between the gold, from the door halfway on, red ones: few at first, more and more towards the top. Nobody says a word about them
  const half = P.findIndex(q => q.door); for (const q of P) { if (q.i <= half || q.kind === 'lamp' || q.sway) continue; const many = 1 + Math.floor((q.i - half) / 5), square = q.kind === 'step' || q.kind === 'bed' || q.kind === 'flight'; for (let i = 0; i < many; i++) { const c = i * 2.4 + q.i * 1.7, lx = (square ? (i % 2 ? 1 : -1) * .96 : sin(c) * .97) * q.hx, lz = (square ? sin(c) * .8 : cos(c) * .97) * q.hz, x = q.x + lx * cos(q.h) + lz * sin(q.h), z = q.z - lx * sin(q.h) + lz * cos(q.h), y = q.kind === 'flight' ? q.low + .4 : q.y, w = .015; for (const [ax, az] of [[w, 0], [0, w]]) { const e = pos.length / 3; pos.push(x - ax, y, z - az, x + ax, y, z + az, x - ax + .5 * sin(c * 3), y + 13, z - az, x + ax + .5 * sin(c * 3), y + 13, z + az); at.push(-20, -20, -20, -20); thin.push(1, 1, .1, .1); idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } } }
  const g = new THREE.BufferGeometry(), f = (l, k) => new THREE.Float32BufferAttribute(l, k); g.setAttribute('position', f(pos, 3)); g.setAttribute('at', f(at, 1)); g.setAttribute('thin', f(thin, 1)); g.setIndex(idx); return { g, way };
}
