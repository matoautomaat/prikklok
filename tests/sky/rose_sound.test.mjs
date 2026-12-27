// The sound of the Hundred-Year Night: the song of the film and its words, the lullaby, the loops and the short sounds.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { END, TOUCH, FULL, SUNG } from '../../web/sky/echo/rose/cues.js';
import { LINES, lineAt, mouth } from '../../web/sky/echo/rose/words.js';
import { at, createFiles } from '../../web/sky/echo/rose/files.js';
import { createSong, PAD, TAIL } from '../../web/sky/echo/rose/song.js';
import { createDay, levels, LONG, PAD as DPAD } from '../../web/sky/echo/rose/day_sound.js';
import { createSounds, AT, TIMES, STROKE, heard } from '../../web/sky/echo/rose/sounds.js';
import { TALES } from '../../web/sky/echo/rules/tales.js';
import { penta } from '../../web/sky/echo/music.js';
const text = f => readFile(new URL('../../' + f, import.meta.url), 'utf8'), wait = () => new Promise(r => setTimeout(r, 0));
test('the words of the song: eight lines in order, a time for every syllable, her mouth only open while she sings', () => {
  assert.equal(LINES.length, 8); let end = 0; const han = s => s.replace(/[，。]/g, '');
  for (const [from, to, zh, py, en, at] of LINES) {
    assert.ok(from >= end && to > from && to <= SUNG, zh); end = to; assert.equal(at.length, han(zh).length, zh); assert.equal(py.replace(/,/g, '').split(' ').length, at.length, py); assert.equal(at[0], from); assert.ok(at.at(-1) < to); assert.ok(at.every((t, i) => !i || t - at[i - 1] > .2), zh);
    assert.match(en, /^[\x20-\x7e]+$/); assert.equal(lineAt((from + to) / 2)[2], zh); let most = 0; for (let t = from; t < to; t += .05) most = Math.max(most, mouth(t)); assert.ok(most > .6, `she opens her mouth: ${zh}`);
  }
  assert.equal(LINES[3][0], FULL); assert.ok(TOUCH < LINES[0][0] && LINES[0][0] - TOUCH < .2); assert.match(LINES[1][2], /回归$/, 'what she sings'); for (const T of [-1, 0, 5, 16.4, 24, 72, 75, 90]) { assert.equal(lineAt(T), null, `${T}`); assert.ok(mouth(T) < .12, `${T}`); }
});
test('words.js is what the script writes from the measured times, and the dance on the lawn has her chorus', async () => {
  const D = JSON.parse(await text('art/sky/music/rose_times.json')); assert.deepEqual(LINES, D.lines); const py = await text('art/sky/rose_sound/theme.py'), [, song] = py.match(/^SONG = \[([\s\S]*?)\]\]\n/m);
  assert.equal(song.split('],').length, 20); assert.match(await text('art/sky/rose_sound/day.py'), /SONG, 24/);
});
test('the tune begins with the lullaby the player rang on her rosebuds, note for note', async () => {
  const tale = Object.values(TALES).find(t => t.id === 'thorn'), step = tale.steps.find(s => s.kind === 'repeat'), notes = step.tune.map(i => penta(step.spots[i].note)), py = await text('art/sky/rose_sound/theme.py');
  assert.deepEqual(JSON.parse(py.match(/LULLABY = (\[.*?\])/)[1]), notes); const first = [...py.match(/^A = (.*)$/m)[1].matchAll(/\(\d, \d, (-?\d+)\)/g)].slice(0, 5).map(m => +m[1]); assert.deepEqual(first, notes);
});
test('the files: as long as the code says, and small', async () => {
  const len = async (n, k) => (await readFile(new URL(at(n)))).length * 8 / k / 1000; assert.ok(Math.abs(await len('song', 112) - (END + PAD + TAIL)) < .2); assert.ok(TAIL < 3);
  for (const [n, k] of [['day', 80], ['birds', 64], ['stream', 56], ['wind', 48], ['bees', 40]]) assert.ok(Math.abs(await len(n, k) - LONG[n] - 2 * DPAD) < .35, n);
  const e = Object.values(AT); assert.ok(await len('quest', 64) >= e.at(-1)[0] + e.at(-1)[1]); for (let i = 1; i < e.length; i++) assert.ok(e[i][0] >= e[i - 1][0] + e[i - 1][1] + .1);
  let sum = 0; for (const n of ['song', 'quest', 'day', 'birds', 'stream', 'wind', 'bees']) sum += (await readFile(new URL(at(n)))).length; assert.ok(sum < 3e6, `${sum}`);
});
// ---- a sound card made of nothing
function rig(o = {}) {
  let t = 100, asked = []; const log = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
  const node = kind => ({ kind, gain: param(), pan: param(), playbackRate: param(), connect() {}, disconnect() {}, start(...a) { this.on = a; log.push(this); }, stop(at) { this.off = at; } });
  const ctx = { state: 'running', currentTime: 0, createBufferSource: () => node('src'), createGain: () => node('gain'), createStereoPanner: () => node('pan') }, tap = { ctx, mus: {}, sfx: {}, music: 1 };
  const K = { audio: { get tap() { return o.none ? null : tap; } } }; class Offline { async decodeAudioData() { if (o.broken) throw new Error('no'); return { duration: 78 }; } }
  return { K, ctx, tap, log, asked, go(d, s = true) { t += d; if (s) ctx.currentTime += d; }, opt: { clock: () => t, Offline, get: async u => { asked.push(u.split('/').at(-1)); if (o.gone) throw new Error('404'); return new ArrayBuffer(8); } } };
}
test('the clock of the film: without a sound card, with one that hangs, and after the file came late', async () => {
  const a = rig({ none: true }), S = createSong(a.K, a.opt); S.play(); let last = 0; for (let i = 0; i < 800; i++) { a.go(.1); assert.ok(S.T >= last); last = S.T; } assert.equal(last, END); assert.equal(S.running, false); S.dispose();
  const b = rig(), Q = createSong(b.K, b.opt); Q.play(); assert.equal(Q.sounding, false); await wait(); b.go(5); assert.ok(Math.abs(Q.T - 5) < .05); assert.equal(Q.sounding, true); assert.ok(Math.abs(b.log.at(-1).on[1] - 5.04 - PAD) < .01, 'it joins where the film is');
  b.go(2, false); assert.ok(Q.T > 6.9, 'a card that hangs does not hold the film'); b.ctx.state = 'suspended'; b.go(1); assert.ok(Q.T > 7.9); assert.equal(Q.sounding, false); b.ctx.state = 'running'; b.go(.1); Q.T; assert.equal(Q.sounding, true); Q.stop(); const T = Q.T; b.go(3); assert.equal(Q.T, T); Q.dispose();
});
test('no file: the film still runs', async () => { const w = console.warn; console.warn = () => {}; try { const a = rig({ gone: true }), S = createSong(a.K, a.opt); assert.equal(await S.load(), false); S.play(); a.go(10); assert.ok(Math.abs(S.T - 10) < .01); a.go(20); S.T; assert.equal(a.asked.length, 1, 'it does not ask again at every picture'); S.dispose(); } finally { console.warn = w; } });
test('the day: nothing is fetched while the land sleeps, water only near the water, bees only near flowers, birds asleep in the evening', async () => {
  const a = rig(), D = createDay(a.K, a.opt); D.update({ awake: 0 }); assert.deepEqual(a.asked, []); D.update({ awake: 1, pond: 80 }); await wait(); D.update({ awake: 1, pond: 80 }); assert.deepEqual(a.asked.sort(), ['birds.mp3', 'day.mp3', 'wind.mp3']); assert.deepEqual(D.playing.sort(), ['birds', 'day', 'wind']);
  D.update({ awake: 1, pond: 3, flowers: 1 }); await wait(); D.update({ awake: 1, pond: 3, flowers: 1 }); assert.equal(D.playing.length, 5); for (const s of a.log) { assert.equal(s.loop, true); assert.equal(s.loopStart, DPAD); }
  a.tap.music = 0; D.update({ awake: 1, pond: 90 }); assert.deepEqual(D.playing.sort(), ['birds', 'wind'], 'music off in the settings: the forest stays'); D.dispose();
  assert.ok(levels({ awake: 1, evening: 1 }).birds < .3 * levels({ awake: 1 }).birds); assert.equal(levels({ awake: 1, music: false }).day, 0); assert.ok(levels({ awake: 1, pond: 2 }).stream > levels({ awake: 1, pond: 12 }).stream);
});
test('the short sounds: heard once the file is there, farther is softer, a held sound goes on until nobody calls', async () => {
  const a = rig(), S = createSounds(a.K, a.opt); assert.equal(S.play('nothing'), false); assert.equal(await S.load(), true); assert.equal(S.play('snap'), true); assert.deepEqual(a.log.at(-1).on.slice(1), AT.snap); assert.ok(heard(20) < heard(2)); assert.equal(heard(0), 1);
  S.hold('spin', .5); S.hold('spin', .8); assert.equal(a.log.filter(s => s.loop).length, 1); a.go(1); await new Promise(r => setTimeout(r, 300)); assert.ok(a.log.find(s => s.loop).off > 0); S.dispose();
});
test('thirteen strokes, the last one lower, and they can be stopped', async () => {
  assert.equal(TIMES.length, 13); assert.equal(TIMES[12], +(12 * STROKE).toFixed(2)); const a = rig(), S = createSounds(a.K, a.opt), r = S.thirteen(); await wait(); await wait(); const big = a.log.filter(s => s.on[1] === AT.tower[0]); assert.equal(big.length, 13); assert.ok(big[12].playbackRate.value < big[11].playbackRate.value); big.forEach((s, i) => assert.ok(Math.abs(s.on[0] - TIMES[i]) < .01)); r.stop(); assert.ok(big.every(s => s.off !== undefined)); S.dispose();
});
test('a file leaves the memory when nobody uses it', async () => { const a = rig(), F = createFiles({ day: 32000 }, { ...a.opt, K: a.K }); await F.load('day'); F.tidy(); assert.ok(F.has('day')); a.go(31); F.tidy(); assert.equal(F.has('day'), false); });
test('every recording has its row, with a free licence', async () => {
  const doc = await text('docs/ROSE-SOUND-SOURCES.md'), py = await text('art/sky/rose_sound/nature.py'); for (const [, f] of py.matchAll(/\('(?:nat|fs)\/([\w]+)\.\w+'/g)) { const row = doc.split('\n').find(l => l.includes(f) && l.startsWith('|')); assert.ok(row, f); assert.match(row, /CC0 1\.0|Public Domain Mark 1\.0/, f); }
});
