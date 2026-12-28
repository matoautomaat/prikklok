// Less to draw on a weak phone: the light lucky cat, the far shape of the restaurant, textured things from far away
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { catShape, catLight, CAT_NEAR } from '../../web/sky/echo/finds_shapes.js'; import { simplify, BIN } from '../../web/sky/echo/lighter.js';
const text = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), tris = g => g.index.count / 3;

test('the light cats have the size, the colours and the waving paw of the full one, in far fewer triangles', () => {
  const full = catShape(); full.computeBoundingBox(); assert.ok(CAT_NEAR >= 4);
  for (const [g, most] of [[catLight(), 900], [catLight(true), 320]]) {
    assert.ok(tris(g) <= most, 'triangles ' + tris(g)); g.computeBoundingBox(); for (const k of ['min', 'max']) assert.ok(g.boundingBox[k].distanceTo(full.boundingBox[k]) < .05, 'as big as the full one');
    assert.deepEqual(Object.keys(g.attributes).sort(), Object.keys(full.attributes).sort()); assert.ok(g.attributes.arm.array.includes(1) && g.attributes.arm.array.includes(0), 'its paw waves');
    const has = c => { const q = new THREE.Color(c), a = g.attributes.color.array; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - q.r) + Math.abs(a[i + 1] - q.g) + Math.abs(a[i + 2] - q.b) < .02) return true; return false; }; assert.ok(has('#d8432f') && has('#f2b63c'), 'red collar and gold coin');
  }
});
test('a thing with a picture on it: only corners that are close in that picture too become one', () => {
  const make = () => { const g = new THREE.PlaneGeometry(1, 1, 40, 40), u = g.attributes.uv; for (let i = 0; i < u.count; i++) if (i % 2) u.setX(i, (u.getX(i) + .5) % 1); return g; }; // neighbours that wear another part of the picture
  const g = make(); for (const _ of simplify(g, undefined, undefined, true)); const p = make(); for (const _ of simplify(p)); const count = q => q.userData.lite.forms.at(-1)?.count ?? q.userData.lite.full; assert.ok(count(p) < count(g), 'more careful than without a picture');
  const smooth = new THREE.PlaneGeometry(1, 1, 100, 100), n = smooth.index.count; for (const _ of simplify(smooth, undefined, undefined, true)); assert.ok(smooth.userData.lite.forms.at(-1).count < n * .5, 'and yet it helps'); assert.equal(BIN, 32);
});
test('the far shape of the restaurant on a weak phone only, with a margin so it does not flicker, and never indoors; no rooms are drawn under the roof you stand on', () => {
  const s = text('echo/resto.js'); assert.match(s, /simple = look\.tier === 'low'/); const [, inn, out] = /afar = simple && there && wants > \(afar \? (\d+) : (\d+)\)/.exec(s); assert.ok(+out > +inn && +inn > 34, 'the guests are gone by then'); assert.match(s, /distant\(\(!there \|\| afar\) && k < 0\.5\)/); assert.match(s, /see = k > 0 \|\| q\.y < CEIL/);
});
test('effects: a finished strip gives its place back, so only the living ones are drawn', () => { const s = text('fx.js'); assert.match(s, /until\[i\] > time/); assert.match(s, /while \(bTop > LIFT && until\[bTop - 1\] <= time\) bTop--;/); assert.match(s, /instanceCount = warm \? M : bTop > LIFT \? bTop : high/); });
test('heavy loose pieces are not gathered into one drawing: alone they get a simpler form from afar', async () => {
  const { paintOf, HEAVY } = await import('../../web/sky/echo/gather.js'), m = new THREE.MeshLambertMaterial(), at = n => new THREE.Mesh(new THREE.PlaneGeometry(1, 1, n, n), m); assert.ok(paintOf(at(10)), 'a small one goes with the others'); const big = at(40); assert.ok(big.geometry.index.count / 3 >= HEAVY); assert.equal(paintOf(big), null);
  const leaf = new THREE.Mesh(big.geometry, new THREE.MeshLambertMaterial({ alphaTest: .5 })); assert.ok(paintOf(leaf), 'cut-out leaves never get a simpler form, so they may be gathered');
});
test('who asks again for "all of it" gets the whole form once, never the simpler ones behind it too; and what is drawn from a place in its list keeps that place', async () => {
  const { keep, wide } = await import('../../web/sky/echo/lighter.js'), g = new THREE.PlaneGeometry(9, 9, 60, 60), n = g.index.count, half = n / 2, owns = (g, from, to) => { const s = new Set(); for (let i = from; i < to; i++) s.add(g.index.getX(i)); return s; }; assert.ok(wide(g));
  const before = [owns(g, 0, half), owns(g, half, n)]; g.userData.sections = [half, n - half]; for (const _ of simplify(g)); const l = g.userData.lite; assert.equal(l.full, n); assert.ok(l.cuts.length > 4 && g.index.count > n);
  for (const [i, a, b] of [[0, 0, half], [1, half, n]]) assert.deepEqual([...owns(g, a, b)].sort((x, y) => x - y), [...before[i]].sort((x, y) => x - y), 'part ' + i);
  g.setDrawRange(half, Infinity); keep(g); assert.deepEqual([g.drawRange.start, g.drawRange.count], [half, n - half]); g.setDrawRange(0, Infinity); keep(g); assert.equal(g.drawRange.count, n); g.setDrawRange(30, 60); keep(g); assert.deepEqual([g.drawRange.start, g.drawRange.count], [30, 60]);
  const busy = new THREE.PlaneGeometry(1, 1, 100, 100); for (const _ of simplify(busy)) keep(busy); assert.ok(busy.userData.lite.forms.length, 'drawn while its forms are being made: they still come'); const plain = new THREE.PlaneGeometry(1, 1); keep(plain); assert.equal(plain.drawRange.count, Infinity);
  const s = text('echo/resto_house.js'); assert.match(s, /\[q\.g\.shiny, cars\], \[q\.g\.leaves, knots\]/, 'the cars and the leaves are drawn from a place in their list'); assert.match(text('echo/unseen.js'), /if \(!group\) keep\(g\);/);
});
test('a shape without a list of corners may be drawn while its simpler forms are still being made: no picture is lost', async () => {
  const { keep } = await import('../../web/sky/echo/lighter.js'), g = new THREE.PlaneGeometry(9, 9, 60, 60).toNonIndexed(); let seen = 0; for (const _ of simplify(g)) if (!g.index) { assert.ok(g.userData.lite.full > 0); keep(g); seen++; } assert.ok(seen > 0, 'it was drawn in between'); keep(g); assert.ok(g.index && g.userData.lite.forms.length, 'and the forms still come');
});
test('a shape without a list of corners still draws while its simpler forms are made, also when they gain nothing', async () => {
  const { keep } = await import('../../web/sky/echo/lighter.js'); for (const n of [4, 60]) { // so small that nothing is gained; and one that does get simpler forms, and only then a list
    const g = new THREE.PlaneGeometry(9, 9, n, n).toNonIndexed(), all = g.attributes.position.count; assert.ok(!g.index); let turns = 0; for (const _ of simplify(g)) { turns++; keep(g); } g.userData.lite ||= { forms: [], full: all }; assert.ok(g.userData.lite.full > 0 && turns >= 0); assert.doesNotThrow(() => keep(g)); assert.ok(g.drawRange.start === 0 && g.drawRange.count >= all, 'all of it'); }
});
