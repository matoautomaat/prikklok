// A spell that carries you takes you over the ground, never through it: on the real shore of Skerrok, across its three humps of rock, with the real walking.
// Before, 15, 49 and 54 drew a straight line under the hump: the walking put you out 15 to 33 metres away and the fight was over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, ROCKS } from '../../web/sky/places/skerry.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { load } from './tools/hunt-giants.mjs';
import { isUltimate } from '../../web/sky/echo/rules/spells.js';

const C = makeCourse(), g = C.guards.find(q => q.id === 'skerrok'), s = lairSpot(g);
function shore(id) {
  const p = Object.assign(newRunner('me'), { x: g.stand.x, y: g.stand.y, z: g.stand.z, yaw: g.stand.yaw, ground: true });
  const setup = { version: HUNT_VERSION, map: C.seed, land: 'skerry', seed: 5, stats: { hp: 900, skills: [id], ranks: { [id]: 3 }, family: 'sword' }, charge: {}, animals: [{ id: 'skerrok', species: 'skerrok', boss: 'skerrok', level: 40 }] };
  return { p, D: beginOpen({ do: async () => ({}) }, { C, player: p, ticket: { hunt: 'h', at: 1760000000000, setup }, animals: [{ id: 'skerrok', ...s }], at: 1760000000000 }) };
}
// From one side of a hump to a giant on the other side. -> how high the way went
function cross(id, rock, angle, side) {
  const { p, D } = shore(id), F = D.F, e = F.primary, at = (r, a) => { const x = rock.x + Math.sin(a) * r, z = rock.z + Math.cos(a) * r; return { x, z, y: C.ground(x, z) }; };
  Object.assign(p, at(3.7, angle), { vx: 0, vy: 0, vz: 0 }); Object.assign(e, at(3.1, angle + side)); p.yaw = Math.atan2(e.x - p.x, e.z - p.z); F.hero.charge[id] = isUltimate(id) ? 400 : 999; // with all three of an ultimate it is its film (finale-full.test.mjs), and nobody runs
  let high = 0, went = 0, own = 0, busy = 0, n = 0, on = false; const where = `${id} rock ${ROCKS.indexOf(rock)} angle ${angle.toFixed(1)} side ${side}`;
  for (; n < 330 && !F.result; n++) {
    e.stun = 9; const was = { x: p.x, z: p.z }; D.advance(n === 2 ? { x: 0, z: 0, skill: id, held: id } : { x: 0, z: 0 }); on ||= F.hero.action?.skill === id;
    const step = Math.hypot(p.x - was.x, p.z - was.z), top = F.floor(p.x, p.z, p.y + 2); went += step; if (F.hero.action?.skill === id) { own += step; busy++; } high = Math.max(high, p.y);
    assert.ok(step < 1.9, `${where}: ${step.toFixed(1)} m in one step at ${n}`); assert.ok(p.y > top - .12, `${where}: ${(top - p.y).toFixed(2)} m inside the rock at ${n}`);
  }
  if (!on) return null; // 49 and 60 ask for somebody in sight
  assert.notEqual(F.result, 'escape', where); assert.ok(p.ground && Math.abs(p.y - C.ground(p.x, p.z)) < .05, where + ' ends on its feet'); return { high, went, own, busy };
}
for (const id of [15, 49, 54, 60]) test(`spell ${id}: across every hump you stay on the ground`, () => {
  let high = 0, went = 0, own = 0, busy = 999, cast = 0;
  for (const rock of ROCKS) for (let a = 0; a < 6.2; a += .9) for (const side of [Math.PI, 2.2, -2.2, 1.3, -1.3]) { const q = cross(id, rock, a, side); if (!q) continue; cast++; high = Math.max(high, q.high); went = Math.max(went, q.went); own = Math.max(own, q.own); busy = Math.min(busy, q.busy); }
  assert.ok(cast >= 20, `${id} was cast ${cast} times`);
  if (id !== 60) assert.ok(high > .9 && went > 3, `${id} really went over a hump: ${high.toFixed(2)} high, ${went.toFixed(1)} m`); else assert.ok(busy > 60 && own < .5, `60 stands still while it lasts: ${own.toFixed(2)} m in ${busy} steps`); // afterwards a giant may lean on you: no boss is ever held, so it walks
});
test('the fights in which it happened: nobody is put down somewhere else', async () => {
  const { fight } = await load();
  for (const [seed, above, gear] of [[13, 3, 0], [1, 6, 1], [1, 3, 4]]) {
    let was = null, far = 0; fight('skerrok', 'good', { seed, above, gear, watch: F => { const p = F.player; if (was) far = Math.max(far, Math.hypot(p.x - was.x, p.z - was.z)); was = { x: p.x, z: p.z }; } });
    assert.ok(far < 2.2, /* Cold Lines runs up to 2.03 m a step in one straight line past a giant that stands far off; a jump elsewhere is more */ `fight ${seed} ${above} ${gear}: ${far.toFixed(1)} m in one step`);
  }
});
