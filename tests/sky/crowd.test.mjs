// CLOUD GARDEN: the guests and servers of Chen's Garden. Can they walk to every table, to the kitchen and to the trampoline, and never through a table?
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { createWay, groundOf, GATE } from '../../web/sky/echo/crowd_way.js';

const solids = groundOf(plan, yard), W = createWay({ solids, seats: plan.SEATS, plan, box: [-34, -9, 15, 21], start: GATE }), T = yard.PLAY.trampoline;
const KITCHEN = W.near(plan.BAR.box[2] + 0.45, plan.DOORS.service[1] + 0.45);
const ends = l => [l[l.length - 2], l[l.length - 1]], len = l => { let d = 0; for (let i = 2; i < l.length; i += 2) d += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return d; };
const inside = (s, x, z) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z; return s.kind === 'cyl' ? Math.hypot(dx, dz) < s.r : Math.abs(dx * c - dz * n) < s.hx && Math.abs(dx * n + dz * c) < s.hz; };
// nowhere on the way are you in something that stands higher than your knee
function clean(l, what) { for (let i = 2; i < l.length; i += 2) for (let k = 0; k <= 1; k += 0.05) { const x = l[i - 2] + (l[i] - l[i - 2]) * k, z = l[i - 1] + (l[i + 1] - l[i - 1]) * k, s = solids.find(q => q.kind !== 'ramp' && q.y >= 0.42 && q.y - (q.h ?? 1) <= 1.7 && inside(q, x, z)); assert.ok(!s, `${what}: through ${JSON.stringify(s)} at ${x.toFixed(2)}, ${z.toFixed(2)}`); } }

test('a guest walks from the street to every table, a server from the kitchen', () => {
  assert.ok(KITCHEN, 'the kitchen passage is free');
  for (const [t] of plan.TABLES) {
    const s = plan.SEATS.find(q => q.table === t), at = W.near(s.x - Math.sin(s.yaw) * 0.66, s.z - Math.cos(s.yaw) * 0.66, 2.2); assert.ok(at, t + ': a place to stand');
    for (const [from, who] of [[GATE, 'guest'], [KITCHEN, 'server']]) { const l = W.way(...from, ...at); assert.ok(l, `${who} to ${t}`); const e = ends(l); assert.ok(Math.hypot(e[0] - at[0], e[1] - at[1]) < 0.3, `${who} arrives at ${t}`); clean(l, `${who} to ${t}`); }
  }
});
test('the kitchen is near enough: an order is there within 20 seconds', () => { for (const s of plan.SEATS) { const at = W.near(s.x - Math.sin(s.yaw) * 0.66, s.z - Math.cos(s.yaw) * 0.66, 2.2), d = len(W.way(...KITCHEN, ...at)); assert.ok(d / 1.9 + 3 < 20, `${s.id}: ${d.toFixed(1)} m`); } });
test('children get to the trampoline and back', () => { const e = W.near(T.at[0] + T.r + 0.75, T.at[1], 3), l = W.way(...W.near(-8, 7), ...e); assert.ok(l); clean(l, 'to the trampoline'); });
test('from a place to the same place is a walk too', () => { const l = W.way(...KITCHEN, KITCHEN[0] + 0.02, KITCHEN[1]); assert.ok(l && l.length >= 4 && l.every(Number.isFinite)); });
