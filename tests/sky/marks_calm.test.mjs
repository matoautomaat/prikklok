// The marks over wild creatures (combat/moods.js, combat/pack_signs.js): over one that only breathes nothing is written to the page, over one that walks the mark follows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moved } from '../../web/sky/combat/moods.js';

test('a new mark is always put down', () => { const el = {}; assert.equal(moved(el, 0, 0), true); assert.equal(moved(el, 0, 0), false); });
test('a pixel to and fro is no reason to write', () => { const el = {}; moved(el, 100, 50); let n = 0; for (let i = 0; i < 200; i++) if (moved(el, 100 + i % 2, 50 - i % 2)) n++; assert.equal(n, 0); });
test('slowly walking on: never two pixels behind', () => { const el = {}; for (let x = 0; x < 90; x++) { moved(el, x, 20); assert.ok(Math.abs(el._x - x) < 2); } assert.ok(el._x > 87); });
test('an arrow that turns, a mark that comes back into the picture, a sign that grows', () => {
  const el = {}; moved(el, 10, 10, 40); assert.equal(moved(el, 10, 10, 42), false); assert.equal(moved(el, 10, 10, 44), true); assert.equal(moved(el, 10, 10, 999), true);
  const sign = {}; moved(sign, 10, 10, .8, .03); assert.equal(moved(sign, 10, 10, .82, .03), false); assert.equal(moved(sign, 10, 10, .84, .03), true);
});
test('both write their place only through it', () => { for (const f of ['moods', 'pack_signs']) { const l = readFileSync(new URL(`../../web/sky/combat/${f}.js`, import.meta.url), 'utf8').split('\n').filter(s => s.includes('style.transform')); assert.equal(l.length, 1); assert.match(l[0], /if \(moved\(el, x, y/); } });
test('the flavours at the beach are not hidden again for every picture', () => { const s = readFileSync(new URL('../../web/sky/echo/beach/play.js', import.meta.url), 'utf8'); assert.match(s, /if \(bar\.hidden !== shut\) bar\.hidden = shut;/); assert.doesNotMatch(s, /near = null; bar\.hidden/); });
