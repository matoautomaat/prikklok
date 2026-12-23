// CHEN'S GARDEN on the ground, for the tests: the isles with the walls, tables, chairs and people's furniture of every part as the game
// puts them there (echo/resto.js), and a few questions about them. No tests in here.
import { readFileSync, existsSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt, DT, P } from '../../web/sky/sim.js';
import * as plan from '../../web/sky/places/resto_plan.js';
import { SOLIDS as STREET } from '../../web/sky/places/resto_front.js';
import { SOLIDS as LIFE } from '../../web/sky/places/life.js';
import { solidsOf, wallsOf, roofsOf, tablesOf, feel, openTo, isWall } from '../../web/sky/echo/resto_solids.js';

export const { AT, FLOOR, DOORS, ROOMS, SEATS } = plan, R = 0.42, H = 1.35, STEP = 0.42, GIVE = P.GIVE, CALM = 0.6; // CALM: between the tables you do not run (main.js)
// the SOLIDS of a part, without three.js: from its own file when it can be read here, else the list written in it
async function solids(file) { const u = new URL('../../web/sky/echo/' + file, import.meta.url); if (!existsSync(u)) return null; try { return (await import(u)).SOLIDS || null; } catch { const m = readFileSync(u, 'utf8').match(/from '(\.\.\/places\/resto_[a-z]+\.js)'/g) || []; for (const q of m) { const p = await import(new URL('../../web/sky/echo/' + q.slice(6, -1), import.meta.url)); if (p.SOLIDS && p.SOLIDS !== STREET) return p.SOLIDS; } return null; } }
export const inn = await solids('resto_in.js'), garden = await solids('resto_garden.js'), kitchen = await solids('resto_kitchen.js');
export const parts = { walls: [...wallsOf(plan), ...roofsOf(plan)], street: openTo(plan, STREET), inn: inn ? feel(inn) : tablesOf(plan), kitchen: kitchen || [], garden: garden || [], life: LIFE };
export const through = { on: false }; // as in resto.js: indoors the old rule of the camera leaves tables and chairs alone
export const course = () => { const C = makeCourse({ level: 2 }); for (const k in parts) for (const s of solidsOf(parts[k], AT)) C.more({ ...s, look: 'none', part: k, through, wall: isWall(k === 'street' ? 'house' : k, s) }); return C; };
export const C = course();
if (process.env.SAY) console.log('solids', Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, l.length])), 'of themselves:', { inn: !!inn, garden: !!garden, kitchen: !!kitchen });

export const W = (x, z, y = 0) => plan.toWorld(x, y, z), S = (x, z) => ({ x: x - AT.x, z: z - AT.z }); // the site stands straight (yaw 0)
export const gap = (s, x, z) => (s.kind === 'cyl' ? Math.hypot(x - s.cx, z - s.cz) - s.r : Math.hypot(Math.max(0, Math.abs(x - s.cx) - s.hx), Math.max(0, Math.abs(z - s.cz) - s.hz)));
// the nearest thing that stops you there, and how far it is (site metres)
export function stop(x, z) { const w = W(x, z), y = floorAt(C, w.x, w.z, AT.y + 1); let d = 9, o = null; for (const s of C.near(w.x, w.z)) { if (s.kind === 'land' || s.kind === 'ramp' || s.gone) continue; if (s.cy <= y + STEP || s.cy - s.h >= y + H) continue; const g = gap(s, w.x, w.z) + (s.surf === 'soft' ? GIVE : 0); if (g < d) { d = g; o = s; } } return { d, o, y }; }
// everywhere you come from the car park, with so much room to each side; path(x, z): how you get there
export const G = 0.1; const key = (i, j) => (i + 2000) * 10000 + j + 2000;
export function flood(r, from = [8, 1.5]) {
  const seen = new Map(), q = [[Math.round(from[0] / G), Math.round(from[1] / G)]]; seen.set(key(...q[0]), null);
  for (let n = 0; n < q.length; n++) { const [i, j] = q[n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b, k = key(x, z); if (seen.has(k) || x * G < plan.SITE.x0 || x * G > plan.SITE.x1 || z * G < plan.SITE.z0 || z * G > plan.SITE.z1) continue; const s = stop(x * G, z * G); if (s.d < r || !(s.y > AT.y - 0.5)) continue; seen.set(k, q[n]); q.push([x, z]); } }
  const at = (x, z, near) => { const n = Math.ceil(near / G), i = Math.round(x / G), j = Math.round(z / G); let best = null, m = 1e9; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const d = Math.hypot(a, b) * G; if (d <= near + 1e-6 && d < m && seen.has(key(i + a, j + b))) { m = d; best = [i + a, j + b]; } } return best; };
  return { size: seen.size, has: (x, z, near = 0) => !!at(x, z, near), path(x, z, near = 1.2) { let c = at(x, z, near); if (!c) return null; const l = []; for (; c; c = seen.get(key(...c))) l.push([c[0] * G, c[1] * G]); return l.reverse().filter((_, i, a) => i % 4 === 0 || i === a.length - 1); } };
}
// somebody who walks. to(x, z): straight there, as with a thumb on the stick, no jumps; push(ix, iz, n): the stick that way for n steps
export function walker(from, { world = false } = {}) {
  const p = newRunner('me', {}), race = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), a = world ? { x: from[0], z: from[1] } : W(...from); race.clock = 0; p.x = a.x; p.z = a.z; p.y = floorAt(C, a.x, a.z, world ? 1e3 : AT.y + 1.2); if (!world) p.y = Math.max(p.y, AT.y);
  const o = { p, rough: 0, each: null, get at() { return world ? { x: p.x, z: p.z } : S(p.x, p.z); }, push(x, z, n = 1) { for (let i = 0; i < n; i++) { const was = p.y, e = o.at, f = !world && plan.inRoom(e.x, e.z) ? CALM : 1; race.step({ me: { x: x * f, z: z * f, jump: false, slide: false, use: false } }); race.ev.length = 0; o.rough = Math.max(o.rough, Math.abs(p.y - was)); o.each?.(o); if (p.dead > 0) return false; } return true; },
    to(x, z, near = 0.35, sec = 40) { const q = world ? { x, z } : W(x, z); for (let t = 0; t < sec / DT; t++) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < near) return true; const m = Math.min(1, l / 0.7); if (!o.push(dx / l * m, dz / l * m)) return false; } return false; } };
  return o;
}
export function walk(from, pts, opt = {}) { const o = walker(from, opt); for (const [x, z] of pts) if (!o.to(x, z)) { const s = o.at; return { ok: false, at: [x, z], why: o.p.dead > 0 ? 'fell' : `stuck at ${s.x.toFixed(2)}, ${s.z.toFixed(2)}`, by: stop(s.x, s.z).o?.name || stop(s.x, s.z).o?.part }; } return { ok: true, rough: o.rough }; }
