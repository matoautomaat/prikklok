// The three dust sheets in the ghost house: the model script puts them there, and nobody had given them a body. The list is the script's own, and from four sides you stop at them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createRace, newRunner } from '../../web/sky/sim.js'; import * as H from '../../web/sky/places/haunt.js';
test('every dust sheet of the ghost house stops you', () => {
  const Y = { AT: H.LEVEL.attic, G: H.LEVEL.ground, F1: H.LEVEL.first, B: H.LEVEL.cellar }, drawn = [...readFileSync(new URL('../../art/sky/haunt.py', import.meta.url), 'utf8').matchAll(/ghostsheet\('(\w+)', ([-\d.]+), ([-\d.]+), (\w+), ([\d.]+), ([\d.]+), ([\d.]+)\)/g)].map(m => ({ x: +m[2], z: +m[3], y: Y[m[4]], w: +m[5], h: +m[6], l: +m[7] })); assert.ok(drawn.length >= 3);
  const C = H.makeCourse({ level: 1 }); C.late?.(); const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }); let n = 0;
  for (const q of drawn) for (const [dx, dz, half] of [[1, 0, q.w], [-1, 0, q.w], [0, 1, q.l], [0, -1, q.l]]) {
    const x = q.x - dx * (half + 0.75), z = q.z - dz * (half + 0.75); if (C.solids.some(s => !s.gone && s.kind === 'box' && s.name !== 'sheet' && s.cy > q.y + 0.3 && s.cy - s.h < q.y + 1.2 && Math.abs(x - s.cx) < s.hx + 0.35 && Math.abs(z - s.cz) < s.hz + 0.35)) continue; // a wall or a cupboard stands there
    Object.assign(u, newRunner('me'), { x, y: q.y + 0.05, z, last: { x, y: q.y, z } }); W.t = 10; for (let i = 0; i < 60; i++) W.step({ me: { x: dx, z: dz, jump: false } }); n++;
    const to = (u.x - q.x) * dx + (u.z - q.z) * dz; assert.ok(to < -half * 0.6, `sheet at ${q.x}, ${q.z} walking ${dx},${dz}: you ended ${to.toFixed(2)} past its middle`);
  }
  assert.ok(n >= 8, n + ' ways tried');
});
