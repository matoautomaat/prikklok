// THE RING RACE: how high the ground of a land is, one number for every 5 m, for web/sky/echo/rules/skyrace_courses.js (the service does not know the land itself).
//   node art/sky/skyrace_floor.mjs        again after a land with a course in it was changed (tests/echo/skyrace.test.mjs says so)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { floorAt } from '../../web/sky/sim.js';
export const LANDS = { bellwater: { x0: -230, z0: -270, step: 5, nx: 101, nz: 70 }, isles: { x0: -115, z0: -130, step: 5, nx: 52, nz: 52 }, skerry: { x0: -150, z0: -262, step: 5, nx: 90, nz: 68 } };
export async function measure(land) {
  const F = LANDS[land], C = (await import(`../../web/sky/places/${land}.js`)).makeCourse({ level: 2 }); C.late?.(); const top = (x, z) => floorAt(C, x, z, 300);
  const l = []; for (let j = 0; j < F.nz; j++) for (let i = 0; i < F.nx; i++) { let y = -99; for (const a of [-1.7, 0, 1.7]) for (const b of [-1.7, 0, 1.7]) y = Math.max(y, top(F.x0 + i * F.step + a, F.z0 + j * F.step + b)); l.push(y < -30 ? 0 : Math.max(1, Math.min(51, Math.ceil(y) + 3))); }
  let rows = ''; for (let i = 0; i < l.length;) { let n = 1; while (l[i + n] === l[i]) n++; rows += String.fromCharCode(l[i] + (l[i] < 26 ? 65 : 71)) + (n > 1 ? n : ''); i += n; } return { ...F, rows }; // a letter for a height (A nothing below, B -2 m, C -1 ...), a number for how often
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const at = new URL('../../web/sky/echo/rules/skyrace_courses.js', import.meta.url), out = {}; for (const k in LANDS) out[k] = await measure(k); const s = readFileSync(at, 'utf8'); writeFileSync(at, s.replace(/export const FLOOR = .*/, () => `export const FLOOR = ${JSON.stringify(out)};`)); console.log('written', Object.values(out).map(f => f.rows.length)); }
