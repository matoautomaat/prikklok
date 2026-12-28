// The lens and a giant that lies down (combat/giant_shape.js, echo/giants.js): wherever the lens ends up in him, he goes thin; from outside he is whole.
// node --test tests/sky/giant-shape.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createShape, thinBody, THIN } = await import('../../web/sky/combat/giant_shape.js'), { createGiants, thinFor } = await import('../../web/sky/echo/giants.js');
const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look), camera = new THREE.PerspectiveCamera(54, 1.8, .1, 500), scene = new THREE.Scene();
const ALL = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', 'croaker', 'plough', 'skerrok', 'empress', 'ashyoke', 'uninvited'], head = (B, v = new THREE.Vector3()) => { const f = B.body.form.rig, i = f.by.head, m = B.body.move; return v.set(m.gp[i * 3], m.gp[i * 3 + 1], m.gp[i * 3 + 2]).applyMatrix4(B.body.mesh.matrixWorld); };
async function lying(id) {
  await beasts.load(id); const B = beasts.make(id, 1, { hue: 'plain' }); scene.add(B.root); B.place(20, 3, -8, .7); for (let i = 0; i < 200 && !B.body; i++) { beasts.update(1 / 30, i / 30, camera); await new Promise(r => setTimeout(r, 5)); }
  assert.ok(B.body, id + ' has no body'); const act = ['bow', 'faint', 'repose', 'sleep'].find(a => B.body.form.acts[a]); if (act) B.do(act); for (let i = 0; i < 150; i++) beasts.update(1 / 30, 9 + i / 30, camera); scene.updateMatrixWorld(true); return { B, act };
}
for (const id of ALL) test(id + ': the lens in his body, before him and far away', async () => {
  const { B } = await lying(id), S = createShape(), l = S.balls(B).map(b => ({ ...b })), me = { x: 20 + Math.sin(.7) * 16, y: 3, z: -8 + Math.cos(.7) * 16 }, h = head(B); assert.ok(l.length > 20);
  assert.ok(thinBody(l, h, me) <= THIN + .01, 'in his head');
  let n = 0; for (const b of l) if (thinBody(l, b, me) <= THIN + .01) n++; assert.equal(n, l.length, 'anywhere in him');
  assert.equal(thinBody(l, { x: me.x + Math.sin(.7) * 5, y: 5, z: me.z + Math.cos(.7) * 5 }, me), 1, 'behind you, he before you: whole');
  assert.ok(thinBody(l, { x: 40 - me.x, y: 4.4, z: -16 - me.z }, me) < .5, 'he lies between the lens and you'); B.root.removeFromParent();
});
test('at home: beaten where he fell, or bowed on his place, the lens in his head makes him thin at once', async () => {
  const me = { x: 14, y: 3, z: 8 }, g = { id: 'nian', x: 0, y: 3, z: 0, yaw: 0, stand: { x: 0, y: 3, z: 13 } };
  const G = createGiants({ C: { guards: [g] }, w: { scene, look, camera }, me, crowd: () => beasts, bowed: () => true }), o = G.show('nian'); for (let i = 0; i < 200 && !o.B.body; i++) { beasts.update(1 / 30, i / 30, camera); await new Promise(r => setTimeout(r, 5)); }
  for (const [x, z] of [[0, 0], [9, 7]]) { G.settle('nian'); o.B.place(x, 3, z, .5); for (let i = 0; i < 150; i++) beasts.update(1 / 30, 20 + i / 30, camera); scene.updateMatrixWorld(true); camera.position.set(x + 30, 20, z + 30); camera.updateMatrixWorld(); for (let i = 0; i < 60; i++) G.update(1 / 30, i); const whole = o.B.veil; head(o.B, camera.position); if (x) assert.ok(thinFor(g, me, camera.position) > .9, 'the rule of his place alone does not see him where he fell'); G.update(1 / 30, 99); assert.ok(whole > .9 && o.B.veil <= .15, `${x} ${z}: ${whole} then ${o.B.veil}`); }
  G.dispose?.();
});
