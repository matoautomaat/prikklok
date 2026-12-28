// The green island is behind you while you look into the demon castle, yet all of it was still handed to the picture. This says exactly when none of it can be seen.
//   const B = createBehind(w);  B.step(on) -> true when nothing that stands on the island is in the picture. The big parts of the turtle go by their own box.   B.back()
// The lens used here is a little wider than yours, so what comes back is there before you have turned to it.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
export const LAND = [-60, -6, -78, 60, 90, 90]; // what stands on the island, with its boat and its cannon tower: from x y z to x y z
const WIDER = 1.35, PARTS = /^(lt_shell|lt_growth|body)$/;
export function createBehind(w) {
  const land = new THREE.Box3(new THREE.Vector3(...LAND.slice(0, 3)), new THREE.Vector3(...LAND.slice(3))), F = new THREE.Frustum(), M = new THREE.Matrix4(), P = new THREE.Matrix4(), gone = new Map(); let parts = null;
  const lens = c => { c.updateMatrixWorld(); P.copy(c.projectionMatrix); P.elements[0] /= WIDER; P.elements[5] /= WIDER; F.setFromProjectionMatrix(M.multiplyMatrices(P, c.matrixWorldInverse)); };
  const find = () => { const T = w.scene.children.flatMap(g => [g, ...g.children]).find(o => o.isGroup && o.name === 'turtle'); if (!T) return []; T.updateMatrixWorld(true); const l = []; T.traverse(o => { if (o.isMesh && o.geometry && !o.isSkinnedMesh) { let q = o; while (q !== T && !PARTS.test(q.name)) q = q.parent; if (q === T) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); l.push([o, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(2)]); } }); return l; };
  const give = o => { if (gone.has(o)) { o.layers.mask = gone.get(o); gone.delete(o); } };
  return {
    step(on) {
      if (!on || !w.camera) { this.back(); return false; } lens(w.camera); if (!parts?.length) parts = find();
      for (const [o, box] of parts) if (F.intersectsBox(box)) give(o); else if (o.layers.mask) { gone.set(o, o.layers.mask); o.layers.mask = 0; }
      return !F.intersectsBox(land);
    },
    back() { for (const o of [...gone.keys()]) give(o); }, get gone() { return gone.size; },
  };
}
