// CHEN'S GARDEN: what stands before the guests. Most of them have something to eat, an empty plate goes in time, and nobody sits for ages with only a glass.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';

test('four evenings of twenty minutes: food before most guests, and no plate stays standing', async () => {
  // the same evenings every time. Before (release 59): 42% had food, 31% an empty plate; a plate stood 134 s on average, at most 445, and a full one that came for who had just left was never fetched
  let n = 1, ms = 0; const chance = Math.random, time = performance.now; performance.now = () => ms += 0.05; Math.random = () => { n = n + 0x6d2b79f5 | 0; let q = Math.imul(n ^ n >>> 15, 1 | n); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const { register } = await import('node:module'), stub = `import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; export const got = {}, slow = () => {}, within = p => p; export async function bytes(u) { const b = await readFile(fileURLToPath(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } export async function picture() { return { width: 64, height: 64 }; } export const LIMIT = 1, once = t => t, sheet = url => ({ url, most: 0 }), squeeze = i => i;`;
  register('data:text/javascript,' + encodeURIComponent(`const S = ${JSON.stringify(stub)}; export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'stub:fetch', shortCircuit: true } : n(s, c); } export async function load(u, c, n) { if (u === 'stub:fetch') return { format: 'module', shortCircuit: true, source: S }; if (/web.(sky|vendor).*[.]js$/.test(u)) return { format: 'module', shortCircuit: true, source: await (await import('node:fs/promises')).readFile(new URL(u)) }; return n(u, c); }`));
  globalThis.self ??= globalThis; const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createCrowd } = await import('../../web/sky/echo/crowd.js'), kit = await import('../../web/sky/echo/resto_kitchen.js').catch(() => null);
  const look = { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: new Set(), U: {} }, A = plan.AT, longest = [], alone = [], share = { food: 0, empty: 0, glass: 0 };
  for (const seed of [2, 6, 7, 9]) {
    n = seed; const C = await createCrowd({ look, at: { ...A }, seats: plan.SEATS, plan, yard, kitchen: kit && { solids: kit.SOLIDS } }), cam = new THREE.PerspectiveCamera(170, 1, 0.1, 200); cam.position.set(A.x - 10, A.y + 9, A.z); cam.lookAt(A.x - 10, A.y, A.z + 0.01); cam.updateMatrixWorld();
    const me = { x: 99, y: 0, z: 99 }, since = new Map(), bare = new Map();
    for (let f = 0; f < 20 * 1800; f++) {
      C.update(1 / 30, me, cam, 0); if (f % 15) continue; const t = f / 30, who = new Map(); for (const q of C.parties) for (const P of q.who) if (P.on && P.at) who.set(P.at.id, [P, q]);
      for (const [id, o] of since) if (C.dishes.get(id) !== o.d) { longest.push(t - o.t); since.delete(id); } for (const [id, d] of C.dishes) if (!since.has(id) && (d[1] <= 0.03 || !who.has(id))) since.set(id, { d, t });
      for (const [id, [P, q]] of who) { if (P.busy || q.state !== 'here') continue; const d = C.dishes.get(id); share[!d ? 'glass' : since.has(id) ? 'empty' : 'food']++; if (d) bare.delete(P); else if (!bare.has(P)) bare.set(P, t); }
      for (const [P, t0] of bare) if (!P.at || C.dishes.has(P.at.id) || P.party.state !== 'here') { alone.push(t - t0); bare.delete(P); }
    }
    for (const o of since.values()) longest.push(20 * 60 - o.t); for (const t0 of bare.values()) alone.push(20 * 60 - t0); { // a small answer of a guest: only of somebody who sits and has nothing in hand, and it ends by itself
      const P = C.people.find(p => p.party && p.at && p.soft && !p.busy), up = C.servers[0]; assert.equal(C.gesture(up, 'no'), false); assert.equal(C.gesture(P, 'dance'), false); assert.equal(C.gesture(P, 'no'), true); assert.equal(P.act, 'no'); for (let i = 0; i < 90; i++) C.update(1 / 30, me, cam, 0); assert.notEqual(P.act, 'no'); }
    C.dispose();
  }
  Math.random = chance; performance.now = time; const all = share.food + share.empty + share.glass, pct = k => share[k] / all, mean = l => l.reduce((a, b) => a + b, 0) / l.length, say = `food ${(pct('food') * 100).toFixed(0)}%, an empty plate ${(pct('empty') * 100).toFixed(0)}%, only a glass ${(pct('glass') * 100).toFixed(0)}%; an empty plate stands ${mean(longest).toFixed(0)} s, at most ${Math.max(...longest).toFixed(0)} (${longest.length}); only a glass at most ${Math.max(...alone).toFixed(0)} s`; console.log('# ' + say);
  assert.ok(pct('food') > 0.6, say); assert.ok(pct('empty') < 0.2, say); assert.ok(pct('glass') < 0.25, say); assert.ok(mean(longest) < 95 && Math.max(...longest) < 260, say); assert.ok(Math.max(...alone) < 330, say); assert.ok(longest.length > 80, 'plates come and go: ' + say);
});
