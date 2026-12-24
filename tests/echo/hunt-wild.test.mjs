// What the staff get: real time against roaming animals and the five giants in their own lair; Raijin and the Iron King wait.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { rng } from '../../supabase/functions/echo/rules/rand.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';

test('the service opens no real-time fight against Raijin or the Iron King, nor against a giant outside its lair, and nothing changes', async () => {
  const db = memoryDb(), core = createCore(db, undefined, verifiedHunts), run = (action, args) => core.run({ staff: 'guest', action, args, now: 1760000000000, roll: rng(3) });
  await run('start', { species: 'porsela' });
  const before = JSON.stringify(db.dump().fights);
  for (const [boss, code] of [['raijin', 'locked'], ['sovereign', 'locked'], ['nian', 'far']]) {
    await assert.rejects(run('hunt', { land: 'isles', enemies: [{ id: boss, boss, x: 54, y: 2, z: -20, yaw: 0 }], player: { x: 54, y: 2, z: -16, yaw: 0 }, version: 'x', map: 1 }), { code });
  }
  assert.equal(JSON.stringify(db.dump().fights), before);
});

test('the staff app asks for exactly that', () => {
  const app = readFileSync(new URL('../../web/app.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8');
  assert.match(app, /call: echoCall, opts: \{ combat: 'wild' \}/);
  assert.match(main, /bosses: opts\.combat !== 'wild'/);
  assert.match(main, /giantFight = \(id, at\) => parts\.combat\?\.bosses \?/);
});

test('an animal in a fight is never held back at its last breath, whatever an older page asks for', async () => {
  const { createCombat } = await import('../../web/sky/combat/rules.js');
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0 }, enemies: [{ id: 'a', species: 'mosso', level: 2, x: 0, y: 0, z: 1.8, capturable: true }], seed: 4, nonlethal: true });
  for (let i = 0; i < 3600 && !F.result; i++) { F.hero.hp = F.hero.max; F.step({ attack: i % 20 === 0, nonlethal: true }); }
  assert.equal(F.result, 'win'); assert.equal(F.primary.hp, 0);
});

test('nothing in the fight or its help speaks of catching', () => {
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  for (const f of ['combat/integration.js', 'combat/interface.js', 'combat/controller.js']) assert.doesNotMatch(read(f), /Levend vangen|Vriend worden|留一生命|结交|水晶|kristal|befriend|capturing|canCapture|nonlethal/, f);
  assert.doesNotMatch(read('echo/duel.js') + read('echo/duel_ui.js'), /LANTERNS|caught|odds/); assert.doesNotMatch(read('echo/rules/hunt.js'), /catchChance|crystals|x\.bring/);
});
