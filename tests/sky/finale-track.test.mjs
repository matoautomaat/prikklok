// The recorded sound of a long film (combat/finale_track.js), with a stand-in for the sound of the phone.  node --test tests/sky/finale-track.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrack, clockOf, filmOf, LOUD } from '../../web/sky/combat/finale_track.js';
import { SPELLS, FIRST, LAST, ORDERS } from '../../web/sky/echo/rules/spells.js';
import { createTape, decodeTape } from '../../web/sky/combat/profile_codec.js';
const tick = () => new Promise(r => setTimeout(r, 2));
function phone() {
  const log = [], ctx = { currentTime: 100, decodeAudioData: (b, ok) => { log.push('unpack'); ok({ duration: 20 }); }, createGain: () => ({ gain: { v: 0, setValueAtTime(v) { this.v = v; }, linearRampToValueAtTime(v) { this.v = v; }, setTargetAtTime(v) { this.v = v; } }, connect(to) { this.to = to; }, disconnect() {} }), createBufferSource: () => ({ connect(g) { this.g = g; }, start(at, from) { this.from = from; log.push(this); }, stop() { this.ended = true; } }) };
  const audio = { tap: { ctx, sfx: 'the sounds of the settings', loud: 1 } }, asked = [], R = createTrack(audio, { files: { 'ult/f48.mp3': 'x', 'ult/f57.mp3': 'x', 'ult/f65.mp3': 'x' }, get: async id => { asked.push(id); return new ArrayBuffer(8); } }); return { R, ctx, audio, log, asked, sounds: () => log.filter(q => q.start) };
}
test('chosen: only the file comes, once; unpacked for the fight; it begins where the film is', async () => {
  const { R, log, asked, sounds } = phone(); R.want(48); R.want(48); await tick(); assert.deepEqual(asked, [48]); assert.equal(log.length, 0); assert.equal(R.start(48, 0), false, 'not there yet: the film keeps its own sounds'); assert.equal(R.on, null);
  R.unpack(48); R.unpack(48); await tick(); assert.deepEqual([asked.length, log.length], [1, 1]); assert.ok(R.start(48, 1.5)); assert.equal(sounds()[0].from, 1.5); assert.equal(sounds()[0].g.to, 'the sounds of the settings'); assert.equal(sounds()[0].g.gain.v, LOUD); assert.equal(R.on, 48);
});
test('no file: nothing is asked for and the film sounds as it did', async () => { const { R, asked } = phone(); R.want(8); R.unpack(8); await tick(); assert.equal(asked.length, 0); assert.equal(R.start(8, 0), false); R.follow(1); R.stop(); });
test('a file that does not come is tried again later, without a word', async () => { let n = 0; const R = createTrack({ tap: phone().audio.tap }, { files: { 'ult/f48.mp3': 1 }, get: async () => { if (!n++) throw new Error('no line'); return new ArrayBuffer(1); } }); R.unpack(48); await tick(); assert.equal(R.start(48, 0), false); R.unpack(48); await tick(); assert.ok(R.start(48, 0)); });
test('one clock: it runs on by itself, stops with the menu, goes on where the film is, and is silent at once after skipping', async () => {
  const { R, ctx, audio, sounds } = phone(); R.unpack(48); await tick(); R.start(48, 0); for (let i = 1; i <= 60; i++) { ctx.currentTime += 1 / 30; R.follow(i / 30); } assert.equal(sounds().length, 1, 'never begun again while it is right');
  R.follow(2, true); assert.ok(sounds()[0].ended); ctx.currentTime += 9; R.follow(2, true); assert.equal(sounds().length, 1); R.follow(2.03); assert.equal(sounds()[1].from, 2.03); ctx.currentTime += 3; R.follow(3.03); assert.equal(sounds()[2].from, 3.03, 'the phone stood still for a moment'); assert.ok(sounds()[1].ended);
  const tap = audio.tap; audio.tap = null; R.follow(3.1); assert.ok(sounds()[2].ended, 'the phone may not sound now'); audio.tap = tap; R.follow(3.2); assert.equal(sounds().length, 4); R.stop(); assert.ok(sounds()[3].ended && sounds()[3].g.gain.v === 0); R.follow(4); assert.equal(sounds().length, 4); assert.equal(R.on, null);
});
test('at most two of them lie unpacked', async () => { const { R } = phone(); for (const id of [48, 57, 65]) { R.unpack(id); await tick(); } assert.deepEqual([48, 57, 65].map(id => R.ready(id)), [false, true, true]); });
test('room for the spells 64 and 65: a recording can hold them, the two orders stay orders', () => {
  assert.deepEqual([FIRST, LAST, ...ORDERS], [47, 65, 62, 63]); for (const id of ORDERS) assert.ok(!SPELLS[id]); const added = [64, 65].filter(id => !SPELLS[id]); for (const id of added) SPELLS[id] = { how: 'press' };
  try { const t = createTape(); for (const f of [{ skill: 64 }, { skill: 65, held: 65 }, { skill: 63 }]) t.push(f); assert.deepEqual([...decodeTape(t.encode())].map(f => f.skill), [64, 65, 63]); } finally { for (const id of added) delete SPELLS[id]; }
  if (added.length) assert.throws(() => createTape().push({ skill: added[0] }), 'a number that is no spell yet is refused'); assert.throws(() => createTape().push({ held: 63 })); assert.throws(() => createTape().push({ skill: 66 }));
});
test('where a film runs slower its sound does not: the numbers of the film are those of its cues', async () => {
  for (const [id, dir] of [[48, 'tide-dragon'], [49, 'cold-lines'], [57, 'hound-of-the-deep'], [47, 'sky-hand'], [8, 'meteor-rain']]) { const J = JSON.parse(readFileSync(new URL(`../../docs/spells/${dir}/cues.json`, import.meta.url))), code = readFileSync(new URL(`../../web/sky/combat/finale_${id}.js`, import.meta.url), 'utf8'), slow = JSON.parse(/export default \{ id: \d+, slow: (\[\[.*?\]\]),/.exec(code)[1]);
    for (const c of J.cues) assert.ok(Math.abs(clockOf(c.t, slow) - c.real) < (slow.some(q => c.t > q[0] && c.t < q[1]) ? .2 : .06) /* within a slow moment the list knows only its mean speed */, `${id}: ${c.t} ${clockOf(c.t, slow)} ${c.real}`); assert.ok(Math.abs(clockOf(J.late, slow) - J.lateReal) < .06); }
  assert.equal(clockOf(3), 3);
});
test('a track that begins later than its film waits for its first second, and follows from there', async () => {
  const { R, ctx, sounds } = phone(), at = []; R.unpack(48); await tick(); const make = ctx.createBufferSource; ctx.createBufferSource = () => { const n = make(), s = n.start; n.start = (a, from) => { at.push(a); s.call(n, a, from); }; return n; };
  R.start(48, -.31); assert.ok(Math.abs(at[0] - 100.31) < 1e-9 && sounds()[0].from === 0); for (let i = 1; i <= 60; i++) { ctx.currentTime += 1 / 30; R.follow(i / 30 - .31); } assert.equal(sounds().length, 1); R.follow(1.69, true); R.follow(1.69); assert.equal(sounds()[1].from, 1.69);
});
test('the seven recorded films: each hit is heard within 60 ms of where it is seen (the track\'s own cues beside the moments in the film)', () => {
  // [film, second in the film, second in the track]. The slow parts between are those of the film: S.slow
  const SLOW = { 37: [[8.52, 8.74, .45]], 40: [[8.5, 8.82, .62]], 53: [[7.3, 7.65, .6]], 57: [[4.63, 4.66, .17], [5.99, 6.02, .16], [7.43, 7.46, .16], [8.37, 8.7, .42], [9.08, 9.5, .62], [9.62, 9.65, .16]], 59: [[3.45, 4.05, .8], [8.35, 8.65, .55]] };
  const HITS = [[37, 5.02, 4.792], [37, 8.52, 8.288], [37, 9.75, 9.79], [40, .35, .27], [40, 4.75, 4.662], [40, 6.95, 6.875], [40, 8.5, 8.41], [40, 11.05, 11.14], [53, 6.15, 5.96], [53, 7.55, 7.49], [57, .62, .42], [57, 1.95, 1.708], [57, 4.62, 4.383], [57, 5.98, 5.91], [57, 7.42, 7.48], [57, 9.62, 10.54], [58, 5.95, 5.7], [58, 9.9, 9.64], [59, 4.35, 4.505], [59, 6.4, 6.56], [59, 8.35, 8.51], [59, 9.65, 10.026], [61, 7.8, 7.49], [61, 10.55, 10.24]];
  for (const [id, film, heard] of HITS) { const code = readFileSync(new URL(`../../web/sky/combat/finale_${id}.js`, import.meta.url), 'utf8'), lead = +(/ lead: ([.\d]+),/.exec(code)?.[1] || 0), off = clockOf(film, SLOW[id]) - lead - heard; assert.ok(Math.abs(off) < .06, `${id} at ${film}: ${(off * 1000).toFixed()} ms`); }
});
test('a slow moment lasts as long on a slow phone as on a quick one', () => {
  const slow = [[8.15, 8.24, .16], [9.18, 9.25, .5]]; for (let t = 0; t < 12; t += .013) assert.ok(Math.abs(filmOf(clockOf(t, slow), slow) - t) < 1e-9); assert.equal(filmOf(3), 3);
  for (const fps of [15, 24, 60]) { let t = 0, n = 0; while (t < 9.25) { t = filmOf(clockOf(t, slow) + 1 / fps, slow); n++; } assert.ok(Math.abs(n / fps - clockOf(9.25, slow)) <= 1 / fps + 1e-6); }
});
test('64 and 65 run at one speed: every cue is heard at its second of the film, and the track is there', () => {
  for (const [id, dir, late] of [[64, 'starless-hour', 9.2], [65, 'still-water-altar', 4.5]]) { const at = p => new URL(`../../${p}`, import.meta.url), J = JSON.parse(readFileSync(at(`docs/spells/${dir}/cues.json`))), code = readFileSync(at(`web/sky/combat/finale_${id}.js`), 'utf8');
    assert.ok(!/export default \{ id: \d+, slow:/.test(code)); assert.deepEqual(J.slow, []); assert.equal(J.lateReal, late); for (const c of J.cues) assert.equal(c.real, c.t, c.what); assert.ok(readFileSync(at(`web/sky/assets/ult/f${id}.mp3`)).length > 2e5); }
});
test('a film that still makes itself ready is silent, and its track begins once, with the first picture that moves', async () => {
  const { R, ctx, sounds } = phone(); R.unpack(48); await tick(); assert.ok(R.start(48, 0, true)); assert.equal(R.on, 48); assert.equal(sounds().length, 0); ctx.currentTime += 1.3; R.follow(0, true); assert.equal(sounds().length, 0);
  R.follow(.04); for (let i = 1; i < 30; i++) { ctx.currentTime += 1 / 30; R.follow(.04 + i / 30); } assert.deepEqual(sounds().map(s => s.from), [.04]);
});
