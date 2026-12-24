// The start and the pace of a fight: it answers the tap at once, does not wait for the server to begin, the lens always has a place, and every ability has a picture of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts } from '../../web/sky/echo/beasts.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createCamera } from '../../web/sky/camera.js';
import { createDuel } from '../../web/sky/echo/duel.js';
import { MOVES } from '../../web/sky/echo/rules/moves.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look); await Promise.all(SPECIES.map(s => beasts.load(s.id)));
const cr = (species, i, o = {}) => ({ id: 'c' + i, species, stage: 0, level: 8, xp: 0, temper: 'calm', hue: 'plain', ...o }), t = Object.assign(k => k, { of: a => (Array.isArray(a) ? a[0] : a) }), pause = () => new Promise(r => setImmediate(r));
const world = () => ({ scene: new THREE.Scene(), look, tier: 'high', camera: new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 400) }), make = (w, o = {}) => createDuel({ w, beasts, t, p: { x: 0, y: 1, z: 0, vx: 0, vz: 0, yaw: 0 }, ...o });
const mine = cr('dakko', 0, { level: 9 }), foe = cr('theepo', 9, { level: 3 }), wild = { id: 'c9', species: 'theepo', level: 3, x: 3, y: 1, z: 0 };
const server = (after, answer) => { let go; const said = new Promise(r => { go = r; }); return { go: () => go(), store: { state: { party: ['c0'], creatures: [mine], bag: { lanterns: {} } }, do: async n => { if (n === 'fight') { await said; if (answer instanceof Error) throw answer; return answer; } return { won: true, xp: [], learned: [] }; } } }; };
const fine = w => { const c = w.camera; for (const v of [...c.position.toArray(), ...c.quaternion.toArray(), c.fov]) assert.ok(Number.isFinite(v), 'the lens has no place'); };

test('the tap: something at once, the lens moves before the server has answered, and never jumps', async () => {
  const w = world(), S = server(0, { fight: 'f', seed: 8, kind: 'wild', mine: [mine], theirs: [foe], luck: {} }), cam = createCamera(w.camera), me = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, yaw: 1.2 }, d = make(w, { store: S.store, cam, p: me, wild: () => ({ at: () => null, hold() {}, take() {}, list: new Map() }) }); cam.follow(me, 1 / 60, { snap: true });
  const p = d.meet({ wild }); assert.ok(d.on, 'nothing happens at the tap'); await pause(); const from = w.camera.position.clone(); let last = from.clone(), was = 0, most = 0, jerk = 0, s = 0;
  const step = async n => { for (let i = 0; i < n; i++) { s += 1 / 60; if (d.site) d.update(1 / 60, s); else { cam.follow(me, 1 / 60); d.update(1 / 60, s); } fine(w); const v = w.camera.position.distanceTo(last) * 60; most = Math.max(most, v); jerk = Math.max(jerk, Math.abs(v - was)); was = v; last.copy(w.camera.position); await pause(); } };
  await step(45); assert.equal(d.phase, 'intro', 'it waits for the server'); assert.ok(w.camera.position.distanceTo(from) > 0.3, 'the lens stands still'); S.go(); await step(60); assert.ok(d.phase === 'ask' || d.phase === 'show', d.phase); let n = 0; while (d.phase !== 'ask' && n++ < 400) await step(1);
  console.log(`the lens: at most ${most.toFixed(1)} m/s, at most ${jerk.toFixed(1)} m/s more or less from one picture to the next; you choose after ${s.toFixed(1)} s`); assert.ok(most < 22 && jerk < 3, 'the lens jumps'); assert.ok(s < 3.6, 'you choose after ' + s.toFixed(1)); d.stop(); await p.catch(() => {}); d.dispose();
});

test('the server says no: the fight goes away again and the one who asked hears it', async () => {
  const w = world(), was = w.scene.children.length, S = server(0, Object.assign(new Error('no'), { code: 'far' })), d = make(w, { store: S.store, wild: () => ({ at: () => null, hold() {}, take() {}, list: new Map() }) }), p = d.meet({ wild }); let e = null; p.catch(x => { e = x; }); for (let i = 0; i < 90; i++) { d.update(1 / 60, i / 60); await pause(); if (i === 40) S.go(); }
  assert.equal(e?.code, 'far'); assert.equal(d.on, false); d.dispose(); assert.ok(w.scene.children.length <= was + 6);
});

test('coming near makes it ready, and does not start anything', async () => { const w = world(), S = server(0, {}), d = make(w, { store: S.store }); d.warm(null); d.warm({ wild }); const n = w.scene.children.length; d.warm({ wild }); d.warm({ wild }); assert.equal(w.scene.children.length, n, 'more each time'); assert.equal(d.on, false); d.dispose(); });

test('near a guard its creature stands ready unseen, and the fight takes that very one', async () => {
  const { GUARD, guardTeam } = await import('../../web/sky/echo/rules/guards.js'), id = Object.keys(GUARD)[0], team = guardTeam(GUARD[id]), w = world(), S = server(0, {}), me = { x: 0, y: 1, z: 0, vx: 0, vz: 0, yaw: 0 }, d = make(w, { store: S.store, p: me, C: { guards: [{ id, x: 4, y: 1, z: 0 }] } }), bodies = () => beasts.live.map(b => b.root).filter(o => o.parent === w.scene);
  me.x = -40; d.warm(null); await pause(); assert.equal(bodies().length, 0, 'far away there is nothing to do'); me.x = 0; d.warm(null); await pause(); await pause(); const ready = bodies(); assert.equal(ready.length, 2, 'yours and the one of the guard'); assert.ok(ready.every(o => !o.visible), 'you see it standing there already'); for (let i = 0; i < 20; i++) d.warm(null); await pause(); assert.equal(bodies().length, 2, 'more each time');
  const p = d.play({ seed: 3, kind: 'trainer', mine: [mine], theirs: team, at: { x: 4, y: 1, z: 0 } }); await pause(); assert.equal(bodies().length, 2, 'made once more'); assert.ok(d.actors.every(a => ready.includes(a.B.root) && a.B.root.visible)); d.stop(); await p; assert.equal(bodies().length, 0, 'left behind'); d.warm(null); await pause(); await pause(); assert.equal(bodies().length, 2); d.dispose(); assert.equal(bodies().length, 0, 'left behind in the world');
});

test('you never choose against somebody whose paint is still being made, and never wait long for it', async () => {
  const run = async until => { let s = 0; const w = world(); w.look = { ...look, isWaiting: () => s < until }; const d = make(w); d.play({ seed: 4, mine: [mine], theirs: [foe], at: { x: 4, y: 1, z: -3 } }); await pause(); while (d.phase !== 'ask' && s < 12) { s += 1 / 30; d.update(1 / 30, s); await pause(); } d.stop(); d.dispose(); return s; };
  const a = await run(0), b = await run(1.6), c = await run(99); assert.ok(b >= a + 0.3 && b < a + 0.9, `${a.toFixed(1)} s, then ${b.toFixed(1)} s`); assert.ok(c < a + 1.9, 'it waits too long: ' + c.toFixed(1)); console.log(`to the first choice ${a.toFixed(1)} s; paint late ${b.toFixed(1)} s; paint never ready ${c.toFixed(1)} s`);
});

test('double speed is about twice as quick, and it can be changed halfway', async () => {
  const long = async swift => { const w = world(), save = { settings: { swift } }, d = make(w, { save }); d.play({ seed: 4, mine: [mine], theirs: [foe], at: { x: 4, y: 1, z: -3 } }); await pause(); let s = 0, at = 0; for (let i = 0; i < 2000; i++) { s += 1 / 30; d.update(1 / 30, s); if (d.phase === 'ask') { if (at) { d.stop(); d.dispose(); return s - at; } at = s; d.pick({ move: d.field.me.moves[0].id }); } else if (!d.on || d.phase === 'end') break; await pause(); await pause(); } d.stop(); d.dispose(); return s - at; };
  const a = await long(false), b = await long(true); assert.ok(b < a * 0.7 && b > a * 0.3, `${a.toFixed(1)} s and ${b.toFixed(1)} s`);
});

test('every ability has a picture of its own', async () => { const w = world(), d = make(w), has = new Set([...d.fx.names]); const miss = Object.values(MOVES).filter(m => !has.has(m.id) && !SPECIES.some(s => s.ability === m.id)).map(m => m.id); assert.deepEqual(miss, [], 'only the general picture: ' + miss); d.dispose(); });

test('beside the sleeping stone creature: its head is never between you and the fight', async () => {
  const C = makeCourse({}), q = C.wonders.find(o => o.kind === 'sleeper'), h = [q.x + 7 * Math.sin(q.yaw), q.z + 7 * Math.cos(q.yaw)]; let r = 7, bad = 0; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 24; k++) { const x = h[0] + 2 + R() * 7, z = h[1] - 3 + R() * 8, b = R() * 6.28, me = { x: x + Math.sin(b) * 2, y: 0, z: z + Math.cos(b) * 2, vx: 0, vy: 0, vz: 0, yaw: 0 }, w = world(); w.camera.aspect = 1.33; const cam = createCamera(w.camera), d = make(w, { C, cam, p: me }); cam.follow(me, 0.02, { snap: true }); d.play({ seed: 3, mine: [mine], theirs: [foe], foe: { x, y: 0, z } });
    let s = 0; for (let i = 0; i < 260 && d.phase !== 'ask'; i++) { d.update(1 / 30, s += 1 / 30); if (d.site && s > 0.7) { me.x = d.site.px; me.z = d.site.pz; } await new Promise(g => setTimeout(g, 0)); } for (let i = 0; i < 60; i++) d.update(1 / 30, s += 1 / 30);
    const c = w.camera.position, S = d.site; fine(w); if ([-0.5, 0, 0.5].some(e => { const tx = S.x + S.ux * S.gap * e - c.x, tz = S.z + S.uz * S.gap * e - c.z, u = Math.max(0, Math.min(1, ((h[0] - c.x) * tx + (h[1] - c.z) * tz) / (tx * tx + tz * tz))); return Math.hypot(h[0] - c.x - tx * u, h[1] - c.z - tz * u) < 1.5; })) bad++; d.stop(); d.dispose(); }
  assert.equal(bad, 0, bad + ' of 24 fights behind its head');
});

test('a fight that starts during another one: the first ends quietly, the downloads of the browser go on, and the animal stays in its place', async () => {
  const had = globalThis.stop; let broke = 0; globalThis.stop = () => { broke++; }; /* what a browser has: it breaks off everything that is still coming in */
  try {
    const w = world(), S = server(0, { fight: 'f', seed: 8, kind: 'wild', mine: [mine], theirs: [foe], luck: {} }), held = [], d = make(w, { store: S.store, wild: () => ({ at: () => null, hold(id, v) { held.push(v); }, take() {}, list: new Map() }) }); S.go(); let s = 0; const go = async n => { for (let i = 0; i < n; i++) { d.update(1 / 30, s += 1 / 30); await pause(); } };
    let one = 'busy'; d.meet({ wild }).then(v => { one = v; }); await go(20); assert.ok(d.on); const two = d.meet({ wild }); await go(3); assert.equal(one, null, 'the first one never ends'); assert.ok(d.on, 'the second one is gone too'); assert.equal(held.at(-1), true, 'the animal may walk away in the middle of the second fight');
    for (let i = 0; i < 300 && d.phase !== 'ask'; i++) await go(1); assert.equal(d.phase, 'ask'); assert.equal(d.actors.length, 2); d.stop(); assert.equal(await two, null); assert.equal(held.at(-1), false); assert.equal(broke, 0, 'window.stop() was called'); d.dispose();
  } finally { if (had) globalThis.stop = had; else delete globalThis.stop; }
});

test('two pictures at the same moment in the middle of a blow: the effects stay', async () => {
  const w = world(), d = make(w); d.play({ seed: 4, mine: [mine], theirs: [foe], at: { x: 4, y: 1, z: -3 } }); await pause(); let s = 0, seen = 0, blows = 0; const dots = () => w.scene.getObjectByName('echo_dots'), step = async (dt, n) => { for (let i = 0; i < n; i++) { d.update(dt, s += dt); await pause(); } };
  for (let turn = 0; turn < 3 && d.on; turn++) { for (let i = 0; i < 400 && d.phase !== 'ask'; i++) await step(1 / 30, 1); if (d.phase !== 'ask') break; d.pick({ move: d.field.me.moves[0].id }); await pause(); seen = 0; for (let i = 0; i < 400 && d.on && d.phase !== 'ask'; i++) { await step(1 / 30, 1); await step(0, 1); if (dots().visible) seen++; } assert.ok(seen > 10, 'no effects in turn ' + (turn + 1)); blows++; }
  assert.ok(blows > 0); assert.ok(Number.isFinite(dots().material.uniforms.time.value)); d.stop(); d.dispose();
});

test('beside a signpost to the ship: it never stands between the lens and one of the two', async () => {
  const C = makeCourse({}); let r = 7, bad = 0, n = 0; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; assert.ok(C.harbour.signs.length);
  for (const q of C.harbour.signs) for (let k = 0; k < 8; k++) { const x = q.x + (R() - 0.5) * 9, z = q.z + (R() - 0.5) * 9, b = R() * 6.28, me = { x: x + Math.sin(b) * 2, y: 1, z: z + Math.cos(b) * 2, vx: 0, vy: 0, vz: 0, yaw: 0 }, w = world(); w.camera.aspect = k % 2 ? 0.5 : 2; const cam = createCamera(w.camera), d = make(w, { C, cam, p: me }); cam.follow(me, 0.02, { snap: true }); d.play({ seed: 3, mine: [mine], theirs: [foe], foe: { x, y: 1, z } });
    let s = 0; for (let i = 0; i < 200 && d.phase !== 'ask'; i++) { d.update(1 / 30, s += 1 / 30); await new Promise(g => setTimeout(g, 0)); } for (let i = 0; i < 30; i++) d.update(1 / 30, s += 1 / 30); const c = w.camera.position, S = d.site; fine(w); n++;
    if ([-0.5, 0.5].some(e => { const tx = S.x + S.ux * S.gap * e - c.x, tz = S.z + S.uz * S.gap * e - c.z, u = Math.max(0, Math.min(1, ((q.x - c.x) * tx + (q.z - c.z) * tz) / (tx * tx + tz * tz))); return u < 0.97 && Math.hypot(q.x - c.x - tx * u, q.z - c.z - tz * u) < 0.6; })) bad++; d.stop(); d.dispose(); }
  assert.equal(bad, 0, `${bad} of ${n} fights behind a signpost`);
});

test('on a phone the far land is drawn lighter while you fight, softly, and as it was afterwards', async () => {
  for (const [tier, most] of [['medium', 1.2], ['high', 0]]) {
    const w = { ...world(), look: { ...look, tier } }, seen = []; Object.defineProperty(w, 'duelHush', { set(v) { seen.push(v); }, get() { return seen.at(-1) ?? 0; } });
    const d = make(w), end = d.play({ seed: 3, mine: [mine], theirs: [foe], at: { x: 2, y: 1, z: 0 } }); await pause(); for (let i = 0; i < 60; i++) { d.update(1 / 30, i / 30); await pause(); }
    assert.equal(w.duelHush, most); d.stop(); await end; for (let i = 0; i < 60; i++) d.update(1 / 30, 9 + i / 30); assert.equal(w.duelHush, 0); for (let i = 1; i < seen.length; i++) assert.ok(Math.abs(seen[i] - seen[i - 1]) < 0.05, 'the land jumps'); d.dispose();
  }
});

test('a fight never uses the value the land writes every picture (near the restaurant that undid it)', async () => {
  const { readFile } = await import('node:fs/promises'), src = f => readFile(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
  for (const f of ['echo/duel.js', 'echo/arena.js']) assert.ok(!/w\.hush\s*=/.test(await src(f)), f); assert.match(await src('world.js'), /set duelHush\(v\) \{ duel = v; calls = Math\.max\(land, duel\); hush = nature\.hush = Math\.max\(calls, brawl\)/);
});
