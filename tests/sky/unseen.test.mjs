// What you do not see is not drawn (web/sky/echo/unseen.js), and what is far gets a simpler form (web/sky/echo/lighter.js)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { askable, decide, RULE, createUnseen, inFilm } from '../../web/sky/echo/unseen.js'; import { simplify, pick, fit } from '../../web/sky/echo/lighter.js';

const state = () => ({ id: 0, last: -9, at: 0, no: 0, gone: false });
test('what is hidden is left out, asked again after a while, and at once when you moved', () => {
  const s = state(); assert.equal(decide(s, 1, false, false), 'ask'); s.no = 1; assert.equal(decide(s, 2, false, false), 'ask', 'one no is not enough'); s.gone = true;
  for (let n = 3; n < 2 + RULE.hide; n++) assert.equal(decide(s, n, false, false), 'skip', 'picture ' + n); assert.equal(decide(s, 2 + RULE.hide, false, false), 'ask'); assert.equal(decide(s, 3 + RULE.hide, true, false), 'ask', 'you moved');
});
test('in a film the turtle under the land is asked at every cut, then seldom, and one picture long', () => {
  const s = { ...state(), last: 0 }; let drawn = 0; const go = (n, cut, answer) => { const d = inFilm(s, n, cut); if (d !== 'skip') drawn++; if (d === 'ask') { s.wait = true; s.due = n + 2; } if (s.wait && n >= s.due) { s.wait = false; if (answer) { s.no = 0; s.gone = false; } else if (++s.no >= RULE.sure) s.gone = true; } return d; };
  for (let n = 1; n < 9; n++) go(n, 1, false); assert.ok(s.gone); drawn = 0; for (let n = 9; n < 49; n++) go(n, 1, false); assert.ok(drawn <= 3, 'drawn ' + drawn + ' of 40, however the lens moves'); drawn = 0; assert.equal(go(49, 49, true), 'ask', 'a cut'); assert.equal(go(50, 49, true), 'draw', 'until the answer is there'); assert.equal(go(51, 49, true), 'draw'); for (let n = 52; n < 90; n++) assert.notEqual(go(n, 49, true), 'skip', 'it is seen');
});
test('in a film the hidden parts of the turtle are asked one in a picture, later in a heavy one, and a cut does not wait', () => {
  const run = heavy => { const turn = { n: 0, heavy }, parts = [1, 2, 3].map(() => ({ ...state(), gone: true, no: RULE.sure, at: 1, last: 1 })), at = []; for (let n = 2; n < 200; n++) { let k = 0; for (const s of parts) { const d = inFilm(s, n, 1, turn); if (d !== 'skip') k++; if (d === 'ask') s.wait = false; } assert.ok(k <= 1, k + ' at once in picture ' + n); if (k) at.push(n); } return at; };
  const calm = run(false), busy = run(true); assert.ok(busy.length * 2 < calm.length, busy.length + ' against ' + calm.length); assert.ok(busy.length > 5, 'but it is asked');
  const s = { ...state(), gone: true, no: RULE.sure, at: 5, last: 9 }; assert.equal(inFilm(s, 10, 10, { n: 0, heavy: true }), 'ask', 'a cut');
});
test('while the answer is on its way it is drawn, and what comes back into the picture is always drawn', () => {
  const s = state(); decide(s, 1, false, false); s.gone = true; assert.equal(decide(s, 2, false, true), 'draw'); assert.equal(decide(s, 3, false, false), 'skip'); assert.notEqual(decide(s, 9, false, false), 'skip', 'it had been out of the picture'); assert.equal(s.gone, false);
});
test('only solid things of the scenery are asked: never bones, smoke or the big batches, but the turtles under the lands are', () => {
  const g = new THREE.BufferGeometry(), m = new THREE.MeshLambertMaterial(), o = new THREE.Mesh(g, m); assert.ok(askable(o)); assert.ok(!askable(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true })))); const b = new THREE.SkinnedMesh(g, m); assert.ok(!askable(b)); b.name = 'lt_limbs'; assert.ok(askable(b)); assert.ok(!askable(new THREE.Mesh(new THREE.InstancedBufferGeometry(), m)), 'a row of the meadow holds other flowers as soon as you turn'); o.userData.always = true; assert.ok(!askable(o));
});
test('the simpler forms lie behind the whole one in the same list, use its own corners, and the thing itself stays as it was', () => {
  const g = new THREE.SphereGeometry(1, 48, 32), n = g.index.count, before = [...g.index.array]; assert.ok(fit(g)); for (const _ of simplify(g)); const l = g.userData.lite; assert.equal(l.full, n); assert.ok(l.forms.length >= 2); assert.deepEqual([...g.index.array.slice(0, n)], before); assert.equal(g.drawRange.count, n); assert.ok(!fit(g), 'only once');
  for (const f of l.forms) { assert.ok(f.count < n * .8 && f.count % 3 === 0 && f.start + f.count <= g.index.count); for (let i = f.start; i < f.start + f.count; i++) assert.ok(g.index.array[i] < g.attributes.position.count); }
  assert.equal(pick(g, .01), null); assert.equal(pick(g, .15), l.forms.find(f => f.cell === .14)); assert.equal(pick(g, 9), l.forms.at(-1)); g.setDrawRange(0, 30); assert.equal(pick(g, 9), null, 'its owner draws only a part of it: hands off');
});
test('without a list of its own too; small, changing and split things are left alone', () => {
  const g = new THREE.SphereGeometry(1, 48, 32).toNonIndexed(), n = g.attributes.position.count; for (const _ of simplify(g)); assert.equal(g.drawRange.count, n); assert.ok(g.userData.lite.forms.length); assert.ok(!fit(new THREE.BoxGeometry(1, 1, 1))); assert.ok(!fit(new THREE.InstancedBufferGeometry())); const p = new THREE.SphereGeometry(1, 48, 32); p.addGroup(0, 9, 0); assert.ok(!fit(p));
});
test('the whole of it on a pretended card: hidden things go after two answers, show at once when they answer again, and all of it goes back', () => {
  let answer = 0, drawn = []; const gl = { ANY_SAMPLES_PASSED_CONSERVATIVE: 1, QUERY_RESULT: 2, QUERY_RESULT_AVAILABLE: 3, createQuery: () => ({}), beginQuery() {}, endQuery() {}, deleteQuery() {}, getQueryParameter: (q, k) => (k === 3 ? true : answer) };
  const r = { getContext: () => gl, renderBufferDirect: (c, s, g, m, o) => { drawn.push(o); }, setOpaqueSort() {} }, old = r.renderBufferDirect, N = createUnseen(r), cam = new THREE.PerspectiveCamera(50, 2, .1, 500); cam.updateMatrixWorld();
  const o = new THREE.Mesh(new THREE.SphereGeometry(4, 8, 6), new THREE.MeshLambertMaterial()); o.position.z = -60; o.updateMatrixWorld(); const picture = () => { drawn = []; N.begin(cam); r.renderBufferDirect(cam, null, o.geometry, o.material, o, null); N.end(); return drawn.length; };
  let k = 0; for (let i = 0; i < 24; i++) k += picture(); assert.ok(k < 14 && k > 2, 'drawn ' + k + ' of 24'); assert.equal(N.off, false); N.off = true; assert.equal(picture(), 1); N.off = false; for (let i = 0; i < 9; i++) picture(); let gone = 0; while (picture()) assert.ok(gone++ < 30); o.position.x = 2; o.updateMatrixWorld(); assert.equal(picture(), 1, 'it came out from behind by itself'); answer = 1; k = 0; for (let i = 0; i < 40; i++) k += picture(); assert.ok(k > 18); assert.equal(picture(), 1);
  r.renderBufferDirect(cam, null, o.geometry, o.material, o, null); assert.equal(drawn.length, 2, 'outside the picture of the game nothing is left out'); N.dispose(); assert.equal(r.renderBufferDirect, old);
});
test('the trees of one kind are one drawing: a tree that comes into the picture shows at once, also when the others were hidden', () => {
  const gl = { ANY_SAMPLES_PASSED_CONSERVATIVE: 1, QUERY_RESULT: 2, QUERY_RESULT_AVAILABLE: 3, createQuery: () => ({}), beginQuery() {}, endQuery() {}, deleteQuery() {}, getQueryParameter: (q, k) => (k === 3 ? true : 0) }; let drawn = 0;
  const r = { getContext: () => gl, renderBufferDirect() { drawn++; }, setOpaqueSort() {} }, N = createUnseen(r), cam = new THREE.PerspectiveCamera(50, 2, .1, 500); cam.updateMatrixWorld(); const o = new THREE.InstancedMesh(new THREE.SphereGeometry(4, 8, 6), new THREE.MeshLambertMaterial(), 4), M = new THREE.Matrix4(); o.frustumCulled = false;
  const put = (...z) => { z.forEach((q, i) => o.setMatrixAt(i, M.makeTranslation(3 * i, 0, q))); o.count = z.length; o.instanceMatrix.needsUpdate = true; }, picture = () => { drawn = 0; N.begin(cam); r.renderBufferDirect(cam, null, o.geometry, o.material, o, null); N.end(); return drawn; }, hide = () => { let k = 0; while (picture()) assert.ok(k++ < 40); };
  put(-60); hide(); put(-60, -25); assert.equal(picture(), 1, 'one more'); hide(); put(-60, -90); assert.equal(picture(), 1, 'another one'); hide(); put(-60.02, -90); assert.equal(picture(), 0, 'a small step of what is hidden changes nothing'); N.dispose();
});
