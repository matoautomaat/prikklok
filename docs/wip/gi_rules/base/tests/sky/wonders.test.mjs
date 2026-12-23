// ECHO ISLES: the wonders without a screen. node --test tests/sky/wonders.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { giantWay, solids, createTune } from '../../web/sky/echo/wonders.js';
import { tuneOf } from '../../web/sky/echo/rules/clock.js';

const file = n => new URL('../../web/sky/assets/' + n, import.meta.url), raw = gunzipSync(readFileSync(file('wonders.pack'))), J = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)).toString()), back = J.scenes[0].extras.back;
const tris = Object.fromEntries(J.meshes.map(m => [m.name, J.accessors[m.primitives[0].indices].count / 3]));

test('the pack: everything is there, and light enough for a phone', () => {
  assert.ok(tris.giant + tris.garden <= 6000, 'near ' + (tris.giant + tris.garden)); assert.ok(tris.giant_far <= 900, 'far ' + tris.giant_far); assert.ok(tris.sleeper <= 2500 && tris.sleeper_far <= 600);
  for (const k of ['singstone', 'bell', 'star']) assert.ok(tris[k] > 10 && tris[k] < 260, k); assert.ok(statSync(file('wonders.pack')).size < 180e3 && statSync(file('wonders.webp')).size < 400e3);
});

test('the giant swims a closed way, always as fast, turns softly and touches no isle', () => {
  const C = makeCourse({}), way = giantWay(C), a = {}, b = {}, lands = C.solids.filter(s => s.kind === 'land' && s.y > -30); assert.ok(way.length > 500 && way.length < 900);
  way.at(0, a); way.at(1440 - 1e-6, b); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.01);
  for (let t = 0; t < 1440; t += 3) { way.at(t, a); way.at(t + 1, b); const v = Math.hypot(b.x - a.x, b.z - a.z); assert.ok(v > 0.25 && v < 0.75, `speed ${v} at ${t}`); let d = b.yaw - a.yaw; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; assert.ok(Math.abs(d) < 0.05, `turn ${d} at ${t}`);
    for (const s of lands) { const e = s.sd(a.x, a.z); if (s.area === 'moon' ? e < 8 : false) assert.ok(a.y > s.y + 16, 'over the hidden isle ' + a.y); else if (Math.abs(a.y - s.y) < 14) assert.ok(e > 9, `${s.area} at ${t}: ${e.toFixed(1)}`); } }
});

test('you land on its back, walk there and ride along; falling off brings you back to firm ground', () => {
  const C = makeCourse({}), K = solids(C, back), p = newRunner('me', {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.clock = 0; W.t = 400; const still = { x: 0, z: 0, jump: false, slide: false, use: false }, o = {}; const step = i => W.step({ me: i });
  p.x = C.start.x; p.y = C.start.y; p.z = C.start.z; for (let i = 0; i < 30; i++) step(still); assert.ok(p.ground, 'on the camp first'); const home = { ...p.last };
  K.way.at(W.t, o); p.x = o.x + 3 * Math.cos(o.yaw); p.z = o.z - 3 * Math.sin(o.yaw); p.y = o.y + 9; p.vy = 0; p.ground = null; for (let i = 0; i < 90; i++) step(still); assert.ok(K.on(p.ground), 'landed on the giant');
  const c = K.body, local = () => { const dx = p.x - c.cx, dz = p.z - c.cz; return [dx * c.c - dz * c.n, dx * c.n + dz * c.c]; }, a = local(); for (let i = 0; i < 60 * 60; i++) step(still); const b = local(), far = Math.hypot(b[0] - a[0], b[1] - a[1]); assert.ok(K.on(p.ground), 'still riding after a minute'); assert.ok(far < 0.3, 'slid ' + far);
  for (let i = 0; i < 45; i++) step({ ...still, z: -1 }); assert.ok(K.on(p.ground), 'still on it'); assert.ok(Math.hypot(local()[0] - b[0], local()[1] - b[1]) > 2, 'you can walk on it');
  assert.ok(Math.hypot(p.last.x - home.x, p.last.z - home.z) < 0.01, 'the place you come back to is on an isle'); p.x += 40; p.y -= 5; p.ground = null; for (let i = 0; i < 60 * 9 && !(p.ground && !K.on(p.ground)); i++) step(still); assert.ok(Math.hypot(p.x - home.x, p.z - home.z) < 3, 'back at the camp');
});

test('others may wrap C.near too: the giant stays findable and nothing goes round in circles', () => {
  const C = makeCourse({}), before = createNav(C), K = solids(C, back), after = createNav(C), thing = () => { const s = { ...C.solids.find(q => q.kind === 'cyl') }; s.x = s.cx = 3; s.z = s.cz = 3; s.r = 0.5; return s; };
  before.solid(thing()); K.keep(); after.solid(thing()); K.keep(); K.keep(); const c = K.body, l = C.near(c.cx, c.cz); assert.equal(l.filter(s => s === c).length, 1); assert.ok(C.near(0, 0).every(s => !s.giant)); assert.ok(floorAt(C, c.cx, c.cz, c.cy + 20) > c.cy - 1);
});

test('a tune: it is sung first, you walk it after; a wrong note only begins again', () => {
  const pads = [0, 1, 2, 3, 4].map(i => ({ x: i * 3, y: 0, z: 0 })), tune = tuneOf('sleeper', 'sleeper', 0), rang = []; let got = null; const T = createTune({ pads, touch: 1, tune: () => tune, ring: i => rang.push(i), done: l => { got = l; } }), me = { x: 0, y: 0, z: 9, ground: true };
  T.sing(); for (let i = 0; i < 200 && T.mode === 'sing'; i++) T.update(0.05, me); assert.deepEqual(rang, tune); assert.equal(T.mode, 'ear');
  const go = v => { me.x = pads[v].x; me.z = 0; me.ground = null; for (let i = 0; i < 6; i++) T.update(0.05, me); me.ground = true; for (let i = 0; i < 12; i++) T.update(0.05, me); me.z = 9; T.update(0.05, me); }; me.x = pads[(tune[0] + 1) % 5].x; me.z = 0; T.update(0.05, me); T.update(0.05, me); me.z = 9; T.update(0.05, me); assert.equal(T.mode, 'ear', 'running across a pad plays nothing'); go((tune[0] + 1) % 5); assert.equal(T.mode, 'sing'); for (let i = 0; i < 200 && T.mode === 'sing'; i++) T.update(0.05, me); for (const v of tune) go(v); assert.deepEqual(got, tune); assert.equal(T.mode, 'rest');
});
