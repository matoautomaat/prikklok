// The snow quest, the cage and the frost headland: the way up over the eight shields can be jumped by anybody, nothing of ours stands in the yard before the key is
// yours, the headland has no gap, and when a part goes away every point of the turtle's shell is back where it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as skerry } from '../../web/sky/places/skerry.js';
import { newRunner, createRace, DT } from '../../web/sky/sim.js';
import { SHIELDS, LEDGE, FLOOR, wayUp, createCage } from '../../web/sky/echo/snow/cage.js';
import { H, solidsOf, heightAt, createLand } from '../../web/sky/echo/snow/land.js';
import { BAY, BED, LAND, LEVEL, brim, shore, wet } from '../../web/sky/places/skerry_bay.js';
import { PLUMS } from '../../web/sky/echo/snow/plants.js';
import { PLACES } from '../../web/sky/echo/snow/places.js';
const { hypot, sin, cos, PI } = Math;
const world = (C, o) => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, o); return { p, step: q => W.step({ me: q }) }; };
const LOOK = () => { const U = new Proxy({}, { get: (t, k) => t[k] ??= { value: k === 'me' ? new THREE.Vector3() : 0 } }); return { U, toon: () => new THREE.MeshLambertMaterial() }; };
function partOf(C, { low = true, scene = new THREE.Scene(), me = { x: 0, y: 0, z: 0, yaw: 0 } } = {}) {
  const sets = new Map(); let n = 0; return { C, w: { scene, look: null }, look: LOOK(), THREE, me, low, tier: low ? 'low' : 'medium', still: false, audio: null, places: { yard: { x: YARD.x, z: YARD.z }, lantern: { x: -87.5, z: -201 }, tove: { x: 154.6, z: 28.6 } },
    solids: { add(l) { sets.set(++n, l.map(q => C.more(q))); return n; }, drop(i) { for (const s of sets.get(i) ?? []) s.away(); sets.delete(i); } } };
}

const YARD = PLACES.yard;
test('up over the shields: one short press at each edge, from the floor of the yard to the ledge', () => {
  const C = peak(), K = partOf(C), G = createCage(K); G.set({ held: true, key: 1, open: false });
  const way = [...SHIELDS.map(([x, z, y, r]) => ({ x, z, y, r })), { x: LEDGE.x, z: LEDGE.z, y: LEDGE.y, r: LEDGE.half }], { p, step } = world(C, { x: YARD.x + 7.8, y: .05, z: YARD.z - 6.2 }); for (let i = 0; i < 20; i++) step({ x: 0, z: 0 });
  let i = 0, n = 0, wait = 0; const got = []; while (i < way.length && n < 4000) { const t = way[i], f = i ? way[i - 1] : null, d = hypot(t.x - p.x, t.z - p.z), X = (t.x - p.x) / (d || 1), Z = (t.z - p.z) / (d || 1);
    if (p.ground && Math.abs(p.y - t.y) < .1 && d < t.r + .3) { if (d < .35) { got.push(i); i++; wait = 0; } else step({ x: X * .6, z: Z * .6 }); n++; continue; }
    const edge = f ? f.r - hypot(p.x - f.x, p.z - f.z) : d - t.r - 1.5, press = p.ground && edge < .35 && !wait; if (press) wait = 30; else if (wait) wait--; step({ x: X, z: Z, jump: press, hold: false }); n++; assert.ok(p.y > (f ? f.y - 1.2 : -.5), `fell before ${i}: ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`); }
  assert.deepEqual(got, way.map((_, i) => i)); assert.ok(n * DT < 25, n * DT + ' s'); G.dispose();
});
test('nothing hangs in the way over your head, and each step is no more than one and a half metres', () => {
  const C = peak(), K = partOf(C), G = createCage(K); G.set({ key: 1 }); const all = [...SHIELDS.map(([x, z, y]) => [x, z, y]), [LEDGE.x, LEDGE.z, LEDGE.y]]; let py = 0;
  all.forEach(([x, z, y], i) => { assert.ok(y - py <= 1.5 && y > py, `${i}: ${py} -> ${y}`); py = y; }); for (let i = 0; i + 1 < all.length; i++) for (let k = 0; k <= 1; k += .1) { const x = all[i][0] + (all[i + 1][0] - all[i][0]) * k, z = all[i][1] + (all[i + 1][1] - all[i][1]) * k, y = all[i][2] + 1.7; for (const s of C.solids) if (s.kind !== 'land' && hypot(s.x - x, s.z - z) < (s.r || hypot(s.hx, s.hz)) + .2) assert.ok(s.y - s.h > y + .4 || s.y <= all[i + 1][2] + .01, `${s.name} over the way ${i}`); } G.dispose();
});
test('before the key nothing of ours stands in the yard; after it goes away nothing is left', () => {
  const C = peak(), before = C.solids.length, scene = new THREE.Scene(), K = partOf(C, { scene, me: { x: YARD.x + 8, y: 0, z: YARD.z, yaw: 0 } }), G = createCage(K); G.set({ held: true, key: 0, open: false }); assert.equal(C.solids.length, before); assert.equal(G.near, null); G.update(.05); assert.ok(G.calls > 0 && G.calls <= 7, G.calls + ' draws'); assert.ok(G.tris <= 14000, G.tris + ' triangles');
  G.fall(); assert.equal(C.solids.length, before + wayUp().length); for (let i = 0; i < 120; i++) G.update(.05); G.set({ key: 1 }); assert.equal(C.solids.length, before + wayUp().length, 'the way hangs once'); G.update(.05); assert.ok(G.calls <= 7, G.calls + ' draws'); Object.assign(K.me, { x: LEDGE.x, y: LEDGE.y, z: LEDGE.z }); assert.equal(G.near?.id, 'open');
  G.set({ key: 0 }); assert.equal(C.solids.length, before); G.set({ key: 1 }); G.dispose(); assert.equal(C.solids.length, before); assert.equal(scene.children.length, 0); G.update(.05); G.dispose();
});
test('opening: done after the turn of the key, the cage stays open; thrown away in the middle it still answers', async () => {
  const C = peak(), K = partOf(C, { me: { x: LEDGE.x, y: LEDGE.y, z: LEDGE.z } }), G = createCage(K); G.set({ key: 1 }); let ok = false; const p = G.unlock().then(() => { ok = true; }); for (let i = 0; i < 80; i++) G.update(.05); await p; assert.ok(ok); assert.equal(G.near, null); G.set({ key: 2, held: false, open: true }); assert.equal(G.near, null); assert.ok(G.at.y > FLOOR.y - .2 && G.at.y < FLOOR.y + .3);
  let down = false, top = 0; const c = G.carry().then(() => { down = true; }); for (let i = 0; i < 30; i++) { const y = G.down.y; G.update(.05); top = Math.max(top, G.down.y - y); } await c; assert.ok(down && hypot(G.down.x - YARD.x, G.down.z - YARD.z) < .01 && Math.abs(G.down.y) < .01, JSON.stringify(G.down)); assert.ok(top < .3); G.dispose();
  const Q = createCage(partOf(peak())); Q.set({ key: 1 }); const q = Q.unlock(); Q.dispose(); await q;
});
test('the shore: from the grass to the open place, and along the bay to where the slide ends, without a step into the water', () => {
  const C = skerry(), K = partOf(C), L = createLand(K), walk = pts => { const { p, step } = world(C, { x: pts[0][0], y: C.ground(...pts[0]) + .05, z: pts[0][1] }); let i = 1, n = 0, low = 9; while (i < pts.length && n < 9000) { const [x, z] = pts[i], d = hypot(x - p.x, z - p.z); if (d < .8) { i++; continue; } step({ x: (x - p.x) / d, z: (z - p.z) / d }); n++; low = Math.min(low, p.y); if (p.y < -2) return { at: [p.x, p.z], low }; } return { ok: i >= pts.length, low, at: [p.x, p.z] }; };
  const a = walk([[H.x + 1, H.z + 40], [H.x + 1, H.z + 21]]); assert.ok(a.ok && a.low > -.4, JSON.stringify(a)); const edge = Array.from({ length: 22 }, (_, i) => { const w = i * 4 * PI / 180, r = shore(w) + 1.4; return [H.x + sin(w) * r, H.z + cos(w) * r]; }), b = walk([[H.x + 1, H.z + 22], ...edge]); assert.ok(b.ok && b.low > -.4, JSON.stringify(b)); L.dispose();
});
test('the bay: round dark water with a firm edge; who the story needs stands on the shore, and nothing else stands in the water', () => {
  const C = skerry(), g = (x, z) => C.ground(x, z), P = (a, r) => [sin(a) * r, cos(a) * r]; assert.equal(BAY.x, H.x); assert.equal(BAY.z, H.z);
  for (let d = -180; d < 180; d += 3) { const a = d * PI / 180, R = shore(a); assert.ok(R > 19.4 && R < 34, d + ' ' + R); for (const r of [0, R * .5, R - .8]) { const [x, z] = P(a, r); assert.ok(g(x + H.x, z + H.z) <= BED + .01 && wet(x + H.x, z + H.z), `${d} ${r}`); assert.equal(heightAt(g, x, z), LEVEL); } if (a < LAND.from || a > LAND.to) continue; const [x, z] = P(a, R + 1), y = g(x + H.x, z + H.z); assert.ok(y > -.1 && !wet(x + H.x, z + H.z), `${d} ${y}`); assert.ok(heightAt(g, x, z) - y < .5, 'the snow is low where you walk'); }
  for (const k of ['open', 'player', 'eira', 'pal', 'lantern']) assert.ok(hypot(PLACES[k].x - H.x, PLACES[k].z - H.z) > shore(Math.atan2(PLACES[k].x - H.x, PLACES[k].z - H.z)) + .8, k);
  for (const [x, z] of PLUMS) assert.ok(hypot(x, z) > shore(Math.atan2(x, z)) + 1, 'a plum in the water'); for (const q of [...C.homes, ...C.finds, ...C.lanterns, ...C.decor, ...C.solids.filter(s => s.kind !== 'land')]) assert.ok(!wet(q.x, q.z), q.id || q.name || 'something'); for (const s of solidsOf()) assert.ok(!wet(s.x, s.z), s.name);
});
test('the open side: the water runs out to the edge of the island, without a rim, and who falls in there comes back too', () => {
  let far = 0; for (let d = -180; d < 180; d += 3) { const a = d * PI / 180, S = shore(a), B = brim(a); assert.ok(B >= S - 1e-9 && B < 50, `${d}`); if (a >= LAND.from && a <= LAND.to) assert.ok(B - S < 1e-9, 'water on the shore ' + d); else if (B - S > 2.5) far++; if (B - S > 1) assert.ok(wet(BAY.x + sin(a) * (B - .5), BAY.z + cos(a) * (B - .5)) && !wet(BAY.x + sin(a) * (B + 1), BAY.z + cos(a) * (B + 1)), `${d}`); assert.ok(Math.abs(brim(a) - brim(a + 2 * PI * (a < 0))) < 1e-6, 'the same the other way round ' + d); } assert.ok(far > 45, far);
});
test('every point of the turtle comes back, and nothing is left behind', () => {
  const C = skerry(), scene = new THREE.Scene(), turtle = new THREE.Group(), geo = []; turtle.name = 'turtle'; turtle.scale.setScalar(1.3); turtle.position.set(-29, -2, -179); scene.add(turtle); for (const n of ['lt_shell', 'lt_growth']) { const q = new THREE.Group(); q.name = n; const g = new THREE.PlaneGeometry(200, 200, 60, 60).rotateX(-PI / 2).translate(0, 4, 0); geo.push(g); q.add(new THREE.Mesh(g)); turtle.add(q); }
  const was = geo.map(g => g.attributes.position.array.slice()), solids = C.solids.length, K = partOf(C, { scene, me: { x: -83, y: 0, z: -201, yaw: 0 } }), L = createLand(K); assert.ok(geo.some((g, i) => g.attributes.position.array.some((v, j) => v !== was[i][j])), 'the rim goes down'); for (let i = 0; i < 90; i++) { K.me.z -= .1; L.update(.05); L.prints('pal', K.me.x + 1, 0, K.me.z, 0, .05); } L.set({ stage: 'castle' }).glow(1).aurora(1).light(true).update(.05); assert.ok(L.calls <= 13 && L.tris <= 28000, `${L.calls} ${L.tris}`);
  Object.assign(K.me, { x: 146, z: 29 }); L.update(.05); L.set({ stage: 'melt', k: .5 }).update(.05); L.dispose(); geo.forEach((g, i) => assert.deepEqual(g.attributes.position.array, was[i])); assert.equal(C.solids.length, solids); assert.equal(scene.children.length, 1); L.update(.05); L.dispose();
});
