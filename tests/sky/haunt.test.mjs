// THE HAUNTED HOUSE: a walker made of small moves goes everywhere in it, from the gate to the cellar and the attic and back, without one jump;
// the house has no holes; and the rules of the frights (echo/haunt_rules.js) keep their word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, ROOMS, DOORS, CANDLES, SEATS, STAIRS, THINGS, TEXTS, GHOSTS, WARMS, GATE, POND } from '../../web/sky/places/haunt.js';
import { HERE } from '../../web/sky/echo/haunt.js';
import { houseDoors, stepDoor } from '../../web/sky/echo/haunt_house.js';
import { createRace, DT, newRunner, floorAt } from '../../web/sky/sim.js';

const C = makeCourse({ level: 2 }), G = 0.25, R = 0.42;
function probe(s, x, z) {
  if (s.kind === 'land') return [s.sd(x, z), s.top(x, z)]; const dx = x - s.x, dz = z - s.z; if (s.kind === 'cyl') return [Math.hypot(dx, dz) - s.r, s.y];
  const ex = Math.abs(dx) - s.hx, ez = Math.abs(dz) - s.hz, d = ex < 0 && ez < 0 ? Math.max(ex, ez) : Math.hypot(Math.max(0, ex), Math.max(0, ez));
  return [d, s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, (dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5)) : s.y];
}
const why = (x, z, y) => C.near(x, z).filter(s => { const [d, t] = probe(s, x, z); return d < R && t > y + 0.42 && (s.kind === 'land' ? d < R : t - s.h < y + 1.35); });
const seen = new Map(), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 0.8), start = [Math.round(C.start.x / G), Math.round(C.start.z / G), C.start.y], q = [start]; seen.set(key(...start), start);
while (q.length) { const [i, j, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * G, z = (j + b) * G, f = floorAt(C, x, z, y); if (!(f > y - 0.5) || f > y + 0.42 || why(x, z, f).length) continue; const n = [i + a, j + b, f], k = key(...n); if (!seen.has(k)) { seen.set(k, n); q.push(n); } } }
const all = [...seen.values()].map(([i, j, y]) => ({ x: i * G, z: j * G, y })), near = (x, z, y) => all.reduce((m, p) => Math.min(m, Math.abs(p.y - y) < 0.6 ? Math.hypot(p.x - x, p.z - z) : 9), 9);

test('you can walk to every room, every candle and your chair', () => {
  for (const [n, r] of Object.entries(ROOMS)) { const k = all.filter(p => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y > r.y0 - 0.3 && p.y < r.y1).length * G * G, a = (r.x1 - r.x0) * (r.z1 - r.z0); assert.ok(k > a * (r.x1 - r.x0 < 2.6 || r.z1 - r.z0 < 2.6 ? 0.25 : 0.42), `${n}: only ${k.toFixed(1)} of ${a.toFixed(1)} m2`); }
  for (const c of CANDLES) assert.ok(near(c.x, c.z, ROOMS[c.room].y0) < 1.35, `${c.id}: ${near(c.x, c.z, ROOMS[c.room].y0).toFixed(2)} m away`);
  assert.ok(near(SEATS[0].x, SEATS[0].z, SEATS[0].y) < 0.8, 'your chair'); assert.ok(near(POND.x, POND.z, -0.9) < 1, 'the pond');
});
test('the cellar can be reached down its own stairs: the hatch in the garden is locked at first', () => {
  const f = [Math.round(0 / G), Math.round(-9.5 / G), ROOMS.hall.y0], s2 = new Map([[key(...f), f]]), q2 = [f]; while (q2.length) { const [i, j, y] = q2.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + a, j + b], x = n[0] * G, z = n[1] * G; if (z > -8.3) continue; const fl = floorAt(C, x, z, y); if (!(fl > y - 0.5) || fl > y + 0.42 || why(x, z, fl).length) continue; n.push(fl); const k = key(...n); if (!s2.has(k)) { s2.set(k, n); q2.push(n); } } }
  const c = CANDLES.find(q => q.id === 'vault'); assert.ok([...s2.values()].some(([i, j, y]) => Math.abs(y - ROOMS.vault.y0) < 0.6 && Math.hypot(i * G - c.x, j * G - c.z) < 1.4), 'no way to the candle in the cellar');
});
test('nobody falls out of the house: under every step there is a floor', () => { for (const p of all) assert.ok(p.y > -5, `at ${p.x}, ${p.z}: ${p.y}`); });
test('every door is wide and high enough', () => { for (const d of DOORS) { assert.ok(d.w >= 1.6 && d.h >= 2.5, d.id); assert.equal(why(d.x, d.z, d.y).length, 0, d.id + ': ' + why(d.x, d.z, d.y).map(s => s.name || s.kind).join()); } });
test('what stands there is in its room and not in a doorway', () => { for (const [n, x, z, hx, hz, y] of THINGS) for (const d of DOORS) assert.ok(Math.abs(y - d.y) > 1 || Math.abs(x - d.x) > hx + 0.5 || Math.abs(z - d.z) > hz + 0.5, `${n} before the door ${d.id}`); });
test('every word is there in English and Chinese', () => { for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && v[0] && v[1], k); for (const g of GHOSTS) assert.ok(g.name.length === 2 && g.about.length === 2 && g.moves.length === 3, g.key); });
test('five candles warm every room but the dining room', () => { const w = new Set(Object.values(WARMS).flat()); for (const n in ROOMS) assert.ok(w.has(n) || n === 'dining', n); });

// ------------------------------------------------------------ the frights and the candles
import * as RU from '../../web/sky/echo/haunt_rules.js';
test('frights: each once, never two within 25 s, always announced, in an order of its own', () => {
  const orders = new Set(); for (let seed = 1; seed < 40; seed++) { const f = RU.createFear({ seed }), log = []; let t = 0, said = null, left = 0; for (let i = 0; i < 60 * 60 * 30; i++) { t += 1 / 60; if (left > 0) { if ((left -= 1 / 60) <= 0) f.over(); continue; } const e = f.update(1 / 60, () => ({})); if (e?.step === 'warn') said = { id: e.id, t }; if (e?.step === 'now') { assert.equal(said.id, e.id); assert.ok(t - said.t >= 1.5, `${e.id} comes without a sign`); log.push([e.id, said.t, t + 4]); left = 4; } }
    assert.equal(log.length, RU.FRIGHTS.length); assert.equal(new Set(log.map(l => l[0])).size, log.length); for (let i = 1; i < log.length; i++) assert.ok(log[i][1] - log[i - 1][2] >= RU.GAP - 0.1, `${log[i][1] - log[i - 1][2]} s after the one before`); orders.add(log.map(l => l[0]).join()); }
  assert.ok(orders.size > 30, 'different every time');
});
test('the light never flashes: at most one dip every 1.5 s, and softly', () => { let was = 1, dips = 0, down = false; for (let t = 0; t < 8; t += 1 / 60) { const v = RU.dip(t, 5, 0.9); assert.ok(Math.abs(v - was) < 0.06, 'a jump in the light'); if (v < 0.5 && !down) { dips++; down = true; } if (v > 0.9) down = false; was = v; } assert.equal(dips, 5); assert.ok(1 / RU.EVERY < 2); });
test('a follower only moves when nobody looks, and stays in its room', () => { const f = { x: 0, z: 0, yaw: 0 }, me = { x: 6, z: 0 }; assert.equal(RU.creep(f, me, true, 1), 6); assert.equal(f.x, 0); RU.creep(f, me, false, 1, 1.5); assert.ok(Math.abs(f.x - 1.5) < 1e-9); for (let i = 0; i < 100; i++) RU.creep(f, me, false, 0.1, 1.5, { x0: -5, x1: 5, z0: -5, z1: 5 }); assert.ok(f.x <= 4.5); assert.ok(RU.seen({ x: 0, z: 0, yaw: 0 }, 0, 5) && !RU.seen({ x: 0, z: 0, yaw: 0 }, 0, -5)); });
test('which room you are in, and what you see from it', () => { for (const [n, r] of Object.entries(ROOMS)) { const q = RU.roomAt((r.x0 + r.x1) / 2, r.y0 + 0.1, (r.z0 + r.z1) / 2); assert.equal(RU.ZONE(q || ''), RU.ZONE(n), n); } assert.equal(RU.roomAt(0, 0, 20), null); const shut = RU.inSight('hall', () => 0, () => true); assert.deepEqual([...shut], ['hall']); const all = RU.inSight('hall', () => 1, () => true, new Set(), 9); for (const z of RU.ZONES) assert.ok(all.has(z), z); });
test('the candles: warm rooms, and what is kept is always whole', () => { assert.equal(RU.warmth('library', ['library']), 1); assert.equal(RU.warmth('dining', ['library', 'vault']), 0); assert.equal(RU.warmth('dining', CANDLES.map(c => c.id)), 1); for (const bad of [null, 5, 'x', { lit: 'no', soft: 'maybe', done: -4 }, { lit: ['library', 'oven'] }]) { const s = RU.tidy(bad); assert.ok(s.soft === null && Array.isArray(s.lit) && s.lit.every(i => CANDLES.some(c => c.id === i)) && s.done >= 0); } assert.equal(RU.GUESTS.length, SEATS.length - 1); });
test('ten hidden cats and two chests stand where you can come', () => { assert.equal(C.cats.length, 10); assert.equal(C.treasures.length, 2); const roof = C.solids.filter(s => s.name === 'roof'); assert.equal(roof.length, 2);
  for (const q of [...C.cats, ...C.treasures]) { const f = floorAt(C, q.x, q.z, q.y + 0.2); assert.ok(Math.abs(f - q.y) < 0.35, `${q.id} hangs or sinks: ${f} ${q.y}`); if (Math.abs(q.z - GATE.z) < 0.1 || q.id === 't_haunt1') continue; assert.ok(near(q.x, q.z, q.y) < 1.1, `${q.id}: ${near(q.x, q.z, q.y).toFixed(2)} m`); } });

function walkHouse() {
  const C = makeCourse(), p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 });
  const doors = houseDoors(C);
  function stand(x, y, z) {
    Object.assign(p, newRunner('me'), { x, y: floorAt(C, x, z, y + 1), z });
  }
  function walk(n, x = 0, z = 0) {
    for (let i = 0; i < n; i++) {
      W.step({ me: { x, z } });
      for (const d of doors) stepDoor(d, DT, p);
    }
  }
  return { p, doors, stand, walk };
}

test('the pond landing clears the stone lamp and a slamming door never shoves the runner', () => {
  const { p, doors, stand, walk } = walkHouse();
  const library = doors.find(d => d.id === 'library'), bookcase = doors.find(d => d.secret);
  stand(...HERE.pond); walk(30);
  assert.equal(p.ground?.kind, 'land');
  assert(Math.hypot(p.x - POND.x, p.z - POND.z) < POND.r + 2.6);
  stand(library.x - 1.4, library.y, library.z);
  walk(60);
  assert.equal(library.open, 1);
  walk(1);
  assert.equal(library.open, 1);
  stand(library.x, library.y, library.z);
  library.shut = 5;
  walk(30);
  assert(Math.abs(p.x - library.x) < .02);
  walk(36, 1);
  assert(p.x > library.x + 1);
  assert.equal(library.open, 0);
  bookcase.stay = true;
  walk(60);
  assert(bookcase.solid.gone);
  bookcase.stay = false; // play again
  walk(60);
  assert.equal(bookcase.open, 0);
  assert(!bookcase.solid.gone);
});

test('every door admits the runner both ways after the bookcase and hatch are unlocked', () => {
  const { p, doors, stand, walk } = walkHouse();
  const hatch = doors.find(d => d.locked);
  stand(hatch.x, hatch.y, hatch.z + 1.35);
  walk(32, 0, -1);
  assert(hatch.locked && p.z > hatch.z, 'the hatch stays locked from outside');
  for (const d of doors) {
    if (d.secret) d.stay = true;
    for (const side of [1, -1]) for (const offset of [0, -.38, .38]) {
      const x = d.ax === 'x' ? side : 0, z = d.ax === 'z' ? side : 0;
      stand(d.x - x * 1.35 + z * offset, d.y, d.z - z * 1.35 + x * offset);
      walk(32, x, z);
      assert((p.x - d.x) * x + (p.z - d.z) * z > .8, d.id + ' blocked at ' + offset);
    }
  }
});
