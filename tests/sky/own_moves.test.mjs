// WOLKENTUIN: everybody jumps, slides, lands and glides their own way (web/sky/moves.js, art/sky/ways.py). Only the picture: the rules of the
// jump are in sim.js and know nobody's name. Here one jump is written down and all five play it. Nothing here needs a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { hasOwn, readOwn, WAYS, wayOf, treadOf, BONES, SHAFT } from '../../web/sky/moves.js';
import { first } from '../../web/sky/early.js';

const WHO = ['lan', 'bo', 'xin', 'asami', 'masker'], OWN = WHO.filter(w => w !== 'xin'), A = new URL('../../web/sky/assets/', import.meta.url), file = w => new URL(`people/${w}_own.pack`, A), real = globalThis.fetch;
let closed = false; const asked = []; globalThis.fetch = async u => { const s = String(u); asked.push(s); if (closed && s.includes('_own')) return new Response('', { status: 404 }); return s.startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(s.split('?')[0]))) : real(u); };
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const { createPeople } = await import('../../web/sky/people.js'), { loadPack } = await import('../../web/sky/look.js'), { loadMoves } = await import('../../web/sky/moves.js');
const general = await loadMoves(loadPack), own = Object.fromEntries(OWN.map(w => [w, readOwn(new Uint8Array(gunzipSync(fs.readFileSync(file(w)))))]));
const mat = () => { const m = new THREE.MeshBasicMaterial(), c = m.clone.bind(m); m.sk = { u: { skQ: { value: new THREE.Vector4() } } }; m.clone = () => { const q = c(); q.sk = { u: { skQ: { value: new THREE.Vector4() } } }; return q; }; return m; };
const world = () => createPeople(new THREE.Scene(), { toon: mat, tier: 'high', U: { wind: { value: new THREE.Vector3(1, 0, 0.3) } } });
const P = await world(), clothes = async Q => { for (const w of WHO) { const f = Q.make('w_' + w, { who: w, palette: 0, umbrella: 0 }, {}); for (let k = 0; k < 4; k++) { await Promise.all(f.pics.map(p => p.ready)); await new Promise(r => setTimeout(r, 5)); } assert.equal(f.who, w); } };
await clothes(P); for (const w of WHO) await P.own(w);

const turn = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI;
// a jump written down by hand in the shape of a runner: up, over and down in .85 s
const jump = (few = false) => { const l = []; for (let k = 0; k < 90; k++) { const t = k / 60 - 0.5, air = t >= 0 && t < 0.85, r = { x: 0, y: air ? 9 * t - 10.59 * t * t : 0, z: k * 0.12, vx: 0, vy: air ? 9 - 21.18 * t : 0, vz: 7.2, speed: 7.2, yaw: 0, ground: air ? null : true, glide: false, dead: 0 }; l.push(few ? r : { ...r, jumps: air ? 1 : 0, air: air ? t : 0, flip: 0, long: 0, slide: 0, stun: 0 }); } return l; };
let nr = 0; // a new figure every time: somebody who changes clothes keeps the old body until the new one is painted
function play(world, who, frames) { const f = world.make('p' + nr++, { who, palette: 0, umbrella: 0 }, {}), out = []; world.detail(f, false); for (let k = 0; k < 40; k++) world.pose(f, frames[0], 0, 0, 0, 0, 1 / 60, k / 60, {}); frames.forEach((r, k) => { world.pose(f, r, 0, r.y, 0, 0, 1 / 60, 1 + k / 60, {}); out.push(Object.fromEntries(Object.entries(f.bones).map(([n, b]) => [n, b.quaternion.clone()]))); }); return { f, out }; }

test('the files are small: all four together under 150 kB, and yours is asked for with your clothes', () => {
  const all = OWN.reduce((n, w) => n + fs.statSync(file(w)).size, 0); assert.ok(all < 150e3, `${all}`);
  for (const w of OWN) { assert.ok(fs.statSync(file(w)).size < 32e3, w); const l = first({ look: { who: w } }); assert.deepEqual(l.filter(f => f.includes('_own')), [`people/${w}_own.pack`]); }
});
test('an own movement takes the place of a general one that exists, lasts as long, and every pose in it is whole', () => {
  for (const w of OWN) { assert.ok(Object.keys(own[w]).length); for (const [k, c] of Object.entries(own[w])) { const g = general[k]; assert.ok(g, `${w} ${k}`); assert.equal(c.loop, g.loop, `${w} ${k}`); if (!c.loop) assert.ok(Math.abs(c.T - g.T) < 0.002, `${w} ${k}: ${c.T} and ${g.T}`); assert.equal(c.q.length, c.n * 100); assert.ok(c.h.every(Number.isFinite) && c.h.every(x => Math.abs(x) < 1.2), `${w} ${k}`);
    for (let i = 0; i < c.q.length; i += 4) assert.ok(Math.abs(Math.hypot(c.q[i], c.q[i + 1], c.q[i + 2], c.q[i + 3]) - 1) < 0.004, `${w} ${k} ${i}`);
    if (c.loop) for (let i = 0; i < 100; i += 4) { let d = 0; for (let e = 0; e < 4; e++) d += c.q[i + e] * c.q[c.q.length - 100 + i + e]; assert.ok(Math.abs(d) > 0.999, `${w} ${k} goes round without a jerk`); } } }
});
test('the first jump: no two of the five hold themselves the same way', () => {
  const l = jump(), R = Object.fromEntries(WHO.map(w => [w, play(P, w, l).out])), from = 32, to = 78; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) { let s = 0, n = 0; for (let k = from; k < to; k++) for (const j in R[WHO[a]][k]) { const y = R[WHO[b]][k][j]; if (y) { s += turn(R[WHO[a]][k][j], y); n++; } } assert.ok(s / n > 10, `${WHO[a]} and ${WHO[b]}: ${(s / n).toFixed(1)} degrees`); }
});
test('nothing jerks: from running into the jump and back no joint turns further in one picture than it did before', () => {
  const l = jump(); for (const w of WHO) { const q = play(P, w, l).out; let most = 0, at = ''; for (let k = 1; k < q.length; k++) for (const j in q[k]) { const d = turn(q[k][j], q[k - 1][j]); if (d > most && !j.startsWith('x_')) { most = d; at = `${j} ${k}`; } } assert.ok(most < 42, `${w}: ${most.toFixed(0)} degrees, ${at}`); }
});
test('off the other foot the jump is the same in the mirror', () => {
  const l = jump(); for (const w of WHO) { const f = P.make('m' + w, { who: w, palette: 0, umbrella: 0 }, {}), m = f.motion, names = []; for (const r of l.slice(20, 50)) { P.pose(f, r, 0, r.y, 0, 0, 1 / 60, 1, {}); names.push(m.name); } assert.ok(names.some(n => n === 'jump_l' || n === 'jump_r'), `${w}: ${[...new Set(names)]}`); }
});
test('somebody else sees it too: another player comes with less, and jumps the same way', () => {
  for (const w of WHO) { const a = play(P, w, jump()).out[56], b = play(P, w, jump(true)).out[56]; let s = 0, n = 0; for (const j in a) { s += turn(a[j], b[j]); n++; } assert.ok(s / n < 9, `${w}: ${(s / n).toFixed(1)}`); }
});
test('when the file does not come everybody jumps the general way, and when it comes late it flows over', async () => {
  closed = true; const warn = console.warn; console.warn = () => {}; const Q = await world(), l = jump(), before = play(Q, 'bo', l); assert.equal(await Q.own('bo'), null); assert.ok(before.f.motion.name); console.warn = warn; closed = false;
  const f = Q.make('late', { who: 'bo', palette: 0, umbrella: 0 }, {}), pose = k => { Q.pose(f, l[k], 0, l[k].y, 0, 0, 1 / 60, 1 + k / 60, {}); return Object.fromEntries(Object.entries(f.bones).map(([n, b]) => [n, b.quaternion.clone()])); }; for (let k = 0; k < 50; k++) pose(k);
  let was = pose(50); assert.ok(await Q.own('bo')); let most = 0; for (let k = 51; k < 60; k++) { const now = pose(k); for (const j in now) most = Math.max(most, turn(now[j], was[j])); was = now; } assert.ok(most < 20, `${most}`);
});
test('whoever is Xin does not fetch the moves of Lan, who only holds his place while he loads', async () => {
  const Q = await world(); asked.length = 0; const f = Q.make('x', { who: 'xin', palette: 0, umbrella: 0 }, {}); for (let k = 0; k < 4; k++) { await Promise.all(f.pics.map(p => p.ready)); await new Promise(r => setTimeout(r, 5)); }
  assert.equal(f.who, 'xin'); assert.deepEqual(asked.filter(u => u.includes('_own')).map(u => u.split('/').pop().split('?')[0]), []);
});
test('Xin moves the general way in everything, as before his own moves (the owner, 25-12): no file, no other weight', () => {
  assert.ok(!hasOwn('xin') && OWN.every(hasOwn)); assert.equal(WAYS.xin, wayOf('nobody')); assert.ok(!first({ look: { who: 'xin' } }).some(f => f.includes('_own'))); assert.ok(!fs.existsSync(file('xin')));
  const f = P.make('x_plain', { who: 'xin', palette: 0, umbrella: 0 }, {}); assert.ok(f);
});
test('the rules do not know who you are, and the sound and the dust differ only a little', () => {
  const s = fs.readFileSync(new URL('../../web/sky/sim.js', import.meta.url), 'utf8'); assert.ok(!/moves\.js|people\.js|look\.who/.test(s));
  for (const w of WHO) { const x = WAYS[w]; assert.ok(x.pitch > 0.8 && x.pitch < 1.2 && x.loud > 0.8 && x.loud < 1.2 && x.dust > 0.6 && x.dust < 1.5, w); assert.equal(treadOf({ type: 'jump' }, w).pitch, x.pitch); assert.equal(treadOf({ type: 'coin' }, w).pitch, undefined); } assert.equal(wayOf('nobody').dust, 1);
});
// --- the other movements of Bo and De Maskerkoning, straight out of the file
const OFF = {}; await loadPack('assets/moves.pack').then(g => g.scene.traverse(o => { OFF[o.name] = o.position.clone(); }));
const UP = { spine: 'hips', chest: 'spine', shoulder: 'chest', thigh: 'hips', upperarm: 'shoulder_', forearm: 'upperarm_', hand: 'forearm_', shin: 'thigh_', foot: 'shin_', toe: 'foot_' }; // _ : of the same side
function where(c, i, bone) { // where a bone is and how it is turned, in the axes of the body
  const [n, s] = bone.split('_'), up = UP[n], q = new THREE.Quaternion().fromArray(c.q, i * 100 + BONES.indexOf(bone) * 4); if (!up) return { q, x: new THREE.Vector3().fromArray(c.h, i * 3) };
  const p = where(c, i, up.endsWith('_') ? up + s : up); return { q: p.q.clone().multiply(q), x: OFF[bone].clone().applyQuaternion(p.q).add(p.x) };
}
const TWO = ['bo', 'masker'], ALL = ['jump_l', 'rise', 'apex', 'fall', 'fall_fast', 'flip', 'long', 'spring', 'dive', 'belly', 'slide', 'roll', 'land_soft', 'land_hard', 'glide_open', 'glide', 'skid'];
test('Bo and De Maskerkoning have every movement of their own, and no two of those look alike', () => {
  for (const w of TWO) assert.deepEqual(ALL.filter(k => !own[w][k]), [], w);
  const at = (c, f, j) => { const i = Math.round(f * (c.n - 1)) * 100 + j * 4; return new THREE.Quaternion().fromArray(c.q, i).normalize(); }, big = BONES.map((n, i) => [n, i]).filter(([n]) => !/finger|thumb|toe|hand/.test(n)).map(e => e[1]);
  for (const k of ALL) { const l = [...TWO.map(w => [w, own[w][k]]), ['general', general[k]]]; for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { let s = 0, n = 0; for (let f = 0; f <= 10; f++) for (const j of big) { s += turn(at(l[a][1], f / 10, j), at(l[b][1], f / 10, j)); n++; } assert.ok(s / n > 6, `${k}: ${l[a][0]} and ${l[b][0]} ${(s / n).toFixed(1)}`); } }
});
test('their feet stand on the floor and not in it, and under the umbrella the fist is where it always is, with the stick upright', () => {
  for (const w of TWO) {
    for (const k of ['land_soft', 'land_hard', 'skid', 'slide', 'roll']) { const c = own[w][k]; for (let i = 0; i < c.n; i++) { const l = Math.min(...['l', 'r'].flatMap(s => [where(c, i, 'toe_' + s).x.y - 0.02, where(c, i, 'foot_' + s).x.y - 0.03])); assert.ok(l > -0.025, `${w} ${k} ${i}: ${l.toFixed(3)}`); if (k.startsWith('land') || k === 'slide') assert.ok(l < 0.06, `${w} ${k} ${i} hangs above the floor: ${l.toFixed(3)}`); } }
    const c = own[w].glide, g = general.glide; for (let i = 0; i < c.n; i++) { const a = where(c, i, 'hand_r'), b = where(g, 0, 'hand_r'); assert.ok(a.x.distanceTo(b.x) < 0.09, `${w} ${a.x.distanceTo(b.x)}`); const up = new THREE.Vector3(...SHAFT.dir).applyQuaternion(a.q).normalize().y; assert.ok(up > 0.97, `${w} ${i} the stick: ${up.toFixed(3)}`); }
  }
});
test('Asami in her skirt is never upside down, and in the dive her legs stay lower than her back', () => {
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), up = (c, f, bones) => { q.identity(); const r = new THREE.Quaternion(); for (const b of bones) q.multiply(r.fromArray(c.q, f * 100 + b * 4)); return v.set(0, 1, 0).applyQuaternion(q.normalize()).y; };
  for (const [k, c] of Object.entries(own.asami)) for (let f = 0; f < c.n; f++) assert.ok(up(c, f, [0]) > (k === 'belly' ? 0 : k === 'spring' ? 0.3 : 0.4), `${k} ${f}: ${up(c, f, [0]).toFixed(2)}`);
  const c = own.asami.dive; for (let f = 0; f < c.n; f++) for (const th of ['thigh_l', 'thigh_r']) assert.ok(up(c, f, [0, BONES.indexOf(th)]) > 0.35, `leg ${f}`); assert.ok(WAYS.asami.nose < 0.1);
});
test('under the umbrella the fist is where it is for everybody', () => {
  const hand = c => { const chain = ['hips', 'spine', 'chest', 'shoulder_r', 'upperarm_r', 'forearm_r', 'hand_r'], q = new THREE.Quaternion(), r = new THREE.Quaternion(); for (const b of chain) q.multiply(r.fromArray(c.q, BONES.indexOf(b) * 4)); return q.normalize(); };
  for (const w of ['lan', 'asami']) assert.ok(turn(hand(own[w].glide), hand(general.glide)) < 3, `${w}: ${turn(hand(own[w].glide), hand(general.glide))}`);
});
test('out of a slide and straight into a jump: no leg snaps, and the umbrella on the back lies on the ground, not in it', () => {
  const ground = { look: 'grass' }; for (const w of WHO) for (const wait of [2, 4, 6, 9]) {
    const l = []; for (let k = 0; k < 90; k++) { const s = k >= 20 && k < 50, a = k - 50 - wait, air = a >= 0; l.push({ x: 0, y: air ? 9 * a / 60 - 10.6 * (a / 60) ** 2 : 0, z: 0, vx: 0, vy: air ? 9 - 21.2 * a / 60 : 0, vz: 7.2, speed: 7.2, yaw: 0, ground: air ? null : ground, glide: false, dead: 0, jumps: air ? 1 : 0, air: air ? a / 60 : 0, flip: 0, long: 0, slide: s ? (50 - k) / 60 : 0, stun: 0 }); }
    const { out } = play(P, w, l.slice(0, 50 + wait + 20)); let most = 0, at = ''; for (let k = 50 + wait; k < out.length; k++) for (const j of ['thigh_l', 'thigh_r', 'shin_l', 'shin_r']) { const d = turn(out[k][j], out[k - 1][j]); if (d > most) { most = d; at = `${j} ${k}`; } } assert.ok(most < 62, `${w} ${wait}: ${most.toFixed(0)} degrees, ${at}`);
    if (w !== 'masker' && wait === 2) { const g = play(P, w, l.slice(0, 40)).f, low = new THREE.Vector3(0, 0.715, 0).applyQuaternion(g.umb.quaternion).add(g.umb.position).y; assert.ok(low > 0.01, `${w}: the umbrella ${low.toFixed(2)}`); }
  }
});
test('hands at a wall and then a dive or a kick: no arm snaps over to the other side', async () => {
  const { createKit } = await import('../../web/sky/kit.js'), { createRace, newRunner } = await import('../../web/sky/sim.js'), seen = new Set();
  for (let wait = 3; wait <= 21; wait += 3) for (const then of ['dive', 'kick']) { // with the real rules: up to a high wall, a jump along it, and then away
    const K = createKit({ seed: 1, level: 1 }), g = K.box(0, 0, 0, 40, 90, { look: 'start', h: 1 }); K.checkpoint(g, 40); K.box(0, 9, 20, 30, 4, { h: 9 }); const e = K.box(0, 0, -400, 5, 5, {}); K.checkpoint(e);
    const C = K.seal({ finish: { x: 0, y: 0, z: -399 }, sea: () => -40, zones: [{ key: 'a', z1: 200, z0: -500 }] }), me = newRunner('me'), W = createRace({ course: C, runners: [me], countdown: 0 }), l = []; W.online = true; Object.assign(me, { x: 0, y: 0, z: 26, safe: 9, vx: 0, vy: 0, vz: 0, ground: null });
    let up = -1; for (let i = 0; i < 90; i++) { if (up < 0 && me.wallT > 0) up = i; const a = up < 0 ? -1 : i - up, off = i > 14 && i < 30; W.step({ me: { x: 0, z: a >= wait && then === 'dive' ? 1 : -1, jump: off && a < wait || a >= wait + 2 && then === 'kick', slide: a >= wait && then === 'dive' } }); W.ev = []; l.push({ ...me }); if (me.dive) seen.add('dive'); if (me.kick > 0.2) seen.add('kick'); }
    for (const w of WHO) { const { out } = play(P, w, l); let most = 0, at = ''; for (let k = 1; k < out.length; k++) for (const j of ['upperarm_l', 'upperarm_r']) { const d = turn(out[k][j], out[k - 1][j]); if (d > most) { most = d; at = `${j} ${k}`; } } assert.ok(most < 70, `${w} ${then} ${wait}: ${most.toFixed(0)} degrees, ${at}`); }
  }
  assert.equal(seen.size, 2, 'there was a dive and a kick: ' + [...seen]);
});
// friends.js tells the others what it reads in `me`; main.js makes that `me` out of a short list. What is not in the list never arrives (slide and flip were forgotten: a colleague saw you run on)
test('what a colleague has to see of you is really handed on: also the slide and the turn in the air', () => {
  const read = f => fs.readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), keep = /KEEP = \[([^\]]*)\]/.exec(read('main.js'))[1].match(/\w+/g), told = [...read('echo/friends.js').matchAll(/OUT\.(\w+) = !{0,2}me\.(\w+)/g)].map(m => m[2]).filter(k => !/^v[xyz]$/.test(k));
  assert.ok(told.includes('slide') && told.includes('flip')); assert.deepEqual(told.filter(k => !keep.includes(k)), []);
});

test('with somebody in your arms you never go head over heels: a second jump is a jump, no dive, no belly, no roll', () => {
  const body = Object.assign(() => {}, { arms: true }), v = new THREE.Vector3(), q = new THREE.Quaternion(), l = []; for (let k = 0; k < 130; k++) { const t = k / 60 - 0.3, air = t >= 0 && t < 1.2; l.push({ x: 0, y: air ? 1.5 : 0, z: k * 0.12, vx: 0, vy: t < 0.4 ? 8 - 20 * t : 7 - 16 * (t - 0.4), vz: 7.2, speed: 7.2, yaw: 0, ground: air ? null : true, air: air ? t : 0, jumps: t < 0 ? 0 : t < 0.4 ? 1 : 2, flip: air && t >= 0.4 ? Math.max(0, 0.9 - t) : 0, dive: t > 1 && air ? 1 : 0, belly: t >= 1.2 && t < 1.4 ? 0.2 : 0, roll: t >= 1.4 && t < 1.6 ? 0.2 : 0, slide: 0, glide: false, dead: 0 }); }
  for (const w of WHO) for (const X of [{}, { body }]) { const f = P.make('arms' + nr++, { who: w, palette: 0, umbrella: 0 }, {}), kinds = new Set(); P.detail(f, false); let low = 1; for (let k = 0; k < l.length; k++) { P.pose(f, l[k], 0, l[k].y, 0, 0, 1 / 60, 1 + k / 60, X); f.root.updateMatrixWorld(true); kinds.add(f.motion.kind); low = Math.min(low, v.set(0, 1, 0).applyQuaternion(f.bones.chest.getWorldQuaternion(q)).y); }
    const wild = ['flip', 'dive', 'belly', 'roll'].filter(k => kinds.has(k)); if (X.body) { assert.deepEqual(wild, [], w); assert.ok(low > 0.3, `${w} stays upright: ${low.toFixed(2)}`); assert.ok(kinds.has('jump_l') && kinds.has('jump_r'), 'the second jump is seen: ' + [...kinds]); } else { assert.deepEqual(wild, ['flip', 'dive', 'belly', 'roll'], w); if (w === 'xin') assert.ok(low < -0.3, `without: ${low}`); } }
});
test('who carries tells it, you and your friends alike', async () => { const { createHold } = await import('../../web/sky/echo/carry_pose.js'); assert.equal(createHold().body.arms, true); });
