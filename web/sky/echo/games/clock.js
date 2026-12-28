// SMALL GAMES: the clock. Seconds on the wall count, not how many pictures a phone makes: a slow phone drives as fast as a quick one, and its time is as honest.
//   const W = createWall()          W.tick() -> seconds since the last tick, at most `most` (a phone that was put away does not jump ahead)
//   const P = createPace(step)      P.run(t, f): calls f once for every whole step up to t     P.reset()
export const MOST = 0.25; // four pictures a second is the least that still keeps up
export function createWall(most = MOST, now = () => performance.now()) { let at = null; return { tick() { const n = now(), d = at == null ? 0 : (n - at) / 1000; at = n; return Math.min(most, Math.max(0, d)); }, reset() { at = null; } }; }
export function createPace(step, most = MOST) { let was = 0, acc = 0; return { run(t, f, cap = most) { acc = Math.min(acc + Math.max(0, t - was), cap); was = Math.max(was, t); let n = 0; while (acc >= step - 1e-9) { acc -= step; n++; f(); } return n; }, reset() { was = acc = 0; } }; }
