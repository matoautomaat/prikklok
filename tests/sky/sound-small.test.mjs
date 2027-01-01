// The recorded sounds of ordinary spells: every one there, small, in time, as loud as the worked-out sound it stands in for, two takes in turn, and never silence when a recording is not there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import small, { SMALL, take } from '../../web/sky/combat/sound_small.js';
import { createSpellSound } from '../../web/sky/combat/sound_spells.js';
import { FILES } from '../../web/sky/files.js';
import one from '../../web/sky/combat/sound_spell_1.js';
import two from '../../web/sky/combat/sound_spell_2.js';
import three from '../../web/sky/combat/sound_spell_3.js';
import four from '../../web/sky/combat/sound_spell_4.js';
const names = Object.values(SMALL).flatMap(s => Object.values(s).flat()), file = n => new URL(`../../web/sky/assets/spell/${n}.mp3`, import.meta.url);

test('every sound of 38, 16, 19, 23 and 42 has a recording, the files are small, and each has a line in the list of sources', () => {
  const make = { 38: one, 16: two, 19: four, 23: three, 42: two }, doc = readFileSync(new URL('../../docs/SPELL-SOUND-SOURCES.md', import.meta.url), 'utf8'); let all = 0;
  for (const id in make) assert.deepEqual(Object.keys(SMALL[id]).sort(), Object.keys(make[id].make[id]).sort(), id); for (const [id, key] of [[9, 'cry'], [39, 'gong,roar'], [45, 'bark'], [51, 'whirl,turn,low,spirit'], [50, 'clang'], [21, 'thump']]) assert.equal(Object.keys(SMALL[id]).join(), key);
  for (const n of names) { const size = statSync(file(n)).size; all += size; assert.ok(size < 14000, n); assert.ok(FILES['spell/' + n + '.mp3'], n + ' is not in the list of files'); assert.ok(doc.includes('`' + n + '`'), n); }
  assert.ok(all < 170000, 'together ' + all); assert.equal(new Set(names).size, names.length); assert.deepEqual(small.ids, []);
});
test('two takes in turn, a hair higher or lower; what is not there is passed over, and nothing there gives the worked-out sound', () => {
  const all = () => true, l = [0, 1, 2, 3].map(() => take(38, 'burst', all).name); assert.equal(new Set(l).size, 2); assert.notEqual(l[0], l[1]); assert.equal(l[0], l[2]);
  for (const q of [0, .5, 1]) { const { rate } = take(23, 'ping', all, () => q); assert.ok(rate >= .96 && rate <= 1.04); } assert.equal(take(16, 'again', n => n === 'r_again_cut_b').name, 'r_again_cut_b'); assert.equal(take(16, 'again', n => n === 'r_again_cut_b').name, 'r_again_cut_b'); assert.equal(take(16, 'again', () => false), null); assert.equal(take(21, 'rush', all), null);
});
test('in the fight: the worked-out sound until the recording is there, then the recording, with the pitch the spell asks for', async () => {
  const log = [], par = () => ({ value: 1, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} }), node = () => ({ gain: par(), pan: par(), threshold: par(), knee: par(), ratio: par(), attack: par(), release: par(), connect() {}, disconnect() {} });
  let open = () => {}; const gate = new Promise(ok => { open = ok; }), ctx = { currentTime: 0, sampleRate: 48000, createGain: node, createStereoPanner: node, createDynamicsCompressor: node, createBiquadFilter: node, createWaveShaper: node, createBuffer: (c, n) => { const d = new Float32Array(n); return { duration: n / 32000, made: true, getChannelData: () => d }; }, decodeAudioData: d => Promise.resolve({ duration: .3, name: d }), createBufferSource() { const s = { playbackRate: par(), connect() {}, start() { log.push([s.buffer.made ? 'made' : s.buffer.name, s.playbackRate.value]); }, stop() {}, addEventListener() {} }; return s; } };
  const S = createSpellSound({ tap: { ctx, loud: node(), sfx: node() } }, { get: u => gate.then(() => ({ slice: () => u.split('/').at(-1) })), records: { want() {} } }), F = { stats: { skills: [16] }, hero: { action: null }, enemies: [], fields: [] };
  for (let i = 0; i < 400; i++) { S.update(F, .016, [], false); if (i % 40 === 0) await new Promise(ok => setTimeout(ok, 5)); } S.S.play(16, 'again', .5, { rate: 1.2 }); assert.deepEqual(log, [['made', 1.2]]);
  open(); await new Promise(ok => setTimeout(ok, 20)); S.S.play(16, 'again', .5, { rate: 1.2 }); assert.match(log[1][0], /^again_cut_[ab]\.mp3$/); assert.ok(log[1][1] > 1.2 * .955 && log[1][1] < 1.2 * 1.045);
});
