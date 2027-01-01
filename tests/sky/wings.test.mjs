// PRINCESS WINGS: the list, whose they are, what an old page does with them, how large they are, and that they change nothing in the way you fly.
//   node --test tests/sky/wings.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { WINGS, WING_ID, mine, cleanWing, wingsOf, allowedWing } from '../../web/sky/wings/list.js';
import { DRAWN, sheets, place, edge } from '../../web/sky/wings/shape.js';
import { wingTap, wingRow, wingHow, tryOn, ROWS } from '../../web/sky/wings/page.js';
import { icon, ICONS } from '../../web/sky/icons.js';
import { texts } from '../../web/sky/texts.js';
import { createInput } from '../../web/sky/input.js';
import { TALES } from '../../web/sky/echo/rules/tales.js';
const at = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('every pair has two names, says how you get it, and has a drawing of its own', () => {
  assert.equal(new Set(WINGS.map(q => q.id)).size, WINGS.length);
  for (const q of WINGS) { for (const k of ['name', 'from', ...(q.soon ? [] : ['how'])]) { assert.equal(q[k].length, 2, q.id + ' ' + k); assert.match(q[k][1], /[\u4e00-\u9fff]/); } assert.ok(q.mine || TALES.some(t => t.id === q.tale), q.id); }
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
  const S = { tales: { snow: { n: 1 } } }; assert.deepEqual(wingTap('ice', {}, {}, ''), { ask: 'w:ice', near: 'wings' }); assert.deepEqual(wingTap('ice', {}, {}, 'w:ice'), { ask: '', near: null });
  assert.deepEqual(wingTap('ice', {}, S, '').look, { wing: 'ice' }); assert.deepEqual(wingTap('ice', { wing: 'ice' }, S, '').look, { wing: '' }); assert.equal(wingTap('nobody', {}, S, ''), null);
  assert.match(wingRow({ wing: 'ice' }, S, '', o => o[0], String), /aria-pressed="true"/); assert.match(wingRow({}, {}, '', o => o[0], String), /is-shut/);
});
test('open they are about 2.4 m across, folded they lie on the back; left is left', () => {
  for (const id of Object.keys(DRAWN)) for (const n of [6, 8]) {
    const G = sheets(id, n), pos = new Float32Array(G.n * 3), nor = new Float32Array(G.n * 3), tips = [[0, 0, 0], [0, 0, 0]], pose = o => { place(G, { open: 0, beat: [0, 0], tuck: 0, sway: 0, t: 0, ...o }, { at: [.062, .10, -.128], size: 1, fold: .1 }, pos, nor, tips); assert.ok(pos.every(Number.isFinite) && nor.every(Number.isFinite), id); };
    pose({ open: 1 }); const w = tips[0][0] - tips[1][0]; assert.ok(w > 1.8 && w < 3, `${id}: tips ${w}`); assert.ok(edge(id, 0).length > 20 && edge(id, 1).length > 20);
    pose({}); for (const [x, y, z] of tips) assert.ok(Math.abs(x) < .55 && y < .2 && z < 0, `${id}: folded tip ${x} ${y} ${z}`); pose({ open: 1, beat: [.5, .5] }); const front = tips[0][2]; pose({ open: 1, beat: [-.5, -.5] }); assert.ok(front > tips[0][2], id + ': a beat goes to the front');
  }
});
test('the eight whose big story is still to come: in the row with a lock, never worn, by nobody, not from a friend either', () => {
  const all = { tales: { snow: { n: 1 }, ...Object.fromEntries(TALES.map(q => [q.id, 99])) } }, soon = WINGS.filter(q => q.soon); assert.equal(WINGS.length, 10); assert.equal(soon.length, 8); assert.deepEqual(wingsOf(all), ['ice'], 'her small tale alone gives no rose wings'); assert.deepEqual(wingsOf({ tales: { rose: { n: 1 } } }), ['thorn']);
  for (const q of soon) { assert.equal(cleanWing(q.id), ''); assert.equal(allowedWing({ wing: q.id }, all).wing, ''); const r = wingTap(q.id, {}, all, ''); assert.equal(r.look, undefined); assert.equal(r.near, 'wings'); for (const i of [0, 1]) assert.ok(wingHow('w:' + q.id, all, o => o[i]).includes(q.name[i])); }
  const html = wingRow({}, all, '', o => o[0], String); assert.equal(html.split('is-shut').length - 1, ROWS.length - 1); for (const q of ROWS) assert.ok(html.includes(q.name[0]));
});
test('trying one on: only your own figure, only while its line is open, and what you wear stays what it was', () => {
  const c = { look: { wing: 'ice' } }, seen = [], w = { people: { list: new Map([['me', c]]), dress: (o, l) => seen.push([o.trying, l.wing]) } }; tryOn(w, 'w:thorn'); tryOn(w, 'w:thorn'); tryOn(w, ''); assert.deepEqual(seen, [['thorn', 'ice'], ['', 'ice']]); tryOn(null, 'w:thorn'); tryOn({ people: { list: new Map() } }, '');
  const y = at('echo/you.js'); assert.match(y, /leave\(\) \{ unmirror\(\); tryOn\(ctx\.w, ask = ''\)/); assert.match(y, /open\(f\) \{[^}]*tryOn\(ctx\.w, ''\)/); assert.doesNotMatch(at('echo/together.js'), /\.trying/);
});
test('a tale of steps gives its wings when every step is done; the table says the same number as the rules', async () => {
  const { TALE } = await import('../../web/sky/echo/rules/tales.js'); for (const q of WINGS) { assert.ok(TALE[q.tale], q.id); if (!q.mine && !q.soon) assert.equal(q.steps, TALE[q.tale].steps.length, q.id); }
  const has = mine({ id: 'x', tale: 'frog', steps: TALE.frog.steps.length }); assert.equal(has({ tales: { frog: TALE.frog.steps.length } }), true); for (const s of [null, {}, { tales: { frog: 1 } }]) assert.equal(has(s), false); assert.equal(mine({ id: 'x', tale: 'frog' })({ tales: { frog: 9 } }), false);
});
test('on an animal you see no wings and no umbrella; somebody in your arms: no lying on the wind', () => {
  assert.match(at('people.js'), /c\.wings\.away = c\.behind > 0/); assert.match(at('people.js'), /air && !c\.mounted && !\(c\.wings && !c\.wings\.away\)/); assert.match(at('people.js'), /c\.mounted = false; extra\?\.body/); assert.match(at('people.js'), /visible = !c\.before && !c\.mounted/); assert.match(at('people.js'), /!extra\.body && !c\.full/); assert.match(at('wings/wings.js'), /&& !w\.away/); assert.match(at('echo/ride_sit.js'), /c\.mounted = true/); assert.match(at('main.js'), /parts\.ride\?\.on \? 'jump'/);
});
test('the moment waits for her films, a question and the tea', () => assert.match(at('wings/moment.js'), /snow\?\.film \|\| parts\.snow\?\.asks \|\| parts\.snow\?\.tea\?\.busy/));
test('the card does not come while somebody lies in your arms', () => { const l = at('main.js').split('\n').find(q => q.includes('peace = () =>')); assert.ok(l); assert.match(l.slice(l.indexOf('peace = () =>')), /!parts\.carry\?\.on/); });
test('small: a pair is one drawing of a few hundred triangles', () => { for (const id of Object.keys(DRAWN)) { assert.ok(sheets(id, 8).index.length / 3 <= 512, id); assert.ok(sheets(id, 6).index.length / 3 <= 288, id); } });
test('only a look: nothing in how you move knows them, and the service neither', () => {
  for (const f of ['sim.js', 'camera.js', 'echo/ride_move.js']) assert.doesNotMatch(at(f), /\bwings?\b.*look|look\.wing|c\.wings/, f);
  for (const f of readdirSync(new URL('../../web/sky/echo/rules/', import.meta.url))) if (f.endsWith('.js')) assert.doesNotMatch(at('echo/rules/' + f), /wings\/list|look\.wing\b/, f);
});
test('friends get it with your look, and what they send is cleaned', async () => {
  assert.match(at('echo/together.js'), /cleanWing\(l\.wing\)/); assert.match(at('profile.js'), /cleanWing\(l\.wing\)/);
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

test('her story taken away on the service: the moment of her wings comes once more, and nothing else is forgotten', async t => {
  const { createProfile, wingsAgain } = await import('../../web/sky/profile.js'), { createStore } = await import('../../web/sky/echo/store.js'), { emptyState } = await import('../../web/sky/echo/rules/core.js'), { createMoment } = await import('../../web/sky/wings/moment.js');
  const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; }, phone = box(), save = createProfile('a', phone), own = { ice: 5, snow: { n: 1 } }; let tales = own, line = true, rev = 1; const lines = [];
  save.tell('hello.first'); save.tell('wing.ice'); const page = async () => { const s = createStore({ call: async action => { if (!line) throw Object.assign(new Error('network'), { code: 'network' }); return { ...emptyState(), rev: ++rev, now: Date.now(), all: true, creatures: [], started: true, tales }; }, id: 'a', store: phone, patience: [5] }); s.on((st, what) => { lines.push(Object.keys(what).join()); wingsAgain(save, st, what.answer); }); await s.open(60); return s; };
  const made = [], el = () => { const c = new Set(), e = { dataset: {}, style: {}, classList: { add: k => c.add(k), remove: k => c.delete(k), toggle() {} }, setAttribute() {}, addEventListener() {}, append() {}, remove() {} }; made.push(e); return e; };
  globalThis.document = { createElement: el, head: el() }; globalThis.requestAnimationFrame = f => f(); t.after(() => { delete globalThis.document; delete globalThis.requestAnimationFrame; });
  const cards = async s => { made.length = 0; const M = createMoment({ store: s, save, w: { people: { dress() {} }, fx: {} }, you: { root: { position: { x: 0, y: 0, z: 0 } }, wings: {} }, ui: { say() {} }, root: el(), p: {}, lang: 'en', quiet: () => true, parts: {}, audio: {} }); for (let i = 0; i < 4; i++) { M.look(1.2); await new Promise(r => setTimeout(r)); } M.dispose(); return made.filter(e => e.className === 'wg-card').length; };
  let s = await page(); assert.ok(save.told('wing.ice'), 'hers and told'); assert.equal(await cards(s), 0, 'no card'); s.close();
  line = false; phone.setItem('echo.state.a', 'null'); s = await page(); assert.equal(s.state.tales.snow, undefined, 'the empty state of the start'); assert.ok(save.told('wing.ice'), 'no line, nothing known: the mark stays'); wingsAgain(save, s.state, { coins: 3 }); assert.ok(save.told('wing.ice'), 'an answer about something else'); s.close();
  line = true; tales = {}; s = await page(); assert.ok(!save.told('wing.ice'), 'her story is gone, and the mark with it'); assert.ok(save.told('hello.first'), 'nothing else'); assert.ok(!createProfile('a', phone).told('wing.ice'), 'kept on the phone'); assert.equal(await cards(s), 0, 'not hers yet: no card'); s.close();
  tales = own; s = await page(); assert.equal(await cards(s), 1, 'earned again: the card'); assert.equal(await cards(s), 0, 'once'); assert.ok(save.told('wing.ice')); s.close();
});
test('the page listens before the first answer of the service', () => { const m = at('main.js'); assert.ok(m.indexOf('wingsAgain(save, s, what.answer)') > 0 && m.indexOf('wingsAgain(save, s, what.answer)') < m.indexOf('store.open()')); });
test('her wings and `Quest complete` never lie on top of each other: each waits for the other', async () => {
  const { createMoment } = await import('../../web/sky/wings/moment.js'), made = [], doc = globalThis.document, el = () => ({ className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, append() {}, remove() {}, addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [], setAttribute() {}, textContent: '', innerHTML: '' });
  globalThis.document = { createElement: () => { const e = el(); made.push(e); return e; }, head: el(), body: el() }; globalThis.requestAnimationFrame = f => f();
  try { const parts = { quest: { card: true } }, M = createMoment({ store: { state: { tales: { snow: { n: 1 } } } }, save: { told: () => false, tell() {}, look: {} }, w: { people: { dress() {} }, fx: {} }, you: { root: { position: { x: 0, y: 0, z: 0 } }, wings: {} }, ui: { say() {} }, root: el(), p: {}, lang: 'en', quiet: () => true, parts, audio: {} }), cards = () => made.filter(e => e.className === 'wg-card').length, run = async n => { for (let i = 0; i < n; i++) { M.look(1.2); await new Promise(r => setTimeout(r)); } };
    await run(6); assert.equal(cards(), 0); assert.ok(!M.on); parts.quest.card = false; await run(4); assert.ok(M.on || cards() > 0, 'then it comes'); M.dispose(); } finally { globalThis.document = doc; delete globalThis.requestAnimationFrame; }
  assert.match(at('main.js').split('\n').find(l => l.includes("need_('quest'")), /calm: \(\) => [^,]*!parts\.gift\?\.on/);
});
