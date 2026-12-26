// WOLKENTUIN: beside a cliff the lens looks over the edge (sight.js), and a sprint does not carry you into the great ship. node --test tests/sky/sight.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createSight, hidden } from '../../web/sky/sight.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { berth, moor, onShip, outline } from '../../web/sky/places/wharf.js';
import { DT, createRace, floorAt, newRunner } from '../../web/sky/sim.js';

const C = makeCourse({ level: 1 }); C.late?.(); moor(C); const B = berth(C.harbour);
const lens = (x, y, z) => { const c = new T.PerspectiveCamera(54, 2, 0.1, 500); c.position.set(x, y, z); return c; }, seen = (c, at) => !hidden(C, at.x, at.y + 1.1, at.z, c.position.x, c.position.y, c.position.z);
test('you drop between the cliff and the ship: the lens rises until it sees you, turns with it, and never jumps', () => {
  for (const down of [3, 4, 5]) {
    const at = { x: 22, y: 2.7 - down, z: -39.6 }, { see } = createSight({ C }); let c, was = 0; const back = () => { c = lens(22, at.y + 3.6, -39.6 + 7); c.lookAt(at.x, at.y + 1.1, at.z); }; back(); assert.equal(seen(c, at), false, down + ' m down: hidden without it');
    for (let i = 0; i < 36; i++) { back(); const k = see(c, at, DT); assert.ok(Math.abs(k - was) < 0.12, 'no jump ' + (k - was)); was = k; } assert.ok(seen(c, at), down + ' m down: seen within .6 s'); const q = new T.Vector3(at.x, at.y + 1.1, at.z).project(c); assert.ok(Math.abs(q.x) < 0.02 && Math.abs(q.y) < 0.02, 'you stay where you were in the picture');
  }
});
test('a whole fall beside the cliff: hidden for a tenth of a second at most', () => {
  const { see } = createSight({ C }), at = { x: 22, y: 2.7, z: -39.6, vx: 0, vy: 0, vz: 0 }; let base = at.y, gone = 0, bare = 0; for (let i = 0; i < 50; i++) { at.vy -= 27 * DT; at.y += at.vy * DT; base += (at.y - base) * Math.min(1, DT * 9); const c = lens(22, Math.max(base + 3.6, 4), -32.6); c.lookAt(at.x, at.y + 1.1, at.z); if (at.y > -7 && !seen(c, at)) bare++; see(c, at, DT); if (at.y > -7 && !seen(c, at)) gone++; } assert.ok(bare > 15, 'without it: ' + bare); assert.ok(gone <= 6, 'with it: ' + gone);
});
test('it does nothing where you are seen, and goes softly back', () => {
  const at = { ...C.start }, { see } = createSight({ C }), c = lens(at.x, at.y + 3.6, at.z + 7), p = c.position.clone(); assert.equal(see(c, at, DT), 0); assert.ok(c.position.equals(p)); const low = { x: 22, y: -2, z: -39.6 }; for (let i = 0; i < 40; i++) see(lens(22, 1.6, -32.6), low, DT); assert.ok(see.now > 0.3); let was = see.now; for (let i = 0; i < 240; i++) { const k = see(lens(22, 1.6, -32.6), low, DT, false); assert.ok(k <= was + 1e-9 && was - k < 0.06); was = k; } assert.equal(was, 0);
});
test('a sprint never gets you into the hull of the ship, from any side, with a jump or without', () => {
  let n = 0; for (const v of [2.08, 2.4]) for (let a = 0; a < 360; a += 8) for (const jump of [false, true]) { const th = a * Math.PI / 180, x = B.x + Math.sin(th) * 15, z = B.z + Math.cos(th) * 15, y = floorAt(C, x, z, 4); if (y < -1e8) continue; n++;
    const p = Object.assign(newRunner('me'), {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: -Math.sin(th), z: -Math.cos(th), jump: false, slide: false, use: false, runScale: v }; Object.assign(p, { x, y, z });
    for (let i = 0; i < 150 && !(p.dead > 0); i++) { I.jump = jump && i > 25 && i < 45; W.step({ me: I }); W.ev.length = 0; const [sx, sz] = onShip(B, p.x, p.z); assert.ok(!(outline(sx, sz) < -0.45 && p.y < B.y - 0.3 && p.y > B.y - 2.5), `in the hull: ${v} ${a} ${jump}`); } } assert.ok(n > 80);
});
