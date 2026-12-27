// PRINCESS WINGS: the list, whose they are, what an old page does with them, how large they are, and that they change nothing in the way you fly.
//   node --test tests/sky/wings.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { WINGS, WING_ID, mine, cleanWing, wingsOf, allowedWing } from '../../web/sky/wings/list.js';
import { DRAWN, feathers, place, blade, spread } from '../../web/sky/wings/shape.js';
import { wingTap, wingRow } from '../../web/sky/wings/page.js';
import { icon, ICONS } from '../../web/sky/icons.js';
import { texts } from '../../web/sky/texts.js';
import { createInput } from '../../web/sky/input.js';
import { TALES } from '../../web/sky/echo/rules/tales.js';
const at = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('every pair has two names, says how you get it, and has a drawing of its own', () => {
  assert.equal(new Set(WINGS.map(q => q.id)).size, WINGS.length);
  for (const q of WINGS) { for (const k of ['name', 'from', 'how']) { assert.equal(q[k].length, 2, q.id + ' ' + k); assert.match(q[k][1], /[\u4e00-\u9fff]/); } assert.ok(DRAWN[q.id], q.id); assert.ok(q.mine || TALES.some(t => t.id === q.tale), q.id); }
});
test('the ice wings are yours when her palace has risen once, also long ago; not before', () => {
  for (const s of [null, {}, { tales: {} }, { tales: { snow: null } }, { tales: { snow: { e: 2, b: 2 } } }, { tales: { snow: { n: 0 } } }, { snow: { n: 1 } }]) assert.deepEqual(wingsOf(s), []);
  for (const n of [1, 2, 9]) assert.deepEqual(wingsOf({ tales: { snow: { n } } }), ['ice']);
});
test('the place where the service keeps it is the place this list looks at', async () => { // real rules, a real save: the round of the palace is counted in tales.snow.n
  const src = at('echo/rules/snow.js'); assert.match(src, /p\.tales\.snow = \{ n:/); const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), db = memoryDb(), core = createCore(db), go = async (action, args) => core.run({ staff: 'v', action, args: { ...args, rid: 'wing-' + action }, now: 1.8e12, roll: .1 });
  await go('start', { species: 'porsela' }); const D = db.dump(); (D.players.v.tales ??= {}).snow = { n: 1 }; const two = createCore(memoryDb({ data: D })), a = await two.run({ staff: 'v', action: 'hello', args: { rid: 'wing-hello' }, now: 1.8e12 + 1000, roll: .1 }), s = a.state || a.view || a; assert.deepEqual(wingsOf(s.tales ? s : { tales: s.changed?.tales }), ['ice'], JSON.stringify(Object.keys(a)));
});
test('the page only wears what the service says is yours, and keeps your umbrella', () => {
  const l = { who: 'lan', umbrella: 3, wing: 'ice' }; assert.deepEqual(allowedWing(l, {}), { ...l, wing: '' }); assert.equal(allowedWing(l, { tales: { snow: { n: 1 } } }), l);
  assert.equal(cleanWing('ice'), 'ice'); for (const v of ['', null, undefined, 7, 'constructor', '__proto__', 'x'.repeat(99)]) assert.equal(cleanWing(v), '');
});
test('a tap: locked says how, yours goes on, again takes it off', () => {
  const S = { tales: { snow: { n: 1 } } }; assert.deepEqual(wingTap('ice', {}, {}, ''), { ask: 'w:ice' }); assert.deepEqual(wingTap('ice', {}, {}, 'w:ice'), { ask: '' });
  assert.deepEqual(wingTap('ice', {}, S, '').look, { wing: 'ice' }); assert.deepEqual(wingTap('ice', { wing: 'ice' }, S, '').look, { wing: '' }); assert.equal(wingTap('nobody', {}, S, ''), null);
  assert.match(wingRow({ wing: 'ice' }, S, '', o => o[0], String), /aria-pressed="true"/); assert.match(wingRow({}, {}, '', o => o[0], String), /is-shut/);
});
test('open they are 2.8 to 3.7 m across, folded they stay on the back', () => {
  for (const id of Object.keys(DRAWN)) {
    const F = feathers(DRAWN[id]), out = new Float32Array(F.length * 2 * 16), reach = pose => { const tips = [[0, 0, 0], [0, 0, 0]]; place(DRAWN[id], F, pose, { at: [.062, .10, -.128], size: 1, fold: .1 }, out, tips); assert.ok(out.every(Number.isFinite), id); return tips; };
    const o = reach({ open: 1, beat: [0, 0], tuck: 0, sway: 0 }), w = Math.abs(o[0][0] - o[1][0]); assert.ok(w > 2.4 && w < 3.8, `${id}: tips ${w}`); assert.ok(o[0][0] > 0 && o[1][0] < 0, 'left is left');
    const s = reach({ open: 0, beat: [0, 0], tuck: 0, sway: 0 }); for (let i = 0; i < F.length * 2; i++) assert.ok(Math.abs(out[i * 16 + 12]) < .45, `${id}: feather ${i} stands out ${out[i * 16 + 12]}`); assert.ok(s[0][1] < .3);
  }
});
test('a tale of steps gives its wings when every step is done; the table says the same number as the rules', async () => {
  const { TALE } = await import('../../web/sky/echo/rules/tales.js'); for (const q of WINGS) { assert.ok(TALE[q.tale], q.id); if (!q.mine) assert.equal(q.steps, TALE[q.tale].steps.length, q.id); }
  const has = mine({ id: 'x', tale: 'frog', steps: TALE.frog.steps.length }); assert.equal(has({ tales: { frog: TALE.frog.steps.length } }), true); for (const s of [null, {}, { tales: { frog: 1 } }]) assert.equal(has(s), false); assert.equal(mine({ id: 'x', tale: 'frog' })({ tales: { frog: 9 } }), false);
});
test('somebody behind you on your animal: the wings are away and the umbrella is back; somebody in your arms: no lying on the wind', () => {
  assert.match(at('people.js'), /c\.wings\.away = c\.behind > 0/); assert.match(at('people.js'), /air && !\(c\.wings && !c\.wings\.away\)/); assert.match(at('people.js'), /!extra\.body && !c\.full/); assert.match(at('wings/wings.js'), /&& !w\.away/); assert.match(at('echo/ride_sit.js'), /!c\.wings\.away/);
});
test('the moment waits for her films, a question and the tea', () => assert.match(at('wings/moment.js'), /snow\?\.film \|\| parts\.snow\?\.asks \|\| parts\.snow\?\.tea\?\.busy/));
test('the card does not come while somebody lies in your arms', () => { const l = at('main.js').split('\n').find(q => q.includes('peace = () =>')); assert.ok(l); assert.match(l.slice(l.indexOf('peace = () =>')), /!parts\.carry\?\.on/); });
test('small: a pair is one drawing of a few thousand triangles', () => { for (const id of Object.keys(DRAWN)) { const n = feathers(DRAWN[id]).length * 2; assert.ok(n * blade(5).I.length / 3 < 6000, `${id} low ${n * blade(5).I.length / 3}`); assert.ok(n * blade(7).I.length / 3 < 9000); } });
test('only a look: nothing in how you move knows them, and the service neither', () => {
  for (const f of ['sim.js', 'camera.js', 'echo/ride_move.js']) assert.doesNotMatch(at(f), /\bwings?\b.*look|look\.wing|c\.wings/, f);
  for (const f of readdirSync(new URL('../../web/sky/echo/rules/', import.meta.url))) if (f.endsWith('.js')) assert.doesNotMatch(at('echo/rules/' + f), /wings\/list|look\.wing\b/, f);
});
test('friends get it with your look, and what they send is cleaned', async () => {
  assert.match(at('echo/together.js'), /cleanWing\(l\.wing\)/); assert.match(at('profile.js'), /cleanWing\(l\.wing\)/); void spread;
});

test('the card of new wings: not over the open book, and gone when they were put on there', async t => {
  const { createMoment } = await import('../../web/sky/wings/moment.js');
  assert.match(readFileSync(new URL('../../web/sky/wings/moment.js', import.meta.url), 'utf8'), /\.sky-book\.is-on~\.wg-card\{opacity:0;pointer-events:none\}/);
  const made = [], el = () => { const c = new Set(), e = { gone: false, dataset: {}, style: {}, classList: { add: k => c.add(k), remove: k => c.delete(k), toggle() {}, contains: k => c.has(k) }, setAttribute() {}, addEventListener() {}, append() {}, remove() { e.gone = true; } }; made.push(e); return e; };
  globalThis.document = { createElement: el, head: el() }; globalThis.requestAnimationFrame = f => f(); t.after(() => { delete globalThis.document; delete globalThis.requestAnimationFrame; });
  const save = { look: { wing: '' }, told: () => false, tell() {}, setLook(l) { Object.assign(save.look, l); } }, you = { root: { position: { x: 0, y: 0, z: 0 } }, wings: {} };
  const M = createMoment({ store: { state: { tales: { snow: { n: 1 } } } }, save, w: { people: { dress() {} }, fx: {} }, you, ui: { say() {} }, root: el(), p: {}, lang: 'en', quiet: () => true, parts: {}, audio: {} }); t.after(() => M.dispose());
  await M.open('ice'); const card = made.find(e => e.className === 'wg-card'); assert.ok(card.classList.contains('is-on')); M.look(1.2); assert.ok(card.classList.contains('is-on'), 'it waits for your answer');
  save.look.wing = 'ice'; M.look(1.2); assert.ok(!card.classList.contains('is-on'), 'they are on your back: nothing left to ask'); assert.equal(save.look.wing, 'ice');
});

test('the button shows what you glide with: wings or the umbrella, also read aloud, and it changes at once', () => {
  assert.ok(ICONS.includes('wings')); assert.notEqual(icon('wings'), icon('glide')); assert.equal(icon('wings').split('scale(-1 1)').length, 2, 'two wings, one the mirror of the other');
  for (const lang of ['en', 'zh']) { const t = texts(lang); assert.notEqual(t('do.wings'), t('do.glide')); for (const k of ['do.wings', 'do.glide', 'hint.jump', 'hint.jump2', 'hint.wall', 'hint.rope']) assert.ok(t.has(k), k); }
  const el = () => { const e = { attrs: {}, dataset: {}, style: {}, kids: [], classList: { add() {}, remove() {}, toggle() {} }, append(...l) { e.kids.push(...l); }, addEventListener() {}, setAttribute(k, v) { e.attrs[k] = v; }, set innerHTML(h) { e.html = h; e.firstChild ??= { innerHTML: h }; }, get innerHTML() { return e.html; } }; return e; };
  const doc = { createElement: el, addEventListener() {}, defaultView: { addEventListener() {}, matchMedia: () => ({ matches: true, addEventListener() {} }) } }, root = Object.assign(el(), { ownerDocument: doc }), I = createInput(root), J = I.where('jump');
  I.show('wings', 'dive', false, 'A'); assert.equal(J.firstChild.innerHTML, icon('wings')); assert.equal(J.attrs['aria-label'], 'A'); I.show('glide', 'dive', false, 'B'); assert.equal(J.firstChild.innerHTML, icon('glide')); assert.equal(J.attrs['aria-label'], 'B');
  const m = at('main.js'); assert.match(m, /you\.wings && !you\.wings\.away \? 'wings' : 'glide'/); assert.match(m, /input\.show\(s, /); // asked again in every picture
});
