// What Summon Enlightenment (61) does in a fight: you join your palms, and from then on nothing hurts you until just after the first palm has come down. One heavy palm on your target and who stands
// near it, eight blows out of the storm of palms (the picture shows a hundred), and one that ends it, a heavy one. The storm follows your target and goes on by itself while you are free again.
//   Told: start (targets: who it is for, time: until the first palm) · pulse n 0 (who is held in the silence) · peak (the first palm) · pulse n 1..8 (the storm) · land (the last) · end.
//   Ticks: wind 8 · quiet 158 · first 180 · free 188 · storm 202 to 272 · last 296. Numbers: echo/rules/spells_more.js; moments for picture and sound: palms_when.js. No picture, no clock; the service plays it again.
import { DT, dist, yawTo } from './rt_space.js';
import { field } from './rt_hits.js';
import { still } from './rt_does_two.js';
const ids = l => l.map(e => e.id);

export default { id: 61, stays: true, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) {
    const e = T.reachable(F, F.target, s.reach) ? F.target : T.foesOf(F).filter(e => T.reachable(F, e, s.reach)).sort((x, y) => dist(p, x) - dist(p, y))[0]; if (!e) return T.stop(F); // nobody near: it costs nothing
    T.works(F, a); a.prey = e; if (dist(p, e) > .1) a.yaw = p.yaw = yawTo(p, e);
    T.tell(F, 61, 'start', p, { targets: [e.id], reach: s.blast, time: (s.first - s.wind) * DT });
  }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  if (n !== s.quiet && n !== s.first || !a.paid) return;
  if (n === s.quiet) a.at = { x: a.prey.x, y: a.prey.y, z: a.prey.z }; else if (T.alive(a.prey)) { a.at.x = a.prey.x; a.at.y = a.prey.y; a.at.z = a.prey.z; }
  const prey = a.prey, near = at => T.within(F, T.disc(at, s.blast), s.targets, prey), from = { x: p.x, y: p.y, z: p.z }, share = e => e === prey ? 1 : s.others;
  if (n === s.quiet) { const l = near(a.at); for (const e of l) still(F, e, (s.first - n) * DT + .8); return T.tell(F, 61, 'pulse', a.at, { n: 0, targets: ids(l) }); }
  const l = near(a.at); T.tell(F, 61, 'peak', a.at, { targets: ids(l), reach: s.blast }); for (const e of l) { still(F, e, .8); T.blow(F, e, 61, s.power * share(e), { heavy: true, from }); }
  let k = n - 1; // it runs for the first time in this same tick; the storm keeps its own count, in ticks from the beginning
  field(F, { ...T.disc({ ...a.at }, s.blast), range: .1 }, 'light', 61, DT, q => {
    k++; if (T.alive(prey)) { q.x = T.even(prey.x); q.y = prey.y; q.z = T.even(prey.z); }
    const i = (k - s.first - s.wait) / s.every, end = k === s.last; if (!end && !(i >= 0 && i < s.beats && Number.isInteger(i))) return;
    const l = near(q); T.tell(F, 61, end ? 'land' : 'pulse', q, { n: end ? s.beats + 1 : i + 1, targets: ids(l) });
    for (const e of l) { still(F, e, end ? .7 : .5); T.blow(F, e, 61, (end ? s.end : s.each) * share(e), end ? { heavy: true, from } : { secondary: true, from }); }
    if (end) { q.remaining = 0; T.tell(F, 61, 'end', q); }
  }, (s.last - s.first + 2) * DT, DT);
} };
