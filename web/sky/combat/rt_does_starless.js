// What Starless Hour (64) does in a fight: the stars go out, everybody near you is frozen in time for two and a half seconds, and then one great blow lands on all of them at once.
// A giant is never held (still() in rt_does_two.js, the same for every great spell); nothing hurts you until just after the blow. No picture, no clock; the service plays it again.
//   Told: start (time: until the blow) · pulse n 0 (time stops: who is caught) · peak (the blow, everybody in one tick) · land (each of them) · end.
//   Ticks: wind 8 · stop 40 · strike 190 · free 204. Numbers: echo/rules/spells_more.js.
import { DT } from './rt_space.js';
import { still } from './rt_does_two.js';
const ids = l => l.map(e => e.id);

export default { id: 64, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) { T.works(F, a); T.tell(F, 64, 'start', p, { time: (s.strike - s.wind) * DT, reach: s.reach }); }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  if (n === s.stop) {
    a.list = T.within(F, T.disc(p, s.reach), s.targets); for (const e of a.list) still(F, e, (s.strike - n) * DT + s.down);
    T.tell(F, 64, 'pulse', p, { n: 0, targets: ids(a.list), reach: s.reach, time: (s.strike - n) * DT });
  }
  if (n !== s.strike) return;
  const list = a.list.filter(T.alive), from = { x: p.x, y: p.y, z: p.z }; T.tell(F, 64, 'peak', p, { targets: ids(list), reach: s.reach });
  for (const e of list) { if (still(F, e, s.down)) e.down = s.down; T.tell(F, 64, 'land', e, { targets: [e.id] }); T.blow(F, e, 64, s.power, { heavy: true, from }); }
} };
