// How big are the lands, and how long do you walk? Reads the same ground the rules walk on (places/*.js) and looks for the shortest way
// on foot: squares of a metre, steps and one jump up, a drop down, no lift, no rope and no gliding. Pure measuring, it changes nothing.
//   node tests/sky/tools/measure_lands.mjs [land ...]        a table
//   node tests/sky/tools/measure_lands.mjs --json            the same as data
import { floorAt, P } from '../../../web/sky/sim.js';
import { openPlace, placeOf, LANDS } from '../../../web/sky/courses.js';
import { poseCourse } from '../../../web/sky/kit.js';

const UP = 1.7, DROP = 7, G = 1, args = process.argv.slice(2), json = args.includes('--json'), want = args.filter(a => a[0] !== '-');
export const open = async key => (key === 'isles' ? import('../../../web/sky/places/isles.js') : openPlace(placeOf(key))).then(m => { const C = m.makeCourse({ level: 2 }); C.late?.(); poseCourse(C, 0); return C; });

// is there something at (x, z) that a body standing at y bumps into?
function walled(C, x, z, y) {
  for (const s of C.near(x, z)) { if (s.gone) continue; if (s.kind === 'land') { const top = s.top(x, z); if (s.sd(x, z, s.face ? y + .6 : undefined) < (s.ridge ? .2 : 0) && top > y + (s.ridge ? P.STEP : UP) && top - s.h < y + P.H) return true; continue; } // the cliff of a higher piece of land, and every ridge
    const top = s.kind === 'ramp' ? Math.min(s.y0, s.y1) : s.cy, foot = s.cy - s.h; if (top <= y + P.STEP || foot >= y + P.H) continue;
    const dx = x - s.cx, dz = z - s.cz; if (s.kind === 'cyl' ? Math.hypot(dx, dz) < s.r + .2 : Math.abs(dx * Math.cos(s.cyaw || 0) - dz * Math.sin(s.cyaw || 0)) < s.hx + .2 && Math.abs(dx * Math.sin(s.cyaw || 0) + dz * Math.cos(s.cyaw || 0)) < s.hz + .2) return true; }
  return false;
}
// metres on foot from one place to every square that can be reached
export function walk(C, from, most = 4000) {
  const key = (i, j, y) => `${i},${j},${Math.round(y / 2)}`, best = new Map(), heap = [], push = o => { let i = heap.push(o) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].d <= o.d) break; heap[i] = heap[p]; i = p; } heap[i] = o; };
  const pop = () => { const t = heap[0], o = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].d < heap[c].d) c++; if (heap[c].d >= o.d) break; heap[i] = heap[c]; i = c; } heap[i] = o; } return t; };
  const up = (x, z, y) => { for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land' && s.sd(x, z, s.face ? y + .6 : undefined) < 0) { const top = s.top(x, z); if (top > y && top - s.h <= y) y = top; } return y; }; // a place noted at the height of the land under its hill: on the hill
  const i0 = Math.round(from.x / G), j0 = Math.round(from.z / G); push({ i: i0, j: j0, y: up(i0 * G, j0 * G, floorAt(C, i0 * G, j0 * G, (from.y || 0) + 1)), d: 0 }); let steps = 0;
  while (heap.length && steps < 4e5) { const o = pop(), k = key(o.i, o.j, o.y); if (best.has(k)) continue; best.set(k, { d: o.d, i: o.i, j: o.j, y: o.y }); steps++; if (o.d > most) break;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const i = o.i + a, j = o.j + b, x = i * G, z = j * G, y = floorAt(C, x, z, o.y + UP - P.STEP, .3); if (!(y > o.y - DROP) || y > o.y + UP || walled(C, x, z, y)) continue; if (best.has(key(i, j, y))) continue; push({ i, j, y, d: o.d + Math.hypot(a, b) * G }); } }
  return { size: best.size, to(p, near = 3.5) { let d = Infinity; for (const o of best.values()) if (Math.abs(o.i * G - p.x) <= near && Math.abs(o.j * G - p.z) <= near && Math.abs(o.y - (p.y || 0)) < 3.5 && Math.hypot(o.i * G - p.x, o.j * G - p.z) <= near) d = Math.min(d, o.d); return d; } };
}
export const places = (C, key) => { const l = [{ name: 'arrival', ...C.start }];
  for (const g of C.guards || []) if (g.giant || g.boss) l.push({ name: g.id, ...(g.stand || g) });
  if (C.spire) l.push({ name: 'princess', ...C.spire.princess });
  if (key === 'skerry') l.push({ name: 'beach', x: -60, y: 0, z: 58 }, { name: 'rime flats', x: -46, y: 0, z: -26 });
  for (const a of C.areas || []) if (key === 'isles' || key === 'park') l.push({ name: a.key, x: a.x, y: 0, z: a.z });
  return l.map(o => { const y = floorAt(C, o.x, o.z, (o.y || 0) + 40); return Math.abs((o.y || 0) - y) > 3 && key === 'isles' && y > -100 ? { ...o, y } : o; }); };

if (import.meta.url === new URL(process.argv[1], 'file:').href) {
  const all = [];
  for (const key of want.length ? want : LANDS) { const C = await open(key), b = [1e9, -1e9, 1e9, -1e9]; let area = 0; for (const s of C.solids) if (s.kind === 'land' && Number.isFinite(s.x0)) { b[0] = Math.min(b[0], s.x0); b[1] = Math.max(b[1], s.x1); b[2] = Math.min(b[2], s.z0); b[3] = Math.max(b[3], s.z1); for (let x = s.x0; x < s.x1; x += 2) for (let z = s.z0; z < s.z1; z += 2) if (s.sd(x, z) < 0) area += 4; }
    const l = places(C, key), ways = l.slice(0, 14).map((p, n) => { const W = walk(C, p); return l.slice(0, 14).map((q, m) => (m === n ? 0 : W.to(q))); }), row = { land: key, long: Math.round(Math.max(b[1] - b[0], b[3] - b[2])), wide: Math.round(Math.min(b[1] - b[0], b[3] - b[2])), area: Math.round(area), places: l.map(p => p.name), metres: ways.map(w => w.map(v => (v < Infinity ? Math.round(v) : null))) }; all.push(row);
    if (!json) { console.log(`\n${key}: ${row.long} x ${row.wide} m, ${row.area} m2 of ground`); for (let n = 0; n < l.length && n < 14; n++) console.log('  ' + l[n].name.padEnd(12) + row.metres[n].map((v, m) => (m === n ? '' : `${l[m].name} ${v == null ? '-' : (v / P.RUN).toFixed(0) + ' s'}`)).filter(Boolean).join(', ')); } }
  if (json) console.log(JSON.stringify(all));
}
