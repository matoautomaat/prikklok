// The last scene of Sivarre: who goes on tapping must not lose it, one fresh press ends it. And your own pose, the home and the music when the duel is left. No picture here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { untilOver } from '../../web/sky/combat/duel/skip.js'; import { DEATH } from '../../web/sky/combat/duel/table.js'; import { createStance } from '../../web/sky/combat/duel/stance.js';
const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
async function scene(events) { // [second, kind, more]
  let t = 50; const on = {}, T = { addEventListener: (k, f) => { (on[k] ||= new Set()).add(f); }, removeEventListener: (k, f) => on[k].delete(f) }, left = [...events];
  const tap = await untilOver(async ms => { t += ms / 1000; while (left.length && left[0][0] + 50 <= t) { const [, k, m = {}] = left.shift(); for (const f of on[k] || []) f(m); } }, DEATH, T, () => t); assert.ok(Object.values(on).every(s => !s.size), 'still listening'); return { tap, t: t - 50 };
}
const taps = (from, to, each) => Array.from({ length: Math.ceil((to - from) / each) }, (_, i) => [from + i * each, 'pointerdown']);
test('who goes on tapping sees all of it', async () => { for (const each of [.2, .35, .6]) { const r = await scene(taps(.1, 20, each)); assert.equal(r.tap, false, 'every ' + each); assert.ok(r.t >= DEATH - .11); } });
test('a key that is held down ends nothing', async () => { assert.equal((await scene([[.1, 'keydown'], ...Array.from({ length: 300 }, (_, i) => [.6 + i * .04, 'keydown', { repeat: true }])])).tap, false); });
test('a finger that lets go and comes down again is not fresh either', async () => { assert.equal((await scene([[.1, 'pointerdown'], [5, 'pointerup'], [5.3, 'pointerdown']])).tap, false); });
test('one fresh press ends it, but not in the first three seconds', async () => {
  let r = await scene([[1.6, 'pointerdown'], [1.7, 'pointerup'], [2.8, 'pointerdown'], [2.9, 'pointerup']]); assert.equal(r.tap, false); r = await scene([...taps(.1, 2, .3), [4, 'pointerdown']]); assert.equal(r.tap, true); assert.ok(r.t < 4.2); r = await scene([[5, 'keydown']]); assert.equal(r.tap, true);
});
test('thrown, and then the duel is left: nothing of it stays in your body', () => {
  const S = createStance(), F = { hero: { hp: 9, hurled: { low: true } } }, row = new Float64Array(40); for (let i = 0; i < 24; i++) S.step(row, F, null, 0, 1 / 60, 1, .9); assert.ok(S.hand > .5 && S.tossed && S.on > .5, [S.hand, S.tossed, S.on].join());
  S.reset(); assert.equal(S.hand, 0); assert.equal(S.tossed, false); assert.equal(S.on, 0); assert.ok(Object.values(S.feet).every(v => !v), JSON.stringify(S.feet));
  const s = read('combat/view_pose.js'); assert.match(s, /if \(!dueling && \(lunge\.on \|\| lunge\.hand \|\| lunge\.tossed\)\) lunge\.reset\(\)/); assert.match(s, /arms\.clear\(\); lunge\.reset\(\)/); for (const l of s.split('\n')) if (/lunge\.(hand|tossed) [>?]/.test(l)) assert.match(l, /dueling && lunge/);
});
test('you won: its home takes the last scene over at once, and a slow service changes nothing of it', () => {
  const s = read('combat/integration.js'), h = read('echo/skerry/duel.js'); assert.match(s, /result === 'win' && !isDuel\(fell_\)\)[^;]*fallen = models\.get/); assert.match(s, /leave\(result\);[\s\S]{0,400}lair\.fell\?\.\(g\.id\)/); assert.match(s, /giants\.last\(wait\); if \(disposed \|\| duel !== mine\) return;/);
  assert.match(h, /fell\(\) \{ if \(!fighting\) return; fighting = false; lies = 0; mine = true; away = T \+ 60; \}/); assert.match(h, /won\(id, r\) \{ away = /);
});
test('the fight did not begin after all: its music stops', async () => {
  const el = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {} }, querySelector: () => el(), append() {}, remove() {}, addEventListener() {}, removeEventListener() {} }); globalThis.document = { createElement: el, querySelector: () => el(), head: el(), body: el() };
  const { withDuelEntrance } = await import('../../web/sky/combat/duel/entrance.js'), { duelEars } = await import('../../web/sky/combat/duel/ears.js');
  for (const begins of [true, false]) { const audio = {}, ears = duelEars(audio), said = []; ears.stop = () => said.push('stop'); ears.load = ears.tune = () => {};
    const rise = withDuelEntrance({ start() {}, frame() {}, skip() {}, stop() {}, dispose() {} }, { root: el(), zh: false, camera: { aspect: 1 }, cam: { now: { yaw: 0 }, view: null }, me: { x: 0, y: 0, z: 9 }, K: {}, audio, win: null }), B = { duel: true, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, fade() {}, place() {} };
    assert.equal(rise.start({ g: { id: 'sivarre', at: { x: 0, y: 0, z: 0 } }, B, end: () => begins }), true); rise.skip(); assert.deepEqual(said, begins ? [] : ['stop']); }
  delete globalThis.document;
});
test('the game is closed or built again during the last scene: nothing of the duel is put over the new one, and nobody listens any more', async () => {
  const cls = () => { const s = new Set(); return { s, toggle(k, v) { if (v) s.add(k); else s.delete(k); }, add: k => s.add(k), remove: k => s.delete(k) }; };
  for (const way of ['dispose', 'clear', 'stays']) {
    let over = way === 'stays' ? null : false; const on = new Set(), T = { addEventListener: (k, f) => on.add(f), removeEventListener: (k, f) => on.delete(f) }; let n = 0;
    const tap = await untilOver(async () => { if (++n === 30 && over === false) over = true; }, DEATH, T, () => 50 + n / 10, () => !!over); assert.equal(tap, false); assert.equal(on.size, 0); assert.equal(n, way === 'stays' ? Math.ceil(DEATH * 10) : 30, way);
  }
  const s = read('combat/duel/view.js'); assert.match(s, /over = \(\) => gone \|\| F !== f, tap = await untilOver\(wait, DEATH, undefined, undefined, over\); if \(over\(\)\) return;[^\n]*quiet\('after'\)/); assert.match(s, /dispose\(\) \{ gone = true;/);
});
test('a second duel does not know yet how high your feet stand', () => { const S = createStance(); S.feet.y = .09; S.reset(); assert.equal(S.feet.y, undefined); });
test('who floats high over the court has not left it, and who floats away has', async () => {
  const { strayedOut } = await import('../../web/sky/combat/rt_duel.js');
  const home = { x: 180, y: .7, z: -110, yaw: 0 }, F = { primary: { id: 'sivarre', home, x: 180, y: .7, z: -110 }, player: { x: 180, y: 4.4, z: -106 }, hero: { hover: 3, land: .7 }, outside: 0 };
  let out = false; for (let i = 0; i < 600; i++) out ||= strayedOut(F); assert.equal(out, false); F.hero.hover = 0; F.hero.land = null; for (let i = 0; i < 600; i++) out ||= strayedOut(F); assert.equal(out, true, 'on something high: that counts');
});
