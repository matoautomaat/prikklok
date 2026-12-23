// CLOUD GARDEN: Chen's Garden. Is it all real size, open and walkable: from the camp over the bridge, through every room and the kitchen, to
// the garden and back; can you get to every chair; is nothing in a door. The walls and tables are those of the parts themselves (SOLIDS).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { SOLIDS as STREET } from '../../web/sky/places/resto_front.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt } from '../../web/sky/sim.js';
import { solidsOf } from '../../web/sky/echo/resto_solids.js';
import { C, AT, FLOOR, DOORS, SEATS, R, STEP, W, stop, flood, walk } from './resto_ground.mjs';

const body = flood(R), wide = flood(0.55), HERE = Function('return {' + readFileSync(new URL('../../web/sky/echo/resto.js', import.meta.url), 'utf8').match(/export const HERE = \{(.*?)\};/s)[1] + '}')();
const PLACES = { street: [7, 1.5], entry: [-1.5, 1.5], north: [-2.75, -3.9], bar: [-7.4, -2.2], barsouth: [-9.1, 3], pass: [-14, 0.64], kitchen: [-17.4, 0.2], stoves: [-22.6, -3], veranda: [-9.3, 8.4], south: [-2.75, 8.2], terrace: [-14.4, 13.6], herbs: [-23.2, 3.2], lawn: HERE.lawn, bridge: [15, -22], machines: HERE.machines };

test('every door is open: a free way through it of at least 1.3 m', () => {
  const bad = []; for (const k in DOORS) { const [x0, z0, x1, z1] = DOORS[k], w = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > 0.01; for (const off of [-0.5, -0.25, 0, 0.25, 0.5]) { let run = 0, best = 0; for (let u = 0; u <= w + 1e-6; u += 0.05) { const s = stop(along ? x0 + u : x0 + off, along ? z0 + off : z0 + u); run = s.d > 0.001 ? run + 0.05 : 0; best = Math.max(best, run); } if (best < 1.3) bad.push(`${k} ${off}: ${best.toFixed(2)}`); } }
  assert.deepEqual(bad, []);
});

test('every room, the kitchen and every part of the garden can be reached, over ways at least 1.1 m wide', () => {
  const no = Object.entries(PLACES).filter(([, [x, z]]) => !body.has(x, z, 0.3)).map(([k]) => k), narrow = Object.entries(PLACES).filter(([, [x, z]]) => !wide.has(x, z, 0.5)).map(([k]) => k);
  assert.deepEqual(no, [], 'cannot be reached'); assert.deepEqual(narrow, [], 'only through something narrower than 1.1 m');
});

test('you can get to every chair, inside and outside', () => {
  const out = yard.OUT_TABLES.flatMap(([t, x, z, turn, kind]) => plan.KINDS[kind].seats.map(([a, b], i) => { const c = Math.cos(turn), s = Math.sin(turn); return { id: `${t}.${i}`, x: x + a * c + b * s, z: z - a * s + b * c }; }));
  const far = [...SEATS, ...out].filter(s => !body.has(s.x, s.z, 1.2)).map(s => s.id); if (process.env.SAY) console.log('chairs', SEATS.length, '+', out.length, 'far from the way:', far.join(' '));
  assert.ok(far.length <= 2, 'too far from where you can walk: ' + far.join(' ')); // two chairs stand against the wall at the end of the long table (resto_plan.js)
});

test('a step on the floor never falls through and never hangs: inside, ramp, terrace, lawn', () => {
  const bad = []; for (let x = plan.SITE.x0 + 1; x < plan.SITE.x1 - 1; x += 0.5) for (let z = plan.SITE.z0 + 1; z < plan.SITE.z1 - 1; z += 0.5) { const w = W(x, z), y = floorAt(C, w.x, w.z, AT.y + 0.45) - AT.y, want = plan.inRoom(x, z, -0.2) ? FLOOR : null; if (want != null ? Math.abs(y - want) > 0.02 : y < -0.6 || y > 0.9 + STEP) bad.push(`${x},${z}: ${y.toFixed(2)}`); } assert.deepEqual(bad.slice(0, 8), []);
});

const ROUND = [[15.2, -21], [14.5, -14], [8, -12], [5, 1.5], [1.5, 1.5], [-1.5, 1.5], [-3.3, 0.7], [-3.4, -1.4], [-2.75, -3.6], [-5, -3.6], [-7.4, -2.6], [-7.3, 0.6], [-7.4, 2.4], [-9.1, 3], [-9.1, 5.4], [-9.2, 7.8], [-5.2, 8.3], [-2.75, 8.2], [-2.75, 5.6], [-2.75, 8.2], [-5.2, 8.3], [-9.2, 8.4], [-12.6, 9.2], [-14.4, 10], [-14.4, 12.4], [-14.4, 13.4]];
const KITCHEN = [[-9.1, 5.4], [-9.1, 3], [-11.2, 2.4], [-11.4, 0.64], [-15.2, 0.64], [-17.2, 0.2], [-21.8, 0.2], [-23.2, 1], [-23.2, 1.9], [-23.2, 3.4]];

test('you walk from the camp over the bridge to the car park, without one jump', () => {
  const tr = C.trails.find(t => t.to === 'resto' || t.b === 'resto' || JSON.stringify(t).includes('resto')); assert.ok(tr, 'there is a road'); const pts = tr.pts.map(q => [q[0], q[2]]), r = walk(pts[0], pts.slice(1), { world: true }); assert.ok(r.ok, JSON.stringify(r)); const b = walk(pts.at(-1), pts.slice(0, -1).reverse(), { world: true }); assert.ok(b.ok, 'back: ' + JSON.stringify(b));
});

test('you walk through the front door, every room, to the garden and back again', () => {
  const r = walk(ROUND[0], ROUND.slice(1)); assert.ok(r.ok, JSON.stringify(r)); const b = walk(ROUND.at(-1), ROUND.slice(0, -1).reverse()); assert.ok(b.ok, 'back: ' + JSON.stringify(b));
});

test('you walk beside the bar, through the swing door, past the stoves and out at the back to the terrace, and back', () => {
  const r = walk(KITCHEN[0], KITCHEN.slice(1)); assert.ok(r.ok, JSON.stringify(r)); const b = walk(KITCHEN.at(-1), KITCHEN.slice(0, -1).reverse()); assert.ok(b.ok, 'back: ' + JSON.stringify(b));
});

test('the places to begin (?at=) are free, and what you do not see from outside does not reach outside', () => {
  const bad = []; for (const k in HERE) { const [x, z] = HERE[k]; if (k === 'bridge') continue; const s = stop(x, z); if (s.d < R) bad.push(`${k}: ${s.o.part} ${s.o.name || ''} ${s.d.toFixed(2)}`); } assert.deepEqual(bad, []);
});

test('it comes and goes: what is added for the restaurant can be taken away again', () => {
  const D = makeCourse({ level: 2 }), n = D.solids.length, l = solidsOf(STREET, AT).map(o => D.more({ ...o, look: 'none' })), w = W(0, -4); assert.ok(D.near(w.x, w.z).some(s => l.includes(s))); for (const s of l) s.away(); assert.equal(D.solids.length, n); assert.ok(!D.near(w.x, w.z).some(s => l.includes(s)));
});
