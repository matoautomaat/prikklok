// WOLKENTUIN, the snow quest: what grows on the frost headland. Nine ice plums: bent, white, with small blossoms of ice; and grass with frost on it where the
// snow runs out. All of it one drawing; `far` is the same for who looks from the beach.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, hex, blend, clamp } from '../tales/shapes.js';
const { sin, cos, PI, max, hypot, floor } = Math, TAU = PI * 2, some = n => (n = sin(n * 91.7) * 43758.5453, n - floor(n));
// where they stand, local to the castle: [x, z, turn, size, which of the three]. In an arc behind the open place and beside the walls; none before the stair or the slide
export const PLUMS = [[-14.5, 23.5, .5, 1.1, 0], [-22, 17.5, 1.1, .95, 1], [13.5, 25.5, -.9, 1.05, 2], [22.5, 20.5, -1.5, .9, 0], [24.5, 8, -1.9, 1.15, 1], [23, -4, -2.3, .95, 2], [-20.5, 26.5, .2, .8, 2], [28.5, 15, -1.2, .8, 0], [18, -15, -2.6, .85, 1]];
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
const petal = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .46, .16, .42, .4, .2, .86, 0, .14, .98, -.4, .2, .86, -.46, .16, .42], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g; })();
function plum(m, [x, z, yaw, s, k], y, i, far, low) {
  const S = SHAPES[k], M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(s * 1.35, s * 1.35, s * 1.35)), p = V(); const T = limb(m, S.trunk, .3, .1, M, far ? 4 : 10, far ? 4 : 6), all = [[T, .55]];
  for (const [at, pts] of S.arms) { const o = T.getPoint(at); all.push([limb(m, pts.map(q => [q[0] + o.x, q[1] + o.y, q[2] + o.z]), .13, .035, M, far ? 3 : 6, far ? 3 : 4), .3]); }
  let n = 0; for (const [q, from] of all) for (let a = from; a <= 1; a += far ? .2 : low ? .07 : .055) { n++; const c = q.getPoint(a), w = some(n * 7 + i * 31), u = some(n * 13 + i), r = far ? .42 : .2 + .12 * w; p.set(c.x + (u - .5) * .32, c.y + .1 + .22 * w, c.z + (some(n + i * 5) - .5) * .34).applyMatrix4(M);
    if (far) { m.add(new THREE.OctahedronGeometry(1, 0), blend(PETAL, PINK, .25 + .5 * u).getStyle(), { at: [p.x, p.y, p.z], size: [r * s, r * s * .7, r * s], turn: [0, n, 0] }); continue; }
    for (let b = 0; b < 5; b++) m.add(petal.clone(), (X, Y, Z, R) => blend(PINK, w > .75 ? ICE : PETAL, clamp(R.z * 1.25)), { at: [p.x, p.y, p.z], size: [r * s, r * s, r * s], turn: [-.3 + (u - .5) * .5, n * 2.4 + b * TAU / 5, 0] }); }
}
export function plumsOf({ ground, H, heightAt, low }) {
  const near = maker(), far = maker(), y = (x, z) => heightAt(ground, x, z); PLUMS.forEach((q, i) => { plum(near, q, y(q[0], q[1]), i, false, low); plum(far, q, y(q[0], q[1]), i, true, low); });
  // tufts of grass with frost on them, thicker where the snow is thin
  const n = low ? 190 : 300, a1 = hex('#6f9aa4'), a2 = hex('#e4f1f6'); for (let i = 0; i < n; i++) { const a = (some(i) - .5) * 2.7 + .35, r = 23 + 17 * some(i + 300) ** .8, x = sin(a) * r, z = cos(a) * r; if (PLUMS.some(q => hypot(q[0] - x, q[1] - z) < .7)) continue; const g = new THREE.BufferGeometry(), pos = [], h = .32 + .34 * some(i + 77); for (let b = 0; b < 5; b++) { const t = i * 2.4 + b * 1.26, w = .035, l = .13 + .12 * some(i * 5 + b), c = cos(t), d = sin(t); pos.push(c * w, 0, -d * w, -c * w, 0, d * w, d * l, h * (.7 + .5 * some(i + b * 9)), c * l); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(30), 2)); near.add(g, (X, Y, Z, R) => blend(a1, a2, clamp(R.y * 2.6)), { at: [x, max(-.2, ground(x + H.x, z + H.z)) + (r < 27 ? .12 : 0), z] }); }
  return { near: near.done(), far: far.done() };
}
