// WOLKENTUIN: building blocks for the corners of the hidden princesses. One maker() is one draw call; everything is made here, nothing to fetch.
//   const S = spot([x, z], yaw, y)     S.at(x, up, z) -> the place in the world; +z is where the corner opens to
//   box(m, S, colour, [x, up, z], [w, h, d], { yaw, rx, rz })   pole(m, S, colour, from, to, r, r2)   ball(m, S, colour, at, size)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
export { maker, hex, blend, rock, branch, gem, sprig, ease, clamp } from '../habitat/shapes_a.js';
export { lights, bloom, lathe } from '../habitat/shapes_b.js';
export { stone, sheet, fan, fanInk } from '../habitat/shells.js';
import { hex, blend } from '../habitat/shapes_a.js';
const { sin, cos, PI } = Math;
export const spot = ([x, z], yaw, y) => ({ yaw, y, at: (a, up, b) => [x + a * cos(yaw) + b * sin(yaw), y + up, z - a * sin(yaw) + b * cos(yaw)] });
const ink = c => (typeof c === 'function' ? c : (k => (x, y, z, raw) => blend(k.d, k.l, .52 + raw.y * .4 + .12 * sin(raw.x * 9 + raw.z * 7)))({ d: hex(c).multiplyScalar(.74), l: hex(c) }));
export const box = (m, S, c, [x, up, z], [w, h, d], { yaw = 0, rx = 0, rz = 0 } = {}) => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); if (!rx && !rz) return m.add(g, ink(c), { at: S.at(x, up, z), size: [w, h, d], turn: [0, S.yaw + yaw, 0] }); g.scale(w, h, d); g.rotateZ(rz); g.rotateX(rx); return m.add(g, ink(c), { at: S.at(x, up, z), turn: [0, S.yaw + yaw, 0] }); }; // leaning first, then turned to where the corner looks
const UP = new THREE.Vector3(0, 1, 0);
export function pole(m, S, c, a, b, r, r2 = r, n = 7) { // a round stick from a to b
  const A = new THREE.Vector3(...S.at(...a)), D = new THREE.Vector3(...S.at(...b)).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r2, r, l, n); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.normalize())); const f = hex(c), d = hex(c).multiplyScalar(.72); return m.add(g, (x, y, z, raw) => blend(d, f, .55 + .4 * sin(raw.x * 11 + raw.z * 13 + raw.y * 3)), { at: [A.x, A.y, A.z] });
}
export const ball = (m, S, c, [x, up, z], s, { yaw = 0, n = 10 } = {}) => m.add(new THREE.SphereGeometry(1, n, Math.max(5, n - 4)), ink(c), { at: S.at(x, up, z), size: Array.isArray(s) ? s : [s, s, s], turn: [0, S.yaw + yaw, 0] });
export const turned = (m, S, c, list, [x, up, z], s = 1, n = 14) => m.add(new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), n), ink(c), { at: S.at(x, up, z), size: [s, s, s] }); // a pot, a cup, a bell: [radius, height] from below
export const O = { yaw: 0, y: 0, at: (x, y, z) => [x, y, z] }; // a thing by itself, round its own middle
export const disc = (r, n = 32, k = 8) => new THREE.RingGeometry(0, r, n, k); // a flat round with enough points for a pattern: a rug, a floor
export { PI };
