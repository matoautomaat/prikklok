// ECHO ISLES: the dragons without a screen. node --test tests/sky/dragons.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PASS, AWAY, SEA, KINDS, acts, act, begins, place, read, cranes, createDragons } from '../../web/sky/echo/dragons.js';
import { DAY } from '../../web/sky/echo/rules/clock.js';

const file = n => new URL('../../web/sky/assets/' + n, import.meta.url), N0 = Math.floor(Date.UTC(2026, 11, 24, 9) / 1000 / PASS.every), some = n => Array.from({ length: n }, (_, i) => act(N0 + i)), p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0 };

test('the pack: light and whole', () => {
  const S = read(new Uint8Array(gunzipSync(readFileSync(file('dragons.pack'))))); assert.ok(statSync(file('dragons.pack')).size + statSync(file('dragons_s.webp')).size < 120e3, 'a phone fetches less than 120 kB'); assert.ok(statSync(file('dragons.webp')).size < 200e3);
  assert.ok(S.near.f <= 7000 && S.far.f <= 1700, `${S.near.f} ${S.far.f}`);
  for (const k of ['near', 'far']) { const g = S[k]; assert.ok(Math.max(...g.I) === g.v - 1); for (let i = 0; i < g.v; i++) { const s = g.X[i * 4 + 3] / g.Q; assert.ok(s >= -1 && s <= S.S + 0.01, 'on the spine ' + s); assert.ok(Math.hypot(g.X[i * 4], g.X[i * 4 + 1]) / g.Q < 6); const l = Math.hypot(g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]); assert.ok(l > 118 && l < 134, 'normal ' + l); }
    let skull = 0, out = 0; for (let i = 0; i < g.v; i++) if (g.M[i * 4 + 3] === 0 && g.M[i * 4 + 2] > 200) { skull++; if (g.X[i * 4] * g.N[i * 3] + g.X[i * 4 + 1] * g.N[i * 3 + 1] > 0) out++; } assert.ok(skull > 40 && out / skull > 0.75, 'the head is lit from outside ' + out / skull); }
});

test('everybody sees the same: it only knows the clock', () => {
  for (const a of some(6)) { const b = act(a.n); assert.deepEqual(a, b); const ms = (a.t0 + 40) * 1000, [l] = acts(ms); assert.deepEqual(l, a); for (let t = 0; t < a.last; t += 17) { place(a, a.bodies[0], t, p); place(b, b.bodies[0], t, q); assert.deepEqual(p, q); } }
});

test('rare: once or twice in every day of the isles, one at a time, and most minutes none at all', () => {
  const D = DAY / 1000, d0 = Math.floor(N0 * PASS.every / D); let seen = 0, all = 0;
  for (let d = d0; d < d0 + 120; d++) { const from = d * D; let n = 0; for (let i = Math.floor(from / PASS.every) - 1; begins(i) < from + D; i++) if (begins(i) >= from) n++; assert.ok(n === 1 || n === 2, `day ${d}: ${n}`); }
  for (let t = d0 * D; t < (d0 + 60) * D; t += 6) { const l = acts(t * 1000); assert.ok(l.length <= 1); all++; if (l.length) seen++; } assert.ok(seen / all > 0.08 && seen / all < 0.2, 'a dragon in the sky ' + seen / all);
  for (let i = N0; i < N0 + 200; i++) assert.ok(begins(i + 1) - begins(i) - PASS.last > 240, 'more than four quiet minutes between two');
  assert.equal(new Set(some(KINDS).map(a => a.bodies[0].kind)).size, KINDS); // each of the four has its turn
});

test('it is about 60 percent of what it was, comes from under the clouds, goes back into them and swims slowly', () => {
  for (const a of some(40)) for (const b of a.bodies) {
    assert.ok(b.long >= 0.55 * 112 && b.long <= 0.65 * 112, 'long ' + b.long); const tail = b.long / a.v;
    for (const t of [0, -tail * 0.5, -tail, a.last - tail, a.last - tail * 0.5, a.last]) { place(a, b, t, p); assert.ok(p.y < SEA - 4, `${a.key} at ${t.toFixed(0)} of ${a.last}: y ${p.y.toFixed(1)}`); }
    let high = 0, up = 0; for (let t = 0; t < a.last; t += 0.5) { place(a, b, t, p); place(a, b, t + 0.5, q); const v = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * 2; if (p.y > SEA) { up++; assert.ok(v > 2 && v < 16, `${a.key} speed ${v} at ${t}`); } high = Math.max(high, p.y); } assert.ok(high > 40 && high < 90, `${a.key} high ${high}`); assert.ok(up / 2 > 90, 'you have the time to see it');
  }
});

test('far away and low in the sky from wherever you stand: never over your head', () => {
  for (const a of some(40)) for (let t = 0; t < a.last; t += 1) { place(a, a.bodies[0], t, p); const r = Math.hypot(p.x, p.z); assert.ok(r > 400 && r < AWAY + 12, `${a.key} at ${r.toFixed(0)} m`); assert.ok(Math.atan2(p.y, r) < 13 * Math.PI / 180, 'a phone held upright sees it'); }
});

// the part itself with a stage of nothing: what it fetches and draws, and when
test('nothing is fetched until one is about to come; it stays far from a lens anywhere, and leaves nothing behind', async () => {
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), old = { fetch: globalThis.fetch, Image: globalThis.Image }, asked = [];
  globalThis.fetch = async u => { asked.push(String(u).split('/').pop().split('?')[0]); return new Response(readFileSync(new URL(u))); }; globalThis.Image = class { set src(v) { if (v) queueMicrotask(() => this.onload?.()); } async decode() {} };
  try {
    const v = x => ({ value: x }), c = () => v(new THREE.Color()), U = { skyLow: c(), seaLit: c(), night: v(0.9), time: v(0), cloudMid: c(), fogCol: c(), fogFar: v(600) }, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1.8, 0.2, 1400), a = act(N0); let now = (a.t0 - 300) * 1000;
    const D = await createDragons({ w: { scene, camera, look: { U, tier: 'medium', lean: 0, glsl: { uniforms: {}, pars: '', end: '' } }, renderer: { domElement: { height: 720 } } }, store: { now: () => now } }), rest = scene.children.length;
    D.update(0.016); assert.equal(asked.length, 0); assert.equal(D.list.length, 0); now = (a.t0 - 60) * 1000; D.update(0.016); for (let i = 0; i < 200 && !D.ready; i++) await new Promise(r => setTimeout(r, 5)); assert.ok(D.ready); assert.deepEqual(asked.sort(), ['dragons.pack', 'dragons_s.webp']); D.update(0.016); assert.equal(D.list.length, 0, 'not there yet');
    for (const [x, y, z] of [[0, 4, 0], [60, 90, -120], [0, 6, 211]]) for (let t = 5; t < a.last; t += 9) { now = (a.t0 + t) * 1000; camera.position.set(x, y, z); place(a, a.bodies[0], t, p); camera.lookAt(x + p.x, p.y, z + p.z); D.update(4); assert.equal(D.list.length, 1); const P = D.list[0].P; for (let i = 0; i < P.length; i += 3) { assert.ok(Number.isFinite(P[i + 1])); assert.ok(Math.hypot(P[i] - x, P[i + 2] - z) > 340, 'too near'); } const m = scene.getObjectByName('dragons:body'); assert.equal(m.visible, true); assert.equal(m.geometry.instanceCount, 1); }
    now = (a.t0 + a.last + 5) * 1000; D.update(0.016); assert.equal(D.list.length, 0); assert.equal(scene.getObjectByName('dragons:body').visible, false); D.dispose(); assert.equal(scene.children.length, rest - 1); assert.equal(asked.length, 2);
  } finally { Object.assign(globalThis, old); }
});

test('the cranes: by day and dry, the same for everybody, and never low', () => {
  let n = 0, some = 0; for (let t = 0; t < 40000; t += 5) { const l = cranes((N0 * PASS.every + t) * 1000); n++; if (!l.length) continue; some++; assert.deepEqual(l, cranes((N0 * PASS.every + t) * 1000)); assert.ok(l.length <= 11); for (const c of l) assert.ok(c.y > 40 && Math.hypot(c.x, c.z) > 120 && c.show >= 0 && c.show <= 1 && Number.isFinite(c.beat)); } assert.ok(some / n > 0.1 && some / n < 0.6, 'there ' + some / n);
});
