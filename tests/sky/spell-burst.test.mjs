// How a spell opens (combat/spell_burst.js): floor and mist first, then the flash, then only slow lights; and the enemy wears the element for a while.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBurst } from '../../web/sky/combat/spell_burst.js';

const paper = who => { const said = [], art = new Proxy({}, { get: (_, k) => (...a) => { said.push([k, ...a]); } }), tints = [];
  const kit = { V: () => new T.Vector3(), art, low: true, stats: { who }, ground: (x, z, y) => y, chest: (o, e) => o.set(e.x, 1, e.z), broad: () => .5, tall: () => 1, as: () => kit, tint: (e, c, k) => tints.push([e, c, k]) }; return { kit, said, tints }; };

test('floor, then the flash, then glitter, and it ends by itself', () => {
  const { kit, said } = paper('lan'), B = createBurst(kit); B.open(38, { x: 1, y: 0, z: 2 }, 2);
  assert.deepEqual(said.map(q => q[0]), ['floor', 'ground', 'ground', 'fog']); const at = {}; for (let i = 1; i <= 60; i++) { const n = said.length; B.step(1 / 60); for (const q of said.slice(n)) at[q[0]] ??= i / 60; }
  assert.ok(at.column < .1 && at.glitter > .25 && at.glitter < .5, JSON.stringify(at)); assert.ok(said.find(q => q[0] === 'column')[5] <= .3, 'the flash is short'); assert.equal(said.filter(q => q[0] === 'column').length, 1);
});
test('a character casts his own spell in his own colour, everybody else in that of the element', () => {
  assert.equal(createBurst(paper('xin').kit).el(38), 'own'); assert.equal(createBurst(paper('lan').kit).el(38), 'fire'); assert.equal(createBurst(paper('xin').kit).el(9), 'fire');
});
test('the enemy wears the element, it fades, and a beaten one not at all', () => {
  const { kit, tints } = paper('lan'), B = createBurst(kit), a = { x: 0, z: 0, hp: 5 }, b = { x: 1, z: 0, hp: 0 }; B.mark(38, a, .5); B.mark(38, b, .5); for (let i = 0; i < 60; i++) B.step(1 / 60);
  const mine = tints.filter(q => q[0] === a); assert.ok(mine.length > 25 && mine.length < 32); assert.ok(mine.at(-1)[2] < mine[0][2] / 3); assert.equal(tints.filter(q => q[0] === b).length, 0);
});
test('six at once stay few, and after clear nothing comes', () => { const { kit, said } = paper('lan'), B = createBurst(kit); for (let i = 0; i < 6; i++) B.open(39, { x: i, y: 0, z: 0 }, 2, { h: 1 }); B.step(.05); assert.equal(said.filter(q => q[0] === 'column').length, 4); B.clear(); const n = said.length; B.step(1); assert.equal(said.length, n); });
