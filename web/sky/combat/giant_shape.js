// WOLKENTUIN: the body of a giant as balls, spread over its skin and moved along with its bones. Horns, jaws and wings count as they are.
//   const S = createShape();  S.balls(B) -> [{ x, y, z, r }] in the world, now (the same list every time), or null while its body is not there
//   thinBody(balls, eye, me) -> 1: the lens sees it from outside. Less, down to THIN: the lens is in it, or it lies between the lens and you
// The lens of a fight looks past them (view_giant.js); at home, where it lies after a win, it goes thin by them (echo/giants.js). No picture here: tests/sky/giant-shape.test.mjs.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
export const THIN = .14, NEAR = .3, FREE = 1.3; // metres between the lens and its skin: thin up to NEAR, whole from FREE on
export function createShape() {
  const shapes = new WeakMap(), balls = [], p = new Vector3();
  function shape(B) {
    const f = B.body.form; let S = shapes.get(f); if (S) return S; const g = B.body.mesh.geometry.attributes, X = g.position.array, J = g.skinIndex.array, W = g.skinWeight.array, P = f.rig.P, n = X.length / 6, c = f.h * .1, cells = new Map(); // half of the points are the outline
    for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < 4; k++) if (W[i * 4 + k] > W[i * 4 + b]) b = k; const o = J[i * 4 + b], x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], key = Math.floor(x / c) + ' ' + Math.floor(y / c) + ' ' + Math.floor(z / c); if (!cells.has(key)) cells.set(key, [o, x - P[o * 3], y - P[o * 3 + 1], z - P[o * 3 + 2], c * .62]); }
    S = [...cells.values()]; shapes.set(f, S); return S;
  }
  return { balls(B) {
    if (!B?.body || B.duel /* DUEL: its own lens never comes into it */) return null; const S = shape(B), m = B.body.move, mesh = B.body.mesh, k = mesh.getWorldScale(p).x; balls.length = S.length;
    for (let i = 0; i < S.length; i++) { const [o, x, y, z, r1] = S[i], b = balls[i] ||= { x: 0, y: 0, z: 0, r: 0 }, qx = m.gq[o * 4], qy = m.gq[o * 4 + 1], qz = m.gq[o * 4 + 2], qw = m.gq[o * 4 + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      p.set(x + qw * tx + qy * tz - qz * ty + m.gp[o * 3], y + qw * ty + qz * tx - qx * tz + m.gp[o * 3 + 1], z + qw * tz + qx * ty - qy * tx + m.gp[o * 3 + 2]).applyMatrix4(mesh.matrixWorld); b.x = p.x; b.y = p.y; b.z = p.z; b.r = r1 * k; }
    return balls;
  } };
}
export function thinBody(balls, eye, me) {
  if (!balls) return 1; const x = me.x - eye.x, y = me.y + 1.1 - eye.y, z = me.z - eye.z, l = x * x + y * y + z * z || 1; let gap = FREE;
  for (const b of balls) {
    const ax = b.x - eye.x, ay = b.y - eye.y, az = b.z - eye.z, u = Math.max(0, Math.min(.9, (ax * x + ay * y + az * z) / l)), near = Math.sqrt(ax * ax + ay * ay + az * az) - b.r;
    gap = Math.min(gap, near, Math.sqrt((ax - x * u) ** 2 + (ay - y * u) ** 2 + (az - z * u) ** 2) - b.r + NEAR); // what is before you counts when it really covers you
  }
  const k = Math.max(0, Math.min(1, (gap - NEAR) / (FREE - NEAR))); return THIN + (1 - THIN) * k * k * (3 - 2 * k);
}
