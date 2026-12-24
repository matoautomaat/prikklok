// The quick map questions of a fight give the very same answers as the walking rules and the camera, on every fighting land.
import test from 'node:test'; import assert from 'node:assert/strict';
import { floorAt } from '../../web/sky/sim.js'; import { clear } from '../../web/sky/camera.js'; import { poseCourse } from '../../web/sky/kit.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
let s = 41; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
for (const land of ['isles', 'peak', 'castle']) test(land + ': floor and sight as in the slow way', async () => {
  const C = (await import('../../web/sky/places/' + land + '.js')).makeCourse(); C.late?.(); const g = combatGround(C); let blocked = 0, seen = 0, land0 = 0, none = 0;
  for (let i = 0; i < 40000; i++) {
    if (i % 400 === 0) poseCourse(C, 50 + i / 130);
    const h = i % 3 ? C.homes[Math.floor(rand() * C.homes.length)] : C.solids[Math.floor(rand() * C.solids.length)], at = () => { const x = (h.x ?? h.cx) + (rand() - .5) * 26, z = (h.z ?? h.cz) + (rand() - .5) * 26, y = (h.y ?? 0) + (rand() - .4) * 5; return { x, y, z }; }, a = at(), b = at();
    const f = floorAt(C, a.x, a.z, a.y + .15); assert.equal(g.floor(a.x, a.z, a.y), f); if (Number.isFinite(f)) { land0++; a.y = f; } else none++;
    const fb = floorAt(C, b.x, b.z, b.y + .15); if (Number.isFinite(fb)) b.y = fb;
    const v = clear(C, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1; assert.equal(g.visible(a, b), v); v ? seen++ : blocked++;
    if (v) assert.equal(g.visible(a, b, true), true);
  }
  assert.ok(blocked > 1000 && seen > 1000 && land0 > 1000 && none > 1000, [blocked, seen, land0, none].join());
});

// It used to stand still for ever when you leaned against a rock: the room round the rock hid you from every side.
for (const land of ['isles', 'peak', 'castle']) test(land + ': who leans against a wall is seen from the open side, not through the wall', async () => {
  const C = (await import('../../web/sky/places/' + land + '.js')).makeCourse(); C.late?.(); const g = combatGround(C); let near = 0, behind = 0;
  for (const s of C.solids.filter(s => s.kind === 'cyl' && s.r > 1.2 && s.h > 2 && !s.move && !s.through && !s.rail)) for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283, at = d => ({ x: s.cx + Math.sin(a) * d, y: s.cy - 1.5, z: s.cz + Math.cos(a) * d }), p = at(s.r + .27);
    const alone = C.near(p.x, p.z).filter(q => q !== s && q.kind !== 'land').length === 0; if (!alone) continue;
    if (g.visible(at(s.r + 3), p, true)) near++; if (g.visible(at(-s.r - 1), p, true)) behind++;
  }
  assert.equal(behind, 0); if (land === 'isles') assert.ok(near > 20, String(near));
});
