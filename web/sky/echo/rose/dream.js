// WOLKENTUIN, the Hundred-Year Night, a part: THE DREAM CLIMB. Owner: the dream session. This is a plain stand-in.
//   create(K) -> { start(finished), stop(), update(dt), late(dt)?, near?, view?, dispose(), ready? }
//   start(finished): you were just put on PLACES.foot; finished() once when you stand on PLACES.arena, up at the top. Falling = back where you last stood (K.hop), nothing lost. No sooner than 15 s: the service checks it
//   The top floor (PLACES.arena) stays there after finished(), for the fight and the chair, until dispose()
//   K.solids.add([{ kind, x, y, z, ... }]) -> id: what you stand on, as in the course of a land     near: something for the button { id, d, x, y, z, icon, label, name, use() }     view: { dist, up } for the lens
import { PLACES } from './places.js';
import { wait } from './stub.js';
export function create(K) {
  const W = wait(K, 'dream', 16), id = K.solids.add([PLACES.foot, PLACES.arena].map(q => ({ kind: 'cyl', x: q.x, y: q.y, z: q.z, r: q.r, h: 1 })));
  return { stub: true, start(finished) { W.go(r => { if (r !== 'end') return; const q = PLACES.arena; K.hop({ x: q.x, y: q.y + .05, z: q.z + 12, yaw: Math.PI }); finished(); }); }, stop() { W.stop(); }, update() {}, dispose() { W.stop(); K.solids.drop(id); } };
}
