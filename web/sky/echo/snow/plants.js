// WOLKENTUIN, the snow quest: what grows on the frost headland. Nine ice plums: bent, white, with small blossoms of ice; and grass with frost on it where the
// snow runs out. All of it one drawing; `far` is the same for who looks from the beach.
import { shore } from '../../places/skerry_bay.js';
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, hex, blend, clamp } from '../tales/shapes.js';
const { sin, cos, PI, max, hypot, floor } = Math, TAU = PI * 2, some = n => (n = sin(n * 91.7) * 43758.5453, n - floor(n));
// where they stand, local to the castle: [x, z, turn, size, which of the three]. In an arc behind the open place and beside the walls; none before the stair or the slide
export const PLUMS = [[-9, 26.8, .5, 1.1, 0], [-12.5, 33, 1.1, .95, 1], [13.5, 25.5, -.9, 1.05, 2], [22.5, 20.5, -1.5, .9, 0], [29, 10.5, -1.9, 1.1, 1], [8.5, 34, -2.3, .95, 2], [-17, 39, .2, .8, 2], [28.5, 16.5, -1.2, .8, 0], [18, 33, -2.6, .85, 1]];
const BARK = hex('#e9f1f7'), SHADE = hex('#8ea6c4'), CORE = hex('#6c7f9e'), PETAL = hex('#fbeef4'), PINK = hex('#ee9dbd'), ICE = hex('#bfe6f7');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function limb(m, pts, r, r2, M, seg, n) { // one bent branch, white on top and blue below
  const q = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), pos = [], idx = [], s = V(), t = V(), up = V(0, 1, 0); for (let i = 0; i <= seg; i++) { const k = i / seg, c = q.getPoint(k), d = q.getTangent(k), R = (r + (r2 - r) * k) * (1 + .05 * sin(i * 2.7)); s.crossVectors(d, Math.abs(d.y) > .95 ? V(1, 0, 0) : up).normalize(); t.crossVectors(s, d); for (let j = 0; j < n; j++) { const a = j / n * TAU; pos.push(c.x + (s.x * cos(a) + t.x * sin(a)) * R, c.y + (s.y * cos(a) + t.y * sin(a)) * R, c.z + (s.z * cos(a) + t.z * sin(a)) * R); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, P = g.attributes.position; let i = -1; m.add(g.applyMatrix4(M), () => { i++; const u = N.getY(i); return blend(blend(CORE, SHADE, .55 + .4 * sin(P.getY(i) * 9)), BARK, clamp(u * 1.3 + .35)); }); return q;
}
// three shapes: how the trunk bends and where its arms go
const SHAPES = [
  { trunk: [[0, -.3, 0], [.25, .7, .1], [-.15, 1.5, .15], [.45, 2.3, 0], [1.3, 2.9, -.1]], arms: [[.42, [[0, 0, 0], [-.7, .5, .2], [-1.5, .7, .1], [-2.3, 1.2, .3]]], [.6, [[0, 0, 0], [.2, .7, -.3], [-.2, 1.4, -.5], [.1, 2, -.6]]], [.8, [[0, 0, 0], [.7, .1, .5], [1.4, .45, .7], [2, .4, .9]]]] },
  { trunk: [[0, -.3, 0], [-.3, .6, 0], [-.9, 1.2, .1], [-1.1, 2, 0], [-.6, 2.9, -.1]], arms: [[.36, [[0, 0, 0], [.7, .35, -.1], [1.5, .3, .1], [2.3, .75, 0]]], [.62, [[0, 0, 0], [-.7, .35, .3], [-1.5, .3, .5], [-2, .7, .5]]], [.9, [[0, 0, 0], [.6, .5, .3], [1.1, .6, .6], [1.6, 1.1, .6]]]] },
  { trunk: [[0, -.3, 0], [.1, .9, -.1], [.5, 1.8, 0], [.35, 2.7, .2], [-.2, 3.4, .1]], arms: [[.45, [[0, 0, 0], [.8, .25, .2], [1.6, .1, .3], [2.4, .4, .1]]], [.6, [[0, 0, 0], [-.7, .4, -.2], [-1.6, .5, -.1], [-2.2, 1, -.3]]], [.84, [[0, 0, 0], [.5, .5, -.3], [1.2, .7, -.5], [1.5, 1.2, -.4]]]] },
];
const DEEP = hex('#d98fb4');
// one open flower: five round petals, a little cupped, its light as if it were a ball
const bloom0 = (() => { const pos = [], nor = [], idx = []; for (let b = 0; b < 5; b++) { const t = b / 5 * TAU, o = pos.length / 3; for (const [x, y, z] of [[0, 0, 0], [.4, .16, .5], [.26, .3, .98], [-.26, .3, .98], [-.4, .16, .5]]) { const X = x * Math.cos(t) + z * Math.sin(t), Z = z * Math.cos(t) - x * Math.sin(t), l = Math.hypot(X * .5, 1, Z * .5); pos.push(X, y, Z); nor.push(X * .5 / l, 1 / l, Z * .5 / l); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 3, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(50), 2)); g.setIndex(idx); return g; })();
function plum(m, [x, z, yaw, s, k], y, i, far, low) {
  const S = SHAPES[k], M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(s * 1.35, s * 1.35, s * 1.35)), p = V(); const T = limb(m, S.trunk, .3, .1, M, far ? 4 : 10, far ? 4 : 6), all = [[T, .55]];
  for (const [at, pts] of S.arms) { const o = T.getPoint(at); all.push([limb(m, pts.map(q => [q[0] + o.x, q[1] + o.y, q[2] + o.z]), .13, .035, M, far ? 3 : 6, far ? 3 : 4), .3]); }
  let n = 0; for (const [q, from] of all) for (let a = from; a <= 1; a += far ? .2 : low ? .11 : .065) { n++; const c = q.getPoint(a), w = some(n * 7 + i * 31), u = some(n * 13 + i), r = far ? .42 : (low ? .235 : .2) + .12 * w; p.set(c.x + (u - .5) * .32, c.y + .1 + .22 * w, c.z + (some(n + i * 5) - .5) * .34).applyMatrix4(M);
    if (far) { m.add(new THREE.OctahedronGeometry(1, 0), blend(PETAL, PINK, .25 + .5 * u).getStyle(), { at: [p.x, p.y, p.z], size: [r * s, r * s * .7, r * s], turn: [0, n, 0] }); continue; }
    // a round soft clump: three open flowers that look outward to all sides, rosy in the heart, pale with frost at the rim
    for (let b = 0; b < 3; b++) { const e = some(n * 5 + b * 17), t = n * 2.1 + b * TAU / 3, d = r * s * (1.05 + .35 * e), k = b ? .95 + .3 * e : .35; m.add(bloom0.clone(), (X, Y, Z, R) => blend(DEEP, blend(PINK, w > .75 ? ICE : PETAL, clamp(Math.hypot(R.x, R.z) * 1.3 - .45)), clamp(Math.hypot(R.x, R.z) * 2 + .1)), { at: [p.x + Math.sin(t) * d * .55, p.y + (e - .3) * d * .7, p.z + Math.cos(t) * d * .55], size: [d, d, d], turn: [Math.cos(t) * k, 0, -Math.sin(t) * k] }); }
  }
}
export function plumsOf({ ground, H, heightAt, low }) {
  const near = maker(), far = maker(), y = (x, z) => heightAt(ground, x, z); PLUMS.forEach((q, i) => { plum(near, q, y(q[0], q[1]), i, false, low); plum(far, q, y(q[0], q[1]), i, true, low); });
  // tufts of grass with frost on them, thicker where the snow is thin
  const n = low ? 190 : 300, a1 = hex('#6f9aa4'), a2 = hex('#e4f1f6'); for (let i = 0; i < n; i++) { const a = (some(i) - .5) * 2.7 + .35, r = 23 + 17 * some(i + 300) ** .8, x = sin(a) * r, z = cos(a) * r; if (r < shore(a) + .9 || PLUMS.some(q => hypot(q[0] - x, q[1] - z) < .7)) continue; const g = new THREE.BufferGeometry(), pos = [], h = .32 + .34 * some(i + 77); for (let b = 0; b < 5; b++) { const t = i * 2.4 + b * 1.26, w = .035, l = .13 + .12 * some(i * 5 + b), c = cos(t), d = sin(t); pos.push(c * w, 0, -d * w, -c * w, 0, d * w, d * l, h * (.7 + .5 * some(i + b * 9)), c * l); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(30), 2)); near.add(g, (X, Y, Z, R) => blend(a1, a2, clamp(R.y * 2.6)), { at: [x, max(-.2, ground(x + H.x, z + H.z)) + (r < 27 ? .12 : 0), z] }); }
  return { near: near.done(), far: far.done() };
}
