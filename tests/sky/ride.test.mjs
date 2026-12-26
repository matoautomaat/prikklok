// Riding: who may carry you, how the pack lends its animal, and that it sets you down by itself. node --test tests/sky/ride.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RIDES, rideOf } from '../../web/sky/echo/rules/grow.js';
import { seatOf } from '../../web/sky/echo/ride_seat.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';

test('only a grown, big animal with a broad back carries you, faster than your own feet', () => {
  assert.ok(Object.keys(RIDES).length >= 5);
  for (const [id, r] of Object.entries(RIDES)) {
    const k = BY_ID[id]; assert.ok(k, id); assert.equal(k.rig, 'quad', id + ' stands on four feet'); assert.ok(k.stages[1].size >= 0.95, id + ' is big enough'); assert.ok(r.speed >= 1.15 && r.speed <= 1.3, id + ': a little faster than your own run, no more'); assert.ok(seatOf(id), id + ' has a seat');
    assert.equal(rideOf({ species: id, stage: 0 }), null, id + ' is too young'); assert.equal(rideOf({ species: id, stage: 1 }), r);
  }
  assert.ok(RIDES.tingel.speed > RIDES.geodor.speed && RIDES.geodor.speed >= RIDES.snippo.speed && RIDES.snippo.speed > RIDES.mosso.speed && RIDES.mosso.speed > RIDES.dakko.speed, 'the deer is still the fastest, the armoured one the slowest');
  assert.ok(seatOf('mosso').z < -0.2, 'behind the little tree on its back, or the tree hides you from the lens');
  for (const id of ['bambas', 'trommo', 'vonkel', 'constructor', undefined]) assert.equal(rideOf({ species: id, stage: 1 }), null); assert.equal(rideOf(null), null);
});
test('no fight from its back: a fight, a hunt and the arms all look at it first', () => {
  const s = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8');
  assert.match(s, /available: \(\) => play\(\) && !parts\.ride\?\.on/); assert.match(s, /function fought\(on\) \{[^}]*parts\.ride\?\.stop\(\)/); assert.match(s, /parts\.ride\?\.stop\(\); guard\('pack', o => o\.aside/);
});
