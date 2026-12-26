// Arc Lightning: contact once, one loop, pulses in between, release once; quiet on a miss, a pause, the end and mute.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createArc, NAMES } from '../../web/sky/combat/view_arc.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { sound } from '../../web/sky/combat/view_sound.js';

const tick = () => new Promise(ok => setTimeout(ok));
function room({ fail = false } = {}) {
  const log = [], going = new Set(), ctx = { currentTime: 1, sampleRate: 48000,
    createGain: () => ({ gain: { value: 1, log: [], setValueAtTime(v) { this.log.push(['set', v]); }, linearRampToValueAtTime(v, t) { this.log.push(['ramp', v, t - ctx.currentTime]); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime(v) { this.log.push(['aim', v]); } }, connect() {} }),
    createOscillator: () => ({ frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() { log.push('made'); }, stop() {} }),
    createBiquadFilter: () => ({ Q: {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => { const s = { playbackRate: { value: 1 }, connect(g) { s.g = g; }, start(t, at) { s.name = s.buffer.name || 'made'; s.at = at; log.push(s.name); if (s.loop) going.add(s); }, stop(t) { s.end = t - ctx.currentTime; going.delete(s); } }; return s; },
    decodeAudioData: async d => { if (fail) throw new Error('no'); const v = new Float32Array(48000 * 1.5); v.fill(.3, 480); return { name: d.name, sampleRate: 48000, getChannelData: () => v }; } };
  const audio = { tap: { ctx, sfx: {}, mus: {}, loud: 1, music: 1 } }, get = async name => ({ name, slice() { return this; } });
  return { log, going, ctx, audio, get };
}
const fight = (o = {}) => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, stats: { skills: [1, 16, 38, 23], ranks: { 1: 3 } },
  enemies: [{ species: 'vonkel', id: 'a', x: 0, y: 0, z: 3, max: 4000 }, ...(o.adds ? [{ species: 'vonkel', id: 'b', x: 2, y: 0, z: 4, max: 4000 }, { species: 'vonkel', id: 'c', x: 3, y: 0, z: 5, max: 4000 }] : [])] }); for (const e of F.enemies) { e.rest = 60; e.stationary = true; } F.hero.charge[1] = 400; return F; };
async function play({ arc, ctx }, F, n, input, still) {
  for (let i = 0; i < n; i++) { F.step(input(i)); ctx.currentTime += 1 / 60; arc.update(F, still?.(i)); for (const e of F.events) arc.cue(e, F.player); await null; }
}
async function setup(o) { const r = room(o); r.arc = createArc(r.audio, { get: r.get, random: () => .5 }); const F = fight(o); r.arc.update(F); await tick(); await tick(); return { r, F }; }
const count = (l, k) => l.filter(x => x === k).length;

test('one tap: one snap, one loop, a pulse for every further tick, one release', async () => {
  const { r, F } = await setup(); assert.ok(r.arc.ready);
  await play(r, F, 170, i => ({ skill: i ? 0 : 1, held: 1 }));
  assert.deepEqual(r.log.slice(0, 2), ['contact', 'loop']); assert.equal(count(r.log, 'contact'), 1); assert.equal(count(r.log, 'loop'), 1);
  assert.equal(count(r.log, 'pulse'), SPELLS[1].beats[2] - 1); assert.equal(count(r.log, 'release'), 1); assert.equal(r.log.at(-1), 'release'); assert.equal(r.going.size, 0);
});

test('cut off early by leaving their reach: snap, a short loop that fades in 10 and out in 55 to 85 ms, a softer release', async () => {
  const { r, F } = await setup(); let loop;
  await play(r, F, 40, i => { loop ||= [...r.going][0]; if (i === 10) F.primary.z = 17; return { skill: i ? 0 : 1 }; });
  assert.deepEqual(r.log, ['contact', 'loop', 'release']);
  const g = loop.g.gain.log; assert.deepEqual(g[0], ['set', 0]); assert.ok(Math.abs(g[1][2] - .01) < 1e-9);
  const out = g.at(-1); assert.equal(out[1], 0); assert.ok(out[2] >= .055 && out[2] <= .085); assert.ok(loop.end >= out[2]);
  assert.ok(Math.abs(loop.loopEnd - loop.loopStart - 1.15) < 1e-9);
});

test('a chain to two more animals sounds like one lightning', async () => {
  const { r, F } = await setup({ adds: true }); const arcs = [];
  await play(r, F, 170, i => { arcs.push(...F.events.filter(e => e.type === 'arc')); return { skill: i ? 0 : 1, held: 1 }; });
  assert.ok(arcs.length >= 12, String(arcs.length));
  assert.equal(count(r.log, 'contact'), 1); assert.equal(count(r.log, 'loop'), 1); assert.equal(count(r.log, 'pulse'), SPELLS[1].beats[2] - 1); assert.equal(count(r.log, 'release'), 1);
});

test('nobody in reach is silent; target gone, victory and defeat stop the loop; a dodge does not', async () => {
  const far = await setup(); far.F.primary.z = 17; await play(far.r, far.F, 40, i => ({ skill: i ? 0 : 1, held: 1 })); assert.deepEqual(far.r.log, []);
  { const { r, F } = await setup(); await play(r, F, 60, i => ({ skill: i ? 0 : 1, dodge: i === 20, move: 1.5 })); assert.equal(r.going.size, 1, 'you dodge and it goes on'); assert.equal(count(r.log, 'contact'), 1); }
  const ends = { away: F => { F.primary.z = 17; }, win: F => { F.primary.hp = 1; }, lose: F => { F.hero.hp = 0; } };
  for (const [k, act] of Object.entries(ends)) {
    const { r, F } = await setup(); await play(r, F, 12, i => ({ skill: i ? 0 : 1, held: 1 })); assert.equal(r.going.size, 1, k);
    act(F); await play(r, F, 20, i => ({ held: 1, dodge: k === 'dodge' && !i, move: 1.5 }));
    assert.equal(r.going.size, 0, k); assert.equal(count(r.log, 'loop'), 1, k); assert.equal(count(r.log, 'release'), 1, k); assert.equal(count(r.log, 'contact'), 1, k);
  }
});

test('a pause is quiet and coming back never gives two loops or a second snap; leaving stops everything', async () => {
  const { r, F } = await setup(); await play(r, F, 12, i => ({ skill: i ? 0 : 1, held: 1 }));
  for (let i = 0; i < 30; i++) r.arc.update(F, true); assert.equal(r.going.size, 0); assert.equal(count(r.log, 'release'), 0);
  r.ctx.currentTime += 5; for (let i = 0; i < 5; i++) r.arc.update(F); assert.equal(r.going.size, 1);
  assert.equal(count(r.log, 'contact'), 1);
  r.arc.update(null); assert.equal(r.going.size, 0); assert.equal(count(r.log, 'release'), 0);
  // sound asleep because the page is hidden
  const b = await setup(); await play(b.r, b.F, 12, i => ({ skill: i ? 0 : 1, held: 1 })); const tap = b.r.audio.tap; b.r.audio.tap = null;
  b.r.arc.update(b.F); assert.equal(b.r.going.size, 0); b.r.audio.tap = tap; b.r.arc.update(b.F); b.r.arc.update(b.F); assert.equal(b.r.going.size, 1);
});

test('mute is silent, a warning makes the loop softer, and without the files the made sound stays', async () => {
  const m = await setup(); m.r.audio.tap.loud = 0; await play(m.r, m.F, 60, i => ({ skill: i ? 0 : 1, held: 1 })); assert.deepEqual(m.r.log, []);
  const { r, F } = await setup(); await play(r, F, 14, i => ({ skill: i ? 0 : 1, held: 1 })); const [loop] = r.going;
  F.warnings.push({}); r.arc.update(F); const low = loop.g.gain.log.at(-1); assert.equal(low[0], 'aim'); F.warnings.length = 0; r.arc.update(F); assert.ok(loop.g.gain.log.at(-1)[1] > low[1] * 1.5);
  const f = await setup({ fail: true }); assert.ok(!f.r.arc.ready); assert.equal(f.r.arc.cue({ type: 'arc', skill: 1, from: f.F.player }, f.F.player), false);
  // the general voice of the fight still says something then
  const q = room(), s = sound(q.audio), p = {}; s.update({ player: p, hero: {}, primary: {}, stats: { skills: [] }, warnings: [] }); q.log.length = 0; s.cue({ type: 'arc', skill: 1, from: p, element: 'lightning' }); assert.ok(q.log.includes('made'));
});

test('the four files are here, small, and mp3', () => {
  let all = 0;
  for (const n of NAMES) { const b = readFileSync(new URL('../../web/sky/assets/arc/' + n + '.mp3', import.meta.url)); all += b.length; assert.equal(b[0], 0xff); assert.equal(b[1] & 0xe0, 0xe0); }
  assert.ok(all < 60000, all + ' bytes');
});
