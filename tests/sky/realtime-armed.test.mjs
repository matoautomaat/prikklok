// The weapon has a button only with something to fight around you (combat/armed.js), so whoever explores sees none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createArmed, SEE, LOSE, HIGH, aloft, wants } from '../../web/sky/combat/armed.js';
import { friendly } from '../../web/sky/echo/button.js';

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
  assert.equal(createArmed({ p, list: () => [{ b: null }], free: o => !!o.b }).look(), false, 'one that is not drawn yet has no place');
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
test('a giant that wants to fight you counts too: Carry, Talk and Pet wait; one that has bowed, or far too strong, lets them be', () => {
  let g = { d: 11, hot: true }; const A = createArmed({ p: { x: 0, y: 0, z: 0 }, giant: () => g }); A.look(); assert.equal(A.foe, true); g.d = 14.9; A.look(); assert.equal(A.foe, true, 'it does not blink on the border'); g.d = 15.1; A.look(); assert.equal(A.foe, false);
  g = { d: 8, tame: true, hot: false }; A.look(); assert.equal(A.on, true); assert.equal(A.foe, false); g = null; A.look(); assert.equal(A.foe, false);
  assert.match(readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /tame: lair\.bowed\(n\.g\), hot: lair\.mood\(n\.g\.id\) === 'red'/);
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
test('over the lava the jump stays: who stands on a yard counts only while you are on it, and not at its rim', () => {
  const yard = { x: 0, y: 0, z: 0, half: 5 }, p = { x: 9, y: 0, z: 0 }, foe = animal(2, 0), a = createArmed({ p, list: () => [foe], grounds: [yard] });
  assert.equal(a.look(), false, 'you only pass by'); assert.equal(a.away, true); p.x = 4; assert.equal(a.look(), false, 'at the rim you jump'); p.x = 1; assert.equal(a.look(), true); assert.equal(a.away, false);
  p.x = 3.8; assert.equal(a.look(), true, 'it does not blink'); p.x = 4.5; assert.equal(a.look(), false); p.x = 0; p.y = 6; assert.equal(a.look(), false, 'over it, on another floor');
  p.y = 0; p.x = 20; assert.equal(createArmed({ p, list: () => [animal(18, 0)], grounds: [yard] }).look(), true, 'on a meadow nothing changes');
  const lord = createArmed({ p, giant: () => ({ d: 10, g: { at: { x: 0, y: 0, z: 0 } } }), grounds: [{ ...yard, half: 12 }] }); p.x = 14; assert.equal(lord.look(), false); p.x = 8; assert.equal(lord.look(), true);
  const mate = createArmed({ p, giant: () => ({ S: {}, q: { E: { x: 2, y: 0, z: 0 } }, d: 6 }), grounds: [yard] }); assert.equal(mate.look(), false, 'a friend fights there'); p.x = 2; assert.equal(mate.look(), true);
});
test('in the air the big button stays what it was: a second press is your wings, not a blow; the weapon comes when you land', () => {
  assert.equal(aloft({ ground: null }, false), true); assert.equal(aloft({ ground: null }, true), false, 'it was the weapon already: it stays'); assert.equal(aloft({ ground: {} }, false), false); assert.equal(aloft({ ground: null, rail: true }, false), false);
});
test('a companion never takes the button of the weapon while an animal around you wants to fight; a calm one does not chase them away', () => {
  const p = { x: 0, y: 0, z: 0 }, calm = animal(0, 3, { mood: 'yellow' }), red = animal(0, SEE + 3, { mood: 'red' }), all = [calm, red], A = createArmed({ p, list: () => all, free: o => !o.gone, hot: o => wants(o, o.mood) });
  A.look(); assert.equal(A.on, true); assert.equal(A.foe, false, 'a calm one beside you, the red one still far');
  red.b.z = SEE - 1; A.look(); assert.equal(A.foe, true, 'also when a calm one stands nearer');
  red.b.z = LOSE - .5; A.look(); assert.equal(A.foe, true, 'it does not blink on the border'); red.b.z = LOSE + .5; A.look(); assert.equal(A.foe, false);
  red.b.z = 2; A.look(); red.gone = true; A.look(); assert.equal(A.foe, false, 'down: her word and the key are there again'); assert.equal(A.on, true);
});
test('who wants to fight: a red one, one that comes, one that has just been warned; not one on its way home', () => {
  assert.equal(wants({}, 'red'), true); assert.equal(wants({}, 'yellow'), false);
  assert.equal(wants({ anger: { k: 'see' } }, 'yellow'), true); assert.equal(wants({ anger: { k: 'come' } }, 'yellow'), true); assert.equal(wants({ anger: { k: 'home' } }, 'yellow'), false); assert.equal(wants({ anger: { k: 'home' } }, 'red'), false);
  assert.equal(wants({ alarm: { till: 4 } }, 'yellow'), true); assert.equal(wants({ alarm: { at: 4 } }, 'yellow'), false);
});
test('only the words and hands of a companion wait; what you can do in the place itself stays', () => {
  for (const k of ['carry.apple', 'tales.apple.talk', 'guest.ice', 'snow.talk_e', 'pet.7', 'wild.7pet', 'home.7pet', 'home.7feed']) assert.equal(friendly(k), true, k);
  for (const k of ['carry.down', 'snow.open', 'snow.key', 'snow.tea', 'home.camp', 'chest.3', 'travel.boat', 'temple.1', 'resto.door', 'village.shop']) assert.equal(friendly(k), false, k);
  for (const k of ['pack.nian', 'along.sk_falls1.0.1.7']) assert.equal(friendly(k), false, 'helping a friend never waits: ' + k);
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  assert.match(read('combat/integration.js'), /contains\('has-act'\) && !armed\.big && !armed\.foe/); assert.match(read('main.js'), /parts\.combat\?\.waits\(key\)/);
});
