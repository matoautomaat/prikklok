// WOK WARS: the moves. Everything the hands can do, measured in an empty room,
// so nobody can change how it feels without noticing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit } from '../../web/sky/kit.js';
import { createRace, newRunner, DT, P } from '../../web/sky/sim.js';

function room(build) {
  const K = createKit({ seed: 1, level: 1 }), s = K.box(0, 0, 0, 12, 60, { look: 'start', h: 1 }); K.checkpoint(s, 40); build?.(K);
  const e = K.box(0, 0, -400, 5, 5, {}); K.checkpoint(e); const C = K.seal({ finish: { x: 0, y: 0, z: -399 }, sea: () => -40, zones: [{ key: 'a', z1: 100, z0: -500 }] });
  const me = newRunner('me'), W = createRace({ course: C, runners: [me], countdown: 0 }), ev = []; W.online = true;
  const r = { K, C, me, W, ev, hi: 0,
    run(s, f = () => ({}), stop = () => false) { let n = 0; for (; n < s / DT && !stop(me); n++) { W.step({ me: { x: 0, z: 0, ...f(n * DT, me) } }); r.hi = Math.max(r.hi, me.y); ev.push(...W.ev); W.ev = []; } return n * DT; },
    at(x, y, z) { Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0, stun: 0, safe: 9, dead: 0, ground: null, slideCd: 0 }); r.run(0.05); r.hi = y; } };
  return r;
}
const between = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what}: ${v.toFixed(2)} (${a} to ${b})`);
const flight = plan => { const r = room(), { me } = r; r.at(0, 0, 40); r.run(0.6, () => ({ z: -1 })); const z = me.z; let up = false; const T = r.run(4, (t, p) => { if (!p.ground) up = true; return { z: -1, ...plan(t, p) }; }, p => up && p.ground); return { far: z - me.z, high: r.hi, T, v: -me.vz, r }; };

test('running: quickly up to speed, quickly still, but not in one step', () => {
  const r = room(); r.at(0, 0, 40); let up = 0; r.run(1, (t, p) => { if (!up && -p.vz > P.RUN * 0.95) up = t; return { z: -1 }; }); between(up, 0.08, 0.16, 'up to speed');
  let still = 0; r.run(1, (t, p) => { if (!still && -p.vz < 0.1) still = t; return {}; }); between(still, 0.07, 0.14, 'still');
  between(r.run(1, () => ({ z: 1 }), p => p.vz > 6.6), 0.08, 0.2, 'turned round');
});
test('a jump is as high as you press long', () => {
  const hop = flight(t => ({ jump: t < 0.05 })), full = flight(() => ({ jump: true })); between(hop.high, 0.5, 1, 'hop'); between(full.high, 1.85, 2.2, 'jump'); between(full.far, 5.6, 6.6, 'jump'); assert.ok(hop.far < full.far - 1.8);
});
test('kindness: just after the edge, and a little too early', () => {
  const r = room(), { me } = r; r.at(0, 0, -59); r.run(1, () => ({ z: -1 }), p => !p.ground); r.run(0.1, () => ({ z: -1 })); r.run(0.05, () => ({ z: -1, jump: true })); assert.ok(me.vy > 6, 'after the edge'); assert.equal(me.jumps, 1);
  const q = room(); q.at(0, 0, 40); q.run(0.6, () => ({ z: -1, jump: true })); q.run(1, () => ({ z: -1 }), p => p.y < 0.6 && p.vy < 0); q.me.jumps = 2; const n = q.ev.filter(e => e.type === 'jump').length; q.run(0.3, () => ({ z: -1, jump: true })); assert.equal(q.ev.filter(e => e.type === 'jump').length, n + 1);
});
test('a second jump, a long jump and a dive: each goes further', () => {
  const jump = flight(() => ({ jump: true })), long = flight(t => ({ slide: t < 0.1, jump: t > 0.1 })), dive = flight(t => ({ jump: t < 0.4, slide: t > 0.4 })), all = flight((t, p) => ({ jump: t < 0.35 || (t > 0.45 && p.vy < 9), slide: p.jumps === 2 && p.vy < 0 }));
  between(long.far, 7.6, 9.2, 'long'); assert.ok(long.high < jump.high - 0.3, 'and lower'); between(dive.far, 8.4, 10, 'dive'); between(all.far, 12, 14.5, 'everything'); assert.ok(dive.v > 9.5, 'a dive lands with speed');
});
test('speed stays with who strings the moves together', () => {
  const r = room(), { me } = r; r.at(0, 0, 55); r.run(0.5, () => ({ z: -1 })); const z = me.z; let j = 0; const T = r.run(12, (t, p) => ({ z: -1, jump: !!p.ground && !(j++ % 2), slide: !p.ground && p.vy < 2 && !p.dived }), p => p.z < -50);
  between((z - me.z) / T, 9.8, 11.5, 'dive and spring'); assert.ok(r.ev.some(e => e.type === 'perfect'));
  const q = room(); q.at(0, 0, 55); const t = q.run(20, (t, p) => ({ z: -1, slide: p.slideCd <= 0 && Math.floor(t * 30) % 2 === 0 }), p => p.z < -50); between(105 / t, 7.4, 8.4, 'only pressing slide');
});
test('between two walls you climb, with the stick or without; along one wall you do not', () => {
  for (const gap of [2, 2.5, 3, 3.5, 4]) for (const push of [false, true]) {
    if (gap === 4 && !push) continue; // so far apart you have to help
    const r = room(K => { for (const s of [-1, 1]) K.box(s * (gap / 2 + 0.5), 14, 0, 0.5, 4, { look: 'wall', h: 14 }); }); r.at(gap / 2 - 0.5, 0, 0); let held = 0;
    r.run(8, (t, p) => { const j = p.ground || p.wallT > 0 && p.vy < 3; held = j ? held + 1 : 0; return { x: p.ground ? 1 : !push ? 0 : p.kick > 0 ? Math.sign(p.vx) : -p.wnx, jump: held % 4 === 1 }; }, p => p.y > 12.9); assert.ok(r.hi > 12.5, `${gap} m, stick ${push}: ${r.hi.toFixed(1)}`);
  }
  const r = room(K => K.box(0, 14, 0, 4, 0.5, { look: 'wall', h: 14 })); r.at(0, 0, 2); let held = 0; r.run(8, (t, p) => { const j = p.ground || p.wallT > 0 && p.vy < 1 || p.jumps < 2 && p.vy < 0; held = j ? held + 1 : 0; return { z: -1, jump: held % 4 === 1 }; }); assert.ok(r.hi < 4.2, `one wall: ${r.hi.toFixed(1)}`);
});
test('sinking along a wall is slow', () => {
  const r = room(K => K.box(0, 20, 0, 4, 0.5, { look: 'wall', h: 20 })), { me } = r; r.at(0, 15, 1); r.run(1.5, () => ({ z: -1 })); assert.ok(me.sinking); between(-me.vy, 2.5, P.SINK + 0.2, 'sinks');
});
test('over an edge without losing speed', () => {
  for (const h of [0.4, 1, 1.6, 2.2]) { const r = room(K => K.box(0, h, -10, 4, 6, { look: 'start', h })), { me } = r; let best = 0; for (const d of [1, 1.6, 2.2, 2.8]) { r.at(0, 0, 0); let a = false; r.run(2, (t, p) => { if (p.z < -4 + d) a = true; return { z: -1, jump: a }; }, p => p.ground && p.y > h - 0.01); if (me.y > h - 0.05) best = Math.max(best, -me.vz); } assert.ok(best > 6, `${h} m: ${best}`); }
});
test('a rail carries you, a rope throws you, steam lifts you, the moon is light', () => {
  const a = room(K => K.rail(3, 20, -20, 1, 4)), m = a.me; a.at(3, 1.5, 18); a.run(1.5, () => ({ z: -1 })); assert.ok(m.rail && -m.vz > 10, 'rail'); between(Math.abs(m.x - 3), 0, 0.05, 'in the middle');
  const b = room(K => K.vine(0, 9, 0, 6)), v = b.C.vines[0]; const ang = v.ang(b.W.t); b.at(0, 0, 40); Object.assign(b.me, { x: 0.4, y: 3, z: -Math.sin(ang) * 5 + 0.5, vy: 0, vx: 0, vz: -2, ground: null }); b.run(0.1, () => ({ z: -1 })); assert.equal(b.me.vine, v, 'holds the rope');
  b.run(6, () => ({ z: -1 }), p => p.vz < -5 && p.vy > 1); const z0 = b.me.z; b.run(0.05, () => ({ z: -1, jump: true })); assert.equal(b.me.vine, null); assert.ok(b.me.vy > 6 && b.me.vz < -6, 'thrown'); b.run(3, () => ({ z: -1 }), p => p.ground); assert.ok(z0 - b.me.z > 6.5, `the throw: ${z0 - b.me.z}`);
  const c = room(K => K.lift(0, 0, 2, 0, 8, { v: 9 })); c.at(0, 0.2, 0); c.run(1.5); assert.ok(c.hi > 7.5, `steam ${c.hi}`);
  const e = room(K => K.moonAir(60, -60, 0.4)); e.at(0, 0, 0); e.run(3, t => ({ jump: true })); between(e.hi, 4, 6, 'on the moon');
});
test('a cracked door breaks when you dive or slide into it, not when you walk', () => {
  const make = () => room(K => K.box(0, 3, -4, 3, 0.4, { look: 'door', h: 3, crack: 8 })), a = make(); a.at(0, 0, 0); a.run(1, () => ({ z: -1 })); assert.ok(a.me.z > -3.7);
  const b = make(); b.at(0, 0, 0); b.run(1.2, t => ({ z: -1, slide: t > 0.2 && t < 0.3 })); assert.ok(b.me.z < -4.6); assert.ok(b.ev.some(e => e.type === 'smash'));
});
test('the paper umbrella: keep the button pressed and you float; it folds after a while', () => {
  const r = room(), { me } = r; r.at(0, 30, 50); me.y = 30; me.jumps = 1; let t0 = 0, y0 = 0, z0 = 0; r.run(9, (t, p) => { if (p.glide && !t0) { t0 = t; y0 = p.y; z0 = p.z; } return { z: -1, jump: t > 0.1 }; }, p => t0 && !p.glide);
  assert.ok(t0, 'it opens'); const T = P.GLIDE; between((y0 - me.y) / T, 1.6, 2.4, 'sinks'); between((z0 - me.z) / T, 7.2, 8.4, 'goes'); assert.ok(me.y > 1, 'it folds by itself'); r.run(4, () => ({ z: -1, jump: true }), p => p.ground); assert.equal(me.silk, P.GLIDE);
  const q = flight(() => ({ jump: true })); assert.ok(!q.r.ev.some(e => e.type === 'glide'), 'not from one jump');
});
test('an island has hills: you run up them, slide down them faster, and stand on the drawn ground', () => {
  const r = room(K => K.land({ x: 0, y: 2, z: 0, blobs: [[0, 0, 14], [9, -8, 10]], hills: [[0, 0, 11, 4]], h: 8 })), { me, C } = r, s = C.solids.find(q => q.kind === 'land'); r.at(0, 2.2, 12); r.run(4, () => ({ z: -1 }), p => p.z < 0.2); between(me.y, 5.7, 6.05, 'on the hill'); assert.ok(me.ground === s); assert.ok(Math.abs(me.y - s.top(me.x, me.z)) < 0.02);
  r.run(0.1, () => ({ z: -1, slide: true })); let v = 0; r.run(1.2, () => ({ z: -1, slide: true }), p => (v = Math.max(v, -p.vz), false)); assert.ok(v > 11, `downhill ${v}`);
  r.at(0, 2.2, 40); me.y = 0; r.run(6, () => ({ z: -1 }), p => p.z < 14.6); assert.ok(me.z > 13, 'the side of an island is a wall');
});
