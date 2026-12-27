// WOLKENTUIN, the Hundred-Year Night: the empty chair on the floor of the Uninvited, as large as she is. The chair itself is one of the pieces of figure.js.
//   createChair(K) -> { at: { x, z }, show(0..1: how far it has come up out of the floor), up, update(), dispose() }
import { piece, CHAIR } from './figure.js';
const DEEP = 8.2; // so far under the floor it waits
export function createChair(K) {
  const q = K.places.arena, at = { x: q.x, z: q.z }; let k = 0, P = null, asked = false, gone = false;
  const fetchIt = () => { asked = true; Promise.resolve().then(() => piece(K, 'chair', { size: CHAIR.size })).then(o => { if (gone) return o.dispose(); P = o; P.root.visible = false; K.w.scene.add(P.root); }, e => console.warn('sky: without the chair', e?.message)); };
  return { at, get up() { return k; }, show(v) { k = v; }, update() { if (!asked) fetchIt(); if (!P) return; P.root.visible = k > .01; P.root.position.set(at.x, q.y - DEEP * (1 - k), at.z); }, dispose() { gone = true; P?.root.removeFromParent(); P?.dispose(); P = null; } };
}
