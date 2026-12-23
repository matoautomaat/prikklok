import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';

// Press times are zero-based, so contact on the press step has zero extra ticks.
function replay(buttons, stats = {}, cooldowns = {}) {
  const F = createCombat({
    player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
    enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, max: 1000 }],
    stats: { skills: [1, 6, 7, 23], ...stats }, floor: () => 0,
  });
  F.primary.rest = 10;
  Object.assign(F.hero.cd, cooldowns);
  const events = {};
  for (let step = 0; step < 100; step++) {
    F.step(buttons[step]);
    for (const e of F.events) (events[e.type] ||= []).push(step);
  }
  return { ...events, F };
}
const tap = { attack: true }, evade = { dodge: true, move: Math.PI / 2 };

test('fast and measured combo taps produce the same three contacts without automatic repeats', () => {
  const quick = replay({ 0: tap, 10: tap, 23: tap });
  const slow = replay({ 0: tap, 20: tap, 40: tap });
  assert.deepEqual(quick.hit, [4, 25, 50]);
  assert.deepEqual(slow.hit, quick.hit);
  assert.deepEqual(replay({ 0: tap, 1: tap }).hit, [4, 25]);
  assert.deepEqual(replay({ 0: tap, 1: tap, 2: tap, 3: tap }).hit, [4, 25]);
});

test('a light feint dodges immediately, a heavy retains its commitment then honors the queued direction', () => {
  const feint = replay({ 0: tap, 2: evade });
  assert.deepEqual(feint.dodge, [2]);
  assert.ok(!feint.swing && !feint.hit);
  const heavy = replay({ 0: tap, 20: tap, 42: tap, 46: evade });
  assert.deepEqual(heavy.hit, [4, 25, 51]);
  assert.deepEqual(heavy.dodge, [55]);
  assert.ok(heavy.F.player.x > 2.5);
  const great = replay({ 0: tap, 12: tap, 32: tap, 51: evade }, { attackSpeed: .88 });
  assert.equal(great.hit.length, 3);
  assert.ok(great.dodge[0] > great.hit[2]);
});

test('guard, lightning and post-evade skill taps survive recovery, including simultaneous inputs', () => {
  const zap = replay({ 0: tap, 6: { skill: 1 } });
  assert.deepEqual(zap.cast, [6]);
  assert.deepEqual(zap.arc, [12]);
  const guard = replay({ 0: tap, 8: { skill: 23 } });
  assert.deepEqual(guard.shield, [8]);
  const early = replay({ 0: evade, 2: { skill: 1 } });
  assert.deepEqual(early.cast, [11]); assert.deepEqual(early.arc, [17]);
  assert.deepEqual(replay({ 0: { ...evade, skill: 1 } }).cast, [11]);
  assert.deepEqual(replay({ 0: { skill: 7 }, 9: tap }).swing, [14]);
});

test('an unavailable skill cannot erase an accepted combo or bypass its cooldown', () => {
  const q = replay({ 0: tap, 15: tap, 16: { skill: 7 } }, {}, { 7: 3 });
  assert.deepEqual(q.hit, [4, 25]); assert.ok(!q.cast);
  const ready = replay({ 0: { skill: 7 }, 1: tap }, {}, { 7: .09 });
  assert.deepEqual(ready.cast, [5]);
});
