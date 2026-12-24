// Every home of a visitor can be reached on foot from the start of its land, and so can everything you have to touch there and every track that leads to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HABITATS, spotsOf } from '../../web/sky/echo/rules/habitat.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { bareOf } from '../../web/sky/echo/habitat/ground.js';

const Q = 0.5, key = (i, j) => i * 100000 + j;
function reach(C) { // every half metre you can get to by walking: no jump, no pad, no step higher than your knee
  const nav = createNav(C), S = C.start, a = [Math.round(S.x / Q), Math.round(S.z / Q)], seen = new Map([[key(...a), nav.floor(S.x, S.z, S.y + 1)]]), line = [a];
  for (let n = 0; n < line.length; n++) { const [i, j] = line[n], y = seen.get(key(i, j)); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + u, j + v); if (seen.has(k) || !nav.free((i + u) * Q, y, (j + v) * Q, 0.35) || Math.abs(nav.F - y) > 0.45) continue; seen.set(k, nav.F); line.push([i + u, j + v]); } }
  return (x, z, r, y) => { for (const [k, f] of seen) { const i = Math.round(k / 100000), j = k - i * 100000; if (Math.hypot(i * Q - x, j * Q - z) < r && (y === undefined || Math.abs(f - y) < 1.6)) return true; } return false; };
}
for (const land of new Set(HABITATS.map(h => h.land))) test(`${land}: every home can be reached on foot`, async () => {
  const m = await import(`../../web/sky/places/${land}.js`), C = m.makeCourse({ level: 2 }), nav = createNav(C), can = reach(C);
  for (const h of HABITATS.filter(q => q.land === land)) {
    const y = nav.floor(...h.at, (h.y ?? 0) + 3); assert.ok(can(...h.at, 1, y), `${h.id}: the home at ${h.at}`); assert.ok(h.isle || can(...h.wait, 2.5), `${h.id}: the visitor at ${h.wait}`); // isle: it waits on an island that the home itself builds; tests/sky/homes_b.test.mjs lets the hero wade there and walk back over it
    for (const [i, s] of h.steps.entries()) if (!h.isle || !i) for (const p of [...spotsOf(s), ...(s.things ?? []).map(q => q.at)]) assert.ok(can(...p, Math.min(1.2, (s.r ?? 2) - 0.2)), `${h.id} step ${i} (${s.kind}): ${p}`);
  }
  for (const b of bareOf(land)) assert.ok([b.x, b.z, b.r].every(Number.isFinite) && b.r > 0 && b.r < 6);
  const L = HABITATS.filter(q => q.land === land); for (const a of L) for (const b of L) if (a.id < b.id) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) > (a.r + b.r) * 0.8, `${a.id} and ${b.id} are too close together`);
});
