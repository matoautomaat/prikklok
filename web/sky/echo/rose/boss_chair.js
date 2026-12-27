// WOLKENTUIN, the Hundred-Year Night: the empty chair on the floor of the Uninvited. The same one that stands at the birthday table (chair.js), as large as she is.
//   createChair(K) -> { show(0..1: how far it has come up out of the floor), update(), dispose() }
import { bench } from '../habitat/shapes_a.js';
import { maker } from '../tales/shapes.js';
import { build } from './chair.js';
const SIZE = 5.9, DEEP = 7.2; // its seat is 2.9 m high: .345 of her height
export function createChair(K) {
  const q = K.places.arena, B = bench({ row: { id: 'rose boss chair' }, look: K.look, ground: () => 0 }), o = B.mesh(build(maker()), { name: 'the empty chair' }); let k = 0; o.scale.setScalar(SIZE); o.visible = false; K.w.scene.add(B.G);
  return { mesh: o, show(v) { k = v; }, update() { o.visible = k > .01; if (o.visible) o.position.set(q.x, q.y - DEEP * (1 - k), q.z); }, dispose() { K.w.scene.remove(B.G); B.dispose(); } };
}
