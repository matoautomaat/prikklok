// Hills: you run and jump up them, at every speed, and nothing throws you aside.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit } from '../../web/sky/kit.js';
import { createRace, floorAt, newRunner, DT } from '../../web/sky/sim.js';

// one large field that rises evenly towards (dx, dz)
function hill(slope, dx, dz) {
  const K = createKit({ seed: 3, level: 2 }), g = K.land({ x: 0, y: 0, z: 0, blobs: [[0, 0, 160]], h: 200 });
  g.top = (x, z) => slope * (x * dx + z * dz);
  K.checkpoint({ x: 0, y: 0, z: 0, hx: 3, hz: 3 }); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -300, wide: 400 });
  const p = newRunner('me'), W = createRace({ course: K.C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; p.x = p.z = 0; p.y = 0.02;
  return { C: K.C, g, p, W };
}
const WAYS = [0, 0.7, 1.57, 2.4, 3.14, 3.9, 4.71, 5.5].map(a => [Math.sin(a), Math.cos(a)]);

// jump: how the button is used. Returns how far aside, the largest step of one tick, and how much of the way was made
function climb(slope, v, [dx, dz], jump, seconds = 3) {
  const { g, p, W } = hill(slope, dx, dz); let aside = 0, most = 0, low = 0, up = 0, air = 0, jumps = 0;
  for (let n = 0; n < seconds / DT; n++) {
    if (n > 20) { p.vx = dx * v; p.vz = dz * v; }
    const ox = p.x, oz = p.z; W.step({ me: { x: dx, z: dz, jump: n > 20 && jump(n) } });
    for (const e of W.ev) if (e.type === 'jump') jumps++; W.ev.length = 0;
    aside = Math.max(aside, Math.abs(p.x * dz - p.z * dx)); most = Math.max(most, Math.hypot(p.x - ox, p.z - oz)); low = Math.max(low, g.top(p.x, p.z) - p.y); up = Math.max(up, p.y - g.top(p.x, p.z)); if (!p.ground) air++;
  }
  return { aside, most, low, up, air, jumps, way: (p.x * dx + p.z * dz) / (v * seconds), dead: p.dead > 0 || p.falls > 0 };
}
const HANDS = { run: () => false, tap: n => n % 40 < 3, hold: n => n % 50 < 40, twice: n => n % 60 < 10 || n % 60 > 16 && n % 60 < 24, glide: n => n % 110 < 8 || n % 110 > 14 && n % 110 < 100 };

for (const v of [7, 9.6, 11.5]) test(`up a hill at ${v} m/s: running, jumping, twice and with the umbrella`, () => {
  for (const slope of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) for (const way of WAYS) for (const h in HANDS) {
    const r = climb(slope, v, way, HANDS[h]), what = `${h} slope ${slope} way ${way.map(a => a.toFixed(1))} ${JSON.stringify(r)}`;
    assert.ok(r.aside < 0.5, 'thrown aside: ' + what); assert.ok(r.most < v * DT + 0.05, 'jerk: ' + what); assert.ok(r.low < 0.06, 'in the ground: ' + what);
    assert.ok(r.way > 0.85, 'held up: ' + what); assert.ok(!r.dead, what); if (h === 'run') assert.ok(r.air < 30, 'loses the ground: ' + what); else assert.ok(r.jumps >= 1, 'no jump: ' + what);
  }
});

test('the hills of the isles: from every side to the top with a jump on the way', async () => {
  const { makeCourse } = await import('../../web/sky/places/isles.js'), C = makeCourse({ level: 2 }); let n = 0;
  for (const g of C.solids) if (g.kind === 'land') for (const [hx, hz, r, h] of g.hills) if (h > 0.7) for (const [dx, dz] of WAYS) for (const at of [6, 14, 22, 30]) {
    const cx = g.x + hx, cz = g.z + hz, x = cx - dx * r, z = cz - dz * r; if (g.sd(x, z) > -1 || floorAt(C, x, z, 1e6) > g.top(x, z) + 0.05) continue; // on this land, and nothing stands there
    const p = newRunner('me'), W = createRace({ course: C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; Object.assign(p, { x, z, y: g.top(x, z) + 0.02 });
    for (let i = 0; i < r / 7 / DT + 30; i++) { const ox = p.x, oz = p.z; W.step({ me: { x: dx, z: dz, jump: i >= at && i < at + 4 } }); W.ev.length = 0; const far = Math.hypot(p.x - ox, p.z - oz); assert.ok(far < 0.75, `thrown ${far.toFixed(2)} m at ${ox.toFixed(1)}, ${oz.toFixed(1)}`); }
    n++;
  }
  assert.ok(n > 200, String(n));
});
