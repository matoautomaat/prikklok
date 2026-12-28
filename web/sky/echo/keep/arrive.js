// A yard of the demon castle fights as a whole. Every 90 seconds new ones climb out of the lava or come down the wall; are you there already, the first of them
// began alone and the others stood by. So who has seen you looks at you and waits (combat/aggro.js: armed) until all of its yard stand, but never longer than WAIT;
// until then no blow finds it either (combat/integration.js), just as none finds who still climbs.
//   const A = createArrive()    A.up(o, list, now)  -> may it begin?   now: seconds
export const WAIT = 3.5;
const comes = q => q.here && !q.bye && !q.inCombat && !q.out && !q.won && (!q.B || q.come > 0 || q.fade < .45);
export function createArrive() {
  const since = new Map();
  return { up(o, list, now) {
    if (!o.wild.demon) return true; const id = o.home.id; let more = false; for (const q of list) if (q !== o && q.home === o.home && comes(q)) { more = true; break; }
    if (!more) { since.delete(id); return true; } if (!since.has(id)) { since.clear(); since.set(id, now); } return now - since.get(id) >= WAIT;
  } };
}
