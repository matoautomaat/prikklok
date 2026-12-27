// The weapon has a button only with something to fight around you (combat/armed.js), so whoever explores sees none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createArmed, SEE, LOSE, HIGH, aloft } from '../../web/sky/combat/armed.js';

const animal = (x, z, more = {}) => ({ b: { x, y: 0, z }, ...more });

test('no button while you explore; it comes with an animal around you, in front or behind, and goes when you walk on', () => {
  const p = { x: 0, y: 0, z: 0 }, all = [animal(0, SEE + 1)], a = createArmed({ p, list: () => all });
  assert.equal(a.look(), false); assert.equal(a.on, false);
  p.z = 2; assert.equal(a.look(), true);
  p.z = 2 * SEE + 2; assert.equal(a.look(), true, 'behind you counts too');
  p.z = SEE + 1 + LOSE + .1; assert.equal(a.look(), false);
});
test('it does not blink on the border', () => {
  const p = { x: 0, y: 0, z: 0 }, all = [animal(0, SEE)], a = createArmed({ p, list: () => all }); let turns = 0, was = false;
  for (let i = 0; i < 200; i++) { p.z = Math.sin(i / 3); const now = a.look(); if (now !== was) turns++; was = now; }
  assert.equal(turns, 1);
});
test('an animal that cannot be fought, or far above you, brings no button', () => {
  const p = { x: 0, y: 0, z: 0 };
  assert.equal(createArmed({ p, list: () => [animal(1, 1, { gift: true })], free: o => !o.gift }).look(), false);
  assert.equal(createArmed({ p, list: () => [{ b: { x: 1, y: HIGH + 1, z: 1 } }] }).look(), false);
  assert.equal(createArmed({ p, list: () => [{ b: { x: 1, y: HIGH + 1, base: 1, z: 1 } }] }).look(), true, 'who flies counts from the ground below it');
});
test('the straw man and a giant bring it too', () => {
  const p = { x: 0, y: 0, z: 0 };
  assert.equal(createArmed({ p, straw: d => d >= 6 ? {} : null }).look(), true);
  assert.equal(createArmed({ p, straw: d => d >= 6.5 ? {} : null }).look(), false);
  assert.equal(createArmed({ p, giant: () => ({ d: 11.9 }) }).look(), true);
  assert.equal(createArmed({ p, giant: () => ({ d: 12.1 }) }).look(), false);
});
test('before a giant the weapon keeps its button, also with your pet beside you', () => {
  let g = { d: 8 }; const A = createArmed({ p: { x: 0, y: 0, z: 0 }, giant: () => g });
  A.look(); assert.equal(A.big, true); g = { d: 8, tame: true }; assert.equal(A.look(), true); assert.equal(A.big, false, 'one that has bowed: petting it goes first'); g = null; A.look(); assert.equal(A.big, false);
  assert.equal((() => { const B = createArmed({ p: { x: 0, y: 0, z: 0 }, list: () => [{ b: { x: 1, y: 0, z: 1 } }] }); B.look(); return B.big; })(), false, 'an animal is no giant: there something friendly still goes first');
  assert.match(readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /contains\('has-act'\) && !armed\.big/);
});
test('the game asks it, and the key still works everywhere', () => {
  const code = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8');
  assert.match(code, /armed\.look\(\)/); assert.match(code, /hud\.explore\([^;]*!\(armed\.on \|\| cursor \|\| near\)/);
  const start = code.slice(code.indexOf('  function start() {'), code.indexOf('  function surprise(')); assert.doesNotMatch(start, /armed/);
});
test('in the air the big button stays what it was: a second press is your wings, not a blow; the weapon comes when you land', () => {
  assert.equal(aloft({ ground: null }, false), true); assert.equal(aloft({ ground: null }, true), false, 'it was the weapon already: it stays'); assert.equal(aloft({ ground: {} }, false), false); assert.equal(aloft({ ground: null, rail: true }, false), false);
});
