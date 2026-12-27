// The paint of a long film, made unseen while you still fight (def.spare in finale.js): of every thing only its paint counts, so a stand-in of one triangle carries it. No shape, no picture and no mirror is made or kept for it.
//   spare(space) { return keep.make(space, () => [mesh, points, ...]) }      make(S) { ... const paint = keep.take(); return { step, dispose() { ...; paint?.(); } } }
// The film makes its own things as always: three.js finds the programs that are there already. So the stand-ins may only go when the film is over: take() leaves them to the film
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const EMPTY = new T.BufferGeometry();
export function standIn(o) { // the same kind of thing: that decides which program is made
  const g = new T.BufferGeometry(), A = { position: { itemSize: 3 }, ...(o.geometry || EMPTY).attributes }; for (const n in A) g.setAttribute(n, new T.Float32BufferAttribute(new Float32Array(3 * A[n].itemSize), A[n].itemSize));
  const m = o.isPoints ? new T.Points(g, o.material) : o.isInstancedMesh ? new T.InstancedMesh(g, o.material, 1) : o.isSkinnedMesh ? new T.SkinnedMesh(g, o.material) : new T.Mesh(g, o.material); m.name = 'spell-spare'; m.frustumCulled = false; return m;
}
export function keeper() {
  let kept = null; return {
    make(space, list) { const all = list().map(standIn), mine = kept = () => { for (const o of all) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }; space.add(...all); return () => { if (kept === mine) { kept = null; mine(); } }; },
    take() { const old = kept; kept = null; return old; } };
}
