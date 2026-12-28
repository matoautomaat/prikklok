// SMALL GAMES: the clock. Seconds on the wall count, not how many pictures a phone makes: a slow phone plays as fast as a quick one.
//   const W = createWall()          W.tick() -> seconds since the last tick, at most `most` (a phone that was put away does not jump ahead)
export const MOST = 0.25; // four pictures a second is the least that still keeps up
export function createWall(most = MOST, now = () => performance.now()) { let at = null; return { tick() { const n = now(), d = at == null ? 0 : (n - at) / 1000; at = n; return Math.min(most, Math.max(0, d)); }, reset() { at = null; } }; }
