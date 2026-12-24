// What a home of a visitor may cost to draw, and that everything the rules speak of is really there: things to touch, what stays, bodies that do not
// stand on what you must reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HABITATS } from '../../web/sky/echo/rules/habitat.js';
import { createNav } from '../../web/sky/echo/nav.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

const f = v => ({ value: v }), U = { time: f(0), night: f(0), fogNear: f(60), fogFar: f(220), fogCol: f(new THREE.Color()) };
for (const row of HABITATS) test(`${row.id}: the picture has all it needs and stays light`, async () => {
  const C = (await import(`../../web/sky/places/${row.land}.js`)).makeCourse({ level: 2 }), nav = createNav(C), { build } = await import(`../../web/sky/echo/habitat/${row.art ?? row.id}.js`);
  for (const low of [false, true]) {
    const A = await build({ row, U, C, low, THREE, w: {}, fx: { burst() {} }, look: { U, tier: low ? 'low' : 'medium', toon: () => new THREE.MeshBasicMaterial({ vertexColors: true }) }, ground: (x, z) => nav.floor(x, z, (row.y ?? 0) + 3), step: k => row.steps.find(s => s.kind === k) });
    for (const steps of [row.steps, ...(row.again ?? [])]) for (const s of steps) { const l = s.parts ?? s.spots ?? s.things; if (!l) continue; assert.equal(A.things?.[s.kind]?.length, l.length, `${s.kind}: one thing for each`); if (s.kind === 'turn' || s.kind === 'place') l.forEach((q, i) => { const o = A.things[s.kind][i].position; assert.ok(Math.hypot(o.x - q.at[0], o.z - q.at[1]) < 0.7, `${s.kind} ${i} stands where the rules say`); }); }
    for (const s of row.steps) if (s.keeps) A.keep?.[s.keeps]?.(1, 0.1); for (const k in A.things) A.things[k].forEach((_, i) => A.lit?.(i, 0.8, k)); A.update?.(1, 0.1, { near: 1, d: 5, night: 0.5, step: 0, me: { x: row.at[0], y: 0, z: row.at[1] } });
    let tris = 0, draws = 0; A.group.traverse(o => { const g = o.geometry; if (!g) return; draws++; assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite), 'a broken point in ' + o.name); if (o.isMesh) tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
    assert.ok(draws <= 18, 'draws: ' + draws); assert.ok(tris <= (low ? 22000 : 40000), 'triangles: ' + Math.round(tris)); A.dispose?.();
  }
});
