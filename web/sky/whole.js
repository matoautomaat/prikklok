// CLOUD GARDEN: the triangles of a thing itself. Behind them in the same list its simpler forms may lie, for when it is far away (echo/lighter.js): those are the same
// thing once more. Who makes something out of a drawn shape (gloves out of a hand, hair flat under a helmet) takes this list, or it wears itself several times.
import { BufferAttribute } from '../vendor/three-0.188.0/three-wok.min.js';
const cut = new WeakMap();
export function whole(g) { // -> the list (a BufferAttribute), or null when there is none
  const I = g.index, n = g.userData?.lite?.full; if (!I || !(n > 0) || n >= I.count) return I;
  let q = cut.get(I); if (!q) cut.set(I, q = new BufferAttribute(I.array.slice(0, n), 1)); return q;
}
