// WOLKENTUIN: the way to a step that no road over the ground reaches: up the mountain, down into it, over the lava, up to the roof of the castle. It is the
// route that the land itself keeps (peak: C.roads, castle: C.way and C.demon.way, Bellwater: the lane of bellspire.js), so a stone that moves in a land takes the way with it. Pure, no page.
//   routeOf(C, name, to) -> [[x, y, z], ...] from the ground to the place `to`      name: a key of ROUTES
//   along(L, me) -> { x, y, z } what to go to now, a few steps ahead of where you are on it; null at its end: then the place itself is next
import { END, lane } from '../places/bellspire.js';
import { SLOPES } from '../places/bellwater_land.js';
const at = s => { const [x, y, z] = [s?.x ?? s?.cx, s?.y ?? s?.cy, s?.z ?? s?.cz]; return [x, y, z].every(Number.isFinite) ? [[x, y, z]] : []; };
const STEP = 3, dense = l => l.flatMap((q, i) => { if (!i) return [q]; const p = l[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / STEP)); return Array.from({ length: n }, (_, k) => p.map((v, j) => v + (q[j] - v) * (k + 1) / n)); }); // a point every 3 m
export const flat = l => (l || []).flatMap(q => (q.vine || q.s?.vine ? [] /* a rope: its point hangs high above you */ : q.walk ? q.walk : q.climb ? [...(Number.isFinite(q.x) ? [[q.x, (q.s?.s ?? q.s).y, q.z]] : [])] : Number.isFinite(q.x) ? at(q) : at(q.s?.s ?? q.s)));
const guard = (C, id) => at((C.guards || []).find(g => g.id === id));
const turn = (l, y, z) => l.findIndex(q => Math.abs(q[1] - y) < 2 && Math.abs(q[2] - z) < 9);
export const ROUTES = {
  up: C => flat(C.roads?.up), // to the nest on the top
  quarry: C => { const u = flat(C.roads?.up), n = flat(C.roads?.nian); return [...u.slice(0, near(u, n[0]) + 1), ...n]; }, // the canyon half way: there you turn off
  down: C => flat(C.roads?.down), // through the crack, the labyrinth and the slide to the black lake
  door: C => { const d = flat(C.roads?.down), D = C.plan?.door, i = turn(d, D?.y, D?.z + 14); return [...d.slice(0, i + 1), ...(D ? [[D.x, D.y, D.z + 6], [D.x, D.y, D.z - 3]] : []), ...at((C.guards || []).find(g => g.id === 'holle')?.stand)]; }, // the hall in the heart of the mountain, and through the great door
  roof: C => [...flat(C.way), ...guard(C, 'cs_hall'), ...guard(C, 'cs_throne')], // up to the gate of the castle, then its floors
  spire: C => (C.spire ? Array.from({ length: END / 30 + 1 }, (_, i) => { const q = lane(i * 30); return [q.x, q.y, q.z]; }) : []), // round and round to the bells on the top
  lava: C => flat(C.demon?.way),
  lavaBack: C => { const D = C.demon; return D ? [...flat(D.way).reverse(), [D.gate.x + 14, D.pier.y, D.gate.z]] : []; }, // and home again, out through the gate
  orchard: () => { const [[x, z, y], [X, Z, Y]] = SLOPES.orchard; return [[x, y, z + 3], [x, y, z], [X, Y, Z], [X, Y, Z - 11]]; }, // Bellwater: the stairs through the cliff and the gate at their head
};
const far = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.6, a[2] - b[2]); // a turn of the road right over your head is not near
export function near(l, p) { const D = l.map(q => far(q, p)), d = Math.min(...D) + 1.5; return Math.max(0, D.findLastIndex(k => k <= d)); } // where the road comes past twice it is the second time, so you never go round
export function routeOf(C, name, to = null) { const l = ROUTES[name]?.(C) ?? []; return dense(to && l.length ? l.slice(0, near(l, [to.x, to.y, to.z]) + 1) : l); }
export const lineBack = s => dense([...flat(s.way).reverse(), s.from]); // a way aside (C.demon.side), back to where it begins
export function along(l, me, ahead = 4.5, lost = 0) { // lost: where to begin when you are nowhere on it, null = no answer
  if (!l.length) return null; const p = [me.x, me.y, me.z]; let i = near(l, p); if (far(l[i], p) > 40) { if (lost === null) return null; i = lost; } // you are nowhere on it: from its beginning
  while (i < l.length && far(l[i], p) < ahead) i++; return i < l.length ? { x: l[i][0], y: l[i][1], z: l[i][2] } : null;
}
