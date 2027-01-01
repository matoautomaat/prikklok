// Three ultimates can be saved up: each costs the same hits as before, one press uses one (all three when they are all full: the owner, 27-12-2026), the next only after it has ended, kept after a fight, and the same on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, CHARGES, CHARGE, FULL_COSTS, POINTS, isUltimate, needOf, chargesIn } from '../../web/sky/echo/rules/spells.js';
import * as server from '../../supabase/functions/echo/rules/spells.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { charge, gemsNow, usesNow, busyWith, OVER } from '../../web/sky/combat/rt_spells.js';
import { carryOut } from '../../web/sky/combat/rt_carry.js';
import { stateOf } from '../../web/sky/combat/diamond.js';
import { fillsOf } from '../../web/sky/combat/diamond_charges.js';

const GREAT = Object.keys(SPELLS).map(Number).filter(isUltimate), IDLE = { x: 0, z: 0 };
const make = (id, had = null) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, enemies: [{ id: 'dummy', species: 'porsela', element: 'fire', level: 60, x: 0, y: 0, z: 3, hp: 1e6, max: 1e6, r: .6, stationary: true, dummy: true }], stats: { hp: 1e5, skills: [id, 1, 23], level: 60 }, charge: had });
const press = id => ({ ...IDLE, skill: id }), full = id => make(id, { [id]: 3 }), casts = (F, id) => F.events.filter(e => e.type === 'cast' && e.skill === id).length;
const LASTING = [40, 55, 59]; // these stay with you: the bear, the mirror, the courier
test('one ultimate costs what it did (168 points, some more), three of them wait, here and on the server', () => {
  assert.equal(CHARGES, 3); assert.equal(CHARGE.ultimate.need, 168); assert.equal(server.CHARGES, 3); assert.deepEqual(GREAT, [8, 37, 40, 47, 48, 49, 53, 55, 57, 58, 59, 60, 61, 64, 65, 66, 67]); assert.deepEqual(Object.keys(OVER).map(Number), GREAT);
  for (const id of GREAT) for (const cdr of [0, .2, .4]) { const need = needOf(id, cdr); for (let p = 0; p <= need * 3.5; p += .7) { const n = chargesIn(id, p, need); assert.equal(n, server.chargesIn(id, p, need)); assert.equal(n, Math.min(3, Math.floor(p / need + 1e-6))); } }
  assert.equal(chargesIn(1, 1e3, 26), 0); assert.deepEqual(fillsOf(0), [0, 0, 0]); assert.deepEqual(fillsOf(.5), [50, 0, 0]); assert.deepEqual(fillsOf(1), [100, 0, 0]); assert.deepEqual(fillsOf(2.25), [100, 100, 25]); assert.deepEqual(fillsOf(3), [100, 100, 100]);
});
test('blows fill them one after the other, each says so once; before the first is full a press is refused, and more than three never wait', () => {
  for (const id of GREAT) {
    const F = make(id), said = [], at = []; let cuts = 0; const step = input => { F.step(input); for (const e of F.events) if (e.type === 'charged') { said.push(e.n); at.push(cuts); } }; step(IDLE);
    while (cuts < 1200) { charge(F, POINTS.cut); cuts++; step(IDLE); if (cuts === 100) { step(press(id)); assert.equal(F.events.find(e => e.type === 'short')?.why, 'short'); assert.equal(F.hero.action, null); assert.equal(stateOf(F, id).charges, 0); assert.ok(stateOf(F, id).full < 1); } }
    assert.deepEqual(said, [1, 2, 3]); assert.deepEqual(at, [1, 2, 3].map(n => Math.ceil(needOf(id) * n - 1e-6)), String(id)); const q = stateOf(F, id); assert.equal(q.uses, 3); assert.equal(q.charges, 3); assert.equal(q.full, 1); assert.equal(q.whole, 3);
  }
});
test('one press spends exactly one, and with all three full exactly those three: a double tap, hammering and a finger that stays down too', () => {
  for (const id of GREAT) for (const had of [2, 3]) for (const way of ['tap', 'double', 'hammer', 'hold']) {
    const F = make(id, { [id]: had }); let n = 0; for (let i = 0; i < 30; i++) F.step(IDLE); const end = LASTING.includes(id) ? 240 : SPELLS[id].wind + OVER[id];
    for (let i = 0; i < end; i++) { const on = way === 'tap' ? i === 0 : way === 'double' ? i === 0 || i === 8 : way === 'hammer' ? i % 3 === 0 : true; F.step(on ? press(id) : IDLE); n += casts(F, id); }
    assert.equal(n, 1, `${id} ${way}`); assert.equal(usesNow(F, id), had === 3 ? 3 - FULL_COSTS : 1, `${id} ${way} ${had}`);
    if (way === 'hold' && !LASTING.includes(id)) { for (let i = 0; i < 300; i++) { F.step(press(id)); n += casts(F, id); } assert.equal(n, 1, id + ' held on after it has ended'); }
  }
});
test('the next one only begins when the last has completely ended; then two saved can be used, one by one, each with everything it does', () => {
  for (const id of GREAT) for (const rank of [1, 4]) {
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 4, enemies: [0, 1, 2].map(i => ({ id: 'd' + i, species: 'porsela', level: 60, x: i - 1, y: 0, z: 4, hp: 1e8, max: 1e8, r: .6, stationary: true, dummy: true })), stats: { hp: 1e5, skills: [id, 1, 23], level: 60, crit: 0, ranks: { [id]: rank } }, charge: { [id]: 2 } });
    const begun = [], sum = [], winds = []; let last = -1; // step of the last thing the running one did
    for (let i = 0; i < 6000 && (begun.length < 2 || i < begun[1] + 1700); i++) {
      F.step(i % 5 ? IDLE : press(id)); const wind = F.events.find(e => e.type === 'spell' && e.skill === id && e.stage === 'wind'); if (wind) { if (begun.length) assert.ok(last < i, `${id}: the last one still did something`); winds.push(i); }
      for (const e of F.events) if (e.skill === id && e.type !== 'short') { if (e.type === 'cast') { begun.push(i); sum.push(0); } if (begun.length) last = Math.max(last, i); if (e.type === 'hit') sum[sum.length - 1] += e.amount; if (winds.length > begun.length) assert.notEqual(e.type, 'hit', `${id}: a blow of the last one in the next`); }
    }
    assert.equal(begun.length, 2, `${id} rank ${rank}`); assert.equal(winds.length, 2, 'every one has its own beginning, so its own film'); assert.equal(usesNow(F, id), 0);
    if (!LASTING.includes(id) && id !== 8) for (const q of sum) assert.ok(Math.abs(q / sum[0] - 1) < .25, `${id}: ${sum}`);
  }
});
test('what you had when a fight ended is there in the next one, and it is not said again; an old save keeps what it had', () => {
  const F = make(8); for (let i = 0; i < 380; i++) charge(F, 1); F.step(IDLE); const kept = carryOut(F), G = make(8, kept); let said = 0; for (let i = 0; i < 30; i++) { G.step(IDLE); said += G.events.filter(e => e.type === 'charged').length; }
  assert.equal(gemsNow(F, 8), 2); assert.equal(gemsNow(G, 8), 2); assert.equal(said, 0); assert.ok(Math.abs(kept[8] - 380 / needOf(8)) < 1e-3);
  for (const [had, n] of [[1, 1], [.66, 0], [2, 2], [3.4, 3], [4, 3]]) { const H = make(37, { 37: had }); assert.equal(usesNow(H, 37), n, String(had)); H.step(IDLE); assert.ok(carryOut(H)[37] <= 3); }
  const H = make(37, { 37: 2.5 }); H.step(IDLE); const other = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0 }, enemies: [{ id: 'd', species: 'porsela', level: 9, x: 0, y: 0, z: 3 }], stats: { hp: 100, skills: [37], cdr: .4, family: 'staff' }, charge: carryOut(H) }); assert.equal(carryOut(other)[37], 2.5, 'another weapon that charges faster');
});
