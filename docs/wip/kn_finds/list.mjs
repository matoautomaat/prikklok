import { makeCourse } from '/home/user/prikklok-kin/web/sky/places/isles.js';
import { floorAt } from '/home/user/prikklok-kin/web/sky/sim.js';
import { C as R } from '/home/user/prikklok-kin/tests/sky/resto_ground.mjs';
import { CATS, TREASURES } from '/home/user/prikklok-kin/web/sky/echo/rules/treasures.js';
const C = makeCourse(), probe = (s, x, z) => { if (s.kind === 'land') return [s.sd(x, z), s.top(x, z)]; const dx = x - s.x, dz = z - s.z; if (s.kind === 'cyl') return [Math.hypot(dx, dz) - s.r, s.y]; const ex = Math.abs(dx) - s.hx, ez = Math.abs(dz) - s.hz; return [ex < 0 && ez < 0 ? Math.max(ex, ez) : Math.hypot(Math.max(0, ex), Math.max(0, ez)), s.y]; };
const all = [...C.homes.map(q => ['home ' + q.id, q, 1.2]), ...C.finds.map(q => ['find ' + q.id, q, 1.2]), ...C.lanterns.map(q => ['lamp', q, 0.6]), ...C.checkpoints.map(q => ['rest', q, 1.4]), ...C.stones.map(q => [q.id, q, 1.5]), ...C.spots.map(q => [q.id, q, 1.8])];
console.log(CATS.map(c => c.id).join() === C.cats.map(c => c.id).join(), TREASURES.map(c => c.id).join() === C.treasures.map(c => c.id).join(), C.lanterns.length, C.checkpoints.length);
for (const [k, l, r] of [['cat', C.cats, 0.3], ['chest', C.treasures, 0.9], ['pad', C.pads, 1.6]]) for (const q of l) {
  const K = q.area === 'resto' ? R : C, w = [], f = floorAt(K, q.x, q.z, q.y + 0.2), id = q.id; if (C.areaAt(q.x, q.z).key !== q.area) w.push('area ' + C.areaAt(q.x, q.z).key);
  if (Math.abs(f - q.y) > 0.12 && k !== 'pad') w.push('floor ' + f.toFixed(2)); for (const s of K.near(q.x, q.z)) { if (k === 'pad' && s.id === q.id) continue; const [d, t] = probe(s, q.x, q.z); if (d < r && t > q.y + 0.35 && t - (s.h ?? 1) < q.y + 1.2 && !(k === 'chest' && s.kind === 'box' && Math.abs(s.x - q.x) < 0.01)) w.push(`${s.kind} ${s.look} ${s.name ?? ''} at ${d.toFixed(2)}`); }
  for (const [n, o, d] of all) if (Math.hypot(o.x - q.x, o.z - q.z) < d + r && Math.abs(o.y - q.y) < 2.5) w.push(n + ' ' + Math.hypot(o.x - q.x, o.z - q.z).toFixed(1)); for (const o of C.decor) if (Math.hypot(o.x - q.x, o.z - q.z) < 0.5 + r && !/flower|shroom_s|gem_s/.test(o.name) && Math.abs(o.y - q.y) < 2) w.push('decor ' + o.name);
  if (w.length) console.log(k, id, q.x.toFixed(1), q.y.toFixed(2), q.z.toFixed(1), w.join(' | '));
}
