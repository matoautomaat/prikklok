// WOLKENTUIN, the Hundred-Year Night, a part: THE CHOICE (step 6): you bring the empty chair, she sits down, the thread lets go. The scene: house_scene.js, choice_chair.js, choice_thread.js
//   create(K) -> { set(s), near, update(dt), dispose() }     set(s): in every picture while it is this step and you are up there
//   The giant was only thread round a small old lady: she stands in front of what kneels there, and as strand after strand lets go, K.part('boss').body.sit(0..1) is told how far it is
//   She sits and all is said: K.wake(). No line: nothing happened, and the button asks again
import { PLACES } from './places.js';
import { hang } from './house_part.js';
const spot = (q, dz = 0) => ({ x: q.x, y: q.y, z: q.z + dz, yaw: 0 });
export function create(K) {
  let s = null; const H = hang(K, 6, { spots: { get her() { return spot(PLACES.arena, K.part('boss')?.body ? 3.4 : 0); }, chair: spot(PLACES.chair) }, async done() { await K.wake(); }, loose(k) { K.part('boss')?.body?.sit?.(k); } });
  return { get story() { return H.story; }, set(v) { s = v; H.set(true); }, get near() { return s && (!H.on || H.story.sat) ? K.offer('chair', H.on ? spot(PLACES.arena, 2) : PLACES.chair, 6, 'hand', 'b_chair', 'uninvited', () => K.wake(), 6) : null; }, update() { H.update(); }, dispose() { s = null; H.dispose(); } };
}
