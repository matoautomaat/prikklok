// CHEN'S GARDEN: you never stick. Somebody walks to every table, every station of the kitchen and every room, and then with thousands of
// senseless pushes on the stick against everything there is. He never ends up in something, and can always walk out again.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import { C, AT, R, stop, gap, flood, walker, STEP, GIVE } from './resto_ground.mjs';

const body = flood(R + 0.02), exit = [7, 1.5];
let deep = 0, where = ''; // how far he was ever in something
const watch = o => { const { x, z } = o.at, y = o.p.y; for (const s of C.near(o.p.x, o.p.z)) { if (s.gone || s.kind === 'land' || s.kind === 'ramp' || s.cy <= y + STEP || s.cy - s.h >= y + 1.35) continue; const d = R - gap(s, o.p.x, o.p.z) - (s.surf === 'soft' ? GIVE : 0); if (d > deep) { deep = d; where = `${s.part} ${s.name || ''} at ${x.toFixed(2)}, ${z.toFixed(2)}`; } } };
const follow = (o, x, z, near) => { const l = body.path(x, z, near); if (!l) return 'no way'; for (const [a, b] of l) if (!o.to(a, b, 0.25, 8)) return `stuck at ${o.at.x.toFixed(2)}, ${o.at.z.toFixed(2)} by ${stop(o.at.x, o.at.z).o?.name || stop(o.at.x, o.at.z).o?.part}`; return ''; };
const back = (o, x, z, near) => { const l = body.path(x, z, near).reverse(); for (const [a, b] of l) if (!o.to(a, b, 0.25, 8)) return `stuck at ${o.at.x.toFixed(2)}, ${o.at.z.toFixed(2)}`; return ''; };

test('to every table, every place of the cooks and every corner of the rooms, and back to the car park', () => {
  const goals = [...plan.TABLES.map(t => [t[0], t[2], t[3], 1.9]), ...Object.entries(plan.KITCHEN.stations).map(([k, q]) => [k, q[0], q[1], 0.7]), ...Object.entries(plan.ROOMS).flatMap(([k, { box: [a, b, c, d] }]) => [[k + ' middle', (a + c) / 2, (b + d) / 2, 1.6], [k + ' nw', a + 0.8, b + 0.8, 2], [k + ' se', c - 0.8, d - 0.8, 2]])], bad = [];
  for (const [k, x, z, near] of goals) { const o = walker([8, 1.5]); o.each = watch; const r = follow(o, x, z, near) || back(o, x, z, near); if (r) bad.push(`${k}: ${r}`); }
  assert.deepEqual(bad, []); assert.ok(deep < 0.03, `never in something: ${deep.toFixed(3)} ${where}`);
});

test('thousands of senseless pushes in every room: never in something, never stuck, always out again', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bad = []; let steps = 0; deep = 0;
  for (const [k, { box: [a, b, c, d] }] of Object.entries(plan.ROOMS)) for (let n = 0; n < 5; n++) {
    let x, z, i = 0; do { x = a + 0.5 + rnd() * (c - a - 1); z = b + 0.5 + rnd() * (d - b - 1); } while (!body.has(x, z, 0.05) && i++ < 400); if (i > 400) { bad.push(k + ': no room'); continue; }
    const o = walker([x, z]); o.each = watch; let far = 0; for (let j = 0; j < 110; j++) { const w = rnd() * 6.283, m = 0.5 + rnd() * 0.5, len = 10 + Math.floor(rnd() * 50), was = o.at; if (Math.hypot(Math.max(plan.HOUSE.wing[0] - was.x, 0, was.x), Math.max(plan.HOUSE.main[1] - was.z, 0, was.z - plan.HOUSE.veranda[3])) > 6) break; o.push(Math.sin(w) * m, Math.cos(w) * m, len); steps += len; far = Math.max(far, Math.hypot(o.at.x - was.x, o.at.z - was.z)); }
    for (let j = 0; j < 40 && !body.has(o.at.x, o.at.z, 0.2); j++) { const w = rnd() * 6.283; o.push(Math.sin(w), Math.cos(w), 40); } // between a chair and the wall: he squeezes out the way he came
    const e = o.at; if (!(o.p.y > AT.y - 0.6)) bad.push(`${k}: fell`); if (far < 1) bad.push(`${k}: hardly moved`); if (!body.has(e.x, e.z, 0.35)) bad.push(`${k}: ends in a pocket ${e.x.toFixed(2)}, ${e.z.toFixed(2)} by ${stop(e.x, e.z).o?.name}`); else { const r = back(o, e.x, e.z, 0.35); if (r) bad.push(`${k} out: ${r}`); }
  }
  console.log(`# ${steps} steps, deepest ${deep.toFixed(3)} m ${where}`); assert.deepEqual(bad, []); assert.ok(deep < 0.12, `${deep.toFixed(3)} ${where}`);
});
