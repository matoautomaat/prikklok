// The snow palace quest, the people of it: the cover over Eira (echo/snow/people.js), the trail through the warm wood (trail.js) and who walks with you (follow.js).
// She herself may not change: her three files are the ones from before the quest. Tuantuan has his own test, snow_pal.test.mjs; here only what they are together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createFollow, NEAR, WAIT } from '../../web/sky/echo/snow/follow.js';
import { createTrail, steps, caps, grounds, WAY } from '../../web/sky/echo/snow/trail.js';
import { openRags, weave, createCover } from '../../web/sky/echo/snow/people.js';
const SKY = new URL('../../web/sky/', import.meta.url), A = n => new URL('assets/' + n, SKY), raw = readFileSync(A('snow_rags.pack')), DT = 1 / 60, C = makeCourse({ level: 2 }), nav = createNav(C);
const look = { toon: () => new THREE.MeshLambertMaterial(), Q: { outline: true, shadow: true }, U: {} }, wait = ms => new Promise(ok => setTimeout(ok, ms));
const ROW = 720, NB = 41;
function her() { const row = new Float32Array(ROW); for (let b = 0; b < NB; b++) for (const i of [0, 5, 10, 15]) row[b * 16 + i] = 1; row[NB * 16 + 3] = 1; return { root: new THREE.Group(), r: .3, h: 1.62, P: { row: () => row, on: true, seen: true, d: 3, shown: 1, x: 0, y: 0, z: 0, yaw: 0, slot: 0, vx: 0, vz: 0 } }; }
function person(more = {}) { const f = { root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, r: .3, h: 1.6, k: 1, place(x, y, z, a) { Object.assign(f.root.position, { x, y, z }); f.root.rotation.y = a; return f; }, fade(k) { f.k = k; return f; }, lookAt(...a) { f.eyes = a; return f; }, ...more }; return f; }

test('Eira herself is byte for byte who art/sky/eira_face.py made', () => {
  const was = { 'tales_eira.pack': '4f1085b499058869b7974fd0d8e28e9666dba68705c6718934a8c8f0f4f2756a', 'tales_eira.webp': '073127d76b69fb1f80660bd4382ee260c89cea0799e1f58b67d826d25d6325ea', 'tales_eira_s.webp': '477cb1bb5403ace314e53e4911a5ad1598546e4411724354f9f1d5790df47896' }; for (const [n, sha] of Object.entries(was)) assert.equal(createHash('sha256').update(readFileSync(A(n))).digest('hex'), sha, n);
});
const STAND = d => { const m = new Float32Array(NB * 16); for (let b = 0; b < NB; b++) { for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) m[b * 16 + c * 4 + r] = d[b * 12 + c * 3 + r]; m[b * 16 + 15] = 1; } return m; };
test('the cover: light, whole, and every knot hangs on her bones', async () => {
  assert.ok(raw.length <= 90000, raw.length); const o = await openRags(raw), { knots, knotBone, knotWeight, under, own, ownBone, ownWeight, down, rope, ropeIndex } = o.at, n = knots.length / 3, cells = o.nets.reduce((s, [, r, c, ring]) => s + (r - 1) * (ring ? c : c - 1) * 2, 0); assert.ok(cells + ropeIndex.length / 3 <= 2600); assert.equal(n, o.nets.reduce((s, [, r, c]) => s + r * c, 0));
  for (const l of [knots, own, down, rope]) for (const v of l) assert.ok(Number.isFinite(v) && Math.abs(v) < 2.2); for (const [B, W] of [[knotBone, knotWeight], [ownBone, ownWeight]]) for (let i = 0; i < B.length; i += 4) { let s = 0; for (let k = 0; k < 4; k++) { s += W[i + k]; assert.ok(B[i + k] < NB); } assert.ok(Math.abs(s - 255) <= 2, String(s)); } for (let i = 0; i < under.length; i += 2) { assert.ok(under[i] < n); assert.ok(under[i + 1] < 64); } for (const i of ropeIndex) assert.ok(i < rope.length / 3);
});
test('she stands, walks, runs, sits, bends and reaches: her own dress stays under it, and the same pose is the same cloth', async () => {
  const o = await openRags(raw), C = weave(o), moves = JSON.parse(readFileSync(new URL('../../art/sky/snow/rags_moves.json', import.meta.url))); let first = null; for (const [name, d] of Object.entries(moves)) { const M = STAND(d); C.hang(M, 1); const l = C.bare(), out = l.filter(h => h > .015).length / l.length; for (const v of C.P) assert.ok(Number.isFinite(v), name); assert.ok(out < .02, `${name}: ${(out * 100).toFixed(1)} %`); if (!first) first = [M, C.P.slice()]; }
  C.hang(first[0], 1); assert.deepEqual(C.P, first[1]);
});
// how far a point lies outside a sheet of wool that is between it and the middle of her: seen from outside it would stick through
function through(C, p, mid) {
  const s = C.nets[1], d = p.map((v, a) => v - mid[a]), len = Math.hypot(...d), at = (i, j) => { const q = C.k(s, i, j) * 3; return [C.P[q], C.P[q + 1], C.P[q + 2]]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let most = 0;
  for (let i = 0; i < s.r - 1; i++) for (let j = 0; j < s.c; j++) for (const [a, b, c] of [[at(i, j), at(i, j + 1), at(i + 1, j)], [at(i + 1, j + 1), at(i, j + 1), at(i + 1, j)]]) { const e = sub(b, a), f = sub(c, a), h = x(d, f), det = dot(e, h); if (Math.abs(det) < 1e-9) continue; const o = sub(mid, a), u = dot(o, h) / det, g = x(o, e), v = dot(d, g) / det, l = dot(f, g) / det; if (u < 0 || v < 0 || u + v > 1 || l <= 0) continue; if (l > 1) return 0; most = Math.max(most, (1 - l) * len); } // more wool outside it: nobody sees it
  return most;
}
const mids = (C, i) => { const w = C.nets[0], m = [0, 0, 0]; for (let j = 0; j < w.c; j++) for (let a = 0; a < 3; a++) m[a] += C.P[C.k(w, i, j) * 3 + a] / w.c; return m; };
test('she bends down with a palm on the ground: no sack and no rope sticks through the shawl, and her knees stay under the skirt', async () => {
  const bends = JSON.parse(readFileSync(new URL('../../art/sky/snow/rags_bends.json', import.meta.url))), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length); let seen = 0;
  for (const [name, d] of Object.entries(bends)) {
    const scene = new THREE.Scene(), figure = her(), row = figure.P.row(); row.set(STAND(d)); const cover = createCover({ THREE, w: { scene, look }, look, tier: 'low', low: true, now: () => 0 }, figure, { get: async () => buf }); await cover.ready; cover.shown(1).hood(1).fray(0).update(DT);
    const o = await openRags(raw), C = weave(o), w = C.nets[0]; C.hang(row, 1, 0); let bad = 0, worst = 0; const look1 = (p, i) => { const h = through(C, p, mids(C, i)); if (h > .004) bad++; worst = Math.max(worst, h); };
    for (let i = 0; i < 5; i++) for (let j = 0; j < w.c; j++) look1([0, 1, 2].map(a => C.P[C.k(w, i, j) * 3 + a]), i);
    const pos = cover.mesh.geometry.attributes.position, n = o.at.rope.length / 3; for (let i = pos.count - n; i < pos.count; i++) if (o.at.rope[(i - pos.count + n) * 3 + 1] > 1) look1([pos.getX(i), pos.getY(i), pos.getZ(i)], 3);
    assert.ok(bad <= 4 && worst < .08, `${name}: ${bad} points, ${(worst * 100).toFixed(1)} cm`); seen++;
    if (name !== 'bend1') { const at = (b, p) => [0, 1, 2].map(a => row[b * 16 + a] * p[0] + row[b * 16 + 4 + a] * p[1] + row[b * 16 + 8 + a] * p[2] + row[b * 16 + 12 + a]), hip = at(0, [0, 1.082, -.017]); for (const [b, x] of [[13, .08], [16, -.08]]) assert.ok(Math.hypot(...at(b, [x, .55, 0]).map((v, a) => v - hip[a])) < .3, name + ': a knee'); }
    cover.dispose();
  } assert.equal(seen, 4);
});
test('the hood slides back beside and over her head, evenly, and never before her face', async () => {
  const o = await openRags(raw), C = weave(o), M = STAND(o.stand), h = C.nets[2]; let was = null; for (let k = 100; k >= 0; k -= 2) { C.hang(M, k / 100); const p = C.P.slice(h.at * 3, (h.at + h.r * h.c) * 3); for (let i = 0; i < p.length; i += 3) assert.ok(!(Math.abs(p[i]) < .055 && p[i + 1] > 1.55 && p[i + 1] < 1.70 && p[i + 2] > .03), `hood ${k / 100}: ${p.slice(i, i + 3)}`); if (was) { let far = 0; for (let i = 0; i < p.length; i += 3) far = Math.max(far, Math.hypot(p[i] - was[i], p[i + 1] - was[i + 1], p[i + 2] - was[i + 2])); assert.ok(far < .06, `${k}: ${far}`); } was = p; }
});
test('fray 0 is all of it, fray 1 is nothing of it, hood and shown follow, and nothing is left behind', async () => {
  const scene = new THREE.Scene(), figure = her(), K = { THREE, w: { scene, look }, look, tier: 'low', low: true, still: false, now: () => 0 }, cover = createCover(K, figure, { get: async () => raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) }); await cover.ready; const before = scene.children.length;
  cover.shown(1); cover.hood(1); cover.fray(0); cover.update(DT); assert.ok(cover.calls === 1 && cover.tris > 1500 && cover.tris <= 2600, [cover.calls, cover.tris].join()); for (const k of [.25, .5, .75]) { cover.fray(k); cover.hood(1 - k); cover.update(DT); assert.ok(cover.calls >= 1); }
  cover.fray(1); cover.update(DT); assert.equal(cover.calls, 0); assert.equal(cover.tris, 0); cover.fray(0); cover.update(DT); assert.equal(cover.calls, 1, 'the film can be played again'); cover.shown(0); cover.update(DT); assert.equal(cover.calls, 0); for (const v of figure.P.row()) assert.ok(Number.isFinite(v)); cover.dispose(); assert.ok(scene.children.length < before || before === 0); let m = 0; scene.traverse(x => { if (x.isMesh) m++; }); assert.equal(m, 0);
});

test('the trail lies on the ground, close enough to follow, away from wild homes', () => {
  const l = steps(), y = grounds(C, l); assert.ok(l.length >= 12 && l.length <= 18, l.length); y.forEach((h, i) => assert.ok(h !== null, l[i].join())); for (let i = 1; i < l.length; i++) assert.ok(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) < 4.6); for (const [x, z] of WAY) for (const h of C.homes) assert.ok(Math.hypot(h.x - x, h.z - z) >= 8, h.id);
  const c = caps(); for (let i = 1; i < 3; i++) assert.ok(Math.abs(Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) - 1.2) < .05); for (const [x, z] of c) assert.ok(nav.free(x, -2.3, z, .3), 'he needs room to come up');
});
test('the trail: the next three flowers wait, the wrong cap only says pof, the odd one is he; the service has the last word', async () => {
  const scene = new THREE.Scene(), said = [], asked = [], done = [], me = { x: -36, y: .4, z: 13, yaw: 0 }; let good = false; const pal = person({ pops: 0, pop: async () => { pal.pops++; }, offer: id => { pal.gives = id; }, voice: n => { pal.sang = n; }, stop() {} });
  const T = createTrail({ THREE, C, w: { scene }, look, me, tier: 'low', low: true, still: false, t: k => k, say: (who, key) => { said.push(key); }, ask: async (who, key, b) => { asked.push([key, ...b].join()); return true; }, call: async k => ({ ok: good && k === 'pal' }) }), run = s => { for (let i = 0; i < s * 60; i++) T.update(DT); };
  assert.equal(T.calls, 0); T.set({ on: true, n: 4, pal, done: r => done.push(r) }); run(1); assert.ok(T.calls <= 5 && T.tris <= 5000, [T.calls, T.tris].join()); const up = T.flowers.filter(f => f.k > .5).length; assert.ok(up >= 3 && up <= 6, up); assert.ok(T.flowers[0].lit > .8 && T.flowers.at(-1).lit < .1);
  for (const [i, k] of [[2, 'trail_1'], [4, 'trail_2'], [6, 'trail_3']]) { me.x = WAY[i][0]; me.z = WAY[i][1]; me.y = i > 3 ? -2.4 : 0; run(.4); assert.ok(said.includes(k), k); } assert.equal(pal.sang, 'la'); assert.equal(T.near, null);
  const c = T.caps; me.x = c[0][0]; me.z = c[0][1] + 1.1; run(.1); assert.equal(T.near.id, 'cap'); assert.equal(T.near.label, 'b_pal'); T.near.use(); await wait(1); assert.equal(pal.pops, 0); assert.equal(T.found, false); run(1.5);
  me.x = c[1][0]; run(.1); T.near.use(); await wait(5); assert.equal(T.found, false, 'refused: he is back under his bowl'); assert.equal(pal.k, 0); good = true; run(.1); T.near.use(); await wait(5); assert.equal(T.found, true); assert.equal(pal.k, 1); assert.equal(pal.gives, 'feather'); assert.deepEqual(asked, ['pal_feather,b_follow,b_wait']); assert.deepEqual(done, [{ follow: true }]); assert.equal(T.near, null);
  assert.ok(T.calls <= 5); T.dispose(); assert.equal(scene.children.length, 0);
});

const sides = () => [person(), person()], DOWN = .06;
function walk(points, V, { after = 4, check = null } = {}) { // you, along these points, with both of them behind you
  const me = { x: points[0][0], y: 0, z: points[0].at(-1), yaw: 0, vx: 0, vz: 0, ground: true }; me.y = nav.floor(me.x, me.z, (points[0].length > 2 ? points[0][1] : 0) + 1); const K = { C, me, w: null, say() {} }, [a, b] = sides(), E = createFollow(K, a, { r: 1.7, side: -1 }), T = createFollow(K, b, { r: 1.7, side: 1 }); E.start({ x: me.x + .9, y: me.y, z: me.z }); T.start({ x: me.x - .9, y: me.y, z: me.z });
  const step = () => { for (const F of [E, T]) { F.update(DT); if (!F.b || F.hidden) continue; const p = F.b, d = Math.hypot(p.x - me.x, p.z - me.z); if (Math.abs(p.y - me.y) < 1.5) assert.ok(d >= NEAR, `${F.who} at ${d.toFixed(2)} m`); assert.ok(nav.free(p.x, p.y + .2, p.z, .2, p), `${F.who} in something at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); assert.ok(Math.abs(nav.floor(p.x, p.z, p.y + .1) - p.y) < .45 + DOWN, 'feet on the ground'); } check?.(E, T, me); };
  for (const q of points.slice(1)) for (let i = 0; i < 5000; i++) { const dx = q[0] - me.x, dz = q.at(-1) - me.z, d = Math.hypot(dx, dz); if (d < .2) break; me.yaw = Math.atan2(dx, dz); me.vx = dx / d * V; me.vz = dz / d * V; me.x += me.vx * DT; me.z += me.vz * DT; const f = nav.floor(me.x, me.z, me.y + .3); if (f > -1e8) me.y = f; step(); }
  me.vx = me.vz = 0; for (let i = 0; i < after * 60; i++) step(); return { E, T, me, a, b, K, step };
}
test('along every road of the isles, walking and running: never within .6 m of you, never in a wall, and there when you stop', () => {
  for (const V of [2, 6.5]) for (const r of C.trails) { const { E, T, me, a } = walk(r.pts, V, { after: 6 }); for (const F of [E, T]) { assert.equal(F.hidden, false, `${F.who} ${r.from} ${r.to} ${V} ${me.x} ${me.y} ${me.z}`); assert.ok(Math.hypot(F.b.x - me.x, F.b.z - me.z) < 8.5, `${r.from} ${r.to} ${V}: ${Math.hypot(F.b.x - me.x, F.b.z - me.z).toFixed(1)}`); } assert.equal(a.k, 1); E.dispose(); T.dispose(); }
});
test('she keeps to your left, he to your right, and standing still they look where you look', () => {
  const { E, T, me, a } = walk([[-60, 14], [-65, 9], [-66, 2], [-66, -4]], 2.4), l = F => (F.b.x - me.x) * Math.cos(me.yaw) - (F.b.z - me.z) * Math.sin(me.yaw); // + is your left when you look along +z
  assert.ok(l(E) * l(T) < 0, [l(E), l(T)].join()); assert.ok(l(E) > 0, 'she is on the left'); assert.ok(a.eyes[0] !== null && Math.abs(Math.atan2(a.eyes[0] - me.x, a.eyes[2] - me.z) - me.yaw) < .1); E.dispose(); T.dispose();
});
test('you run into her: she makes room at once', () => {
  const { E, T, me, step } = walk([[-60, 14], [-65, 9], [-66, 2]], 2); for (let k = 0; k < 6; k++) { const b = (k % 2 ? T : E).b; for (let i = 0; i < 90; i++) { const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz) || 1, x = me.x + dx / d * 7 * DT, z = me.z + dz / d * 7 * DT; if (!nav.free(x, me.y + .2, z, .3)) break; me.yaw = Math.atan2(dx, dz); me.vx = dx / d * 7; me.vz = dz / d * 7; me.x = x; me.z = z; step(); } } E.dispose(); T.dispose();
});
test('a jump of forty metres: they are with you again, and they do not pop up in the picture', () => {
  const { E, T, me, step } = walk([[-60, 14], [-65, 9], [-66, 2]], 2); me.x = 0; me.z = 6; me.y = nav.floor(0, 6, 3); for (let i = 0; i < 60 * 6; i++) step(); for (const F of [E, T]) { assert.equal(F.hidden, false); assert.ok(Math.hypot(F.b.x - me.x, F.b.z - me.z) < 5); assert.equal(F.shown, 1); } E.dispose(); T.dispose();
});
test('wait a moment: she stays, at most three minutes; in a fight they step aside and look on, and they are never lost', () => {
  const { E, T, me, step, K } = walk([[-60, 14], [-65, 9], [-66, 2]], 2); E.hold(); const x = E.b.x, z = E.b.z; me.z -= 9; for (let i = 0; i < 600; i++) step(); assert.equal(E.state, 'hold'); assert.ok(Math.hypot(E.b.x - x, E.b.z - z) < .8); for (let i = 0; i < 60 * WAIT; i++) E.update(DT); assert.equal(E.state, 'follow'); for (let i = 0; i < 400; i++) step(); assert.ok(Math.hypot(E.b.x - me.x, E.b.z - me.z) < 5);
  const far = F => Math.hypot(F.b.x - me.x, F.b.z - me.z); K.fight = () => true; for (let i = 0; i < 240; i++) step(); for (const F of [E, T]) { assert.ok(!F.hidden && F.shown === 1, F.who); assert.ok(far(F) > 3.5 && far(F) < 14, F.who + far(F)); }
  me.x = 0; me.z = 6; me.y = nav.floor(0, 6, 3); for (let i = 0; i < 120; i++) step(); for (const F of [E, T]) assert.ok(!F.hidden && F.shown > .5 && far(F) < 14, 'the fight went on elsewhere: two seconds, and they are there ' + F.who); K.fight = () => false; for (let i = 0; i < 300; i++) step(); for (const F of [E, T]) assert.ok(!F.hidden && far(F) < 5); E.dispose(); T.dispose();
});
test('goodbye: a word, some steps toward home, and out of sight at the end; nothing of them stays in the world', async () => {
  const was = nav.bodies.length, { E, T, me, a, b, K, step } = walk([[-60, 14], [-65, 9], [-66, 2]], 2), said = []; K.say = (who, key) => said.push(who + ' ' + key); const from = { x: E.b.x, z: E.b.z }, out = [E.leave([-66, -40]), T.leave([-66, -40])]; let far = 0; for (let i = 0; i < 60 * 12 && (E.on || T.on); i++) { step(); if (E.b) far = Math.max(far, Math.hypot(E.b.x - from.x, E.b.z - from.z)); }
  assert.deepEqual(await Promise.all(out), [true, true]); assert.deepEqual(said, ['eira tired_e', 'pal tired_b']); assert.ok(far > 4 && far < 7.5, far); assert.equal(a.k, 0); assert.equal(b.k, 0); assert.equal(E.on, false); assert.ok(me); assert.equal(nav.bodies.length, was); E.start({ x: -66, y: -2.4, z: 2 }); assert.equal(E.on, true); E.dispose(); T.dispose(); assert.equal(nav.bodies.length, was);
});
test('a goodbye that was cut off does not spoil the next one: again a look, all the steps and a slow end', async () => {
  for (const cut of ['start', 'stop']) for (const wait of [.5, 1.8, 3]) { const { E, T, me, step } = walk([[-60, 14], [-65, 9], [-66, 2]], 2), run = s => { for (let i = 0; i < s * 60; i++) step(); }; T.dispose();
    const first = E.leave([-66, -40]); run(wait); if (cut === 'stop') E.stop(); E.start(cut === 'stop' ? { x: me.x + .9, y: me.y, z: me.z } : null); assert.equal(await first, false); run(4); assert.equal(E.shown, 1); const from = { x: E.b.x, z: E.b.z }, out = E.leave([-66, -40]); let far = 0, s = 0, still = 0; for (; s < 12 && E.on; s += DT) { step(); if (E.b) { const d = Math.hypot(E.b.x - from.x, E.b.z - from.z); far = Math.max(far, d); if (s < 1.5) still = Math.max(still, d); } }
    assert.equal(await out, true); assert.ok(still < .3, `${cut} ${wait}: she looks home first, ${still}`); assert.ok(far > 4 && far < 7.5, `${cut} ${wait}: ${far.toFixed(2)} m`); assert.ok(s > 4, `${cut} ${wait}: gone in ${s.toFixed(2)} s`); E.dispose(); }
});
test('together they stay small', { skip: !existsSync(A('snow_pal.pack')) }, async () => {
  const pal = statSync(A('snow_pal.pack')).size; assert.ok(pal <= 150000, pal); const { readPack } = await import('../../web/sky/echo/beasts.js'), { gunzipSync } = await import('node:zlib'), f = readPack(new Uint8Array(gunzipSync(readFileSync(A('snow_pal.pack'))))).find(Boolean); assert.ok(f.ranges[0][1] / 3 <= 4500);
});
