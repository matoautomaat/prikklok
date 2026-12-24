// Stormbreak Isle · the lines between the beacons. A line is ground: whoever is lured over it gets the lightning.
import { DT, emit } from '../../combat/rt_space.js';
import { hit } from '../../combat/rt_hits.js';

export const LINE = { width: .75, recharge: 14, open: 4.5, small: 26, again: 2.5 };

// Every pair of beacons has one line. `ways` comes from the land: { '0-3': [[x, z], ...] } without the two ends; none is straight.
export const key = (a, b) => a < b ? a + '-' + b : b + '-' + a;
export function route(beacons, ways, a, b) {
  const [i, j] = a < b ? [a, b] : [b, a], P = q => [q.x, q.z];
  return [P(beacons[i]), ...(ways?.[key(a, b)] || []), P(beacons[j])];
}
// The lines you could still make: from the last one you lit to each dark one. For the map after the second beacon.
export function possible(lit, count = 5) {
  if (!lit.length) return [];
  const last = lit.at(-1);
  return Array.from({ length: count }, (_, i) => i).filter(i => !lit.includes(i)).map(i => ({ a: last, b: i, id: key(last, i) }));
}
export function addLine(F, a, b, way, more = {}) {
  const l = { id: key(a, b), a, b, way, charge: 0, recharge: LINE.recharge, open: LINE.open, ...more };
  F.lines.push(l);
  emit(F, 'line', { x: way[0][0], y: F.player.y, z: way[0][1] }, { line: l.id, element: 'lightning' });
  return l;
}
export function near(way, x, z) { // how far a point is from the line
  let best = 1e9;
  for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az, l = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), ex = ax + dx * u - x, ez = az + dz * u - z;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best);
}

// Only who comes ONTO it is struck, not who was already standing there when it was ready again: luring, not waiting.
// A boss or an elite takes the whole charge; a small one takes a spark, and the line stays ready.
export function runLines(F) {
  for (const l of F.lines) {
    if (l.charge < 1) { l.charge = Math.min(1, l.charge + DT / l.recharge); if (l.charge === 1) emit(F, 'charged', { x: l.way[0][0], y: F.player.y, z: l.way[0][1] }, { line: l.id, element: 'lightning' }); }
    for (const e of F.enemies) {
      if (!e.hp || e.peaceful) continue;
      const on = near(l.way, e.x, e.z) < LINE.width + (e.rank > 1 ? .5 : 0), was = e.on[l.id];
      if (on !== was) e.on[l.id] = on;
      if (!on || was || l.charge < 1 || e.after[l.id] > F.t) continue;
      if (!e.rank) e.after[l.id] = F.t + LINE.again;
      strike(F, l, e);
      if (F.result) return;
    }
  }
}
function strike(F, l, e) {
  emit(F, 'crossed', e, { from: { x: e.x, y: e.y + 7, z: e.z }, line: l.id, element: 'lightning', rank: e.rank });
  hit(F, e, LINE.small * (e.rank ? 1.6 : 1), 'lightning', 0, { from: { x: e.px, y: e.y, z: e.pz }, heavy: true, stun: 1.1 });
  if (!e.rank || !e.hp) return;
  l.charge = 0;
  const seconds = l.open;
  e.stun = Math.max(e.stun, seconds); e.broken = Math.max(e.broken, seconds);
  if (e.ward > 0) { e.ward = 0; emit(F, 'ward', e, { from: e, up: false, seconds, line: l.id, element: 'lightning' }); }
}

// e.shell: how much of each blow its guard keeps off (0..1); e.ward: the same while it is up. Up again when it stands up.
export function guard(F) {
  for (const e of F.enemies) if (e.shell && e.hp) {
    if (e.broken) { if (e.ward) { e.ward = 0; emit(F, 'ward', e, { from: e, up: false, seconds: e.broken }); } }
    else if (!e.ward) { e.ward = e.shell; emit(F, 'ward', e, { from: e, up: true }); }
  }
}
