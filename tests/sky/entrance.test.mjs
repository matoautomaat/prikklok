// The entrance of a giant: the stage (combat/entrance.js), the lens (entrance_lens.js), the five of the mountain (entrance_peak.js) and what a friend nearby sees (echo/mates_rise.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { ALL, NAME, TAP, begin, createEntrance, enters, planOf, rising } from '../../web/sky/combat/entrance.js';
import { HONOR, HONOR_SAYS, PEAK, SAYS, rest } from '../../web/sky/combat/entrance_peak.js';
import { NEAR, PATHS, shotsOf } from '../../web/sky/combat/entrance_lens.js';
import { KNOWN } from '../../web/sky/combat/entrance_words.js';
import { CH, compile, sample } from '../../web/sky/echo/beasts/_move.js';
import { RISE, risen } from '../../web/sky/echo/mates_rise.js';
import { clear, createCamera } from '../../web/sky/camera.js';
import { floorAt } from '../../web/sky/sim.js';

const IDS = Object.keys(ALL), FIVE = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle'], pose = (c, t) => { const o = new Float32Array(CH.length); sample(compile(c), t, o); return o; };
const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]) / (Math.abs(v) + Math.abs(b[i]) > 3 ? 20 : .3)));
const HOME = { uninvited: 'haunt', empress: 'peak', ashyoke: 'peak', skerrok: 'skerry', bellhart: 'bellwater', croaker: 'bellwater', plough: 'bellwater' }, lands = {}, land = async id => lands[HOME[id] || 'peak'] ||= (await import(`../../web/sky/places/${HOME[id] || 'peak'}.js`)).makeCourse({ level: 1 });

function body(g, h = 6) {
  const root = new THREE.Group(); root.position.set(g.x, g.y, g.z); root.rotation.y = g.yaw || 0;
  return { root, h, what: 'repose', time: 0, clips: [], body: { form: { acts: {} }, move: { act: new Float32Array(CH.length), carry: new Float32Array(CH.length), blend: 0 } }, start(c, n) { this.what = n; this.time = 0; this.clips.push(c); return this; }, stop() { this.what = ''; return this; }, fade() { return this; }, walk() { return this; }, lookAt() { return this; }, glow() { return this; }, do(n) { this.what = n; return this; }, mood() { return this; }, place(x, y, z, yaw) { root.position.set(x, y, z); root.rotation.y = yaw; } };
}
function stage(C, me, aspect = 844 / 390, settings = {}) {
  const heard = {}, root = { classList: { set: new Set(), add(k) { this.set.add(k); }, remove(k) { this.set.delete(k); } }, addEventListener: (k, f) => { heard[k] = f; }, removeEventListener: k => { delete heard[k]; }, append() {} };
  const camera = new THREE.PerspectiveCamera(50, aspect, .1, 400), cam = createCamera(camera), sounds = [], v = () => new THREE.Vector3(), K = { low: true, p: v(), q: v(), r: v(), bone: (o, B, name) => o.set(B.root.position.x, B.root.position.y + B.h * (name === 'head' ? .85 : .5), B.root.position.z), sound: { play: (...a) => sounds.push(a) }, quake() {}, dust() {}, feather() {} };
  const E = createEntrance({ root, zh: false, C, camera, cam, me, K, settings, doc: null, win: null }); return { E, camera, cam, sounds, root, tap: () => heard.pointerdown?.() };
}
const setup = async id => { const C = await land(id), g = C.guards.find(q => q.id === id), l = Math.hypot(g.stand.x - g.x, g.stand.z - g.z), d = Math.min(6.5, l), x = g.x + (g.stand.x - g.x) / l * d, z = g.z + (g.stand.z - g.z) / l * d; return { C, g: { ...g, at: { x: g.x, y: g.y, z: g.z, yaw: g.yaw } }, me: { x, y: floorAt(C, x, z, Math.max(g.y, g.stand.y) + 1.5), z } }; };

test('twelve giants, each with its own rest, rising, camera path and line in English and Chinese', () => {
  assert.equal(IDS.length, 12); assert.deepEqual(Object.keys(PEAK).sort(), [...FIVE].sort()); assert.ok(!enters('mosso'));
  for (const id of IDS) { assert.ok(PATHS[id], id); for (const l of [SAYS[id], HONOR[id] && HONOR_SAYS[id]]) if (l) { assert.ok(l[0] && !/[\u4e00-\u9fff]/.test(l[0]), id); assert.ok(/[\u4e00-\u9fff]/.test(l[1]), id); } }
  for (const a of IDS) for (const b of IDS) if (a < b) { assert.notDeepEqual(PATHS[a], PATHS[b]); assert.notEqual(SAYS[a]?.[0], SAYS[b]?.[0]); assert.ok(apart([...pose(ALL[a].rest, 1)], [...pose(ALL[b].rest, 1)]) > .3, `${a} and ${b} lie alike`); }
});
test('the five: 4 to 6 seconds, from the pose they rest in to the pose they fight in, without a jump', () => {
  for (const id of FIVE) { const E = PEAK[id]; assert.ok(E.wake.dur >= 4 && E.wake.dur <= 6, id); assert.equal(E.quick.dur, 1.5); assert.ok(0 < E.sees && E.sees < E.up && E.up < E.roar && E.roar < E.end - 1, id); assert.ok(apart([...pose(E.rest, E.rest.loop[0])], [...pose(E.rest, E.rest.loop[1])]) < 1e-3, id); assert.ok(HONOR[id], id);
    assert.ok(apart([...pose(E.rest, E.rest.loop[0])], [...pose(E.wake, 0)]) < .02, `${id}: starts as it lies`); // one that has bowed lies in its bow instead: begin() carries that pose over
    for (const c of [E.wake, E.quick, HONOR[id].wake]) { pose(c, c.dur).forEach((v, i) => assert.ok(Math.abs(v) < 1e-4, `${id}: ${CH[i]} ends at ${v}`)); let was = pose(c, 0); for (let t = 1 / 60; t <= c.dur; t += 1 / 60) { const now = pose(c, t); now.forEach((v, i) => assert.ok(Math.abs(v - was[i]) < (/^(up|fwd|side|y|z|x|sq|glow|lid|open|race)$|^[fh][lr][xyz]$/.test(CH[i]) ? .75 : 24), `${id}: ${CH[i]} jumps at ${t.toFixed(2)}`)); was = now; } }
    for (const l of [...E.does, ...HONOR[id].does]) assert.ok(KNOWN.includes(l[1]) && l[0] >= 0 && l[0] <= E.end, `${id}: ${l}`); }
  const L = body({ x: 0, y: 0, z: 0 }); L.what = ''; L.body.move.act.fill(3); begin(L, HONOR.nian.wake, 'enter'); assert.equal(L.what, 'enter');
  const B = body({ x: 0, y: 0, z: 0 }); assert.ok(rest(B, 'nian')); assert.equal(B.what, 'repose');
});
test('long the first time of a visit, short after that; one that has bowed rises and nods', () => {
  for (const id of IDS) { assert.equal(planOf(id, false, false).kind, 'wake'); const Q = planOf(id, true, false); assert.equal(Q.kind, 'quick'); assert.equal(Q.end, 1.5); assert.ok(Q.roar < Q.end); assert.equal(planOf(id, false, true).kind, HONOR[id] ? 'honor' : 'wake'); assert.equal(planOf(id, true, true).kind, 'quick'); }
});
test('the fight begins once, after the film; a tap ends it, but not the tap that began it', async () => {
  const { C, g, me } = await setup('nian'), S = stage(C, me), B = body(g); let n = 0; const go = () => S.E.start({ g, B, level: 20, end: () => { n++; assert.ok(!S.E.on); } });
  assert.ok(go()); assert.ok(!go(), 'not twice at once'); assert.deepEqual(S.E.told, ['nian', 'wake']); assert.ok(S.root.classList.set.has('rt-film')); let t = 0; while (S.E.on && t < 9) { S.E.frame(1 / 30); t += 1 / 30; if (S.E.on) assert.equal(n, 0); }
  assert.equal(n, 1); assert.ok(Math.abs(t - PEAK.nian.end) < .1, `${t}`); assert.equal(S.sounds.filter(q => q[0] === 'roar').length, 1); assert.ok(!S.root.classList.set.has('rt-film')); assert.equal(S.E.told, null); assert.deepEqual([B.root.position.x, B.root.position.z], [g.x, g.z]);
  go(); assert.equal(S.E.at.kind, 'quick'); S.E.frame(.1); S.tap(); assert.ok(S.E.on, 'too early'); for (let i = 0; i < 5; i++) S.E.frame(.1); S.tap(); assert.ok(!S.E.on); S.tap(); S.E.frame(1); assert.equal(n, 2); assert.ok(TAP <= .5 && NAME < 2.5);
  go(); assert.ok(S.E.stop()); S.E.frame(2); assert.equal(n, 2, 'you left: no fight'); go(); S.E.frame(0); assert.equal(S.E.at.t, 0, 'a pause stands still'); S.E.dispose();
});
for (const id of IDS) test(`${id}: the lens is never in rock or under the floor, and never turns over`, async () => {
  const { C, g, me } = await setup(id); for (const aspect of [844 / 390, 390 / 844]) for (const bowed of HONOR[id] ? [false, true] : [false]) {
    const S = stage(C, me, aspect), B = body(g), P = planOf(id, false, bowed), cuts = shotsOf(id, P).map(s => s.a); S.E.start({ g, B, level: 9, bowed, end() {} }); let first = true;
    for (let t = 0; S.E.on && t < 8; t += 1 / 30) { S.E.frame(1 / 30); if (!S.E.on || t < .4) continue; const e = S.camera.position, f = floorAt(C, e.x, e.z, e.y + 1.2), k = clear(C, me.x, me.y + 1.5, me.z, e.x, e.y, e.z), d = S.camera.getWorldDirection(new THREE.Vector3());
      assert.ok([e.x, e.y, e.z, d.x].every(Number.isFinite)); if (Number.isFinite(f) && f > -1e5) assert.ok(e.y > f + NEAR - .16, `${id} ${aspect > 1 ? 'wide' : 'tall'} ${t.toFixed(1)}: ${(e.y - f).toFixed(2)} above the floor`); assert.ok(k > .5, `${id} ${aspect > 1 ? 'wide' : 'tall'} ${t.toFixed(1)}: rock between you and the lens (${k.toFixed(2)})`); assert.ok(Math.abs(d.y) < .93, `${id}: straight up at ${t.toFixed(1)}`); first = false; }
    assert.ok(!first && cuts.length >= 1); }
});
test('a friend nearby sees the same giant rise, from the second it is at, and only one that sleeps there', () => {
  const B = body({ x: 0, y: 0, z: 0 }), lair = { body: id => (id === 'nian' ? B : null) }, at = { x: 4, z: 5 }, me = { x: 20, y: 0, z: 0 }, says = (s, since = 1, anim = 'wake') => ({ what: RISE + 'nian', anim, since, for: s * 1000 }); let F = {};
  assert.ok(!risen(F, { what: '', anim: '', since: 0, for: 0 }, lair, at, me)); assert.ok(!risen(F, { ...says(1), what: RISE + 'constructor' }, lair, at, me)); assert.ok(!risen(F, says(1), lair, { x: 90, z: 0 }, me), 'too far to be true');
  assert.ok(risen(F, says(1.2), lair, at, me)); assert.equal(B.what, 'enter'); assert.ok(Math.abs(B.time - 1.2) < .01); assert.equal(B.clips.length, 1); for (const t of [1.3, 3, 4, 5]) risen(F, says(t), lair, at, me); assert.equal(B.clips.length, 1, 'once'); risen(F, says(5.55), lair, at, me); assert.equal(B.clips.length, 2, 'it stands until the word of the fight is there'); assert.equal(B.what, 'enter'); assert.ok(B.clips[1].dur < 4, 'and not for ever'); B.what = 'repose'; risen(F, says(9), lair, at, me); risen(F, { what: '', anim: '', since: 2, for: 0 }, lair, at, me); assert.equal(B.clips.length, 2, 'it lies down again');
  F = {}; risen(F, says(1, 5), lair, at, me); risen(F, { what: '', anim: '', since: 6, for: 0 }, lair, at, me); assert.equal(B.clips.length, 4, 'he tapped: it stands at once'); B.what = 'repose'; B.clips.length = 0;
  F = {}; assert.ok(!risen(F, says(60), lair, at, me), 'who joins late does not see it'); assert.equal(B.what, 'repose'); assert.ok(!risen({}, says(1), null, at, me)); assert.ok(!rising(null, 'nian', 'wake', 0));
});
