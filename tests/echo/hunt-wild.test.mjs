// What the staff get first: real time against roaming animals, the big ones still turn by turn.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { rng } from '../../supabase/functions/echo/rules/rand.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';

test('the service opens no real-time fight against a giant or a boss, and nothing changes', async () => {
  const db = memoryDb(), core = createCore(db, undefined, verifiedHunts), run = (action, args) => core.run({ staff: 'guest', action, args, now: 1760000000000, roll: rng(3) });
  await run('start', { species: 'porsela' });
  const before = JSON.stringify(db.dump().fights);
  for (const boss of ['raijin', 'sovereign', 'nian']) {
    await assert.rejects(run('hunt', { land: 'isles', enemies: [{ id: boss, boss, x: 54, y: 2, z: -20, yaw: 0 }], player: { x: 54, y: 2, z: -16, yaw: 0 }, nonlethal: true, version: 'x', map: 1 }), { code: 'locked' });
  }
  assert.equal(JSON.stringify(db.dump().fights), before);
});

test('the staff app asks for exactly that', () => {
  const app = readFileSync(new URL('../../web/app.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8');
  assert.match(app, /call: echoCall, opts: \{ combat: 'wild' \}/);
  assert.match(main, /bosses: opts\.combat !== 'wild'/);
  assert.match(main, /giantFight = \(id, at\) => parts\.combat\?\.bosses \?/);
});

test('a worn-out animal you want alive bites no more; choose to beat it and one blow is enough', async () => {
  const { createCombat } = await import('../../web/sky/combat/rules.js');
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0 }, enemies: [{ id: 'a', species: 'mosso', level: 2, x: 0, y: 0, z: 1.8, capturable: true }], seed: 4, nonlethal: true });
  for (let i = 0; i < 3600 && F.primary.hp > 1 && !F.result; i++) { F.hero.hp = F.hero.max; F.step({ attack: i % 20 === 0 }); }
  assert.equal(F.primary.hp, 1);
  F.step({}); const hp = F.hero.hp; let hurt = 0;
  for (let i = 0; i < 1200; i++) { F.step({}); hurt += F.events.filter(e => e.type === 'hurt').length; }
  assert.equal(hurt, 0); assert.ok(F.hero.hp >= hp); assert.ok(F.primary.canCapture && !F.result);
  F.nonlethal = false;
  for (let i = 0; i < 300 && !F.result; i++) F.step({ attack: i % 20 === 0 });
  assert.equal(F.result, 'win');
});
