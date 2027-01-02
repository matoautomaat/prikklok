// THE GIANT THAT COMES APART (web/sky/combat/finale_pieces.js): the cutting of every giant from its real pack, and the pieces as the film uses them. No picture: that is tests/sky/tools/pieces.cjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts, readPack } from '../../web/sky/echo/beasts.js'; import { GIANT_KINDS, DEMON_KINDS } from '../../web/sky/echo/rules/giants.js'; import { cutShape, splitOf, createPieces, preparePieces, piecePaints, cutLord } from '../../web/sky/combat/finale_pieces.js'; import { uncut } from '../../web/sky/combat/duel/uncut.js';
const file = id => new URL(`../../web/sky/assets/beasts/${id}.pack`, import.meta.url), IDS = [...new Set([...GIANT_KINDS, ...DEMON_KINDS].map(g => g.id))].filter(id => fs.existsSync(file(id)) && zlib.gunzipSync(fs.readFileSync(file(id))).subarray(0, 4).toString() !== 'glTF' /* Sivarre: no beast, see the last test */), form = id => readPack(new Uint8Array(zlib.gunzipSync(fs.readFileSync(file(id))))).at(-1);
const cutOf = f => { const r = f.ranges[0]; return cutShape({ ...f.geo, I: f.geo.I.slice(r[0], r[0] + r[1]) }, f.bones, splitOf(f.id, f.bones)); }, spot = (P, i) => `${Math.round(P[i * 3] * 2e3)},${Math.round(P[i * 3 + 1] * 2e3)},${Math.round(P[i * 3 + 2] * 2e3)}`;

test('every giant is cut into 5 to 7 pieces, with a head, a front and a back, and nothing hangs between two of them', () => {
  assert.ok(IDS.length >= 15, `only ${IDS.length} giants found`);
  for (const id of IDS) {
    const f = form(id); f.id = id; const o = cutOf(f), kinds = o.pieces.map(p => p.kind); assert.ok(kinds.length >= 5 && kinds.length <= 7, `${id}: ${kinds.length} pieces`); for (const k of ['head', 'front', 'back']) assert.ok(kinds.includes(k), `${id} has no ${k}`); for (const p of o.pieces) assert.ok(p.tris >= 60, `${id}: ${p.kind} is next to nothing (${p.tris})`);
    for (let i = 0; i < o.I.length; i += 3) assert.ok(o.piece[o.I[i]] === o.piece[o.I[i + 1]] && o.piece[o.I[i]] === o.piece[o.I[i + 2]], `${id}: a triangle between two pieces`);
    for (const l of [o.P, o.N, o.W]) assert.ok(l.every(Number.isFinite), `${id}: a point that is no number`); for (let i = 0; i < o.W.length; i += 4) assert.ok(Math.abs(o.W[i] + o.W[i + 1] + o.W[i + 2] + o.W[i + 3] - 1) < .02, `${id}: bones that do not add up`);
  }
});
// An edge of skin without a lid: only where a line of the cut is too short to have a surface (fewer than three points: the hem of a cloth). The free end of a sheet is an open edge of the flesh, not a hole.
test('every cut is closed: no skin along it without a lid', () => {
  for (const id of IDS) {
    const f = form(id); f.id = id; const o = cutOf(f), old = new Set(); for (let i = 0; i < f.geo.P.length / 3; i++) old.add(spot(f.geo.P, i)); let open = 0, all = 0; const edges = new Map();
    for (let i = 0; i < o.I.length; i += 3) for (let k = 0; k < 3; k++) { const a = o.I[i + k], b = o.I[i + (k + 1) % 3], x = spot(o.P, a), y = spot(o.P, b); if (x === y || old.has(x) || old.has(y)) continue; const e = `${o.piece[a]}|${x < y ? x + '|' + y : y + '|' + x}`; const q = edges.get(e) || [0, false]; edges.set(e, [q[0] + 1, q[1] || i < o.skin]); }
    for (const [n, skin] of edges.values()) { all++; if (n === 1 && skin) open++; } assert.ok(all > 300, `${id}: hardly cut at all`); assert.ok(open <= all * .015, `${id}: ${open} of ${all} edges along the cuts are open`);
  }
});

globalThis.fetch = async u => { const f = String(u.url || u).split('/').pop().split('?')[0]; return new Response(fs.readFileSync(file(f.replace('.pack', '')))); };
globalThis.createImageBitmap ||= async () => ({ width: 1, height: 1, close() {} }); // without it the creatures come as simple stand-ins, and nothing is tested
const look = { toon: () => { const m = new T.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look);
async function stage(id, seed = 5) { await beasts.load(id); const B = beasts.make(id, 1), scene = new T.Scene(), S = { t: 0, low: true, w: { scene, tier: 'low', look }, foe: { e: { id }, p: new T.Vector3(), tall: 6 }, kit: { beast: () => B }, ground: () => 0 }; scene.add(B.root); B.scale(6 / B.h); B.place(0, 0, 0, 0); assert.equal(B.body.form.geometry.userData.ranges[0][1], form(id).ranges[0][1], `${id} is a stand-in here, not its real body`); B.body.move && B.tick(1 / 30, true, false); return { B, S, scene, P: createPieces(S, { seed }) }; }
function film({ P, S }, fps, end = 9) { // the hound has the head, shakes, tears it off, swallows it; the rest falls
  const at = new T.Vector3(), done = new Set(), once = (t, k, f) => { if (S.t >= t - 1e-6 && !done.has(k)) { done.add(k); f(); } }; P.cut(); const from = P.where('head').clone();
  for (let i = 1; i <= end * fps; i++) { S.t = i / fps; if (S.t <= 1.5 + 1e-6 && P.list[0]) P.hold(P.list[0], at.copy(from).add(new T.Vector3(Math.sin(S.t * 9) * .8, S.t, 0))); once(1, 'a', () => P.tear(P.list[0], { stay: true, at: 1 })); once(1.5, 'b', () => P.tear(P.list[1], { v: new T.Vector3(3, 4, 0), at: 1.5 })); once(2, 'c', () => P.tear('front', { at: 2 })); if (S.t > 1.5) P.swallow(P.list[0], at, Math.min(1, (S.t - 1.5) * 2)); P.drip(at, 1); P.step(S.t, 1 / fps); }
  return P.list.map(L => [L.gone, L.down, ...L.at.toArray().map(x => +x.toFixed(4))]);
}
test('the pieces are held, torn, swallowed and lie still; the same seed gives the same; the giant comes back', async () => {
  for (const id of IDS) {
    const a = await stage(id), mask = a.B.body.mesh.layers.mask, n = a.scene.children.length, bones = a.B.body.frame.boneMatrices.slice(), body = a.B.body.mesh.matrix.clone(), r = film(a, 30), c = a.P.count(); assert.equal(r[0][0], true, `${id}: the head is not gone`);
    a.P.list.forEach((L, i) => { if (!i) return; assert.ok(L.at.toArray().every(Number.isFinite), `${id}: ${L.kind} is nowhere`); assert.ok(L.at.y > -.3 && L.at.y < 6 && Math.hypot(L.at.x, L.at.z) < 25, `${id}: ${L.kind} lies at ${L.at.toArray()}`); assert.ok(L.down, `${id}: ${L.kind} never lies still`); });
    const own = a.B.body.form.geometry.userData.ranges[0][1] / 3 * 2; assert.ok(c.draws - 1 <= 14, `${id}: ${c.draws} draws`); assert.ok(c.triangles - own <= 25000, `${id}: ${c.triangles - own} triangles extra`);
    a.P.dispose(); assert.equal(a.B.body.mesh.layers.mask, mask); assert.ok(a.scene.children.length < n, 'something stays behind'); beasts.free(a.B);
    const b = await stage(id); b.B.body.frame.boneMatrices.set(bones); b.B.body.mesh.matrix.copy(body); /* the pose is the film's: the same for both */ assert.deepEqual(film(b, 30), r, `${id}: not the same a second time`); const was = b.P.list.map(L => L.at.toArray()); b.P.step(b.S.t, 0); assert.deepEqual(b.P.list.map(L => L.at.toArray()), was, 'it moves while the clock stands still'); b.P.dispose(); beasts.free(b.B);
  }
});

test('only the cut (cutLord): every part is where it is on the giant, moves by itself, and only a seam that is open shows flesh', async () => {
  for (const id of IDS) {
    const { B, P } = await stage(id); P.dispose(); B.root.updateMatrixWorld(true); const G = cutLord(B.body, 1), F = G.mesh.skeleton.boneMatrices, n = B.body.form.bones.length, was = B.body.frame.boneMatrices; for (const k of ['front', 'back', 'head']) assert.ok(G.parts[k], `${id} has no ${k}`);
    for (const [k, q] of Object.entries(G.parts)) { assert.ok([...q.at.toArray(), ...q.joint.toArray(), ...q.out.toArray(), q.r].every(Number.isFinite), `${id}: ${k}`); assert.ok(Math.abs(q.out.length() - 1) < 1e-3 && q.at.length() < 14 && q.r > .02 && q.joint.distanceTo(q.at) < 9, `${id}: ${k} is not on the giant: at ${q.at.toArray()} joint ${q.joint.toArray()} out ${q.out.length()} r ${q.r}`); }
    for (let i = 0; i < n * 16; i++) assert.ok(Math.abs(F[G.parts.head.o * n * 16 + i] - was[i]) < 1e-3, `${id}: it jumps when it is cut`); const other = F.slice(G.parts.front.o * n * 16, (G.parts.front.o + 1) * n * 16);
    G.put('head', new T.Matrix4().makeTranslation(0, 3, 0)); assert.notEqual(F[G.parts.head.o * n * 16 + 13], was[13]); assert.deepEqual(F.slice(G.parts.front.o * n * 16, (G.parts.front.o + 1) * n * 16), other); G.put('head', null); assert.ok(F.slice(G.parts.head.o * n * 16, (G.parts.head.o + 1) * n * 16).every(x => x === 0)); G.put('no such part', null); G.dispose(); beasts.free(B);
  }
});
test('a giant whose file did not come (a simple stand-in body, perhaps without a tail or a head) breaks nothing', async () => {
  const bitmap = globalThis.createImageBitmap, warn = console.warn; globalThis.createImageBitmap = async () => { throw new Error('no picture'); }; console.warn = () => {}; const poor = await createBeasts(look);
  try { for (const id of IDS) { await poor.load(id); const B = poor.make(id, 1), scene = new T.Scene(), S = { t: 0, low: true, w: { scene, tier: 'low', look }, foe: { e: { id }, p: new T.Vector3(), tall: 6 }, kit: { beast: () => B }, ground: () => 0 }; scene.add(B.root); B.tick(1 / 30, true, false); const P = createPieces(S, { seed: 2 }); film({ P, S }, 30, 4); for (const L of P.list) if (!L.gone) assert.ok(L.at.toArray().every(Number.isFinite), `${id}: ${L.kind}`); P.dispose(); const G = cutLord(B.body, 1); for (const q of Object.values(G.parts)) assert.ok(q.r > 0); G.dispose(); poor.free(B); } } finally { globalThis.createImageBitmap = bitmap; console.warn = warn; }
});
test('a boss with a model of its own (Sivarre) has nothing to cut: no pieces, no error, and it stays as it is; every other giant goes into the film as it is', async () => {
  const root = new T.Group(), B = { root, duel: true, body: { mesh: root, form: { h: 3.8 }, mat: {} } }, U = uncut(B), scene = new T.Scene(), S = { t: 0, low: true, w: { scene, tier: 'low', look }, foe: { e: { id: 'sivarre' }, p: new T.Vector3(), tall: 3.8 }, kit: { beast: () => U }, ground: () => 0 }; scene.add(root); assert.equal(uncut(B), U); assert.equal(U.root, root); assert.equal(U.body, null); assert.ok(B.body); const other = { body: {} }; assert.equal(uncut(other), other); assert.equal(uncut(undefined), undefined);
  await preparePieces(U); assert.ok(piecePaints(U).length); const n = scene.children.length, P = createPieces(S, { seed: 1 }); P.show(true); P.cut(); P.tear('front', { at: 0 }); for (let i = 1; i < 60; i++) { S.t = i / 30; P.step(S.t, 1 / 30); } assert.equal(P.list.length, 0); P.show(false); P.dispose(); assert.equal(scene.children.length, n); assert.ok(root.visible && root.layers.mask === 1);
});
