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
import { createHeat, MANY, SURE, OVER } from '../../web/sky/echo/heat.js';
test('warm is not busy: only a phone that takes longer for the same sum goes cooler, not at a hiccup, and back when it has cooled, in a quiet moment', () => {
  let t = 0, ms = 1, now = 0, may = true, n = 0; const told = [], H = createHeat({ change: on => told.push(on), clock: () => now, work: () => { now += Math.round((ms + n++ * .137 % 1) - .5); /* a clock of whole milliseconds, as Safari has */ } }), run = windows => { for (let i = 0; i < windows * MANY; i++) { H.beat(t, may); t += 1; } };
  run(4); assert.ok(Math.abs(H.level - 100) < 12, 'the beginning: ' + H.level); run(20); assert.deepEqual(told, [], 'half an hour the same: nothing');
  for (let i = 0; i < 10; i++) { ms = 40; H.beat(t++, may); ms = 1; for (let k = 1; k < MANY; k++) H.beat(t++, may); } assert.deepEqual(told, [], 'one long one in every window says nothing');
  ms = 2; run(1); assert.deepEqual(told, []); run(SURE); assert.deepEqual(told, [true]); assert.ok(H.level > 160); may = false; ms = 1; run(OVER + 3); assert.deepEqual(told, [true], 'not in a fight'); may = true; run(1); assert.deepEqual(told, [true, false]);
  for (let i = 0; i < 20; i++) { ms = i % 2 ? 1.5 : 1; run(1); } assert.ok(told.length <= 2, 'to and fro is no reason to flutter: ' + told);
});
test('reading with the battery saver on: half the pictures, as sharp as before, and a finger brings them back', async () => {
  const { createPace, frameMode } = await import('../../web/sky/device.js'); assert.equal(frameMode(true, 'book', false, 0, 0, 9), 3); assert.equal(frameMode(true, 'book', false, 0, 0, 1), 2); assert.equal(frameMode(true, 'book', true, 0, 0, 9), 2, 'a spell is being shown'); assert.equal(frameMode(true, 'play', false, 9, 0, 9), 4, 'standing still: 20 is enough'); assert.equal(frameMode(false, 'book', false, 0, 0, 9), 1);
  for (const hz of [60, 120]) { const steps = [], pace = createPace({ sharp: v => steps.push(v), lower: () => false }); let t = 1000, last = t; const run = s => { let n = 0; for (const end = t + s * 1000; t < end;) { t += 1000 / hz; if (pace.turn(t)) { pace.frame((t - last) / 1000); last = t; n++; } } return n / s; };
    run(4); pace.calm(2); assert.ok(Math.abs(run(20) - 30) < 1); const sharp = steps.at(-1), many = steps.length; pace.calm(3); assert.ok(Math.abs(run(40) - 15) < 1); pace.calm(2); assert.ok(Math.abs(run(5) - 30) < 1); assert.equal(steps.at(-1), sharp); assert.equal(steps.length, many, 'the sharpness was left alone'); }
});
test('the report tells hot from busy: two numbers more, nothing about who plays', async () => {
  const { speedOf } = await import('../../supabase/functions/echo/server.js'); assert.deepEqual(JSON.parse(speedOf({ heat: 163, cool: 1, name: 'Somebody' })), { heat: 163, cool: 1 });
});

test('a new land on a phone that is warm already: it knows how quick it was, apart for saving and not saving', () => {
  const best = {}; let saver = 1, now = 0, ms = 1, t = 0; const land = (warm = false) => createHeat({ warm, from: () => best[saver] || 0, remember: v => { best[saver] = v; }, clock: () => now, work: () => { now += ms; } }), run = (H, s) => { for (let i = 0; i < s; i++) H.beat(t += 1); };
  const a = land(); run(a, 180); assert.equal(a.on, false); assert.equal(best[1], 1); ms = 1.65; const b = land(); run(b, 91); assert.equal(b.on, true, 'within ninety seconds'); assert.equal(b.level, 165);
  const c = land(true); assert.equal(c.on, true, 'warm stays warm in the next land'); run(c, 90); assert.equal(c.on, true); ms = 1; run(c, 200); assert.equal(c.on, false); saver = 0; ms = 1.65; const d = land(); run(d, 200); assert.equal(d.on, false, 'never seen without the saver: that is its own beginning'); assert.ok(Math.abs(best[0] - 1.65) < 1e-9); assert.equal(best[1], 1);
});
