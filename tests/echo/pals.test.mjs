// One animal goes with you, others are at hand; an old save loses nobody.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import * as homes from '../../web/sky/echo/rules/homes.js';
import { followGuess } from '../../web/sky/echo/rules/grow.js';

export async function world(change) {
  const db = memoryDb(), core = createCore(db, homes); let now = 1.8e12, n = 0; const run = (action, args = {}, more = 0) => core.run({ staff: 'a', name: 'A', action, args, rid: 'rid-' + ++n, now: now += 1000 + more });
  await run('start', { species: 'bambas' }); await db.tx('a', async t => { const p = await t.player(); for (const species of ['vonkel', 'porsela', 'mosso', 'geodor', 'oeli']) await t.saveCreature({ id: await t.newId(), species, stage: 0, level: 4, xp: 0, temper: 'calm', hue: 'plain', at: now, from: 'meadow', hearts: 1 }); await change?.(p, await t.creatures(), t); await t.savePlayer(p); });
  return { run, db, all: () => run('hello') };
}
const code = async f => { try { await f; return ''; } catch (e) { return e.code; } };
test('a save with three that walked along: the first stays, all three are at hand, everybody is still there', async () => {
  let three; const { all } = await world((p, l) => { delete p.favs; three = l.slice(0, 3).map(c => c.id); p.team.walk = three.slice(); });
  const s = await all(); assert.deepEqual(s.team.walk, [three[0]]); assert.deepEqual(s.favs, three); assert.equal(s.creatures.length, 6);
});
test('choosing: one at a time, only your own, up to five at hand', async () => {
  const { run, all } = await world((p, l) => { p.team.fight = l.slice(0, 3).map(c => c.id); }), s = await all(), id = s.creatures.map(c => c.id);
  assert.deepEqual((await run('follow', { id: id[3] })).team.walk, [id[3]]); assert.deepEqual((await run('follow', { id: null })).team.walk, []);
  assert.equal(await code(run('follow', { id: 'nobody' })), 'not_yours');
  for (const i of id.slice(0, 5)) await run('follow', { id: i, fav: true }); assert.equal(await code(run('follow', { id: id[5], fav: true })), 'full');
  const b = await run('follow', { id: id[0], fav: false }); assert.deepEqual(b.favs, id.slice(1, 5)); assert.deepEqual((await run('team', { fight: id.slice(0, 3), walk: id.slice(0, 3) })).team.walk, [id[0]], 'an old page that sends three');
  const g = followGuess({ team: { walk: [], fight: [] }, favs: [] }, { id: 'x' }); assert.deepEqual(g.team.walk, ['x']);
});
