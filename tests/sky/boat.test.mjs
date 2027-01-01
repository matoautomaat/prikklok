// WOLKENTUIN, the great ship: with the real rules of sim.js you walk from the gate over the quay and the gangway onto its deck without one jump, in every land; you do
// not go through hull, mast, rail, wheel or captain; you can jump off anywhere, and nowhere you hang.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { LANDS } from '../../web/sky/courses.js';
import { HERD } from '../../web/sky/places/turtle.js';
import { berth, onShip, outline, floorOf, MASTS, CAPTAIN, SEAT, UP2, STERN, BOW, width } from '../../web/sky/echo/ship.js';
import { shown, BOARD } from '../../web/sky/echo/berth.js';
import { harbourWood, plates, posts, arrive } from '../../web/sky/echo/harbour.js';

const world = async key => {
  const { makeCourse } = await import(`../../web/sky/places/${key}.js`), C = makeCourse({ level: 1 }); C.late?.(); const H = C.harbour; assert.ok(H, key); const plain = [...C.solids], D = harbourWood(C, key).map(q => C.more(q)), B = berth(H), s = Math.sin(H.yaw), c = Math.cos(H.yaw);
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
  const put = (x, y, z) => Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, dead: 0, breeze: null, lift: null }), step = () => { W.step({ me: I }); W.ev.length = 0; }, quay = (a, b) => [H.x + a * c + b * s, H.z + b * c - a * s], ship = (a, b) => { const q = Math.sin(B.yaw), r = Math.cos(B.yaw); return [B.x + a * r + b * q, B.z + b * r - a * q]; };
  const go = ([x, z], sec, jump = false) => { for (let t = 0; t < sec; t += DT) { const dx = x - p.x, dz = z - p.z, l = Math.max(0.5, Math.hypot(dx, dz)); I.x = dx / l; I.z = dz / l; I.jump = jump && t < 0.25; step(); if (Math.hypot(dx, dz) < 0.12) break; } I.x = I.z = 0; I.jump = false; for (let i = 0; i < 8; i++) step(); return Math.hypot(x - p.x, z - p.z); };
  return { C, H, B, D, plain, p, I, step, put, go, quay, ship, on: () => onShip(B, p.x, p.z) };
};
const deck = w => { w.put(...((q) => [q[0], w.B.y + 0.05, q[1]])(w.ship(0.9, 3.9))); for (let i = 0; i < 20; i++) w.step(); };

for (const key of LANDS) {
  test(`${key}: through the gate, over the quay and up the gangway, without a jump`, async () => {
    const w = await world(key), { C, H, p } = w, g = H.gate, { x, y, z } = arrive(C); w.put(x, y + 0.5, z); for (let i = 0; i < 90; i++) w.step(); assert.ok(p.ground, 'you stand when you arrive'); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05 && Math.abs(p.y - y) < 0.1, 'on free ground'); assert.ok((x - g.x) * Math.sin(g.yaw) + (z - g.z) * Math.cos(g.yaw) > 8.2, 'the lens behind you is past the gate too: its board is not across the picture');
    const e = []; for (const [n, q, sec] of [['gate', [g.x, g.z], 3], ['quay', w.quay(0, -0.6), 4], ['foot', w.quay(0, 1.3), 2], ['deck', w.ship(1.7, 3.9), 4]]) { const d = w.go(q, sec); assert.ok(d < 0.45, `${n}: still ${d.toFixed(2)} m, y ${(p.y - H.y).toFixed(2)}`); e.push(p.y - H.y); assert.ok(!(p.dead > 0), n); }
    assert.ok(Math.abs(e[1]) < 0.06, 'on the quay ' + e[1]); assert.ok(Math.abs(e[3] - 0.9) < 0.06, 'on deck ' + e[3]);
    assert.ok(w.go(w.ship(1.6, 4.6), 2) < 0.4); assert.ok(w.go(w.ship(SEAT[0], SEAT[2]), 3) < 0.4, 'beside the captain'); assert.ok(Math.abs(p.y - w.B.y - UP2) < 0.06, 'on the high deck ' + (p.y - w.B.y).toFixed(2));
    w.go(w.ship(1.7, 3.9), 4); assert.ok(w.go(w.quay(0, -0.6), 4) < 0.45, 'and down again'); assert.ok(Math.abs(p.y - H.y) < 0.06);
  });
  test(`${key}: nothing of the ship lets you through, and you can jump off anywhere`, async () => {
    const w = await world(key), { p } = w; for (const z of [-7, -4.5, -1.8, 1, 6.8, 8.2]) for (const s of [-1, 1]) { deck(w); w.go(w.ship(s * 0.9 , z < 5 ? 2.6 : 4.4), 2); w.go(w.ship(s * 1.35, z), 4); w.go(w.ship(s * 6, z), 1.4); const [a, b] = w.on(); assert.ok(outline(a, b) < 0.05, `walked through the rail at ${a.toFixed(2)} ${b.toFixed(2)}, y ${(p.y - w.B.y).toFixed(2)}`); assert.ok(p.y > w.B.y - 0.1);
      w.go(w.ship(s * 8, z), 1.1, true); const [u, v] = w.on(); assert.ok(outline(u, v) > 0.1 || p.y < w.B.y - 0.5, `not off at ${u.toFixed(2)} ${v.toFixed(2)}`); }
    for (const [z, r] of [...MASTS.slice(0, 2), [CAPTAIN[2], 0.3]]) for (const d of [-1, 1]) { const aft = z > 5; w.put(...((q) => [q[0], w.B.y + (aft ? UP2 : 0) + 0.05, q[1]])(aft ? w.ship(d * 1.7, z) : w.ship(0.02, z + d * 1.3))); w.go(aft ? w.ship(-d * 0.1, z) : w.ship(0.02, z - d * 0.1), 1.2); const [a, b] = w.on(); assert.ok(Math.hypot(a, b - z) > r + 0.3, `inside something at ${a.toFixed(2)} ${b.toFixed(2)}`); }
    // from outside: you never come through the hull
    for (const z of [-6, 0, 7]) for (const s of [-1, 1]) { w.put(...((q) => [q[0], w.B.y - 1.6, q[1]])(w.ship(s * (width(z) + 0.9), z))); const [x, y] = w.ship(0, z); for (let i = 0; i < 20; i++) { const l = Math.hypot(x - p.x, y - p.z) || 1; w.I.x = (x - p.x) / l; w.I.z = (y - p.z) / l; w.step(); if (p.y < w.B.y - 2.4) break; } const [a, b] = w.on(); assert.ok(outline(a, b) > 0.1, `in the hull at ${a.toFixed(2)} ${b.toFixed(2)}`); w.I.x = w.I.z = 0; }
  });
  test(`${key}: nowhere on the ship or the quay you hang`, async () => {
    const w = await world(key), { p, I } = w; let r = 7, still = 0, worst = 0, off = 0; const d = () => (r = (r * 16807) % 2147483647) / 2147483647; deck(w); let a = 0, n = 0, x = p.x, z = p.z, y = p.y, t0 = 0;
    for (let i = 0; i < 150 / DT; i++) { if (n-- < 0) { a = d() * Math.PI * 2; n = 20 + d() * 50; } I.x = Math.sin(a); I.z = Math.cos(a); I.jump = d() < 0.02 || I.jump && d() < 0.9; w.step(); if (p.dead > 0 || p.y < w.H.y - 3 || Math.hypot(p.x - w.B.x, p.z - w.B.z) > 16) { deck(w); off++; t0 = i; x = p.x; z = p.z; y = p.y; continue; }
      if (Math.hypot(p.x - x, p.z - z) + Math.abs(p.y - y) > 0.5) { x = p.x; z = p.z; y = p.y; t0 = i; } still = (i - t0) * DT; worst = Math.max(worst, still); }
    assert.ok(worst < 4.5, `${worst.toFixed(1)} s in one place while pushing every way`); assert.ok(off > 1, 'and now and then you are off it: ' + off);
  });
  test(`${key}: who falls beside the ship is soon on their feet again, also under its hull`, async () => {
    const w = await world(key), { p } = w, bad = []; for (let z = -12; z <= 11; z += 2.3) for (const a of [-5, -2.6, 0, 2.6, 3.9, 5]) { const [x, q] = w.ship(a, z); w.put(x, w.B.y - 5, q); let ok = 0, t = 0; for (; t < 12 && ok < 30; t += DT) { w.step(); ok = p.ground && !(p.dead > 0) && p.y > w.H.y - 4 ? ok + 1 : 0; } if (ok < 30) bad.push(`${a} ${z.toFixed(1)} -> ${w.on().map(v => v.toFixed(1))} y ${(p.y - w.H.y).toFixed(1)}`); }
    assert.deepEqual(bad, []);
  });
  test(`${key}: the harbour fits: free of rock and wood, signs on the ground that point to it, a small sign for every other land (not on the home isles)`, async () => {
    const w = await world(key), { C, H, B, plain } = w; for (let z = -BOW - 0.9; z <= STERN + 0.6; z += 0.4) for (let a = -3.3; a <= 3.3; a += 0.4) { const [x, y] = w.ship(a, z); if (outline(a, z) > 0.2) continue; for (const s of plain) { const top = s.kind === 'land' ? (Math.abs(x - s.x) < s.hx + 1 && Math.abs(y - s.z) < s.hz + 1 && s.sd(x, y) < 0 ? s.top(x, y) : -1e9) : (s.kind === 'cyl' ? Math.hypot(x - s.x, y - s.z) < s.r : Math.abs(x - s.x) < s.hx && Math.abs(y - s.z) < s.hz) && s.y - (s.h || 0) < B.y + 14 ? s.y : -1e9; assert.ok(top < H.y - 1.1, `${s.kind} ${s.look || ''} in the ship at ${a.toFixed(1)} ${z.toFixed(1)}, ${(top - H.y).toFixed(1)}`); } }
    const P = plates(H, key); assert.deepEqual(P.map(q => q.key).sort(), key === 'isles' ? [] : LANDS.filter(k => k !== key).sort()); /* W31: none on the home isles */ assert.equal(w.C.solids.filter(s => s.name === 'plate').length + plain.filter(s => s.name === 'plate').length > 0, P.length > 0, 'and nothing to bump into where no sign stands'); for (const q of P) { assert.equal(HERD[q.key].name.length, 2); w.put(...((o) => [o[0], H.y + 0.05, o[1]])(w.quay(0, -0.8))); assert.ok(w.go([q.fx, q.fz], 3) < 0.3, 'you can stand before ' + q.key); }
    { const S = C.start, d = [H.signs[0].x - S.x, H.signs[0].z - S.z], on = d[0] * Math.sin(S.yaw) + d[1] * Math.cos(S.yaw), side = Math.abs(d[0] * Math.cos(S.yaw) - d[1] * Math.sin(S.yaw)); assert.ok(on > 0 && (side + 0.75) / (on + 6.8) < 0.26, `${key}: the first sign is in the picture where you start, also on a phone held upright`); }
    assert.ok(H.signs.length >= 2); for (const s of posts(C)) { w.put(s.x + Math.sin(s.yaw) * 1.6, s.y + 1.5, s.z + Math.cos(s.yaw) * 1.6); for (let i = 0; i < 60; i++) w.step(); assert.ok(w.p.ground && Math.abs(w.p.y - s.y) < 0.9, `you can stand before the sign at ${s.x} ${s.z}`); assert.ok(!plain.some(o => o.kind !== 'land' && Math.hypot(o.x - s.x, o.z - s.z) < 0.5), 'free'); }
    assert.ok(Math.hypot(H.x - C.start.x, H.z - C.start.z) < 56, 'near the start'); assert.ok(floorOf(8) === UP2);
  });
}
test('there is room on the quay for more lands: no two signs in each other', () => { const H = { x: 0, y: 0, z: 0, yaw: 0 }, P = plates(H, 'none'); assert.equal(P.length, LANDS.length); for (const a of P) for (const b of P) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.1); });

test('the ship is ready when its pieces are joined into one drawing', () => { // gather.js empties the layers of what it joins. The ship took that for "still being made": no button to travel for as long as you played
  const kids = [{ material: {}, layers: { mask: 0 } }, { material: {}, layers: { mask: 0 } }], group = { traverse: f => kids.forEach(f) }, late = new Set([group]), look = { isWaiting: g => late.has(g) };
  assert.equal(shown(look, group), false, 'still being made'); late.clear(); assert.equal(shown(look, group), true, 'joined pieces have no layers of their own');
});
test('the gangway is the ship\'s: a small sign beside it does not take the button', () => { const H = { x: 0, y: 0, z: 0, yaw: 0 }, P = plates(H, 'fair'); assert.ok(P.length > 5); for (let z = -1.2; z <= 2; z += 0.2) for (const x of [-0.4, 0, 0.4]) assert.ok(P.every(q => Math.hypot(q.fx - x, q.fz - z) >= BOARD), `${x} ${z}`); });
