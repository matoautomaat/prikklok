// CLOUD GARDEN: the guests and servers of Chen's Garden. Can they walk to every table, to the kitchen and to the trampoline, and never through a table?
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { createWay, groundOf, GATE, BOX } from '../../web/sky/echo/crowd_way.js';

const solids = groundOf(plan, yard), SEATS = plan.SEATS.map(s => ({ ...s })), W = createWay({ solids, seats: SEATS, plan, box: BOX, start: GATE }), T = yard.PLAY.trampoline;
const HATCH = plan.INNER.hatch, KITCHEN = W.near(HATCH[0] + 1.2, (HATCH[1] + HATCH[3]) / 2, 1.2); // behind the bar, before the hatch where the full plates stand
const ends = l => [l[l.length - 2], l[l.length - 1]], len = l => { let d = 0; for (let i = 2; i < l.length; i += 2) d += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return d; };
const inside = (s, x, z) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z; return s.kind === 'cyl' ? Math.hypot(dx, dz) < s.r : Math.abs(dx * c - dz * n) < s.hx && Math.abs(dx * n + dz * c) < s.hz; };
// nowhere on the way are you in something that stands higher than your knee
function clean(l, what) { for (let i = 2; i < l.length; i += 2) for (let k = 0; k <= 1; k += 0.05) { const x = l[i - 2] + (l[i] - l[i - 2]) * k, z = l[i - 1] + (l[i + 1] - l[i - 1]) * k, s = solids.find(q => q.kind !== 'ramp' && q.y >= 0.42 && q.y - (q.h ?? 1) <= 1.7 && inside(q, x, z)); assert.ok(!s, `${what}: through ${JSON.stringify(s)} at ${x.toFixed(2)}, ${z.toFixed(2)}`); } }

test('a guest walks from the street to every chair, a server from the kitchen; both stay in the room of that chair', () => {
  assert.ok(KITCHEN, 'the kitchen passage is free');
  for (const s of SEATS) for (const [from, at, who] of [[GATE, W.beside(s), 'guest'], [KITCHEN, W.stand(s), 'server']]) {
    assert.ok(W.free(...at), `${who} at ${s.id}: a free place`); assert.equal(plan.inRoom(...at), s.room, `${who} at ${s.id}: the same room`);
    const l = W.way(...from, ...at); assert.ok(l, `${who} to ${s.id}`); const e = ends(l); assert.ok(Math.hypot(e[0] - at[0], e[1] - at[1]) < 0.3, `${who} arrives at ${s.id}`); clean(l, `${who} to ${s.id}`);
    assert.ok(Math.hypot(at[0] - s.x, at[1] - s.z) < 2.6, `${who} stands near ${s.id}`); // the middle chairs at the window: the plate goes over the table
  }
});
test('the kitchen is near enough: an order is there within 20 seconds', () => { for (const s of SEATS) { const d = len(W.way(...KITCHEN, ...W.stand(s))); assert.ok(d / 1.9 + 3 < 20, `${s.id}: ${d.toFixed(1)} m`); } });
test('the cooks walk from place to place in the kitchen, a server through the swing door and out of the back door', () => {
  const S = plan.KITCHEN.stations, at = Object.keys(S).map(k => [k, W.near(S[k][0], S[k][1], 0.7)]); for (const [k, p] of at) assert.ok(p, `${k}: room to stand`);
  for (const [k, p] of at) for (const [m, q] of [...at, ['the hatch', KITCHEN], ['the garden', W.near(-23.2, 3.4)]]) { const l = W.way(...p, ...q); assert.ok(l, `${k} to ${m}`); clean(l, `${k} to ${m}`); }
});
test('the floor: inside, on the slopes, outside', () => { const D = plan.DOORS; for (const k in plan.ROOMS) { const b = plan.ROOMS[k].box; assert.equal(W.height((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), plan.FLOOR, k); } assert.equal(W.height(10, 5), 0); const s = W.height(D.street[0] + 1.2, (D.street[1] + D.street[3]) / 2); assert.ok(s > 0 && s < plan.FLOOR); });
test('children get to the trampoline and back', () => { const e = W.near(T.at[0] + T.r + 0.75, T.at[1], 3), l = W.way(...W.near(-8, 7), ...e); assert.ok(l); clean(l, 'to the trampoline'); });
test('from a place to the same place is a walk too', () => { const l = W.way(...KITCHEN, KITCHEN[0] + 0.02, KITCHEN[1]); assert.ok(l && l.length >= 4 && l.every(Number.isFinite)); });

// everybody lives for some minutes, without pictures: nobody stands still for long while he has to go somewhere, nobody walks through somebody, every number is a number
test('six minutes of life in the restaurant', async () => {
  // the same evening every time: crowd.js takes Math.random when it is loaded, below, and the ways are searched for so many ms in every picture, so the clock
  // is one of our own too. In 400 evenings nobody stood still for 12 s; before the repair of 27-12 (everybody who left had to touch one point in the hall) 12 of 300 did.
  let n = 1; const chance = Math.random, time = performance.now; let ms = 0; performance.now = () => ms += 0.05; Math.random = () => { n = n + 0x6d2b79f5 | 0; let q = Math.imul(n ^ n >>> 15, 1 | n); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const { register } = await import('node:module'), stub = `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; export const got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const LIMIT = 1, once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;`;
  register('data:text/javascript,' + encodeURIComponent(`const S = ${JSON.stringify(stub)}; export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'stub:fetch', shortCircuit: true } : n(s, c); } export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: S }; if (/web.(sky|vendor).*[.]js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }`));
  globalThis.self ??= globalThis; const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js'), kit = await import('../../web/sky/echo/resto_kitchen.js').catch(() => null);
  const look = { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, A = plan.AT, C = await createCrowd({ look, at: { ...A }, seats: plan.SEATS, plan, yard, kitchen: kit && { solids: kit.SOLIDS } });
  const cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld(); const me = { x: 99, y: 0, z: 99 }, all = C.people, still = new Map(); let through = 0, longest = 0, who = ''; C.parties[0].stay = 5; C.parties[5].stay = 90; let gone = 0, back = 0;
  assert.equal(all.length, 23); assert.deepEqual(all.filter(P => P.on === false).map(P => P.r.id), [all.find(P => P.on === false).r.id], 'only the old master of the table is not there until somebody asks him'); for (const p of C.parties) assert.equal(p.state, 'here', p.name + ' sits');
  for (let f = 0; f < 6 * 3600; f++) {
    C.update(1 / 60, me, cam, 0); if (f % 12) continue; if (C.parties[0].state === 'gone') gone = 1; if (gone && C.parties[0].state === 'here') back = 1;
    for (const P of all) { if (P.on === false) continue; assert.ok([P.x, P.y, P.z, P.yaw, ...P.c].every(Number.isFinite), P.r.id + ': numbers'); const w = still.get(P); if (!P.walks || !w || Math.hypot(w[0] - P.x, w[1] - P.z) > 0.1) still.set(P, [P.x, P.z, f]); else if (f - w[2] > longest) { longest = f - w[2]; who = P.r.id; } }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.on && b.on && !a.at && !b.at && !a.hidden && !b.hidden && Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 0.24) through++; }
  }
  // and you, in the way: they go round you and do not wait long (a queue behind somebody at the door, or a server who waits for her guests, does not count)
  const ca = Math.cos(A.yaw), sa = Math.sin(A.yaw), X = -11.3, Z = 0.3; Object.assign(me, { x: A.x + X * ca + Z * sa, y: A.y + plan.FLOOR, z: A.z - X * sa + Z * ca }); still.clear(); let min = 9, wait = 0;
  for (let f = 0; f < 2 * 3600; f++) { C.update(1 / 60, me, cam, 0); if (f < 120) continue; for (const P of all) { if (!P.on || P.at || P.hidden) continue; min = Math.min(min, Math.hypot(P.x - X, P.z - Z)); const w = still.get(P), row = P.job || all.some(Q => Q !== P && Q.on && !Q.at && !Q.walks && Math.hypot(Q.x - P.x, Q.z - P.z) < 1.5); if (row || !P.walks || !w || Math.hypot(w[0] - P.x, w[1] - P.z) > 0.12) still.set(P, [P.x, P.z, f]); else wait = Math.max(wait, f - w[2]); } }
  assert.ok(min > 0.34, 'nobody walks through you: ' + min.toFixed(2)); assert.ok(wait < 12 * 60, 'nobody waits for you for long: ' + (wait / 60).toFixed(1));
  assert.ok(longest < 12 * 60, `${who} stands still for ${(longest / 60).toFixed(0)} s while walking`); assert.ok(through < 12, 'through each other: ' + through); assert.ok(gone && back, 'the first party pays, leaves and comes back'); C.dispose(); Math.random = chance; performance.now = time;
});
