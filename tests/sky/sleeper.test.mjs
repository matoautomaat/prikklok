// The Hollow Emperor wakes only when the other four have bowed. Your sword is lit before it: a blow at it gets an answer, never silence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/peak.js';
import { createLair } from '../../web/sky/combat/lair.js';

const C = makeCourse({ level: 2 }), L = { body: () => ({}), bowed: () => false, heard: () => true, awake: () => true, notice() {}, calm() {} };
const make = (id, why, far = 5) => { const g = C.guards.find(g => g.id === id), p = {}; const l = createLair({ C, p, land: () => L, tickets: { why: () => why, get: () => null, want() {} }, hero: () => ({ level: 50 }), sees: () => true, reach: () => 2.75, clock: () => 0 }); const at = l.all.find(q => q.id === id).at; Object.assign(p, { x: at.x, y: at.y, z: at.z + far }); return l; };
test('it is found as a sleeper only while it sleeps and only within reach', () => {
  assert.equal(make('holle', 'asleep').sleeper()?.g.id, 'holle'); assert.equal(make('holle', 'asleep', 14).sleeper(), null); assert.equal(make('holle', '').sleeper(), null);
  assert.equal(make('nian', 'asleep').sleeper(), null, 'the words are about the other four');
});
test('the blow says it, in both languages', () => {
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  assert.match(read('combat/integration.js'), /lair\?\.sleeper\(\)\) \{ air\(\); refused\(\{ code: 'asleep' \}\); return; \}/); assert.match(read('main.js'), /asleep: 'say\.sleeps'/); assert.match(read('texts.js'), /'say\.sleeps': \['[^']+', '[^']+'\]/);
});
