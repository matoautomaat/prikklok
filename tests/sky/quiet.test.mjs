// The far scenery rests during a fight (web/sky/echo/quiet.js), and loose pieces of one paint are one drawing (web/sky/echo/gather.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createQuiet, REST, GOAL } from '../../web/sky/echo/quiet.js';
import { createGather, paintOf, LEAST } from '../../web/sky/echo/gather.js';

const me = { x: 0, y: 0, z: 0 }, DT = 1 / 60;
function stage(calls = 90) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 2, .1, 1000), nature = { rest: 1 }, box = new THREE.BoxGeometry(1, 1, 1), paint = new THREE.MeshBasicMaterial(), n = { calls };
  camera.position.set(0, 2, 5); // it looks along -z: what lies there is in the picture
  const put = (name, x, z, s = 1, parent = scene) => { const o = new THREE.Mesh(box, paint); o.name = name; o.position.set(x, 0, z); o.scale.setScalar(s); o.castShadow = true; parent.add(o); scene.updateMatrixWorld(true); return o; };
  const Q = createQuiet({ scene, camera, nature, seen: (x, y, z) => z < 5, calls: () => n.calls }), run = (s, level, foes) => { for (let t = 0; t < s; t += DT) Q.step(DT, level, me, foes); };
  return { scene, camera, nature, put, Q, run, n };
}
const up = o => o.layers.mask !== 0;

test('outside a fight nothing rests', () => { const S = stage(400), a = S.put('pot', 0, -60), b = S.put('pot', 0, 60); S.run(2, 0); assert.ok(up(a) && up(b) && a.castShadow); assert.equal(S.nature.rest, 1); });

test('what is out of the picture rests at once; what is in it shrinks first', () => {
  const S = stage(), far = S.put('pot', 0, -60, .8), behind = S.put('pot', 0, 60, .8), near = S.put('pot', 0, -6), big = S.put('hall', 0, -60, 30);
  S.Q.step(DT, 1, me); assert.ok(!up(behind)); assert.ok(up(far), 'still there: it is getting smaller');
  const m = far.matrixWorld.clone(); S.run(.15, 1); far.onBeforeRender(); assert.ok(far.matrixWorld.getMaxScaleOnAxis() < .8); far.onAfterRender(); assert.ok(far.matrixWorld.equals(m), 'its own place is never touched');
  S.run(.6, 1); assert.ok(!up(far)); assert.ok(up(near) && up(big)); assert.ok(!Object.hasOwn(far, 'onBeforeRender'));
});

test('everything comes back after the fight: masks, shadows, grass', () => {
  const S = stage(300), all = [S.put('pot', 0, -60), S.put('pot', 0, 60), S.put('line', 0, -40), S.put('ship', 20, -30, 6)]; all[1].layers.mask = 3;
  S.run(4, 2); assert.ok(all.some(o => !up(o))); assert.ok(!all[3].castShadow); assert.ok(S.nature.rest < .4);
  S.run(5, 0); assert.deepEqual(all.map(o => o.layers.mask), [1, 3, 1, 1]); assert.ok(all.every(o => o.castShadow && !Object.hasOwn(o, 'onBeforeRender'))); assert.equal(S.nature.rest, 1); assert.equal(S.Q.resting, 0);
});

test('from the film back into the fight the shadows stay away, and only then', () => { const S = stage(), a = S.put('ship', 0, -30, 6); S.run(1, 2); S.run(1, 1); assert.ok(!a.castShadow); S.run(.1, 0); assert.ok(a.castShadow); });

test('the budget: more rests while the picture costs too much, no more than its limit, and it comes back when there is room', () => {
  const S = stage(GOAL + 40), size = (REST[1].in * 2) / .8660254, o = S.put('bench', 0, -35, size * 40), huge = S.put('hall', 0, -35, 20); // twice the size that may rest without the budget
  S.n.calls = GOAL - 4; S.run(2, 1); assert.ok(up(o)); S.n.calls = GOAL + 40; S.run(5, 1); assert.ok(!up(o)); assert.ok(up(huge)); S.n.calls = 40; S.run(8, 1); assert.ok(up(o));
});

test('where a film cuts to another place it goes at once, not getting smaller', () => { const S = stage(), a = S.put('pot', 0, -60); S.camera.position.x = 9; S.run(.4, 0); S.n.calls = 150; S.camera.position.x = 30; S.Q.step(DT, 2, me); assert.ok(!up(a)); });

test('you walk up to it: it is there', () => { const S = stage(), o = S.put('pot', 0, 40, .8); S.run(1, 1); assert.ok(!up(o)); me.z = 36; S.run(.5, 1); me.z = 0; assert.ok(up(o)); });

test('your foe, a person and what the fight itself draws never rest', () => {
  const S = stage(400), skin = (name, z) => { const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(.25), 4)); const G = new THREE.Group(), o = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); G.name = name; G.position.z = z; o.castShadow = true; G.add(o); S.scene.add(G); S.scene.updateMatrixWorld(true); return [G, o]; };
  const [foe, f] = skin('beast-dakko', -40), [, wild] = skin('beast-mosso', -60), [, person] = skin('somebody', -60), fx = S.put('combat-mark', 0, -60), kit = S.put('spell-marks', 0, 60);
  S.run(5, 2, new Set([foe])); assert.ok(up(f) && f.castShadow); assert.ok(up(person) && up(fx) && up(kit)); assert.ok(!up(wild)); S.run(3, 0); assert.ok(up(wild));
});

test('off and clear(): everything at once', () => { const S = stage(300), a = S.put('pot', 0, 60), b = S.put('pot', 0, -60); S.run(.1, 2); S.Q.clear(); assert.ok(up(a) && up(b) && a.castShadow); assert.equal(S.nature.rest, 1); S.Q.off = true; S.run(2, 2); assert.ok(up(a) && up(b)); });

// ---- glows on a simple phone, also outside a fight
function glow(S, z, a = 1) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, z, 1]), 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1, a]), 4)); g.instanceCount = 1; const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true })); o.name = 'home light'; o.frustumCulled = false; S.scene.add(o); S.scene.updateMatrixWorld(true); return o; }
const drawn = (S, o) => o.layers.test(S.camera.layers);
test('a glow that is out of the picture is not drawn, also outside a fight; it is there as soon as you turn', () => {
  const S = stage(), front = glow(S, -30), back = glow(S, 30), out = glow(S, -30, 0); S.run(1, 0); assert.ok([front, back, out].every(o => drawn(S, o)), 'by itself only in a fight'); S.Q.always = true; S.run(.1, 0); assert.deepEqual([front, back, out].map(o => drawn(S, o)), [true, false, false]);
  back.geometry.attributes.iP.array[2] = -20; S.run(DT, 0); assert.ok(drawn(S, back), 'in the very next picture'); back.geometry.attributes.iP.array[2] = 30; S.run(.1, 1); assert.ok(!drawn(S, back)); S.run(.1, 0); assert.ok(!drawn(S, back)); S.Q.always = false; assert.ok([front, back, out].every(o => drawn(S, o) && o.layers.mask === 1));
});
test('what another part puts away stays away, and comes back as it was', () => {
  const S = stage(), a = glow(S, -30), b = glow(S, 30); S.Q.always = true; S.run(.1, 0); const kept = [a, b].map(o => o.layers.mask); a.layers.mask = b.layers.mask = 0; b.geometry.attributes.iP.array[2] = -30; S.run(7, 0); assert.ok(!drawn(S, a) && !drawn(S, b)); a.layers.mask = kept[0]; b.layers.mask = kept[1]; S.run(4, 0); assert.ok(drawn(S, a) && drawn(S, b)); S.Q.off = true; assert.equal(b.layers.mask, 1);
});

// ---- loose pieces
const wait = () => new Promise(r => setTimeout(r));
function pile(n) {
  const scene = new THREE.Scene(), paint = new THREE.MeshBasicMaterial(), home = new THREE.Group(); scene.add(home);
  const shapes = [new THREE.BoxGeometry(1, 1, 1), new THREE.SphereGeometry(1, 6, 4)], list = Array.from({ length: n }, (_, i) => { const o = new THREE.Mesh(shapes[i % 2], paint); o.position.x = i; home.add(o); return o; }); scene.updateMatrixWorld(true);
  const A = createGather({ scene, camera: null, renderer: { compileAsync: () => Promise.resolve() }, dress: m => m.clone() }); return { scene, home, list, A, paint, batch: () => scene.children.find(o => o.name === 'gathered') };
}
test('a piece with simpler forms behind its list goes in too, all of it and nothing more; one that shows a part of itself does not', async () => {
  const S = pile(5), g = new THREE.SphereGeometry(1, 20, 14), n = g.index.count, big = new Uint16Array(n + 30); big.set(g.index.array); big.set(g.index.array.subarray(0, 30), n); g.setIndex(new THREE.BufferAttribute(big, 1)); g.setDrawRange(0, n); g.userData.lite = { full: n, forms: [{ cell: .5, start: n, count: 30 }] };
  const o = new THREE.Mesh(g, S.paint), part = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), S.paint); part.geometry.setDrawRange(0, 12); S.home.add(o, part); S.scene.updateMatrixWorld(true); assert.ok(paintOf(o)); assert.equal(paintOf(part), null); g.userData.lite.full = -1; assert.equal(paintOf(o), null, 'not while they are being made'); g.userData.lite.full = n;
  for (let i = 0; i < 400; i++) { S.A.step(.1); await wait(); } assert.equal(S.A.count, 6); const b = S.batch(), item = b.items.find(i => i.o === o), I = b._geometryInfo; assert.equal(I[item.r.whole].count, n); assert.deepEqual(item.r.ids.map(q => [q.cell, I[q.id].count]), [[.5, 30]]);
});
test('where no light throws a shadow, throwing one is no difference', async () => {
  const S = pile(6); S.list.forEach((o, i) => { o.castShadow = i % 2 > 0; }); S.A.clear(); const A = createGather({ scene: S.scene, camera: null, renderer: { shadowMap: { enabled: true }, compileAsync: () => Promise.resolve() }, dress: m => m.clone(), shades: () => false }); for (let i = 0; i < 100; i++) { A.step(.1); await wait(); } assert.equal(A.count, 6); assert.equal(A.strokes, 1);
});
test('four of one paint become one drawing at the same places, three do not', async () => {
  const few = pile(LEAST - 1); few.A.step(9); await wait(); assert.equal(few.A.strokes, 0);
  const P = pile(6); P.A.step(9); assert.ok(P.list.every(up), 'until its paint is ready every piece draws itself'); await wait(); assert.equal(P.A.strokes, 1); assert.ok(P.list.every(o => !up(o)) && P.batch().visible);
  const m = new THREE.Matrix4(); P.list.forEach((o, i) => { P.batch().getMatrixAt(i, m); assert.ok(m.equals(o.matrixWorld)); });
  P.list[2].position.y = 5; P.list[3].visible = false; P.scene.updateMatrixWorld(true); P.batch().follow(); P.batch().getMatrixAt(2, m); assert.equal(m.elements[13], 5); assert.equal(P.batch().getVisibleAt(3), false); P.home.visible = false; P.batch().follow(); assert.ok([0, 1, 2, 4, 5].every(i => !P.batch().getVisibleAt(i)));
});
test('a piece with another paint draws itself again, and after clear() all do', async () => {
  const P = pile(6); P.A.step(9); await wait(); P.list[0].material = new THREE.MeshBasicMaterial({ transparent: true }); P.A.step(.1, false); assert.ok(up(P.list[0]) && !up(P.list[1])); P.batch().follow(); assert.equal(P.batch().getVisibleAt(0), false);
  P.A.clear(); assert.ok(P.list.every(up)); assert.equal(P.batch(), undefined);
});
test('never in the middle of a fight, and nothing with bones, glass or a will of its own', async () => {
  const P = pile(6); P.A.step(9, false); await wait(); assert.equal(P.A.strokes, 0); const o = P.list[0]; assert.ok(paintOf(o)); o.onBeforeRender = () => {}; assert.equal(paintOf(o), null); assert.equal(paintOf(new THREE.InstancedMesh(o.geometry, o.material, 2)), null); assert.equal(paintOf(new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ transparent: true }))), null);
});
