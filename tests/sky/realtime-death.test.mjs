// How a beaten one goes: by element, for every kind, and that everything is given back afterwards. No GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { DEATHS, createDeaths, moveOf, planOf, styleOf } from '../../web/sky/combat/view_death.js';
import { FALLS, triumph } from '../../web/sky/combat/sound_death.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const none = () => {}, ink = new Proxy({}, { get: () => none }), kit = { bit: none, puff: none, ring: none };

test('small ones take .6 to .9 s, a leader and a giant longer; every element has its own way and its own sound', () => {
  for (const h of [.2, .5, .8, 1.2, 3]) { const d = moveOf(h); assert.ok(d >= .6 && d <= .9); assert.ok(moveOf(h, { leads: true }) > d * 1.3 && moveOf(h, { boss: true }) > 1.5); }
  for (const s in DEATHS) { const p = planOf(s, .8); assert.ok(p.gone > .3 && p.end < 1.7, s + ' ' + p.end); assert.ok(FALLS[s], s + ' has a sound'); }
  assert.equal(styleOf({ element: 'physical' }), 'blade'); assert.equal(styleOf({}), 'blade'); assert.equal(styleOf({ element: 'poison' }), 'shadow');
  for (const make of [...Object.values(FALLS), triumph]) { const o = make(); assert.ok(o.length > 20000 && o.every(Number.isFinite) && o.every(v => Math.abs(v) <= 1)); assert.ok(Math.abs(o.at(-1)) < .01, 'ends without a click'); }
});

test('every kind, young and grown, by every element: always sound numbers, on the ground at the end, all given back', async () => {
  const beasts = await createBeasts({ toon, tier: 'high' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1, .05, 700); camera.position.set(3, 2, -2); camera.lookAt(0, 0, 1); camera.updateMatrixWorld();
  const deaths = createDeaths({ ink, floor: () => 0, camera, kit }), styles = Object.keys(DEATHS), v = new T.Vector3(), F = { floor: () => 0, visible: () => true };
  for (const [n, { id }] of SPECIES.entries()) {
    await beasts.load(id);
    for (const stage of [0, 1]) for (const [m, element] of styles.entries()) {
      const B = beasts.make(id, stage), own = B.tick, touch = B.touch, E = { id: 'one', species: id, x: 0, y: 0, z: 2, yaw: 3 }; scene.add(B.root); B.place(0, 0, 2, 3); beasts.update(1 / 60, 0, camera); scene.updateMatrixWorld(true);
      const h = B.h * B.size / B.tall; let given = 0, low = 9, steps = 0;
      deaths.start({ to: E, element, skill: 9, yaw: (n + m) * .7, force: .8, combo: 0, heavy: m % 2 === 0, last: m === 0, leads: m === 1 }, { B, shown: B.root.position, F, h, small: Math.min(1, Math.max(.4, .75 / h)) });
      assert.ok(deaths.keep(B, () => given++), 'the body stays while you go on');
      while (deaths.active && steps++ < 400) {
        deaths.settle(1 / 60); if (!deaths.active) break; beasts.update(1 / 60, steps / 60, camera); scene.updateMatrixWorld(true); deaths.draw(1 / 60, { reduced: n % 3 === 0 });
        assert.ok(B.body.frame.boneMatrices.every(Number.isFinite), id + ' ' + element);
        if (deaths.leaving(E)) { let y = 9; for (let i = 0; i < B.body.form.rig.n; i++) y = Math.min(y, B.body.mesh.localToWorld(v.fromArray(B.body.move.gp, i * 3)).y); low = Math.min(low, y); }
      }
      assert.ok(steps < 190, id + ' ' + element + ' is over in three seconds'); assert.equal(given, 1); assert.ok(low < .2 * h + .06, `${id} ${stage} ${element} lies on the ground, not in the air: ${low.toFixed(2)} of ${h.toFixed(2)}`);
      assert.equal(B.tick, own); assert.equal(B.touch, touch); assert.equal(B.body.mat.eb.ebEnd.value.x, 0); beasts.free(B);
    }
  }
});
