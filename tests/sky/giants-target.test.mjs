// How strong Old Nian and Donderwiek are as a whole (the owner, 26-12: harder; the lead: an ordinary player wins about half, act 1 is mild). Whole fights with the ticket
// of the service at the giant's own level, played by the programs of tools/hunt-giants.mjs: programs, not people. 32 fights each say little to the percent, so the bounds are wide:
// the aim is good 80-95, normal 45-65, careless under 15 % and two to three minutes; measured with 100 each it stands in docs/AI-DEVELOPMENT-COORDINATION.md.
// node --test tests/sky/giants-target.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { HARDER, MOST } from '../../web/sky/combat/rt_beat.js';

const R = await load();
for (const id of ['nian', 'donderwiek', 'skerrok', 'croaker']) test(id + ': the whole fight stays in its target, and no single blow decides it', () => {
  let worst = 0, what = ''; const watch = F => { for (const v of F.events) if (v.type === 'hurt' && v.amount / F.hero.max > worst) { worst = v.amount / F.hero.max; what = v.shape?.id || F.primary.cue?.id; } };
  const many = (kind, n) => { const l = Array.from({ length: n }, (_, i) => R.fight(id, kind, { seed: i + 1, live: true, watch })), w = l.filter(q => q.result === 'win'); return { l, share: w.length / n, middle: w.map(q => q.seconds).sort((a, b) => a - b)[w.length >> 1] }; };
  const good = many('good', 32), normal = many('normal', 64 /* with 32 the same rule gave 72 or 84 % */), careless = many('careless', 32), all = `good ${good.share}, normal ${normal.share}, careless ${careless.share}, ${normal.middle} s`;
  assert.ok(good.share >= .65, all); assert.ok(normal.share >= .35 && normal.share <= .8, all); assert.ok(careless.share <= .3, all); assert.ok(good.share >= normal.share - .1 && normal.share > careless.share, all);
  assert.ok(normal.middle > 105 && normal.middle < 165 /* RHYTHM: they rest, so a fight takes about two minutes (was 85 to 135); from 105 since the owner made every ultimate hit harder (1-1-2027) */, all);
  assert.ok(careless.l.every(q => q.phase[1] > 0), 'everybody gets past the first act: it teaches');
  assert.ok(worst > .15 && worst <= .36, worst.toFixed(2) + ' ' + what); assert.ok(MOST[id] <= .35); assert.ok(HARDER.giant[id][0] < HARDER.giant[id][1]);
});
