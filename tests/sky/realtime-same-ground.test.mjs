// The service replays a fight on a ground of its own, without the homes of the visitors, the village or the boat.
// So the phone must fight on that ground too, or a win beside a home is refused.
import assert from 'node:assert/strict';
import test from 'node:test';
import { sameGround } from '../../web/sky/combat/same_ground.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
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
  C.more(body(h.x, h.y - 0.5, h.z + 2.3, 0.5));
  Object.assign(me, { x: h.x, y: floorAt(C, h.x, z, h.y + 1), z });
  const D = await beginCombat(store, { C, W: null, land: 'isles', player: me, enemies: [{ id: wild.id, species: wild.species, x: h.x, y: h.y, z: h.z, yaw: 0 }] });
  for (let i = 0; i < 3000 && !D.F.result; i++) { const e = D.F.primary, x = e.x - me.x, q = e.z - me.z, d = Math.hypot(x, q) || 1; D.step({ x: d > 1.4 ? x / d : 0, z: d > 1.4 ? q / d : 0, attack: i % 9 === 0 }); }
  assert.equal(D.F.result, 'win'); now += D.F.frame * 17 + 2000;
  if (kept) assert.equal((await D.finish()).won, true); else await assert.rejects(D.finish());
});

// Found in the second round of play: a fight between the stones that sing (echo/wonders.js) was won and refused. They stand only in the lists of C.near.
const lone = (x, y, z, r) => ({ kind: 'cyl', look: 'none', surf: 'normal', x, y: y + 1.5, z, r, h: 1.6, yaw: 0, cx: x, cy: y + 1.5, cz: z, px: x, py: y + 1.5, pz: z, cyaw: 0, pyaw: 0, gone: false, ragged: 0 });
const slip = (C, s) => { const seen = new Set(); for (let x = -3; x <= 3; x += 3) for (let z = -3; z <= 3; z += 3) { const l = C.near(s.x + x, s.z + z); if (!seen.has(l)) { seen.add(l); if (!l.includes(s)) l.push(s); } } };
for (const kept of [true, false]) test(kept ? 'a stone that stands only in the grid is not there in a fight either: the win counts' : 'and that one was refused too', async () => {
  const C = kept ? sameGround(makeCourse()) : makeCourse(), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = 1760000000000, n = 0;
  const store = { async do(action, args) { now += 300; return core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify({ rid: 'stone-' + ++n, ...args })), now, roll: .3 }); } };
  await store.do('start', { species: 'porsela' }); await store.do('hero', { enter: true });
  const wild = wildsAt(now + 300, C.homes).find(q => q.home.startsWith('meadow')), h = C.homes.find(q => q.id === wild.home), z = h.z + 3.4, me = newRunner('me'), stone = lone(h.x, h.y - .5, h.z + 2.3, .5);
  slip(C, stone); assert.ok(C.near(stone.x, stone.z).includes(stone), 'it stands there'); Object.assign(me, { x: h.x, y: floorAt(C, h.x, z, h.y + 1), z });
  const D = await beginCombat(store, { C, W: null, land: 'isles', player: me, enemies: [{ id: wild.id, species: wild.species, x: h.x, y: h.y, z: h.z, yaw: 0 }] });
  assert.equal(C.near(stone.x, stone.z).includes(stone), !kept);
  for (let i = 0; i < 3000 && !D.F.result; i++) { const e = D.F.primary, x = e.x - me.x, q = e.z - me.z, d = Math.hypot(x, q) || 1; D.step({ x: d > 1.4 ? x / d : 0, z: d > 1.4 ? q / d : 0, attack: i % 9 === 0 }); }
  assert.equal(D.F.result, 'win'); now += D.F.frame * 17 + 2000;
  if (kept) { assert.equal((await D.finish()).won, true); C.apart(false); assert.ok(C.near(stone.x, stone.z).includes(stone), 'and it is back'); } else await assert.rejects(D.finish());
});
test('who wraps the grid in the middle of a fight loses nothing after it', () => {
  const C = sameGround(makeCourse()), a = lone(54, 2, -20, .5), b = lone(54, 2, -20, .4), was = C.near; C.near = (x, z) => [...was(x, z), a];
  assert.ok(C.near(54, -20).includes(a)); C.apart(true); assert.ok(!C.near(54, -20).includes(a));
  const mid = C.near; C.near = (x, z) => [...mid(x, z), b]; assert.ok(!C.near(54, -20).includes(b)); assert.ok(C.near(54, -20).length);
  C.apart(false); const l = C.near(54, -20); assert.ok(l.includes(a) && l.includes(b));
});
