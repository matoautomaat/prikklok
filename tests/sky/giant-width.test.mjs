// Who visibly stands in a spell round you is hurt: a giant counts with its own width (combat/rt_broad.js), a small animal as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { statsOf } from '../../web/sky/echo/rules/hero.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { broad, BIG } from '../../web/sky/combat/rt_broad.js';

const HERO = skills => ({ level: 60, xp: 0, gear: { weapon: 'sword0' }, skills, spec: 0, form: false, mastery: {}, uses: {}, sovereign: true });
function lost(id, skill, at, more = {}) { // how much life one cast takes from that distance
  const boss = more.boss ? id : undefined, F = createCombat({ player: { x: 0, y: 0, z: at, yaw: Math.PI, vx: 0, vz: 0, ground: true }, stats: { ...statsOf(HERO([1, 38, skill, 40].filter((s, i, l) => l.indexOf(s) === i))), hp: 1e6, crit: 0 }, seed: 5, floor: () => 0, visible: () => true, enemies: [{ id, species: id, level: 20, x: 0, y: 0, z: 0, yaw: 0, stationary: true, ...more, boss }] }), e = F.primary;
  F.hero.charge ||= {}; for (const s of F.stats.skills) F.hero.charge[s] = 999; const z = at, before = e.hp; F.step({ skill }); for (let i = 0; i < 100; i++) { e.x = e.z = 0; F.player.z = z; F.player.x = 0; F.hero.safe = 1; F.step({}); } return before - e.hp;
}
const R = id => SPELLS[id].reach[(statsOf(HERO([1, 38, id, 40].filter((s, i, l) => l.indexOf(s) === i))).ranks?.[id] || 1) - 1];

test('a giant is as wide as its body, never thinner than before; a small animal has no extra', () => {
  assert.equal(broad({ species: 'mosso' }), 0); assert.equal(broad({ boss: 'nian', species: 'nian' }), 2.6); assert.equal(broad({ boss: 'raijin', species: 'vonkel' }), BIG); assert.ok(broad({ boss: 'nian', species: 'nian', life: .3 }) < 1.6, 'the small one of Lantern Deep');
});
test('Sun Crown and Whirl reach the feet of the Old Nian, and not further', () => {
  for (const id of [39, 51]) { const far = R(id); assert.ok(far > 1, `${id}`); assert.ok(lost('nian', id, far + 2.3, { boss: true }) > 0, `${id} at its feet`); assert.equal(lost('nian', id, far + 3.6, { boss: true }), 0, `${id} beyond`); }
});
test('small animals: the same edge as before', () => { for (const id of [39, 51]) { assert.ok(lost('mosso', id, R(id) - .3) > 0, `${id}`); assert.equal(lost('mosso', id, R(id) + .9), 0, `${id}`); } });
test('Lantern Deep: its smaller giants reach less far', () => { assert.ok(lost('nian', 39, R(39) + 1.2, { boss: true, life: .3 }) > 0); assert.equal(lost('nian', 39, R(39) + 2.3, { boss: true, life: .3 }), 0); });
