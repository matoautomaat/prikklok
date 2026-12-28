// Exercise index.ts through Request/Response and real Deno entry wiring without a
// database installation. server.test.mjs separately exercises PostgreSQL transactions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readdirSync } from 'node:fs';
import { edgeSky, replaySources, syncReplay } from './replay-copy.mjs';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner } from '../../web/sky/sim.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';

test('Edge replay modules match the browser and use the service rule instances', async () => {
  assert.deepEqual(syncReplay(), [], 'run node tests/echo/copy.mjs after changing shared code');
  const files = readdirSync(edgeSky, { recursive: true, withFileTypes: true }).filter(f => f.isFile());
  assert.equal(files.length, replaySources().size, 'remove any superseded replay copies');
  const { serverEngine } = await import(new URL('combat/profile_server.js', edgeSky));
  assert.equal(typeof serverEngine.spawn, 'function');
  assert.equal(typeof serverEngine.replay, 'function');
  assert.ok(!serverEngine.practice);
  const a = await import(new URL('echo/rules/species.js', edgeSky));
  const b = await import(new URL('../rules/species.js', edgeSky));
  assert.equal(a.BY_ID, b.BY_ID);
});

// Replace only the SQL adapter and its authenticated clock. Keep request parsing,
// rules, movement, geometry, recording and outcome evaluation on their real paths.
async function edge(t) {
  const root = new URL('../../supabase/functions/echo/', import.meta.url);
  const memory = new URL('../../web/sky/echo/rules/memory.js', import.meta.url);
  const service = new URL('server.js', root).href;
  const mock = source => ({ url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true });
  let serve;
  globalThis.Deno = { env: { get() {} }, serve(handler) { serve = handler; } };
  t.after(() => { delete globalThis.Deno; });
  const hooks = registerHooks({
    resolve(spec, ctx, next) {
      if (spec === 'npm:postgres@3.4.5') return mock(`let now = 1760000000000;
        export default () => async (_, token) => [{ id: token, now: now += 35000 }];`);
      if (spec === './db.js' && ctx.parentURL === service)
        return mock(`import { memoryDb } from '${memory.href}'; export const makeDb = () => memoryDb();`);
      return next(spec, ctx);
    },
  });
  try { await import(new URL('index.ts', root)); } finally { hooks.deregister(); }
  assert.equal(typeof serve, 'function');
  return async (action, args, expected = 200, token = 'alice') => {
    const body = JSON.stringify({ token, action, args });
    const res = await serve(new Request('http://localhost/echo', { method: 'POST', body }));
    const answer = await res.json();
    assert.equal(res.status, expected, action + ' ' + JSON.stringify(answer));
    return answer;
  };
}

test('the Edge handler verifies a recorded fight, rejects stale input and grants one result', async t => {
  const post = await edge(t), C = makeCourse();
  await post('start', { species: 'porsela' });
  await post('start', { species: 'bambas' }, 200, 'bob');
  const { now, hero } = await post('hero', { enter: true });
  assert.equal(hero.level, 1);
  const wild = wildsAt(now + 35000, C.homes).find(w => w.area === 'meadow' && BY_ID[w.species].rarity === 'common');
  const { x, y, z } = C.homes.find(h => h.id === wild.home);
  const player = Object.assign(newRunner('me'), { x, y, z: z + 1.8, yaw: Math.PI, ground: true });
  let recording;
  const store = { do(action, args) {
    if (action === 'huntEnd') {
      recording = structuredClone(args);
      return Promise.resolve({ ok: true });
    }
    return post(action, args);
  } };
  const duel = await beginCombat(store, { C, player, enemies: [{ id: wild.id, x, y, z, yaw: 0 }] });
  for (let i = 0; i < 3000 && !duel.F.result; i++) {
    duel.step({ x: 0, z: 0, attack: i % 14 === 0, skill: i === 68 ? 1 : 0, held: i >= 68 && i < 132 ? 1 : 0 });
  }
  assert.equal(duel.F.result, 'win');
  await duel.finish();
  assert.equal((await post('huntEnd', recording, 400, 'bob')).code, 'gone');
  await post('huntEnd', { ...recording, tape: [[1, x, y, z, 0, 0, 0, 0, 1, 0, 0, null, null, 1]], won: true }, 400);
  const win = await post('huntEnd', recording);
  assert.ok(win.won && win.dust && !win.loot && win.got.stones && !win.creature);
  const again = await post('huntEnd', recording);
  assert.equal(again.again, true);
  assert.equal(again.loot, win.loot);
  assert.equal((await post('hello')).hero.wins, 1);
  await post('huntEnd', { ...recording, tape: 'a'.repeat(24000) }, 413);
});
