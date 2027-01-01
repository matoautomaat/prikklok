// A SLOW BREATH (the owner, 29-12-2026: "i want a slow hp regen during combat like 1 tick slowly"): combat/rt_breath.js.
//   node --test tests/sky/realtime-breath.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, stepsOf } from '../../web/sky/combat/rules.js';
import { BREATH, breathes, everyOf } from '../../web/sky/combat/rt_breath.js';
const fight = (foe = {}, hp = 200) => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { level: 10, hp }, enemies: [{ id: 'one', species: 'vonkel', level: 10, x: 0, y: 0, z: 6, yaw: Math.PI, ...foe }] }); return F; };
const run = (F, n, seen = []) => { for (let i = 0; i < n; i++) { for (const e of F.enemies) { e.rest = 99; e.stun = 1; } F.step({}); for (const e of F.events) if (e.type === 'heal') seen.push([F.frame, e.amount, e.tick]); } return seen; };
test('one small tick now and then, never past your whole life, and nothing when you are whole', () => {
  const F = fight(); assert.deepEqual(run(F, 700), []); F.hero.hp = 100; const t = run(F, 620); assert.deepEqual(t.map(v => v.slice(1)), [[2, true], [2, true]]); assert.equal(t[1][0] - t[0][0], BREATH.every); assert.equal(F.hero.hp, 104);
  F.hero.hp = 199; run(F, 320); assert.equal(F.hero.hp, 200); const G = fight({}, 40); G.hero.hp = 9; run(G, 320); assert.equal(G.hero.hp, 10, 'one at the least');
});
test('a whole fight with a giant gives a third of your life at the very most, and the fallen do not get up', () => {
  const G = fight({ boss: 'nian', species: 'nian' }); assert.equal(everyOf(G), BREATH.long); assert.ok(stepsOf(G) / BREATH.long * BREATH.share <= .31); assert.ok(150 * 60 / BREATH.long * BREATH.share <= .16, 'the two and a half minutes it really lasts');
  const F = fight(); F.hero.hp = 0; F.result = 'lose'; run(F, 400); assert.equal(F.hero.hp, 0);
});
test('not where your life goes with you from room to room', () => { assert.equal(breathes({ primary: { life: 1 } }), false); assert.equal(breathes({ horde: {}, primary: {} }), false); assert.equal(breathes({ horde: { keep: {} }, primary: {} }), true); assert.equal(breathes({ primary: {} }), true); });
