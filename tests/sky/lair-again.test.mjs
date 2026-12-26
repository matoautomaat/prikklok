// The giants outside on the mountain (the empress, Warlord Ashyoke) begin by themselves when you come close, also after you have beaten them once; the five inside bow and stay in peace.
// The real guards of the land, a land that says "beaten" for everybody. That a hand must have been on the game in the last 4 s stands in combat/integration.js (AWAY) and is not tried here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js';
import { createLair, AGAIN, FAR_TOO_STRONG } from '../../web/sky/combat/lair.js';

const C = makeCourse(), at = (id, away) => { const g = C.guards.find(q => q.id === id), d = Math.hypot(g.stand.x - g.x, g.stand.z - g.z); return { x: g.x + (g.stand.x - g.x) * away / d, y: g.stand.y, z: g.z + (g.stand.z - g.z) * away / d }; };
function make(id, away, { bowed, level = 60 }) {
  const p = at(id, away), L = { body: () => ({}), bowed: () => bowed, heard: () => true, awake: () => true, notice() {}, calm() {} };
  const lair = createLair({ C, p, land: () => L, tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level }), sees: () => true, reach: () => 2.75, clock: () => 0 });
  return { lair, p, run: t => { let r = null; for (let i = 0; i < t * 60 && !r; i++) r = lair.update(1 / 60, true); return r; } };
}
for (const id of ['ashyoke', 'empress']) test(id + ': begins by itself close by, before and after you have beaten it', () => {
  for (const bowed of [false, true]) for (const away of [3, 5, 8]) assert.equal(make(id, away, { bowed }).run(3)?.g.id, id, `${away} m, beaten: ${bowed}`);
  assert.equal(make(id, 9.5, { bowed: true }).run(3), null, 'not from further away');
});
test('just beaten it leaves you alone for ' + AGAIN + ' seconds, and then it begins again', () => { const q = make('ashyoke', 5, { bowed: true }); q.lair.won('ashyoke'); assert.equal(q.run(AGAIN - 5), null); assert.equal(q.run(10)?.g.id, 'ashyoke'); });
test('one that is far too strong for you leaves the first blow to you', () => { const g = C.guards.find(q => q.id === 'ashyoke'); assert.equal(make('ashyoke', 5, { bowed: false, level: g.team[0][1] - FAR_TOO_STRONG - 1 }).run(3), null); });
test('one of the five that has bowed stays in peace', () => { assert.equal(make('nian', 5, { bowed: true }).run(3), null); assert.equal(make('nian', 5, { bowed: false }).run(3)?.g.id, 'nian'); });
