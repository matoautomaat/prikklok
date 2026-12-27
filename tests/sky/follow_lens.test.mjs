// Whoever walks with you in the snow quest never stays standing between the lens and you: on an upright phone you no longer saw yourself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createFollow } from '../../web/sky/echo/snow/follow.js';
const C = makeCourse({ level: 2 }), DT = 1 / 60;
const figure = () => { const f = { root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, r: .3, h: 1.6, place(x, y, z, a) { Object.assign(f.root.position, { x, y, z }); f.root.rotation.y = a; return f; }, fade() {}, lookAt() {} }; return f; };
for (const side of [-1, 1]) test(`standing still, from every side, you see yourself (${side < 0 ? 'she' : 'he'})`, () => {
  let hidden = 0, moves = 0, n = 0;
  for (let face = 0; face < 6.28; face += .785) for (let lens = 0; lens < 6.28; lens += .4) {
    const me = { x: -66, y: -2.4, z: -6, yaw: face, vx: 0, vz: 0, ground: true }, e = new Array(16).fill(0); e[0] = e[5] = e[10] = e[15] = 1; e[12] = me.x - Math.sin(lens) * 7; e[13] = me.y + 4; e[14] = me.z - Math.cos(lens) * 7;
    const F = createFollow({ C, me, w: { camera: { fov: 50, aspect: .46, matrixWorld: { elements: e } } }, say() {} }, figure(), { side });
    F.start({ x: me.x + Math.sin(face + Math.PI) * 2.4, y: me.y, z: me.z + Math.cos(face + Math.PI) * 2.4, yaw: face }); for (let i = 0; i < 300; i++) F.update(DT);
    const at = [F.b.x, F.b.z]; for (let i = 0; i < 120; i++) F.update(DT); moves = Math.max(moves, Math.hypot(F.b.x - at[0], F.b.z - at[1]));
    const dx = e[12] - me.x, dz = e[14] - me.z, u = ((F.b.x - me.x) * dx + (F.b.z - me.z) * dz) / 7, off = Math.abs((F.b.x - me.x) * dz - (F.b.z - me.z) * dx) / 7; n++; if (!F.hidden && u > .2 && off < .5) hidden++; F.dispose();
  }
  assert.equal(hidden, 0, hidden + ' of ' + n); assert.ok(moves < .3, 'stands still once it stands: ' + moves);
});
