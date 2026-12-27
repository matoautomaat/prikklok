// A fight in the open that ends by itself says so, in one small line (combat/got_away.js). The real rules run here until they end it.
//   node --test tests/sky/got_away.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createCombat, stepsOf } from '../../web/sky/combat/rules.js';
import { GOT_AWAY, THEY_REST, awayLine, gotAway } from '../../web/sky/combat/got_away.js';

const IDLE = { x: 0, z: 0, held: false, dodgeHeld: false, attack: false, dodge: false, skills: [] };
const make = (boss, o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { hp: 1e7, crit: 0, skills: [], level: 20 },
  enemies: boss ? [{ id: 'g', species: 'nian', boss: 'nian', level: 20, x: 0, y: 0, z: 4, hp: 1e6, max: 1e6 }] : [0, 1].map(i => ({ id: 'e' + i, species: 'mosso', level: 5, x: i, y: 0, z: 4, hp: 1e6, max: 1e6 })), ...o });
const until = (F, each = () => {}, s = 20) => { for (let i = 0; i < s * 60 && !F.result; i++) { each(F, i); F.step(IDLE); } return F; };

test('you ran too far from a giant, or from animals: the line comes', () => {
  for (const boss of [true, false]) { const F = until(make(boss), (F, i) => { if (i > 30) F.player.z = -40; }); assert.equal(F.result, 'escape', boss ? 'giant' : 'animals'); assert.equal(gotAway({ F }), true); }
});
test('nobody saw you for nine seconds: the line comes', () => {
  const F = until(make(true, { visible: () => false })); assert.equal(F.result, 'escape'); assert.ok(F.blind > 9); assert.equal(gotAway({ F }), true);
});
test('not when you left it yourself, its time was up, all fell, or you won or lost', () => {
  const F = make(false); F.step({ ...IDLE, escape: true }); assert.equal(F.result, 'escape'); assert.equal(gotAway({ F, own: true }), false);
  const e = [{ hp: 5 }], G = { result: 'escape', frame: 60, primary: {}, enemies: e }; assert.equal(gotAway({ F: G }), true);
  for (const o of [{ frame: stepsOf(G) }, { result: 'win' }, { result: 'lose' }, { result: null }, { practice: true }, { horde: {} }, { enemies: [{ hp: 0 }] }, { enemies: [{ hp: 5, gone: true }] }]) assert.equal(gotAway({ F: { ...G, ...o } }), false, JSON.stringify(o));
  assert.equal(gotAway({ F: null }), false);
});
test('in the page: both ends of a fight say it, and what you choose yourself does not', () => {
  const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'); assert.equal(GOT_AWAY.length, 2); assert.ok([...GOT_AWAY, ...THEY_REST].every(q => q.length > 6)); assert.equal(awayLine({ enemies: [{ hp: 5 }, { hp: 0 }] }), GOT_AWAY); assert.equal(awayLine({ enemies: [{ hp: 5 }, { hp: 3 }] }), THEY_REST);
  assert.equal(s.split('ui.say(word(...free)').length, 3); assert.equal(s.split('gotAway({ F, own: own === F }) && awayLine(F)').length, 3); assert.equal((s.match(/own = F; (open \? )?controller\.escape\(\)/g) || []).length, 2); assert.equal(s.split('controller.escape()').length, 3);
});
