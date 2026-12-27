// The hidden princesses: what somebody says is read also when they stand beside you or behind the camera. Then the balloon hangs at their side of the picture.
//   node --test tests/sky/tales_side.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
const el = () => { const c = new Set(), e = { style: {}, kids: [], offsetWidth: 200, offsetHeight: 60, classList: { toggle: (n, on) => (on ? c.add(n) : c.delete(n)), contains: n => c.has(n) }, append(...l) { e.kids.push(...l); }, remove() {} }; return e; };
globalThis.document = { createElement: el, head: el() };
const { createTalk } = await import('../../web/sky/echo/tales/talk.js');
for (const [W, H] of [[390, 844], [844, 390]]) test(`${W}x${H}: she is heard from every side, and only near by`, () => {
  Object.assign(globalThis, { innerWidth: W, innerHeight: H }); const camera = new THREE.PerspectiveCamera(60, W / H, .1, 500); camera.position.set(0, 3, 6); camera.lookAt(0, 1.5, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const layer = el(), K = createTalk({ ui: { layer: () => layer }, t: { lang: 'en', of: l => l[0] }, w: { camera }, me: { x: 0, y: 0, z: 0 } });
  const at = (x, z) => { K.say({ x, y: 1.6, z }, ['Hello there', '你好'], 5); K.update(.01); const b = layer.kids.at(-1), [px, py] = (b.style.transform || '').match(/-?[\d.]+/g)?.map(Number) || []; return { on: b.classList.contains('is-on'), side: b.classList.contains('is-side'), px, py }; };
  const front = at(0, -2); assert.ok(front.on && !front.side); assert.ok(Math.abs(front.px - W / 2) < 3);
  for (const [x, z, right] of [[9, 2, true], [-9, 2, false], [3, 9, true], [-3, 9, false]]) { const q = at(x, z); assert.ok(q.on && q.side, `${x},${z}`); assert.equal(q.px > W / 2, right, `${x},${z}: ${q.px}`); assert.ok(q.px - 100 >= 0 && q.px + 100 <= W && q.py - 60 >= (H > W ? 200 : 154) && q.py < H * .62, `${q.px},${q.py}: free of the quest line and the round buttons`); }
  assert.ok(!at(0, 25).on, 'too far to hear'); K.dispose();
});
