// How a wild animal notices you (the owner, 25-12: "the way the monsters see you"). Only on this phone, only before a fight.
//   It sees what is in front of it, and hears what is near: walk softly behind it and it goes on grazing, run and it looks up sooner.
//   Its attention fills from 0 to 1; you see that in its head and in the sign above it. Go away in time and it goes back to what it did.
//   One that has noticed you wakes its neighbours: one after the other, the nearest first.
export const VIEW = { front: 1.05, side: 1.9, behind: .55, soft: 2.4, fast: 5.5 }; // radians to one side; share of the distance behind its back; metres a second
export const FILL = { quick: .4, slow: 1.1, fall: .8 }; // seconds to notice you when you stand before it, and at the edge of its sight; how fast it forgets
export const LOOK = .3; // from here on the head turns to you
export const ALARM = { reach: 7, first: .5, next: .65, stare: 2.6 }; // metres; seconds until the nearest looks up, then the next one; how long who does not attack keeps looking

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// How far it notices you from here. range: how far it sees straight ahead.
export function senses(o, p, range) {
  const b = o.b, v = Math.hypot(p.vx || 0, p.vz || 0);
  if (o.pose === 'sleep') return v > VIEW.fast ? range * 1.5 : v && v < VIEW.soft ? range * .6 : range; // only its ears
  const off = Math.abs(wrap(Math.atan2(p.x - b.x, p.z - b.z) - b.yaw));
  if (off < VIEW.front || o.eye > LOOK) return range;
  const share = off < VIEW.side ? 1 - (1 - VIEW.behind) * (off - VIEW.front) / (VIEW.side - VIEW.front) : VIEW.behind;
  return range * (v > VIEW.fast ? Math.min(1, share * 1.5) : v < VIEW.soft ? share * .7 : share);
}
// A step further: near and before it that goes fast, at the edge of its sight slowly.
export function attend(o, sees, d, range, dt) {
  const was = o.eye || 0;
  return o.eye = sees && d < range ? Math.min(1, was + dt / (FILL.quick + (FILL.slow - FILL.quick) * Math.min(1, d / range) ** 2)) : Math.max(0, was - dt / FILL.fall);
}
// The neighbours of who noticed you, each with its own moment. list: all animals; fit(o): one that can look up.
export function warn(first, list, clock, fit, sees) {
  const l = [];
  for (const o of list) {
    if (o === first || o.anger || o.alarm || o.home !== first.home || !fit(o)) continue;
    const d = Math.hypot(o.b.x - first.b.x, o.b.z - first.b.z); if (d < ALARM.reach + (o.wild?.herd ? 4 : 0) && sees(first.b, o.b)) l.push([d, o]);
  }
  l.sort((a, b) => a[0] - b[0]).forEach(([, o], i) => { o.alarm = { at: clock + ALARM.first + i * (first.wild?.herd ? .16 : ALARM.next) /* PACKS: a pack looks up as one */, till: 0 }; });
  return l.length;
}
