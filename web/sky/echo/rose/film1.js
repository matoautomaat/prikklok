// WOLKENTUIN, the Hundred-Year Night, a part: FILM 1, Elowen transforms (about 30 s). Owner: the castle art session. This is a plain stand-in.
//   create(K) -> { play(done), stop(), update(dt), late(dt)?, dispose(), ready? }
//   play(done): begin; done('end') or done('skip') exactly once when it is over. The conductor made room before: nothing else is on the screen, you cannot move, and the lens is yours: set K.w.camera in late(dt), after everything has moved
//   stop(): over at once -> done('skip')     dispose(): everything given back, also in the middle
//   K.her(): her figure, standing on PLACES.meadow. Film 2 follows in the same picture: end where it can begin
import { wait } from './stub.js';
export function create(K) { const W = wait(K, 'film1', 3); return { stub: true, play(done) { W.go(done); }, stop() { W.stop(); }, update() {}, dispose() { W.stop(); } }; }
