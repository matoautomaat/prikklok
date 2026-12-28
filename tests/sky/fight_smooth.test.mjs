// No hiccups in a fight: the sounds are made on another thread, the guard of the picture looks without waiting, scenery waits for a quiet
// moment, and a fight begins as soon as the pictures come evenly. node --test tests/sky/fight_smooth.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../web/sky/combat/sound_spells.js';
import { createAway, MOST, QUIET } from '../../web/sky/combat/sound_away.js';
import { make } from '../../web/sky/combat/sound_maker.js';
import { SAMPLES, cry } from '../../web/sky/combat/sound_hit_made.js';
import { GIANT_SOUNDS, recipe } from '../../web/sky/combat/sound_giant.js';
import { isScenery } from '../../web/sky/look.js';
import { createGlance } from '../../web/sky/echo/watch.js';
import { createSteady, LEAST } from '../../web/sky/combat/seen_first.js';

const SKY = resolve(dirname(fileURLToPath(import.meta.url)), '../../web/sky'), text = f => readFileSync(resolve(SKY, f), 'utf8');
const closure = (f, seen = new Set()) => { if (seen.has(f)) return seen; seen.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/^(?:import|export)[^;]*?from '([^']+)'/gm)) closure(resolve(dirname(f), m[1]), seen); return seen; };

test('the other thread stays light: no drawing library, no rules of a fight', () => {
  const l = [...closure(resolve(SKY, 'combat/sound_maker.js'))]; assert.ok(l.length < 34 /* the courier (main) and the golden figure (w-demons) each brought their sounds */, l.length + ' files'); assert.ok(!l.some(f => /three|look\.js|\/rt_|\/view_/.test(f)), l.join(' '));
});
test('it makes the very same sounds, and says nothing about what does not exist', () => {
  for (const k of GIANT_SOUNDS.slice(0, 3)) assert.deepEqual(make('giant', [k]).length, recipe(k).length); assert.deepEqual(make('hit', ['cry', 'nian', 0, 'hit', 1]), cry('nian', 0, 'hit', 1));
  for (const k in SAMPLES) assert.equal(typeof SAMPLES[k]('fire', 0, 'hit', 0)[1], 'function'); assert.ok(make('spell', [59, 'change']) instanceof Float32Array); assert.equal(make('spell', [999, 'x']), null); assert.equal(make('nothing', []), null);
});
const world = (o = {}) => { const jobs = [], timers = new Map(); let t = 0, ended = 0, hand; const A = createAway({ can: () => true, later: (f, ms) => (timers.set(++t, [f, ms]), t), no: k => timers.delete(k), spawn: () => hand = { postMessage: m => jobs.push(m), terminate: () => { ended++; } }, ...o }); return { A, jobs, timers, get hand() { return hand; }, get ended() { return ended; } }; };
const line = l => { const store = new Map(), out = new Set(), q = [...l]; return { store, out, q, how: { key: k => k, how: k => [k], has: k => store.has(k), put: (k, d) => store.set(k, d) } }; };
test('a few at a time, each once, and what is there already is not asked again', () => {
  const W = world(), L = line(['a', 'b', 'a', 'c', 'd']); L.store.set('c', 1); assert.ok(W.A.feed('hit', L.q, L.out, L.how)); assert.equal(W.jobs.length, MOST); assert.deepEqual(W.jobs.map(j => j.how[0]), ['a', 'b']);
  W.hand.onmessage({ data: { n: W.jobs[0].n, d: 'A' } }); assert.equal(L.store.get('a'), 'A'); L.out.add('a'); L.out.delete('a'); W.A.feed('hit', L.q, L.out, L.how); assert.deepEqual(W.jobs.map(j => j.how[0]), ['a', 'b', 'd']);
});
test('a thread that does not answer, breaks or does not exist: everything is made here, nothing is lost', () => {
  const W = world(), L = line(['a', 'b', 'c']); W.A.feed('hit', L.q, L.out, L.how); const [f, ms] = [...W.timers.values()][0]; assert.equal(ms, QUIET); f(); assert.deepEqual([...L.q].sort(), ['a', 'b', 'c']); assert.equal(L.out.size, 0); assert.equal(W.ended, 1); assert.equal(W.A.on, false); assert.equal(W.A.feed('hit', L.q, L.out, L.how), false);
  const N = world({ can: () => false }), M = line(['a']); assert.equal(N.A.feed('hit', M.q, M.out, M.how), false); assert.equal(M.q.length, 1); const X = world({ spawn: () => { throw new Error('no'); } }); assert.equal(X.A.feed('hit', M.q, M.out, M.how), false); assert.equal(M.q.length, 1);
});
test('with nothing to do the thread goes home, and comes back when it is needed', () => {
  const W = world(), L = line(['a']); W.A.feed('hit', L.q, L.out, L.how); W.hand.onmessage({ data: { n: W.jobs[0].n, d: 'A' } }); [...W.timers.values()][0][0](); assert.equal(W.ended, 1); assert.ok(W.A.on); L.q.push('b'); assert.ok(W.A.feed('hit', L.q, L.out, L.how)); assert.equal(W.jobs.length, 2);
});

const card = (s = {}) => ({ drawingBufferWidth: 800, drawingBufferHeight: 400, WAIT_FAILED: 9, TIMEOUT_EXPIRED: 8, PIXEL_PACK_BUFFER: 1, createBuffer: () => (s.kept = (s.kept || 0) + 1, {}), deleteBuffer() { s.kept--; }, bindBuffer(k, b) { s.bound = b; }, bufferData() {}, flush() {}, fenceSync: () => (s.none ? null : {}), deleteSync() {}, clientWaitSync: () => s.wait ?? 8, getBufferSubData(a, b, px) { px.fill(s.black ? 0 : 7); }, readPixels(x, y, w, h, f, t, px) { if (typeof px === 'number') { s.aside = (s.aside || 0) + 1; assert.ok(s.bound); } else { s.waited = (s.waited || 0) + 1; px.fill(s.black ? 0 : 7); } } });
test('the guard asks, and reads the answer when it is there: it never waits for the card', () => {
  const s = {}, G = createGlance(card(s)); G.ask(); assert.equal(s.aside, 9); assert.equal(G.answer(), undefined); assert.equal(G.answer(), undefined); s.wait = 7; assert.equal(G.answer(), false); assert.equal(s.waited, undefined); assert.equal(s.bound, null); assert.equal(G.asked, false);
  s.black = true; G.ask(); assert.equal(G.answer(), true);
});
test('a card that cannot do that, or never answers, is read the old way', () => {
  const s = { none: true }, G = createGlance(card(s)); G.ask(); assert.equal(G.answer(), false); assert.equal(s.waited, 1); const z = { black: true }, H = createGlance(card(z)); H.ask(); let a; for (let i = 0; i < 300 && a === undefined; i++) a = H.answer(); assert.equal(a, true);
});

test('an even row of pictures is enough to begin; a hiccup in it is not', () => {
  const run = l => { let t = 0; const S = createSteady(() => t); S.step(); for (const d of l) { t += d; S.step(); } return S.on; }, of = (n, d) => Array(n).fill(d);
  assert.equal(run(of(60, 16)), true); assert.equal(run(of(24, 33)), true); assert.equal(run(of(LEAST, 160)), true); assert.equal(run(of(10, 33)), false, 'too short'); assert.equal(run([...of(10, 33), 400, ...of(8, 33)]), false); assert.equal(run([...of(10, 33), 400, ...of(24, 33)]), true); assert.equal(run([33, 300, 33, 300, 33, 300, 33, 300]), false);
});
test('the game uses all of it', () => {
  const look = text('look.js'), I = text('combat/integration.js'), main = text('main.js'); assert.match(I, /settled = \(\) => built\(\) \|\| steady\.on && !\(w\.look\.own > 0\)/); assert.match(I, /w\.look\.quiet = calm \? still : null/); assert.match(I, /if \(hushed\) w\.look\.quiet = null/);
  assert.match(look, /set quiet\(f\)/); assert.match(look, /!later\(w\)/); assert.match(main, /parts\.faces\?\.busy && !parts\.combat\?\.on/); for (const f of ['hits', 'spells', 'giant']) assert.match(text(`combat/sound_${f}.js`), /away\.feed\('/);
});
test('who joins a fight that is going on is never taken for scenery', () => {
  const root = (name, userData = {}) => ({ name, userData }), house = root('house'), land = new WeakSet([house]);
  assert.equal(isScenery(house, true, land), true, 'it stood there already'); assert.equal(isScenery(root('ship', { scenery: true }), true, land), true, 'it says so itself');
  for (const n of ['', 'beast-nian', 'beast-small', 'wickimp', 'princess', 'spell-new', 'hall']) assert.equal(isScenery(root(n), true, land), false, `${n || 'a thing without a name'} came with the fight, without any mark`);
  const old = root('beast-krakel'); land.add(old); assert.equal(isScenery(old, true, land), false, 'an animal that stood there already'); assert.equal(isScenery(old, true, null), false, 'and while your first blow waits');
  assert.equal(isScenery(root('habitat', { first: true }), true, land), true); assert.equal(isScenery(root('house'), false), true, 'outside a fight as before');
  assert.match(text('look.js'), /land = f\?\.fight \? new WeakSet\(scene\.children\) : null/); assert.match(text('combat/integration.js'), /still\.fight = active; w\.look\.quiet = /);
});
test('a room of its own, built before the fight in it begins, is no scenery either', () => {
  const dir = resolve(SKY, 'echo'), l = readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.js')), rooms = l.filter(f => /Object\.create\(scene, \{ add:/.test(readFileSync(resolve(dir, f), 'utf8')));
  assert.ok(rooms.length >= 2, rooms.join(' ')); for (const f of rooms) assert.match(readFileSync(resolve(dir, f), 'utf8'), /root\.userData\.first = true/, f);
});
