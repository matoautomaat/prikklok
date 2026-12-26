// What Hot Lines (60) does in a fight: you stay where you are and draw eight curved strokes of molten light through everybody near you, one after another.
// They hang; a breath of silence; you sheathe the blade and they snap in a ripple, the last one heavy. As strong as Cold Lines (49), see tests/sky/hot-lines.test.mjs.
// Ticks: wind 8 · draw 52 the first stroke · every 8 one more · 116 silence · 128 the blade is home · 149 all of it lands · 172 free.
import { DT } from './rt_space.js';
import { still } from './rt_does_two.js';

const ids = l => l.map(e => e.id);
export const beats = s => { const over = s.draw + s.strokes * s.each, clench = over + s.still; return { over, clench, peak: clench + (s.strokes - 1) * s.snap }; };
// How many more a stroke goes through beside the one it is for: with n of them about half of the others.
export const through = (n, i) => n > 6 ? 3 + i % 2 : Math.min(n - 1, Math.floor(n / 2));

export default { id: 60, step(F, a, n, s, T) {
  const h = F.hero, p = F.player, { peak } = beats(s);
  if (n === s.wind) { T.works(F, a); T.tell(F, 60, 'start', p, { yaw: a.yaw, reach: s.reach, time: s.draw * DT }); }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return T.done(F, a); }
  if (n === s.draw) { a.list = T.within(F, T.disc(p, s.reach), s.targets); for (const e of a.list) still(F, e, (peak - n) * DT + .5); }
  const i = (n - s.draw) / s.each;
  if (i >= 0 && i < s.strokes && Number.isInteger(i)) {
    const left = a.list.filter(T.alive), k = through(left.length, i), hit = left.length ? [left[i % left.length]] : [];
    for (let j = 1; j <= k; j++) hit.push(left[(i + j) % left.length]);
    T.tell(F, 60, 'pulse', hit[0] || p, { n: i + 1, yaw: a.yaw, targets: ids(hit) });
    hit.forEach((e, j) => T.blow(F, e, 60, s.power * (j ? s.across : 1), { from: p }));
  }
  if (n === peak) {
    const list = a.list.filter(T.alive); T.tell(F, 60, 'peak', p, { targets: ids(list), reach: s.reach });
    for (const e of list) { if (!e.boss && !e.stationary) { e.down = .9; e.stun = Math.max(e.stun, .9); } T.blow(F, e, 60, s.last, { heavy: true, from: p }); }
  }
  if (n === peak + 26) T.tell(F, 60, 'land', p); // the blade goes back
} };
