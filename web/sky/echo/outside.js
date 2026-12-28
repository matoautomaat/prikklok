// FILM WEIGHT: who stands wholly outside the picture is not drawn. three.js asks that of things, but a body that moves by bones is always drawn whole (people), or judged by a
// ball twice its size (animals): in the film of a great spell, where the lens stands close to you, the giant behind it, a friend beside it and the animal under him
// cost 32,000 triangles of which not one was in the picture. Here the outermost points of every bone, where the bones have them now, are held against the view. As soon as they
// reach over every side of it the body is drawn, so who is seen costs next to nothing.
//   const out = createOutside(); out.begin(planes) once a picture (of a THREE.Frustum)      out(o) -> true: nothing of o is in the picture      o: a SkinnedMesh, its bones up to date
// A body it cannot read, or not yet (one new shape a picture, that never costs a hitch), is drawn.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const ROOM = [.15, .03]; // room round those points: metres, and a part of how large the body is. Between the points of the largest giant 6 cm of it stick out; the rest is for its line and for hair in the wind
const WAYS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x > 0 || !x && (y > 0 || !y && z > 0)) WAYS.push([x, y, z]); // thirteen lines through a cube: its sides, edges and corners
const SIDES = [[0], [1], [2], [3], [5], [0, 2], [0, 3], [1, 2], [1, 3], [5, 0], [5, 1], [5, 2], [5, 3]]; // the four sides, the lens itself (a giant behind it reaches past every side), and the corners between them: two sides added up

// of a shape: per bone the first and the last point along each of those lines, of all points that the bone moves, however little
export function pointsOf(g) { // it runs in the picture in which a body is first drawn in a film, so with plain lists: that is nearly three times as fast
  const { position: p, skinIndex: I, skinWeight: w } = g.attributes, n = WAYS.length, by = [], on = new Float64Array(n), flat = Int8Array.from(WAYS.flat()), J = I.array, H = w.array, a = I.itemSize, b = w.itemSize, plain = !I.isInterleavedBufferAttribute && !w.isInterleavedBufferAttribute; let size = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); size = Math.max(size, Math.abs(x), Math.abs(y), Math.abs(z)); for (let j = 0; j < n; j++) on[j] = x * flat[j * 3] + y * flat[j * 3 + 1] + z * flat[j * 3 + 2];
    for (let k = 0; k < 4; k++) if ((plain ? H[i * b + k] : w.getComponent(i, k)) > 0) { const q = plain ? J[i * a + k] : I.getComponent(i, k), e = by[q] ||= { lo: new Float64Array(n).fill(1e9), hi: new Float64Array(n).fill(-1e9), at: new Int32Array(n * 2) }, { lo, hi, at } = e; for (let j = 0; j < n; j++) { const v = on[j]; if (v < lo[j]) { lo[j] = v; at[j] = i; } if (v > hi[j]) { hi[j] = v; at[n + j] = i; } } }
  }
  const all = new Set(); for (const e of by) if (e) for (const i of e.at) all.add(i); return { list: [...all], size };
}

export function createOutside() {
  const known = new WeakMap(), P = new THREE.Vector3(), Q = new THREE.Vector3(), W = new THREE.Matrix4(), B = new THREE.Matrix4(), sides = SIDES.map(() => new THREE.Plane()), full = (1 << SIDES.length) - 1; let fresh = 0;
  function out(o) {
    const g = o.geometry, a = g.attributes, M = o.skeleton?.boneMatrices; if (!M || !a.skinIndex || !a.skinWeight || !(a.position?.count > 8) || !a.position.array?.length) return false;
    let S = known.get(g); if (!S) { if (fresh-- <= 0) return false; known.set(g, S = pointsOf(g)); } if (!S.list.length) return false;
    W.multiplyMatrices(o.matrixWorld, o.bindMatrixInverse); let left = full; const room = ROOM[0] + ROOM[1] * S.size * 2 * o.matrixWorld.getMaxScaleOnAxis(); // left: the sides that all of it so far is beyond
    for (const i of S.list) {
      Q.fromBufferAttribute(a.position, i).applyMatrix4(o.bindMatrix); let x = 0, y = 0, z = 0, sum = 0;
      for (let k = 0; k < 4; k++) { const w = a.skinWeight.getComponent(i, k); if (!w) continue; P.copy(Q).applyMatrix4(B.fromArray(M, a.skinIndex.getComponent(i, k) * 16)); x += P.x * w; y += P.y * w; z += P.z * w; sum += w; }
      if (!(sum > .5)) return false; P.set(x / sum, y / sum, z / sum).applyMatrix4(W); for (let k = 0; k < sides.length; k++) if (left & 1 << k && !(sides[k].distanceToPoint(P) <= -room)) left &= ~(1 << k); if (!left) return false;
    }
    return true;
  }
  out.begin = planes => { fresh = 1; SIDES.forEach((l, k) => { const s = sides[k].copy(planes[l[0]]); if (l.length > 1) { s.normal.add(planes[l[1]].normal); s.constant += planes[l[1]].constant; s.normalize(); } }); };
  return out;
}
