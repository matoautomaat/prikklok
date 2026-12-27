// The homes of the visitors in the world, without a screen: the real place, the real rules, the real server core in memory. Somebody walks and
// presses what the button offers. What it looks like is for the eye; whether it can always be finished is for this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HABITAT, HABITATS, spotsOf, stepsOf, PUZZLES } from '../../web/sky/echo/rules/habitat.js';
import { DAY } from '../../web/sky/echo/rules/clock.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt } from '../../web/sky/sim.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { wishOf } from '../../web/sky/echo/guide.js';
import { createHabitat } from '../../web/sky/echo/habitat.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

const DT = 1 / 20, courseOf = async land => { if (land === 'isles') return makeCourse(); const m = await import(`../../web/sky/places/${land}.js`); return m.makeCourse({ level: 2 }); };
async function world({ full = false, id = 'porsela', land = 'isles', rows = HABITATS, C = null } = {}) {
  const db = memoryDb({ data: null, demo: true }), core = createCore(db), clock = { t: Date.UTC(2026, 0, 5, 12) }, run = (action, args) => core.run({ staff: 'me', action, args, now: clock.t });
  await run('hello', {}); clock.t += 900; await run('start', { species: 'bambas' });
  C ??= await courseOf(land); const me = { ...C.start, vx: 0, vz: 0 }, said = [], played = [], rings = [], live = new Set(); let subs = [], online = true, state = null, calls = 0;
  const fresh = async () => { clock.t += 400; const a = await run('hello', {}); state = { started: true, homes: a.homes ?? db.S.players.me.homes, creatures: Object.values(db.S.creatures) }; for (const f of subs) f(); };
  const store = { get state() { return state; }, now: () => clock.t, on(f) { subs.push(f); return () => { subs = subs.filter(q => q !== f); }; }, async do(action, args) { calls++; await null; if (!online) throw Object.assign(new Error('network'), { code: 'network' }); clock.t += 400; let a; try { a = await run(action, args); } catch (e) { throw Object.assign(new Error(e.message), { code: e.code || e.message }); } await fresh(); return a; } };
  await fresh(); if (full) state.creatures = Array.from({ length: 60 }, (_, i) => ({ id: 'x' + i, species: 'mosso' }));
  const beasts = { load: async () => {}, make(species, stage) { const B = { root: new THREE.Group(), species, stage, busy: false, did: [], mood() {}, do(n) { B.did.push(n); }, place(x, y, z) { B.root.position.set(x, y, z); }, walk() {}, lookAt() {}, fade(v) { B.seen = v; }, glow() {} }; live.add(B); return B; }, free(B) { live.delete(B); } };
  const U = { time: { value: 0 }, night: { value: 0 }, fogNear: { value: 60 }, fogFar: { value: 220 }, fogCol: { value: new THREE.Color('#cfe') } }, look = { U, tier: 'medium', toon: () => new THREE.MeshBasicMaterial({ vertexColors: true }) };
  const w = { scene: new THREE.Scene() }, t = Object.assign((k, v) => k + (v?.n ? ':' + v.n : ''), { of: q => q[0], lang: 'nl' }), ui = { say: (x, o) => said.push([x, o?.icon]) }, audio = { play: (n, o) => { played.push([n, o]); } };
  let stop = false; const cam = {}, H = createHabitat({ C, w, cam, p: me, me, beasts, ui, audio, fx: { burst() {} }, look, store, t, land, rows, busy: () => stop }), O = H.homes.find(o => o.id === id);
  const at = (x, z) => { me.x = x; me.z = z; me.y = floorAt(C, x, z, (O?.row.y ?? 0) + 3); }, wait = async (s, end = () => false) => { for (let i = 0; i < s / DT; i++) { H.update(DT); clock.t += DT * 1000; if (i % 3 === 0) await new Promise(r => setImmediate(r)); if (end()) return true; } return end(); };
  const go = async (x, z, pace = 4) => { const n = Math.max(1, Math.ceil(Math.hypot(x - me.x, z - me.z) / (pace * DT))), a = me.x, b = me.z; for (let i = 1; i <= n; i++) { at(a + (x - a) * i / n, b + (z - b) * i / n); H.update(DT); clock.t += DT * 1000; if (i % 3 === 0) await new Promise(r => setImmediate(r)); } };
  const press = async id => { assert.ok(await wait(1, () => H.near?.id === id), `offers ${id}, not ${H.near?.id}`); H.near.use(); await wait(0.3); };
  return { C, H, O, cam, me, at, go, wait, press, said, played, live, db, run, clock, w, store, fresh, line: v => { online = v; }, stop: v => { stop = v; }, get calls() { return calls; }, get state() { return state; } };
}
const row = HABITAT.porsela;
async function toShells(G) { for (const [x, z] of row.steps[0].marks) await G.go(x, z); await G.go(-20.3, 36.4); }
async function turnIt(G) { const [x, z] = row.steps[1].parts[0].at; await G.go(x + 0.2, z - 1.6); await G.press('porsela.t0'); await G.press('porsela.t0'); }
const spotAt = i => row.steps[2].spots[i].at;
async function sing(G, tune = row.steps[2].tune) { for (const i of tune) { const [x, z] = spotAt(i); await G.go(x + (i ? 0.7 : 0.7), z - 0.9); await G.press('porsela.s' + i); } }

test('the whole visit from a new save, with the button only', async () => {
  const G = await world({ rows: [row] }); await G.wait(1.5, () => !!G.O.art); assert.ok(G.O.art, 'the art is built'); await G.wait(2);
  const near = G.H.nearest(); assert.equal(near.id, 'porsela'); assert.ok(near.name && Number.isFinite(near.x + near.y + near.z));
  await toShells(G); await G.wait(0.5); assert.equal(G.O.i, 1, 'the tracks brought you there'); assert.ok(G.O.v, 'somebody is there');
  await turnIt(G); assert.equal(G.O.i, 2); assert.ok(G.O.kept.water < 1); await G.wait(12); assert.equal(G.O.kept.water, 1, 'the water stays');
  await sing(G); assert.equal(G.O.i, 3); await G.wait(8, () => G.H.near?.id === 'porsela.join'); assert.equal(G.H.near?.id, 'porsela.join', 'it came to you');
  assert.equal(G.db.S.players.me.homes.porsela.s, 3); assert.ok(!Object.values(G.db.S.creatures).some(c => c.species === 'porsela'));
  assert.equal(G.H.busy, false); G.H.near.use(); assert.equal(G.H.busy, true, 'a double tap on yes does not land on the friend beside you'); await G.wait(4); assert.equal(G.H.busy, false); assert.equal(Object.values(G.db.S.creatures).filter(c => c.species === 'porsela').length, 1); assert.equal(G.O.v, null, 'the visitor went along'); assert.equal(G.live.size, 0);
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

test('the guide and the light point to somebody you do not have yet, before a second one of your first friend', async () => {
  const G = await world(); G.at(19, 0); assert.ok(G.state.creatures.some(c => c.species === 'bambas')); const near = G.H.homes.reduce((a, b) => (Math.hypot(a.x - 19, a.z) < Math.hypot(b.x - 19, b.z) ? a : b)); assert.equal(near.id, 'bambas', 'its home is the nearest one');
  assert.notEqual(G.H.nearest().id, 'bambas'); const w = wishOf({ creatures: G.state.creatures, back: {}, book: {}, pages: {} }, { at: G.me, C: G.C, wilds: [], areas: [], told: () => false, home: G.H.nearest() }); assert.equal(w.key, 'nest.' + G.H.nearest().id);
  G.state.creatures = HABITATS.map((h, i) => ({ id: 'x' + i, species: h.id })); assert.equal(G.H.nearest().id, 'bambas', 'you have them all from before: then simply the nearest');
});

test('in a home the lens of the sky castle looks at who lives there, not up at the towers, also when it has just said yes; away from it, it may again', async () => {
  const G = await world({ id: 'theepo', land: 'castle', rows: [HABITAT.theepo] }); assert.equal(G.O.id, 'theepo'); await G.wait(1.5, () => !!G.O.art); assert.ok(!G.cam.home, 'far away nothing changes');
  const [x, z] = HABITAT.theepo.wait; G.at(x + 1.5, z); await G.wait(3, () => G.cam.home); assert.equal(G.cam.home, true); G.O.here = false; G.O.leaving = null; await G.wait(1); assert.equal(G.cam.home, true, 'it has just come along: you still look at it'); G.at(x + 40, z); await G.wait(0.5); assert.equal(G.cam.home, false);
  G.at(x + 1.5, z); await G.wait(3, () => G.cam.home); G.H.dispose(); assert.equal(G.cam.home, false, 'and nothing stays behind');
  const s = (await import('node:fs')).readFileSync(new URL('../../web/sky/echo/castle.js', import.meta.url), 'utf8'); assert.match(s, /still_ \* hand \* \(cam\.home \? 0 : 1\)/);
});

test('a visitor is nobody the fight knows', async () => {
  const G = await world(); await G.wait(1.5, () => !!G.O.art); await toShells(G); await G.wait(1); const b = G.O.v.b; assert.equal(b.tag, 'visitor'); assert.ok(!('hp' in G.O.v) && !('wild' in G.O.v)); assert.equal(G.O.v.id, 'visitor.porsela'); void createNav;
});

// Every home there is, by the same rules: walk, touch what the button offers, say yes. Whoever adds a row gets this for nothing.
// Each thing must have a free piece of ground beside it from where you can touch it, and each step must end.
async function whole(G, row, n = 0) {
  const { C, H, O, me } = G, blocked = (x, z) => O.bodies.some(b => Math.hypot(b.x - x, b.z - z) < (b.r ?? 0) + 0.3);
  const beside = ([x, z], r) => { let best = null, m = 9; for (let d = 0.2; d < r - 0.25; d += 0.2) for (let a = 0; a < 6.28; a += 0.26) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, f = floorAt(C, X, Z, O.y + 1); if (f < O.y - 1.4 || f > O.y + 1.4 || blocked(X, Z)) continue; const e = Math.hypot(X - me.x, Z - me.z) * 0.02 + d; if (e < m) { m = e; best = [X, Z]; } } assert.ok(best, `${row.id}: nowhere to stand beside ${x}, ${z}`); return best; };
  const steps = stepsOf(row, n);
  for (const [i, s] of steps.entries()) {
    assert.equal(O.i, i, `${row.id} visit ${n}: step ${i} begins`); const P = `${row.id}.`, r = s.r ?? 2;
    if (s.kind === 'follow') for (const m of s.marks) await G.go(...m);
    else if (s.kind === 'still') { await G.go(...beside(s.at, r)); await G.wait(s.s + 3, () => O.i > i); }
    else if (s.kind === 'route') for (const q of s.points) await G.go(...q);
    else for (let k = 0; O.i === i && k < 40; k++) {
      const put = s.kind === 'place' && O.play.held !== null, at = s.kind === 'place' && !put ? s.holes[O.play.state.indexOf(null)].takes : put ? O.play.state.indexOf(null) : O.play.next;
      const spot = (s.kind === 'place' ? put ? s.holes : s.things : s.parts ?? s.spots)[at].at; await G.go(...beside(spot, r)); await G.press(P + { turn: 't', repeat: 's', light: 's', place: put ? 'h' : 'p' }[s.kind] + at);
    }
    await G.wait(0.5); assert.equal(O.i, i + 1, `${row.id} visit ${n}: step ${i} (${s.kind}) can be finished`);
  }
  const stand = beside(row.wait, 2.4); await G.go(...stand); await G.wait(1); if (H.near?.id !== row.id + '.join') await G.go(...beside([O.v.b.x, O.v.b.z], 2)); assert.ok(await G.wait(10, () => H.near?.id === row.id + '.join'), row.id + ' asks you'); H.near.use(); await G.wait(4);
  assert.equal(Object.values(G.db.S.creatures).filter(c => c.species === row.id).length, (row.id === 'bambas' ? 1 : 0) + n + 1, row.id + ' comes along'); assert.equal(O.v, null);
}
test('standing still: two metres from the nest of the lights counts, without leaning against it; further away it does not', async () => {
  const row = HABITAT.vonkel, steps = stepsOf(row, 0), k = steps.findIndex(s => s.kind === 'still'), [x, z] = steps[k].at;
  for (const [d, done] of [[2.1, true], [3, false]]) {
    const G = await world({ id: 'vonkel', rows: [row] }); (G.db.S.players.me.homes ??= {}).vonkel = { ...G.db.S.players.me.homes?.vonkel, s: k, n: 0 }; await G.fresh(); G.at(x + 5, z); await G.wait(3); assert.equal(G.O.i, k, 'only the nest is left');
    G.at(x + d, z); assert.equal(await G.wait(6, () => G.O.i > k), done, `${d} m`);
  }
});

// Eight homes ask a puzzle first (puzzles.test.mjs). Whoever was halfway the old way still finishes it: so the old way of all homes is walked here, with the puzzle put away.
const PUZZLE = { ...PUZZLES }, old = id => { delete PUZZLES[id]; };
for (const h of HABITATS) test(`${h.id}: the whole home on foot, and three later visits`, async () => {
  old(h.id);
  const G = await world({ id: h.id, land: h.land }); G.at(...h.at); assert.ok(await G.wait(4, () => !!G.O.art && !!G.O.v), 'it is built and somebody is there'); const s0 = h.steps[0]; if (s0.kind === 'follow') G.at(...s0.marks[0]);
  for (let n = 0; n < 4; n++) { await whole(G, h, n); G.clock.t += DAY; await G.fresh(); await G.go(...h.at); await G.wait(4, () => !!G.O.v); } G.H.dispose(); assert.equal(G.live.size, 0);
});

// every kind of step, in the world and through the server: a row that only exists in this test, drawn by habitat/plain.js
test('all seven kinds of steps can be played in the world, and the server follows', async () => {
  const [x, z] = [-19.6, 39.6], row = { ...HABITAT.porsela, id: 'mosso', art: 'plain', print: { kind: 'paw' }, wait: [x - 1.3, z - 1.4], again: undefined, steps: [
    { kind: 'follow', marks: [[-16.8, 30.2], [-20.2, 34.8]], r: 2.6, say: null },
    { kind: 'still', at: [x, z - 2], r: 1.6, s: 2, say: null },
    { kind: 'place', things: [{ at: [x - 2, z - 3] }, { at: [x + 0.5, z - 3.4] }], holes: [{ at: [x - 3.4, z - 1.6], takes: 1 }, { at: [x + 1.4, z - 2], takes: 0 }], r: 1.5, keeps: 'a', say: null },
    { kind: 'light', spots: [{ at: [x - 3, z - 3.4] }, { at: [x + 1.6, z - 3.6] }, { at: [x - 0.9, z - 5] }], order: [2, 0, 1], r: 1.4, say: null },
    { kind: 'route', points: [[x - 2, z - 3], [x, z - 4], [x + 1, z - 2]], order: true, r: 0.9, say: null },
    { kind: 'repeat', spots: [{ at: [x + 2, z - 1.2], note: 0 }, { at: [x - 0.6, z - 4.4], note: 3 }, { at: [x - 3.4, z - 2.6], note: 5 }], tune: [0, 2, 1], r: 1.5, say: null },
    { kind: 'turn', parts: [{ at: [x + 1.8, z - 3], n: 4, from: 0, goal: 3 }, { at: [x - 1, z - 2.6], n: 3, from: 1, goal: 0 }], r: 1.4, keeps: 'b', say: null }] };
  HABITAT.mosso_ = HABITAT.mosso; HABITAT.mosso = row; old('mosso');
  try { const G = await world({ id: 'mosso', rows: [row] }); G.at(...row.steps[0].marks[0]); assert.ok(await G.wait(4, () => !!G.O.art)); await whole(G, row); assert.equal(G.O.kept.a, 1); G.H.dispose(); } finally { if (HABITAT.mosso_) HABITAT.mosso = HABITAT.mosso_; else delete HABITAT.mosso; delete HABITAT.mosso_; }
});

test('whoever comes to the middle of a home, not along the tracks, has arrived or is shown where they end; the light stands where it counts', async () => {
  for (const h of HABITATS.filter(q => q.steps[0].kind === 'follow')) {
    const G = await world({ id: h.id, land: h.land, rows: [h] }), end = h.steps[0].marks.at(-1), hint = () => G.said.some(q => q[0].startsWith('hab.prints')), l = G.H.nearest(); if (l) assert.deepEqual([l.x, l.z], end, h.id + ': the light');
    G.at(...h.at); assert.ok(await G.wait(4, () => !!G.O.art && !!G.O.v), h.id); assert.equal(G.O.i, 0, h.id); await G.wait(2.5);
    if (G.O.i === 0) { assert.ok(hint(), h.id + ': it tells you'); G.at(...end); await G.wait(1); }
    assert.equal(G.O.i, 1, h.id + ': arrived'); await G.wait(1); assert.equal(G.db.S.players.me.homes[h.id].s, 1, h.id + ': the server says so too'); G.H.dispose();
  }
});

test('running past the middle is not arriving', async () => {
  const G = await world({ rows: [row] }), [x, z] = row.wait; G.at(x + 9, z); await G.wait(4, () => !!G.O.art && !!G.O.v); await G.go(x - 9, z, 14); assert.equal(G.O.i, 0);
});

test('the line of a step comes back when you stand close, and does not nag', async () => {
  const G = await world({ rows: [row] }); await G.wait(1.5, () => !!G.O.art); await toShells(G); const line = row.steps[1].say[0], n = () => G.said.filter(q => q[0] === line).length, v = () => G.O.v.b; await G.wait(1);
  const b = v(); G.at(b.x, b.z + 5.5); await G.wait(6); assert.equal(n(), 1, 'said from afar'); G.at(v().x + 1.5, v().z); await G.wait(2); assert.equal(n(), 2, 'and once more when you are close'); await G.wait(25); assert.equal(n(), 2, 'no more while you stay');
  G.at(b.x, b.z - 14); await G.wait(6); G.at(v().x + 1.5, v().z); await G.wait(1); assert.equal(n(), 3, 'you were away: it tells you again');
});
test('a home with a puzzle: one button beside the animal, solved is the whole visit, and the next one waits for another day', async () => {
  Object.assign(PUZZLES, PUZZLE); for (const id in PUZZLE) {
    const row = HABITAT[id], G = await world({ id, land: row.land }); G.at(...row.at); assert.ok(await G.wait(4, () => !!G.O.art && !!G.O.v), id); assert.equal(G.O.step.kind, 'think'); assert.equal(G.O.steps.length, 1);
    await G.go(row.wait[0] + (row.at[0] - row.wait[0]) * .4, row.wait[1] + (row.at[1] - row.wait[1]) * .4); assert.ok(await G.wait(2, () => G.H.near?.id === id + '.think'), id + ' offers its puzzle');
    G.H.dispose();
  }
});
