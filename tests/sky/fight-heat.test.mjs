// What made a phone warm in a fight with a friend: work that nobody sees or hears, so nothing but a count finds it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { desk, MOST } from '../../web/sky/combat/sound_level.js';
function studio() { const made = {}, param = () => ({ value: 0, setTargetAtTime() {}, cancelScheduledValues() {} }), node = k => () => { made[k] = (made[k] || 0) + 1; return { gain: param(), threshold: param(), ratio: param(), attack: param(), release: param(), knee: param(), connect() {}, disconnect() {}, stop() {} }; }; return { made, currentTime: 0, createGain: node('gain'), createDynamicsCompressor: node('limiter') }; }
test('you and a friend who strike in turn have one desk each, made once', () => {
  const ctx = studio(), mine = ctx.createGain(), his = ctx.createGain(), tap = sfx => ({ ctx, sfx }), a = desk(tap(mine)), b = desk(tap(his)), n = { ...ctx.made }; assert.notEqual(a, b); assert.equal(n.limiter, 2);
  for (let i = 0; i < 300; i++) { assert.equal(desk(tap(mine)), a); assert.equal(desk(tap(his)), b); } assert.deepEqual(ctx.made, n, 'nothing new for three hundred sounds');
  for (let i = 0; i < MOST + 5; i++) desk(tap(mine)).claim('hit', 1, { stop() {} }, null, 0, 9); desk(tap(his)); assert.equal(desk(tap(mine)).voices.length, MOST, 'and so the most voices at once count again');
  const next = studio(); assert.notEqual(desk({ ctx: next, sfx: mine }), a, 'another sound system: another desk');
});
