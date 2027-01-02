// The sound of the arrival films: a file for every land, small enough, and cues that a film can follow.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const at = new URL('../../web/sky/assets/arrival/', import.meta.url), cues = JSON.parse(readFileSync(new URL('cues.json', at)));
test('every land has its piece, at most 150 kB', () => {
  assert.deepEqual(Object.keys(cues).sort(), ['bellwater', 'castle', 'demon', 'demon_short', 'fair', 'haunt', 'isles', 'park', 'peak', 'skerry']); assert.deepEqual(readdirSync(at).filter(f => f.endsWith('.mp3')).sort(), Object.keys(cues).sort().map(k => k + '.mp3'));
  for (const k in cues) assert.ok(readFileSync(new URL(k + '.mp3', at)).length <= 150000, k);
});
test('the cues come one after the other, and the short film is whole before the first boss', () => {
  for (const [k, q] of Object.entries(cues)) { if (q.film) continue; const l = [0, q.title, ...q.pieces, q.home, q.short, ...[...Object.values(q.bosses), ...(q.pieces2 || [])].sort((a, b) => a - b), q.home2, q.long]; for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] >= .4, `${k} ${l[i]}`); assert.ok(q.short >= 4 && q.short <= 5 && q.long >= 12 && q.long <= 16, k); }
});
test('every boss of a land has its breath', async () => {
  const { COURTS } = await import('../../web/sky/echo/rules/keep_places.js'), { GIANTS } = await import('../../web/sky/echo/rules/giants.js'), { WILD_GIANTS } = await import('../../web/sky/echo/rules/giants.js'), { GUARDS } = await import('../../web/sky/echo/rules/guards.js'), has = (k, l) => assert.deepEqual(Object.keys(cues[k].bosses).sort(), l.sort(), k);
  const wild = land => WILD_GIANTS.filter(g => g.land === land).map(g => g.id), guard = land => GUARDS.filter(g => (g.land || g.place) === land).map(g => g.id);
  assert.deepEqual(cues.demon.film.map(f => f[0]).filter(n => COURTS.some(c => c.id === n)).sort(), COURTS.map(c => c.id).sort()); has('peak', [...GIANTS.map(g => g.id), ...wild('peak')]); for (const k of ['bellwater', 'skerry']) has(k, wild(k)); for (const k of ['castle', 'haunt', 'fair', 'park']) has(k, guard(k));
});
test('the sound of a film is mixed to the cuts that the film has now (else: run art/sky/arrival_sound/demon.py)', async () => {
  const { LANDS } = await import('../../web/sky/echo/arrival_shots.js'); let n = 0;
  for (const D of Object.values(LANDS)) if (D.sound) [D.first, D.later].forEach((l, i) => { const q = cues[D.sound[i]]; let t = 0; assert.equal(q.film.length, l.length); l.forEach((s, k) => { assert.ok(Math.abs(q.film[k][1] - t) < .002, `${D.sound[i]} shot ${k}`); if (s.boss) assert.equal(q.film[k][0], s.boss); t += s.s; }); assert.ok(Math.abs(q.end - t) < .002); n++; });
  assert.ok(n >= 2);
});
test('the track of a film: another shelf, it waits for the first picture, a skip fades it and the end lets it ring', async () => {
  const { createTrack } = await import('../../web/sky/combat/finale_track.js'), log = [], param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(v) { log.push(['to', v]); } });
  const ctx = { currentTime: 5, decodeAudioData: (b, ok) => ok({ duration: 17 }), createGain: () => ({ gain: param(), connect() {}, disconnect() {} }), createBufferSource: () => ({ connect() {}, start(t, o) { log.push(['start', o]); }, stop() { log.push(['stop']); } }) }, asked = [];
  const R = createTrack({ tap: { ctx, sfx: {} } }, { files: { 'arrival/x.mp3': 'a' }, name: id => `arrival/${id}.mp3`, get: async id => { asked.push(id); return new ArrayBuffer(8); } }), open = async () => { R.unpack('x'); for (let i = 0; i < 9; i++) await null; await new Promise(ok => setTimeout(ok)); };
  assert.ok(!R.start('x', 0, true), 'not there yet: the small sounds'); await open(); assert.ok(R.start('x', 0, true)); R.follow(0, true); assert.deepEqual(log, []); R.follow(0); assert.deepEqual(log, [['start', 0]]);
  R.end(); assert.equal(R.on, null); assert.equal(log.length, 1, 'it rings on'); await open(); assert.ok(R.start('x', 0)); R.stop(); assert.deepEqual(log.slice(2), [['to', 0], ['stop']]); assert.equal(asked.length, 1);
});
