// THE LAST SCENE IS YOURS TO SEE: who is still striking when it falls keeps tapping for a while, and that is no wish to go on. So only a fresh press ends it: after a moment in
// which you did nothing, and never in its first seconds. A key that is held down repeats itself: that is no press at all. No picture here: tests/sky/duel-skip.test.mjs.
import { END } from './table.js';
const DOWN = ['pointerdown', 'keydown'], UP = ['pointerup', 'pointercancel', 'keyup'];
// wait(ms) -> a promise, long: seconds the scene takes, over() -> there is nothing left to wait for. -> true: you ended it
export async function untilOver(wait, long, T = globalThis, clock = () => performance.now() / 1000, over = () => false) {
  const from = clock(); let was = from, tap = false;
  const down = e => { const n = clock(); if (!e?.repeat && n - from > END.skip && n - was > END.quiet) tap = true; was = n; }, up = () => { was = clock(); };
  for (const k of DOWN) T.addEventListener?.(k, down, true); for (const k of UP) T.addEventListener?.(k, up, true);
  try { for (let i = 0; i < long * 10 && !tap && !over(); i++) await wait(100); } finally { for (const k of DOWN) T.removeEventListener?.(k, down, true); for (const k of UP) T.removeEventListener?.(k, up, true); } return tap;
}
