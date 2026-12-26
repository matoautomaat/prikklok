// THE HUNDRED WICKS: stand-ins, so that the crowd could be played before its monsters were there. Two kinds with the simplest blows and the
// bodies of animals (`like`). rt_demons.js takes this place: the same names, the same three calls (agreement in rt_horde.js).
import { Math } from './rt_exact.js';
import { DT, cone, disc, dist, emit, yawTo } from './rt_space.js';
import { hit, hurt } from './rt_hits.js';
import { rate, walk } from './rt_walk.js';

export const KINDS = {
  wickimp: { role: 'small', points: 1, far: false, life: 1, speed: 5.2, r: .3, keep: 1.35, like: 'vonkel' },
  wickblister: { role: 'other', points: 2, far: false, life: 52, speed: 3.8, r: .48, keep: 1, like: 'theepo' },
};
const BITE = { from: 1.75, range: 1.75, angle: 1.7, tell: .5, share: .04, rest: 1.8 }, BURST = { from: 2, range: 2.4, tell: 1.1, share: .18, friends: 99 };
function mark(F, e, shape, move, share, at) { const s = { source: e, element: 'fire', move, damage: Math.max(1, Math.round(F.horde.expect * share)), progress: 0, locked: true, at, ...shape }; F.warnings.push(s); return s; }
const drop = (F, s) => { const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); };

export function think(F, e) {
  const K = KINDS[e.species], small = K.role === 'small', B = small ? BITE : BURST;
  if (e.near <= B.from && e.rest <= 0 && e.sees && F.horde.ask(e, K.points)) {
    const yaw = yawTo(e, F.player); e.yaw = yaw;
    e.blow = { t: 0, tell: B.tell, s: small ? mark(F, e, cone(e, yaw, BITE.range, BITE.angle), 'tail', BITE.share, BITE.tell) : mark(F, e, disc(e, BURST.range), 'slam', BURST.share, BURST.tell) };
    if (!small) e.blow.s.toll = true;
    return;
  }
  if (!small && e.near < B.from) return;
  const q = small ? F.horde.place(e) : F.player, d = dist(e, q); if (d > .15) walk(F, e, yawTo(e, q), Math.min(K.speed, d * 6));
}
export function blow(F, e) {
  const q = e.blow; q.t += rate(e); q.s.progress = Math.min(1, q.t / q.tell); if (q.t < q.tell) return;
  hurt(F, q.s); drop(F, q.s); e.blow = null; e.rest = BITE.rest + .15 * (e.index % 4);
  if (e.role !== 'small') hit(F, e, 1e4, 'fire', 0, { secondary: true, from: e });
}
export function fall(F, e) {
  if (e.role === 'small') return; // it bursts: early, only its friends are in it
  emit(F, 'burst', e, { range: BURST.range, element: 'fire', power: 1 });
  for (const q of F.enemies) if (q !== e && q.hp > 0 && dist(q, e) <= BURST.range) hit(F, q, BURST.friends, 'fire', 0, { secondary: true, gift: 'blister', from: e });
}
