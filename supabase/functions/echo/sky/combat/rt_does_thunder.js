// 58 Thunder Wyrm: a hand sign, the sky goes black, a storm dragon opens its eyes above you; your arm comes down, it dives and rams the ground: everybody is struck at that moment.
//   Paid at once; from then on nothing hurts you, until just after the strike. Numbers: echo/rules/spells_more.js. No picture, no clock; the service plays it again.
//   Told: start (time: until the strike) · pulse n 0 (who is caught in the silence) · peak (the strike, everybody in one tick) · land (each of them) · pulse n 1.. (aftershocks) · end.
import { Math } from './rt_exact.js';
import { DT, disc } from './rt_space.js';
import { field, FIRM } from './rt_hits.js';

const ids = l => l.map(e => e.id);
function still(F, e, seconds) { // as with the other great spells: small ones stand still, and after it they stand firm for a long time
  if (e.boss || e.stationary && !F.practice) return;
  e.stun = Math.max(e.stun, seconds); e.fly = null; e.shove = null; if (!e.helper) e.firm = Math.max(e.firm || 0, seconds + FIRM);
}

export default { id: 58, stays: true, step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) { T.works(F, a); T.tell(F, 58, 'start', p, { time: (s.strike - s.wind) * DT, reach: s.reach }); }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  if (n === s.quiet) { // one breath in which nothing moves; from s.dive on it comes down (only a picture)
    const list = T.within(F, disc(p, s.reach), s.targets); for (const e of list) still(F, e, (s.strike - s.quiet) * DT + s.stun);
    T.tell(F, 58, 'pulse', p, { n: 0, targets: ids(list) });
  }
  if (n !== s.strike) return;
  const at = disc({ x: p.x, y: p.y, z: p.z }, s.reach), hurt = T.within(F, at, s.targets), from = { x: p.x, y: p.y, z: p.z };
  T.tell(F, 58, 'peak', p, { targets: ids(hurt), reach: s.reach });
  for (const e of hurt) { still(F, e, s.stun); T.tell(F, 58, 'land', e, { targets: [e.id] }); T.blow(F, e, 58, s.power, { heavy: true, from }); }
  let k = 0; // what still runs over the ground, from one to the other
  field(F, { ...at, range: .1 }, 'lightning', 58, s.every * DT, q => {
    const left = hurt.filter(T.alive); if (k < s.beats) { k++; T.tell(F, 58, 'pulse', q, { n: k, targets: ids(left) }); for (const e of left) T.blow(F, e, 58, s.after, { from }); }
    if (k >= s.beats) { q.remaining = 0; T.tell(F, 58, 'end', q); }
  }, s.every * (s.beats + 1) * DT, s.every * DT);
} };
