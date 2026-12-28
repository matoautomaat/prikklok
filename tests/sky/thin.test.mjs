// Lighter lands (web/sky/echo/thin.js, gather.js, crowd_body.js): simpler forms for what is far, and nothing that ever falls out of a view while they come.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { thin, request, createThinner, ornament, LEAST } from '../../web/sky/echo/thin.js';
import { simplify, squares } from '../../web/sky/echo/lighter.js';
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
  const g = hill(40, 40, () => 0), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c[i * 3] = Math.hypot(g.attributes.position.getX(i), g.attributes.position.getZ(i)) < 8 ? 1 : 0; const plain = forms(g, [.15], { painted: false })[0].idx.length; g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const r = request(g, [.15], { painted: false }); for (const e of r.extra) e.tone = 0; /* only the corners, without the rule about the shade as a whole */ const two = run(thin(r.pos, r.idx, r.extra, r.cells)).made[0].idx.length; assert.ok(two > plain * 2, `${plain} -> ${two}`);
  assert.equal(forms(g, [.15], { painted: false }).length, 0, 'and that spot would be two thirds bigger: with that rule (shade.js) this form is not shown');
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
test('in squares: whatever form each square has, the ground stays closed', async () => {
  const g = hill(120, 60, (x, z) => Math.sin(x * .2) * 1.5), P = g.attributes.position, T = createThinner({ spawn: () => null }), full = g.index.count, wait = T.parts(g, [.15, .5, 2.5], null, { painted: false }, (I, at, n) => squares(I, at, n, P)); while (T.waiting) { T.step([], 9); await null; } const l = await wait; assert.ok(l.length >= 2, 'forms: ' + l.length); assert.ok(l.at(-1).list.length < full * .6, l.at(-1).list.length + ' of ' + full); T.dispose();
  const lists = l.map(q => ({ cell: q.cell, list: q.list, ends: q.ends, squares: q.squares })); for (const _ of simplify(g, [], 1e4, false, 1, lists)); const { cuts, forms } = g.userData.lite, all = g.index.array; assert.ok(cuts.length > 20); assert.equal(forms.length, l.length);
  const mix = []; cuts.forEach((c, i) => { const f = (i * 7) % (forms.length + 1); mix.push(...all.slice(c.from[f], c.from[f] + c.count[f])); }); let flat = 0; for (let i = 0; i < mix.length; i += 3) { const [a, b, c] = [mix[i], mix[i + 1], mix[i + 2]]; flat += Math.abs((P.getX(b) - P.getX(a)) * (P.getZ(c) - P.getZ(a)) - (P.getX(c) - P.getX(a)) * (P.getZ(b) - P.getZ(a))) / 2; }
  assert.ok(Math.abs(flat - 3600) < .5, 'it covers ' + flat + ' of 3600 square metres'); for (let i = 0; i < 200; i++) { const x = Math.sin(i * 7.3) * 29.5, z = Math.cos(i * 3.1) * 29.5; assert.notEqual(height(g, mix, x, z), null, 'a hole at ' + x + ' ' + z); }
});
test('in squares: the border of every square stays where it was, to within a seventh of its cell', async () => {
  const g = hill(120, 60, (x, z) => Math.sin(x * .5) * Math.cos(z * .4) * 1.5), P = g.attributes.position, T = createThinner({ spawn: () => null }), wait = T.parts(g, [.5, 2.5], null, { painted: false }, (I, at, n) => squares(I, at, n, P)); while (T.waiting) { T.step([], 9); await null; } const l = await wait; assert.ok(l.length); T.dispose();
  const whole = [...g.index.array], where = squares(whole, 0, whole.length, P), of = (list, w, k) => { const o = []; for (let i = 0; i < w.length; i++) if (w[i] === k) o.push(list[i * 3], list[i * 3 + 1], list[i * 3 + 2]); return o; }, rim = t => [...edges(t)].filter(([, n]) => n === 1).map(([k]) => k.split(',').map(Number)), A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Vector3(), line = new THREE.Line3(); let most = 0, at = '';
  for (const f of l) for (const k of new Set(where)) { const now = rim(of(f.list, f.squares, k)); for (const v of new Set(rim(of(whole, where, k)).flat())) { V.fromBufferAttribute(P, v); let d = 1e9; for (const [a, b] of now) { line.set(A.fromBufferAttribute(P, a), B.fromBufferAttribute(P, b)).closestPointToPoint(V, true, C); d = Math.min(d, C.distanceTo(V)); } if (d / f.cell > most) { most = d / f.cell; at = 'square ' + k + ' form ' + f.cell; } } }
  assert.ok(most < .15, 'the border went ' + most.toFixed(3) + ' of a cell: ' + at);
});
test('the worker first shows that it can, then a pile lies ready; if it breaks what it had stays whole and the rest is done here', async () => {
  const g = hill(), sent = [], hand = { postMessage(m) { sent.push(m.id); }, terminate() {} }, T = createThinner({ spawn: () => hand }), all = []; for (let i = 0; i < 60; i++) all.push(T.ask(request(g, [.15]))); assert.equal(sent.length, 1, 'one at first');
  hand.onmessage({ data: { id: sent[0], made: [] } }); assert.ok(sent.length > 10 && sent.length < 60, sent.length + ' sent'); assert.equal(new Set(sent).size, sent.length, 'nothing twice'); const had = sent.length - 1; hand.onerror(); while (T.waiting) { T.step([], 50); await null; } const made = await Promise.all(all); assert.equal(made.filter(m => !m.length).length, had + 1); assert.equal(made.filter(m => m.length).length, 60 - had - 1); T.dispose();
});
test('a model that changes while its pieces are being joined: no picture ever fails, and it still ends up joined or whole', async () => {
  for (const what of ['index', 'paint', 'shape', 'broken']) {
    const scene = new THREE.Scene(), paint = new THREE.MeshLambertMaterial(), geo = new THREE.SphereGeometry(1, 24, 16), list = Array.from({ length: 6 }, (_, i) => { const o = new THREE.Mesh(geo, paint); o.position.x = i * 3; scene.add(o); return o; }); scene.updateMatrixWorld(true); let answer = null, asks = 0;
    const T = { ask: () => { asks++; return new Promise(r => { answer = r; }); } }, warn = console.warn; let warned = 0; console.warn = () => { warned++; }; let bad = what === 'broken';
    const A = createGather({ scene, camera: null, renderer: { compileAsync: () => Promise.resolve() }, dress: m => { if (bad) throw new Error('no'); return m.clone(); }, waiting: () => false, ask: () => T }), pic = async () => { A.step(3); await new Promise(r => setTimeout(r)); };
    try {
      for (let i = 0; i < 5; i++) await pic(); assert.equal(asks, 1, 'it is waiting for the simpler forms');
      if (what === 'index') { const I = [...geo.index.array]; geo.setIndex([...I, ...I]); geo.setDrawRange(0, I.length); } // unseen.js: the simpler forms behind the whole one
      if (what === 'paint') list[2].material = new THREE.MeshLambertMaterial(); if (what === 'shape') list[2].geometry = new THREE.BoxGeometry();
      answer([]); for (let i = 0; i < 30; i++) { await pic(); answer?.([]); } assert.equal(warned, what === 'broken' ? 1 : 0, what + ': said once, not every picture');
    } finally { console.warn = warn; }
    const joined = list.filter(o => !o.layers.mask).length; assert.equal(joined, { index: 0, paint: 5, shape: 6, broken: 0 }[what], what); A.dispose(); assert.ok(list.every(o => o.layers.mask));
  }
});
test('a ring of light on a stone, drawn apart: the stone never swells over it, however simple it gets', () => {
  const bowl = hill(36, 10, (x, z) => (x * x + z * z) * .06), at = (x, z) => (x * x + z * z) * .06 + .04, P = [], I = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2; for (const r of [2, 2.3]) P.push(Math.cos(a) * r, at(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r); if (i < 32) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const ring = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setIndex(I), S = ornament(ring, bowl), high = ring.clone().translate(0, .5, 0); assert.ok(S, 'the ring lies on it'); assert.equal(ornament(high, bowl), null, 'what floats above it does not'); assert.equal(ornament(bowl, ring), null);
  const over = l => { let n = 0; for (let i = 0; i < S.length; i += 3) if (height(bowl, l, S[i], S[i + 2]) > S[i + 1]) n++; return n; }, go = upon => { const r = request(bowl, [.3, .6], { painted: false, upon }); return run(thin(r.pos, r.idx, r.extra, r.cells, 600, 0, r.upon)).made; };
  const plain = go(null), kept = go(S); assert.ok(plain.some(f => over(f.idx) > 0), 'left alone it does swell over it'); assert.ok(kept.length); for (const f of kept) assert.equal(over(f.idx), 0, 'cell ' + f.cell); assert.ok(kept.at(-1).idx.length < bowl.index.count * .5);
});
