// The quick map questions of a fight give the very same answers as the walking rules and the camera, on every fighting land.
import test from 'node:test'; import assert from 'node:assert/strict';
import { floorAt } from '../../web/sky/sim.js'; import { clear } from '../../web/sky/camera.js'; import { poseCourse } from '../../web/sky/kit.js';
import { big } from '../../web/sky/camera.js';
import { combatGround, wall } from '../../web/sky/combat/profile_ground.js';
let s = 41; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
for (const land of ['isles', 'peak', 'castle', 'haunt']) test(land + ': floor and sight as in the slow way', async () => {
  const M = (await import('../../web/sky/places/' + land + '.js')).makeCourse, C = M(), D = M(); C.late?.(); D.late?.(); const g = combatGround(C); let blocked = 0, seen = 0, land0 = 0, none = 0;
  for (const s of D.solids) if (wall(s) && !big(s) && !s.gone) s.lens = true; // the short walls that only a fight knows: the slow way is told on a map of its own that they count
  for (let i = 0; i < 15000; i++) {
    if (i % 400 === 0) { poseCourse(C, 50 + i / 130); poseCourse(D, 50 + i / 130); }
    const h = i % 3 ? C.homes[Math.floor(rand() * C.homes.length)] : C.solids[Math.floor(rand() * C.solids.length)], at = () => { const x = (h.x ?? h.cx) + (rand() - .5) * 26, z = (h.z ?? h.cz) + (rand() - .5) * 26, y = (h.y ?? 0) + (rand() - .4) * 5; return { x, y, z }; }, a = at(), b = at();
    const f = floorAt(C, a.x, a.z, a.y + .15); assert.equal(g.floor(a.x, a.z, a.y), f); if (Number.isFinite(f)) { land0++; a.y = f; } else none++;
    const fb = floorAt(C, b.x, b.z, b.y + .15); if (Number.isFinite(fb)) b.y = fb;
    const v = clear(D, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1; assert.equal(g.visible(a, b), v); v ? seen++ : blocked++;
    if (v) assert.equal(g.visible(a, b, true), true);
  }
  assert.ok(blocked > 1000 && seen > 1000 && land0 > 1000 && none > 1000, [blocked, seen, land0, none].join());
});

// It used to stand still for ever when you leaned against a rock: the room round the rock hid you from every side.
test('isles: who leans against a wall is seen from the open side, not through the wall', async () => {
  const C = (await import('../../web/sky/places/isles.js')).makeCourse(); C.late?.(); const g = combatGround(C); let near = 0, blind = 0, behind = 0;
  for (const s of C.solids.filter(s => s.kind === 'cyl' && big(s) && s.h > 2 && !s.move)) for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283, at = d => { const x = s.cx + Math.sin(a) * d, z = s.cz + Math.cos(a) * d; return { x, z, y: g.floor(x, z, s.cy - s.h + .4) }; };
    const you = at(s.r + .27), open = at(s.r + 3), hid = at(-s.r - 1); if (![you, open, hid].every(q => Number.isFinite(q.y) && s.cy - q.y >= 2)) continue;
    if (C.near(you.x, you.z).some(q => q !== s && q.kind !== 'land' && q.cy > you.y + 1)) continue; // something else beside it
    if (g.visible(open, you, true)) near++; else blind++;
    if (g.visible(hid, you, true)) behind++;
  }
  assert.ok(near > 20, String(near)); assert.equal(blind, 0); assert.equal(behind, 0);
});

// A dash went through a rail of 2.2 m beside a drop, and through the wall beside a door: too short to be in the way of the lens.
for (const [land, least] of [['castle', 10], ['haunt', 40]]) test(land + ': a rail or a short piece of wall holds in a fight, from both sides and in every place of it', async () => {
  const C = (await import('../../web/sky/places/' + land + '.js')).makeCourse(); C.late?.(); const { visible } = combatGround(C); let n = 0;
  for (const s of C.solids) { if (!wall(s) || big(s) || s.gone || s.rail || s.through || s.move) continue; n++; const long = s.hx > s.hz, yaw = s.turns ? s.cyaw : 0, co = Math.cos(yaw), si = Math.sin(yaw), y = s.cy - Math.min(s.h, 1.2) / 2 - 1;
    for (const u of [-.95, -.5, 0, .5, .95]) { const at = f => { const a = long ? u * s.hx : f, b = long ? f : u * s.hz; return { x: s.cx + a * co + b * si, y, z: s.cz - a * si + b * co }; }, w = (long ? s.hz : s.hx) + .5; assert.ok(!visible(at(-w), at(w)) && !visible(at(w), at(-w)), `through ${s.name || 'a wall'} at ${s.cx.toFixed(1)},${s.cz.toFixed(1)}`); } }
  assert.ok(n >= least, n + ' of them');
});
