// Bellwater Reach: the whole road can be walked, both ways home work without any help, and the lift only blows when the chime has rung.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../../web/sky/places/bellwater_land.js';
const { LEGS } = L;
import { makeCourse, ROAD, BAY, OUTER, ROOFS, ROOF, RAIL, TOP, TOWER, HOIST, LIFT, SHELF, BELLS, STAG, TEXTS } from '../../web/sky/places/bellwater.js';
import { safe, settle } from '../../web/sky/places/big.js';
import { newRunner, createRace, DT, floorAt } from '../../web/sky/sim.js';
const C = makeCourse(), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const world = o => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, o); return { p, step: q => { W.step({ me: q }); const e = W.ev.slice(); W.ev.length = 0; return e; } }; };
function walk(pts, from = pts[0], y = C.ground(...from)) {
  const { p, step } = world({ x: from[0], y: y + .05, z: from[1] }); let i = 1, n = 0, stuck = 0, len = 0;
  while (i < pts.length && n < 30000) { const [x, z] = pts[i], d = Math.hypot(x - p.x, z - p.z); if (d < 1) { i++; stuck = 0; continue; } const a = p.x, b = p.z, k = 1 / d; step({ x: (x - p.x) * k, z: (z - p.z) * k }); n++; const m = Math.hypot(p.x - a, p.z - b); len += m; if (m < .02 && ++stuck > 40) return { ok: false, at: [p.x, p.y, p.z].map(v => +v.toFixed(1)), i, to: pts[i] }; }
  return { ok: i >= pts.length, s: n * DT, len, y: p.y, at: [p.x, p.y, p.z].map(v => +v.toFixed(1)), i };
}
test('from the wharf to the bells on foot, and back again', () => {
  const r = walk(ROAD); assert.ok(r.ok, JSON.stringify(r)); assert.ok(r.len > 1700 && r.len < 2000, r.len + ' m'); assert.ok(Math.abs(r.y - BELLS) < .3); assert.ok(r.s > 240 && r.s < 300, r.s + ' s'); console.log('road', r.len.toFixed(0), 'm', r.s.toFixed(0), 's');
  const b = walk([...ROAD].reverse()); assert.ok(b.ok, JSON.stringify(b));
  const o = walk(OUTER); assert.ok(o.ok, JSON.stringify(o)); const y = walk(BAY); assert.ok(y.ok && y.s > 45, JSON.stringify(y)); assert.ok(walk([...BAY].reverse()).ok); assert.equal(LEGS.length, 8);
});
test('the draught by the tower brings you up; the rail and every roof can be reached with only an umbrella', () => {
  const { p, step } = world({ x: HOIST.x, y: BELLS + .1, z: HOIST.z }); let top = 0; for (let i = 0; i < 60 * 9 && !(p.ground && p.y > TOP - .5); i++) { const up = p.y > TOP + .3; step({ x: up ? (TOWER.x + 3 - p.x > 0 ? 1 : -1) : (HOIST.x - p.x) * .5, z: up ? (TOWER.z - p.z) * .3 : (HOIST.z - p.z) * .5, jump: true }); top = Math.max(top, p.y); }
  assert.ok(p.ground && Math.abs(p.y - TOP) < .6, JSON.stringify([p.x, p.y, p.z, top]));
  const hops = [[TOWER.x + 5.6, TOWER.z - 1, TOP], ...ROOFS]; // from the near edge of one to the middle of the next
  for (let i = 1; i < hops.length; i++) { const a = hops[i - 1], b = hops[i], w = world({ x: a[0], y: a[2] + .05, z: a[1] }), q = w.p; let jump = 0, ok = false;
    for (let n = 0; n < 420; n++) { const d = far([q.x, q.z], b), k = Math.min(1, d / .8) / (d || 1), off = i === 1 ? q.x > TOWER.x + 6 : Math.max(Math.abs(q.x - a[0]), Math.abs(q.z - a[1])) > ROOF - .45; if (off && !jump) jump = n; const j = jump > 0 && (n - jump < 14 || n - jump > 18); w.step({ x: (b[0] - q.x) * k, z: (b[1] - q.z) * k, jump: j }); if (q.ground && jump && Math.abs(q.y - b[2]) < .4) { ok = true; break; } if (q.y < b[2] - 2) break; }
    assert.ok(ok, `roof ${i}: ${JSON.stringify([q.x, q.y, q.z].map(v => +v.toFixed(1)))} to ${b}`); }
});
test('the rail down the back of the tower: 200 m at 11 m a second, and you land on your feet', () => {
  const { p, step } = world({ x: RAIL.x, y: RAIL.y1 + 1, z: RAIL.z1 + .6, vz: 3 }); let on = 0, best = 0; for (let i = 0; i < 60 * 26; i++) { step({ x: 0, z: on && !p.rail ? 0 : 1 }); if (p.rail) { on++; best = Math.max(best, Math.hypot(p.vx, p.vz)); } else if (on && p.ground) break; }
  assert.ok(on > 200, 'on the rail ' + on * DT + ' s'); assert.ok(p.ground && p.y < 1.5 && p.z > RAIL.z0 - 4, JSON.stringify([p.x, p.y, p.z])); assert.ok(Math.abs(RAIL.z0 - RAIL.z1) === 200);
});
test('the lift from the village to the bells: still until the chime has rung, then it carries you', () => {
  const up = () => { const { p, step } = world({ x: LIFT.x, y: LIFT.y + .1, z: LIFT.z }); let m = 0; for (let i = 0; i < 300; i++) { step({ x: (LIFT.x - p.x) * .5, z: (LIFT.z - p.z) * .5, jump: true }); m = Math.max(m, p.y); } return m; };
  C.risen = false; assert.ok(up() < LIFT.y + 4); C.risen = true; assert.ok(up() > BELLS + 1.5, up()); C.risen = false;
});
test('homes, finds and the ground of the stag lie on solid ground; every text is there twice', () => {
  C.late(); for (const q of [...C.homes, ...C.finds]) assert.ok(Math.abs(floorAt(C, q.x, q.z, q.y + .3) - q.y) < .3, q.id); // the real floor: on the Bell Spire the road lies above itself
  assert.ok(C.homes.length >= 12, 'more to meet (the owner, 25-12)');
  for (let a = 0; a < 6.28; a += .3) for (const r of [3, 8, 14]) assert.ok(Math.abs(C.ground(STAG.x + Math.sin(a) * r, STAG.z + Math.cos(a) * r) - BELLS) < .3, `${a} ${r}`);
  for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && /[一-鿿]/.test(v[1]), k); assert.ok(SHELF > BELLS);
});
test('who was saved in the small Bellwater stands on safe ground, with the piece it was on; who was saved at the wharf is still there', () => {
  let lost = 0; for (let x = -70; x <= 70; x += 7) for (let z = -50; z <= 50; z += 7) for (const y of [0, 6, 11]) { const q = settle(C, { x, y, z, yaw: 1 }); assert.equal(safe(C, q.x, q.z, q.y), q.y, `${x} ${y} ${z}`); if (q.x === C.start.x && q.z === C.start.z && far([x, z], [0, 40]) > 8) lost++; } assert.ok(lost <= 4, lost + ' had to go to the start');
  for (const m of C.moved) { const q = settle(C, { x: m.from[0], y: 0, z: m.from[1] }); assert.ok(far([q.x, q.z], m.to) < 32, `${m.key}: ${[q.x, q.y, q.z]}`); }
  for (const [x, z] of [...ROAD, ...BAY]) { const y = C.ground(x, z), q = settle(C, { x, y, z, yaw: 2, edition: 2 }); assert.ok(far([q.x, q.z], [x, z]) < 6, `saved on the road at ${x} ${z}`); }
});
test('who lives here is grown up, walks free of walls and off the water, and has something to say', async () => {
  const { PEOPLE } = await import('../../web/sky/echo/bellwater/people.js'); assert.ok(PEOPLE.length >= 6);
  for (const q of PEOPLE) { assert.notEqual(q.variant % 4, 2, q.key); for (const k of [q.key, q.key + 'b']) assert.ok(TEXTS[k], k); const l = q.way.length > 1 ? q.way : [q.way[0], q.way[0]];
    for (let i = 1; i < l.length; i++) for (let u = 0; u <= 1; u += .05) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * u, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * u, y = q.up ?? C.ground(x, z); assert.ok(y > -.3, `${q.key} in the water at ${x} ${z}`);
      for (const s of C.solids) if (['box', 'cyl'].includes(s.kind) && s.y > y + .5 && s.y - s.h < y + 1.5) assert.ok(s.kind === 'cyl' ? far([x, z], [s.x, s.z]) > s.r + .25 : Math.abs(x - s.x) > s.hx + .25 || Math.abs(z - s.z) > s.hz + .25, `${q.key} in ${s.name} at ${x} ${z}`); } }
});
test('every region has a light and a tune that exist', async () => {
  const { AREAS } = await import('../../web/sky/echo/music.js'), used = new Set(); for (const a of C.areas) { assert.ok(AREAS[a.tune], a.key); used.add(a.tune); } assert.ok(used.size >= 6);
});
test('the things to discover leave the corners of the princesses and each other alone', async () => {
  const { TALES } = await import('../../web/sky/echo/rules/tales.js'), { ROOM } = await import('../../web/sky/places/discover.js'); assert.ok(C.discover.length >= 9);
  for (const q of C.discover) { for (const t of TALES) if (t.land === 'bellwater') assert.ok(far([q.x, q.z], t.at) > t.r + ROOM[q.kind], `${q.id} stands in the corner of ${t.id}`); for (const o of C.discover) if (o !== q) assert.ok(far([q.x, q.z], [o.x, o.z]) > ROOM[q.kind] + ROOM[o.kind], `${q.id} ${o.id}`); }
});
test('two stairs go through the cliff, each with a gate at its head that shuts it', () => {
  for (const [id, stair] of [['bw_gate_orchard', L.SLOPES.orchard], ['bw_gate_root', L.SLOPES.root]]) {
    const q = C.discover.find(e => e.id === id), [[x, z, low], [u, v, high]] = stair; assert.ok(q?.door, id); assert.ok(Math.abs(C.ground(x, z + 1) - low) < .4 && Math.abs(C.ground(u, v - 2) - high) < .4, id + ' starts and ends on the ground');
    assert.ok(q.z < v && v - q.z < 8 && Math.abs(q.x - u) < 1 && q.yaw === 0, id + ' stands above its stairs and looks down them'); for (const s of [-1, 1]) assert.ok(C.solids.filter(e => e.name === 'rock' && Math.sign(e.x - q.x) === s && far([e.x, e.z], [q.x, q.z]) < 8).length >= 3, id + ' has rocks beside it');
  }
});
test('the reed boat stays on the water, touches nothing, and you can step on it at both ends', () => {
  const wet = (x, z) => C.water.some(q => q.y < 0 && q.blobs.some(([a, b, r]) => far([q.x + a, q.z + b], [x, z]) < r)), B = L.BOAT, r = C.raft; let long = 0;
  for (let i = 1; i < B.length; i++) { const n = far(B[i - 1], B[i]); long += n; for (let d = 0; d <= n; d += 1) { const x = B[i - 1][0] + (B[i][0] - B[i - 1][0]) * d / n, z = B[i - 1][1] + (B[i][1] - B[i - 1][1]) * d / n; assert.ok(wet(x, z), `dry at ${x} ${z}`); assert.ok(C.ground(x, z) < r.y - .3, `it scrapes at ${x} ${z}`);
    for (const s of C.solids) if (['box', 'cyl'].includes(s.kind) && s !== r.solid && s.y > r.y - .3 && s.y - s.h < 2.4) { const c = Math.cos(s.yaw || 0), k = Math.sin(s.yaw || 0), u = x - s.x, v = z - s.z, X = Math.abs(u * c - v * k), Z = Math.abs(u * k + v * c); /* in its own turn */ assert.ok(Math.hypot(Math.max(0, X - (s.hx || s.r)), Math.max(0, Z - (s.hz || s.r))) > r.r, `${s.name} in its way at ${x} ${z}`); } } }
  assert.ok(long > 110, `${long}`); for (const e of [B[0], B.at(-1)]) assert.ok(C.solids.some(s => s.name === 'planks' && far([s.x + s.ux * s.lhz, s.z + s.uz * s.lhz], e) < r.r + .6), 'a stage at ' + e);
});

test('the ground of the stag is closed: wall, tower or cliff all round, open only for the road and the chime', () => {
  const C = makeCourse(), folds = C.solids.filter(s => s.name === 'fold'), open = [];
  for (let i = 0; i < 360; i++) { const a = i / 180 * Math.PI, x = STAG.x + Math.sin(a) * STAG.wall, z = STAG.z + Math.cos(a) * STAG.wall;
    const wall = folds.some(s => { const dx = x - s.x, dz = z - s.z; return Math.abs(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) < s.lhx + .5 && Math.abs(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) < s.lhz + .4; }) || C.solids.some(s => s.name === 'rock' && Math.hypot(x - s.x, z - s.z) < s.r + .4 && s.y - STAG.y > 1.2);
    if (!wall && Math.abs(C.ground(x, z) - STAG.y) < 1.2) open.push([x, z]); }
  const strange = open.filter(([x, z]) => Math.hypot(x + 62.6, z + 206.6) > 7 && Math.hypot(x + 97, z + 203) > 6.5 && Math.hypot(x + 81, z + 235) > 6);
  assert.deepEqual(strange.map(q => q.map(Math.round)), []); assert.ok(folds.length > 12);
  for (const s of folds) assert.ok(s.y - STAG.y > 1.2, 'too low to stop anybody');
});

test('what is left out of the picture is never ground you can see', () => {
  const C = makeCourse(), deck = C.lands[0], upper = C.lands.find(s => s.part === 'upper'); let left = 0;
  for (let x = -210; x <= 210; x += 3) for (let z = -240; z <= 40; z += 3) for (const s of C.lands) {
    if (s.sd(x, z) > 0) continue; const y = s.top(x, z), out = C.hides(x, y, z, s); left += out;
    if (out) assert.ok(C.lands.some(b => b.sd(x, z) < -1.9 && b.top(x, z) > y + .5 && b.top(x, z) - b.h - 2 < y), `ground at ${x}, ${z} (${s.part || 'deck'}) is left out in the open`);
  }
  assert.ok(left > 2000, 'nothing is left out any more: ' + left);
  assert.ok(C.hides(0, deck.top(0, -150), -150, deck), 'the low ground under the high country'); assert.ok(!C.hides(0, upper.top(0, -150), -150, upper), 'the high country itself');
  assert.ok(!C.hides(0, -9, -150, deck), 'the underside of the deck, that you see from the sky');
});
