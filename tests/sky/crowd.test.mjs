// CLOUD GARDEN: the guests and servers of Chen's Garden. Can they walk to every table, to the kitchen and to the trampoline, and never through a table?
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { createWay, groundOf, GATE, BOX } from '../../web/sky/echo/crowd_way.js';

const solids = groundOf(plan, yard), SEATS = plan.SEATS.map(s => ({ ...s })), W = createWay({ solids, seats: SEATS, plan, box: BOX, start: GATE }), T = yard.PLAY.trampoline;
const HATCH = plan.INNER.hatch, KITCHEN = W.near(HATCH[0] + 1.2, (HATCH[1] + HATCH[3]) / 2, 1.2); // behind the bar, before the hatch where the full plates stand
const ends = l => [l[l.length - 2], l[l.length - 1]], len = l => { let d = 0; for (let i = 2; i < l.length; i += 2) d += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return d; };
const inside = (s, x, z) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z; return s.kind === 'cyl' ? Math.hypot(dx, dz) < s.r : Math.abs(dx * c - dz * n) < s.hx && Math.abs(dx * n + dz * c) < s.hz; };
// nowhere on the way are you in something that stands higher than your knee
function clean(l, what) { for (let i = 2; i < l.length; i += 2) for (let k = 0; k <= 1; k += 0.05) { const x = l[i - 2] + (l[i] - l[i - 2]) * k, z = l[i - 1] + (l[i + 1] - l[i - 1]) * k, s = solids.find(q => q.kind !== 'ramp' && q.y >= 0.42 && q.y - (q.h ?? 1) <= 1.7 && inside(q, x, z)); assert.ok(!s, `${what}: through ${JSON.stringify(s)} at ${x.toFixed(2)}, ${z.toFixed(2)}`); } }

test('a guest walks from the street to every chair, a server from the kitchen; both stay in the room of that chair', () => {
  assert.ok(KITCHEN, 'the kitchen passage is free');
  for (const s of SEATS) for (const [from, at, who] of [[GATE, W.beside(s), 'guest'], [KITCHEN, W.stand(s), 'server']]) {
    assert.ok(W.free(...at), `${who} at ${s.id}: a free place`); assert.equal(plan.inRoom(...at), s.room, `${who} at ${s.id}: the same room`);
    const l = W.way(...from, ...at); assert.ok(l, `${who} to ${s.id}`); const e = ends(l); assert.ok(Math.hypot(e[0] - at[0], e[1] - at[1]) < 0.3, `${who} arrives at ${s.id}`); clean(l, `${who} to ${s.id}`);
    assert.ok(Math.hypot(at[0] - s.x, at[1] - s.z) < 2.6, `${who} stands near ${s.id}`); // the middle chairs at the window: the plate goes over the table
  }
});
test('the kitchen is near enough: an order is there within 20 seconds', () => { for (const s of SEATS) { const d = len(W.way(...KITCHEN, ...W.stand(s))); assert.ok(d / 1.9 + 3 < 20, `${s.id}: ${d.toFixed(1)} m`); } });
test('the cooks walk from place to place in the kitchen, a server through the swing door and out of the back door', () => {
  const S = plan.KITCHEN.stations, at = Object.keys(S).map(k => [k, W.near(S[k][0], S[k][1], 0.7)]); for (const [k, p] of at) assert.ok(p, `${k}: room to stand`);
  for (const [k, p] of at) for (const [m, q] of [...at, ['the hatch', KITCHEN], ['the garden', W.near(-23.2, 3.4)]]) { const l = W.way(...p, ...q); assert.ok(l, `${k} to ${m}`); clean(l, `${k} to ${m}`); }
});
test('the floor: inside, on the slopes, outside', () => { const D = plan.DOORS; for (const k in plan.ROOMS) { const b = plan.ROOMS[k].box; assert.equal(W.height((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), plan.FLOOR, k); } assert.equal(W.height(10, 5), 0); const s = W.height(D.street[0] + 1.2, (D.street[1] + D.street[3]) / 2); assert.ok(s > 0 && s < plan.FLOOR); });
test('children get to the trampoline and back', () => { const e = W.near(T.at[0] + T.r + 0.75, T.at[1], 3), l = W.way(...W.near(-8, 7), ...e); assert.ok(l); clean(l, 'to the trampoline'); });
test('from a place to the same place is a walk too', () => { const l = W.way(...KITCHEN, KITCHEN[0] + 0.02, KITCHEN[1]); assert.ok(l && l.length >= 4 && l.every(Number.isFinite)); });
