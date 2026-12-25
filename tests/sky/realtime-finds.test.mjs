// What a win gives lies on the ground: when, how high its light, which shape and sound, where, and the short list in the bag.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createDrop, TIER, STAY, THING } from '../../web/sky/combat/view_drop.js';
import { FIND } from '../../web/sky/combat/sound_find.js';
import { places, flat } from '../../web/sky/combat/find_spot.js';
import { keepFinds, recentFinds, KEEP } from '../../web/sky/combat/recent.js';
import { ITEMS } from '../../web/sky/echo/rules/hero.js';

function stage() {
  const scene = new T.Scene(), cues = []; let strokes = [], loops = 0;
  const ink = { stroke: (a, b, w, col) => strokes.push({ a: a.clone(), b: b.clone(), col }), loop: () => loops++, burst() {}, speck() {} };
  const D = createDrop(scene, { cue: e => cues.push(e) });
  let t = 0; const run = (to, o) => { while (t < to - 1e-9) { strokes = []; loops = 0; D.draw(1 / 60, ink, o); t += 1 / 60; } return { up: Math.max(0, ...strokes.map(s => s.b.y - s.a.y)), flat: strokes.filter(s => Math.abs(s.b.y - s.a.y) < .01).length, loops, things: scene.children.length }; };
  return { D, cues, run, scene, get t() { return t; } };
}
for (const [id, h] of [['bow2', .8], ['bow3', 1.4], ['bow4', 2.1]]) test(`${id}: lands first, then ${h} m of light, then only its mark, gone after ${STAY} s`, () => {
  const s = stage(); s.D.show(0, 0, 0, ITEMS[id]);
  let q = s.run(.15); assert.equal(q.up, 0); assert.equal(s.cues.length, 0); assert.equal(q.things, 1);
  q = s.run(.5); assert.ok(q.up > 0 && q.up < h); assert.equal(s.cues.length, 1); assert.equal(s.cues[0].tier, ITEMS[id].rarity);
  q = s.run(.95); assert.ok(Math.abs(q.up - h) < 1e-6); assert.ok(q.flat > 0);
  q = s.run(THING + 2); assert.equal(q.things, 0); assert.equal(q.up, 0); assert.ok(q.flat > 0); assert.ok(s.D.active);
  s.run(STAY + .1); assert.ok(!s.D.active); assert.equal(s.cues.length, 1);
});
test('every tier from rare up has its own shape, so colour and sound are not needed', () => {
  const l = TIER.slice(2).map(q => q.n + ':' + q.step); assert.equal(new Set(l).size, l.length);
  assert.equal(FIND[2].filter(n => n[4] !== 'sine').length, 1); assert.ok(FIND[3].some(n => n[5] > 0 && n[0] > FIND[3][0][0])); assert.ok(Math.max(...FIND[4].map(n => n[2])) > 1.5);
});
test('a plain thing and a double are quiet: no light, no sound, soon gone', () => {
  for (const [id, o] of [['bow0', {}], ['bow1', {}], ['bow4', { double: true }]]) { const s = stage(); s.D.show(0, 0, 0, ITEMS[id], o); assert.equal(s.run(1).up, 0); assert.equal(s.cues.length, 0); s.run(THING + .1); assert.ok(!s.D.active); }
});
test('two at the same moment: the best sounds first, the other a little later', () => {
  const s = stage(); s.D.show(0, 0, 0, ITEMS.bow2); s.run(.1); s.D.show(1, 0, 0, ITEMS.ring2); s.D.show(2, 0, 0, ITEMS.bow4);
  s.run(.3); const first = s.cues.length; s.run(1.2); assert.equal(first, 1); assert.deepEqual(s.cues.map(c => c.tier), [4, 2, 2]);
});
test('in the next fight no light stands in the picture', () => { const s = stage(); s.D.show(0, 0, 0, ITEMS.bow4); const q = s.run(1, { calm: true }); assert.equal(q.up, 0); assert.ok(q.flat > 0); s.D.clear(); assert.equal(s.scene.children.length, 0); });
test('it lies on flat ground you can see: never over an edge, on a wall or in each other', () => {
  const edge = (x, z) => x > 1 ? -Infinity : 0, p = { x: -3, y: 0, z: 0 }, e = { x: .8, y: 0, z: 0 };
  const l = places({ floor: edge, p, e, n: 3 }); assert.equal(l.length, 3);
  for (const q of l) assert.ok(q.x + .4 <= 1.03 && q.y === 0);
  for (const a of l) for (const b of l) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .8);
  assert.equal(flat((x) => x * 2, 0, 0, 0), null); assert.equal(flat(() => NaN, 0, 0, 0), null);
  const far = places({ floor: (x, z) => Math.hypot(x, z) < 3 ? 0 : -1e9, p: { x: 0, y: 0, z: 0 }, e: { x: 20, y: 0, z: 0 }, n: 1 }); assert.ok(Math.hypot(far[0].x, far[0].z) < 2, 'beside you instead');
  assert.deepEqual(places({ floor: () => -Infinity, p, e, n: 1 }), []);
});
test('the short list: newest first, a retry once, never more than six, rubbish thrown away', () => {
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  keepFinds('a', { hunt: 'h1', gained: [{ id: 'bow2', dust: 0 }] }, store); keepFinds('a', { hunt: 'h2', gained: [{ id: 'bow3', dust: 4 }] }, store); keepFinds('a', { hunt: 'h2', gained: [{ id: 'bow3', dust: 4 }] }, store);
  assert.deepEqual(recentFinds('a', store).map(q => [q.id, q.dust]), [['bow3', 4], ['bow2', 0]]); assert.deepEqual(recentFinds('b', store), []);
  for (let i = 0; i < 9; i++) keepFinds('a', { hunt: 'x' + i, gained: [{ id: 'ring1', dust: 0 }] }, store); assert.equal(recentFinds('a', store).length, KEEP);
  m.set('sky.finds.a', '[{"id":"constructor"},5,null]'); assert.deepEqual(recentFinds('a', store), []); m.set('sky.finds.a', '{'); assert.ok(Array.isArray(recentFinds('a', store)));
});
