// A great spell stands above everything: what steps back, how far, how fast, for how long, and that a warning comes forward instead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAbove, DOWN, great, OWN } from '../../web/sky/combat/sound_above.js';
import { desk, LEVEL } from '../../web/sky/combat/sound_level.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
const world = () => { const node = () => ({ gain: { value: 1, set: [], cancelScheduledValues() {}, setTargetAtTime(v, t, s) { this.value = v; this.set.push([v, s]); } }, connect() {} }), ctx = { currentTime: 0, createGain: node }, dips = [], tap = { ctx, sfx: node(), loud: 1 }, audio = { tap, dip: (k, s) => dips.push([k, s]) }; return { audio, dips, D: desk(tap), A: createAbove(audio) }; };
const F = skill => ({ hero: { action: skill ? { skill } : null } }), ev = (skill, stage) => [{ type: 'spell', skill, stage }], db = v => 20 * Math.log10(v), run = (A, f, s, events = []) => { A.update(f, 1 / 60, events, false); for (let i = 1; i < s * 60; i++) A.update(f, 1 / 60, [], false); };

test('music 8 dB down, blows and other spells 5, the giant 3, a warning 4 up; fast down, half a second back', () => {
  const { D, A, dips } = world(); A.update(F(64), 1 / 60, [], false); assert.equal(A.on, true); assert.ok(Math.abs(db(dips[0][0]) + 8) < .01); assert.ok(dips[0][1] <= .03);
  for (const [k, d] of [['hit', 5], ['you', 5], ['small', 5], ['giant', 3], ['warn', -4]]) assert.ok(Math.abs(db(D[k].gain.value / LEVEL[k]) + d) < .01, k); assert.equal(D.great.gain.value, LEVEL.great); assert.equal('great' in DOWN, false);
  run(A, F(0), .2); assert.equal(A.on, false); assert.equal(dips.at(-1)[0], 1); assert.ok(dips.at(-1)[1] * 3 > .4 && dips.at(-1)[1] * 3 < .6); assert.equal(D.hit.gain.value, LEVEL.hit); assert.equal(D.warn.gain.value, LEVEL.warn); assert.equal(dips.length, 2, 'the sliders are touched once each way'); assert.ok(OWN <= .5);
});
test('in the half second of the blow the rest goes 5 dB further down, the warning and the music do not', () => {
  const { D, A, dips } = world(); A.update(F(47), 1 / 60, ev(47, 'start'), false); A.update(F(47), 1 / 60, ev(47, 'peak'), false); assert.equal(A.blow, true); assert.ok(Math.abs(db(D.giant.gain.value / LEVEL.giant) + 8) < .01); assert.ok(Math.abs(db(D.hit.gain.value / LEVEL.hit) + 10) < .01); assert.ok(Math.abs(db(D.warn.gain.value / LEVEL.warn) - 4) < .01); assert.ok(D.hit.gain.set.at(-1)[1] <= .03); assert.equal(dips.length, 1);
  run(A, F(0), .6); assert.equal(A.blow, false); assert.equal(A.on, true); assert.ok(Math.abs(db(D.hit.gain.value / LEVEL.hit) + 5) < .01); run(A, F(0), .8); assert.equal(A.on, false); assert.equal(D.hit.gain.value, LEVEL.hit); assert.equal(dips.length, 2);
});
test('only ultimates; from the first movement to just after the blow; one that stays with you for long does not keep the music down', () => {
  for (const id of Object.keys(SPELLS).map(Number)) { const { A } = world(); A.update(F(id), 1 / 60, ev(id, 'start'), false); assert.equal(A.on, SPELLS[id].class === 'ultimate', String(id)); assert.equal(A.on, great(id)); }
  const { A } = world(); run(A, F(0), .8, ev(8, 'start')); assert.equal(A.on, true, 'the rocks are still falling'); run(A, F(0), .5, ev(8, 'peak')); assert.equal(A.on, true); run(A, F(0), .9); assert.equal(A.on, false);
  for (const id of [55, 59]) { const { A: B } = world(); B.update(F(0), 1 / 60, ev(id, 'pulse'), false); assert.equal(B.on, false, String(id)); }
});
test('a pause, the end of the fight or a phone without sound gives everything back', () => {
  for (const end of [A => A.update(F(64), 1 / 60, [], true), A => A.update(null, 0, [], false)]) { const { A, dips, D } = world(); A.update(F(64), 1 / 60, [], false); end(A); assert.equal(A.on, false); assert.equal(dips.at(-1)[0], 1); assert.equal(D.you.gain.value, LEVEL.you); }
  const { A, audio, dips, D } = world(), tap = audio.tap; A.update(F(64), 1 / 60, [], false); audio.tap = null; A.update(null, 0, [], false); assert.equal(dips.at(-1)[0], 1); audio.tap = tap; A.update(F(0), 1 / 60, [], false); assert.equal(D.hit.gain.value, LEVEL.hit); assert.equal(A.on, false); createAbove(null).update(F(64), .1, [], false);
});
