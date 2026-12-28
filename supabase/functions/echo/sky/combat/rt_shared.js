// TOGETHER: a friend beat it, so it is dead for you too, at once (the owner, 27-12). It falls inside your own fight, as something that is written in your recording: the step in which you heard it, and which animal.
// So nothing of it can hit you any more, the others of its pack go on, and the service that plays your recording again sees it fall in the same step. The recording only says that you heard so.
// Whether it is true the service looks up in the friend's own fight (echo/rules/shared.js); before that nothing is paid.
//   FELL + i in the place of a spell: number i of F.enemies was beaten by a friend. One step, never held.
//   wellHit(F.events, set)   which animals your own blows really reached (life or shield went off): who struck is paid
import { fell, last } from './rt_brain.js';
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { emit } from './rt_space.js';

export { FELL, FELL_MOST, fellOf } from './rt_fell.js';
export function wellHit(events, set) { for (const e of events) if ((e.type === 'hit' || e.type === 'shield') && e.to?.id && e.amount > 0) set.add(e.to.id); }
export function fellBy(F, i) { // -> the animal, or null when there is nothing to fall any more
  const e = F.enemies[i]; if (!e || !(e.hp > 0) || F.result || F.finale || e.peaceful) return null; const p = F.player;
  e.hp = 0; emit(F, 'death', e, { from: p, element: 'physical', skill: 0, combo: 0, heavy: false, yaw: e.yaw + Math.PI, force: .4, leads: !!e.leads, last: last(F, e), shared: true });
  fell(F, e); if (F.result) F.warnings.length = F.fields.length = 0; return e;
}
