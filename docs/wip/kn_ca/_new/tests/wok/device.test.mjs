// how the game chooses its picture and keeps a race smooth: node --test tests/wok/device.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { chooseTier, createPace } from '../../web/wok/device.js';

// a make-believe device: so many ms for all pixels, so many for the rest, a screen of hz
function play({ px, rest = 2, hz = 60, seconds = 60, tiers = 0, hiccup = 0 }) {
  let v = 1, low = tiers, steps = 0, wiped = 0; const seen = [];
  const pace = createPace({ sharp: s => { if (s !== v) { steps++; v = s; } }, lower: () => { if (!low) return false; low--; px *= 0.5; rest *= 0.6; return true; } });
  for (let t = 0, k = 0; t < seconds; k++) {
    const ms = px * v * v + rest, frame = Math.ceil(ms / (1000 / hz) - 1e-9) / hz, dt = hiccup && k % hiccup === hiccup - 1 ? 0.5 : frame;
    pace.frame(dt); t += dt; seen.push(frame);
  }
  return { v, low, steps, fps: 1 / (seen.slice(-200).reduce((a, b) => a + b) / 200), wiped };
}
test('strong computers get the rich picture, phones the light one', () => {
  assert.equal(chooseTier(0), 'low'); assert.equal(chooseTier(200), 'medium'); assert.equal(chooseTier(150), 'low'); assert.equal(chooseTier(1500), 'high');
  assert.equal(chooseTier(250, { touch: true }), 'low'); assert.equal(chooseTier(700, { touch: true }), 'medium'); assert.equal(chooseTier(5000, { touch: true, memory: 2 }), 'low');
});
test('a device that keeps up stays sharp, also after hiccups', () => {
  assert.deepEqual([play({ px: 9 }).v, play({ px: 9, hiccup: 90 }).v, play({ px: 9, hiccup: 200, seconds: 200 }).steps], [1, 1, 0]);
});
test('too many pixels: fewer of them until it is smooth', () => { const r = play({ px: 21 }); assert.ok(r.v < 1 && r.fps > 58, JSON.stringify(r)); assert.ok(r.steps < 8); });
test('much too heavy: the simpler picture, then sharp again', () => { const r = play({ px: 60, tiers: 2 }); assert.ok(r.low < 2 && r.fps > 58, JSON.stringify(r)); });
test('a phone that saves its battery at 30 pictures a second stays sharp', () => { const r = play({ px: 5, hz: 30 }); assert.equal(r.v, 1); assert.ok(r.steps < 5); });
test('it does not keep jumping between two sizes', () => { assert.ok(play({ px: 17, seconds: 300 }).steps < 8); });

test('the help next to the buttons is for the first race only, also after a reload', async () => {
  const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) };
  const { createProfile } = await import('../../web/wok/profile.js');
  createProfile().setSettings({ tutorialDone: true }); assert.equal(createProfile().settings.tutorialDone, true);
  createProfile().setSettings({ quality: 'low' }); assert.equal(createProfile().settings.tutorialDone, true);
});
