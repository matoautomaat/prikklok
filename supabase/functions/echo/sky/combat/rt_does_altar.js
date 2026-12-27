// What Altar of Still Water (65) does in a fight: a circle of still water round you, eighteen quick cuts in three seconds on whoever stands in it, a breath, and then the water burns.
// Small ones are held as long as they stand in it, a giant is not (still() in rt_does_two.js); nothing hurts you until just after the fire. No picture, no clock; the service plays it again.
//   Told: start (time: until the first cut) · pulse n 0 (the circle lies there: who stands in it) · pulse n 1..18 (the cuts) · peak (the fire) · end.
//   Ticks: wind 8 · open 40 · cuts 50, 60 .. 220 · fire 240 · free 252. Numbers: echo/rules/spells_more.js.
import { DT } from './rt_space.js';
import { still } from './rt_does_two.js';
const ids = l => l.map(e => e.id);

export default { id: 65, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) { T.works(F, a); T.tell(F, 65, 'start', p, { time: (s.first - s.wind) * DT, reach: s.reach }); }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  const i = (n - s.first) / s.every, cut = i >= 0 && i < s.beats && Number.isInteger(i); if (n !== s.open && n !== s.fire && !cut) return;
  const list = T.within(F, T.disc(p, s.reach), s.targets), from = { x: p.x, y: p.y, z: p.z }; // looked at again at every cut: who walks in is cut too
  for (const e of list) still(F, e, n < s.fire ? .5 : .9);
  T.tell(F, 65, n === s.fire ? 'peak' : 'pulse', p, { n: cut ? i + 1 : 0, targets: ids(list), reach: s.reach });
  if (cut) for (const e of list) T.blow(F, e, 65, s.each, { secondary: i > 0, from }); // the first cut counts as a blow: an element you added (rt_added.js) is on it, also when nobody lives to see the fire
  if (n === s.fire) for (const e of list) { if (!e.boss && !e.stationary) e.down = .9; T.blow(F, e, 65, s.end, { heavy: true, from }); }
} };
