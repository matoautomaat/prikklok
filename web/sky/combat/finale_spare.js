// The paint of a long film, made unseen while you still fight (def.spare in finale.js): of every thing only its paint counts, so a stand-in of one triangle carries it. No shape, no picture and no mirror is made or kept for it.
//   spare(space) { return keep.make(space, () => [mesh, points, ...]) }      make(S) { ... const paint = keep.take(); return { step, dispose() { ...; paint?.(); } } }
// The film makes its own things as always: three.js finds the programs that are there already. So the stand-ins may only go when the film is over: take() leaves them to the film
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const EMPTY = new T.BufferGeometry();
export function standIn(o) { // the same kind of thing: that decides which program is made
  const g = new T.BufferGeometry(), A = { position: { itemSize: 3 }, ...(o.geometry || EMPTY).attributes }; for (const n in A) g.setAttribute(n, new T.Float32BufferAttribute(new Float32Array(3 * A[n].itemSize), A[n].itemSize));
  const m = o.isPoints ? new T.Points(g, o.material) : o.isInstancedMesh ? new T.InstancedMesh(g, o.material, 1) : o.isSkinnedMesh ? new T.SkinnedMesh(g, o.material) : new T.Mesh(g, o.material); m.name = 'spell-spare'; m.frustumCulled = false; m.receiveShadow = o.receiveShadow; return m;
}
export function keeper() {
  let kept = null; return {
    make(space, list) { const all = list().map(standIn), mine = kept = () => { for (const o of all) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }; space.add(...all); return () => { if (kept === mine) { kept = null; mine(); } }; },
    take() { const old = kept; kept = null; return old; } };
}
// ONE BY ONE: what is made ready gets into the world one thing at a time, so no picture of the fight waits for a whole film. step() as often as you like. free: may another film be made ready now?
// CALM: never while a spell is under way or has only just been, for that makes paint of its own, and never while something else still waits for the graphics card: two at once was the longest wait of a fight. Not for ever: after HELD seconds it goes on all the same.
export const FIRST = 3, EACH = .6, AFTER = 1.5, HELD = 6; // seconds: after the first time that is asked; between two; after a spell; as long as it may be held back
export function createTurns(now = () => performance.now() / 1000) {
  let row = [], start = null, next = 0, cast = -99, held = null; const calm = busy => { const t = now(); if (!busy && t - cast >= AFTER) { held = null; return true; } held ??= t; return t - held >= HELD; }; return {
    cast() { cast = now(); }, calm,
    get free() { return start !== null && now() - start >= FIRST && !row.length; }, get waiting() { return row.length; },
    add(g) { for (const o of [...g.children]) { o.removeFromParent(); row.push([g, o]); } }, drop(g) { for (const [q, o] of row) if (q === g) g.add(o); row = row.filter(q => q[0] !== g); } /* back where its maker looks for it, to be thrown away */,
    step(busy = false) { const t = now(); start ??= t; if (!row.length || t < next || !calm(busy)) return; held = null; next = t + EACH; const [g, o] = row.shift(); g.add(o); }, rest() { row = []; start = held = null; cast = -99; } };
}
