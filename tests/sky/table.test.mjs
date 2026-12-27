// CHEN'S GARDEN, at the table: the food gets less piece by piece, the chair moves, nobody slides, and everything is put back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { piecesOf, STEPS } from '../../web/sky/echo/table_food.js';
import { createChairs } from '../../web/sky/echo/garden_chairs.js';
let fixed = null; const chance = Math.random; Math.random = () => (fixed || chance)(); // crowd.js and table.js keep the chance they find when they are read: so a fixed row must be able to come in later
const { hypot, abs, max, min } = Math;

const block = (P, I, x, y, z, a, b, c) => { const o = P.length / 3; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) P.push(x + i * a, y + j * b, z + k * c); for (const t of [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]) I.push(...t.map(v => v + o)); };
test('a plate empties piece by piece, and the sticks go to the piece that goes', () => {
  const P = [], I = []; block(P, I, 0, 0.02, 0, 0.07, 0.015, 0.07); for (let i = 0; i < 6; i++) block(P, I, (i % 3 - 1) * 0.04, 0.045, i < 3 ? 0.03 : -0.03, 0.01, 0.008, 0.01);
  const D = piecesOf({ n: P.length / 3, P: Float32Array.from(P), I: Uint16Array.from(I) }); assert.equal(D.loose.length, 6); assert.equal(D.bed.length, 1); let was = 1e9, seen = new Set();
  for (let s = STEPS; s > 0; s--) { const l = s / STEPS, o = D.at(l), m = D.next(l); assert.ok(o.I.length <= was, 'never more again'); was = o.I.length; assert.equal(D.at(l), o, 'made once'); assert.ok(m.every(Number.isFinite) && hypot(m[0], m[2]) < 0.09 && m[1] > 0 && m[1] < 0.06); seen.add(m.map(v => v.toFixed(2)).join()); }
  assert.ok(seen.size > 4, 'every time another piece'); assert.equal(D.at(1 / STEPS).I.length / 36, 2, 'at the end the hill and one piece');
});
test('a baked terrace chair goes back and stands in its place again; the table does not move', () => {
  const P = [], I = [], s = { id: 't1.0', table: 't1', x: 3, y: 0, z: 5, yaw: Math.PI / 2 }; block(P, I, 3, 0.4, 5, 0.25, 0.04, 0.25); block(P, I, 2.75, 0.7, 5, 0.02, 0.2, 0.25); const n = P.length / 3; block(P, I, 3.75, 0.74, 5, 0.45, 0.02, 0.6); block(P, I, 3, -0.02, 5, 9, 0.01, 9);
  const p = { array: Float32Array.from(P), needsUpdate: false }, C = createChairs(p, { array: Uint16Array.from(I) }, [s]), at = p.array.slice(); assert.equal(C.pull('x', 0.2), false); assert.equal(C.pull('t1.0', 0.3), true); assert.equal(C.corners('t1.0').v.length, n);
  for (let i = 0; i < P.length / 3; i++) { assert.ok(abs(p.array[i * 3] - at[i * 3] + (i < n ? 0.3 : 0)) < 1e-5); assert.ok(abs(p.array[i * 3 + 2] - at[i * 3 + 2]) < 1e-5); } C.pull('t1.0', 0); assert.deepEqual(p.array, at);
});

test('you: chair out, down over your own feet, bites, up, and back where you came from; also on a slow phone', async () => {
  globalThis.self ??= globalThis; const { createDiner, sayOf, heardOf, IN, UP } = await import('../../web/sky/echo/table_me.js'), s = plan.SEATS.find(q => q.id === 'f1.0');
  for (const id of plan.SEATS.map(q => q.id)) for (const k of ['', 'dumplings', 'up']) { const w = sayOf(id, k, 9); assert.match(w, /^[a-z][a-z0-9_.-]{0,23}$/i, 'mates_say.js lets it through'); const h = heardOf(w); assert.equal(h.id, id); assert.equal(h.up, k === 'up'); assert.equal(h.kind, k === 'up' ? '' : k); } assert.equal(heardOf('beach.sit.ice0.3'), null); assert.equal(heardOf(''), null);
  for (const dt of [1 / 60, 0.1, 0.4]) {
    let out = 0, now = 0; const D = createDiner({ scene: { add() {} }, mat: () => null, plan, world: (x, y, z, o = {}) => Object.assign(o, { x, y, z }), spotOf: () => ({ a: 0.52, f: -0.1, side: 1, p: 0.34, tight: false, f0: 0.02 }), pull: (id, m) => { now = m; out = max(out, m); return true; }, plate: () => [s.x, s.y + plan.TABLE_H, s.z] }), from = { x: s.x + 0.9, z: s.z + 0.5, yaw: 1 };
    D.start(s, from); let t = 0, was = null, slid = 0; const run = (until, most) => { for (t = 0; D.state !== until; t += dt) { assert.ok(t < most, `${until} within ${most} s`); const f = D.feet.map(q => [q.x, q.z]); was = D.low; D.step(dt); if (was > 0.02 && was < 0.98 && dt < 0.05 && D.low !== was) D.feet.forEach((q, i) => { slid = max(slid, q.k >= 1 ? hypot(q.x - f[i][0], q.z - f[i][1]) : 0); }); assert.ok([D.root.x, D.root.z, D.root.yaw, D.low].every(Number.isFinite)); } };
    const sum = l => l.reduce((a, b) => a + b, 0); run('sits', sum(IN) + dt * 2 + 0.05); assert.ok(out > 0.33, 'the chair came out'); assert.equal(now, 0, 'and in again, with you'); assert.equal(D.low, 1); assert.ok(hypot(D.root.x - s.x, D.root.z - s.z) < 0.03); assert.ok(slid < 1e-6, 'the feet stay: ' + slid);
    D.serve('scampi', 9); D.bite(8); assert.equal(D.doing, 'bite'); assert.equal(D.act('sip'), false, 'one thing at a time'); for (let i = 0; i < 3 / dt; i++) D.step(dt); assert.equal(D.doing, ''); assert.equal(D.act('sip'), true);
    out = 0; D.leave(); run('done', sum(UP) + dt * 2 + 0.05); assert.ok(out > 0.33); assert.equal(now, 0); assert.ok(hypot(D.root.x - from.x, D.root.z - from.z) < 1e-6, 'back where you came from'); assert.equal(D.low, 0); D.dispose();
    for (let part = 0; part < 14; part++) { D.start(s, from); for (let i = 0; i < part * 0.17 / dt; i++) D.step(dt); D.leave(true); run('done', 4 + dt * 2); assert.equal(now, 0, 'changed your mind: the chair is in its place'); assert.ok(hypot(D.root.x - from.x, D.root.z - from.z) < 1e-6); D.stop(); }
  }
});

test('a guest gets up and sits down again with the chair, and his dish really gets less', async () => {
  const { register } = await import('node:module'), stub = `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; export const got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const LIMIT = 1, once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;`;
  register('data:text/javascript,' + encodeURIComponent(`const S = ${JSON.stringify(stub)}; export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'stub:fetch', shortCircuit: true } : n(s, c); } export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: S }; if (/web.(sky|vendor).*[.]js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }`));
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js'), out = new Map(), chair = new Map(), plate = new Map();
  const inn = { pull: (id, m) => { chair.set(id, m); out.set(id, max(out.get(id) || 0, m)); return true; }, morsel: id => { const s = plan.SEATS.find(q => q.id === id); return s ? [s.x + Math.sin(s.yaw) * 0.47, s.y + plan.TABLE_H + 0.03, s.z + Math.cos(s.yaw) * 0.47] : null; } }, food = (s, k, l) => { plate.set(s.id || s, k ? l : 0); };
  const A = plan.AT, C = await createCrowd({ look: { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, at: { ...A }, seats: plan.SEATS, plan, yard, inn, food }), cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld();
  const me = { x: 99, y: 0, z: 99 }, tick = n => { for (let i = 0; i < n; i++) C.update(1 / 60, me, cam, 0); }; for (const q of C.parties) q.stay = 1e9; tick(30);
  for (const P of C.people.filter(q => q.at && q.party && q.party.name !== 'terrace')) { const id = P.at.id; C.now.sit(P); let n = 0; while ((!P.at || P.busy) && n < 900) { tick(1); n++; assert.ok(P.at || hypot(P.x - plan.SEATS.find(q => q.id === id).x, P.z - plan.SEATS.find(q => q.id === id).z) < 1.1, P.r.id + ' stays near'); } assert.ok(n < 900, P.r.id + ' sits again'); assert.equal(P.at.id, id); assert.equal(chair.get(id), 0, 'the chair is in'); assert.ok(!P.glued); }
  assert.ok([...out.values()].filter(v => v > 0.2).length >= 5, 'most chairs came out: ' + [...out.entries()].map(e => e.join(' ')).join(', ')); assert.ok([...out.values()].every(v => v <= 0.341));
  const P = C.people.find(q => q.r.id === 'g03'); for (const f of ['bite', 'scampi']) if (f === 'scampi') C.dishes.set(P.at.id, [f, 1]); C.now.eat(P); const once = P.steps; let least = 1; for (let i = 0; i < 2400 && P.steps === once; i++) { tick(1); least = min(least, C.dishes.get(P.at.id)?.[1] ?? 1); } assert.ok(P.steps !== once, 'he gets done'); /* one helping: right after it he may begin the next */ assert.ok(least < 0.95 && least > 0.7, 'some bites less: ' + least); for (const n of ['bite', 'shrimp', 'rice']) assert.ok(!P.things[n]?.at, n + ' is eaten');
  const l = P.level = 0.8; C.now.drink(P); tick(420); assert.ok(P.level < l, 'the glass gets emptier'); C.dispose();
});

test('with the servers: the dish on the tray is the dish that comes, it only comes where no plate stands, and who is served makes room', async () => { // the test before this one has made the way for the files
  let n = 5, ms = 0; const time = performance.now; performance.now = () => ms += 0.05; /* the ways of the servers are sought for so many ms a picture: an even clock, so a busy machine plays the same evening */ fixed = () => { n = n + 0x6d2b79f5 | 0; let q = Math.imul(n ^ n >>> 15, 1 | n); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js');
  const stands = new Map(), tray = new Map(); let came = 0, went = 0, C = null, live = false; const inn = { pull: () => true, morsel: () => null, carry: (k, kind, id) => { tray.set(k, kind ? [kind, id] : null); return !!kind; } };
  const food = (s, k, l) => { const id = s.id || s, was = stands.get(id); if (live && k && !(was && was[0] === k && l <= was[1])) { assert.ok(!was, `a new plate on top of another at ${id}`); assert.ok([...tray.values()].some(t => t && t[0] === k && t[1] === id), `${k} for ${id} was on a tray`); came++; } if (live && !k && was) { went++; assert.ok(C.servers.some(S => S.serving === id), 'a hand takes it away'); } if (k) stands.set(id, [k, l]); else stands.delete(id); };
  try {
    const A = plan.AT, cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld(); C = await createCrowd({ look: { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, at: { ...A }, seats: plan.SEATS, plan, yard, inn, food });
    live = true; n = 5; /* the same evening every time */ const me = { x: 99, y: 0, z: 99 }; let room = 0; for (let f = 0; f < 8 * 3600; f++) { C.update(1 / 60, me, cam, 0); for (const S of C.servers) { if (S.serving) { const P = C.people.find(q => q.at?.id === S.serving && q.party); if (P?.soft && !P.act) room++; } else if (!S.busy) assert.ok(!S.serving); } }
    assert.ok(came > 6 && went > 6 && room > 60, `came ${came}, went ${went}, room ${room}`); assert.ok(C.servers.every(S => S.busy || !S.things.dish.at));
  } finally { fixed = null; performance.now = time; C?.dispose(); }
});
