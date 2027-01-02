import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { needOf } from '../../web/sky/combat/rt_spells.js';

// Press times are zero-based, so contact on the press step has zero extra ticks.
function replay(buttons, stats = {}, charge = 99) {
  const F = createCombat({
    player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
    enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, max: 1000 }],
    stats: { skills: [1, 16, 38, 23], ...stats }, floor: () => 0,
  });
  F.primary.rest = 10;
  for (const id of F.stats.skills) F.hero.charge[id] = charge;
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
  assert.deepEqual(quick.hit, [4, 26, 47]);
  assert.deepEqual(slow.hit, quick.hit);
  assert.deepEqual(replay({ 0: tap, 1: tap }).hit, [4, 26]);
  assert.deepEqual(replay({ 0: tap, 1: tap, 2: tap, 3: tap }).hit, [4, 26]);
});

test('a light feint dodges immediately, a heavy retains its commitment then honors the queued direction', () => {
  const feint = replay({ 0: tap, 2: evade });
  assert.deepEqual(feint.dodge, [2]);
  assert.ok(!feint.swing && !feint.hit);
  const heavy = replay({ 0: tap, 20: tap, 41: tap, 60: tap, 66: evade }); // the fourth blow is the great one
  assert.deepEqual(heavy.hit, [4, 26, 47, 71]);
  assert.deepEqual(heavy.dodge, [75]);
  assert.ok(heavy.F.player.x > 2.5);
  const great = replay({ 0: tap, 12: tap, 32: tap, 55: tap, 77: evade }, { attackSpeed: .88 });
  assert.equal(great.hit.length, 4);
  assert.ok(great.dodge[0] > great.hit[3]);
});

test('the line round you, lightning and post-evade spell taps survive recovery, including simultaneous inputs', () => {
  // A spell is seen at the press; its price is paid (cast) when it works.
  const zap = replay({ 0: tap, 6: { skill: 1 } });
  assert.equal(zap.spell[0], 6);
  assert.deepEqual(zap.cast, [12]); assert.equal(zap.arc[0], 12);
  const guard = replay({ 0: tap, 8: { skill: 23 } });
  assert.deepEqual(guard.cast, [14]); assert.ok(guard.F.hero.ward);
  const early = replay({ 0: evade, 2: { skill: 1 } });
  assert.equal(early.spell[0], 11); assert.equal(early.arc[0], 17);
  assert.equal(replay({ 0: { ...evade, skill: 1 } }).spell[0], 11);
  const next = replay({ 0: { skill: 16 }, 2: tap });
  assert.deepEqual(next.cast, [8]); assert.equal(next.swing.length, 1); assert.ok(next.swing[0] <= 13);
});

test('a spell that is not charged cannot erase an accepted combo, and a press just too early still counts', () => {
  const q = replay({ 0: tap, 15: tap, 16: { skill: 38 } }, {}, 0);
  assert.deepEqual(q.hit, [4, 26]); assert.ok(!q.cast && q.short);
  const ready = replay({ 0: tap, 2: { skill: 16 } }, {}, needOf(16, 0) - .5); // the cut under way fills it
  assert.equal(ready.cast.length, 1); assert.ok(ready.spell[0] >= 4 && ready.spell[0] <= 9, ready.spell[0]);
});
