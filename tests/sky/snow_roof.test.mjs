// On the sky terrace of the palace of ice: what lies under the great roof is not drawn. Nothing you could see may be missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { build } from '../../web/sky/echo/snow/castle.js';
import { buildBridge } from '../../web/sky/echo/snow/bridge.js';
import { createSeen, under, LID } from '../../web/sky/echo/snow/seen.js';

const roofs = build('roofs'), skin = ['deck', 'spiral', 'front', 'crown', 'hall'].map(build), solid = [roofs, ...skin].map(g => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
let seed = 7; const any = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

test('what is called hidden really has the roof, or the palace, between it and your lens', () => {
  const ray = new THREE.Raycaster(), P = new THREE.Vector3(), E = new THREE.Vector3(); let n = 0, open = 0; const holes = [];
  for (let i = 0; i < 60; i++) {
    const c = [any(-14, 14), any(19.6, 25), any(-15, 11)], f = under(...c, 5); if (!f) continue;
    for (let j = 0; j < 40; j++) { P.set(any(-34, 34), any(0, 12), any(-32, 40)); if (!f(P.x, P.y, P.z)) continue; E.set(c[0] + any(-5, 5), c[1] + any(-4, 4), c[2] + any(-5, 5)); const d = P.clone().sub(E), l = d.length(); ray.set(E, d.normalize()); ray.far = l; n++; if (!ray.intersectObjects(solid, false).length) { open++; holes.push([E, P].map(v => v.toArray().map(q => +q.toFixed(1))).join(' > ')); } }
  }
  assert.ok(n > 150, n + ' looked at'); assert.equal(open, 0, `${open} of ${n} are open: ${holes.slice(0, 4).join(' | ')}`);
});
test('it saves something: the foot from the middle of the terrace, and the bridge', () => {
  const tris = g => g.index.count / 3, S = createSeen(), foot = new THREE.Mesh(build('foot')), all = tris(foot.geometry); S.add(foot); S.update({ x: 0, y: 20.1, z: -2 }, true); const now = foot.geometry.drawRange.count / 3; assert.ok(now < all * .5, `the foot ${now} of ${all}`);
  const B = buildBridge(true).map(g => new THREE.Mesh(g)), T = createSeen(), whole = B.reduce((n, o) => n + tris(o.geometry), 0); for (const o of B) T.add(o); for (let i = 0; i < 4; i++) T.update({ x: 0, y: 21, z: -2 }, true); const left = B.reduce((n, o) => n + o.geometry.drawRange.count / 3, 0); assert.ok(left < whole * .75, `the bridge ${left} of ${whole}`);
  T.update({ x: 0, y: 21, z: -2 }, false); assert.ok(B.every(o => o.geometry.drawRange.count === Infinity), 'and all of it again for a film');
});
test('from the ground nothing is called hidden', () => { assert.equal(under(0, 6, 20, 5), null); assert.equal(under(0, 14, 0, 5), null); assert.equal(under(60, 24, 0, 5), null); assert.ok(LID.lift > LID.y); });
test('nothing of the mirrored hall stands above its own floor: no grey bar before the door', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../../web/sky/echo/snow/castle_inside.js', import.meta.url), 'utf8'), line = src.split('\n').find(l => l.includes('only for the mirror')); assert.ok(line);
  assert.doesNotMatch(line, /, 4, (-?\d|WELL)|\[3\.8, 4\]/, 'the walls of the mirror begin at the floor (LOW), not under it'); assert.match(src, /LOW = GLASS \* 2 - Y0/); assert.ok((line.match(/LOW/g) || []).length >= 6);
});
