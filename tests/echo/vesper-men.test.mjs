// Orin and Kael of Vesper's hall may walk with you as the princesses do: the service decides who, one at a time, and never for a skill you did not get from him.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { MEN, TALE, WALK, guestOf, isSaved } from '../../web/sky/echo/rules/tales.js';
import { PRIZES, waiting } from '../../web/sky/echo/rules/hero.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';
const code = c => e => e?.code === c;
async function player(core, db, id, wins, clock) {
  let n = 0; const P = { do: (action, args = {}) => core.run({ staff: id, action, args: { rid: `${id}-rid-of-${++n}`, ...args }, now: (clock.now += 50), roll: () => .4 }) };
  await P.do('start', { species: 'porsela' }); await P.do('hero', { enter: true }); await db.tx(id, async t => { const p = await t.player(); (p.hero.bosses ??= {}).vesper = wins; await t.savePlayer(p); }); P.read = async () => { let r; await db.tx(id, async t => { r = structuredClone(await t.player()); }); return r; }; return P;
}
const world = () => { const db = memoryDb(); return { db, core: createCore(db, undefined, verifiedHunts), clock: { now: 1.8e12 } }; };
test('the two men belong to the two skills he gives, and are nobody of the tales', () => { assert.deepEqual(Object.values(MEN).sort(), [...PRIZES].sort()); for (const id in MEN) assert.equal(TALE[id], undefined, id); assert.equal(isSaved({}, 'orin'), false); assert.equal(isSaved({ hero: { won: [65] } }, 'orin'), false); assert.equal(isSaved({ hero: { won: [64] } }, 'orin'), true); });
test('he walks along only after he taught you; the other one waits for the next win', async () => {
  const { db, core, clock } = world(), P = await player(core, db, 'a', 1, clock);
  for (const id of ['orin', 'kael']) await assert.rejects(P.do('tale', { walk: id }), code('not_ready')); await assert.rejects(P.do('tale', { walk: 'vesperman' }), code('bad'));
  await P.do('hero', { prize: 64 }); assert.equal((await P.do('tale', { walk: 'orin' })).stay, WALK); await assert.rejects(P.do('tale', { walk: 'kael' }), code('not_ready')); await assert.rejects(P.do('hero', { prize: 65 })); assert.equal(waiting((await P.read()).hero), 0);
  await db.tx('a', async t => { const p = await t.player(); p.hero.bosses.vesper = 2; await t.savePlayer(p); }); await P.do('hero', { prize: 65 }); assert.deepEqual((await P.read()).hero.won.slice().sort(), [64, 65]); assert.equal(waiting((await P.read()).hero), 0);
});
test('one guest at a time, no clock and no rest (the owner, 27-12), and walking gives nothing', async () => {
  const { db, core, clock } = world(), P = await player(core, db, 'b', 2, clock); await P.do('hero', { prize: 64 }); await P.do('hero', { prize: 65 }); await db.tx('b', async t => { const p = await t.player(); (p.tales ??= {}).carpet = TALE.carpet.steps.length; await t.savePlayer(p); });
  const rich = p => JSON.stringify([p.hero.won, p.hero.xp, p.hero.gold, p.hero.bag, p.pearls]), had = rich(await P.read());
  await P.do('tale', { walk: 'orin' }); await P.do('tale', { walk: 'kael' }); assert.equal(guestOf((await P.read()).tales).id, 'kael'); clock.now += 9e8; assert.equal(guestOf((await P.read()).tales, clock.now).id, 'kael', 'ten days later he is still there'); await P.do('tale', { walk: 'orin' }); assert.equal(guestOf((await P.read()).tales).id, 'orin', 'asked again at once: he comes');
  await P.do('tale', { walk: 'carpet' }); assert.equal(guestOf((await P.read()).tales).id, 'carpet', 'a princess or a prince, never both'); await P.do('tale', { walk: 'orin' }); await P.do('tale', { home: true }); assert.equal(guestOf((await P.read()).tales), null); assert.equal(rich(await P.read()), had);
});
test('two friends: each his own choice and his own guest', async () => {
  const { db, core, clock } = world(), A = await player(core, db, 'c', 1, clock), B = await player(core, db, 'd', 1, clock); await A.do('hero', { prize: 64 }); await B.do('hero', { prize: 65 }); await A.do('tale', { walk: 'orin' }); await B.do('tale', { walk: 'kael' });
  assert.equal(guestOf((await A.read()).tales).id, 'orin'); assert.equal(guestOf((await B.read()).tales).id, 'kael'); assert.deepEqual([(await A.read()).hero.won, (await B.read()).hero.won], [[64], [65]]);
});
