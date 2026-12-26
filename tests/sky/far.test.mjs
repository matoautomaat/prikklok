// WOLKENTUIN: what you see far away. Only lands you can visit: the other lion turtles, each of them really in sight. node --test tests/sky/far.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { FAN, hangs, turnOf } from '../../web/sky/echo/travel.js';
import { HERD } from '../../web/sky/places/turtle.js';

const HOME = { x: 23, y: -0.1, z: 37.6, yaw: -0.2 }; // the south shore of the isles, where the boat used to lie: the round in the sky is still counted from there (sky in echo/berth.js)
const land = async k => (k === 'isles' ? (await import('../../web/sky/places/isles.js')).makeCourse({}) : (await openPlace(placeOf(k))).makeCourse({ level: 2 }));
const inside = (s, x, y, z) => { const land = s.kind === 'land', top = land ? s.top(x, z) : s.y; return y < top && y > top - s.h && (land ? s.sd(x, z) < 0 : s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) < s.r : Math.abs(x - s.x) < (s.lhx ?? s.hx) && Math.abs(z - s.z) < (s.lhz ?? s.hz)); };
// how much of a far turtle (its box: 160 m wide, 70 m high) is free of the ground and the buildings of the land you are on
function free(C, e, q) {
  const dx = q.x - e.x, dz = q.z - e.z, l = Math.hypot(dx, dz), sx = dz / l, sz = -dx / l; let n = 0, ok = 0;
  for (let u = -80; u <= 80; u += 20) for (let v = -25; v <= 45; v += 10) { const X = dx + sx * u, Y = q.y + v - e.y, Z = dz + sz * u, L = Math.hypot(X, Y, Z); let hit = false; for (let r = 4; r < 300 && !hit; r += 1.5) { const x = e.x + X / L * r, y = e.y + Y / L * r, z = e.z + Z / L * r; hit = C.near(x, z).some(s => s.look !== 'none' && inside(s, x, y, z)); } n++; if (!hit) ok++; }
  return ok / n;
}

// how high the land itself reaches in the picture (trees, houses, mountains: they are not all solids), in degrees up to 16, base 36, every 4 degrees round from the shore, counted from the jetty to the left.
// Measured in the game at Christmas 2026; after big changes to a land look again from its shore
const TOPS = { isles: '00012000000000000000000008cggggggge000000067760000000000000000000000000ggggggggg15a9832000',
  castle: '875220000013321100001110111010000000100000036530001000000011121110011100001123310000001577',
  haunt: '87522000002233432111100011168agg55fgd810efdcddcdc7546ab00755100011010110001100000000001577',
  fair: '8752200000000122101221211bb99bcfg10b00000000001100d0cg0105gec97411121120011210000000001577',
  peak: '87522000001332110000111011101000000018fggggggggggggggggggg22121110011100001123310000001577',
  park: '8752200000024799999975644332222fgggggggd3111771131bgggggggca983334455799988753000000001577',
  bellwater: '0000000000000022000110001167664101466ggggggg999gggeda7430000000001ggggg0000000000000000000',
  skerry: '11111111111111111111111111aggggggg12215511444114555144ggggggg77111111111111111111111111111' }; // Ebbstone Coast: worked out from its plan (columns, trees, the giant)
const seen = (k, a, up) => { let n = 0, ok = 0; for (let d = -8; d <= 8; d += 2) { const j = Math.floor((((a * 180 / Math.PI + d) % 360 + 360) % 360) / 4) % 90; n++; if (parseInt(TOPS[k][j], 36) <= up - 1) ok++; } return ok / n; };

test('from the shore of every land you see all five others, each in its own part of the sky, low enough for a phone held upright', async () => {
  for (const k of LANDS) {
    const C = await land(k), J = C.jetty || HOME, S = C.start, e = { x: J.x - 2 * Math.sin(J.yaw), y: J.y + 3, z: J.z - 2 * Math.cos(J.yaw) }, all = FAN(k); assert.deepEqual(all.map(o => o.key).sort(), LANDS.filter(q => q !== k).sort());
    for (const o of all) { const q = hangs(o, J, S, e), d = Math.hypot(q.x - e.x, q.z - e.z), up = Math.atan2(q.y - e.y, d) * 180 / Math.PI, f = free(C, e, q); assert.ok(d > 500 && d < 800, `${k}: ${o.key} at ${d.toFixed(0)} m`); assert.ok(up > 2 && up < 13, `${k}: ${o.key} ${up.toFixed(0)} degrees high`); assert.ok(f >= 0.7, `${k}: ${o.key} for ${(f * 100).toFixed(0)}% free`); const v = seen(k, turnOf(o, J, S), up); assert.ok(v >= 0.75, `${k}: ${o.key} for ${(v * 100).toFixed(0)}% beside the trees and houses`); }
    const A = all.map(o => turnOf(o, J, S)); for (let i = 0; i < A.length; i++) for (let j = 0; j < i; j++) { const w = Math.abs(((A[i] - A[j] + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); assert.ok(w > 0.5, `${k}: ${all[i].key} before ${all[j].key}`); }
  }
});

test('no loose rock, isle or land that you cannot visit: not in the sky of an open land, and none put down in one', async () => {
  const src = readFileSync(new URL('../../web/sky/look.js', import.meta.url), 'utf8'); assert.ok(!/export const ROUND/.test(src)); const open = src.slice(src.indexOf('open(v, up = 0)'), src.indexOf('open(v, up = 0)') + 260); assert.match(open, /else old \|\|= scenery\(\)/, 'the painted isles are only made for an old garden');
  for (const k of LANDS) { const C = await land(k); assert.ok(C.open, k); assert.equal(C.decor.filter(d => d.name === 'islet_far').length, 0, k); }
});

test('each far land has its own look', () => { for (const k of LANDS) assert.ok(k === 'park' ? HERD.park.far === 'isles' : !HERD[k].far, k); });
