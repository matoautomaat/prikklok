import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';

// Offset the stick targets along the local road normal, including at the bends.
function lane(pts, offset) {
  return pts.map(([x, y, z], i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
    const dx = b[0] - a[0], dz = b[2] - a[2], k = offset / Math.hypot(dx, dz);
    return [x + dz * k, y, z - dx * k];
  });
}

test('the marked Isles roads can be walked a metre to either side in both directions', () => {
  const C = makeCourse({ level: 2 });
  for (const trail of C.trails) for (const reverse of [false, true]) for (const side of [-1, 1]) {
    const path = lane(reverse ? [...trail.pts].reverse() : trail.pts, side);
    const p = newRunner('me'), race = createRace({ course: C, runners: [p], countdown: 0 });
    const [x, y, z] = path[0];
    Object.assign(p, { x, y: y + 0.1, z });
    for (let i = 0; i < 18; i++) race.step({ me: { x: 0, z: 0 } });
    for (const [tx, , tz] of path.slice(1)) {
      const distance = () => Math.hypot(tx - p.x, tz - p.z);
      for (let step = 0; distance() >= 0.7 && step < 8 / DT; step++) {
        const d = Math.max(1.15, distance());
        race.step({ me: { x: (tx - p.x) / d, z: (tz - p.z) / d } });
        assert.ok(!p.dead && !p.falls);
      }
      assert.ok(distance() < 0.7, `${trail.from}–${trail.to} stuck at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
    }
  }
});
