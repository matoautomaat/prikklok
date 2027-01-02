// What you saved up is never thrown away: an ultimate goes on over the border of a giant's part, once, and nothing else does (combat/rt_border.js).
// node --test tests/sky/giants-border.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { partsOf } from '../../web/sky/combat/rt_joints.js';
import { GREAT, REST, borderOf } from '../../web/sky/combat/rt_border.js';
import { uncalled, HERD3 } from '../../web/sky/combat/rt_slagherd.js';
import { SPELLS, classOf } from '../../web/sky/echo/rules/spells.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { share } from './tools/ult-share.mjs';

const IDS = Object.keys(SPELLS).map(Number), ALL = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', 'croaker', 'plough', 'skerrok', 'empress', 'ashyoke', 'uninvited'];
const fight = (boss, { make = createCombat, skills = [48, 1, 23], charge = {}, attack = 1, seed = 5, pack = null } = {}) => make({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true }, floor: () => 0, seed, enemies: pack || [{ id: 'g', species: boss, boss, level: 30, x: 0, y: 0, z: 4 }], stats: { hp: 1e6, skills, level: 30, attack, crit: 0 }, charge });
const blow = (F, id, power = 1e6) => { const e = F.primary; e.under = false; e.shield = 0; return hit(F, e, power, 'physical', id, { from: { x: F.player.x, y: 0, z: F.player.z } }); };
const settle = (F, phase) => { const seen = []; for (let i = 0; i < 1200 && F.primary.phase < phase; i++) { F.hero.safe = 9; F.step({}); seen.push(...F.events.filter(v => v.type === 'phase')); } for (let i = 0; i < 30; i++) { F.hero.safe = 9; F.step({}); seen.push(...F.events.filter(v => v.type === 'phase')); } return seen; };

test('an ordinary blow, a basic and a medium spell stop at the border of every giant, as ever', () => {
  for (const boss of ALL) for (const id of [0, ...IDS.filter(id => classOf(id) !== 'ultimate')]) { const F = fight(boss), e = F.primary, [half] = partsOf(e); blow(F, id); blow(F, id); assert.ok(e.hp >= Math.floor(e.max * half), `${boss} ${id}: ${e.hp / e.max}`); }
});
test('an ultimate goes over the border of every giant, and no use of it over two, however many blows it has', () => {
  for (const boss of ALL) for (const id of IDS.filter(id => classOf(id) === 'ultimate')) {
    const F = fight(boss), e = F.primary, [half, last] = partsOf(e), tag = `${boss} ${id}`; if (!(last > 0)) continue; F.hero.casts = 1; e.hp = Math.ceil(e.max * (half + .01));
    for (let i = 0; i < 30; i++) blow(F, id); assert.ok(e.hp < e.max * half * .9, tag + ' goes on over it: ' + e.hp / e.max); assert.ok(e.hp > e.max * last && !(boss === 'ashyoke' && e.hp < .41 * e.max), tag + ' stops before the next'); assert.ok(e.hp >= e.max * (half + .01 - GREAT) - 1, tag + ' no more than one use may take');
    const at = e.hp; blow(F, 0); assert.equal(e.hp, at, 'until its new part has begun an ordinary blow takes nothing');
    const seen = settle(F, 2); assert.equal(e.phase, 2, tag); assert.equal(seen.length, 1, tag + ' its second part is called once'); blow(F, 0); assert.ok(e.hp >= Math.floor(e.max * last), 'and has its own border');
  }
});
test('no use ends a giant that is not in its last part, and something is left of that part', () => {
  for (const boss of ALL) { const F = fight(boss), e = F.primary, [half, last] = partsOf(e); if (!(last > 0) || boss === 'ashyoke') continue; e.hp = Math.floor(e.max * half); settle(F, 2); e.hp = Math.ceil(e.max * (last + .01));
    for (let use = 1; use < 4; use++) { F.hero.casts = use; for (let i = 0; i < 30; i++) blow(F, 48); } assert.ok(e.hp >= Math.floor(e.max * REST), `${boss} ${e.hp / e.max}`); assert.ok(e.hp < e.max * last); assert.equal(F.result, null); const seen = settle(F, 3); assert.equal(e.phase, 3); assert.equal(seen.length, 1); assert.equal(borderOf(F, e, 48), 0); }
});
test('the bull calls his herd, once, however far an ultimate brought him', () => {
  for (const id of [48, 53]) { const F = fight('ashyoke'), e = F.primary, [half, last] = partsOf(e); F.hero.casts = 1; e.hp = Math.ceil(e.max * (half + .01)); for (let i = 0; i < 30; i++) blow(F, id); assert.ok(e.hp < HERD3.at * e.max); let calls = 0, early = 0;
    for (let i = 0; i < 1500; i++) { F.hero.safe = 9; if (uncalled(e)) { blow(F, 0); F.hero.casts = 2 + i; blow(F, id); } F.step({}); calls += F.events.filter(v => v.type === 'anvilcall').length; if (e.phase === 3 && !calls) early++; } assert.equal(calls, 1); assert.equal(early, 0); assert.ok(e.hp > e.max * last); }
});
test('the service comes to the same end, with one saved and with the whole film', () => {
  for (const id of [48, 49, 53, 59, 66, 67]) for (const n of [1, 3]) { const run = make => { const F = fight('nian', { make, skills: [id, 1, 23], charge: { [id]: n }, attack: 3, seed: 9 }), out = []; F.primary.hp = Math.ceil(F.primary.max * .72); for (let i = 0; i < 700; i++) { F.hero.safe = 9; F.step({ skill: i === 1 ? id : 0 }); if (i % 10 === 0) out.push(F.primary.hp, F.primary.phase); } return out; }; const a = run(createCombat), b = run(server.createCombat); assert.deepEqual(a, b); assert.ok(a.at(-2) < a[0]); }
});
test('three saved are clearly worth more than one against Nian of your own level, also close to a border', async () => {
  const S = await share(); for (const id of [8, 37, 47, 48, 49, 53, 57, 58, 60, 61, 64, 65, 66, 67]) for (const life of [1, .75, .4]) { const o = { level: 34, n: 1, life }, one = S.mean('nian', id, 1, o), three = S.mean('nian', id, 3, o); assert.ok(three > one * 1.5, `${id} at ${life}: ${one} and ${three}`); assert.ok(three < .45, `${id} at ${life}: ${three}`); }
});
test('the mirrors strike a pack too: their blows know which use they came with', () => {
  const F = fight('', { skills: [55, 1, 23], charge: { 55: 1 }, pack: [0, 1, 2].map(i => ({ id: 'a' + i, species: 'mosso', level: 30, x: i - 1, y: 0, z: 3, herd: 3, pack: 3 })) }); let n = 0; for (let i = 0; i < 600; i++) { F.hero.safe = 9; F.step({ skill: i === 1 ? 55 : 0 }); n += F.events.filter(v => v.type === 'hit' && v.skill === 55).length; } assert.ok(n > 10, String(n));
});
