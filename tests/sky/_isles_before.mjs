// What stood on the isles before the great world came round them (23-12-2026). Saved games and temples hang on these places: nothing here may move.
//   node tests/sky/_isles_before.mjs --write     only when something of the old isles is moved on purpose
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const FILE = new URL('./isles_before.json', import.meta.url), n = v => Math.round(v * 1000) / 1000;
const LISTS = ['homes', 'finds', 'stones', 'perches', 'spots', 'wonders', 'cats', 'treasures', 'pads', 'checkpoints', 'lanterns', 'lifts', 'temples', 'trials', 'trails'];
const mark = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const plain = o => JSON.stringify(o, (k, v) => (typeof v === 'number' ? n(v) : typeof v === 'function' || k === 'way' ? undefined : v));
// one line for every thing; an isle also with its coast and its hills, felt at 200 places
function line(s) {
  const { kind, x, y, z, h, r, hx, hz, yaw, look, y0, y1, area } = s; let t = plain({ kind, x, y, z, h, r, hx, hz, yaw, look, y0, y1, area });
  if (kind === 'land') for (let i = 0; i < 200; i++) { const a = i * 2.39996, d = Math.sqrt(i / 200), u = x + Math.cos(a) * d * hx, v = z + Math.sin(a) * d * hz; t += ',' + n(s.sd(u, v)) + ':' + n(s.top(u, v)); }
  return t;
}
// skip: the giant's way is moved on purpose (its points only)
export const facts = (C, most = {}) => { const o = { solids: C.solids.slice(0, most.solids).map(s => mark(line(s))), decor: C.decor.slice(0, most.decor).map(d => mark(plain(d))), water: C.water.slice(0, most.water).map(d => mark(plain(d))), falls: C.falls.slice(0, most.falls).map(d => mark(plain(d))), paths: C.paths.slice(0, most.paths).map(d => mark(plain(d))) };
  for (const k of LISTS) o[k] = C[k].slice(0, most[k]).map(q => (q.kind === 'giant' ? 'giant ' + n(q.x) + ' ' + n(q.y) + ' ' + n(q.z) + ' ' + q.period : (q.id != null ? q.id + ' ' : '') + mark(plain(q)))); o.areas = C.areas.slice(0, most.areas).map(plain); return o; };
export const before = () => JSON.parse(readFileSync(FILE, 'utf8'));
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')) { const { makeCourse } = await import('../../web/sky/places/isles.js'); writeFileSync(FILE, JSON.stringify(facts(makeCourse({ south: false, west: false }))) + '\n'); console.log('written'); }
