// What Dance of the Fire Dragon (66) does in a fight: your blade catches fire, three cuts at the speed of light on whoever stands round you, and then the dragon breaks out of the sword and goes round once: one heavy blow.
// Small ones are held as long as they stand in it, a giant is not (still() in rt_does_two.js); nothing hurts you until just after the dragon. No picture, no clock; the service plays it again.
//   Told: start (time: until the first cut) · pulse n 0 (the mark lights up) · pulse n 1..3 (the cuts) · land (the dragon is loose) · peak (it has gone round) · end.
//   Ticks: wind 8 · mark 40 · cuts 88, 110, 132 · loose 150 · strike 188 · free 206. Numbers: echo/rules/spells_more.js.
import { DT } from './rt_space.js';
import { still } from './rt_does_two.js';
const ids = l => l.map(e => e.id);

export default { id: 66, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) { T.works(F, a); T.tell(F, 66, 'start', p, { time: (s.first - s.wind) * DT, reach: s.reach }); }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  const i = (n - s.first) / s.every, cut = i >= 0 && i < s.beats && Number.isInteger(i); if (n !== s.mark && n !== s.loose && n !== s.strike && !cut) return;
  const list = T.within(F, T.disc(p, s.reach), s.targets), from = { x: p.x, y: p.y, z: p.z }; // looked at again every time: who walks in is cut too
  for (const e of list) still(F, e, n < s.strike ? .8 : .5);
  T.tell(F, 66, n === s.strike ? 'peak' : n === s.loose ? 'land' : 'pulse', p, { n: cut ? i + 1 : 0, targets: ids(list), reach: s.reach });
  if (cut) for (const e of list) T.blow(F, e, 66, s.each, { secondary: i > 0, from });
  if (n === s.strike) for (const e of list) { if (!e.boss && !e.stationary) e.down = s.down; T.blow(F, e, 66, s.end, { heavy: true, from }); }
} };
