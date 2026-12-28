// CHEN'S GARDEN: the servers at work. How long guests wait for their food and for the bill, and whether a plate really stands where the hand put it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';

test('three evenings of ten minutes: food and bill come soon, nobody runs, no plate jumps from the hand to the table', async () => {
  // the same evenings every time: chance and the clock are our own. Before the servers worked together (release 50) a guest waited 116 s for food and 133 s to pay on average, and a plate left the hand 29 cm from its place
  let n = 1, ms = 0; const chance = Math.random, time = performance.now; performance.now = () => ms += 0.05; Math.random = () => { n = n + 0x6d2b79f5 | 0; let q = Math.imul(n ^ n >>> 15, 1 | n); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const { register } = await import('node:module'), stub = `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; export const got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const LIMIT = 1, once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;`;
  register('data:text/javascript,' + encodeURIComponent(`const S = ${JSON.stringify(stub)}; export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'stub:fetch', shortCircuit: true } : n(s, c); } export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: S }; if (/web.(sky|vendor).*[.]js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }`));
  globalThis.self ??= globalThis; const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js'), kit = await import('../../web/sky/echo/resto_kitchen.js').catch(() => null);
  const look = { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, A = plan.AT, food = [], paid = [], put = [], mine = []; let down = 0, most = 0, over = 0, lifted = 0, leftover = 0;
  for (const seed of [1, 2, 3]) {
    n = seed; const C = await createCrowd({ look, at: { ...A }, seats: plan.SEATS, plan, yard, kitchen: kit && { solids: kit.SOLIDS } }), cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld();
    const me = { x: 99, y: 0, z: 99 }, sat = new Map(), done = new Map(), last = new Map(), laid = new Map();
    for (let f = 0; f < 10 * 3600; f++) {
      C.update(1 / 60, me, cam, 0); const t = f / 60;
      for (const [id, l] of laid) { const d = C.dishes.get(id); if (!d) { lifted++; if (l[1] > 0.03) leftover++; laid.delete(id); } else if (d !== l) over++; } for (const [id, d] of C.dishes) laid.set(id, d);
      for (const P of C.servers) { most = Math.max(most, P.job?.mine ? 0 : P.sp || 0); for (const k of ['dish', 'dish2']) { const at = P.things[k]?.at, l = last.get(P.r.id + k); if (l && !at && P.job?.id) { const p = C.plate(P.job.id); down++; put.push(Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2])); } last.set(P.r.id + k, at ? C.bodies.spout(P, k, 0, 0, 0) : null); } }
      if (f % 6) continue; for (const q of C.parties) {
        for (const P of q.who) { if (q.state === 'coming' && P.at && !P.busy && !sat.has(P)) sat.set(P, { t, old: C.dishes.get(P.at.id), id: P.at.id }); if (q.state === 'going' || q.state === 'gone') sat.delete(P); const o = sat.get(P), d = o && C.dishes.get(o.id); if (o && !o.ok && d && d !== o.old) { o.ok = true; food.push(t - o.t); } }
        if (q.state === 'here' && q.stay < 0.1 && !done.has(q)) done.set(q, t); if (q.state === 'going' && done.has(q)) { paid.push(t - done.get(q)); done.delete(q); }
      }
    }
    C.dispose();
  }
  { // your own order. Your feet stopped on the very spot where the server has to stand, and your body is on the chair: he comes right up to you (he kept out of your way for 70 seconds)
    n = 4; const C = await createCrowd({ look, at: { ...A }, seats: plan.SEATS, plan, yard, kitchen: kit && { solids: kit.SOLIDS } }), cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld();
    const me = { x: 99, y: 0, z: 99 }, tables = plan.SEATS.filter(s => s.table && !s.sofa); let o = null, k = 0;
    for (let f = 0; f < 10 * 3600; f++) {
      C.update(1 / 60, me, cam, 0); const t = f / 60; if (t < 15) continue;
      if (!o) { let s; do s = tables[(k += 7) % tables.length]; while (C.taken(s.id) || C.dishes.has(s.id)); const b = C.way.beside(C.chair(s.id)), q = plan.toWorld(b[0], plan.FLOOR, b[1]); Object.assign(me, { x: q.x, y: q.y, z: q.z }); C.hold(s.id, true); C.sat({ x: s.x, z: s.z, sits: true }); C.serve(s.id, 'duck'); o = { id: s.id, t }; }
      else if (!o.at && C.dishes.has(o.id)) { mine.push(t - o.t); o.at = t; C.left(o.id, 0); C.fetch(o.id); } else if (o.at && !C.dishes.has(o.id)) { C.sat(null); C.hold(o.id, false); o = null; }
    }
    C.dispose();
  }
  Math.random = chance; performance.now = time; const mean = l => l.reduce((a, b) => a + b, 0) / l.length, say = `food ${mean(food).toFixed(0)} s (${food.length}), paid ${mean(paid).toFixed(0)} s (${paid.length}), plates ${down}, worst ${Math.max(...put).toFixed(3)} m, fastest ${most.toFixed(2)} m/s, set down on a plate ${over}, taken away ${lifted} of which ${leftover} with food on it, your order ${mean(mine).toFixed(0)} s, at most ${Math.max(...mine).toFixed(0)} (${mine.length})`; console.log(say);
  assert.ok(food.length > 12 && mean(food) < 90, say); assert.ok(paid.length > 9 && mean(paid) < 95, say); assert.ok(down > 25 && Math.max(...put) < 0.05, say);
  assert.equal(over, 0, 'a course only on a free place: ' + say); assert.ok(lifted > 20 && leftover <= lifted / 20, 'eaten first, then taken away: ' + say); assert.ok(mine.length > 6 && mean(mine) < 35 && Math.max(...mine) < 60, 'your own order: ' + say);
  assert.ok(most < 1.5, 'nobody runs: ' + say);
});
