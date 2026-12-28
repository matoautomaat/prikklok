// The hands of spell 64, near enough to fill the picture: slender fingers with real joints, nails and folds. Grown from round cones that flow into each other, then skinned
// with "surface nets". Three of them: `cross` (first and middle finger crossed, the others held by the thumb), `palm` (open, lying), `hook` (one finger that lifts a cloth).
//   node art/sky/spells/starless_hands.mjs        -> web/sky/assets/spell/starless_hands.bin      read by combat/finale_64_look.js
// Numbers: metres. The wrist is 0, the fingers go to +y, the palm looks to +z, the thumb is at +x (a right hand; mirrored in x it is a left one).
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const { sin, cos, min, max, sqrt, abs, hypot, PI } = Math, D = PI / 180, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(...a), unit = a => { const l = len(a) || 1; return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turn = (v, ax, a) => { const c = cos(a), s = sin(a), k = dot(ax, v) * (1 - c), x = cross(ax, v); return [v[0] * c + x[0] * s + ax[0] * k, v[1] * c + x[1] * s + ax[1] * k, v[2] * c + x[2] * s + ax[2] * k]; };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
// a cone with round ends
function cone(p, a, b, r1, r2) { const ba = sub(b, a), l = len(ba), pa = sub(p, a), h = clamp(dot(pa, ba) / (l * l)); return len(sub(pa, ba.map(x => x * h))) - (r1 + (r2 - r1) * h); }
const egg = (p, c, r) => { const q = sub(p, c), k0 = hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1; };

const BASE = { i: [[.0275, .090, .001], [.043, .027, .0215], .0088], m: [[.0085, .0955, .0025], [.0480, .031, .0225], .0090], r: [[-.0105, .0920, .0015], [.0440, .029, .0225], .0085], p: [[-.0275, .0830, -.001], [.0345, .0215, .0200], .0075] };
// pose: finger -> [side (degrees, + to the thumb), bend 1, bend 2, bend 3, lift of the root]; thumb t -> its three joints (millimetres), n: where its nail looks
function build(pose) {
  const fingers = [], nails = [];
  for (const k of 'imrp') { const [root, L, r] = BASE[k], [side, b1, b2, b3] = pose[k]; let at = root, dir = turn([0, 1, 0], [0, 0, 1], -side * D), ax = turn([1, 0, 0], [0, 0, 1], -side * D); if (pose[k][4]) { ax = turn(ax, dir, pose[k][4] * D); } const pts = [at]; for (const [n, b] of [b1, b2, b3].entries()) { dir = turn(dir, ax, b * D); at = add(at, dir, L[n]); pts.push(at); } fingers.push({ pts, r: [r * 1.06, r * .97, r * .87, r * .70], ax, dir }); }
  { const pts = [[.0215, .020, .004], ...pose.t.map(q => q.map(x => x / 1000))], dir = unit(sub(pts[3], pts[2])), [nx, ny, nz] = pose.n, ax = unit(cross(dir, [nx, ny, nz])); fingers.push({ pts, r: [.0135, .0108, .0098, .0077], ax, dir, thumb: true }); }
  for (const f of fingers) { // the nail: on the back of the last bone
    const a = f.pts[2], b = f.pts[3], u = unit(sub(b, a)), back = unit(cross(u, f.ax)), s = dot(back, cross(f.dir, f.ax)) > 0 ? 1 : -1, n = back.map(x => x * s), side = unit(cross(u, n)); nails.push({ c: add(add(b, u, -.0022), n, f.r[3] * .62), u, n, side, w: f.r[3] * .80, l: f.thumb ? .0088 : .0078, h: f.r[3] * .52 });
  }
  const palmD = p => { // four bones of the hand under one skin, the ball of the thumb, the heel
    let d = 1; for (const [k, s] of [['i', .0135], ['m', .0140], ['r', .0130], ['p', .0118]]) { const [root] = BASE[k]; d = smin(d, cone(p, [root[0] * .42, .012, .000], add(root, [0, -.004, -.001]), .0150, s), .016); }
    d = smin(d, egg(p, [.0225, .034, .0075], [.0150, .0270, .0125]), .013); d = smin(d, egg(p, [-.021, .034, .0055], [.0125, .0300, .0115]), .012); d = smin(d, cone(p, [0, .012, 0], [0, -.09, -.004], .0170, .0185), .020); d = smin(d, cone(p, [.009, .010, 0], [.010, -.09, -.004], .0140, .0165), .014); d = smin(d, cone(p, [-.009, .010, 0], [-.010, -.09, -.004], .0140, .0165), .014);
    d = max(d, -egg(p, [.001, .057, .0245], [.0175, .026, .0110]) - .0015); return d; };
  const fingerD = (f, p) => { let d = 1; for (let i = 0; i < 3; i++) d = smin(d, cone(p, f.pts[i], f.pts[i + 1], f.r[i], f.r[i + 1]), .0012); const u = f.pts[3]; const inner = unit(cross(f.ax, f.dir)); d = smin(d, egg(p, add(add(u, inner, .0016), f.dir, -.004), [f.r[3] * .95, f.r[3] * .95, f.r[3] * .95]), .004);
    for (const j of [1, 2]) { const q = f.pts[j]; d = smin(d, len(sub(p, q)) - f.r[j] * 1.0, .0015); } return d; };
  const nailD = (N, p) => { const q = sub(p, N.c), x = dot(q, N.side) / N.w, y = dot(q, N.u) / N.l, z = dot(q, N.n) / N.h, k = (abs(x) ** 2.6 + abs(y) ** 2.8 + z * z) ** .42; return (k - 1) * N.h * .8; };
  const field = p => { let d = palmD(p); const fd = fingers.map(f => fingerD(f, p)); fd.forEach((x, n) => { const root = fingers[n].pts[0], near = clamp(1 - (len(sub(p, root)) - .010) / .022); d = smin(d, x, .0012 + (n === 4 ? .014 : .0105) * near); }); let nl = 1; for (const N of nails) nl = min(nl, nailD(N, p)); return min(d, nl); };
  const paint = p => { let nl = 1; for (const N of nails) nl = min(nl, nailD(N, p)); const nail = clamp(1 - nl / .0007); let crease = 0; for (const f of fingers) for (const j of [1, 2]) crease = max(crease, clamp(1 - len(sub(p, f.pts[j])) / (f.r[j] * 1.5))); const tip = max(...fingers.map(f => clamp(1 - len(sub(p, f.pts[3])) / .016))); return [nail, crease, tip, 1]; };
  return { field, paint, lo: [-.062, -.075, -.045], hi: [.100, .205, .092], fingers };
}
function nets({ field, paint, lo, hi }, s) { // surface nets: one point in every cell the skin goes through
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / s) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), F = new Float32Array(n[0] * n[1] * n[2]); for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = field([lo[0] + i * s, lo[1] + j * s, lo[2] + k * s]);
  const id = new Int32Array(F.length).fill(-1), P = [], N = [], C = [], I = [], E = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let x = 0, y = 0, z = 0, m = 0; for (const [a, b, c, d, e, f] of E) { const u = F[at(i + a, j + b, k + c)], v = F[at(i + d, j + e, k + f)]; if (u < 0 === v < 0) continue; const t = u / (u - v); x += a + (d - a) * t; y += b + (e - b) * t; z += c + (f - c) * t; m++; } if (!m) continue; let p = [lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s];
    const h = .0004, g = q => unit([field(add(q, [h, 0, 0])) - field(add(q, [-h, 0, 0])), field(add(q, [0, h, 0])) - field(add(q, [0, -h, 0])), field(add(q, [0, 0, h])) - field(add(q, [0, 0, -h]))]); for (let r = 0; r < 2; r++) p = add(p, g(p), -clamp(field(p), -s * .5, s * .5) * .8); id[at(i, j, k)] = P.length / 3; P.push(...p); N.push(...g(p)); C.push(...paint(p)); }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const u = F[at(i, j, k)] < 0; if (u !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !u); if (u !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !u); if (u !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !u); }
  return { P, N, C, I };
}
export const POSES = {
  cross: { i: [-11, 11, 8, 5], m: [22, -14, 25, 13], r: [2, 74, 92, 52], p: [4, 70, 90, 50], t: [[37, 54, 26], [23, 75, 53], [-1, 83, 62]], n: [.1, .3, 1] },
  palm: { i: [7, 13, 12, 8], m: [1, 9, 12, 8], r: [-5, 12, 14, 9], p: [-13, 15, 17, 11], t: [[54, 47, 14], [74, 74, 21], [84, 98, 25]], n: [.75, -.5, .5] },
  hook: { i: [1, 16, 52, 36], m: [0, 62, 78, 44], r: [-2, 72, 84, 46], p: [-5, 72, 84, 44], t: [[42, 54, 22], [42, 84, 42], [27, 101, 56]], n: [.75, .1, .6] },
};
const names = Object.keys(POSES), out = [], head = []; let at = 0;
for (const k of names) { const m = nets(build(POSES[k]), +process.env.CELL || .0034), n = m.P.length / 3; const b = Buffer.alloc(n * 14 + m.I.length * 2); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { b.writeInt16LE(Math.round(m.P[i * 3 + j] * 1e5), i * 6 + j * 2); b.writeInt8(Math.round(clamp(m.N[i * 3 + j], -1, 1) * 127), n * 6 + i * 4 + j); } for (let j = 0; j < 4; j++) b.writeUInt8(Math.round(m.C[i * 4 + j] * 255), n * 10 + i * 4 + j); } m.I.forEach((v, i) => b.writeUInt16LE(v, n * 14 + i * 2)); head.push(n, m.I.length); out.push(b); at += b.length; console.log(k, n, 'points', m.I.length / 3, 'triangles'); }
const h = Buffer.alloc(24); head.forEach((v, i) => h.writeUInt32LE(v, i * 4)); const all = Buffer.concat([h, ...out]), z = gzipSync(all, { level: 9 }); writeFileSync(new URL('../../../web/sky/assets/spell/starless_hands.bin', import.meta.url), z); console.log(at, 'bytes,', z.length, 'packed');
