// CLOUD GARDEN: the play layer. The camera, the hands, the ghost, medals and words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera, heading, follow1, spring, clear, turn, AHEAD, SHAPE } from '../../web/sky/camera.js';
import { stickOf, RING, FULL, DEAD } from '../../web/sky/input.js';
import { texts, KEYS } from '../../web/sky/texts.js';
import { createProfile, medalTimes, medalOf, nextMedal, clock, snap, pack, unpack, ghostAt, RATE, MOVES } from '../../web/sky/profile.js';
import { makeCourse } from '../../web/sky/places.js';
import { createKit } from '../../web/sky/kit.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { ICONS } from '../../web/sky/icons.js';

const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} is not ${b}`);
const fake = (aspect = 0.55) => { const c = { aspect, fov: 50, updateProjectionMatrix() {}, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, at: {}, lookAt(x, y, z) { this.at = { x, y, z }; } }; return c; };
const man = (o = {}) => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: { look: 'grass' }, ...o });
const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
// a flat field, and one with a wall behind you
function field(more = () => {}) { const K = createKit({ seed: 3, level: 1 }); const a = K.land({ x: 0, y: 0, z: 0, blobs: [[0, 0, 40]], h: 6, ragged: 0 }); K.checkpoint(a, 2, { hx: 4, hz: 4 }); more(K); return K.seal({ finish: { x: 0, y: 0, z: -30 }, sea: () => -20, zones: [] }); }

test('the stick is read from the camera: up is away from you, right stays right', () => {
  const o = {}; heading(AHEAD, 0, -1, o); near(o.x, 0); near(o.z, -1); // looking along the way: up runs along the way
  heading(AHEAD, 1, 0, o); near(o.x, 1); near(o.z, 0);
  heading(AHEAD / 2, 0, -1, o); near(o.x, 1); near(o.z, 0); // looking to +x
  heading(AHEAD / 2, 1, 0, o); near(o.x, 0); near(o.z, 1);
  for (let a = -3; a < 3; a += 0.37) { heading(a, 0.6, -0.8, o); near(Math.hypot(o.x, o.z), 1, 1e-9); const c = { x: Math.sin(a), z: Math.cos(a) }; near(o.x * c.x + o.z * c.z, 0.8, 1e-9); }
});

test('the stick: still in the middle, full before the edge, no jump in between', () => {
  const o = {}; stickOf(DEAD - 1, 0, o); assert.equal(o.x, 0); stickOf(FULL, 0, o); near(o.x, 1); stickOf(0, -RING * 3, o); near(o.z, -1);
  let last = 0; for (let d = 0; d <= RING; d += 0.5) { stickOf(d, 0, o); assert.ok(o.x >= last - 1e-9 && o.x - last < 0.05); last = o.x; }
});

test('a spring never goes past where it wants to be, at 20 and at 120 pictures a second', () => {
  for (const dt of [1 / 20, 1 / 60, 1 / 120]) { const s = spring(0); let last = 0; for (let t = 0; t < 2; t += dt) { follow1(s, 1, 8, dt); assert.ok(s.x >= last - 1e-9 && s.x <= 1 + 1e-9); last = s.x; } near(s.x, 1, 1e-3); }
  const a = spring(0), b = spring(0); for (let i = 0; i < 30; i++) follow1(a, 1, 5, 1 / 60); for (let i = 0; i < 60; i++) follow1(b, 1, 5, 1 / 120); near(a.x, b.x, 1e-9); // the same after half a second
});

test('the camera stands behind you, and stays there while you run', () => {
  for (const aspect of [0.5, 1.8]) {
    const c = fake(aspect), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); assert.ok(c.position.z > 4 && Math.abs(c.position.x) < 1e-6 && c.position.y > 1);
    let far = 0; for (let i = 0; i < 240; i++) { p.vz = -7; p.z += p.vz * DT; k.follow(p, DT, {}); if (i > 90) far = Math.max(far, Math.abs(c.position.z - p.z)); } assert.ok(far < 11, 'does not fall behind: ' + far); near(c.position.x, 0, 1e-6);
  }
});

test('the picture is steady: a jump does not move the camera up and down', () => {
  const c = fake(), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); const y = c.position.y; let lo = y, hi = y; p.vy = 10.3; p.ground = null;
  for (let i = 0; i < 60; i++) { p.vy -= 27 * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; p.ground = { look: 'grass' }; } k.follow(p, DT, {}); lo = Math.min(lo, c.position.y); hi = Math.max(hi, c.position.y); } assert.ok(hi - lo < 0.05, `moved ${hi - lo}`);
});

test('no sudden move, whatever happens: running, turning, a fall, a step up', () => {
  const C = field(), c = fake(), k = createCamera(c), p = man({ x: 0, z: 10 }); k.follow(p, DT, { snap: true, C }); let q = { ...c.position }, most = 0;
  for (let i = 0; i < 1200; i++) { const a = i * 0.013, v = i % 300 < 200 ? 7 : 0; p.vx = Math.sin(a) * v; p.vz = -Math.cos(a * 0.7) * v; p.x += p.vx * DT; p.z += p.vz * DT; if (i % 170 === 60) { p.y += 0.6; } if (i % 170 === 100) p.y -= 0.6; k.follow(p, DT, { C }); const d = Math.hypot(c.position.x - q.x, c.position.y - q.y, c.position.z - q.z); most = Math.max(most, d); q = { ...c.position }; } assert.ok(most < 0.32, `${most} m in one picture`);
});

test('your own turn stays, comes back slowly while you run on, and not when you run back', () => {
  const c = fake(), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); for (let i = 0; i < 20; i++) k.follow(p, DT, { lookX: 14 }); const yaw = k.yaw; assert.ok(Math.abs(turn(yaw - AHEAD)) > 1);
  for (let i = 0; i < 300; i++) k.follow(p, DT, {}); near(k.yaw, yaw, 1e-9, 'standing still'); // nothing by itself
  p.vz = 6; for (let i = 0; i < 300; i++) k.follow(p, DT, {}); near(k.yaw, yaw, 1e-9, 'running back');
  p.vz = -6; for (let i = 0; i < 60; i++) { const w = k.yaw; k.follow(p, DT, {}); assert.ok(Math.abs(turn(k.yaw - w)) / DT < 1.6, 'not too quick'); } for (let i = 0; i < 900; i++) k.follow(p, DT, {}); near(turn(k.yaw - AHEAD), 0, 0.02);
});

test('the camera follows the way by itself: you never have to turn it', () => {
  const C = makeCourse({ level: 2 }), line = C.nodes.filter(n => !n.side), c = fake(), k = createCamera(c), p = man({ x: line[0].x, y: line[0].y, z: line[0].z }), off = []; k.follow(p, DT, { snap: true, C }); let i = 1, last = k.yaw;
  for (let t = 0; t < 7200 && i < line.length; t++) { const q = line[i], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 0.6) { i++; continue; } p.vx = dx / d * 7; p.vz = dz / d * 7; p.x += p.vx * DT; p.z += p.vz * DT; p.y += (q.y - p.y) * Math.min(1, 7 * DT / d); k.follow(p, DT, { C }); assert.ok(Math.abs(turn(k.yaw - last)) / DT < 1.6, 'calm'); last = k.yaw; off.push(Math.abs(turn(Math.atan2(p.vx, p.vz) - k.yaw))); }
  assert.equal(i, line.length); off.sort((a, b) => a - b); assert.ok(off[off.length >> 1] < 0.25 && off[Math.floor(off.length * 0.9)] < 0.55, `behind you: ${off[off.length >> 1]} ${off[Math.floor(off.length * 0.9)]}`);
});

test('who holds the stick up never runs in circles while the camera comes back', () => {
  const c = fake(), k = createCamera(c), p = man(), o = {}; k.follow(p, DT, { snap: true }); for (let i = 0; i < 20; i++) k.follow(p, DT, { lookX: 20 }); let sum = 0, last = null;
  for (let i = 0; i < 1200; i++) { heading(k.yaw, 0, -1, o); p.vx = o.x * 7; p.vz = o.z * 7; p.x += p.vx * DT; p.z += p.vz * DT; k.follow(p, DT, {}); const a = Math.atan2(p.vx, p.vz); if (last != null) sum += turn(a - last); last = a; } assert.ok(Math.abs(sum) < Math.PI, `turned ${sum}`);
});

test('the camera never ends up behind a wall or in the ground', () => {
  const C = field(K => K.box(0, 5, 4, 8, 0.6, { h: 5, look: 'wall' })), c = fake(), k = createCamera(c), p = man({ z: 1 }); k.follow(p, DT, { snap: true, C }); assert.ok(c.position.z < 3.4, 'before the wall: ' + c.position.z);
  assert.equal(clear(C, 0, 1, 2, 0, 1, -8), 1); assert.ok(clear(C, 0, 1, 2, 0, 1, 12) < 0.2);
  for (let i = 0; i < 400; i++) { k.follow(p, DT, { C, lookY: i < 100 ? -6 : i < 200 ? 6 : 0, lookX: 4 }); assert.ok(c.position.y > floorAt(C, c.position.x, c.position.z, 4) + 0.1, 'above the grass'); }
});

test('a hard landing: a small dip, once, and nothing when it is switched off', () => {
  for (const on of [true, false]) { const c = fake(), k = createCamera(c), p = man(); k.shake = on; k.follow(p, DT, { snap: true }); const y = c.position.y; k.kick(24); let d = 0; for (let i = 0; i < 90; i++) { k.follow(p, DT, {}); d = Math.max(d, Math.abs(c.position.y - y)); } if (on) assert.ok(d > 0.01 && d < 0.2, 'dip ' + d); else assert.equal(d, 0); near(c.position.y, y, 1e-3); }
});

test('a lying and a standing screen each have their own view', () => { assert.ok(SHAPE.tall.dist > SHAPE.wide.dist && SHAPE.tall.fov > SHAPE.wide.fov); });

test('every word in Dutch and in Chinese; another language gets Dutch', () => {
  const nl = texts('nl'), zh = texts('zh'), en = texts('en'); assert.equal(nl('name'), 'Wolkentuin'); assert.equal(zh('name'), '云上花园'); assert.equal(en('play'), nl('play')); assert.equal(texts('zh-CN').lang, 'zh');
  for (const k of KEYS) { assert.ok(nl(k) && zh(k), k); if (!/^key\./.test(k)) assert.match(zh(k), /[\u4e00-\u9fff]/, k); assert.deepEqual(nl(k).match(/\{\w+\}/g), zh(k).match(/\{\w+\}/g), k); assert.ok(!/[—–]/.test(nl(k)), k); }
  for (const m of MOVES) assert.ok(nl.has('hint.' + m), m); assert.equal(nl('toMedal', { s: '3,2', m: 'Goud' }), 'Nog 3,2 s tot Goud'); assert.ok(ICONS.includes('jump') && ICONS.includes('glide'));
});

test('medals: gold is the hardest, and the way decides how long it may take', () => {
  const C = makeCourse({ level: 2 }), M = medalTimes(C); assert.ok(M.gold < M.silver && M.silver < M.bronze && M.gold > 10); assert.equal(medalOf(M.gold, M), 'gold'); assert.equal(medalOf(M.gold + 0.01, M), 'silver'); assert.equal(medalOf(M.bronze, M), 'bronze'); assert.equal(medalOf(M.bronze + 1, M), null); assert.equal(medalOf(0, M), null);
  assert.equal(nextMedal(M.gold - 1, M), null); assert.deepEqual(nextMedal(M.silver, M).medal, 'gold'); near(nextMedal(M.bronze + 3.21, M).s, 3.3, 1e-9); assert.deepEqual(medalTimes({ medals: [50, 60, 80] }), { gold: 50, silver: 60, bronze: 80 });
  assert.equal(clock(0), '0:00.0'); assert.equal(clock(74.36), '1:14.3'); assert.equal(clock(74.36, true), '1:14.36'); assert.equal(clock(600), '10:00.0'); assert.equal(clock(-1), '0:00.0');
});

test('the ghost runs exactly where you ran, and fits in the store', () => {
  const C = makeCourse({ level: 2 }), p = newRunner('me'), W = createRace({ seed: 1, level: 2, runners: [p], countdown: 0, course: C }), rec = [], way = []; p.x = C.checkpoints[0].x; p.z = C.checkpoints[0].z; p.y = floorAt(C, p.x, p.z, 5); W.clock = 0;
  for (let i = 0; i < 600; i++) { if (i % (60 / RATE) === 0) rec.push(snap(p)); way.push([p.x, p.y, p.z]); W.step({ me: { x: Math.sin(i / 60), z: -1, jump: i % 90 < 12, slide: i % 200 > 190, use: false } }); W.ev.length = 0; }
  const s = pack(rec), back = unpack(s), o = {}; assert.equal(back.length, rec.length); assert.ok(s.length / rec.length < 28, 'small: ' + s.length / rec.length);
  const off = []; for (let i = 0; i < 590; i++) { ghostAt(back, i / 60, o); if (!o.far) off.push(Math.hypot(o.x - way[i][0], o.y - way[i][1], o.z - way[i][2])); } off.sort((a, b) => a - b); assert.ok(off[off.length >> 1] < 0.05 && off[Math.floor(off.length * 0.95)] < 0.3, 'off by ' + off[Math.floor(off.length * 0.95)]); // only a landing from high up is rounded a little
  ghostAt(back, 999, o); assert.ok(o.over && o.vx === 0); assert.equal(unpack('{'), null); assert.equal(unpack(null), null); assert.equal(unpack(s.replace('"world":', '"world":9')), null); // another garden
});

test('what is saved: only good values, per person, and it works without a store', () => {
  const m = store(), a = createProfile('a', m); assert.equal(a.best, 0); a.setLook({ who: 'bo', palette: 99 }); assert.deepEqual(a.look, { who: 'bo', palette: 5, umbrella: 0 }); a.set({ sfx: 7, quality: 'ultra', shake: false }); assert.equal(a.settings.sfx, 1); assert.equal(a.settings.quality, 'auto'); assert.equal(a.settings.shake, false);
  assert.equal(a.ran(80), true); assert.equal(a.ran(81), false); assert.equal(a.ran(79.5), true); a.found([1, 1, 2], 4); a.found([2], 3); a.learn('jump');
  const b = createProfile('a', m); assert.equal(b.best, 79.5); assert.deepEqual(b.gems, [1, 2]); assert.equal(b.lights, 4); assert.equal(b.knows('jump'), 1); assert.equal(b.look.who, 'bo'); assert.equal(createProfile('b', m).best, 0); assert.ok([...m.m.keys()].every(k => k.startsWith('sky.')));
  m.setItem('sky.save.c', '{"look":7,"best":"x","known":[],"gems":{"a":1}}'); assert.equal(createProfile('c', m).look.who, 'lan'); const none = createProfile('d', { getItem() { throw 1; }, setItem() { throw 1; } }); none.setMode('timed'); assert.equal(none.mode, 'timed'); none.keepGhost([[0, 0, 0, 0, 1], [1, 0, 0, 0, 1]]); assert.equal(none.ghost().length, 2);
});

test('the camera stays calm over the whole way: no jerk, never in the ground, never close', () => {
  const C = makeCourse({ level: 2 });
  for (const aspect of [0.5, 2]) {
    const lens = { aspect, fov: 50, updateProjectionMatrix() {}, lookAt() {}, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } }, cam = createCamera(lens);
    const p = newRunner('b', { bot: { skill: 0.9 } }), W = createRace({ course: C, runners: [p], level: 2, countdown: 0 }), at = [0, 0, 0], v = [0, 0, 0]; p.x = 0; p.z = 2;
    let worst = 0, where = '', near = 99, under = 0, still = 0;
    for (let t = 0; t < 7200 && !p.done; t++) {
      W.step({}); if (W.ev.some(e => e.type === 'respawn')) still = 0; W.ev.length = 0; if (p.dead > 0) { still = 0; continue; }
      cam.follow(p, DT, { C, snap: !still }); const q = lens.position, now = [q.x, q.y, q.z], w = now.map((n, i) => (n - at[i]) / DT);
      if (still > 1) { const a = Math.hypot(...w.map((n, i) => (n - v[i]) / DT)); if (a > worst) { worst = a; where = `z ${p.z.toFixed(1)}`; } }
      near = Math.min(near, Math.hypot(q.x - p.x, q.y - p.y - 1, q.z - p.z)); if (floorAt(C, q.x, q.z, q.y + 0.5) > q.y) under++;
      for (let i = 0; i < 3; i++) { at[i] = now[i]; v[i] = w[i]; } still++;
    }
    assert.ok(p.done, 'the runner gets there'); assert.ok(worst < 200, `jerk of ${worst.toFixed(0)} m/s2 at ${where}`); assert.ok(near > 4, `${near.toFixed(1)} m close`); assert.equal(under, 0);
  }
});
