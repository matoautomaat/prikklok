// CHEN'S GARDEN. A dish always belongs to somebody: a server who holds it, or a place where somebody sits. Your order is called off in the middle, a server steps before the lens, you serve yourself.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
const { hypot } = Math; let once = false;

const make = async () => {
  const { register } = await import('node:module'), stub = `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; export const got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const LIMIT = 1, once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;`;
  if (!once) register('data:text/javascript,' + encodeURIComponent(`const S = ${JSON.stringify(stub)}; export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'stub:fetch', shortCircuit: true } : n(s, c); } export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: S }; if (/web.(sky|vendor).*[.]js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }`));
  once = true; const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js'), tray = new Map(), stands = new Map(), A = plan.AT, cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld();
  const inn = { pull: () => true, morsel: () => null, carry: (k, kind, id, x, y, z) => { tray.set(k, kind ? { kind, id, x, y, z } : null); return !!kind; } }, food = (s, k) => { const id = s.id || s; if (k) stands.set(id, k); else stands.delete(id); };
  const C = await createCrowd({ look: { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, at: { ...A }, seats: plan.SEATS, plan, yard, inn, food }), me = { x: 99, y: 0, z: 99 };
  const right = () => { for (const [k, t] of tray) if (t) { const P = C.servers.find(q => k.startsWith(q.r.id)), n = k.slice(P.r.id.length); assert.ok(P.things[n].at, k + ' is in his hands'); assert.ok(hypot(t.x - P.x, t.z - P.z) < 1.6, k + ' is near him'); assert.ok(!(P.veil < 0.5) || Array.isArray(P.things[n].at) && P.things[n].at[0] !== 'on', k + ' hangs in the air: nobody sees who holds it'); } };
  const tick = (n, f) => { for (let i = 0; i < n; i++) { C.update(1 / 60, me, cam, 0); right(); if (f?.()) return i; } return n; }, free = () => plan.SEATS.find(s => s.table && !C.taken(s.id) && !stands.has(s.id) && s.id[0] === 'f') || plan.SEATS.find(s => s.table && !C.taken(s.id) && !stands.has(s.id));
  return { C, tray, stands, tick, free, mine: id => [...tray.values()].some(t => t?.id === id) || C.servers.some(P => P.job?.mine && P.job.id === id && P.things.dish.at) };
};

test('you get up while your dish is on its way: it does not come, and nothing stays behind', async () => {
  const { C, stands, tick, free, mine } = await make(); tick(60);
  for (const wait of [60, 400, 900]) { // just asked, on its way, almost there
    const s = free(), id = s.id; let got = null; C.hold(id, true); C.serve(id, 'scampi').then(v => { got = v; }); tick(wait, () => stands.has(id)); C.hold(id, false); await null; await null; if (!stands.has(id) && !C.servers.some(P => P.serving === id)) assert.equal(got, false, 'the order is off'); /* or it is just being put down: then it is taken away again */
    tick(60 * 60, () => false); assert.ok(!stands.has(id), 'no dish before an empty chair after ' + wait); assert.ok(!mine(id), 'nobody still carries it'); assert.ok(C.servers.every(P => P.job?.id !== id));
  }
  C.dispose();
});

test('the dish stands before you already: it is not on a tray too', async () => {
  const { C, tick, free, mine, tray } = await make(); tick(60); const id = free().id; let got = null; C.hold(id, true); C.serve(id, 'rice').then(v => { got = v; }); tick(1200, () => [...tray.values()].some(t => t?.id === id)); assert.ok(mine(id), 'he carries it'); C.callOff(id, true); assert.ok(!mine(id), 'gone at once'); await null; await null; assert.equal(got, true); assert.ok(C.servers.every(P => !P.things.dish.at || P.job?.id !== id)); C.dispose();
});

test('a server between you and the lens goes with everything in his hands', async () => {
  const { C, tick, free, tray } = await make(); tick(60); const id = free().id; C.hold(id, true); C.serve(id, 'duck'); const key = () => [...tray].find(([, t]) => t?.id === id)?.[0]; tick(1200, () => key() && !(typeof C.servers.find(q => key().startsWith(q.r.id)).things.dish.at[0] === 'number')); const k = key(), P = C.servers.find(q => k?.startsWith(q.r.id)); assert.ok(P, 'somebody carries it');
  const veil = v => C.veil(i => (C.folk()[i].id === P.r.id ? v : 1)); veil(0); /* no update in between: in the very picture he goes */ assert.ok(!tray.get(k), 'the dish goes'); assert.ok(P.things.tray.bare, 'the tray goes'); assert.ok(P.things.dish.bare, 'and not the simple one in its place'); tick(5); assert.ok(!tray.get(k), 'and stays away'); veil(1); assert.ok(tray.get(k), 'and is back with him'); assert.ok(!P.things.tray.bare);
  const drawn = () => C.group.children.reduce((n, o) => n + (o.name === 'crowd' ? o.geometry.drawRange.count : 0), 0), all = drawn(); veil(0.6); assert.equal(drawn(), all, 'half faded: still drawn'); veil(0); assert.ok(all - drawn() >= P.light[1], 'his whole body goes, a hand over the table too'); veil(1); assert.equal(drawn(), all); C.dispose();
});

test('nobody waits for food that never comes: every order at a table is brought, also in the dark', async () => {
  const { C, stands } = await make(), me = { x: 99, y: 0, z: 99 }, wait = new Map(), lost = []; let most = 0, n = 0; const dt = 1 / 30;
  for (let i = 0; i < 30 * 60 * 15 || n <= 15 && i < 30 * 60 * 25; i++) { // fifteen minutes, longer on an evening with few orders
    C.update(dt, me, null, Math.min(1, i / 9000)); // it gets dark meanwhile
    for (const q of C.parties) for (const P of q.who) { const id = P.at?.id, asked = id && !stands.has(id) && (C.jobs.some(j => j.kind && j.id === id && j.age > 0) || C.servers.some(s => s.list?.some(j => j.kind && j.id === id && !j.done)));
      if (asked) { const w = (wait.get(P) || 0) + dt; wait.set(P, w); if (w > most) most = w; } else if (wait.has(P)) { if (id && stands.has(id)) n++; else if (id && q.state === 'here') lost.push(P.r.id + ' after ' + wait.get(P).toFixed(0) + ' s'); wait.delete(P); } }
  }
  if (process.env.SAY) console.log('SAY brought', n, 'longest', most.toFixed(0), 's lost', lost.join(', ')); assert.ok(n > 15, n + ' dishes brought'); assert.deepEqual(lost, []); assert.ok(most < 270, 'the longest wait is ' + most.toFixed(0) + ' s'); C.dispose();
});

test('nobody waits for food that never comes: every order at a table is brought, also in the dark', async () => {
  const { C, stands } = await make(), me = { x: 99, y: 0, z: 99 }, wait = new Map(), lost = []; let most = 0, n = 0; const dt = 1 / 30;
  for (let i = 0; i < 30 * 60 * 15; i++) {
    C.update(dt, me, null, Math.min(1, i / 9000)); // it gets dark meanwhile
    for (const q of C.parties) for (const P of q.who) { const id = P.at?.id, asked = id && !stands.has(id) && (C.jobs.some(j => j.kind && j.id === id && j.age > 0) || C.servers.some(s => s.list?.some(j => j.kind && j.id === id && !j.done)));
      if (asked) { const w = (wait.get(P) || 0) + dt; wait.set(P, w); if (w > most) most = w; } else if (wait.has(P)) { if (id && stands.has(id)) n++; else if (id && q.state === 'here') lost.push(P.r.id + ' after ' + wait.get(P).toFixed(0) + ' s'); wait.delete(P); } }
  }
  if (process.env.SAY) console.log('SAY brought', n, 'longest', most.toFixed(0), 's lost', lost.join(', ')); assert.ok(n > 15, n + ' dishes brought'); assert.deepEqual(lost, []); assert.ok(most < 270, 'the longest wait is ' + most.toFixed(0) + ' s'); C.dispose();
});

test('a friend gets up: his plate stays on your table until somebody fetches it', async () => {
  const { C, stands, tick, free, tray } = await make(); tick(60); const id = free().id; C.hold(id, true); tick(120); assert.equal(C.leaves(id, 'soup', 0.4), true); C.hold(id, false); assert.equal(stands.get(id), 'soup', 'it stands there'); tick(30); assert.equal(stands.get(id), 'soup', 'and does not vanish');
  const n = tick(60 * 150, () => !stands.has(id)); assert.ok(!stands.has(id), 'somebody takes it away'); assert.ok(C.servers.some(P => hypot(P.x - C.chair(id).x, P.z - C.chair(id).z) < 1.8), 'and stands beside it, after ' + n / 60 + ' s'); assert.equal(C.leaves('none', 'soup', 1), false); C.dispose();
});
