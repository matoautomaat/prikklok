// Owner, wish 27: "this dark green should be walkable". The low bank round Bellwater is ground like the lawn: walk up it, over it and back, all round, without a step or a ditch; only at its far side something stops you.
// In the other big lands the rim is a hedge, but between lawn and hedge there is no ditch either where you stick. node --test tests/sky/rim_walk.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRace, newRunner, DT } from '../../web/sky/sim.js'; import { moor } from '../../web/sky/places/wharf.js'; import { rimAt, isBank } from '../../web/sky/places/rim.js';
const { sin, cos, hypot, PI, max, abs, round } = Math;
// stuck: in how many of 120 directions you may end up somewhere you cannot walk straight back from (a gate, rocks, the open sea: no ditch)
for (const [land, stuckMax] of Object.entries({ bellwater: 4, castle: 6, haunt: 4, fair: 1, park: 1, skerry: 2, peak: 8 })) test(`${land}: out to the rim and back, all round`, async () => {
  const { makeCourse } = await import(`../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle;
  const ground = (x, z) => { let y = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && !s.wall && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y; };
  const p = newRunner('me'), I = { x: 0, z: 0, jump: false, slide: false, use: false }, W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), R = () => hypot(p.x - T.x, p.z - T.z);
  const stuck = [], short = [], fell = [], steps = []; let n = 0;
  for (let i = 0; i < 120; i++) { const a = (i + 0.37) * PI / 60, s = sin(a), c = cos(a), at = r => ground(T.x + s * r, T.z + c * r), deg = round(a * 180 / PI); let w = 0; for (let r = 30; r < 460 && !w; r += 0.5) if (rimAt(C, T.x + s * r, T.z + c * r) < 0) w = r; if (!w) continue;
    let r0 = w - 14; while (r0 < w - 3 && !(at(r0) > -3 && at(r0) < 2.5)) r0 += 0.5; if (r0 >= w - 3) continue; const x = T.x + s * r0, z = T.z + c * r0, y = at(r0);
    Object.assign(p, newRunner('me')); Object.assign(p, { x, y: y + 0.05, z, last: { x, y, z } }); I.x = I.z = 0; C.tend?.(p); for (let k = 0; k < 15; k++) W.step({ me: I }); if (!p.ground || hypot(p.x - x, p.z - z) > 0.7) continue; n++;
    I.x = s; I.z = c; let low = 9, far = 0, jolt = 0, last = p.y; for (let t = 0; t < 7 && !(p.dead > 0); t += DT) { W.step({ me: I }); low = Math.min(low, p.y); far = max(far, R()); if (p.ground) jolt = max(jolt, abs(p.y - last)); last = p.y; }
    if (low < -6 || p.dead > 0) { fell.push(deg); continue; } if (jolt > 0.4) steps.push(`${deg}: ${jolt.toFixed(2)}`); if (far < w + 4) short.push(deg);
    I.x = -s; I.z = -c; for (let t = 0; t < 9 && R() > r0 + 1; t += DT) W.step({ me: I }); if (R() > r0 + 1.5) stuck.push(`${deg} (${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)})`); }
  assert.ok(n > 30, `${n} directions`); assert.ok(stuck.length <= stuckMax, `you cannot come back at ${stuck.length} of ${n}: ${stuck.join(' ')}`);
  if (isBank(land)) { assert.ok(n > 100, `${n} directions`); assert.deepEqual(fell, [], 'off the world'); assert.deepEqual(steps, [], 'a step'); assert.ok(short.length <= 5, `the bank stops you at ${short}`); }
});
