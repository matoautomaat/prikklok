// "Unlock all abilities" in the settings: only for who may try things out, every spell opens, and off is off again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { SPELLS, mayCarry, ownsSpell, playSet, setFor, opensAt } from '../../web/sky/echo/rules/spells.js';
import { verifiedHunts, isTester } from '../../supabase/functions/echo/server.js';

const ALL = Object.keys(SPELLS).map(Number), ULTS = ALL.filter(id => !mayCarry([id, ALL.find(k => k !== id && SPELLS[k].class === 'ultimate')]));
async function game(level) {
  const db = memoryDb(), core = createCore(db, undefined, verifiedHunts); let now = 1.8e12, n = 0;
  const run = (action, args = {}, tester = true) => core.run({ staff: 'me', tester, action, args: { rid: `unlock-${n++}`, ...args }, now: now += 5000, roll: () => .4 });
  await run('start', { species: 'lumi' }).catch(() => run('start', { species: 'vonkel' })); await run('hero', { enter: true });
  await db.tx('me', async t => { const p = await t.player(); p.hero.level = level; await t.savePlayer(p); }); return run;
}
test('somebody else cannot do it, and loses it when he may no longer', async () => {
  const run = await game(3); await assert.rejects(run('hero', { open: true }, false), e => e.code === 'locked');
  await run('hero', { open: true }); const a = await run('hello', {}, false); assert.ok(!a.hero.open && !a.hero.tester);
  assert.equal(await isTester('00000000-0000-0000-0000-000000000000'), false);
});
test('on: every spell can be chosen and goes along into a fight; off: only what the level has', async () => {
  for (const level of [1, 5, 36]) {
    const run = await game(level); let h = (await run('hero', { open: true })).hero; assert.equal(h.open, true); assert.equal(h.tester, true); assert.ok(ALL.every(id => ownsSpell(h, id)));
    for (const id of ALL.filter(k => opensAt(k) > level)) { const set = [id, ...ALL.filter(k => k !== id && SPELLS[k].class === 'basic').slice(0, 3)]; h = (await run('hero', { skills: set })).hero; assert.equal(setFor(h)[0], id); }
    await run('hero', { save: 0 }); h = (await run('hero', { open: false })).hero; assert.ok(!h.open);
    for (const set of [h.skills, ...h.sets, ...Object.values(h.kits)]) { assert.ok(set.every(id => ownsSpell(h, id)), `${level}: ${set}`); assert.equal(new Set(set).size, set.length); assert.ok(mayCarry(set)); }
    assert.equal(h.level, level); await assert.rejects(run('hero', { skills: [ALL.find(k => opensAt(k) > level), 1, 16, 23] }));
  }
});
