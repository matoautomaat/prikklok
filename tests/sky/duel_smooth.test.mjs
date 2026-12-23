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

test('double speed is about twice as quick, and it can be changed halfway', async () => {
  const long = async swift => { const w = world(), save = { settings: { swift } }, d = make(w, { save }); d.play({ seed: 4, mine: [mine], theirs: [foe], at: { x: 4, y: 1, z: -3 } }); await pause(); let s = 0, at = 0; for (let i = 0; i < 2000; i++) { s += 1 / 30; d.update(1 / 30, s); if (d.phase === 'ask') { if (at) { d.stop(); d.dispose(); return s - at; } at = s; d.pick({ move: d.field.me.moves[0].id }); } else if (!d.on || d.phase === 'end') break; await pause(); await pause(); } d.stop(); d.dispose(); return s - at; };
  const a = await long(false), b = await long(true); assert.ok(b < a * 0.7 && b > a * 0.3, `${a.toFixed(1)} s and ${b.toFixed(1)} s`);
});

test('every ability has a picture of its own', async () => { const w = world(), d = make(w), has = new Set([...d.fx.names]); const miss = Object.values(MOVES).filter(m => !has.has(m.id) && !SPECIES.some(s => s.ability === m.id)).map(m => m.id); assert.deepEqual(miss, [], 'only the general picture: ' + miss); d.dispose(); });

test('beside the sleeping stone creature: its head is never between you and the fight', async () => {
  const C = makeCourse({}), q = C.wonders.find(o => o.kind === 'sleeper'), h = [q.x + 7 * Math.sin(q.yaw), q.z + 7 * Math.cos(q.yaw)]; let worst = 9;
  for (const [x, z, x1, z1] of [[-11.1, 26, -14.5, 27.5], [-14.5, 27.5, -11, 26], [-13, 31, -15, 28], [-20, 31, -17, 31], [-12, 24, -13, 27]]) { const w = world(), me = { x: x1, y: 0, z: z1, vx: 0, vy: 0, vz: 0, yaw: 0 }, d = make(w, { C, p: me }); d.play({ seed: 3, mine: [mine], theirs: [foe], foe: { x, y: 0, z } }); let s = 0; for (let i = 0; i < 160 && d.phase !== 'ask'; i++) { s += 1 / 30; d.update(1 / 30, s); await new Promise(r => setTimeout(r, 1)); }
    for (let i = 0; i < 40; i++) d.update(1 / 30, s += 1 / 30); const c = w.camera.position, S = d.site; fine(w); for (const e of [-0.5, 0, 0.5]) { const tx = S.x + S.ux * S.gap * e, tz = S.z + S.uz * S.gap * e, u = Math.max(0, Math.min(1, ((h[0] - c.x) * (tx - c.x) + (h[1] - c.z) * (tz - c.z)) / ((tx - c.x) ** 2 + (tz - c.z) ** 2))); worst = Math.min(worst, Math.hypot(h[0] - c.x - (tx - c.x) * u, h[1] - c.z - (tz - c.z) * u)); } d.stop(); d.dispose(); }
  assert.ok(worst > 1.3, 'only ' + worst.toFixed(1) + ' m beside its head');
});
