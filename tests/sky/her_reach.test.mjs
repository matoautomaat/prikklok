// WOLKENTUIN: a princess who walks with you stands within reach when you stand still, so that "Carry" (carry.js, REACH) is there without looking for her.
//   node --test tests/sky/her_reach.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createPack } from '../../web/sky/echo/pack.js';
import { REACH } from '../../web/sky/echo/carry.js';

const DT = 1 / 60;
function stage(person) {
  const C = makeCourse({}); poseCourse(C, 0); const nav = createNav(C), me = { ...C.start, vx: 0, vz: 0 }, made = [];
  const beasts = { ready: () => true, load: () => Promise.resolve(), free() {}, make(id, stage) { const B = { id, stage, r: .3, h: 1.6, busy: false, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, visible: true }, place(x, y, z, yaw) { Object.assign(B.root.position, { x, y, z }); B.root.rotation.y = yaw; }, walk() {}, do() {}, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }; made.push(B); return B; } };
  const pack = createPack({ W: { ev: [], t: 0 }, C, w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav, beasts, me, person, say: () => {} }); let t = 0;
  const run = (sec, vx = 0, vz = 0) => { for (let i = 0; i < sec * 60; i++) { t += DT; me.vx = vx; me.vz = vz; me.x += vx * DT; me.z += vz * DT; const f = nav.floor(me.x, me.z, me.y + .5); if (f > -1e9) me.y = f; pack.update(DT, t); } };
  return { C, nav, me, pack, run, far: () => { const o = pack.list[0]; return Math.hypot(o.b.x - me.x, o.b.z - me.z); } };
}
const open = (S, x, z) => { const y = S.nav.floor(x, z, 9); return y > -1e9 && S.nav.free(x, y + .3, z, .8, null) ? y : null; };

test('you walk and stand still, or a fight is over: within five seconds she is near enough to be taken in your arms', () => {
  const S = stage(true), { me, pack, run } = S; pack.set([{ id: 'apple', species: 'apple', stage: 0, temper: 'calm' }]); run(3); let n = 0, late = [];
  for (let x = -24; x <= 26; x += 5) for (let z = -16; z <= 32; z += 6) {
    const y = open(S, x, z); if (y === null || S.nav.floor(x, z, 9) < -.5) continue; Object.assign(me, { x, y, z }); run(3);
    for (const fight of [false, true]) { if (fight) { pack.calm(true); run(4); pack.calm(false); } run(5); n++; if (S.far() > REACH) late.push([x, z, fight, +S.far().toFixed(1)]); }
  }
  assert.ok(n > 60, n + ' places'); assert.ok(late.length <= n * .04, late.length + ' of ' + n + ': ' + JSON.stringify(late)); pack.dispose?.();
});
