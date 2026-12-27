// WOLKENTUIN, the Hundred-Year Night, a part: FILM 2, the forest transforms (60 to 75 s). Owner: the film session. This is a plain stand-in.
//   create(K) -> { play(done), stop(), update(dt), late(dt)?, dispose(), ready? }
//   play(done): begin; done('end') or done('skip') exactly once when it is over. The conductor made room before: nothing else is on the screen, you cannot move, and the lens is yours: set K.w.camera in late(dt), after everything has moved
//   stop(): over at once -> done('skip')     dispose(): everything given back, also in the middle
//   K.part('forest').setAwake(0..1) is yours while the film runs: 0 at its first picture, 1 at its last. The last picture is you on PLACES.you: no cut to another world
import { wait } from './stub.js';
export function create(K) { const W = wait(K, 'film2', 3); let t = 0; return { stub: true, play(done) { t = 0; W.go(done); }, stop() { W.stop(); }, update(dt) { if (W.on) K.part('forest')?.setAwake(Math.min(1, (t += dt) / 2.5)); }, dispose() { W.stop(); } }; }
