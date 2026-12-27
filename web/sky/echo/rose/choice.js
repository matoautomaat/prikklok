// WOLKENTUIN, the Hundred-Year Night, a part: THE CHOICE (step 6): you bring the empty chair, she sits down, the thread lets go. Owner: the hero session. This is a plain stand-in.
//   create(K) -> { set(s), near, update(dt), late(dt)?, view?, dispose(), ready? }
//   set(s): in every picture while it is this step and you are up there. She kneels on PLACES.arena: K.part('boss').body. When she sits and all is said: await K.wake() -> true: the service wakes the forest and both films follow by themselves; false: no line, nothing happened, offer it again
import { PLACES } from './places.js';
export function create(K) { let s = null; return { stub: true, set(v) { s = v; }, get near() { return s && K.offer('chair', PLACES.chair, 6, 'hand', 'b_chair', 'uninvited', () => K.wake(), 6); }, update() {}, dispose() { s = null; } }; }
