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

test('who runs off an edge comes back on firm ground beside it, never in the air', async () => {
  const { makeCourse } = await import('../../web/sky/places/isles.js'), C = makeCourse({ level: 2 }); let n = 0, worst = 0, deep = 0;
  for (const g of C.solids) if (g.kind === 'land' && g.hx > 5) for (const [bx, bz] of g.blobs) for (const [dx, dz] of WAYS) {
    const x = g.x + bx, z = g.z + bz, y = g.top(x, z) + 0.02; if (g.sd(x, z) > -2 || floorAt(C, x, z, 1e6) > y) continue;
    const p = newRunner('me'), W = createRace({ course: C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; Object.assign(p, { x, z, y }); let off = null;
    for (let i = 0; i < 12 / DT && !p.falls; i++) { W.step({ me: { x: dx, z: dz } }); W.ev.length = 0; if (p.ground) off = [p.x, p.z, p.ground]; }
    if (!p.falls || !p.last || C.lifts.some(l => Math.hypot(p.last.x - l.x, p.last.z - l.z) < l.r * 1.42)) continue; // came against something, onto another land, or a wind takes you up again
    for (let i = 0; i < 1.2 / DT; i++) W.step({ me: { x: 0, z: 0 } });
    const what = `${g.area} ${x.toFixed(0)}, ${z.toFixed(0)} way ${dx.toFixed(1)}, ${dz.toFixed(1)}`; assert.ok(p.ground && p.falls === 1, 'in the air again: ' + what);
    if (off[2].kind === 'land' && p.ground === off[2]) { assert.ok(p.ground.sd(p.x, p.z) < -0.25, `on the brink (${p.ground.sd(p.x, p.z).toFixed(2)}): ` + what); if (p.ground.sd(p.x, p.z) < -0.9) deep++; worst = Math.max(worst, Math.hypot(p.x - off[0], p.z - off[1])); } n++;
  }
  assert.ok(n > 100 && deep > n * 0.9, `${deep} of ${n}`); assert.ok(worst < 4, `${worst.toFixed(1)} m from where you left`);
});

// a bridge at any angle: level, then up. hx, hz are its own half width and length; yaw turns it (s.turns)
function bridge(a, up = 2) {
  const K = createKit({ seed: 3, level: 2 }), fx = Math.sin(a), fz = Math.cos(a), yaw = Math.atan2(-fx, -fz), o = { h: 0.5, yaw, turns: true, walkway: true };
  K.land({ x: -fx * 10, y: 0, z: -fz * 10, blobs: [[0, 0, 10]], h: 6 });
  const b = K.box(fx * 4, 0, fz * 4, 2, 4, o), r = K.ramp(fx * 12, fz * 12, 2, 4, 0, up, o); K.land({ x: fx * 26, y: up, z: fz * 26, blobs: [[0, 0, 10.6]], h: 6 });
  K.checkpoint({ x: -fx * 8, y: 0, z: -fz * 8, hx: 2, hz: 2 }); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -30, wide: 200 });
  const p = newRunner('me'), W = createRace({ course: K.C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; return { C: K.C, W, p, b, r, fx, fz };
}
test('a bridge at an angle: over it and back, as fast as a straight one, off its side, and back on it after a fall', async () => {
  const { inside } = await import('../../web/sky/camera.js'); const times = [];
  for (const a of [0, 0.4, 0.785, 1.2, 1.571, 2.2, 3.142, 4, 5.3]) for (const back of [0, 1]) {
    const { W, p, fx, fz, r } = bridge(a), s = back ? -1 : 1, from = back ? 20 : -4, to = back ? -4 : 20; Object.assign(p, { x: fx * from, z: fz * from, y: back ? 2.005 : 0.005 }); let t = 0;
    while (t < 8 && ((p.x * fx + p.z * fz) - to) * s < 0) { W.step({ me: { x: fx * s, z: fz * s } }); t += DT; assert.ok(p.ground, `loses the ground at angle ${a}`); assert.ok(Math.abs(p.x * fz - p.z * fx) < 0.01); if (p.ground === r) { const u = p.x * fx + p.z * fz; assert.ok(Math.abs(p.y - (u - 8) / 4) < 0.02 || u < 8.01 || u > 15.99, `height ${p.y} at ${u}`); } }
    times.push([back, t]);
  }
  for (const back of [0, 1]) { const l = times.filter(e => e[0] === back).map(e => e[1]); assert.ok(Math.max(...l) - Math.min(...l) < 0.04, l.map(v => v.toFixed(2)).join()); }
  for (const a of [0, 0.6, 2.5, 4.4]) for (const side of [-1, 1]) { // off the side: the edge is where you see it, and you come back in the middle part
    const { C, W, p, fx, fz, b } = bridge(a); Object.assign(p, { x: fx * 4, z: fz * 4, y: 0.02 }); let edge = 0; for (let i = 0; i < 600 && !p.falls; i++) { W.step({ me: { x: fz * side, z: -fx * side } }); if (p.ground) edge = Math.abs(p.x * fz - p.z * fx); }
    assert.ok(edge > 2.2 && edge < 2.5, `edge at ${edge}`); for (let i = 0; i < 90; i++) W.step({}); assert.equal(p.ground, b); assert.ok(Math.abs(p.x * fz - p.z * fx) < 0.85);
    assert.ok(inside(b, fx * 7.8, -0.2, fz * 7.8) && !inside(b, fx * 4 + fz * 2.6, -0.2, fz * 4 - fx * 2.6)); assert.equal(floorAt(C, fx * 7.8, fz * 7.8, 0.1), 0);
  }
});

test('uphill under a rock that hangs over the slope: you stop, you are not thrown out from under it', () => {
  for (const hop of [0, 1]) for (const [dx, dz] of WAYS) {
    const { C } = hill(0.5, dx, dz); C.roam = true; const at = 14, y = C.solids[0].top(dx * at, dz * at), s = C.more({ kind: 'box', x: dx * at, y: y + 4.6, z: dz * at, hx: 3, hz: 3, h: 3.4 }); assert.ok(s);
    const p = newRunner('me'), W = createRace({ course: C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; Object.assign(p, { x: 0, z: 0, y: C.solids[0].top(0, 0) + 0.02 }); let most = 0;
    for (let i = 0; i < 400; i++) { const ox = p.x, oz = p.z; W.step({ me: { x: dx, z: dz, jump: hop > 0 && i % 40 < 12 } }); W.ev.length = 0; most = Math.max(most, Math.hypot(p.x - ox, p.z - oz)); } assert.ok(most < 0.5, `thrown ${most.toFixed(2)} m`);
    const x = p.x, z = p.z; for (let i = 0; i < 60; i++) W.step({ me: { x: -dx, z: -dz } }); assert.ok(Math.hypot(p.x - x, p.z - z) > 3, 'and you can walk back');
  }
});

test('all over the great new land: sprinting, jumping and falling off, never thrown aside, never back in the air', async () => {
  const { makeCourse } = await import('../../web/sky/places/isles.js'), C = makeCourse({ level: 2, south: true, west: true }), g = C.solids.find(s => s.wide); let seed = 5, falls = 0, fast = 0; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 80; k++) {
    let x, z; do { x = g.x0 + R() * (g.x1 - g.x0); z = g.z0 + R() * (g.z1 - g.z0); } while (g.sd(x, z) > -2 || floorAt(C, x, z, 1e6) > g.top(x, z) + 0.05);
    const p = newRunner('me'), W = createRace({ course: C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; Object.assign(p, { x, z, y: g.top(x, z) + 0.02 }); let a = R() * 6.28;
    for (let i = 0; i < 1200; i++) {
      if (i % 240 === 239) a += R() * 2 - 1; const ox = p.x, oz = p.z, f = p.falls, dead = p.dead > 0; W.step({ me: { x: Math.sin(a), z: Math.cos(a), jump: k % 2 > 0 && i % 90 < 12 } }); W.ev.length = 0; fast += p.rush > 0.9;
      if (!dead && p.dead <= 0 && p.falls === f) { const s = Math.hypot(p.x - ox, p.z - oz); assert.ok(s < 0.6, `thrown ${s.toFixed(2)} m at ${ox.toFixed(1)}, ${oz.toFixed(1)}`); }
      if (p.falls > f) { falls++; for (let m = 0; m < 100; m++) W.step({}); W.ev.length = 0; assert.ok(p.ground && p.falls === f + 1, `in the air again at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); a += 2.5; }
    }
  }
  assert.ok(falls > 30 && fast > 5000, `${falls} falls, ${fast} steps of sprint`);
});

// lying still against a wall and then away from it with a jump: this once shot you off at 250 m/s
test('out of a belly slide that came to a stop you never go faster than anybody can', () => {
  for (const rest of [0, 0.001, 0.006, 0.05, 0.5, 6]) for (const [dx, dz] of WAYS) {
    const { p, W } = hill(0, 0, 1); for (let i = 0; i < 10; i++) W.step({ me: { x: 0, z: 0 } }); Object.assign(p, { belly: 0.2, vx: 0, vz: rest }); let most = 0;
    for (let i = 0; i < 60; i++) { W.step({ me: { x: dx, z: dz, jump: i < 10 } }); most = Math.max(most, Math.hypot(p.vx, p.vz)); } assert.ok(most < 11.9, `${most.toFixed(0)} m/s from ${rest}`);
  }
});
