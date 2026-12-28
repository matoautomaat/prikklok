// The hedge of Bellwater has a few low dips, so that you see far: with a double jump you get over it there and off the world. That is allowed, as long as it always ends well: alone, with a friend beside you, and with a clock running.
// Each time over the hedge and down, five times in a row: you are put back on firm ground of the land, you stay standing there, and you can walk on.
import test from 'node:test'; import assert from 'node:assert/strict';
import { moor } from '../../../web/sky/places/wharf.js'; import { rimAt } from '../../../web/sky/places/rim.js'; import { createRace, newRunner, inside, DT } from '../../../web/sky/sim.js'; import { makeCourse } from '../../../web/sky/places/bellwater.js';
const { sin, cos, PI, hypot } = Math, C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle;
const wall = a => { for (let r = 60; r < 330; r += .25) if (rimAt(C, T.x + sin(a) * r, T.z + cos(a) * r) < 0) return r; return 0; };
const CASES = { alone: () => {}, 'with a friend': (W, me) => { const f = newRunner('you'); f.remote = true; Object.assign(f, { x: me.x + 1.5, y: me.y, z: me.z }); W.runners.push(f); }, 'with a clock': W => { W.timed = true; }, 'online with a clock': W => { W.timed = W.online = true; } };
for (const [name, set] of Object.entries(CASES)) test(`Bellwater, ${name}: over the hedge and off the world, and you are safely back`, () => {
  let over = 0; const bad = [], where = new Set();
  for (const deg of [50, 50.5, 51, 51.5, 90, 269.5, 270, 309]) for (const back of [5, 7, 9]) { const a = deg * PI / 180, r = wall(a); assert.ok(r, `hedge at ${deg}`); const x = T.x + sin(a) * (r - back), z = T.z + cos(a) * (r - back), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false }, step = () => { C.tend?.(p); W.step({ me: I }); W.ev.length = 0; };
    const put = () => { Object.assign(p, { x, y: 1, z, vx: 0, vy: 0, vz: 0, ground: null, dead: 0, calm: 0, back: 0 }); I.x = I.z = 0; I.jump = false; for (let i = 0; i < 30; i++) step(); }; Object.assign(p, { x, y: 1, z }); set(W, p);
    for (let k = 0; k < 5; k++) { put(); const was = p.falls; I.x = sin(a); I.z = cos(a); let t = 0; for (; t < 9 && p.falls === was; t += DT) { const u = t % 1.4; I.jump = u < .2 || u > .38 && u < .6; if (p.y < -4) I.jump = false; step(); } if (p.falls === was) break; over++; where.add(deg);
      I.x = I.z = 0; I.jump = false; for (let i = 0; i < 4 / DT; i++) step(); const say = `${deg} degrees from ${back} m, time ${k + 1}: at ${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)}`;
      if (p.falls !== was + 1 || p.dead > 0 || !p.ground || p.y < -3) { bad.push(say + ' not standing'); break; } if (inside(C, p.x, p.y, p.z)) bad.push(say + ' in a wall');
      const g = [p.x, p.z]; I.x = -sin(a); I.z = -cos(a); for (let i = 0; i < 1.5 / DT; i++) step(); I.x = I.z = 0; for (let i = 0; i < 1 / DT; i++) step(); if (p.falls !== was + 1 || hypot(p.x - g[0], p.z - g[1]) < 1) bad.push(say + ' cannot walk on'); } }
  assert.ok(over >= 20, `${over} times over the hedge, at ${[...where]}`); assert.deepEqual(bad, []);
});
