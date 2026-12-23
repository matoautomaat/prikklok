// WOLKENTUIN: back to a place where you have been (web/sky/echo/gates.js). Good ground everywhere, only where you have been, never out of
// something you are doing, and the cloud is always gone again within 2.5 seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { makeCourse as makePeak } from '../../web/sky/places/peak.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
import { emptyState } from '../../web/sky/echo/rules/core.js';
import { gatesOf, known, createGates, MOST, NEAR } from '../../web/sky/echo/gates.js';

const C = makeCourse(), KEYS = C.areas.map(a => a.key), started = (o = {}) => ({ ...structuredClone(emptyState()), started: true, ...o }), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// a game without a screen: its own clock, a real runner on the real land, and a list of what happened
function game({ areas = KEYS, state = started(), parts = {}, w = {}, land = C, scene = () => false, closed = () => false, x = -20, z = 26 } = {}) {
  const p = newRunner('me'), W = createRace({ course: land, runners: [p], countdown: 0 }), log = [], q = []; let now = 0;
  const set = (x, y, z, yaw) => { log.push([now, 'set', x, z]); Object.assign(p, { x, z, y: floorAt(land, x, z, y + 1), yaw, vx: 0, vy: 0, vz: 0, ground: null, last: null }); }; Object.assign(p, { x, z, y: floorAt(land, x, z, 1), ground: null });
  const nap = ms => new Promise(r => q.push([now + ms, r])), run = async ms => { for (const end = now + ms; now < end; now += 10) { for (const o of q.filter(o => o[0] <= now)) { q.splice(q.indexOf(o), 1); o[1](); } for (let i = 0; i < 8; i++) await null; } };
  const step = (s, I = { x: 0, z: 0 }) => { for (let i = 0; i < s * 60; i++) { W.step({ me: I }); W.ev.length = 0; } }; step(0.5);
  const G = createGates({ C: land, p, w, parts, set, nap, scene, closed, save: { areas }, store: { state, do() { throw new Error('asked the server'); } }, ui: { cloud: (v, quick) => log.push([now, v ? 'shut' : 'open', !!quick]) } });
  return { G, p, W, log, run, step, parts, get now() { return now; } };
}

test('every area of the home world has a place, and you come down well there', () => {
  const l = gatesOf(C); assert.deepEqual(l.map(q => q.area), KEYS);
  for (const q of l) {
    const id = q.area; assert.equal(C.areaAt(q.x, q.z).key, id); assert.ok(Math.abs(floorAt(C, q.x, q.z, q.y + 1) - q.y) < 0.05, `${id}: the ground is at ${floorAt(C, q.x, q.z, q.y + 1)}`);
    for (let i = 0; i < 24; i++) for (const r of [0.6, 1.2, 1.8]) { const f = floorAt(C, q.x + Math.sin(i / 24 * Math.PI * 2) * r, q.z + Math.cos(i / 24 * Math.PI * 2) * r, q.y + 1); assert.ok(Math.abs(f - q.y) < 0.2, `${id} is not flat: ${(f - q.y).toFixed(2)}`); }
    for (const h of C.homes) assert.ok(far(h, q) > h.r + 2, `${id}: in the home of ${h.id}`); for (const k of ['finds', 'stones', 'temples', 'spots', 'treasures', 'pads', 'wonders']) for (const o of C[k]) assert.ok(far(o, q) > 3.5, `${id}: beside ${k} ${o.id}`); for (const o of C.trials) assert.ok(far(o.start || o.door, q) > 8, `${id}: beside ${o.id}`);
  }
});
test('you stand still there, can walk on the way you look, and the lens has room behind you', () => {
  for (const q of gatesOf(C)) {
    const g = game(); Object.assign(g.p, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, ground: null }); g.step(1); assert.ok(g.p.ground && far(g.p, q) < 0.02 && Math.abs(g.p.y - q.y) < 0.05, q.area); assert.equal(C.areaAt(g.p.x, g.p.z).key, q.area);
    const dx = Math.sin(q.yaw), dz = Math.cos(q.yaw); g.step(0.8, { x: dx, z: dz }); assert.ok(far(g.p, q) > 3.5 && g.p.ground && !g.p.falls, `${q.area}: ${far(g.p, q).toFixed(1)} m on`);
    for (let r = 0.5; r <= 4.5; r += 0.25) { const x = q.x - dx * r, z = q.z - dz * r, y = q.y + 1.5 + r * 0.25; for (const s of C.near(x, z)) if (s.kind !== 'land' && Math.abs(x - s.x) < (s.hx ?? s.r) + 0.2 && Math.abs(z - s.z) < (s.hz ?? s.r) + 0.2) assert.ok(y > s.y || y < s.y - s.h, `${q.area}: ${s.look} before the lens`); else if (s.kind === 'land') assert.ok(s.sd(x, z) > 0 || s.top(x, z) < y || s.y - s.h > y, `${q.area}: a hill before the lens`); }
  }
});
test('the land itself may say where, and a place that is in the air is left out', () => {
  const wide = makeCourse({ south: true, west: true }), l = gatesOf(wide); assert.deepEqual(l.map(q => q.area), wide.areas.map(a => a.key)); assert.equal(l[0], wide.gates[0]);
  const odd = Object.create(C); odd.gates = [{ area: 'meadow', x: 0, y: 0, z: -30, yaw: 0 }, { area: 'grove', x: 0, y: 0, z: 400, yaw: 0 }, { area: 'nowhere', x: 0, y: 0, z: -30, yaw: 0 }, { area: 'falls', x: 8, y: 9, z: -57, yaw: 0 }]; assert.deepEqual(gatesOf(odd).map(q => q.area), ['meadow']);
  const peak = makePeak({ level: 2 }); peak.key = 'peak'; assert.deepEqual(gatesOf(peak), []); delete peak.key; assert.deepEqual(gatesOf(peak), []); // it has a camp too
});
test('known: what the phone remembers, and on a new phone what your own progress proves', () => {
  assert.deepEqual(known(C, [], emptyState()), []); assert.deepEqual(known(C, ['ember', 'castle', 'camp'], started()), ['camp', 'ember']); assert.deepEqual(known(C, undefined, undefined), []); assert.deepEqual(known(C, [], started()), ['camp']);
  const of = (l, k) => l.find(q => q.area === k).id, s = started({ back: { [of(C.finds, 'grove')]: 1, gone_find: 5 }, cats: [of(C.cats, 'falls'), 'k_castle1'], treasures: [of(C.treasures, 'ember')], trials: { [of(C.trials, 'crags')]: { n: 1 } }, temples: { 'moon.hard': { n: 1 } } });
  assert.deepEqual(known(C, ['resto'], s), ['camp', 'grove', 'falls', 'ember', 'crags', 'moon', 'resto']); const areas = ['camp']; known(C, areas, s); assert.deepEqual(areas, ['camp']); assert.equal(emptyState().roads[0], 'meadow'); // that road is open for everybody: it proves nothing
});
test('only where you have been, and not where you stand', () => {
  const g = game({ areas: ['camp', 'grove'] }); assert.equal(g.G.why('grove'), null); assert.equal(g.G.why('ember'), 'new'); assert.equal(g.G.why('castle'), 'new'); assert.equal(g.G.why(), 'new'); assert.equal(g.G.place('ember').area, 'ember'); assert.equal(g.G.place('castle'), null);
  const q = g.G.place('grove'); Object.assign(g.p, { x: q.x + 3, y: q.y, z: q.z }); assert.equal(g.G.why('grove'), 'here'); g.p.x = q.x + NEAR + 1; assert.equal(g.G.why('grove'), null); assert.equal(game({ state: started({ started: false }), areas: ['camp', 'grove'] }).G.why('grove'), 'first');
});
test('never out of a fight, a trial, a race, a flight or a ride', async () => {
  for (const [no, parts] of [['fight', { duel: { on: true } }], ['fight', { arena: { on: true } }], ['fight', { combat: { on: true } }], ['trial', { trials: { on: true } }], ['trial', { trials: { run: { id: 'run_grove' } } }], ['race', { resto: { race: { on: true } } }], ['race', { resto: { race: { busy: true } } }], ['flight', { travel: { busy: true } }]]) { const g = game({ parts }); assert.equal(g.G.why('falls'), no); assert.equal(await g.G.go('falls'), no); assert.deepEqual(g.log, []); }
  for (const [no, o] of [['flight', { glide: true }], ['flight', { ground: null, air: 1 }], [null, { ground: null, air: 0.1 }], ['ride', { rail: true }], ['ride', { vine: {} }], ['ride', { ground: { giant: true, cx: 0, cy: 0, cz: 0, px: 0, py: 0, pz: 0 } }], ['ride', { ground: { cx: 0, cy: 1.05, cz: 0, px: 0, py: 1, pz: 0 } }], ['wait', { dead: 0.2 }], ['wait', { stun: 0.2 }]]) { const g = game(); Object.assign(g.p, o); assert.equal(g.G.why('falls'), no, JSON.stringify(o)); }
  assert.equal(game({ scene: () => true }).G.why('falls'), 'wait'); const g = game(); g.step(0.1, { x: 0, z: 0, jump: true }); assert.equal(g.G.why('falls'), 'flight'); g.step(2); assert.equal(g.G.why('falls'), null);
});
test('a hop: the cloud, down on the ground, the cloud away; half a second when the ground stands', async () => {
  const g = game({ w: { ground: async () => true } }); let r = 'busy'; g.G.go('crags').then(v => { r = v; }); await g.run(100); assert.ok(g.G.on); assert.equal(g.G.why('falls'), 'wait'); assert.equal(await g.G.go('falls'), 'wait'); await g.run(500);
  assert.equal(r, null); assert.ok(!g.G.on); assert.deepEqual(g.log.map(q => q[1]), ['shut', 'set', 'open']); assert.ok(g.log[2][0] <= 400, g.log[2][0] + ' ms'); assert.equal(g.log[0][2], false); const q = g.G.place('crags'); g.step(1); assert.ok(far(g.p, q) < 0.05 && g.p.ground && !g.p.falls); assert.equal(g.G.why('crags'), 'here');
});
test('ground that never comes, or fails: after 2.5 seconds you play on', async () => {
  for (const [ground, first] of [[() => new Promise(() => {}), null], [async () => true, () => new Promise(() => {})]]) { const g = game({ w: { ground }, parts: first ? { resto: { first } } : {} }); let r = 'busy'; g.G.go('resto').then(v => { r = v; }); await g.run(MOST - 200); assert.equal(r, 'busy'); await g.run(300); assert.equal(r, null); assert.ok(g.log.at(-1)[0] <= MOST, g.log.at(-1)[0] + ' ms'); assert.equal(g.log.at(-1)[1], 'open'); }
  for (const ground of [async () => { throw new Error('no'); }, () => { throw new Error('no'); }, undefined]) { const g = game({ w: { ground } }); let r = 'busy'; g.G.go('resto').then(v => { r = v; }); await g.run(600); assert.equal(r, null); assert.equal(g.log.at(-1)[1], 'open'); }
});
test('something begins while the cloud comes: you stay, and the cloud goes', async () => {
  const g = game(); let r = 'busy'; g.G.go('ember').then(v => { r = v; }); await g.run(100); g.parts.duel = { on: true }; await g.run(400); assert.equal(r, 'fight'); assert.deepEqual(g.log.map(q => q[1]), ['shut', 'open']); assert.ok(!g.G.on);
});
test('from a bench you get up first; who stays seated stays there', async () => {
  const village = { busy: true }, g = game({ parts: { village } }); let r = 'busy'; g.G.go('ember').then(v => { r = v; }); await g.run(600); assert.deepEqual(g.log.map(q => q[1]), ['shut']); village.busy = false; await g.run(500); assert.equal(r, null); assert.equal(g.log[1][1], 'set');
  const h = game({ parts: { resto: { busy: true } } }); h.G.go('ember').then(v => { r = v; }); await h.run(MOST); assert.equal(r, 'ride'); assert.deepEqual(h.log.map(q => q[1]), ['shut', 'open']);
});
test('the game is closed on the way: nothing is touched any more', async () => {
  let shut = false; const g = game({ closed: () => shut }); g.G.go('ember'); await g.run(100); shut = true; await g.run(MOST); assert.deepEqual(g.log.map(q => q[1]), ['shut']);
});
test('the hop of the game itself goes the same way, quick and without a list', async () => {
  const g = game({ areas: [] }); let r = 'busy'; g.G.land({ x: 1, y: 2.2, z: 13 }).then(v => { r = v; }); await g.run(600); assert.equal(r, null); assert.equal(g.log[0][2], true); assert.ok(far(g.p, { x: 1, z: 13 }) < 0.01);
});
