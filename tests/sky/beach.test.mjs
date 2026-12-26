// Coral Beach on Ebbstone Coast: you can walk there, the sand goes down into the sea, everything stands where it can stand, and the rally over the net.
//   node --test tests/sky/beach.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { BEDS, BOX, CART, COURT, DEEP, FIRE, FLOOR, GRILL, HAMMOCK, OUT, PIER, SEA_Y, STAGE, TOWELS, TOWER, WAY, BEACH_TEXTS, shoreOf } from '../../web/sky/places/skerry_beach.js';
import { createRally } from '../../web/sky/echo/beach/rally.js';
import { lying, swimming } from '../../web/sky/echo/beach/play.js';
import { fresh } from '../../web/sky/echo/dances.js';
import { DEN } from '../../web/sky/places/skerry.js';
import { WAYS } from '../../web/sky/places/skerry_plan.js';
const C = makeCourse(), land = C.solids.find(s => s.kind === 'land');

test('the last bit of the salt way onto the beach is short, flat and on the ground', () => {
  let l = 0; for (let i = 1; i < WAY.length; i++) { const [a, b] = [WAY[i - 1], WAY[i]], n = 12; l += Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; assert.ok(land.sd(x, z) < -1, `${x} ${z}`); assert.ok(Math.abs(C.ground(x, z)) < .35, `${x} ${z} ${C.ground(x, z)}`); } }
  assert.ok(l < 48, `${l} metres`); assert.ok(WAYS.salt.some(([x, z]) => Math.hypot(WAY[0][0] - x, WAY[0][1] - z) < 3), 'it begins on the way from the wharf');
});
test('it lies far from the shore of the giant, and the area has a name in both languages', () => {
  for (const x of [BOX.x0, BOX.x1]) for (const z of [BOX.z0, BOX.z1]) assert.ok(Math.hypot(x - DEN.x, z - DEN.z) > 60); assert.equal(C.areaAt(-60, 55).key, 'sk_beach'); assert.equal(C.areaAt(C.start.x, C.start.z).key, 'sk_wharf');
  for (const [k, v] of Object.entries(BEACH_TEXTS)) assert.ok(v.length === 2 && v[0] && /[\u4e00-\u9fff]/.test(v[1]), k); assert.deepEqual(BEACH_TEXTS['area.sk_beach'], ['Coral Beach', '珊瑚海滩']);
});
test('from the sand into the sea: softly down, never a step, deep enough to swim, and there is ground as far as you may go', () => {
  for (let x = -84; x <= -38; x += 2) { const s = shoreOf(x); assert.ok(Math.abs(C.ground(x, s) - SEA_Y) < .12, `the line of the water at ${x}: ${C.ground(x, s)}`); let y = C.ground(x, 46); for (let z = 46; z < s + 9; z += .25) { const q = C.ground(x, z); assert.ok(Math.abs(q - y) < .14, `${x} ${z}: ${y} ${q}`); y = q; } }
  for (let x = -74; x <= -46; x += 4) assert.ok(land.sd(x, shoreOf(x) + 12) < -2, `ground under the water at ${x}`); assert.ok(C.ground(-60, shoreOf(-60) + OUT - 1) < DEEP + .1); assert.ok(land.sd(-60, shoreOf(-60) + OUT) < -2);
});
test('nothing stands in the water, in the way or over the edge', () => {
  for (const q of [CART, GRILL, STAGE, FIRE, FLOOR, TOWER, HAMMOCK, ...[...BEDS, ...TOWELS].map(([x, z]) => ({ x, z }))]) { assert.ok(land.sd(q.x, q.z) < -3, `${q.x} ${q.z} on the land`); assert.ok(q.z < shoreOf(q.x) - 2.4, `${q.x} ${q.z} dry`); assert.ok(!(Math.abs(q.x - COURT.x) < COURT.hx && Math.abs(q.z - COURT.z) < COURT.hz), 'the court is free'); }
  for (const h of C.homes || []) assert.ok(!(h.x > BOX.x0 && h.x < BOX.x1 && h.z > BOX.z0 && h.z < BOX.z1), 'no home on the beach'); for (const h of C.finds || []) assert.ok(!(h.x > BOX.x0 && h.x < BOX.x1 && h.z > BOX.z0 && h.z < BOX.z1), 'no find on the beach');
});

test('the pier: dry from the sand to its end, no step on the way, open water to jump into and to swim under', () => {
  let y = C.ground(PIER.x, PIER.ramp - 1); for (let z = PIER.ramp - 1; z < PIER.z0; z += .2) { const k = Math.max(0, (z - PIER.ramp) / (PIER.z0 - PIER.ramp)), a = C.ground(PIER.x, PIER.ramp), q = Math.max(C.ground(PIER.x, z), a + (PIER.y - a) * k * (z > PIER.ramp)); assert.ok(Math.abs(q - y) < .2, `${z}`); y = q; }
  assert.ok(PIER.y > SEA_Y + .5); const far = PIER.z1 + PIER.end * 2 + 1.2; assert.ok(C.ground(PIER.x, far) < -1.4, `${C.ground(PIER.x, far)}`); assert.ok(land.sd(PIER.x, far) < 0, 'ground under who jumps'); assert.ok(land.sd(PIER.x, PIER.z1 + PIER.end * 2) < -1);
});

const run = (G, s, each = () => {}, me) => { for (let t = 0; t < s; t += 1 / 60) { G.update(1 / 60, me); each(t); } };
test('the rally: the ball goes on for minutes, over the net and back, and everybody stays on his own side', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), seen = new Set(); let n = 0, cross = 0, last = 0; G.on.touch = k => { n++; seen.add(k); };
  run(G, 180, () => { const b = G.ball; assert.ok([b.x, b.y, b.z].every(Number.isFinite)); assert.ok(b.y > 0 && b.y < 6 && Math.abs(b.x - COURT.x) < COURT.hx + 1.5 && Math.abs(b.z - COURT.z) < COURT.hz + 1.5, JSON.stringify(b)); const s = Math.sign(b.x - COURT.x); if (s && s !== last) { if (last) { cross++; assert.ok(b.y > 2.0, 'over the net: ' + b.y); } last = s; } for (const p of G.players) assert.ok((p.x - COURT.x) * p.side > .3); });
  assert.ok(n > 80, `${n} touches`); assert.ok(cross > 35, `${cross} times over`); for (const k of ['bbump', 'bset', 'bspike', 'bdive']) assert.ok(seen.has(k), k); assert.equal(G.row, 0, 'without you nothing is counted');
});
test('you join by standing there: the ball comes to you, a tap in time keeps it up, a miss is saved and only starts the row again', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), me = { x: COURT.x - 3, y: 0, z: COURT.z }, rows = [], drops = [], saves = []; G.on.row = n => rows.push(n); G.on.drop = n => drops.push(n); G.on.touch = k => k === 'save' && saves.push(k); let mine = 0;
  run(G, 60, () => { if (G.mine >= 0 && G.left < .3 && G.hit()) mine++; }, me); assert.ok(mine > 8, `${mine} times to you in a minute`); assert.ok(rows.includes(12), rows.join()); assert.equal(saves.length, 0); assert.ok(G.row > 12);
  run(G, 12, () => {}, me); assert.ok(saves.length >= 1 && drops.length === 1); run(G, 3, () => {}, { x: 0, y: 0, z: 0 }); assert.equal(G.inside, false); assert.equal(G.mine, -1);
});
test('nobody of the team walks or dives through you or your friend', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), me = { x: COURT.x - 3, y: 0, z: COURT.z + .4 }, mate = { x: COURT.x + 3.4, y: 0, z: COURT.z - .6 }; let low = 9;
  for (let t = 0; t < 90; t += 1 / 60) { G.update(1 / 60, me, [mate]); if (G.mine >= 0 && G.left < .3 && t % 20 < 14) G.hit(); for (const p of G.players) for (const q of [me, mate]) low = Math.min(low, Math.hypot(p.x - q.x, p.z - q.z)); } assert.ok(low > .9, `${low}`);
});
test('a tap too early does nothing, a little late still counts, and you may walk while the ball is on its way', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), me = { x: COURT.x - 3, y: 0, z: COURT.z }; let got = 0; G.on.touch = k => { if (k === 'me') got++; };
  const until = f => { for (let i = 0; i < 4000 && !f(); i++) G.update(1 / 60, me); }; until(() => G.mine >= 0 && G.left > 1); assert.equal(G.hit(), false); me.z += 1.2; until(() => G.left < -.05); assert.equal(G.hit(), true); G.update(1 / 60, me); assert.equal(got, 1);
});
test('the bodies: on the back with the head low, and in the water with the head above it', () => {
  const P = lying(fresh(), 1, .1); assert.ok(P.tip < -1.4); assert.ok(P.y + .865 < .3); const Q = swimming(fresh(), 1, 1.22, 1); assert.ok(Math.abs(Q.y + .865 - 1.13) < .12, 'the back at the water'); const S = swimming(fresh(), 1, 1.22, 0); assert.ok(S.y + .865 + .5 > 1.22 && S.y + .865 < 1.22, 'shoulders out');
});

// ---- the three strong men
const { readFileSync, statSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'), { register } = await import('node:module');
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'data:text/javascript,' + encodeURIComponent("import { readFileSync } from 'node:fs'; export const bytes = async u => readFileSync(new URL(u)), picture = async () => ({ width: 4, height: 4 }), once = () => {}, sheet = u => ({ url: u, q: 1 });"), shortCircuit: true } : n(s, c); }`));
const file = n => new URL('../../web/sky/assets/' + n, import.meta.url), M = await import('../../web/sky/echo/beach/men.js'), draw = await import('../../web/sky/echo/folk_draw.js');
test('the men: small files, few triangles, the bones of everybody, and every point hangs on bones that exist', () => {
  const one = (statSync(file('beachmen.pack')).size + statSync(file('beachmen.webp')).size) / 3; assert.ok(one <= 180e3, `${one} bytes each`);
  const open = n => draw.read(gunzipSync(readFileSync(file(n)))), P = open('beachmen.pack'), names = p => p.extras.bones.human.map(b => b[0]); assert.deepEqual(names(P), names(open('folk.pack')));
  for (const k of ['hunk', 'hunk1', 'hunk2']) { assert.equal(P.extras.folk[k].rest.length, draw.NB, k); const near = P.parts[k], far = P.parts[k + '~']; assert.ok(near.f <= 5000 && near.f > 3500, `${k} ${near.f}`); assert.ok(far.f <= 1500, `${k} far ${far.f}`);
    for (const q of [near, far]) for (let i = 0; i < q.v; i++) { let w = 0; for (let j = 0; j < 4; j++) { w += q.W[i * 4 + j]; assert.ok(q.J[i * 4 + j] < draw.NB); } assert.equal(w, 255, `${k} point ${i}`); assert.ok(q.P[i * 3 + 1] > -.05 && q.P[i * 3 + 1] < 2.1); } }
});
test('the round of the lifeguard: the same for everybody, no jump, up and down by the stairs, and dry', () => {
  let a = M.guardAt(0, C), high = 0, low = 9; const seen = new Set(); for (let s = .05; s < M.ROUND * 1.1; s += .05) { const b = M.guardAt(s, C); assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < .09, `a jump at ${s}`); assert.ok(Math.abs(b.y - a.y) < .16, `a step of ${b.y - a.y} at ${s}`); assert.ok(b.z < shoreOf(b.x) - .5, 'dry'); assert.ok(b.y >= C.ground(b.x, b.z) - .01); seen.add(b.move); high = Math.max(high, b.floor); low = Math.min(low, b.floor); a = b; }
  assert.ok(high > low + 2, 'on the tower and on the sand'); for (const k of ['blook', 'mhair', 'mstretch', 'mpull', 'mpush', 'idle']) assert.ok(seen.has(k), k); assert.deepEqual(M.guardAt(12.5, C), M.guardAt(12.5 + M.ROUND, C));
});
test('walking to a new job goes step by step and ends there', () => { const q = { x: 0, z: 0, yaw: 0 }, way = [[3, 0], [3, 4]]; let n = 0; while (!M.walkTo(q, way, .05, 1.5)) { n++; assert.ok(n < 200); } assert.deepEqual([q.x, q.z], [3, 4]); assert.ok(n > 80); });
test('after a hard ball the two of a side come together for a high five, and the game goes on', () => {
  const G = createRally({ court: COURT, ground: () => 0 }); let five = 0, close = 9, after = 0; G.on.touch = () => { if (five) after++; };
  run(G, 240, () => { for (const p of G.players) if (p.act === 'mhigh') { p.act = ''; five++; const o = G.players.find(q => q !== p && Math.sign(q.x - COURT.x) === Math.sign(p.x - COURT.x)); close = Math.min(close, Math.hypot(o.x - p.x, o.z - p.z)); } }); assert.ok(five > 0, 'a high five'); assert.ok(close > .5 && close < 1.4, `${close}`); assert.ok(after > 10);
});
test('their short lines are there in both languages', () => { const l = Object.entries(BEACH_TEXTS).filter(([k]) => /^bc\.m\d/.test(k)); assert.ok(l.length >= 3); for (const [k, v] of l) assert.ok(v.length === 2 && v[0].length < 60 && /[\u4e00-\u9fff]/.test(v[1]), k); });
test('their faces: lids and a mouth on the small bones of the face, near only, each lying right on its own face', () => {
  const P = draw.read(gunzipSync(readFileSync(file('beachmen.pack')))), names = P.extras.bones.human.map(b => b[0]), on = (q, b) => { const l = []; for (let i = 0; i < q.v; i++) if (q.J[i * 4] === b && q.W[i * 4] === 255) l.push([q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2]]); return l; };
  for (const k of ['hunk', 'hunk1', 'hunk2']) { const L = P.extras.folk[k]; assert.equal(L.face, 'lids', k);
    for (const [n, wide] of [['eyes', .16], ['talk', .14]]) { const b = names.indexOf(n), l = on(P.parts[k], b), r = L.rest[b]; assert.ok(l.length > 20 && l.length < 200, `${k} ${n} ${l.length}`); assert.equal(on(P.parts[k + '~'], b).length, 0, `${k} ${n} far`); for (const [x, y, z] of l) assert.ok(Math.abs(x - r[0]) < wide / 2 && Math.abs(y - r[1]) < .06 && Math.abs(z - r[2]) < .06, `${k} ${n} ${[x, y, z]} from ${r}`); }
    assert.ok(L.rest[names.indexOf('eyes')][1] > L.rest[names.indexOf('talk')][1] + .03, 'the eyes above the mouth'); }
});
