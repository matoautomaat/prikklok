// How you reach an animal (the owner, 25-12: "the way you reach in combat"). Your first blow brings you to it, the next ones stay with it,
// and no blow goes into the air while somebody stands right beside you. Part of what the service plays again: no clock, no chance.
//   not over an edge or through a wall (trace), not up or down a ledge, and not when your stick says that you walk away from it.
import { Math } from './rt_exact.js';
import { DT, clamp, dist, trace, turn, yawTo } from './rt_space.js';
import { fair } from './rt_target.js';

export const LEAP = {
  first: 3.6, chain: .9, // metres you come nearer with the first blow, and with the ones after it
  most: 6.2, // never from further away than this, also with a long spear
  speed: 19, late: .16, // metres a second; the blow lands at most this many seconds later for it
  force: .75, // a blow that first had to come to it is lighter: you reach them more easily, a fight stays as long as it was
  into: .38, // so far inside your reach you end
  way: 1.2, turn: 12, level: 1.2, // radians between your stick and the animal; radians a second it turns with who moves; metres higher or lower
};
const flat = (p, e) => Math.abs((e.y || 0) - (p.y || 0)) < LEAP.level;
const wanted = (h, yaw) => h.way == null || Math.abs(turn(h.way - yaw)) < LEAP.way;

// Your target stands too far off, and another one right beside you: this blow is for that one. Not when you hold on to your target yourself.
export function beside(F, range, first) {
  const p = F.player, t = F.target; if (!t || F.locked || t.hp > 0 && dist(p, t) <= range + (first ? LEAP.first : LEAP.chain)) return t;
  let best = null, least = range;
  for (const e of F.enemies) if (e !== t && fair(F, e) && flat(p, e)) { const d = dist(p, e); if (d < least) { least = d; best = e; } }
  return best || t;
}
// -> metres this blow has to bring you nearer; 0: an ordinary blow.
export function leapOf(F, yaw, range, first) {
  const p = F.player, e = F.target; if (!e?.hp || e.peaceful || !p.ground || !flat(p, e) || !wanted(F.hero, yaw) || Math.abs(turn(yawTo(p, e) - yaw)) > .5 || !F.visible(p, e)) return 0;
  const d = dist(p, e), gap = d - range + LEAP.into; return d < LEAP.most && gap > .5 && gap <= (first ? LEAP.first : LEAP.chain) ? gap : 0;
}
// One step of the way, until the blow lands: it turns with who moves, and stops where the ground does.
export function closeIn(F, a, range) {
  const p = F.player, e = F.target; if (!e?.hp || a.prey !== e || !p.ground) return;
  const to = turn(yawTo(p, e) - a.yaw); if (Math.abs(to) > 1.1) return;
  a.yaw += clamp(to, -LEAP.turn * DT, LEAP.turn * DT);
  const gap = Math.min(dist(p, e) - range + LEAP.into, a.leap); if (gap <= 0) return;
  const was = { x: p.x, z: p.z }, q = trace(F, p, a.yaw, Math.min(gap, LEAP.speed * DT)); p.x = q.x; p.y = q.y; p.z = q.z; a.leap -= dist(was, p);
}
