// SIGHT (a play test, 27-12-2026: 12 of 35 shots came from outside the picture, with two players): nobody strikes from where you cannot see it. Measured with the real
// lens of a fight (tests/sky/tools/sight.mjs), a phone lying and upright, alone and beside a friend. The rules only know the picture roughly (combat/rt_sight.js), so a few of a thousand are left.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, SHOOTERS, eyeOn, outside } from './tools/sight.mjs';
import { load } from './tools/wild-lands.mjs';
import { framed, gaze, into, SIGHT } from '../../web/sky/combat/rt_sight.js';

test('who shoots and who fights in a pack is in the picture when it begins to strike', async t => {
  const R = await load(), kinds = [...SHOOTERS, 'bambas', 'porsela'], out = []; assert.ok(SHOOTERS.includes('lotil') && SHOOTERS.length >= 6);
  for (const [name, aspect] of Object.entries(SCREENS)) for (const mates of [false, true]) { const all = []; for (const k of kinds) for (const size of [3, 5]) { const eye = eyeOn(aspect); R.fight(k, 'normal', { level: 25, group: size, herd: true, mates, seed: 31 + size, each: eye.step }); all.push(...eye.seen); }
    const bad = all.filter(outside).length; out.push(`${name}${mates ? ', two players' : ''}: ${bad} of ${all.length}`); assert.ok(all.length > 150); assert.ok(bad <= all.length * .02, out.at(-1)); }
  t.diagnostic(out.join('; '));
});
test('who stands outside goes to a place where it is seen; the look follows whom you fight, softly', () => {
  const a = { hp: 1, x: 0, y: 0, z: 3 }, b = { hp: 1, x: -4, y: 0, z: -3 }, F = { t: 9, player: { x: 0, y: 0, z: 0, yaw: 0 }, target: a, enemies: [a, b] }; gaze(F); assert.equal(F.look, 0); assert.ok(framed(F, a)); assert.ok(!framed(F, b));
  Object.assign(b, into(F, b, 5)); assert.ok(framed(F, b), 'there it is seen'); assert.equal(into(F, b, 5), null); a.x = 3; a.z = 0; let was = F.look; for (let i = 0; i < 240; i++) { gaze(F); assert.ok(Math.abs(F.look - was) <= SIGHT.speed / 60 + 1e-9); was = F.look; } assert.ok(framed(F, a));
});
