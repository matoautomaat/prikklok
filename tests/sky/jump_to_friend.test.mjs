// WOLKENTUIN: "Go there" to a friend who fights (echo/online.js, main.js: hop): you land on his free side, he is there when the cloud goes, and a friend
// whose own head is still under way takes nobody else down with him.   node --test tests/sky/jump_to_friend.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beside, foesOf, there } from '../../web/sky/echo/online.js';
import { createWear } from '../../web/sky/wear.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ground = () => 0, code = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('you never land in an animal he fights: on his other side, and you look at him and at it', () => {
  for (let k = 0; k < 24; k++) for (const d of [.9, 1.6, 2.4]) {
    const o = { x: -5, y: 0, z: -55, yaw: k * Math.PI / 12 }, foe = { x: o.x + Math.sin(o.yaw) * d, z: o.z + Math.cos(o.yaw) * d }, q = beside(o, ground, [foe]);
    assert.ok(Math.abs(flat(q, o) - 1.6) < 1e-6); assert.ok(flat(q, foe) >= d + 1.5, `${flat(q, foe)} from the animal`);
    assert.ok(Math.sin(q.yaw) * (foe.x - q.x) + Math.cos(q.yaw) * (foe.z - q.z) > 0, 'the animal is before you');
  }
});
test('more animals, and a wall on the free side: the clearest place there is, always with a floor', () => {
  const o = { x: 0, y: 0, z: 0, yaw: 0 }, two = [{ x: 0, z: 1.6 }, { x: 0, z: -2 }], q = beside(o, ground, two); assert.ok(Math.min(...two.map(f => flat(q, f))) > 2);
  const wall = beside(o, (x, z) => (z < -.5 ? -1e9 : 0), [{ x: 0, z: 1.6 }]); assert.ok(wall.z >= -.5 && flat(wall, { x: 0, z: 1.6 }) > 2, 'not through the wall, and still not in the animal');
  assert.deepEqual(beside(o, () => -1e9, two), { x: 0, y: 0, z: 0, yaw: 0 }); assert.deepEqual(beside(o, ground), beside(o, ground, []), 'nobody fights: as it was');
});
test('which animals: only his, only the living ones; and he counts as there when his figure is seen', () => {
  const E = { x: 1, y: 0, z: 2 }, S = (id, o = {}) => ({ P: { id }, over: '', L: [{ seen: true, E }, { seen: true, dead: true, E }, { seen: false, E }], ...o }), F = { foes: { all: new Map([['a', S('an')], ['b', S('cy')], ['c', S('an', { over: 'win' })]]) }, figs: new Map() };
  assert.deepEqual(foesOf(F, 'an'), [E]); assert.deepEqual(foesOf(null, 'an'), []); assert.deepEqual(foesOf(F, 'bo'), []);
  assert.equal(there(F, 'an'), true, 'gone meanwhile: nothing to wait for'); F.figs.set('an', {}); assert.equal(there(F, 'an'), false); F.figs.set('an', { c: {}, seen: false }); assert.equal(there(F, 'an'), false); F.figs.set('an', { c: {}, seen: true }); assert.equal(there(F, 'an'), true);
});
test('a figure whose own head is still under way has no look yet: his clothes wait, they do not fail', () => {
  const W = createWear({ toon: () => ({}) }, { info: {}, geo: {} }), hair = () => ({ geometry: null, userData: {}, traverse() {} }), c = { look: null, who: 'lan', model: {}, bones: {}, hair: hair(), away: hair() };
  assert.doesNotThrow(() => { for (let i = 0; i < 9; i++) W.move(c, .016, i, { vx: 0, vz: 0, vy: 0 }); }); assert.doesNotThrow(() => W.helmet(c, g => g)); assert.doesNotThrow(() => W.helmet(c, null));
});
test('the cloud waits for the friend, never for ever; the first hint stands over the button', () => {
  assert.match(code('main.js'), /performance\.now\(\) \+ 2500;[^\n]*q\.ready && performance\.now\(\) < end && !q\.ready\(\)/); assert.match(code('combat/diamond.css'), /\.sky\.has-act:not\(\.rt-live\) \.rt-hint \{ bottom:calc\(var\(--rk\) \+ 80px\)/);
});
