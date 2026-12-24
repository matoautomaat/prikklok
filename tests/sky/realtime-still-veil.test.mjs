// Stiltevijver (44): the grey round you fills the whole picture, on a phone and on the widest screen, near and far. No GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createKit } from '../../web/sky/combat/spell_kit.js';
import { still } from '../../web/sky/combat/view_spell_3_still.js';

test('the veil has no edge inside the picture', () => {
  for (const aspect of [390 / 844, 844 / 390, 1717 / 900, 21 / 9]) for (const away of [5, 9, 16]) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, aspect, .1, 500); camera.position.set(1.5, 4, away); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(true);
    const kit = createKit({ scene, camera, you: {} }), look = still(kit); kit.H = { still: { until: 99 } }; kit.F = { t: 1, enemies: [] };
    look.event({ stage: 'start', rank: 1, at: { x: 0, y: 0, z: 0 } }); for (let i = 0; i < 40; i++) { kit.start(); look.step(1 / 60); }
    const sheet = scene.getObjectByName('spell-still'), P = sheet.geometry.attributes.position, v = new T.Vector3(), n = 41, ring = []; assert.ok(sheet.visible);
    for (let i = P.count - n; i < P.count - 1; i++) { v.fromBufferAttribute(P, i).project(camera); ring.push([v.x, v.y]); }
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // every corner lies inside the outer ring
      let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) inside = !inside; }
      assert.ok(inside, `corner ${x} ${y} at ${aspect.toFixed(2)}, ${away} m`);
    }
  }
});
