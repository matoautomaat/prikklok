// The service replays a fight on a ground of its own, without the homes of the visitors, the village or the boat.
// So the phone must fight on that ground too, or a win beside a home is refused.
import assert from 'node:assert/strict';
import test from 'node:test';
import { sameGround } from '../../web/sky/combat/same_ground.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { moor, spots } from '../../web/sky/places/wharf.js';
import { plates } from '../../web/sky/echo/harbour.js';
import { LANDS } from '../../web/sky/courses.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { serverEngine } from '../../web/sky/combat/profile_server.js';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';

const body = (x, y, z, r = 0.9) => ({ kind: 'cyl', look: 'none', x, y: y + 1.5, z, r, h: 1.6 });

test('what was put in the world later is gone during a fight and back after it', () => {
  const C = sameGround(makeCourse()), n = C.solids.length, a = C.more(body(54, 2, -20)), shut = C.more(body(50, 2, -20)); shut.gone = true;
  C.apart(true); assert.equal(a.gone, true);
  const during = C.more(body(52, 2, -20)); assert.equal(during.gone, true, 'and what comes in the middle of it waits too');
  C.apart(true); C.apart(false);
  assert.equal(a.gone, false); assert.equal(during.gone, false); assert.equal(shut.gone, true, 'what was away already stays away');
  C.apart(true); a.away(); C.apart(false); assert.equal(a.gone, true, 'taken away in the middle of it: gone for good');
  shut.away(); during.away(); assert.equal(C.solids.length, n);
});

test('the walls of the mountain are known to the service and stay where they are', () => {
  const C = sameGround(peak()), before = new Set(C.solids); C.late();
  const walls = C.solids.filter(s => !before.has(s)), gone = walls.map(s => !!s.gone); assert.ok(walls.length > 10);
  C.apart(true); assert.deepEqual(walls.map(s => !!s.gone), gone); C.apart(false);
});

for (const kept of [true, false]) test(kept ? 'a win with a stone of a home in between counts' : 'and without this it was refused (so this test really looks at it)', async () => {
  const C = kept ? sameGround(makeCourse()) : makeCourse(), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = 1760000000000, n = 0;
  const store = { async do(action, args) { now += 300; return core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify({ rid: 'ground-' + ++n, ...args })), now, roll: .3 }); } };
  await store.do('start', { species: 'porsela' });  await store.do('hero', { enter: true });
  const wild = wildsAt(now + 300, C.homes).find(q => q.home.startsWith('meadow')), h = C.homes.find(q => q.id === wild.home), z = h.z + 3.4, me = newRunner('me');
  C.more(body(h.x, h.y - 0.5, h.z + 1.8, 0.5));
  Object.assign(me, { x: h.x, y: floorAt(C, h.x, z, h.y + 1), z });
  const D = await beginCombat(store, { C, W: null, land: 'isles', player: me, enemies: [{ id: wild.id, species: wild.species, x: h.x, y: h.y, z: h.z, yaw: 0 }] });
  for (let i = 0; i < 3000 && !D.F.result; i++) { const e = D.F.primary, x = e.x - me.x, q = e.z - me.z, d = Math.hypot(x, q) || 1; D.step({ x: d > 1.4 ? x / d : 0, z: d > 1.4 ? q / d : 0, attack: i % 9 === 0 }); }
  assert.equal(D.F.result, 'win'); now += D.F.frame * 17 + 2000;
  if (kept) assert.equal((await D.finish()).won, true); else await assert.rejects(D.finish());
});

test('the quay and the great ship are there in a fight too: the service puts down the same wood', () => {
  const at = (C, f) => { const H = C.harbour, s = Math.sin(H.yaw), c = Math.cos(H.yaw), l = []; for (let b = -4; b < 14; b += 0.5) for (let a = -14; a <= 14; a += 0.5) l.push(f(C, H.x + a * c + b * s, H.z + b * c - a * s, H.y + 3)); return l; };
  for (const make of [makeCourse, peak, castle]) {
    const phone = sameGround(make({ level: 2 })), service = make(); moor(service); service.late?.(); // profile_replay.js
    phone.known(() => moor(phone)); phone.late?.(); phone.more(body(phone.harbour.x, phone.harbour.y, phone.harbour.z)); phone.apart(true);
    const n = phone.solids.length; phone.known(() => moor(phone)); assert.equal(phone.solids.length, n, 'once is enough');
    assert.deepEqual(at(phone, floorAt), at(service, floorAt)); assert.ok(Math.abs(floorAt(phone, phone.harbour.x, phone.harbour.z, 4) - phone.harbour.y) < 0.01, 'you stand on the quay');
  }
  for (const here of LANDS) { const H = makeCourse().harbour, l = plates(H, here); assert.deepEqual(l.map(({ key, ...q }) => q), spots(H), 'a sign for every other land, and a pole for every sign'); }
});
