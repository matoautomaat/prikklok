// The guard of the picture: a black, lost or frozen screen is seen and told once; the start of a battle that never got further is remembered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWatch, brokeOff } from '../../web/sky/echo/watch.js';

const boxOf = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, removeItem: k => { delete o[k]; } });
const glOf = s => ({ drawingBufferWidth: 800, drawingBufferHeight: 1700, RGBA: 1, UNSIGNED_BYTE: 2, isContextLost: () => !!s.lost, readPixels: (x, y, w, h, f, t, px) => { s.reads = (s.reads || 0) + 1; px.fill(0); if (!s.black) for (let i = 0; i < px.length; i += 4) { px[i] = 5; px[i + 3] = 255; } else for (let i = 3; i < px.length; i += 4) px[i] = 255; } });
const make = (s = {}, box = boxOf()) => { const said = [], clock = { t: 0 }; return { s, box, said, clock, W: createWatch({ gl: glOf(s), box, now: () => clock.t, why: k => said.push(k), seen: () => !s.hidden }) }; };
const run = (m, from, to, ph) => { for (let r = from; r < to; r += 1 / 30) { m.clock.t = r * 1000; m.W.drawn(r, ph); } };

test('a normal walk and a normal battle: nothing is said, and it hardly looks', () => {
  const m = make(); run(m, 0, 60, null); assert.ok(m.s.reads <= 6, `${m.s.reads} looks in a minute`);
  run(m, 60, 63, 'intro'); run(m, 63, 80, 'ask'); run(m, 80, 84, 'show'); run(m, 84, 90, null); assert.deepEqual(m.said, []); assert.equal(m.box.o['sky.battle'], undefined);
});
test('all black at the start of a battle: told once, within two seconds', () => {
  const m = make(); run(m, 0, 5, null); m.s.black = true; run(m, 5, 7, 'intro'); assert.deepEqual(m.said, ['black']); run(m, 7, 20, 'intro'); assert.equal(m.said.length, 1);
});
test('one black picture is no reason', () => { const m = make(); run(m, 0, 5, null); m.s.black = true; run(m, 5, 5.55, 'intro'); m.s.black = false; run(m, 5.55, 20, 'ask'); assert.deepEqual(m.said, []); });
test('the card is gone without a word from the phone', () => { const m = make(); run(m, 0, 5, null); m.s.lost = true; m.W.tick(); assert.deepEqual(m.said, ['gone']); });
test('no pictures for seven seconds, but not when the app is away', () => {
  const m = make(); run(m, 0, 5, null); m.s.hidden = true; m.clock.t = 60000; m.W.tick(); assert.deepEqual(m.said, []); m.s.hidden = false; const at = m.clock.t;
  for (const s of [1.5, 3, 4.5, 6]) { m.clock.t = at + s * 1000; m.W.tick(); } assert.deepEqual(m.said, []); m.clock.t = at + 7500; m.W.tick(); assert.deepEqual(m.said, ['still']);
});
test('one long hiccup is no reason to begin again', () => { const m = make(); run(m, 0, 5, null); m.clock.t = 25000; m.W.tick(); assert.deepEqual(m.said, []); m.W.drawn(25.1); m.clock.t = 40000; m.W.tick(); assert.deepEqual(m.said, []); });
test('a battle that never got to your first choice is known the next time; one that did is not', () => {
  const box = boxOf(), m = make({}, box); m.W.note({ land: 'isles', tier: 'medium' }); run(m, 0, 2, 'load'); run(m, 2, 4, 'intro'); assert.equal(brokeOff(box), true); assert.equal(brokeOff(boxOf()), false); const n = make({}, box); assert.equal(n.W.before.ph, 'intro'); assert.equal(n.W.before.land, 'isles'); assert.ok(n.W.before.sec >= 1.9); assert.equal(make({}, box).W.before, null);
  const k = make({}, box); run(k, 0, 3, 'intro'); run(k, 3, 5, 'ask'); run(k, 5, 6, 'show'); run(k, 6, 9, 'ask'); assert.equal(make({}, box).W.before, null);
  const q = make({}, box); run(q, 0, 3, 'intro'); q.W.close(); assert.equal(make({}, box).W.before, null);
});
test('what the server writes down of it: only the known words and numbers', async () => {
  const { troubleOf } = await import('../../supabase/functions/echo/server.js'); assert.equal(troubleOf({ why: 'black', ph: 'intro', sec: 1.5, name: 'somebody', land: 'Some Body 1', px: 'x'.repeat(50), tier: 'medium' }), '{"why":"black","ph":"intro","sec":1.5,"tier":"medium"}'); assert.equal(troubleOf(null), '{}');
});
test('a book lies open for a minute: no picture of the world is drawn, and that is fine', () => { const m = make(); run(m, 0, 5, null); for (let s = 5; s < 65; s++) { m.clock.t = s * 1000; m.W.wake(); m.W.tick(); } assert.deepEqual(m.said, []); });
test('the game really calls it: in every turn of the screen, after every picture, and when the app comes back', async () => {
  const { readFileSync } = await import('node:fs'), s = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'); assert.match(s, /requestAnimationFrame\(frame\); eye\.wake\(\)/); assert.match(s, /draw\(dt\); eye\.drawn\(real/); assert.match(s, /setInterval\(\(\) => eye\.tick\(\)/);
});
