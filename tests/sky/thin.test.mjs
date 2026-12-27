// Lighter lands (web/sky/echo/thin.js, gather.js, crowd_body.js): simpler forms for what is far, and nothing that ever falls out of a view while they come.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { thin, request, createThinner, LEAST } from '../../web/sky/echo/thin.js';
import { createGather } from '../../web/sky/echo/gather.js';
const run = g => { let r = g.next(), n = 0; while (!r.done) { r = g.next(); n++; } return { made: r.value, n }; };
const forms = (g, cells, o) => { const r = request(g, cells, o); return run(thin(r.pos, r.idx, r.extra, r.cells)).made; };
const hill = (n = 60, size = 40, f = (x, z) => Math.sin(x * .3) * Math.cos(z * .25) * 2) => { const g = new THREE.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; };
const edges = l => { const c = new Map(); for (let i = 0; i < l.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = l[i + a], q = l[i + b], k = p < q ? p + ',' + q : q + ',' + p; c.set(k, (c.get(k) || 0) + 1); } return c; };
const height = (g, l, x, z) => { const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', g.attributes.position).setIndex([...l]), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), r = new THREE.Raycaster(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0)); const h = r.intersectObject(o); return h.length ? h[0].point.y : null; };

test('the ground from afar: far fewer triangles, never further off than promised, and no hole', () => {
  const g = hill(), full = g.index.array, l = forms(g, [.15, .4, 1], { painted: false }); assert.ok(l.length >= 2); assert.ok(l[0].idx.length < full.length * .5, l[0].idx.length + ' of ' + full.length); let before = full.length;
  for (const f of l) { assert.ok(f.idx.length < before * .8); before = f.idx.length; for (let i = 0; i < 60; i++) { const x = Math.sin(i * 7.3) * 19.5, z = Math.cos(i * 3.1) * 19.5, a = height(g, full, x, z), b = height(g, f.idx, x, z); assert.notEqual(b, null, 'a hole at ' + x + ' ' + z); assert.ok(Math.abs(a - b) < f.cell * 1.6, `${f.cell}: ${Math.abs(a - b)}`); } }
});
test('the coast stays where it is, and every edge inside has two sides', () => {
  const g = hill(40, 30, () => 0), P = g.attributes.position, l = forms(g, [.4], { painted: false }); let rim = 0; for (const [k, n] of edges(l[0].idx)) { assert.ok(n === 1 || n === 2); if (n === 1) { rim++; for (const v of k.split(',')) assert.ok(Math.max(Math.abs(P.getX(v)), Math.abs(P.getZ(v))) > 14.99); } } assert.ok(rim >= 4);
});
test('where the colour changes the corners stay', () => {
  const g = hill(40, 40, () => 0), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c[i * 3] = Math.hypot(g.attributes.position.getX(i), g.attributes.position.getZ(i)) < 8 ? 1 : 0; const plain = forms(g, [.15], { painted: false })[0].idx.length; g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const two = forms(g, [.15], { painted: false })[0].idx.length; assert.ok(two > plain * 2, `${plain} -> ${two}`);
});
test('only a part of a model: its own corners come back, and the other part is not touched', async () => {
  const g = new THREE.SphereGeometry(2, 40, 30), n = g.index.count, half = n / 2 - (n / 2) % 3, T = createThinner({ spawn: () => null }), part = g.index.array.slice(half), mine = new Set(part), wait = T.ask(request(g, [.1, .3], { painted: false, only: part })); while (T.waiting) T.step([], 5); const l = await wait; assert.ok(l.length); for (const f of l) for (const v of f.idx) assert.ok(mine.has(v));
  const both = T.parts(g, [.1, .3], [half, n - half], { painted: false }); while (T.waiting) { T.step([], 5); await null; } const p = await both; assert.ok(p.length); for (const f of p) { assert.equal(f.ends.length, 2); assert.equal(f.ends[1], f.list.length); assert.ok(f.ends[0] > 0 && f.ends[0] < f.ends[1]); const first = new Set(g.index.array.slice(0, half)); for (let i = 0; i < f.ends[0]; i++) assert.ok(first.has(f.list[i])); } T.dispose();
});
test('a browser that cannot work beside the game does it in small pieces, and closing leaves nobody waiting', async () => {
  const T = createThinner({ spawn: () => null }), g = hill(), a = T.ask(request(g, [.15])); let pics = 0; while (T.waiting) { T.step([], .2); pics++; } assert.ok(pics > 5, 'it took ' + pics + ' pictures'); assert.ok((await a).length); assert.deepEqual(await T.ask(request(new THREE.BoxGeometry(), [.1])), [], `fewer than ${LEAST}: left alone`); const b = T.ask(request(g, [.15])); T.dispose(); assert.deepEqual(await b, []);
  const bad = { postMessage() { queueMicrotask(() => this.onerror()); }, terminate() {} }, U = createThinner({ spawn: () => bad }), c = U.ask(request(g, [.15])), d = U.ask(request(g, [.15])); assert.deepEqual(await c, []); while (U.waiting) U.step([], 5); assert.ok((await d).length, 'the next one is done here'); U.dispose();
});
test('loose things are joined only when the joined one can really be seen: never a picture without them', async () => {
  const scene = new THREE.Scene(), home = new THREE.Group(), paint = new THREE.MeshLambertMaterial(); scene.add(home); let held = true; const list = Array.from({ length: 12 }, (_, i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(), paint); o.position.x = i * 2; home.add(o); return o; }); scene.updateMatrixWorld(true);
  const A = createGather({ scene, camera: null, renderer: { compileAsync: () => Promise.resolve() }, dress: m => m.clone(), waiting: () => held }), batch = () => scene.children.filter(o => o.name === 'gathered' && o.layers.mask), pic = async () => { A.step(3); await new Promise(r => setTimeout(r)); const b = batch(); for (const o of list) if (!o.layers.mask) assert.ok(b.length && !held, 'gone before the other is there'); };
  for (let i = 0; i < 40; i++) await pic(); assert.ok(list.every(o => o.layers.mask), 'still themselves'); held = false; for (let i = 0; i < 40; i++) await pic(); assert.equal(A.count, 12); assert.ok(list.every(o => !o.layers.mask)); A.clear(); assert.ok(list.every(o => o.layers.mask), 'and back again'); A.dispose();
});
