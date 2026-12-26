// The houses: a fight that is really played and won, with the real rules of the service (its own copy), brings coins once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { COINS } from '../../supabase/functions/echo/rules/house.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';

test('a won fight on the isles brings coins, the same answer twice does not, and walking away brings nothing', async () => {
  const C = makeCourse(), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine), kept = new Map(), sent = []; let now = 1760000000000;
  const run = (action, args = {}) => { now += 150; return core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify(args)), now, roll: 0.1 }); }, me = () => db.dump().players.me;
  await run('start', { species: 'porsela' }); await run('hero', { enter: true });
  const s = createStore({ call: async (action, args) => { const a = await run(action, args); if (action === 'huntEnd') sent.push([args, a]); return a; }, id: 'me', store: { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }, C, clock: () => now, patience: [4, 8] }); await s.do('hello');
  const meet = async () => { const wild = wildsAt(now, C.homes).find(w => w.area === 'meadow' && BY_ID[w.species].rarity === 'common' && !me().gone.includes(w.id)), { x, y, z } = C.homes.find(h => h.id === wild.home); return beginCombat(s, { C, player: Object.assign(newRunner('me'), { x, y, z: z + 1.8, yaw: Math.PI, ground: true }), enemies: [{ id: wild.id, x, y, z, yaw: 0 }] }); };
  const d = await meet(), { F } = d; for (let i = 0; i < 1500 && !F.result; i++) d.step({ attack: i % 14 === 0, skill: i % 306 === 68 ? 1 : 0, held: i % 306 >= 68 && i % 306 < 131 ? 1 : 0 });
  assert.equal(F.result, 'win'); now += F.frame / 60 * 1000; const had = me().coins | 0; await d.finish();
  const [args, a] = sent.at(-1); assert.equal(a.coinsWon, COINS.common); assert.equal(me().coins, had + COINS.common); assert.equal(s.state.coins, had + COINS.common);
  await run('huntEnd', args); assert.equal(me().coins, had + COINS.common, 'the same request once more');
  const again = await run('huntEnd', { ...args, rid: 'another-one' }); assert.ok(again.again); assert.equal(me().coins, had + COINS.common, 'a new request for the same fight');
  const e = await meet(); await e.retreat(); assert.equal(me().coins, had + COINS.common); s.close();
});
