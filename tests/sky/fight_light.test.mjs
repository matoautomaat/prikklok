// A fight stays light on a phone: the grass goes in a few strokes, nothing is written again when the view stands still, and what a longer row leaves
// behind is given back. node --test tests/sky/fight_light.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { Meadow } from '../../web/sky/herd.js';

const text = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
const shape = { position: new THREE.BufferAttribute(new Float32Array(27), 3), index: new THREE.BufferAttribute(new Uint16Array(24), 1) }, cuts = [0, 12, 12, 9, 21, 3];
const square = (id, n, x, light = 1) => ({ id, n, count: n, on: true, light, d: Math.abs(x), ball: [x, 0, 0, 3], A: new Float32Array(n * 4).fill(id), B: new Uint8Array(n * 4).fill(id), D: new Int8Array(n * 4).fill(id) });
const right = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), ...Array(5).fill(new THREE.Plane(new THREE.Vector3(0, 1, 0), 100))]; // sees everything with x > 0
const field = l => { const g = new THREE.Group(), M = new Meadow(g, 'grass', new THREE.MeshBasicMaterial(), shape, cuts); M.cells.push(...l); return { g, M, row: k => M.rows[k], on: () => g.children.filter(o => o.visible).length, ids: k => { const a = M.rows[k].g.attributes.aA.array, n = M.rows[k].g.instanceCount, s = {}; for (let i = 0; i < n; i++) s[a[i * 4]] = (s[a[i * 4]] || 0) + 1; return s; } }; };

test('thirty squares of grass are at most three drawings, with every blade in them', () => {
  const l = Array.from({ length: 30 }, (_, i) => square(i + 1, 10 + i, 5 + i, i % 3)), F = field(l); F.M.cull(right, false); assert.equal(F.g.children.length, 3); assert.equal(F.on(), 3);
  assert.equal(F.row(0).g.instanceCount + F.row(1).g.instanceCount + F.row(2).g.instanceCount, l.reduce((n, c) => n + c.count, 0)); for (const c of l) assert.equal(F.ids(c.light)[c.id], c.count); assert.deepEqual(F.M.rows.map(r => [r.g.drawRange.start, r.g.drawRange.count]), [[0, 12], [12, 9], [21, 3]]);
});
test('only what you see, thinned out as far as it says, the nearest first', () => {
  const far = square(3, 40, 60), F = field([far, square(1, 8, 4), square(2, 8, -30)]); far.count = 11; F.M.cull(right, false); assert.deepEqual(F.ids(1), { 1: 8, 3: 11 }); assert.equal(F.row(1).g.attributes.aA.array[0], 1); assert.equal(F.on(), 1);
  F.M.cull(right, true); assert.deepEqual(F.ids(1), { 1: 8, 2: 8, 3: 11 }); for (const c of F.M.cells) c.on = false; F.M.cull(right, true); assert.equal(F.on(), 0);
});
test('the same view: nothing goes to the card again', () => {
  const F = field([square(1, 8, 4), square(2, 8, 9)]); F.M.cull(right, false); const a = F.row(1).g.attributes.aA, v = a.version; for (let i = 0; i < 5; i++) F.M.cull(right, false); assert.equal(a.version, v); F.M.cells[1].count = 4; F.M.cull(right, false); assert.ok(a.version > v); assert.equal(a.updateRanges.length, 1); assert.equal(a.updateRanges[0].count, 12 * 4);
});
test('a longer row gives the short one back, and in the end everything goes', () => {
  const F = field([square(1, 900, 4), square(2, 900, 9)]), g = F.row(1).g; let gone = 0; g.addEventListener('dispose', () => gone++); F.M.cells[1].on = false; F.M.cull(right, false); assert.equal(gone, 0); F.M.cells[1].on = true; F.M.cull(right, false); assert.equal(gone, 1); assert.deepEqual(F.ids(1), { 1: 900, 2: 900 });
  for (let i = 0; i < 20; i++) { F.M.cells[1].on = i % 2 > 0; F.M.cull(right, false); } assert.equal(gone, 1, 'the room stays'); F.M.dispose(); assert.equal(gone, 2);
});
test('in a fight what lies far off is lighter, and only then', () => {
  const w = text('world.js'), n = text('nature.js'), b = text('echo/beasts.js'); assert.match(w, /o\.userData\.line && name !== 'high' && d - r > 9/); assert.match(n, /1\.16 - 0\.30 \* fight/); assert.match(b, /look\.fighting \? i < 1 \? 1 : 2\.2 : i < 5/); assert.match(text('look.js'), /get fighting\(\)/);
});
test('a thing without bones is prepared with borrowed ones, and what comes in a fight comes one in a picture', () => {
  const l = text('look.js'), t = l.slice(l.indexOf('function taste('), l.indexOf('async function compile()')); // without bones three broke off half way, unseen, and from then on made every shadow program anew
  assert.ok(t.indexOf('o.skeleton = lent') > 0 && t.indexOf('o.skeleton = lent') < t.indexOf('renderer.render('), 'before it is drawn'); assert.match(t, /finally \{[^]*if \(bare\) o\.skeleton = undefined/);
  assert.match(l, /const drawn = quiet \|\| performance\.now\(\) - opened > 15000 \? taste\(q\.o, true\)/); assert.match(l, /if \(waits\.length && !drawn\) ready_\(\)/); assert.match(l, /checkShaderErrors = \/\^\(localhost/);
});
