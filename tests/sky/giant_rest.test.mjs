// A giant you beat stays away for ten minutes, also after opening the page again or sailing off and back; a quest that needs it is never blocked (combat/giant_rest.js, lair.js, echo/bellwater/wilds.js).
// Without a picture.   node --test tests/sky/giant_rest.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { restOf, wonAt, forgetRests } from '../../web/sky/combat/giant_rest.js';
import { createLair, AGAIN } from '../../web/sky/combat/lair.js';
import { createWild } from '../../web/sky/echo/bellwater/wilds.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { makeCourse } from '../../web/sky/places/castle.js';

const T0 = 1760000000000, C = makeCourse(); C.late?.(); const m = new Map(); globalThis.window = { localStorage: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } };
const clean = () => { m.clear(); forgetRests(); };
function page(now, o = {}, id = 'knell') { // the page is opened now, and you stand before it
  forgetRests(); const g = C.guards.find(q => q.id === id), any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : any, apply: () => any }), still = { update() {}, reset() {}, dispose() {} };
  const S = new Proxy({ body: true, in: 1, what: 'idle', root: { visible: true, rotation: { y: 0 }, removeFromParent() {} } }, { get: (q, k) => k in q ? q[k] : any, set: (q, k, v) => (q[k] = v, true) });
  const P = { now }, me = { x: g.x + 1, y: g.y, z: g.z + 6 }, W = createWild({ w: { scene: { add() {} }, tier: 'low' }, p: { ...me, rail: true }, me, store: { now: () => P.now, do: async () => ({}) }, beasts: { make: () => S, free() {} } }, { id, g, rest: 'idle', key: 'still', make: () => still, ...o });
  P.lair = createLair({ C, p: me, land: () => Object.fromEntries(['body', 'lent', 'free', 'awake', 'heard', 'notice', 'calm'].map(f => [f, (i, ...a) => i === id ? W.lair[f](...a) : null]).concat([['bowed', () => false]])), tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level: 90 }), sees: () => true, reach: () => 2.75, clock: () => P.now });
  P.run = s => { for (let i = 0; i < s * 10; i++) { P.now += 100; W.update(.1); P.lair.update(.1, false); } return P; }; P.there = () => !!W.lair.body() && P.lair.near()?.g.id === id;
  P.win = counted => { W.lair.take(); P.lair.won(id); if (counted) wonAt(id, P.now); else P.lair.won(id, 60); W.lair.won(counted ? { core: 1 } : null); return P; }; return P.run(2);
}
test('a win that counted: away for ten minutes, on the same page and on a page opened again', () => {
  clean(); const P = page(T0); assert.ok(P.there()); P.win(true).run(AGAIN - 5); assert.equal(P.there(), false); P.run(8); assert.ok(P.there());
  clean(); const t = page(T0).win(true).now; for (const s of [1, 60, 300, AGAIN - 5]) assert.equal(page(t + s * 1000).there(), false, s + ' s later, opened again');
  const Q = page(t + 300000); Q.run(290); assert.equal(Q.there(), false); Q.run(12); assert.ok(Q.there(), 'the rest of its time, not ten new minutes');
  assert.ok(page(t + (AGAIN + 1) * 1000).there());
});
test('a win that did not count, a lost and a left fight: nothing is kept; after a minute it can really be fought', () => {
  clean(); const P = page(T0).win(false); P.run(55); assert.equal(P.there(), false); P.run(8); assert.ok(P.there()); assert.equal(m.size, 0); assert.ok(page(P.now).there());
});
test('a quest that needs it is never blocked', () => {
  clean(); let asks = false; const o = { needed: () => asks }, P = page(T0, o).win(true).run(20); assert.equal(P.there(), false); asks = true; P.run(2); assert.ok(P.there(), 'asked for on the same page');
  asks = false; assert.equal(page(P.now, o).there(), false); asks = true; assert.ok(page(P.now, o).there(), 'and on a page opened again');
  clean(); const Q = page(T0, o).win(false); Q.run(30); assert.equal(Q.there(), false, 'the minute of a win that did not count stays'); Q.run(33); assert.ok(Q.there());
});
test('another clock or a broken shelf never locks a giant away', () => {
  clean(); wonAt('knell', T0 + 9e6); assert.equal(restOf('knell', T0), 0); m.set('echo.giants', '{"a'); forgetRests(); assert.equal(restOf('knell', T0), 0); m.set('echo.giants', '[["knell","x"]]'); forgetRests(); assert.equal(restOf('knell', T0), 0);
});
test('every land reads it when it makes its giant, and only the answer of the service writes it', () => {
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'); for (const f of ['echo/bellwater/wilds.js', 'echo/bellwater.js', 'echo/skerry.js', 'echo/peak.js']) assert.match(read(f), /restOf\(/, f);
  assert.match(read('combat/integration.js'), /a\?\.won && a\.giant\) wonAt/); assert.match(read('echo/keep/foes.js'), /needed: \(\) => !!hall_\.part\?\.called/); assert.match(read('echo/peak_yard.js'), /needed\(\) \{/); assert.equal(COURTS.length, 4);
});
