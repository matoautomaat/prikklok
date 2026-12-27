// The three charges of an ultimate: the same hits as before, three steps you can count, kept after a fight, all three used by one press, and the same on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, CHARGES, CHARGE, POINTS, isUltimate, needOf, chargesIn } from '../../web/sky/echo/rules/spells.js';
import * as server from '../../supabase/functions/echo/rules/spells.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { charge, gemsNow } from '../../web/sky/combat/rt_spells.js';
import { carryOut } from '../../web/sky/combat/rt_carry.js';
import { stateOf } from '../../web/sky/combat/diamond.js';
import { fillsOf } from '../../web/sky/combat/diamond_charges.js';

const GREAT = Object.keys(SPELLS).map(Number).filter(isUltimate), IDLE = { x: 0, z: 0 };
const make = (id, had = null) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, enemies: [{ id: 'dummy', species: 'porsela', element: 'fire', level: 60, x: 0, y: 0, z: 3, hp: 1e6, max: 1e6, r: .6, stationary: true, dummy: true }], stats: { hp: 1e5, skills: [id, 1, 23], level: 60 }, charge: had });
test('the whole stays what it was (168 points, some more), in three equal parts, for every ultimate, here and on the server', () => {
  assert.equal(CHARGES, 3); assert.equal(CHARGE.ultimate.need, 168); assert.deepEqual(GREAT, [8, 37, 40, 47, 48, 49, 53, 55, 57, 58, 59, 60, 61, 64, 65]);
  for (const id of GREAT) for (const cdr of [0, .2, .4]) { const need = needOf(id, cdr); for (let p = 0; p <= need; p += .7) { const n = chargesIn(id, p, need); assert.equal(n, server.chargesIn(id, p, need)); assert.equal(n === CHARGES, p / need + 1e-6 >= 1); } assert.equal(chargesIn(id, need, need), 3); }
  assert.equal(chargesIn(1, 1e3, 26), 0); assert.deepEqual(fillsOf(.5), [100, 50, 0]); assert.deepEqual(fillsOf(1), [100, 100, 100]); assert.deepEqual(fillsOf(0), [0, 0, 0]);
});
test('blows fill them one after the other; each says so once; one press before the third is refused, one after it uses all', () => {
  for (const id of GREAT) {
    const F = make(id), said = []; let cuts = 0, t = null; const step = input => { F.step(input); for (const e of F.events) if (e.type === 'charged') said.push(e.n); };
    step(IDLE); assert.equal(gemsNow(F, id), 0);
    while (gemsNow(F, id) < 3 && cuts < 400) { charge(F, POINTS.cut); cuts++; step(IDLE); if (gemsNow(F, id) === 2 && !t) { step({ ...IDLE, skill: id }); t = F.events.find(e => e.type === 'short'); assert.equal(F.hero.action, null); assert.equal(stateOf(F, id).charges, 2); } }
    assert.equal(cuts, Math.ceil(needOf(id)), String(id)); assert.deepEqual(said, [1, 2, 3]); assert.equal(t?.why, 'short'); assert.equal(stateOf(F, id).full, 1);
    for (let i = 0; i < 400 && gemsNow(F, id) === 3; i++) F.step(i % 20 ? IDLE : { ...IDLE, skill: id }); assert.equal(gemsNow(F, id), 0, `${id} uses all three`);
  }
});
test('what you had when a fight ended is there in the next one, and it is not said again', () => {
  const F = make(8); for (let i = 0; i < 120; i++) charge(F, 1); F.step(IDLE); const kept = carryOut(F), G = make(8, kept); let said = 0; for (let i = 0; i < 30; i++) { G.step(IDLE); said += G.events.filter(e => e.type === 'charged').length; }
  assert.equal(gemsNow(F, 8), 2); assert.equal(gemsNow(G, 8), 2); assert.equal(said, 0);
});
