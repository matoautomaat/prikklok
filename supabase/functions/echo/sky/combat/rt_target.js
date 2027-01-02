// Whom your blows go to. It stays the one you have; it only changes when you ask for it (a key, a tap, a flick), or when you strike while
// you walk to somebody else who stands near. Never in the middle of a blow, and never to and fro. Fixed rules, the same on the server.
import { Math } from './rt_exact.js';
import { dist, turn, yawTo } from './rt_space.js';
import { falls } from './rt_chain.js';

export const PICK = { near: 3, reach: 5.2, way: .6, off: .8, better: 1.2, sign: 2.5 };
export const fair = (F, e) => !!e && e.hp > 0 && !e.peaceful && !(e.born > 0) && dist(F.player, e) <= 18 && F.visible(F.player, e);
const sign = (F, e) => e.cue && !e.cue.plain && e.cue.duration > e.cue.t && dist(F.player, e) <= PICK.near ? PICK.sign : 0; // who is about to hit you from close by goes before
const cost = (F, e, way) => dist(F.player, e) + (way == null ? 0 : 3.2 * Math.abs(turn(way - yawTo(F.player, e)))) - sign(F, e);

export function first(F, way = null) {
  let best = null, least = Infinity;
  for (const e of F.enemies) { if (!fair(F, e)) continue; const c = cost(F, e, way); if (c < least) { least = c; best = e; } }
  return best;
}
// The next one if you ask for another: round you, always the same way round, so you never miss one. side: -1 the other way round.
export function nextOf(F, side = 1) {
  const p = F.player, old = F.target, from = old && old.hp > 0 ? yawTo(p, old) : p.yaw || 0; let best = null, least = Infinity;
  for (const e of F.enemies) {
    if (e === old || !fair(F, e)) continue;
    let a = side * turn(from - yawTo(p, e)); if (a <= 0) a += 2 * Math.PI;
    if (a < least) { least = a; best = e; }
  }
  return best || (fair(F, old) ? old : null);
}
// You strike while you walk to another animal: that one is meant.
export function meant(F, input) {
  const p = F.player, old = F.target, way = input.move;
  if (!old || F.locked || F.hero.action || !(input.attack || input.skill || falls(F, input) /* the held blow comes now */) || !Number.isFinite(way) || Math.abs(turn(way - yawTo(p, old))) < PICK.off) return old;
  const e = first(F, way); if (!e || e === old || dist(p, e) > PICK.reach || Math.abs(turn(way - yawTo(p, e))) > PICK.way) return old;
  return cost(F, e, way) + PICK.better < cost(F, old, way) ? e : old;
}
