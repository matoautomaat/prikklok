// WOLKENTUIN: the lairs of the five giants (echo/peak.js + echo/giants.js) with the fight, in a world without a picture and with a stand-in for the server:
// node --test tests/sky/giant_lair.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createRace, DT, newRunner, floorAt } from '../../web/sky/sim.js';
import { createCamera } from '../../web/sky/camera.js';
import { makeCourse } from '../../web/sky/places/peak.js';
import { clearOf } from '../../web/sky/lens.js';
import { createDuel } from '../../web/sky/echo/duel.js';
import { giantTeam } from '../../web/sky/echo/rules/giants.js';
import { createBeasts } from '../../web/sky/echo/beasts.js';

const held = new Set(); // packs that are still on their way
globalThis.fetch = async url => { while ([...held].some(k => String(url).includes(k))) await new Promise(r => setTimeout(r, 5)); try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
const hooks = registerHooks({ load: (url, c, next) => (url.endsWith('/echo/peak_rock.js') ? { shortCircuit: true, format: 'module', source: 'export const createRock = () => new Promise(() => {});' } : next(url, c)) });
const { createPeak } = await import('../../web/sky/echo/peak.js'), { freeEye } = await import('../../web/sky/echo/giants.js'); hooks.deregister();
const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, remove() {}, setAttribute() {}, addEventListener() {}, querySelectorAll: () => [] });
const FOUR = ['nian', 'krakel', 'diepbek', 'donderwiek'], DOC = { createElement: el, head: el(), body: el() };

async function rig({ level = 40, bowed = [] } = {}) {
  const now = Date.now();
  const C = makeCourse({ level: 1 }), p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(54, 1.8, 0.1, 500), cam = createCamera(camera), frames = [];
  const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look), told = {}, G = { duel: null, on: 0, asked: [] }, t = Object.assign(k => k, { of: a => (Array.isArray(a) ? a[0] : a) });
  for (const id of bowed) told['pk.f.' + id] = 1;
  const mine = ['mosso', 'theepo', 'porsela'].map((species, i) => ({ id: 'c' + i, species, stage: 1, level, temper: 'brave', hue: 'plain' }));
  const state = { creatures: mine, team: { fight: ['c0', 'c1', 'c2'] }, giants: Object.fromEntries(bowed.map(id => [id, { met: now, n: 1, at: now, lost: 0 }])) };
  const store = { state, async do(action, args) { G.asked.push(action); await null; if (action === 'fight') return { fight: 'f', seed: 31, mine, theirs: giantTeam(args.giant), kind: 'trainer', skill: 'master' }; return {}; } };
  const w = { camera, scene, fx: {}, look, lampsOf() {}, tier: 'high' }, show = async f => { if (G.on) return; G.on = 1; try { return await f(); } finally { G.on = 0; } };
  const X = { C, W, me: p, p, cam, w, look, save: { told: k => !!told[k], tell(k) { told[k] = 1; } }, t, ui: { layer: el, say() {}, each(f) { frames.push(f); return () => {}; } }, show, store, beasts, crowd: () => beasts, pieces: { has: () => false }, input: {}, hop: async q => { at(q); } };
  X.giant = (id, a) => show(() => (G.duel ||= createDuel({ ...X, audio: null, root: null })).meet({ giant: id, ...a })).then(r => r || null);
  globalThis.document = DOC; const L = createPeak(X); globalThis.document = undefined; let clock = 0;
  function at({ x, y, z, yaw = 0 }) { Object.assign(p, newRunner('me'), { x, y: floorAt(C, x, z, y + 1), z, yaw }); }
  const tick = () => { W.step({ me: { x: 0, z: 0 } }); W.step({ me: { x: 0, z: 0 } }); W.ev.length = 0; clock += DT * 2; L.update(DT * 2, clock); G.duel?.update(DT * 2, clock, { lookX: 0, lookY: 0 }); frames.forEach(f => f(DT * 2)); beasts.update(DT * 2, clock, camera); };
  const until = async (sec, f) => { for (let i = 0; i < sec * 30; i++) { tick(); await new Promise(r => setImmediate(r)); if (f?.()) return i / 30 || 0.01; } return 0; };
  const go = id => { const g = C.guards.find(q => q.id === id), s = g.stand; at({ ...s, yaw: Math.atan2(g.x - s.x, g.z - s.z) }); return g; };
  return { C, L, G, beasts, at, go, until, told, scene, state, p, dispose() { G.duel?.dispose(); L.dispose(); beasts.dispose?.(); } };
}
const bodies = (r, id) => r.scene.children.filter(o => o.name === 'beast-' + id && o.visible && o.children.length);

test('the giant is there before its button, and the button starts the fight', async () => {
  for (const id of FOUR) { const r = await rig(); try {
    r.told['pk.f.' + id] = 1; held.add('/' + id + '.pack'); r.go(id); await r.until(2); assert.equal(r.L.near?.id, undefined, id + ': a button in an empty lair'); held.clear(); while (!r.beasts.ready(id)) await new Promise(q => setTimeout(q, 5));
    assert.ok(await r.until(8, () => r.L.near?.id === 'g.' + id), id + ': no button'); assert.ok(r.L.GI.at(id).B.body); assert.equal(r.L.near.label, 'do.duel');
    const before = r.G.asked.filter(a => a === 'lair').length; assert.equal(before, 1); r.L.near.use(); r.L.near?.use(); assert.ok(await r.until(30, () => r.G.duel?.phase === 'ask'), id + ': no fight');
    assert.equal(r.G.asked.filter(a => a === 'lair').length, 1, 'the server knew already that you were here'); assert.equal(r.G.asked.filter(a => a === 'fight').length, 1, 'pressed twice is one fight'); assert.equal(bodies(r, id).length, 1);
    assert.ok(r.G.duel.pick({ leave: true })); assert.ok(await r.until(10, () => !r.G.duel.on && r.L.near?.id === 'g.' + id), id + ': after leaving there is no way back in'); } finally { held.clear(); r.dispose(); } }
});
test('never two of the same giant, also when its pack is late', async () => {
  const r = await rig(), id = 'donderwiek'; try { r.told['pk.f.' + id] = 1; held.add('/' + id + '.pack'); const g = r.go(id); await r.until(0.5); r.L.meet(g); await r.until(1); held.clear(); let most = 0; assert.ok(await r.until(30, () => { most = Math.max(most, bodies(r, id).length); return r.G.duel?.phase === 'ask'; })); assert.equal(most, 1); r.G.duel.pick({ leave: true }); await r.until(10, () => !r.G.duel.on); await r.until(0.5); assert.equal(bodies(r, id).length, 1); } finally { held.clear(); r.dispose(); }
});
test('a giant that bowed lies down when you come back, lets you stroke it, and plays again', async () => {
  for (const id of FOUR) { const r = await rig({ bowed: [id] }); try {
    const g = r.go(id); await r.until(0.5); while (!r.beasts.ready(id)) await new Promise(q => setTimeout(q, 5)); /* the file, however busy the machine */ assert.ok(await r.until(20, () => r.L.GI.at(id)?.B?.body)); await r.until(0.3); assert.equal(r.L.GI.at(id).B.what, 'bow', id + ' stands up again'); assert.equal(r.L.near?.label, 'do.duel');
    const l = Math.hypot(g.stand.x - g.x, g.stand.z - g.z), k = 9.4 / l; r.at({ x: g.x + (g.stand.x - g.x) * k, y: g.stand.y, z: g.z + (g.stand.z - g.z) * k }); await r.until(1); assert.equal(r.L.near?.label, 'do.pet', id); } finally { r.dispose(); } }
});
test('somebody without a friend gets a word, not a fight that hangs', async () => {
  const r = await rig(), id = 'nian'; try { r.told['pk.f.nian'] = 1; r.state.creatures = []; const g = r.go(id); await r.until(20, () => r.L.GI.at(id)?.B?.body); await r.L.meet(g); assert.ok(!r.G.duel); assert.ok(!r.L.playing); } finally { r.dispose(); }
});
test('the lens of a first sight stops before the rock behind you', () => {
  const C = makeCourse({ level: 1 }), g = C.guards.find(q => q.id === 'donderwiek'), L = Math.hypot(g.stand.x - g.x, g.stand.z - g.z); let checked = 0;
  for (const deg of [70, 80, 90, 100, 260, 270, 280, 290, 0]) { const a = deg / 180 * Math.PI, dx = Math.sin(a), dz = Math.cos(a), x = g.x + dx * L, z = g.z + dz * L, y = floorAt(C, x, z, g.y + 1.2); if (Math.abs(y - g.y) > 1 || clearOf(C.near(x, z), x, y + 1, z, 0.35) < 0) continue; const e = freeEye(C, [x, y + 1.3, z], [x + dx * 3.6 - dz * 0.75, y + 1.15, z + dz * 3.6 + dx * 0.75]); assert.ok(clearOf(C.near(e[0], e[2]), ...e, 0) > 0.1, deg + ' degrees'); checked++; }
  assert.ok(checked > 4);
});

test('a giant becomes thin when the lens is inside it, and only then', async () => {
  const { thinFor } = await import('../../web/sky/echo/giants.js'), g = { x: 3, z: -4 }, at = (d, a) => ({ x: g.x + Math.sin(a) * d, z: g.z + Math.cos(a) * d });
  for (const d of [5.2, 8, 12.5]) { // you before it, the lens behind you
    assert.equal(thinFor(g, at(d, 0), at(d + 6, 0)), 1, `seen whole from ${d} m`);
  }
  for (const back of [2, 4, 6.7]) assert.ok(thinFor(g, at(5.2, 0), at(5.2 - back, 0)) < 0.2, `turned round, ${back} m behind you`);
  assert.ok(thinFor(g, at(8.6, 0), at(9, Math.PI)) < 0.2, 'the giant between you and the lens');
  assert.equal(thinFor(g, at(12, 0), at(20, 2)), 1);
});

test('a giant that is not drawn yet does not come for you', () => {
  const s = readFileSync(new URL('../../web/sky/echo/peak.js', import.meta.url), 'utf8').match(/awake: id => (.*),/)[1];
  for (const k of ['drawn(id)', '!calling', 'T > peace']) assert.ok(s.includes(k), k);
});
