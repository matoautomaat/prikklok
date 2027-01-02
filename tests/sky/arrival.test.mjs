// The arrival film of a land (echo/arrival.js) and its table of shots (echo/arrival_shots.js): how long, who is in it, never in a wall, when it may play and that everything is given back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { LANDS, at, long } from '../../web/sky/echo/arrival_shots.js';
import { REST, createArrival, curve, due, firm, lensOf, pace } from '../../web/sky/echo/arrival.js';
import { createCamera } from '../../web/sky/camera.js';
import { createProfile } from '../../web/sky/profile.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { makeCourse } from '../../web/sky/places/castle.js';

const C = makeCourse(), wide = 844 / 390, tall = 390 / 844, STEP = 1 / 30;
const inside = (C, e, r = .25) => C.near(e[0], e[2]).filter(s => (!s.gone || s.lens) && !s.ghost && (s.r ? Math.hypot(e[0] - s.x, e[2] - s.z) < s.r + r : Math.abs(e[0] - s.x) < s.hx + r && Math.abs(e[2] - s.z) < s.hz + r) && e[1] < s.y + r && e[1] > s.y - (s.h || 1) - r);

test('the first film is 12 to 16 seconds, a later one 4 to 5; title first, home last, every boss once', () => {
  for (const [k, D] of Object.entries(LANDS)) {
    assert.ok(long(D.first) >= 12 && long(D.first) <= 16, `${k} ${long(D.first)}`); assert.ok(long(D.later) >= 4 && long(D.later) <= 5, `${k} ${long(D.later)}`);
    for (const l of [D.first, D.later]) { assert.ok(l[0].title && l.at(-1).home && l.at(-1).walk < l.at(-1).s); assert.equal(l.filter(s => s.title).length, 1); }
    const seen = D.first.filter(s => s.boss); assert.deepEqual(seen.map(s => s.boss).sort(), [...D.bosses].sort()); for (const s of seen) assert.ok(s.s >= 1.2 && s.s <= 1.8, s.boss);
    const parts = D.first.filter(s => !s.boss && !s.title && !s.home); assert.ok(parts.length >= 2 && parts.length <= 3);
    for (const l of [D.title, D.line]) { assert.ok(!/[\u4e00-\u9fff]/.test(l[0])); assert.ok(/[\u4e00-\u9fff]/.test(l[1])); }
  }
});
test('every lord that stands in the demon castle is in its film, each from another side', () => {
  const D = LANDS.castle, P = D.places(C); assert.deepEqual(C.guards.filter(g => GIANT[g.id]?.demon).map(g => g.id).sort(), [...D.bosses].sort());
  const way = D.first.filter(s => s.boss).map(s => { const { e, l } = lensOf(s, P, .1, wide), q = P[s.boss], a = Math.atan2(e[0] - q.x, e[2] - q.z) - q.yaw; return { a: Math.atan2(Math.sin(a), Math.cos(a)), up: (e[1] - q.y) / q.h, far: Math.hypot(e[0] - l[0], e[1] - l[1], e[2] - l[2]) / q.h }; });
  for (let i = 0; i < way.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.abs(Math.atan2(Math.sin(way[i].a - way[j].a), Math.cos(way[i].a - way[j].a))) > .6 || Math.abs(way[i].up - way[j].up) > .5, `${i} and ${j} look alike`);
});
test('Old Knell is whole in his picture, from his feet to above his head, lying and upright', () => {
  const D = LANDS.castle, P = D.places(C), q = P.knell, shot = D.first.find(s => s.boss === 'knell'), c = new THREE.PerspectiveCamera();
  for (const as of [wide, tall]) for (let u = 0; u <= 1.12; u += .04) { const { e, l, f } = lensOf(shot, P, u, as, C); c.fov = f; c.aspect = as; c.updateProjectionMatrix(); c.position.set(...e); c.lookAt(...l); c.updateMatrixWorld(true); for (const h of [0, 1.05]) { const y = new THREE.Vector3(q.x, q.y + q.h * h, q.z).project(c).y; assert.ok(Math.abs(y) < .84, `${h ? 'head' : 'feet'} at ${u.toFixed(2)}: ${y.toFixed(2)}`); } } // the dark edges take the rest
});
test('the lens is never in a wall or under the floor, wide and upright, also while it waits', () => {
  const D = LANDS.castle, P = D.places(C);
  assert.ok(inside(C, [-112, -4, -8]).length, 'the measure itself');
  for (const as of [wide, tall]) for (const l of [D.first, D.later]) l.forEach((s, i) => { for (let u = 0; u <= 1.12; u += .02) { const { e, l: a, f } = lensOf(s, P, u, as, C); assert.ok([...e, ...a, f].every(Number.isFinite)); assert.ok(f > 25 && f < 80); assert.ok(e[1] > C.demon.LAVA + .8, `shot ${i} dips in the lava`); assert.deepEqual(inside(C, e).map(q => q.look || q.what || 'stone'), [], `shot ${i} at ${u.toFixed(2)}`); } });
});
test('it never stands still at a cut and never jumps within a shot', () => {
  assert.equal(pace(0), 0); assert.ok(Math.abs(pace(1) - 1) < 1e-9); assert.ok(pace(.05) > .02); assert.deepEqual(curve([[0], [4]], 0), [0]);
  const P = LANDS.castle.places(C); for (const s of LANDS.castle.first) { let was = null, v = null; const n = Math.round(s.s * 60); for (let i = 0; i <= n; i++) { const { e } = lensOf(s, P, i / n, wide, C); if (was) { const d = Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]) * 60; if (v !== null) assert.ok(Math.abs(d - v) < Math.max(3, v * .25), `${s.boss || s.title || s.home || 'part'} ${v} ${d}`); v = d; } was = e; } }
});
test('ten minutes of rest; a clock that was set back does not lock it', () => { const n = 1e12; assert.ok(due(0, n)); assert.ok(!due(n - REST + 1000, n)); assert.ok(due(n - REST, n)); assert.ok(due(n + REST * 2, n)); });
test('the switch and the time of the last film are kept on this phone', () => {
  const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, a = createProfile('t', st); assert.equal(a.settings.arrival, true); assert.equal(a.filmed('castle.demon'), 0); a.set({ arrival: false }); a.film('castle.demon', 1.7e12);
  const b = createProfile('t', st); assert.equal(b.settings.arrival, false); assert.equal(b.filmed('castle.demon'), 1.7e12);
});

// ---- the player itself, with a stage of paper
const node = () => ({ classList: { set: new Set(), add(k) { this.set.add(k); }, remove(k) { this.set.delete(k); }, toggle(k, on) { on ? this.set.add(k) : this.set.delete(k); }, contains(k) { return this.set.has(k); } }, style: { removeProperty() {} }, children: [], kids: {}, set innerHTML(v) { this.children = [0, 1, 2, 3].map(() => ({ textContent: '' })); }, querySelector(k) { return (this.kids[k] ||= Object.assign(node(), { children: [0, 1, 2, 3].map(() => ({ textContent: '' })) })); }, append() {}, remove() {}, addEventListener(k, f) { this.on = { ...this.on, [k]: f }; }, removeEventListener(k) { if (this.on) delete this.on[k]; } });
async function stage({ calm = false, missing = [], saved = {} } = {}) {
  globalThis.document = { createElement: node }; const g = C.demon.gate, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, wide, .1, 400), cam = createCamera(camera), root = node(), m = new Map(), save = createProfile('t', { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }); if (saved.at) save.film('castle.demon', saved.at); if (saved.off) save.set({ arrival: false });
  const me = { x: g.x + 40, y: g.y, z: g.z, yaw: -Math.PI / 2, ground: true }, p = { yaw: -Math.PI / 2, dead: 0 }, made = [], freed = [], heard = [], state = { shown: 0, scene: false, free: true, held: null }, far = new THREE.Object3D(); far.name = 'far_x'; scene.add(far);
  const beasts = { load: async id => { if (missing.includes(id)) throw new Error('gone'); }, make(id) { const B = { id, h: GIANT[id].h || 4, root: new THREE.Object3D(), body: missing.includes(id) ? null : {}, veil: 1, place() { return B; }, fade(k) { B.veil = k; }, shade(k) { B.dark = k; }, mood() {}, glow() {}, lookAt() {} }; made.push(B); return B; }, free: B => freed.push(B) };
  const way = { ready: true, lens: null, root: {} }, X = { land: 'castle', C, me, p, cam, root, save, calm, lang: 'en', L: { C }, ui: {}, audio: { hush() {} }, sound: { has: () => true, play: (n, o) => { heard.push([n, o]); return 1; }, loop() {} }, parts: { beasts, resto: { demon: { way }, keep: { lords: new Map() } } }, w: { camera, scene, look: { settle: q => { state.held = q; }, torch() {}, isWaiting: () => false } },
    free: () => state.free && !state.scene, show: async f => { state.shown++; state.scene = true; try { await f(); } finally { state.scene = false; } } };
  const A = await createArrival(X), run = async (sec, f) => { for (let t = 0; t < sec; t += STEP) { f?.(); A.update(STEP); await null; } }, walk = async () => { me.x = g.x + 40; await run(.1); for (let i = 0; i < 400 && !A.on && me.x > g.x + 4; i++) { me.x -= .12; A.update(STEP); await null; await null; } };
  return { A, X, me, p, made, freed, heard, state, far, way, root, save, run, walk, camera, g };
}
test('you walk in: it plays, all four stand there in their turn, and everything is given back', async () => {
  const s = await stage(); await s.walk(); assert.ok(s.A.on); assert.ok(s.state.shown === 1 && !s.far.visible && s.root.classList.contains('is-arrival') && s.state.held);
  const seen = new Set(); let t = 0, walked = false; while (s.A.on && t < 30) { const n = s.A.now; if (n.s?.boss) { const B = s.A.bodies.get(n.s.boss); assert.equal(B.veil, 1); seen.add(n.s.boss); for (const [id, o] of s.A.bodies) if (id !== n.s.boss) assert.equal(o.veil, 0); } walked ||= s.A.steer().x !== 0; s.A.update(STEP); await null; t += STEP; }
  assert.equal(seen.size, 4); assert.ok(t > 12 && t < 16.5, `${t}`); assert.ok(walked); await s.run(.2);
  assert.ok(s.far.visible && !s.root.classList.contains('is-arrival') && s.state.held === null && s.way.lens === null && !s.state.scene); assert.equal(s.freed.length, s.made.length); assert.equal(s.camera.up.y, 1); assert.ok(s.heard.some(h => h[0] === 'gong' && h[1].vol > 0));
  await s.walk(); assert.ok(!s.A.on, 'not again within ten minutes');
});
test('you ride in: the film leaves you on the back of your animal, and it walks in as calmly as you do', async () => {
  const main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), pack = readFileSync(new URL('../../web/sky/echo/pack.js', import.meta.url), 'utf8');
  assert.match(main, /\(!scene \|\| parts\.arrival\?\.on/, 'riding goes on while the film is on'); assert.match(pack, /if \(!o\.taken \|\| o\.ridden\) continue;/, 'the end of the film does not take the animal from under you');
  const s = await stage(); s.X.parts.ride = { on: true, speed: 1.7, lens: 1.06 }; await s.walk(); let v = 0; while (s.A.on) { v = Math.max(v, Math.hypot(s.A.steer().x, s.A.steer().z)); s.A.update(STEP); await null; } assert.ok(Math.abs(v - .62 / 1.7) < 1e-9); assert.ok(Math.abs(s.X.cam.zoom - 1) < 1e-9, 'your own distance stays');
});
test('whoever walks in slantwise, or looks away, still goes through the gate and never off the pier', () => {
  const g = C.demon.gate, D = LANDS.castle; for (const dx of [10.9, 8, 5, 3]) for (let dz = -4.5; dz <= 4.5; dz += .5) {
    const me = { x: g.x + dx, y: g.y, z: g.z + dz }, a = D.inward(C, me); assert.ok(Math.sin(a) < -.7, 'inward'); for (let d = 0; d < 5.6 && firm(C, me, a); d += .2) { me.x += Math.sin(a) * .2; me.z += Math.cos(a) * .2; }
    assert.ok(firm(C, me, a, 0), `on the stone from ${dx} ${dz}`); assert.ok(me.x < g.x + dx - 3 || dx < 5);
  }
  assert.ok(!firm(C, { x: g.x + 8, y: g.y, z: g.z + 5 }, 0), 'the edge is seen'); // straight on over the side
});
test('the pieces of the place are different pieces: the keep is in none but the last, and the bridge is in the middle of its own', () => {
  const D = LANDS.castle, P = D.places(C), cam = new THREE.PerspectiveCamera(), v = new THREE.Vector3(), on = (s, u, p) => { const { e, l, f } = lensOf(s, P, u, wide, C); cam.fov = f; cam.aspect = wide; cam.updateProjectionMatrix(); cam.position.set(...e); cam.lookAt(...l); cam.updateMatrixWorld(true); v.set(...p).project(cam); return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < .81; };
  const [lava, bridge] = D.first.filter(s => !s.boss && !s.title && !s.home), K = C.demon.KEEP; for (const u of [0, .5, 1]) { for (const s of [lava, bridge]) for (const y of [0, 10, 20]) assert.ok(!on(s, u, [K.x, y, K.z])); assert.ok(on(bridge, u, [P.bridge.x, -3, P.bridge.z])); }
});
test('the friendly lands come back while they are outside the picture', async () => {
  const s = await stage(), ball = new THREE.Mesh(new THREE.SphereGeometry(12), new THREE.MeshBasicMaterial()); s.far.add(ball); s.far.position.set(C.demon.KEEP.x - 60, 12, C.demon.KEEP.z + 40); s.far.updateMatrixWorld(true); await s.walk(); let t = 0; while (s.A.on && !s.far.visible) { s.A.update(STEP); await null; t += STEP; }
  assert.ok(s.A.on, 'before the end'); const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(s.camera.projectionMatrix, s.camera.matrixWorldInverse)); assert.ok(!f.intersectsBox(new THREE.Box3().setFromObject(s.far)));
});
test('the way back: the skull above the gate is whole for a moment and never nearer than its own height, lying and upright', async () => {
  const g = C.demon.gate, H = 6.4, skull = [-3, 3].flatMap(x => [5, 5 + H].flatMap(y => [0, 4.3].map(z => new THREE.Vector3(g.x + z, g.y + y, g.z + x)))), v = new THREE.Vector3(); // art/sky/demon.py, beast: without its horns
  for (const later of [false, true]) for (const as of [wide, tall]) {
    const s = await stage(later ? { saved: { at: Date.now() - REST * 2 } } : {}); s.camera.aspect = as; await s.walk(); let whole = 0, near = 99;
    while (s.A.on) { s.A.update(STEP); await null; if (!s.A.on || !s.A.now.s?.home) continue; const c = s.camera, p = c.position; c.updateMatrixWorld(true); near = Math.min(near, Math.hypot(Math.max(0, p.x - g.x - 4.3, g.x - p.x), Math.max(0, p.y - g.y - 5 - H, g.y + 5 - p.y), Math.max(0, Math.abs(p.z - g.z) - 3))); if (p.x > g.x + 4.3 && skull.every(q => { v.copy(q).project(c); return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < .82; })) whole += STEP; }
    assert.ok(near > H, `${near.toFixed(1)} m`); assert.ok(whole > .35, `${later ? 'short' : 'long'} ${as > 1 ? 'lying' : 'upright'}: ${whole.toFixed(2)} s`);
  }
});
test('one tap ends it, and the lens is behind you at once', async () => {
  const s = await stage(); await s.walk(); await s.run(1); s.root.on.pointerdown({ preventDefault() {}, stopPropagation() {} }); await s.run(STEP); assert.ok(!s.A.on); await s.run(.1); assert.ok(!s.state.scene); assert.ok(Math.hypot(s.camera.position.x - s.me.x, s.camera.position.z - s.me.z) < 12);
});
test('later it is short; a boss that does not come is left out, never an empty place', async () => {
  const s = await stage({ saved: { at: Date.now() - REST * 2 } }); await s.walk(); let t = 0; while (s.A.on && t < 30) { assert.ok(!s.A.now.s?.boss); s.A.update(STEP); await null; t += STEP; } assert.ok(t > 4 && t < 5.3, `${t}`); assert.equal(s.made.length, 0);
  const q = await stage({ missing: ['ozmarel'] }); await q.walk(); const seen = new Set(); t = 0; while (q.A.on && t < 40) { if (q.A.now.s?.boss) seen.add(q.A.now.s.boss); q.A.update(STEP); await null; t += STEP; } assert.equal(seen.size, 3); assert.ok(!seen.has('ozmarel'));
});
test('no film: switched off, in a fight, after a fall, put down at the gate, or started there', async () => {
  let s = await stage({ saved: { off: true } }); await s.walk(); assert.ok(!s.A.on);
  s = await stage(); s.state.free = false; await s.walk(); assert.ok(!s.A.on);
  s = await stage(); s.p.dead = 1; await s.run(.2); s.p.dead = 0; await s.walk(); assert.ok(!s.A.on);
  s = await stage(); await s.run(.1); s.me.x = s.g.x + 6; await s.run(1); assert.ok(!s.A.on, 'carried there');
  s = await stage(); s.me.x = s.g.x - 60; await s.run(1); assert.ok(!s.A.on, 'reload inside'); s.me.x = s.g.x + 1; await s.run(1); assert.ok(!s.A.on);
});
test('who wants little movement: only the title over a still picture', async () => {
  const s = await stage({ calm: true }); await s.walk(); assert.ok(s.A.on); const a = s.camera.position.clone(); await s.run(1.5); assert.ok(s.A.on); assert.ok(s.camera.position.distanceTo(a) < .01); assert.equal(s.made.length, 0); await s.run(3); assert.ok(!s.A.on);
});
