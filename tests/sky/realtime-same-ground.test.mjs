// The service replays a fight on a ground of its own, without the homes of the visitors, the village or the boat.
// So the phone must fight on that ground too, or a win beside a home is refused.
import assert from 'node:assert/strict';
import test from 'node:test';
import { sameGround } from '../../web/sky/combat/same_ground.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { moor, spots, signed } from '../../web/sky/places/wharf.js';
import { plates } from '../../web/sky/echo/harbour.js';
import { LANDS } from '../../web/sky/courses.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { beginCombat, beginOpen } from '../../web/sky/combat/profile_record.js';
import { serverEngine } from '../../web/sky/combat/profile_server.js';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { createNav } from '../../web/sky/echo/nav.js';

const moored = C => { if (C.known) C.known(() => moor(C)); else moor(C); return C; }; // the quay and its signs stand there in the real page too (main.js): since the monsters step in, this fight walks past one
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
  const C = moored(kept ? sameGround(makeCourse()) : makeCourse()), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = 1760000000000, n = 0;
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

test('the quay and the great ship are there in a fight too: the service puts down the same wood', () => {
  const at = (C, f) => { const H = C.harbour, s = Math.sin(H.yaw), c = Math.cos(H.yaw), l = []; for (let b = -4; b < 14; b += 0.5) for (let a = -14; a <= 14; a += 0.5) l.push(f(C, H.x + a * c + b * s, H.z + b * c - a * s, H.y + 3)); return l; };
  for (const make of [makeCourse, peak, castle]) {
    const phone = sameGround(make({ level: 2 })), service = make(); moor(service); service.late?.(); // profile_replay.js
    phone.known(() => moor(phone)); phone.late?.(); phone.more(body(phone.harbour.x, phone.harbour.y, phone.harbour.z)); phone.apart(true);
    const n = phone.solids.length; phone.known(() => moor(phone)); assert.equal(phone.solids.length, n, 'once is enough');
    assert.deepEqual(at(phone, floorAt), at(service, floorAt)); assert.ok(Math.abs(floorAt(phone, phone.harbour.x, phone.harbour.z, 4) - phone.harbour.y) < 0.01, 'you stand on the quay');
  }
  for (const here of LANDS) { const H = makeCourse().harbour, l = plates(H, here); assert.deepEqual(l.map(({ key, ...q }) => q), signed(here) ? spots(H) : [], 'a sign for every other land and a pole for every sign, or neither'); }
});

test('what came into the world by another way than C.more is a guest too: your furniture, a singing stone, the creature in the sky', () => {
  const C = sameGround(makeCourse({ level: 2 })), like = q => ({ ...body(q[0], q[1], q[2]), cx: q[0], cy: q[1] + 1.5, cz: q[2], gone: false }), p = C.spots[4], chair = like([p.x, p.y, p.z]), away = like([p.x + 1, p.y, p.z]); away.gone = true;
  createNav(C).solid(chair); createNav(C).solid(away);                                       // echo/home.js
  const c = C.wonders.find(q => q.kind === 'choir').stones[0], stone = like(c); C.near(c[0], c[2]).push(stone); // echo/wonders.js, stay
  const bird = like([0, 90, 0]); C.movers.push(bird);                                        // echo/wonders.js, the giant
  const own = C.solids.map(s => !!s.gone), high = floorAt(C, p.x, p.z, p.y + 1.5);
  C.apart(true); assert.deepEqual([chair, stone, bird, away].map(s => s.gone), [true, true, true, true]); assert.deepEqual(C.solids.map(s => !!s.gone), own, 'the course itself stays as it is');
  assert.ok(floorAt(C, p.x, p.z, p.y + 1.5) < high, 'your feet no longer stand on the chair');
  C.apart(false); assert.deepEqual([chair, stone, bird, away].map(s => s.gone), [false, false, false, true]);
});

test('the great door of the mountain: when you opened it, it is open for the service too, and only there', async () => {
  const db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = 1760000000000, n = 0, asked;
  const store = { async do(action, args) { now += 300; if (action === 'hunt') asked = args; return core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify({ rid: 'door-' + ++n, ...args })), now, roll: .3 }); } };
  await store.do('start', { species: 'porsela' }); await store.do('hero', { enter: true });
  for (const open of [false, true]) {
    const C = sameGround(peak({ level: 2 })); C.known(() => moor(C)); C.late(); if (open) C.door.s.gone = true; // echo/peak.js
    const h = C.homes.find(q => q.id === 'pk_moon11'), D = C.door.s, wild = (() => { for (;; now += 60000) { const q = wildsAt(now + 300, C.homes).find(o => o.home === h.id); if (q) return q; } })();
    const me = newRunner('me'), at = (x, z) => ({ x, y: floorAt(C, x, z, h.y + 1), z }), foe = at(D.x + 1, D.z + 4); Object.assign(me, at(D.x + 1, D.z + (open ? -2.5 : 7)));
    const fight = await beginCombat(store, { C, W: null, land: 'peak', player: me, enemies: [{ id: wild.id, species: wild.species, ...foe, yaw: 0 }] }); // with the door shut nobody sees the other: 'far'
    assert.equal(asked.open, open || undefined); assert.equal(fight.F.frame, 0);
    for (let i = 0; i < 90; i++) fight.step({ x: 0, z: open ? (i < 45 ? 1 : -1) : 0 });
    if (open) assert.ok(Math.abs(me.z - D.z) < 4); await fight.retreat(); C.apart(false); now += 7 * 60000;
  }
});

test('a fight in the open world through the great door: the page says that it is open, and the win counts', async () => {
  for (const told of [true, false]) {
    const db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = 1760000000000, n = 0;
    const store = { async do(action, args) { now += 300; if (action === 'huntEnd' && !told) delete args.open.door; return core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify({ rid: 'gate-' + ++n, ...args })), now, roll: .3 }); } };
    await store.do('start', { species: 'porsela' }); await store.do('hero', { enter: true }); db.S.players.me.hero.level = 45;
    const C = sameGround(peak({ level: 2 })); C.known(() => moor(C)); C.late(); C.door.s.gone = true;
    const h = C.homes.find(q => q.id === 'pk_moon11'), D = C.door.s, wild = (() => { for (;; now += 60000) { const q = wildsAt(now + 300, C.homes).find(o => o.home === h.id); if (q) return q; } })();
    const me = newRunner('me'), at = (x, z) => ({ x, y: floorAt(C, x, z, h.y + 1), z }), foe = at(D.x + 1, D.z + 4); Object.assign(me, at(D.x + 1, D.z - 2.5), { ground: true });
    const a = await store.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: [wild.id] });
    const fight = beginOpen(store, { C, W: null, player: me, ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: wild.id, ...foe, yaw: 0 }], at: now }); assert.equal(fight.open.door, true);
    for (let i = 0; i < 6000 && !fight.F.result; i++) { const e = fight.F.primary, x = e.x - me.x, q = e.z - me.z, d = Math.hypot(x, q) || 1; fight.step({ x: d > 1.4 ? x / d : 0, z: d > 1.4 ? q / d : 0, attack: i % 9 === 0 }); }
    assert.equal(fight.F.result, 'win'); now += fight.F.frame * 17 + 2000;
    if (told) assert.equal((await fight.finish()).won, true); else await assert.rejects(fight.finish(), 'without the word the service has a shut door there: this test really looks at it');
  }
});

// Found in the second round of play: a fight between the stones that sing (echo/wonders.js) was won and refused. They stand only in the lists of C.near.
const lone = (x, y, z, r) => ({ kind: 'cyl', look: 'none', surf: 'normal', x, y: y + 1.5, z, r, h: 1.6, yaw: 0, cx: x, cy: y + 1.5, cz: z, px: x, py: y + 1.5, pz: z, cyaw: 0, pyaw: 0, gone: false, ragged: 0 });
const slip = (C, s) => { const seen = new Set(); for (let x = -3; x <= 3; x += 3) for (let z = -3; z <= 3; z += 3) { const l = C.near(s.x + x, s.z + z); if (!seen.has(l)) { seen.add(l); if (!l.includes(s)) l.push(s); } } };
for (const kept of [true, false]) test(kept ? 'a stone that stands only in the grid is not there in a fight either: the win counts' : 'and that one was refused too', async () => {
  const C = moored(kept ? sameGround(makeCourse()) : makeCourse()), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = 1760000000000, n = 0;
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
