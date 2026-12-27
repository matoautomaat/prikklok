// PACKS and a saved ultimate: one of them opens the fight, it does not end it (HERD.great in web/sky/combat/rt_herd.js). Programs on flat ground, not people.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/spell-force.mjs';
import { packs } from './tools/packs.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import { HERD } from '../../web/sky/combat/rt_herd.js';
import { needOf } from '../../web/sky/echo/rules/spells.js';

const R = await load(), SPOTS = [[0, 3], [1.2, 3.6], [-1.2, 3.6]], GREAT = [8, 37, 47, 48, 49, 53, 57, 58, 60, 64];
function cast(id, { level = 12, herd = true, times = 1 } = {}) {
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { ...R.statsAt(12, 0, 'sword', [1, 54, id]), crit: 0 },
    enemies: SPOTS.map(([x, z], i) => ({ id: 'e' + i, species: 'vonkel', level, x, y: 0, z, yaw: Math.PI, pack: 3, ...(herd && { herd: 3 }) })) });
  F.hero.hp = F.hero.max = 1e6; const left = [];
  for (let k = 0; k < times && !F.result; k++) { F.hero.charge[id] = needOf(id, F.stats.cdr, F.stats.up?.[id]); for (let i = 0; i < 600 && !F.result; i++) F.step({ skill: i < 5 ? id : 0, held: i < 5 ? id : 0 }); left.push(F.enemies.map(e => Math.max(0, e.hp) / e.max)); }
  return left;
}
test('one ultimate takes at most half the life of each animal of a pack of your level, whatever way it strikes; the next one has its own half', () => {
  let felt = 0; for (const id of GREAT) {
    const [one] = cast(id); assert.ok(one.every(v => v >= 1 - HERD.great - .02), id + ' leaves ' + one.map(v => v.toFixed(2))); if (one.some(v => v < .75)) felt++;
  }
  assert.ok(felt >= 8, felt + ' of them are felt'); const two = cast(37, { times: 2 }).at(-1); assert.ok(two.some(v => v <= .02), 'a second one: ' + two.map(v => v.toFixed(2)));
});
test('a loose group still falls at once, and so does a pack far below you', () => {
  assert.ok(cast(37, { herd: false })[0].every(v => v <= 0)); assert.ok(cast(37, { level: 3 })[0].every(v => v <= 0));
});
test('with one saved ultimate a pack is still a fight, and a shorter one than without', async () => {
  const run = await packs(); for (const size of [2, 3, 5]) for (const level of [14, 25]) {
    const a = run(size, 'normal', level, { n: 2 }), b = run(size, 'normal', level, { n: 2, saved: 1 }); assert.ok(b.sec >= 12 && b.sec < a.sec, `${size} at ${level}: ${b.sec} s, without ${a.sec} s`); assert.ok(b.wins >= 90, b.wins + ' %');
  }
});
