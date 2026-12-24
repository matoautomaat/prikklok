// WOLKENTUIN: everybody jumps, slides, lands and glides their own way (web/sky/moves.js, art/sky/ways.py). Only the picture: the rules of the
// jump are in sim.js and know nobody's name. Here one jump is written down and all five play it. Nothing here needs a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { readOwn, WAYS, wayOf, treadOf } from '../../web/sky/moves.js';
import { first } from '../../web/sky/early.js';

const WHO = ['lan', 'bo', 'xin', 'asami', 'masker'], A = new URL('../../web/sky/assets/', import.meta.url), file = w => new URL(`people/${w}_own.pack`, A), real = globalThis.fetch;
let closed = false; const asked = []; globalThis.fetch = async u => { const s = String(u); asked.push(s); if (closed && s.includes('_own')) return new Response('', { status: 404 }); return s.startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(s.split('?')[0]))) : real(u); };
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const { createPeople } = await import('../../web/sky/people.js'), { loadPack } = await import('../../web/sky/look.js'), { loadMoves } = await import('../../web/sky/moves.js');
const general = await loadMoves(loadPack), own = Object.fromEntries(WHO.map(w => [w, readOwn(new Uint8Array(gunzipSync(fs.readFileSync(file(w)))))]));
const mat = () => { const m = new THREE.MeshBasicMaterial(), c = m.clone.bind(m); m.sk = { u: { skQ: { value: new THREE.Vector4() } } }; m.clone = () => { const q = c(); q.sk = { u: { skQ: { value: new THREE.Vector4() } } }; return q; }; return m; };
const world = () => createPeople(new THREE.Scene(), { toon: mat, tier: 'high', U: { wind: { value: new THREE.Vector3(1, 0, 0.3) } } });
const P = await world(), clothes = async Q => { for (const w of WHO) { const f = Q.make('w_' + w, { who: w, palette: 0, umbrella: 0 }, {}); for (let k = 0; k < 4; k++) { await Promise.all(f.pics.map(p => p.ready)); await new Promise(r => setTimeout(r, 5)); } assert.equal(f.who, w); } };
await clothes(P); for (const w of WHO) await P.own(w);

const turn = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI;
// a jump written down by hand in the shape of a runner: up, over and down in .85 s
const jump = (few = false) => { const l = []; for (let k = 0; k < 90; k++) { const t = k / 60 - 0.5, air = t >= 0 && t < 0.85, r = { x: 0, y: air ? 9 * t - 10.59 * t * t : 0, z: k * 0.12, vx: 0, vy: air ? 9 - 21.18 * t : 0, vz: 7.2, speed: 7.2, yaw: 0, ground: air ? null : true, glide: false, dead: 0 }; l.push(few ? r : { ...r, jumps: air ? 1 : 0, air: air ? t : 0, flip: 0, long: 0, slide: 0, stun: 0 }); } return l; };
let nr = 0; // a new figure every time: somebody who changes clothes keeps the old body until the new one is painted
function play(world, who, frames) { const f = world.make('p' + nr++, { who, palette: 0, umbrella: 0 }, {}), out = []; world.detail(f, false); for (let k = 0; k < 40; k++) world.pose(f, frames[0], 0, 0, 0, 0, 1 / 60, k / 60, {}); frames.forEach((r, k) => { world.pose(f, r, 0, r.y, 0, 0, 1 / 60, 1 + k / 60, {}); out.push(Object.fromEntries(Object.entries(f.bones).map(([n, b]) => [n, b.quaternion.clone()]))); }); return { f, out }; }

test('the files are small: all five together under 150 kB, and yours is asked for with your clothes', () => {
  const all = WHO.reduce((n, w) => n + fs.statSync(file(w)).size, 0); assert.ok(all < 150e3, `${all}`);
  for (const w of WHO) { assert.ok(fs.statSync(file(w)).size < 32e3, w); const l = first({ look: { who: w } }); assert.deepEqual(l.filter(f => f.includes('_own')), [`people/${w}_own.pack`]); }
});
test('an own movement takes the place of a general one that exists, lasts as long, and every pose in it is whole', () => {
  for (const w of WHO) { assert.ok(Object.keys(own[w]).length); for (const [k, c] of Object.entries(own[w])) { const g = general[k]; assert.ok(g, `${w} ${k}`); assert.equal(c.loop, g.loop, `${w} ${k}`); if (!c.loop) assert.ok(Math.abs(c.T - g.T) < 0.002, `${w} ${k}: ${c.T} and ${g.T}`); assert.equal(c.q.length, c.n * 100); assert.ok(c.h.every(Number.isFinite) && c.h.every(x => Math.abs(x) < 1.2), `${w} ${k}`);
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
  assert.equal(f.who, 'xin'); assert.deepEqual(asked.filter(u => u.includes('_own')).map(u => u.split('/').pop().split('?')[0]), ['xin_own.pack']);
});
test('the rules do not know who you are, and the sound and the dust differ only a little', () => {
  const s = fs.readFileSync(new URL('../../web/sky/sim.js', import.meta.url), 'utf8'); assert.ok(!/moves\.js|people\.js|look\.who/.test(s));
  for (const w of WHO) { const x = WAYS[w]; assert.ok(x.pitch > 0.8 && x.pitch < 1.2 && x.loud > 0.8 && x.loud < 1.2 && x.dust > 0.6 && x.dust < 1.5, w); assert.equal(treadOf({ type: 'jump' }, w).pitch, x.pitch); assert.equal(treadOf({ type: 'coin' }, w).pitch, undefined); } assert.equal(wayOf('nobody').dust, 1);
});
