// The leg under the old quarry of the giants' mountain: ten metres of rock on the grass that you walked straight into. From every side you stop at it, and nobody lives in it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRace, newRunner } from '../../web/sky/sim.js'; import { makeCourse } from '../../web/sky/places/peak.js';
const { sin, cos, hypot, PI } = Math, X = -36.35, Z = 21; // the middle, and how wide it is drawn at your knees: 4.8 (measured in the picture)
test('you walk round the leg of the quarry, not into it', () => {
  const C = makeCourse({ level: 1 }); C.late?.(); const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }); let n = 0;
  for (let k = 0; k < 36; k++) { const a = k * PI / 18, s = sin(a), c = cos(a), x = X + s * 8.5, z = Z + c * 8.5; Object.assign(u, newRunner('me'), { x, y: .1, z, last: { x, y: 0, z } }); W.t = 10; let least = 99; for (let i = 0; i < 160; i++) { W.step({ me: { x: -s, z: -c, jump: false } }); if (u.y < 1.2) least = Math.min(least, hypot(u.x - X, u.z - Z)); } if (least > 8.4) continue; n++; assert.ok(least > 4.9, `${k * 10} degrees: ${least.toFixed(2)} from the middle`); assert.ok(u.y < 6 && u.y > -1, `${k * 10} degrees: you ended at ${u.y.toFixed(1)}`); }
  assert.ok(n >= 24, n + ' sides'); for (const k of ['homes', 'finds', 'spots', 'stones', 'treasures', 'guards']) for (const q of C[k] || []) if (q.y > -1 && q.y < 12) assert.ok(hypot(q.x - X, q.z - Z) > 5.6, `${k} ${q.id}`);
});
