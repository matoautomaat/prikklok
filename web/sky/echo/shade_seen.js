// A COOLER PHONE: whose shadow can not fall in your picture is not drawn in the shadow map. That map is 42 by 42 metres all round you, and a phone held upright sees a narrow
// slice of it: a shadow is thrown by all that stands beside and behind you too. Nothing of the picture changes, for no dot of it ever looks there.
//   const D = createShadeSeen()      D.begin(planes, sun) once a picture: planes of a THREE.Frustum, sun: the way TO the sun
//   D.misses(at, r) -> true: a ball at `at`, r metres wide, and all the air behind it as seen from the sun, lies outside the picture
//   D.skip(o, g) -> the same for a thing of the scenery, one or a few dozen of it. Who moves by bones, the big batches and who is placed by paint of its own: never
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const FAR = 150, ROOM = [1.05, .5]; // FAR: metres, how deep the shadow map looks (look.js); ROOM: wind in the leaves, the soft edge of a shadow
const SIDES = [[0], [1], [2], [3], [5], [0, 2], [0, 3], [1, 2], [1, 3], [5, 0], [5, 1], [5, 2], [5, 3]]; // the four sides, the lens itself, and the corners between them (as in outside.js): beyond two added up is beyond one of them

export function createShadeSeen() {
  const sides = SIDES.map(() => new THREE.Plane()), way = new Float64Array(SIDES.length), V = new THREE.Vector3(), M = new THREE.Matrix4(); let on = false;
  const misses = (at, r) => { if (!on) return false; for (let k = 0; k < sides.length; k++) if (sides[k].distanceToPoint(at) + way[k] < -r) return true; return false; };
  return {
    begin(planes, sun) { on = !!sun; if (on) SIDES.forEach((l, k) => { const s = sides[k].copy(planes[l[0]]); if (l.length > 1) { s.normal.add(planes[l[1]].normal); s.constant += planes[l[1]].constant; s.normalize(); } way[k] = Math.max(0, -s.normal.dot(sun) * FAR); }); },
    misses,
    skip(o, g) {
      if (!on || o.isSkinnedMesh || o.isBatchedMesh || o.isInstancedMesh && (o.count > 64 || o.customDepthMaterial && !o.userData.stands) || !g.attributes.position?.array?.length || g.isInstancedBufferGeometry) return false;
      if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; if (!(b.radius > 0)) return false;
      if (!o.isInstancedMesh) return misses(V.copy(b.center).applyMatrix4(o.matrixWorld), b.radius * o.matrixWorld.getMaxScaleOnAxis() * ROOM[0] + ROOM[1]);
      for (let i = 0; i < o.count; i++) { M.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld); if (!misses(V.copy(b.center).applyMatrix4(M), b.radius * M.getMaxScaleOnAxis() * ROOM[0] + ROOM[1])) return false; }
      return true;
    },
  };
}
