// WOLKENTUIN, the Hundred-Year Night, a part: FILM 3, "The Last Guest" (about 66 s), the truth about the Uninvited. It comes FIRST, then film 1, then film 2. The story: docs/stories/last-guest.md
//   create(K) -> { play(done, { first, guest }), stop(), update(dt), late(dt), dispose(), ready }
//   play: done('end') or done('skip') exactly once. first: it is his very first time, so no way out is shown; else there is one, as in films 1 and 2. guest: a friend who only stands by; he may always go
//   stop(): over at once -> done('skip')     dispose(): everything given back, also in the middle
//   Sound: K.part('sound'), as in the other two. The next film starts in the same picture: leave it black at the end.
// Not made yet: a line of text in its place.
import { wait } from './stub.js';
export function create(K) { const f = wait(K, 'film 3', 3); return { stub: true, get on() { return f.on; }, play(done) { f.go(done); }, stop() { f.stop(); }, dispose() { f.stop(); } }; }
