// How a wild animal moves its feet: it sets off and brakes instead of sliding, walks round what stands in its way, and never
// stands inside another one or inside you. Part of what the service plays again: no clock, no chance of its own.
import { Math } from './rt_exact.js';
import { BY_ID } from '../echo/rules/species.js';
import { DT, clamp, dist, trace, turn, yawTo } from './rt_space.js';

export const rate = e => DT * (e.rate ?? 1); // its own clock: a spell may slow it, never the clock of the fight
const UP = .24, DOWN = .4; // metres a second it gains and loses in one tick
const LOOK = .9, KEEP = .4; // how far a way round must be open, how long it keeps to it
const SIDES = [.6, -.6, 1.15, -1.15, 1.75, -1.75, 2.4, -2.4];
const YOU = .36; // your own half width
export const COLD = { boss: .8, small: .5 }; // UNBOWED: what is left of the pace of who walks in ice; a boss loses at most a fifth
export const cold = e => (e.slow > 0 ? e.boss ? COLD.boss : COLD.small : 1);
export const wide = e => e.wide ||= Math.min(.6, BY_ID[e.species]?.stages?.[e.stage ? 1 : 0]?.r || .36);

// At full speed at once: jumps and short sprints. -> how far it came
export function go(F, e, yaw, v) {
  const q = trace(F, e, yaw, v * rate(e) * cold(e) * (e.spur > 0 ? 1.15 : 1)), went = dist(e, q);
  e.x = q.x; e.y = q.y; e.z = q.z; return went;
}
// Walking. -> how far it came
export function walk(F, e, yaw, v) {
  const was = F.t - e.strode < 1.5 * DT ? e.pace || 0 : 0, bend = Math.abs(turn(yaw - (e.head ?? yaw)));
  e.pace = clamp(v, was - DOWN, was + UP) * (bend > 1.2 ? .4 : 1); e.head = yaw; // to turn right round it has to stop first
  e.strode = F.t; let way = yaw;
  if (e.detour > 0) { e.detour -= rate(e); way = e.around; }
  const step = e.pace * rate(e) * cold(e), went = go(F, e, way, e.pace);
  if (step > .004 && went < step * .35) { // a tree, a wall, the edge: the first side that is open, the near ones first
    const side = e.wheel || 1, k = SIDES.find(k => dist(e, trace(F, e, yaw + k * side, LOOK)) > LOOK - .1);
    e.detour = KEEP; e.around = yaw + (k === undefined ? Math.PI : k * side);
  }
  return went;
}

// Who stops walking brakes: two or three short steps, never dead still from one picture to the next.
export function coast(F, e) {
  if (!(e.pace > 0) || e.strode === F.t) return;
  if (e.cue || e.string || e.habit || e.open > 0 || e.stun > 0 || !(e.hp > 0) || e.leap > 0) { e.pace = 0; return; }
  e.pace = Math.max(0, e.pace - DOWN); go(F, e, e.detour > 0 ? e.around : e.head, e.pace); e.strode = F.t;
}
const loose = e => e.hp > 0 && !e.boss && !e.stationary && !(e.lift > 0) && !(e.cue && e.cue.t >= e.cue.duration * e.cue.lock) && !e.habit?.free;
// Once a step, after everybody has moved. A blow whose line stands still is left alone: what you see must stay true.
export function apart(F) {
  const list = F.enemies, p = F.player, h = F.hero;
  for (let i = 0; i < list.length; i++) {
    const e = list[i]; if (!(e.hp > 0) || e.helper) continue; // helpers of a practice boss keep their own places
    for (let j = i + 1; j < list.length; j++) {
      const q = list[j]; if (!(q.hp > 0) || q.helper || Math.abs(e.y - q.y) > 1.5) continue;
      const over = (e.boss || q.boss ? 1.4 : 0) + wide(e) + wide(q) + .12 - dist(e, q); if (over <= 0) continue;
      const yaw = dist(e, q) > .02 ? yawTo(e, q) : 1 + 2.1 * i, a = loose(e), b = loose(q), n = Math.min(over, 3.2 * DT) / (a && b ? 2 : 1);
      if (b) Object.assign(q, trace(F, q, yaw, n));
      if (a) Object.assign(e, trace(F, e, yaw + Math.PI, n));
    }
    if (!loose(e) || e.side === 'friend' || !(h.hp > 0) || h.dodge || h.flight || h.hover || h.hidden || p.ground === false || Math.abs(p.y - e.y) > 1.5) continue;
    const over = YOU + wide(e) - dist(e, p); // it steps out of you, you are never moved
    if (over > 0) Object.assign(e, trace(F, e, dist(e, p) > .02 ? yawTo(p, e) : e.yaw + Math.PI, Math.min(over, 3.2 * DT)));
  }
}
