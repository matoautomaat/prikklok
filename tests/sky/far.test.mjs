// WOLKENTUIN: what you see far away. Only lands you can visit: the other lion turtles, each of them really in sight. node --test tests/sky/far.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { FAN, HOME, hangs, turnOf } from '../../web/sky/echo/travel.js';
import { HERD } from '../../web/sky/places/turtle.js';

const land = async k => (k === 'isles' ? (await import('../../web/sky/places/isles.js')).makeCourse({}) : (await openPlace(placeOf(k))).makeCourse({ level: 2 }));
const inside = (s, x, y, z) => { const land = s.kind === 'land', top = land ? s.top(x, z) : s.y; return y < top && y > top - s.h && (land ? s.sd(x, z) < 0 : s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) < s.r : Math.abs(x - s.x) < (s.lhx ?? s.hx) && Math.abs(z - s.z) < (s.lhz ?? s.hz)); };
// how much of a far turtle (its box: 160 m wide, 70 m high) is free of the ground and the buildings of the land you are on
function free(C, e, q) {
  const dx = q.x - e.x, dz = q.z - e.z, l = Math.hypot(dx, dz), sx = dz / l, sz = -dx / l; let n = 0, ok = 0;
  for (let u = -80; u <= 80; u += 20) for (let v = -25; v <= 45; v += 10) { const X = dx + sx * u, Y = q.y + v - e.y, Z = dz + sz * u, L = Math.hypot(X, Y, Z); let hit = false; for (let r = 4; r < 300 && !hit; r += 1.5) { const x = e.x + X / L * r, y = e.y + Y / L * r, z = e.z + Z / L * r; hit = C.near(x, z).some(s => inside(s, x, y, z)); } n++; if (!hit) ok++; }
  return ok / n;
}

test('from the shore of every land you see all five others, each in its own part of the sky, low enough for a phone held upright', async () => {
  for (const k of LANDS) {
    const C = await land(k), J = C.jetty || HOME, S = C.start, e = { x: J.x - 2 * Math.sin(J.yaw), y: J.y + 3, z: J.z - 2 * Math.cos(J.yaw) }, all = FAN(k); assert.deepEqual(all.map(o => o.key).sort(), LANDS.filter(q => q !== k).sort());
    for (const o of all) { const q = hangs(o, J, S, e), d = Math.hypot(q.x - e.x, q.z - e.z), up = Math.atan2(q.y - e.y, d) * 180 / Math.PI, f = free(C, e, q); assert.ok(d > 500 && d < 800, `${k}: ${o.key} at ${d.toFixed(0)} m`); assert.ok(up > 2 && up < 13, `${k}: ${o.key} ${up.toFixed(0)} degrees high`); assert.ok(f >= (o.in ? 0.5 : 0.7), `${k}: ${o.key} for ${(f * 100).toFixed(0)}% free`); }
    const A = all.map(o => turnOf(o, J, S)); for (let i = 0; i < A.length; i++) for (let j = 0; j < i; j++) { const w = Math.abs(((A[i] - A[j] + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); assert.ok(w > 0.6, `${k}: ${all[i].key} before ${all[j].key}`); }
  }
});

test('no loose rock, isle or land that you cannot visit: not in the sky of an open land, and none put down in one', async () => {
  const src = readFileSync(new URL('../../web/sky/look.js', import.meta.url), 'utf8'); assert.ok(!/export const ROUND/.test(src)); const open = src.slice(src.indexOf('open(v, up = 0)'), src.indexOf('open(v, up = 0)') + 260); assert.match(open, /else old \|\|= scenery\(\)/, 'the painted isles are only made for an old garden');
  for (const k of LANDS) { const C = await land(k); assert.ok(C.open, k); assert.equal(C.decor.filter(d => d.name === 'islet_far').length, 0, k); }
});

test('each far land has its own look', () => { for (const k of LANDS) assert.ok(k === 'park' ? HERD.park.far === 'isles' : !HERD[k].far, k); });
