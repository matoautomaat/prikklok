// WOLKENTUIN, the lands: the keys, the places they lead to, the jetties, the restart that carries you over, the words and the sounds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { LANDS, PLACES, openPlace, placeOf } from '../../web/sky/courses.js';
import { HERD, lawn, turtle, TOP } from '../../web/sky/places/turtle.js';
import { lasting } from '../../web/sky/again.js';
import { texts } from '../../web/sky/texts.js';
import { floorAt } from '../../web/sky/sim.js';
import { advanceFlight, FAN } from '../../web/sky/echo/travel.js';
import { NAMES, bake, createLandSound } from '../../web/sky/echo/lands_sound.js';

const A = p => new URL(`../../web/sky/assets/${p}`, import.meta.url), nap = ms => new Promise(r => setTimeout(r, ms));
const made = new Map(); const land = async k => { if (!made.has(k)) made.set(k, openPlace(placeOf(k)).then(m => ({ m, C: m.makeCourse({ level: 2 }) }))); return made.get(k); };

test('six lands: each key leads to a place, and each has a name in two languages', () => {
  assert.deepEqual(LANDS, ['isles', 'castle', 'haunt', 'fair', 'peak', 'park']); for (const k of LANDS) assert.equal(HERD[k].name.length, 2); for (const k of LANDS.slice(1)) assert.equal(PLACES[placeOf(k)].key, k); assert.equal(new Set(PLACES.map(p => p.key)).size, PLACES.length); assert.equal(placeOf('nowhere'), 0);
});
test('every new land: you stand on something, the boat has a jetty near it, a turtle carries it, and its words are there', async () => {
  for (const k of LANDS.slice(1)) {
    const { C } = await land(k), J = C.jetty, S = C.start; assert.ok(J, k + ' jetty'); assert.ok(C.turtle, k + ' turtle'); assert.ok(C.open && C.areas.length, k); assert.ok(Math.abs(floorAt(C, S.x, S.z, S.y + 0.6) - S.y) < 0.6, `${k}: floor at the start`);
    assert.ok(Math.abs(floorAt(C, J.x - Math.sin(J.yaw), J.z - Math.cos(J.yaw), J.y + 0.8) - J.y) < 0.6, `${k}: floor before the jetty`); const d = Math.hypot(J.x - S.x, J.z - S.z); assert.ok(d < 22, `${k}: jetty ${d.toFixed(0)} m from the start`);
    for (const a of C.areas) assert.equal(C.texts[`area.${a.key}`]?.length, 2, `${k}: word for ${a.key}`); assert.equal(C.live?.length, 2); assert.ok(fs.existsSync(new URL('../../web/sky/' + C.live[0].slice(2), import.meta.url)));
  }
});
test('the oval of the shell is filled by lawn(): nowhere a hole, nowhere over the rim', () => {
  const l = lawn(1); for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; for (const [r, inside] of [[0.93, true], [1.09, false]]) { const x = Math.cos(a) * TOP.hx * r, z = Math.sin(a) * TOP.hz * r, d = Math.min(...l.map(b => Math.hypot(x - b[0], z - b[1]) - b[2])); if (inside) assert.ok(d < 1.6, `hole at ${x.toFixed(0)} ${z.toFixed(0)}: ${d.toFixed(1)}`); else assert.ok(d > -1.6, `over the rim at ${x.toFixed(0)} ${z.toFixed(0)}: ${d.toFixed(1)}`); } }
  const C = {}; turtle(C, { yaw: 1 }); assert.deepEqual(C.turtle, { x: 0, y: 0, z: 0, size: 1, yaw: 1 });
});
test('going somewhere else builds the game again with other opts, and does not count as something that went wrong', async () => {
  const seen = []; let L = null, shut = 0; const start = lasting(async o => { seen.push({ place: o.opts.place, from: o.opts.from, why: o.life.why, tired: o.life.tired }); L = o.life; return { close() { shut++; } }; }), first = { place: 'isles' }, g = await start({ opts: first });
  for (const k of ['castle', 'haunt', 'fair', 'isles', 'castle']) { const old = L; await old.go({ place: k, from: seen.at(-1).place }); await old.go({ place: 'nowhere' }); } // the old game cannot send anybody any more
  assert.deepEqual(seen.map(s => s.place), ['isles', 'castle', 'haunt', 'fair', 'isles', 'castle']); assert.equal(seen[3].from, 'haunt'); assert.ok(seen.every(s => s.why === '' && !s.tired)); assert.equal(shut, 5); assert.equal(first.place, 'isles'); g.close(); assert.equal(shut, 6);
});
test('built again by itself, long after a flight: where you stood, not the flight once more', async () => {
  const seen = []; let L = null; const g = await lasting(async o => { seen.push([o.opts.place, o.opts.from ?? null, o.opts.at ?? null, o.life.why].join()); L = o.life; return { close() {} }; })({ opts: { place: 'isles' } }); await L.go({ place: 'castle', from: 'isles' }); await L.again('lost'); await L.again('fault'); assert.deepEqual(seen, ['isles,,,', 'castle,isles,,', 'castle,,,lost', 'castle,,,fault']); g.close();
});
test('a slow landing can retry with the right jetty and fallback, then resumes normally after arrival', async () => {
  const seen = []; let life, release;
  const g = await lasting(async o => {
    life = o.life;
    seen.push([o.opts.place, o.opts.from, o.opts.back, life.why]);
    if (seen.length === 2) await new Promise(ok => { release = ok; });
    return { close() {}, debug: life.why };
  })({ opts: { place: 'park' } });
  const slow = life.go({ place: 'isles', from: 'park', back: null });
  await life.again('slow');
  assert.deepEqual(seen.at(-1), ['isles', 'park', null, 'slow']);
  release(); await slow;
  assert.equal(g.debug, 'slow', 'the abandoned load cannot take over');
  await life.again('lost');
  assert.deepEqual(seen.at(-1), ['isles', null, null, 'lost']);
  g.close();
});
test('a ferry keeps pace on a slow GPU without large camera steps or overshooting a phase', () => {
  let total = 0, calls = 0;
  const trip = { step(dt) {
    assert.ok(dt > 0 && dt <= 1 / 30);
    total += dt; calls++;
    if (total >= 1.5) trip.step = null;
  } };
  advanceFlight(trip, 0.8);
  assert.ok(Math.abs(total - 0.8) < 1e-8);
  advanceFlight(trip, 0.9);
  assert.ok(total >= 1.5 && total < 1.54);
  assert.equal(trip.step, null);
  const old = calls;
  advanceFlight(trip, 0.6);
  assert.equal(calls, old);
  total = 0;
  advanceFlight({ step: dt => { total += dt; } }, 120);
  assert.ok(Math.abs(total - 1) < 1e-8, 'bound work after a long interruption');
});
test('the words of a land come with it', () => { const nl = texts('nl'), zh = texts('zh'); nl.add({ 'area.test1': ['Proef', '试'] }); nl.add(undefined); assert.equal(nl('area.test1'), 'Proef'); assert.equal(zh('area.test1'), '试'); });
test('the models: every piece is there and a turtle stays light, near and far', () => {
  const b = zlib.gunzipSync(fs.readFileSync(A('turtle.pack'))), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), P = j.nodes[0].extras.pieces, tris = n => P[n].reduce((s, q) => s + q[2] / 3, 0);
  for (const k of LANDS) { assert.ok(tris('lt_far_' + (HERD[k].far || k)) <= 4000, `${k}: ${tris('lt_far_' + (HERD[k].far || k))}`); assert.ok(fs.statSync(A(`lands/${k}.webp`)).size < 25000); } const near = tris('lt_shell') + tris('lt_head') + tris('lt_lid') * 2 + (tris('lt_arm') + tris('lt_paw')) * 4 + tris('lt_tail_a') + tris('lt_tail_b'); assert.ok(near <= 45000, `near ${near}`);
  { const b = zlib.gunzipSync(fs.readFileSync(A('ship.pack'))), P = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).nodes[0].extras.pieces, tri = n => P[n].reduce((s, q) => s + q[2] / 3, 0); for (const n of ['ship', 'ship_sails', 'ship_wing', 'ship_wheel', 'ship_far', 'ship_quay', 'ship_gate', 'ship_post', 'ship_plate']) assert.ok(tri(n) > 50, n); assert.ok(tri('ship') < 18000 && tri('ship_far') < 700); const all = ['ship.pack', 'ship_sail.webp', 'ship_wood.webp', 'captain.pack', 'captain.webp'].reduce((s, f) => s + fs.statSync(A(f)).size, 0); assert.ok(all < 260000, `ship and captain ${all}`); }
  assert.ok(fs.statSync(A('turtle.pack')).size < 450000); for (const f of ['turtle', 'turtle_skin']) { assert.ok(fs.statSync(A(f + '.webp')).size < 300000); assert.ok(fs.existsSync(A(f + '_s.webp'))); }
});
test('the sounds: all of them clean, never too loud, and those that go round have no seam', () => {
  for (const n of NAMES) { const it = bake(n); let r; while (!(r = it.next()).done); const b = r.value; let top = 0, sum = 0; for (const v of b) { assert.ok(Number.isFinite(v), n); top = Math.max(top, Math.abs(v)); sum += v * v; } assert.ok(top <= 0.901 && top > 0.5, `${n} ${top}`); assert.ok(sum / b.length > 1e-4, `${n} is there`); const jump = Math.abs(b[0] - b[b.length - 1]); assert.ok(jump < 0.3, `${n}: a click of ${jump.toFixed(2)}`); }
});
test('the sound of a land without any sound does nothing, and gives the music back when you leave', async () => {
  const calls = [], audio = { tap: null, music: m => calls.push(m) }, s = createLandSound(() => audio, { key: 'haunt', me: { x: 0, y: 0, z: 0 } }); assert.equal(s.play('boo'), false); s.loop('clock', 'clock', { at: [1, 0, 0] }); for (let i = 0; i < 5; i++) { s.update(0.016); await nap(1); } s.song('musicbox'); s.song(null); assert.equal(audio.quiet, true); s.dispose(); s.update(0.016); assert.deepEqual(calls, ['off', 'walk']); assert.equal(audio.quiet, false);
  assert.equal(createLandSound(() => null, { key: 'isles' }).has('horn'), true);
});
test('every sound a land asks for by name is there', () => {
  const dir = new URL('../../web/sky/echo/', import.meta.url); let n = 0; for (const f of fs.readdirSync(dir).filter(f => /^(fair|haunt|castle|travel)\w*\.js$/.test(f))) { const s = fs.readFileSync(new URL(f, dir), 'utf8'); for (const m of s.matchAll(/(?:\bsound(?:\?\.play\?\.)?\('(\w+)'|sound\?\.play\?\.\('(\w+)'|loop\?\.\('[\w.]+', (?:[^,']*\? )?'(\w+)'|song\?\.\((?:[^,']*\? )?'(\w+)')/g)) { const k = m[1] || m[2] || m[3] || 'song_' + m[4]; assert.ok(NAMES.includes(k), `${f}: ${k}`); n++; } } assert.ok(n > 10, 'found ' + n);
});
test('one more land is only data: every turtle in the sky has a spot on the map, a sky and two names; from each land you see all the others once', () => {
  for (const [k, h] of Object.entries(HERD)) { assert.equal(h.at.length, 2); assert.equal(h.veil.length, 4); assert.equal(h.name.length, 2); assert.ok(!h.note || h.note.length === 2, k); }
  const L = Object.values(HERD).map(h => h.at); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1]) > 22, 'spots on the map lie apart');
});
test('you keep your size when the game is built again on another turtle: the shared model is measured out only once', async () => {
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { unpack } = await import('../../web/sky/people.js'), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array([0, 8192, 0, 0, 16384, 0]), 3));
  unpack(g); const y = g.attributes.position.getY(1); assert.ok(Math.abs(y - 2) < 0.01, `${y} m`); unpack(g); assert.equal(g.attributes.position.getY(1), y);
});
test('a far turtle hangs in front of you when you fly to it, or it is put there; two are beside the sail when you look out', () => {
  const all = Object.keys(HERD); for (const L of [LANDS, all]) for (const k of L) { const l = FAN(k, L); assert.equal(new Set(l.map(q => q.key)).size, L.length - 1); assert.ok(!l.some(q => q.key === k)); assert.ok(l.filter(q => Math.abs(q.a) < 0.5).length >= 2, k); }
});
