// NO BOSS IS EVER HELD (the owner, 27-12-2026: "I don't want any bosses to be able to be stunned or to be paralyzed ... All bosses should be moving at all times").
// Every giant, the lords of the castle, and the practice bosses. What you earn stays: when its bar is full, after a perfect answer, with its horns in the slag, with its
// throat struck, it does not strike for a while and every blow of yours counts for more. But it staggers on its feet: from the first tick it goes on walking, to and
// fro before you and never out of its lair. Only at its entrance, when an act changes, in a finishing film and in death may it stand.
//   restless()  the last word of every step of a boss: whoever has not moved, turned or struck in this step, sways one step. So it holds for whatever stopped it, new things too.
//   cold()      ice makes a boss at most a fifth slower, others as they always were
// No clock and no chance: the service plays the same fight again.
import { TOWER } from './rt_bellhart.js';
import { Math } from './rt_exact.js';
import { DT, clamp, dist, turn, yawTo } from './rt_space.js';
import { walk } from './rt_walk.js';

export const UNBOWED = { shake: .25, gait: 1, weave: 2.4, turn: .022, sway: .012, beat: 4.2, near: 1.6, wide: { ashyoke: 3.3, empress: 0 }, lair: 9 }; // seconds of the shake · metres a second, and how quickly it comes back again · radians a step it still turns after you, and to and fro · how quickly · how close to you, how far from home
const EVEN = 1 / 32768; // less than this in one step is no movement: two of the fine grid of rt_threats.js

const drags = e => e.stun > 0 || e.broken > 0 || e.open > 0;
// was: where it stood when its step began. busy: it strikes, or this is one of the moments in which it may stand.
export function restless(F, e, was, busy) {
  if (!e.boss || !(e.hp > 0) || e.peaceful || e.dummy || e.side === 'friend' || busy || e.under || F.result || F.finale) return false;
  if (Math.abs(e.x - was.x) + Math.abs(e.z - was.z) > EVEN || Math.abs(turn(e.yaw - was.yaw)) > EVEN) return false;
  const p = F.player, to = yawTo(e, p), d = dist(e, p), lair = (e.keeps || UNBOWED.lair) - 1;
  // Slower to turn while it staggers, or its soft side would be gone at once.
  const most = UNBOWED.turn * (drags(e) ? .5 : 1), sway = UNBOWED.sway * Math.sin(F.t * UNBOWED.beat) + (Math.sin(F.t * UNBOWED.beat) < 0 ? -.001 : .001);
  e.yaw = turn(e.yaw + clamp(turn(to - e.yaw), -most, most) * (drags(e) ? .5 : 1) + sway);
  if (e.stationary || e.holds) return true;
  // To and fro across your line, and a step back when you stand under it: it keeps its place in the fight, and it is never still.
  const home = e.home && dist(e, e.home) > lair, side = Math.sin(F.t * UNBOWED.weave) < 0 ? -1 : 1, at = { x: e.x, z: e.z };
  walk(F, e, home ? yawTo(e, e.home) + .5 * side : to + side * (Math.PI / 2 + (d < (UNBOWED.wide[e.boss] ?? UNBOWED.near) ? .8 : 0)), UNBOWED.gait);
  if (e.boss === 'bellhart' && Math.abs(e.x - e.home.x) < TOWER.x && e.z < e.home.z - TOWER.z) { e.x = at.x; e.z = Math.max(at.z, e.home.z - TOWER.z); } // its tower stands there
  if (dist(e, at) < UNBOWED.gait * DT * .1) e.detour = 0; // a wall: it only turns, until it weaves back
  return true;
}
