// The spoken voices: every person has every line, every line lies inside its file, and one mouth says one thing at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { createSay } from '../../web/sky/echo/say.js';
import { LINES } from '../../web/sky/echo/say_lines.js';
import { WHO } from '../../web/sky/echo/voices.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';

const great = Object.keys(SPELLS).filter(id => SPELLS[id].class === 'ultimate').map(Number);
test('everybody you can play has a slogan, shouts and a line for every great spell', () => {
  assert.ok(great.length >= 6);
  for (const who in WHO) { for (const k of ['go', 'a1', 'a2', 'a3', 'heavy', 'hurt', 'win', ...great.map(id => 'u' + id)]) assert.ok(LINES[who]?.[k], `${who} ${k}`); }
});
test('the lines follow each other in a small file', () => {
  for (const who in LINES) {
    const f = new URL(`../../web/sky/assets/say/${who}.mp3`, import.meta.url); assert.ok(existsSync(f), who); const size = statSync(f).size; assert.ok(size < 340000, `${who} ${size}`);
    let end = 0; for (const [k, [a, d]] of Object.entries(LINES[who])) { assert.ok(a >= end && d > 0.05 && d < 6, `${who} ${k}`); end = a + d; }
    assert.ok(end < size / (who === 'blade' ? 12000 : 7000) + 0.3, who + ' ends inside the file');
  }
});
function room() {
  const said = [], c = { currentTime: 0, createGain: () => ({ gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {}, disconnect() {} }),
    createBufferSource: () => ({ playbackRate: { value: 1 }, connect() {}, start(t, a, d) { said.push([t, a, d]); }, stop() { said.stops = (said.stops || 0) + 1; } }), decodeAudioData(b, ok) { ok({ b }); return Promise.resolve(); } };
  const tap = { ctx: c, sfx: {}, wet: {}, loud: 1 }, asked = []; const V = createSay(() => ({ tap }), { get: async u => { asked.push(u); return new ArrayBuffer(8); }, R: () => 0 });
  return { V, c, said, asked, tap };
}
const nap = () => new Promise(ok => setTimeout(ok, 5));
test('a great spell cuts off a shout, a shout never cuts off a great spell', async () => {
  const { V, c, said } = room(); V.who('xin'); await nap(); assert.ok(V.ready);
  assert.equal(V.say('blow'), true); assert.equal(V.say(48), true); assert.equal(said.stops, 1); c.currentTime = 1; assert.equal(V.say('blow'), false); assert.equal(V.say('hurt'), false);
  c.currentTime = 6; assert.equal(V.say('blow'), true); c.currentTime = 6.1; assert.equal(V.say('blow'), false);
});
test('choosing somebody says the slogan once, as soon as the voice is there, and only that voice stays', async () => {
  const { V, said, asked } = room(); V.pick('bo'); assert.equal(said.length, 0); await nap(); assert.equal(said.length, 1); assert.deepEqual(said[0].slice(1), LINES.bo.go);
  for (let i = 0; i < 50; i++) V.who('bo'); assert.equal(asked.length, 1); V.who('lan'); await nap(); assert.equal(asked.length, 2); assert.equal(said.length, 1);
});
test('no sound, no voice file, an unknown person: nothing breaks', async () => {
  const { V, tap } = room(); assert.equal(V.say('blow'), false); V.who('nobody'); assert.equal(V.say('go'), false); V.who('lan'); await nap(); tap.loud = 0; assert.equal(V.say('go'), false);
  const W = createSay(() => null, { get: async () => { throw new Error('gone'); } }); W.who('lan'); await nap(); assert.equal(W.say(37), false); assert.equal(W.blade(), false);
});
test('in a fight only a great spell is spoken: no shout with a blow, another spell, a hit, the beginning or the win', async () => {
  const { sound } = await import('../../web/sky/combat/view_sound.js'); const said = [], X = sound({ speak: { say: w => said.push(w), blade() {} } });
  const me = {}, F = { player: me, primary: {}, enemies: [], hero: { action: null }, stats: { family: 'sword' } };
  for (const a of [{ kind: 'swing', combo: 1, t: 0, contact: .1 }, { kind: 'swing', combo: 3, t: 0, contact: .1 }, { skill: 38 }, { skill: 21 }, { skill: 37 }]) { F.hero.action = a; X.update(F); }
  X.cue({ type: 'hurt', to: me, amount: 5 }); X.cue({ type: 'death', to: {}, last: true }); assert.deepEqual(said, [37]);
});
