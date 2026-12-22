// CLOUD GARDEN: Chen's Garden. Is it all real size, open and walkable: from the camp over the bridge, through every room, to the garden and
// back; can you get to every chair; is nothing in a door. The walls and tables are those of the parts themselves (SOLIDS), as in the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { SOLIDS as STREET } from '../../web/sky/places/resto_front.js';
import { solidsOf, wallsOf, roofsOf, tablesOf, stiff } from '../../web/sky/echo/resto_solids.js';

const { AT, FLOOR, DOORS, ROOMS, SEATS } = plan, C = makeCourse({ level: 2 }), R = 0.42, H = 1.35, STEP = 0.42;
// the SOLIDS of a part, without three.js: from its own file when it can be read here, else the list written in it
async function solids(file) { const u = new URL('../../web/sky/echo/' + file, import.meta.url); if (!existsSync(u)) return null; try { return (await import(u)).SOLIDS || null; } catch { const m = readFileSync(u, 'utf8').match(/from '(\.\.\/places\/resto_[a-z]+\.js)'/g) || []; for (const q of m) { const p = await import(new URL('../../web/sky/echo/' + q.slice(6, -1), import.meta.url)); if (p.SOLIDS && p.SOLIDS !== STREET) return p.SOLIDS; } return null; } }
const inn = await solids('resto_in.js'), garden = await solids('resto_garden.js');
const parts = { roof: roofsOf(plan), street: STREET, inn: [...wallsOf(plan), ...(inn ? stiff(inn) : tablesOf(plan))], garden: garden || [] };
for (const k in parts) for (const s of solidsOf(parts[k], AT)) C.more({ ...s, look: 'none', part: k });
if (process.env.SAY) console.log('solids', Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, l.length])), 'inside of itself:', !!inn, 'garden of itself:', !!garden);

const W = (x, z, y = 0) => plan.toWorld(x, y, z), S = (x, z) => ({ x: x - AT.x, z: z - AT.z }); // the site stands straight (yaw 0)
const gap = (s, x, z) => (s.kind === 'cyl' ? Math.hypot(x - s.cx, z - s.cz) - s.r : Math.hypot(Math.max(0, Math.abs(x - s.cx) - s.hx), Math.max(0, Math.abs(z - s.cz) - s.hz)));
// the nearest thing that stops you there, and how far it is (site metres)
function stop(x, z) { const w = W(x, z), y = floorAt(C, w.x, w.z, AT.y + 1); let d = 9, o = null; for (const s of C.near(w.x, w.z)) { if (s.kind === 'land' || s.kind === 'ramp') continue; if (s.cy <= y + STEP || s.cy - s.h >= y + H) continue; const g = gap(s, w.x, w.z); if (g < d) { d = g; o = s; } } return { d, o, y }; }
// everywhere you come from the car park, with so much room to each side
const G = 0.1, key = (i, j) => i * 10000 + j;
function flood(r, from = [8, 1.2]) { const seen = new Set(), q = [[Math.round(from[0] / G), Math.round(from[1] / G)]]; seen.add(key(...q[0])); for (let n = 0; n < q.length; n++) { const [i, j] = q[n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b, k = key(x, z); if (seen.has(k) || x * G < plan.SITE.x0 || x * G > plan.SITE.x1 || z * G < plan.SITE.z0 || z * G > plan.SITE.z1) continue; const s = stop(x * G, z * G); if (s.d < r || !(s.y > AT.y - 0.5)) continue; seen.add(k); q.push([x, z]); } } return { has: (x, z, near = 0) => { const n = Math.ceil(near / G), i = Math.round(x / G), j = Math.round(z / G); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a, b) * G <= near + 1e-6 && seen.has(key(i + a, j + b))) return true; return false; }, size: seen.size }; }
const body = flood(R), wide = flood(0.55);
const PLACES = { street: [7, 1.2], entry: [-1.2, 1.2], north: [-2.2, -3.2], bar: [-7.6, -4.6], barsouth: [-7.4, 2.5], veranda: [-7.4, 6.9], south: [-2.35, 5.4], terrace: [-11.4, 11.2], lawn: [-26, 10], bridge: [15, -22], machines: [5.4, 9.3] };

test('every door is open: a free way through it of at least 1.1 m', () => {
  const bad = []; for (const k in DOORS) { if (k === 'service') continue; const [x0, z0, x1, z1] = DOORS[k], w = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > 0.01; for (const off of [-0.5, -0.25, 0, 0.25, 0.5]) { let run = 0, best = 0; for (let u = 0; u <= w + 1e-6; u += 0.05) { const s = stop(along ? x0 + u : x0 + off, along ? z0 + off : z0 + u); run = s.d > 0.001 ? run + 0.05 : 0; best = Math.max(best, run); } if (best < 1.1) bad.push(`${k} ${off}: ${best.toFixed(2)}`); } }
  assert.deepEqual(bad, []);
});

test('every room and every part of the garden can be reached, over ways at least 1.1 m wide', () => {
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

// somebody who walks: from point to point, as with a thumb on the stick. No jumps.
function walk(from, pts, { world = false } = {}) {
  const p = newRunner('me', {}), race = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), [fx, fz] = from, a = world ? { x: fx, z: fz } : W(fx, fz); race.clock = 0; p.x = a.x; p.z = a.z; p.y = floorAt(C, a.x, a.z, AT.y + 3); let rough = 0;
  for (const [x, z] of pts) { const q = world ? { x, z } : W(x, z); let t = 0; for (; t < 40 / DT; t++) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 0.35) break; const m = Math.min(1, l / 0.7), was = p.y; race.step({ me: { x: dx / l * m, z: dz / l * m, jump: false, slide: false, use: false } }); race.ev.length = 0; rough = Math.max(rough, Math.abs(p.y - was)); if (p.dead > 0) return { ok: false, at: [x, z], why: 'fell' }; } if (t >= 40 / DT) { const s = S(p.x, p.z); return { ok: false, at: [x, z], why: `stuck at ${s.x.toFixed(2)}, ${s.z.toFixed(2)}` }; } } return { ok: true, rough };
}
const ROUND = [[15.2, -21], [14.5, -14], [8, -12], [5, 1.2], [1.2, 1.2], [-1.2, 1.2], [-2.6, 0.6], [-2.7, -1.2], [-2.35, -3.2], [-3.2, -3.0], [-5.6, -3.0], [-6.3, -1.4], [-7, 2.35], [-7.2, 3.4], [-7.2, 5.2], [-7.2, 6.9], [-5.2, 6.9], [-3, 6.4], [-2.35, 4.6], [-3, 6.4], [-5.2, 6.9], [-10.9, 7.2], [-11.5, 8.6], [-11.5, 10.4], [-13.4, 13.4], [-20, 14.4], [-26, 11]];

test('you walk from the camp over the bridge to the car park, without one jump', () => {
  const tr = C.trails.find(t => t.to === 'resto' || t.b === 'resto' || JSON.stringify(t).includes('resto')); assert.ok(tr, 'there is a road'); const pts = tr.pts.map(q => [q[0], q[2]]), r = walk(pts[0], pts.slice(1), { world: true }); assert.ok(r.ok, JSON.stringify(r)); const b = walk(pts.at(-1), pts.slice(0, -1).reverse(), { world: true }); assert.ok(b.ok, 'back: ' + JSON.stringify(b));
});

test('you walk through the front door, every room, to the garden and back again', () => {
  const r = walk(ROUND[0], ROUND.slice(1)); assert.ok(r.ok, JSON.stringify(r)); const b = walk(ROUND.at(-1), ROUND.slice(0, -1).reverse()); assert.ok(b.ok, 'back: ' + JSON.stringify(b));
});

test('the places to begin (?at=) are free, and what you do not see from outside does not reach outside', async () => {
  const src = readFileSync(new URL('../../web/sky/echo/resto.js', import.meta.url), 'utf8'), HERE = Function('return {' + src.match(/export const HERE = \{(.*?)\};/s)[1] + '}')(), bad = [];
  for (const k in HERE) { const [x, z] = HERE[k]; if (k === 'bridge') continue; const s = stop(x, z); if (s.d < R) bad.push(`${k}: ${s.o.part} ${s.d.toFixed(2)}`); } assert.deepEqual(bad, []);
});

test('it comes and goes: what is added for the restaurant can be taken away again', () => {
  const D = makeCourse({ level: 2 }), n = D.solids.length, l = solidsOf(STREET, AT).map(o => D.more({ ...o, look: 'none' })), w = W(0, -4); assert.ok(D.near(w.x, w.z).some(s => l.includes(s))); for (const s of l) s.away(); assert.equal(D.solids.length, n); assert.ok(!D.near(w.x, w.z).some(s => l.includes(s)));
});
