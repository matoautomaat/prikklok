// Fights inside the haunted house: the picture and who may strike. The real rooms, walking, rules and lens, played by a program (tests/sky/tools/house.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { house, total, SCREENS, KINDS, ROOMS } from './tools/house.mjs';
import { createRoom, aim, see, ROOMY } from '../../web/sky/combat/room_lens.js';
import { steady } from '../../web/sky/combat/rt_sight.js';
import { makeCourse } from '../../web/sky/places/haunt.js';

const fight = await house();
for (const [name, aspect] of Object.entries(SCREENS)) test('a phone held ' + name + ': you and the one you fight stay in the picture, two strike at most, and red ones begin where you see them', () => {
  const l = []; for (const room of ROOMS) for (const size of [2, 3]) for (let i = 1; i <= 2; i++) { const q = fight(room, aspect, { seed: i * 17 + size, size, species: KINDS[i], most: 30 }); if (q) l.push(q); }
  const t = total(l); assert.ok(l.length >= 30, 'fights: ' + l.length); assert.ok(t.both >= 95, 'both in the picture: ' + t.both + ' %'); assert.ok(t.most <= 2, 'at once: ' + t.most);
  assert.ok(t.red > 60, 'there are still red ones: ' + t.red); assert.ok(t.redOut <= t.red * .015, 'red ones from outside: ' + t.redOut + ' of ' + t.red);
});
test('the look goes to the middle between you two, and you never leave the picture yourself', () => {
  const me = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 3.6, z: -3 };
  for (const aspect of Object.values(SCREENS)) for (let a = -3; a <= 3; a += .25) { const foe = { x: Math.sin(a) * 2.2, y: 0, z: Math.cos(a) * 2.2, species: 'vonkel' }, l = aim(eye, me, [foe], 80, aspect), p = see(eye, l, 0, 1, 0, 80, aspect); assert.ok(Math.abs(p.x) < .95 && Math.abs(p.y) < .95, aspect + ' ' + a + ' ' + JSON.stringify(p)); }
});
test('it knows how much room there is behind you: little with your back to a wall, more the other way', () => {
  const C = makeCourse(), H = C.homes.find(h => h.id === 'hn_vault'), R = createRoom({ C }), out = {}; let least = 9, most = 0;
  R.feel({ x: H.x, y: H.y, z: H.z }, ROOMY.tall); for (let a = 0; a < 6.28; a += .1) { const b = R.back(a, out).back; assert.ok(b >= 0 && b <= ROOMY.tall + 1e-6 && out.rise > .5); least = Math.min(least, b); most = Math.max(most, b); } assert.ok(least < most - .5, least + ' ' + most);
});
test('outside the house nothing waits for the lens', () => { assert.equal(steady({ inside: false }, {}), true); });
