// The picture that became simpler in a heavy moment (less grass, fewer far things) comes back when a land opens again, and a phone that is really too slow is not asked over and over.
import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)) };
Object.defineProperty(globalThis, 'navigator', { value: { deviceMemory: 8 }, configurable: true }); Object.assign(globalThis, { innerWidth: 844, innerHeight: 390, devicePixelRatio: 3 });
const { deviceTier, lowerTier, keepStep, lastStep, lostCard, scoreOf } = await import('../../web/sky/device.js');
const MIN = 6e4, DAY = 864e5, real = Date.now; let now = 1.8e12; Date.now = () => now; test.after(() => { Date.now = real; });
const phone = (o = {}) => box.set('sky.device', JSON.stringify({ v: 3, tier: 'medium', sums: 900, at: now, ...o })), open = () => deviceTier(true);

test('one heavy fight: simpler at once, the rich picture back when a land opens later', () => {
  phone(); assert.equal(open(), 'medium'); assert.equal(lowerTier('medium'), 'low'); keepStep('low', 4); assert.equal(open(), 'low', 'not straight away again');
  now += 6 * MIN; assert.equal(open(), 'medium'); assert.equal(lastStep('medium'), 0, 'and sharp'); assert.equal(open(), 'medium', 'asked twice while one land opens');
});
test('who fell before this repair is helped too', () => { phone({ tier: 'low', at: now - DAY }); assert.equal(open(), 'medium'); });
test('a phone that really is too slow: after three falls it is left alone', () => {
  phone(); let tries = 0; lowerTier('medium'); for (let d = 0; d < 13 * 24 * 4; d++) { now += 15 * MIN; if (open() === 'medium') { tries++; now += MIN; lowerTier('medium'); } } assert.equal(tries, 2);
});
test('a heavy moment every day is no slow phone: each time it comes back the same day', () => {
  phone(); for (let d = 0; d < 10; d++) { now += 30 * MIN; lowerTier('medium'); now += 6 * MIN; assert.equal(open(), 'medium', 'day ' + d); now += DAY - 36 * MIN; }
});
test('never richer than it was measured, and not when its memory was full', () => {
  phone({ tier: 'low', sums: 300, at: now - DAY }); assert.equal(open(), 'low'); phone({ tier: 'low', at: now - DAY }); lostCard(); assert.equal(open(), 'low'); phone(); now += DAY; assert.equal(open(), 'medium');
});
test('the speed report tells what this phone measured, and still nothing about who plays', async () => {
  const { speedOf } = await import('../../supabase/functions/echo/server.js'); box.clear(); assert.equal(scoreOf(), undefined); assert.deepEqual(JSON.parse(speedOf({ fps: 50, sums: scoreOf() })), { fps: 50 }, 'not measured: left out');
  phone({ sums: 742 }); lowerTier('medium'); assert.equal(scoreOf(), 742, 'also after a fall'); assert.deepEqual(JSON.parse(speedOf({ fps: 50, tier: 'low', sums: scoreOf(), name: 'Somebody', staff: 12 })), { fps: 50, tier: 'low', sums: 742 });
  assert.deepEqual(JSON.parse(speedOf({ sums: 'A Name' })), {});
});
