// The homes of the visitors in the world, without a screen: the real place, the real rules, the real server core in memory. Somebody walks and
// presses what the button offers. What it looks like is for the eye; whether it can always be finished is for this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HABITAT, stepsOf } from '../../web/sky/echo/rules/habitat.js';
import { DAY } from '../../web/sky/echo/rules/clock.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt } from '../../web/sky/sim.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createHabitat } from '../../web/sky/echo/habitat.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

const DT = 1 / 20;
async function world({ steps = 0, full = false } = {}) {
  const db = memoryDb({ data: null, demo: true }), core = createCore(db), clock = { t: Date.UTC(2026, 0, 5, 12) }, run = (action, args) => core.run({ staff: 'me', action, args, now: clock.t });
  await run('hello', {}); clock.t += 900; await run('start', { species: 'bambas' });
  const C = makeCourse(), me = { ...C.start, vx: 0, vz: 0 }, said = [], played = [], rings = [], live = new Set(); let subs = [], online = true, state = null, calls = 0;
  const fresh = async () => { clock.t += 400; const a = await run('hello', {}); state = { started: true, homes: a.homes ?? db.S.players.me.homes, creatures: Object.values(db.S.creatures) }; for (const f of subs) f(); };
  const store = { get state() { return state; }, now: () => clock.t, on(f) { subs.push(f); return () => { subs = subs.filter(q => q !== f); }; }, async do(action, args) { calls++; await null; if (!online) throw Object.assign(new Error('network'), { code: 'network' }); clock.t += 400; let a; try { a = await run(action, args); } catch (e) { throw Object.assign(new Error(e.message), { code: e.code || e.message }); } await fresh(); return a; } };
  await fresh(); if (full) state.creatures = Array.from({ length: 60 }, (_, i) => ({ id: 'x' + i, species: 'mosso' }));
  const beasts = { load: async () => {}, make(species, stage) { const B = { root: new THREE.Group(), species, stage, busy: false, did: [], mood() {}, do(n) { B.did.push(n); }, place(x, y, z) { B.root.position.set(x, y, z); }, walk() {}, lookAt() {}, fade(v) { B.seen = v; }, glow() {} }; live.add(B); return B; }, free(B) { live.delete(B); } };
  const U = { time: { value: 0 }, night: { value: 0 }, fogNear: { value: 60 }, fogFar: { value: 220 }, fogCol: { value: new THREE.Color('#cfe') } }, look = { U, tier: 'medium', toon: () => new THREE.MeshBasicMaterial({ vertexColors: true }) };
  const w = { scene: new THREE.Scene() }, t = Object.assign((k, v) => k + (v?.n ? ':' + v.n : ''), { of: q => q[0], lang: 'nl' }), ui = { say: (x, o) => said.push([x, o?.icon]) }, audio = { play: (n, o) => { played.push([n, o]); } };
  let stop = false; const H = createHabitat({ C, w, p: me, me, beasts, ui, audio, fx: { burst() {} }, look, store, t, land: 'isles', busy: () => stop }), O = H.homes.find(o => o.id === 'porsela');
  const at = (x, z) => { me.x = x; me.z = z; me.y = floorAt(C, x, z, 3); }, wait = async (s, end = () => false) => { for (let i = 0; i < s / DT; i++) { H.update(DT); clock.t += DT * 1000; if (i % 3 === 0) await new Promise(r => setImmediate(r)); if (end()) return true; } return end(); };
  const go = async (x, z, pace = 4) => { const n = Math.max(1, Math.ceil(Math.hypot(x - me.x, z - me.z) / (pace * DT))), a = me.x, b = me.z; for (let i = 1; i <= n; i++) { at(a + (x - a) * i / n, b + (z - b) * i / n); H.update(DT); clock.t += DT * 1000; if (i % 3 === 0) await new Promise(r => setImmediate(r)); } };
  const press = async id => { assert.ok(await wait(1, () => H.near?.id === id), `offers ${id}, not ${H.near?.id}`); H.near.use(); await wait(0.3); };
  return { C, H, O, me, at, go, wait, press, said, played, live, db, run, clock, w, store, fresh, line: v => { online = v; }, stop: v => { stop = v; }, get calls() { return calls; }, get state() { return state; } };
}
const row = HABITAT.porsela;
async function toShells(G) { for (const [x, z] of row.steps[0].marks) await G.go(x, z); await G.go(-20.3, 36.4); }
async function turnIt(G) { const [x, z] = row.steps[1].parts[0].at; await G.go(x + 0.2, z - 1.6); await G.press('porsela.t0'); await G.press('porsela.t0'); }
const spotAt = i => row.steps[2].spots[i].at;
async function sing(G, tune = row.steps[2].tune) { for (const i of tune) { const [x, z] = spotAt(i); await G.go(x + (i ? 0.7 : 0.7), z - 0.9); await G.press('porsela.s' + i); } }

test('the whole visit from a new save, with the button only', async () => {
  const G = await world(); await G.wait(1.5, () => !!G.O.art); assert.ok(G.O.art, 'the art is built'); await G.wait(2);
  const near = G.H.nearest(); assert.equal(near.id, 'porsela'); assert.ok(near.name && Number.isFinite(near.x + near.y + near.z));
  await toShells(G); await G.wait(0.5); assert.equal(G.O.i, 1, 'the tracks brought you there'); assert.ok(G.O.v, 'somebody is there');
  await turnIt(G); assert.equal(G.O.i, 2); assert.ok(G.O.kept.water < 1); await G.wait(12); assert.equal(G.O.kept.water, 1, 'the water stays');
  await sing(G); assert.equal(G.O.i, 3); await G.wait(8, () => G.H.near?.id === 'porsela.join'); assert.equal(G.H.near?.id, 'porsela.join', 'it came to you');
  assert.equal(G.db.S.players.me.homes.porsela.s, 3); assert.ok(!Object.values(G.db.S.creatures).some(c => c.species === 'porsela'));
  G.H.near.use(); await G.wait(4); assert.equal(Object.values(G.db.S.creatures).filter(c => c.species === 'porsela').length, 1); assert.equal(G.O.v, null, 'the visitor went along'); assert.equal(G.live.size, 0);
  assert.ok(G.said.some(q => q[1] === 'friend')); assert.equal(G.H.nearest(), null, 'nobody waits any more'); await G.wait(4); assert.equal(G.O.kept.flower, 1);
  const top = floorAt(G.C, -9.3, 48.9, 2); assert.ok(top > -1.2, 'the leaves carry you: ' + top);
  G.clock.t += DAY * 2; await G.fresh(); await G.go(-20.3, 36.4); await G.wait(3); assert.ok(G.O.v, 'somebody else of its kind visits on another day'); assert.equal(G.O.visit, 1); assert.equal(G.O.kept.water, 1); assert.equal(G.O.kept.flower, 1); assert.ok(stepsOf(row, 1).length < 4);
  G.H.dispose(); assert.equal(G.live.size, 0);
});

test('a wrong shell only gets you another, slower look; nothing goes back', async () => {
  const G = await world(); await G.wait(1.5, () => !!G.O.art); await toShells(G); await turnIt(G);
  await sing(G, [1]); assert.equal(G.O.i, 2); assert.equal(G.O.slow, 1); assert.ok(await G.wait(14, () => !!G.O.demo), 'it shows it again'); await G.wait(16, () => !G.O.demo); assert.ok(G.played.filter(q => q[0] === 'note').length >= 3);
  await sing(G); assert.equal(G.O.i, 3); assert.equal(G.db.S.players.me.homes.porsela.s, 3);
});

test('leave, a fight, no line, a reload: it goes on where you were', async () => {
  const G = await world(); await G.wait(1.5, () => !!G.O.art); await toShells(G); G.line(false); await turnIt(G); assert.equal(G.O.i, 2, 'it goes on without a line'); await sing(G); assert.equal(G.O.i, 3); await G.wait(8, () => G.H.near?.id === 'porsela.join');
  G.H.near.use(); await G.wait(1); await new Promise(r => setTimeout(r, 7000)); await G.wait(1); assert.ok(G.O.v, 'it is still there'); assert.ok(G.said.some(q => q[1] === 'offline')); assert.equal(G.db.S.players.me.homes.porsela.s, 1);
  G.line(true); await G.wait(6); assert.equal(G.db.S.players.me.homes.porsela.s, 3, 'what you did arrives in order');
  G.stop(true); await G.wait(0.3); assert.equal(G.H.near, null, 'in a fight nothing is offered'); G.stop(false); await G.wait(8, () => !!G.H.near); assert.equal(G.H.near.id, 'porsela.join');
  await G.go(G.C.start.x, G.C.start.z - 20); await G.wait(1); assert.equal(G.O.v, null, 'far away nobody walks'); await G.go(-20.3, 36.4); await G.wait(8, () => G.H.near?.id === 'porsela.join'); assert.equal(G.H.near?.id, 'porsela.join');
});

test('a full basket: it waits, and says so', async () => {
  const G = await world(); await G.wait(1.5, () => !!G.O.art); await toShells(G); await turnIt(G); await sing(G); await G.wait(8, () => G.H.near?.id === 'porsela.join'); G.state.creatures = Array(60).fill({ species: 'mosso' }); const n = G.calls; G.H.near.use(); await G.wait(1); assert.equal(G.calls, n); assert.ok(G.O.v && G.said.some(q => q[0].startsWith('hab.full')));
});

test('a visitor is nobody the fight knows', async () => {
  const G = await world(); await G.wait(1.5, () => !!G.O.art); await toShells(G); await G.wait(1); const b = G.O.v.b; assert.equal(b.tag, 'visitor'); assert.ok(!('hp' in G.O.v) && !('wild' in G.O.v)); assert.equal(G.O.v.id, 'visitor.porsela'); void createNav;
});
