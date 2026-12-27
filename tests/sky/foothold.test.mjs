// Come back from a fall and stay standing: on every place you can stand on in the isles, also on the rim. Hands off after the fall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
import { createFoothold, firm } from '../../web/sky/echo/foothold.js';
import { makeCourse } from '../../web/sky/places/isles.js';

const C = makeCourse({ level: 2 }), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.clock = 0;
const still = { me: { x: 0, z: 0, jump: false, slide: false } };
function fallsAgain(at, repaired) { // stand there, fall, come back: how often do you fall again without touching anything?
  Object.assign(p, newRunner('me'), at); const foot = createFoothold(C); for (let i = 0; i < 6 && !p.ground; i++) W.step(still); if (!p.ground || p.ground.kind !== 'land' || Math.hypot(p.x - at.x, p.z - at.z) > 1) return -1; /* inside a cliff: nobody stands there */ if (repaired) foot.step(p); W.ev.length = 0;
  p.dead = 0.1; p.ground = null; p.fallsHere = 0; const was = p.falls; for (let i = 0; i < 900; i++) { W.step(still); W.ev.length = 0; if (repaired) foot.step(p); if (i > 60 && p.ground) break; if (p.falls - was > 2) break; } return p.falls - was - 1;
}
const rims = []; { let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; // the rims of the islands, from all sides
  for (const l of C.solids) if (l.kind === 'land') for (let i = 0; i < 90; i++) { const a = R() * 2 * Math.PI, dx = Math.sin(a), dz = Math.cos(a); let r = Math.hypot(l.hx, l.hz) + 2; while (r > 0 && l.sd(l.cx + dx * r, l.cz + dz * r) > 0.05) r -= 0.03; if (r <= 0) continue; const x = l.cx + dx * r, z = l.cz + dz * r, y = l.top(x, z); if (Math.abs(floorAt(C, x, z, y, 0.25) - y) < 0.05) rims.push({ x, y: y + 0.01, z }); } }

test('who falls off the rim of an isle is put back on firm ground and stays there', () => {
  let before = 0, n = 0; const after = [];
  for (const at of rims) { const old = fallsAgain(at, false); if (old < 0) continue; n++; if (old > 0) before++; if (fallsAgain(at, true) > 0) after.push(at); }
  assert(n > 1000, 'rims looked at: ' + n); assert(before > 0, 'without the repair somebody falls again, or this test looks at nothing');
  assert.deepEqual(after, [], `falls again: ${after.length} of ${n} (without the repair ${before})`);
});
test('firm ground is not a rim and not a hole', () => { const s = C.start; assert(firm(C, s.x, floorAt(C, s.x, s.z, s.y + 1), s.z)); assert.equal(firm(C, 5000, 0, 5000), null); });
