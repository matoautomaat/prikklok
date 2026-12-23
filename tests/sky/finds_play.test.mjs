// the lucky cats, the chests and the pads as the player meets them (web/sky/echo/finds.js), with the real world and rules and a make-believe screen
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import * as I from '../../web/sky/places/isles.js';
import { createFinds } from '../../web/sky/echo/finds.js';
import { createFinds as createPage } from '../../web/sky/echo/book_finds.js';
import { HINTS, CHEST, shapeOf } from '../../web/sky/echo/finds_hints.js';
import { CATS, TREASURES, MILESTONES, takeCat, openChest, meetSomebody, found } from '../../web/sky/echo/rules/treasures.js';
import { WEAR } from '../../web/sky/echo/rules/wear.js';
import { texts } from '../../web/sky/texts.js';

const C = (I.default || I.build || Object.values(I).find(v => typeof v === 'function'))({}), course = C.C || C, nap = ms => new Promise(r => setTimeout(r, ms));
function play(state = {}) {
  const said = [], look = [], t = texts ? texts('nl') : k => k, me = { x: 0, y: 0, z: 0, yaw: 0 }, scene = new THREE.Scene(), mat = () => { const m = new THREE.MeshBasicMaterial(); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => ''; return m; };
  const thing = () => ({ group: new THREE.Group(), h: 0.4, r: 0.3, dispose() {} }), store = { state: { ...found({}), ...state }, async do(k, a) { const s = store.state, was = s, r = k === 'cat' ? takeCat(s, a.id) : k === 'chest' ? openChest(s, a.id) : meetSomebody(s, a.id, 20); store.state = { ...s, cats: r.cats, treasures: r.treasures, owned: r.owned }; return { id: a.id, n: r.cats.length, of: CATS.length, joined: true, again: k === 'cat' && was.cats.includes(a.id) || undefined, fresh: r.fresh?.wear.length ? r.fresh : undefined }; } };
  const w = { scene, look: { U: { fogNear: { value: 1 }, fogFar: { value: 9 } }, toon: mat }, renderer: { getDrawingBufferSize: v => v.set(390, 844) }, pieces: { has: () => true, parts: () => [{ geometry: new THREE.BoxGeometry(), material: mat() }] }, people: { wear: async () => thing(), dress() {}, remove() {}, make: () => ({}), pose() {}, detail() {} } };
  const cam = new THREE.PerspectiveCamera(), F = createFinds({ w, C: course, me, p: { ground: {} }, ui: { say: s => said.push(s) }, fx: {}, audio: {}, t, lang: 'nl', store, save: { look: { who: 'lan' }, setLook: o => look.push(o) }, you: {}, sky: () => ({ hour: 0.7 }) });
  return { F, w, me, store, said, look, scene, cam, run(s) { for (let i = 0; i < s * 30; i++) F.update(1 / 30, cam, 0); } };
}
test('walk up to a cat: it is yours once, and a line says how many', async () => {
  const g = play(); const c = g.F.cats[0]; Object.assign(g.me, { x: c.x + 3, y: c.y, z: c.z }); g.run(1); assert.equal(g.store.state.cats.length, 0); g.me.x = c.x + 0.6; g.run(0.1); await nap(5); g.run(2); await nap(5); g.run(1); assert.deepEqual(g.store.state.cats, [c.id]); assert.equal(g.said.length, 1); assert.match(g.said[0], new RegExp('1.*' + CATS.length)); g.F.dispose(); assert.equal(g.scene.children.length, 0);
});
test('every cat and every chest can be taken; the numbers are those of the rules', async () => {
  const g = play(); for (const c of g.F.cats) { Object.assign(g.me, c); g.run(0.1); await nap(1); } assert.equal(g.store.state.cats.length, course.cats.length);
  for (const c of g.F.chests) { Object.assign(g.me, { x: c.x + 1.2, y: c.y, z: c.z }); g.run(0.2); if (g.F.near?.id !== c.id) { g.run(12); await nap(5); g.run(1); } assert.equal(g.F.near?.id, c.id); g.F.near.use(); await nap(2); } assert.equal(g.store.state.treasures.length, course.treasures.length); g.F.dispose();
});
test('what comes out of a chest can be put on with one button, or goes by itself', async () => {
  for (const wear of [true, false]) { const g = play(), c = g.F.chests[0]; Object.assign(g.me, { x: c.x + 1.2, y: c.y, z: c.z }); g.run(0.2); g.F.near.use(); await nap(1400); g.run(1.5); assert.equal(g.F.near?.id, 'wear'); if (wear) { g.F.near.use(); assert.equal(g.look.length, 1); g.run(1); } else g.run(12); assert.equal(g.F.shown, null); assert.equal(g.F.near, null); g.F.dispose(); }
});
test('the book: every cat and chest has a hint, everything to wear a shape, and the numbers are right', () => {
  for (const l of [...new Set(CATS.map(c => c.area))]) assert.equal(HINTS[l].length, CATS.filter(c => c.area === l).length, l); for (const h of [...Object.values(HINTS).flat(), ...Object.values(CHEST)]) { assert.equal(h.length, 2); assert.ok(h[0].length < 62, h[0]); assert.match(h[1], /[\u4e00-\u9fff]/); } for (const c of TREASURES) assert.ok(CHEST[c.id]);
  const shapes = WEAR.map(q => shapeOf(q.id)); assert.equal(new Set(shapes).size, WEAR.length); const t = texts('nl'), P = createPage({ store: { state: takeCat(found({}), CATS[0].id) }, t, icon: k => `<svg data-i="${k}"></svg>` }), html = P.html(); assert.deepEqual([P.count().cats, P.count().of], [1, CATS.length]); assert.match(html, new RegExp('1 van ' + CATS.length)); assert.ok(!/Masker|undefined|find\.|area\./.test(html), 'nothing unsaid and no secret');
  assert.equal(P.tap({ fd: 'a.meadow' }), true); assert.match(P.html(), /vlinders/); assert.equal(MILESTONES.length, 5);
});
test('without a connection a chest still shows what is in it and a cat still counts; after a real no the cat sits there again and waits', async () => {
  const g = play(), real = g.store.do.bind(g.store); g.store.do = (k, a) => { real(k, a); return new Promise(() => {}); }; // the store has it, the answer never comes
  const c = g.F.chests[0]; Object.assign(g.me, { x: c.x + 1.2, y: c.y, z: c.z }); g.run(0.2); g.F.near.use(); await nap(2350); g.run(1.5); assert.equal(g.F.near?.id, 'wear'); assert.ok(g.said.length === 1);
  const k = g.F.cats[0]; Object.assign(g.me, k); g.run(0.1); await nap(950); assert.match(g.said.at(-1), new RegExp('1.*' + CATS.length)); g.F.dispose();
  const h = play(); let asked = 0; h.store.do = async () => { asked++; throw new Error('bad'); }; Object.assign(h.me, h.F.cats[0]); for (let i = 0; i < 10; i++) { h.run(0.5); await nap(1); } assert.equal(asked, 1); assert.deepEqual([h.said.length, h.store.state.cats.length], [0, 0]); h.F.dispose();
});
test('Asami is only there, and only speaks, when all of her can be seen: never an umbrella alone', async () => {
  const g = play(), body = new THREE.Mesh(), root = new THREE.Group(); root.add(body); const c = { root, model: { visible: false }, look: null }, dead = []; g.w.people.make = () => c; g.w.people.play = () => {}; g.w.people.pose = (q, p) => dead.push(!!p.dead);
  const o = course.tea; Object.assign(g.me, { x: o.x, y: o.y, z: o.z + 2 }); g.run(1); assert.ok(dead.at(-1)); assert.equal(g.F.near, null); c.model.visible = true; c.look = { who: 'asami' }; body.layers.mask = 0; g.run(1); assert.ok(dead.at(-1)); assert.equal(g.F.near, null);
  body.layers.mask = 1; g.run(0.5); assert.equal(dead.at(-1), false); assert.equal(g.F.near?.id, 'asami'); g.F.dispose();
});
