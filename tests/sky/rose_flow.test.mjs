// The Hundred-Year Night as you walk it: the real conductor (web/sky/echo/rose/run.js) with the real land and the real rules, without a screen. Time runs fifty times as fast.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const F = 50, later = globalThis.setTimeout; globalThis.setTimeout = (f, ms = 0, ...a) => later(f, ms / F, ...a); globalThis.requestAnimationFrame = f => later(() => f(performance.now()), 1); globalThis.innerWidth = 844; globalThis.innerHeight = 390;
const node = () => { const e = { style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, kids: [], append(...k) { for (const q of k) { q.up = e; e.kids.push(q); } }, appendChild(k) { e.append(k); return k; }, remove() { if (e.up) e.up.kids = e.up.kids.filter(q => q !== e); }, addEventListener() {}, removeEventListener() {}, setAttribute() {}, offsetWidth: 100, offsetHeight: 30, querySelector: () => null, querySelectorAll: () => [], getContext: () => null }; return e; };
globalThis.document = { createElement: node, head: node(), body: node(), addEventListener() {}, removeEventListener() {} };
const { world } = await import('./_stage.mjs'), { createRun, FILES } = await import('../../web/sky/echo/rose/run.js'), { goRose, threadFell, fresh, isAwake, awakeAt, DAY, DUSK, STEP, ALL, AT, FLAMES } = await import('../../web/sky/echo/rules/rose.js'), { figure } = await import('../../web/sky/echo/snow/stub.js'), { PLACES } = await import('../../web/sky/echo/rose/places.js'), { CANDLES } = await import('../../web/sky/places/haunt.js'), { WORDS } = await import('../../web/sky/echo/rose/texts.js');
const C = (await import('../../web/sky/places/haunt.js')).makeCourse(), T0 = 86400000 * 20000, no = c => { throw Object.assign(new Error(c), { code: c }); };

const lawn = (x, z) => Math.max(0, ...C.near(x, z).filter(s => s.kind === 'land' && s.sd(x, z) < 0).map(s => s.top(x, z)));
const player = rose => ({ tales: rose ? { rose } : {} }), does = (p, args, now = T0) => goRose({ p, now, args, part() {}, give: g => g }, no), fails = (code, f) => assert.throws(f, e => e.code === code);
test('the service: in order, at the place, twice is once', () => {
  const p = player(); fails('not_ready', () => does(p, { do: 'bed', at: AT.bed })); fails('far', () => does(p, { do: 'lift', at: [0, 0] })); fails('far', () => does(p, { do: 'lift', at: ['a', 1] })); fails('bad', () => does(p, { do: 'x' }));
  does(p, { do: 'lift', at: AT.sleep }); assert.ok(does(p, { do: 'lift' }).again); assert.equal(p.tales.rose.s, STEP.carry); does(p, { do: 'bed', at: AT.bed });
  FLAMES.forEach((at, i) => { fails('far', () => does(p, { do: 'light', i, at: [40, 40] })); does(p, { do: 'light', i, at }); }); assert.equal(p.tales.rose.c, ALL); assert.equal(p.tales.rose.s, STEP.dream); fails('bad', () => does(p, { do: 'light', i: 5 }));
  fails('not_ready', () => does(p, { do: 'climbed' }, T0 + 3000)); does(p, { do: 'climbed' }, T0 + 20000); fails('not_ready', () => does(p, { do: 'wake' }, T0 + 20000)); // she stands in the way: no word of the phone gets past her
  const x = { p, now: T0 + 30000, part() {} }; for (const out of [{ won: false, giant: 'uninvited' }, { won: true, giant: 'ashyoke' }, { won: true, again: true, giant: 'uninvited' }]) assert.equal(threadFell(x, out), false); assert.ok(threadFell(x, { won: true, giant: 'uninvited' }));
  const r = does(p, { do: 'wake' }, T0 + 40000); assert.ok(r.first && r.got.crystals); assert.ok(isAwake(p.tales.rose, T0 + 50000)); assert.ok(does(p, { do: 'wake' }, T0 + 50000).again); assert.ok(does(p, { do: 'lift', at: AT.sleep }, T0 + 50000).again, 'awake: nothing begins'); assert.ok(!does(p, { do: 'wake' }, T0 + 50000).got);
});
test('one real day, then it is all as before but the count; and nonsense is nothing', () => {
  const s = { n: 2, until: T0 + DAY, base: T0 }; assert.equal(fresh(s, T0 + DAY - 1).until, T0 + DAY); assert.deepEqual(fresh(s, T0 + DAY), { n: 2, s: 0, c: 0, t0: 0, d0: 0, until: 0, base: 0 }); for (const v of [null, 7, 'x', [], { s: -1, c: 'q', until: NaN }]) assert.equal(fresh(v, T0).s, 0);
  assert.equal(awakeAt(T0, T0), 0); assert.equal(awakeAt(T0 + DUSK, T0), 1); assert.equal(awakeAt(T0 + DAY, T0), 1); const half = awakeAt(T0 + DUSK / 2, T0); assert.ok(half > .4 && half < .6); assert.equal(awakeAt(undefined, T0), 0);
});
test('the candles of the story are the candles of the house', () => { assert.deepEqual(CANDLES.map(c => [c.x, c.z]), FLAMES); });

function stand(rose, at) {
  const S = world(), me = { x: at.x, y: at.y || lawn(at.x, at.z), z: at.z + 1.5, yaw: 0, vx: 0, vy: 0, vz: 0 }, p = player(rose), G = { now: T0, said: [], layers: [], shows: 0, busy: false }, solids = C.solids.length, scene = S.w.scene.children.length;
  const store = { state: p, now: () => G.now, async do(a, args) { assert.equal(a, 'rose'); return JSON.parse(JSON.stringify(does(p, args, G.now))); } }, t = Object.assign(k => k, { of: l => l[0], lang: 'en' });
  const X = { C, w: S.w, look: S.w.look, me, p: me, store, t, parts: {}, ui: { say: x => G.said.push(x), layer: () => { const e = node(); G.layers.push(e); return e; } }, hop: async q => { if (!G.shows) Object.assign(me, { x: q.x, y: q.y, z: q.z }); }, show: async f => { G.shows++; try { return await f(); } finally { G.shows--; } } };
  const run = createRun(X, { busy: () => G.busy, state: () => fresh(p.tales.rose, G.now), elowen: async w => figure({ w }, .5, 1.6, 0xffffff) });
  return { run, G, me, p, X, get s() { return fresh(p.tales.rose, G.now); }, to(q, dz = 0) { me.x = q.x; me.z = q.z + dz; me.y = q.y || lawn(me.x, me.z); }, async go(sec, stop) { for (let n = 0; n < sec * 20; n++) { G.now += 50; run.update(.05); run.late(.05); await new Promise(r => later(r, 1)); if (stop?.()) return true; } return !stop; },
    end() { run.dispose(); assert.equal(C.solids.length, solids, 'solids left'); assert.equal(S.w.scene.children.length, scene, 'things left in the scene'); } };
}
test('the whole story, from her first yawn to the forest awake and back to dusk', async () => {
  const W = stand(null, PLACES.sleep), press = async id => { assert.ok(await W.go(20, () => W.run.near?.id === id), `the button ${id}, not ${W.run.near?.id}`); W.run.near.use(); };
  await press('lift'); assert.ok(await W.go(5, () => W.s.s === STEP.carry)); W.to(PLACES.bed); await press('bed'); assert.ok(await W.go(5, () => W.s.s === STEP.candles));
  for (let i = 0; i < 5; i++) { W.to(PLACES.candles[i]); await press('light' + i); assert.ok(await W.go(5, () => W.s.c & 1 << i)); } W.to(PLACES.bed); await press('dream'); assert.ok(await W.go(5, () => W.run.act === 'dream' && W.me.y > 30)); assert.ok(W.run.run, 'nobody starts a fight here');
  await W.go(16); assert.equal(W.s.s, STEP.dream, 'only who climbs gets there'); W.to(PLACES.arena); W.me.ground = W.run.parts.dream.climb.floor; assert.ok(await W.go(40, () => W.s.s === STEP.boss)); assert.ok(W.me.y > 70); await press('boss'); await W.go(5); assert.equal(W.s.s, STEP.boss, 'her stand-in opens no door'); assert.ok(threadFell({ p: W.p, now: W.G.now, part() {} }, { won: true, giant: 'uninvited' })); W.to(PLACES.chair); await press('chair');
  assert.ok(await W.go(30, () => W.run.scene)); assert.ok(await W.go(60, () => !W.run.scene)); await W.go(1); assert.equal(W.run.awake, 1); assert.equal(W.run.parts.forest.k, 1); assert.equal(W.run.near?.id === 'talk' || W.me.y < 5, true);
  W.G.now += DAY - DUSK / 2 - 60000; await W.go(12); assert.ok(W.run.awake > .3 && W.run.awake < .7, 'it goes down softly: ' + W.run.awake); W.G.now += DUSK; await W.go(12); assert.equal(W.run.awake, 0); assert.equal(W.s.s, STEP.sleep); assert.equal(W.s.n, 1); W.to(PLACES.sleep); await press('lift'); W.end();
});
test('a friend whose forest is awake wakes yours, and it goes to sleep again without a jump', async () => {
  const W = stand(null, PLACES.meadow); await W.go(21); W.X.parts.friends = { figs: new Map([['a', { P: { rose: T0 + DAY } }]]) }; await W.go(2); const k = W.run.awake; assert.ok(k > 0 && k < 1); await W.go(9); assert.equal(W.run.awake, 1); W.X.parts.friends = null; await W.go(2); assert.ok(W.run.awake > .5); await W.go(9); assert.equal(W.run.awake, 0); W.end();
});
test('you leave in the middle of a film: everything is given back', async () => {
  const W = stand({ n: 1, base: T0, until: T0 + DAY }, PLACES.meadow); const over = W.run.show('both'); assert.ok(await W.go(30, () => W.run.scene)); W.end(); await over; assert.ok(!W.run.scene);
});
test('every part keeps the promise at the top of its file, and every word is there in both languages', async () => {
  const NEED = { forest: ['setAwake'], film1: ['play', 'stop'], film2: ['play', 'stop'], dream: ['start', 'stop'], boss: ['start', 'kneel', 'stop'], house: ['set', 'near'], choice: ['set', 'near'], folk: ['set', 'near'], figure: ['play', 'phase', 'sit'], sound: ['load', 'waltz', 'forest', 'play', 'stop'] }; assert.deepEqual(Object.keys(NEED).sort(), [...FILES].sort());
  for (const k in NEED) { const m = await import(`../../web/sky/echo/rose/${k}.js`); assert.equal(typeof m.create, 'function', k); const text = readFileSync(new URL(`../../web/sky/echo/rose/${k}.js`, import.meta.url), 'utf8'); for (const f of [...NEED[k], 'update', 'dispose']) assert.match(text, new RegExp(`\\b${f}\\b`), k + '.' + f); }
  for (const k in WORDS) { assert.equal(WORDS[k].length, 2, k); assert.match(WORDS[k][1], /[\u4e00-\u9fff]/, k); } const all = readdirSync(new URL('../../web/sky/echo/rose/', import.meta.url)).map(f => readFileSync(new URL('../../web/sky/echo/rose/' + f, import.meta.url), 'utf8')).join('\n'); for (const k in WORDS) assert.ok(all.split(`'${k}'`).length > 1, 'nobody says ' + k);
});
