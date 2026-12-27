// The demons that climb out of the lava or drop from the wall (home.enter; echo/nav.js: comes, show): only the picture moves, they end exactly where they stand, soon, and nobody fights one on its way.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { actor, comes, show } from '../../web/sky/echo/nav.js';
import { YARDS } from '../../web/sky/echo/rules/keep_places.js';
const LAVA = -7, body = () => { const at = []; return { at, place(x, y, z) { at.push([x, y, z]); }, walk() {}, lookAt() {}, fade() {}, root: { visible: false } }; };
import { LAVA as REAL } from '../../web/sky/places/demon.js';
test('the lava is where the demons climb from', () => { assert.equal(REAL, LAVA); assert.match(readFileSync(new URL('../../web/sky/echo/keep/foes.js', import.meta.url), 'utf8'), /lava: -7 /); });
test('up out of the lava over the edge, or down from above, and there it stands', () => {
  for (const y of YARDS.filter(q => q.enter)) for (const [slot, dx, dz] of [[0, 0, 0], [3, 1.7, 1.2], [7, -2.2, .4]]) {
    const B = body(), b = { x: y.x + dx, y: y.y, z: y.z + dz, yaw: 0, vx: 0, vz: 0, v: 0, w: 0, run: 5, J: {} }, o = actor({ wild: { slot }, home: { ...y, lava: LAVA }, B, b }); comes(o); let t = 0; for (; t < 3 && (o.come > 0 || !B.at.length); t += 1 / 60) show(o, 1 / 60); show(o, 1 / 60);
    assert.ok(t < 2.4, `${y.id} takes ${t}`); assert.deepEqual(B.at.at(-1), [b.x, b.y, b.z]); const [x0, y0, z0] = B.at[0];
    if (y.enter === 'lava') { assert.ok(y0 < LAVA + .05 && Math.max(Math.abs(x0 - y.x), Math.abs(z0 - y.z)) > y.half * .7 && Math.hypot(x0 - y.x, z0 - y.z) > y.half + 1, y.id); } else assert.ok(y0 > y.y + 7, y.id);
    let worst = 0; for (let i = 1; i < B.at.length; i++) worst = Math.max(worst, Math.hypot(...B.at[i].map((v, k) => v - B.at[i - 1][k]))); assert.ok(worst < .5, `${y.id} jumps ${worst}`);
  }
  assert.ok(YARDS.filter(q => q.enter === 'lava').length > 2 && YARDS.filter(q => q.enter === 'wall').length > 1);
});
test('whoever has no such home stands there at once, and a fight waits for who is on its way', () => { const B = body(), b = { x: 1, y: 2, z: 3, yaw: 0, vx: 0, vz: 0, v: 0, w: 0, run: 5, J: {} }, o = actor({ wild: { slot: 0 }, home: { x: 0, y: 2, z: 0 }, B, b }); comes(o); show(o, 1 / 60); assert.deepEqual(B.at, [[1, 2, 3]]);
  for (const f of ['aggro', 'integration']) assert.match(readFileSync(new URL(`../../web/sky/combat/${f}.js`, import.meta.url), 'utf8'), /!\(o\.come > 0\)/); });
