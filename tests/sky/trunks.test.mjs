// A tree right before the lens goes as a whole, softly, and comes back (web/sky/echo/trunks.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTrunks, treesOf, before, RULE } from '../../web/sky/echo/trunks.js';
import * as haunt from '../../web/sky/places/haunt.js';
import * as isles from '../../web/sky/places/isles.js';
import * as fair from '../../web/sky/places/fair.js';

const vec = () => ({ x: 0, y: 0, z: 1, w: 0, set(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }), make = () => { const u = { value: Array.from({ length: 4 }, vec) }; return { u, T: createTrunks(u) }; };
const left = (u, x, z) => { const v = u.value.find(v => v.w && Math.abs(v.x - x) + Math.abs(v.y - z) < .05); return v ? v.z : 1; }, DT = 1 / 60;

test('the trees of the haunted land, of home and of the fair are all known, each once', () => {
  const h = treesOf(haunt.makeCourse()); for (const [, x, z] of haunt.GROVE) assert.equal(h.filter(t => Math.abs(t.x - x) + Math.abs(t.z - z) < .1).length, 1, x + ',' + z);
  for (const C of [isles.makeCourse(), fair.makeCourse()]) { const l = treesOf(C), d = C.decor.filter(q => /^(tree_|elder_|bamboo)/.test(q.name)); assert.ok(d.length > 10); for (const q of d) assert.equal(l.filter(t => t.x === q.x && t.z === q.z).length, 1, q.name); }
  assert.deepEqual(treesOf(null), []);
});
test('at (-10, 9) in the haunted land the tree goes within a fifth of a second and no other tree does', () => {
  const { u, T } = make(), C = haunt.makeCourse(); T.plant(C); const me = { x: -10, y: 0, z: 9 }, e = { x: -10, y: 3.48, z: 16.59 }, seen = [];
  for (let i = 0; i < 12; i++) { T.update(DT, e, me); seen.push(left(u, -8.5, 13)); } assert.ok(seen[0] > .8 && seen[0] < 1, 'softly'); for (let i = 1; i < seen.length; i++) assert.ok(seen[i] <= seen[i - 1]); assert.equal(seen.at(-1), 0); assert.equal(T.gone, 1);
  T.plant(null); assert.equal(T.gone, 0); assert.ok(u.value.every(v => v.w === 0 && v.z === 1));
});
test('walking past, in every direction and with a hand that shakes: gone once, back once, never a flicker', () => {
  const C = { decor: [{ name: 'tree_round', x: 0, y: 0, z: 0, s: 1.5 }], solids: [] };
  for (let a = 0; a < 6.28; a += .39) for (const off of [-3, -2.2, -1.9, -1, 0, .7, 1.9, 2.4, 3]) { const { u, T } = make(); T.plant(C); let was = 1, dir = 0, turns = 0;
    for (let i = 0; i < 900; i++) { const s = 14 - i * .03, sh = .12 * Math.sin(i * 2.1), at = (d, o) => ({ x: Math.sin(a) * d + Math.cos(a) * (o + off), z: Math.cos(a) * d - Math.sin(a) * (o + off) }), me = { ...at(s - 7.5, 0), y: 0 }, e = { ...at(s + sh, sh), y: 3 }; T.update(DT, e, me); const k = left(u, 0, 0), d = Math.sign(k - was); if (d && d !== dir) { turns++; dir = d; } assert.ok(Math.abs(k - was) < .2, 'never a jump'); was = k; }
    assert.ok(turns <= 2, `${a} ${off}: ${turns}`); assert.equal(was, 1, 'back'); assert.equal(T.gone, 0); }
});
test('it stays when it is beside you, past you, behind the lens, far off or on another floor', () => {
  const me = { x: 0, y: 0, z: 0 }, e = { x: 0, y: 3, z: 7.5 }, t = (x, z, y = 0) => ({ x, z, y, r: .45 }); assert.ok(before(t(0, 4), e, me)); assert.ok(before(t(1.5, 5), e, me));
  for (const [q, why] of [[t(4, 5), 'beside'], [t(0, 1), 'near you, not near the lens'], [t(0, -2), 'past you'], [t(0, 9), 'behind the lens'], [t(0, 4, 12), 'another floor']]) assert.ok(!before(q, e, me), why);
  assert.ok(RULE.far > RULE.near && RULE.wide > RULE.side); assert.ok(!before(t(0, 4), { x: 0, y: 9, z: .1 }, me), 'a lens right above you');
});
test('when you are not playing (a film, the picture book) every tree is there', () => {
  const { T } = make(); T.plant({ decor: [{ name: 'tree_round', x: 0, y: 0, z: 0, s: 1 }], solids: [] }); const e = { x: 0, y: 3, z: 3 }, me = { x: 0, y: 0, z: -4 }; for (let i = 0; i < 30; i++) T.update(DT, e, me, false); assert.equal(T.gone, 0); for (let i = 0; i < 30; i++) T.update(DT, e, me); assert.equal(T.gone, 1); for (let i = 0; i < 40; i++) T.update(DT, e, me, false); assert.equal(T.gone, 0);
});
test('world.js: the trees are planted and lifted with the land, asked every picture, and it costs no drawing', () => {
  const s = fs.readFileSync(new URL('../../web/sky/world.js', import.meta.url), 'utf8'); for (const q of ['trunks?.plant(C)', 'trunks?.plant(null)', 'm.createTrunks(trunk)).plant(C)', 'trunks?.update(dt, e, now, playing)', 's.uniforms.uTrunk = trunk', '+ WHOLE(s.vertexShader) +', 'batching_vertex|batchingMatrix', '+ GONE +']) assert.equal(s.split(q).length, 2, q);
  assert.doesNotMatch(fs.readFileSync(new URL('../../web/sky/echo/trunks.js', import.meta.url), 'utf8'), /new THREE|Mesh|import /);
});
