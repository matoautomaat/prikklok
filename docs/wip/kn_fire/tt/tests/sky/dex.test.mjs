// CLOUD GARDEN: the monster book and the name at the top. The counts, the filters, a new kind, what is new, which name is
// shown, and that the book hears of somebody only once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UNMET, MET, CAUGHT, FILTERS, TAG, stateOf, grownOf, countOf, through, noOf, nextOf, againstOf, livesOf, hintOf, starList, markOf, newsOf, giantsOf, chooseTag, worthScan } from '../../web/sky/echo/dex.js';
import { SPECIES, FAMILIES } from '../../web/sky/echo/rules/species.js';
import { STARS, meetingStars, starsOf, withStars } from '../../web/sky/echo/rules/catch.js';
import { emptyState, createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt, wildThen, GRACE, LATE, WINDOW } from '../../web/sky/echo/rules/wilds.js';
import * as homes from '../../web/sky/echo/rules/homes.js';
import { createStore } from '../../web/sky/echo/store.js';
import { createProfile } from '../../web/sky/profile.js';
import { texts } from '../../web/sky/texts.js';
import { ICONS } from '../../web/sky/icons.js';
import { createNametag } from '../../web/sky/echo/nametag.js';

const ids = SPECIES.map(s => s.id), box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const seen = withStars(0, ['seen']), save = o => ({ ...emptyState(), ...o });

test('met, caught or not met: from what the save already knows, also an old one', () => {
  const s = save({ book: { [ids[0]]: 1, [ids[1]]: 3 }, pages: { [ids[0]]: seen, [ids[2]]: seen, [ids[5]]: withStars(0, ['seen', 'caught']) }, trust: { [ids[3]]: 0.2 }, spar: { [ids[4]]: 1 }, creatures: [{ id: 'c1', species: ids[6], stage: 1 }] });
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(i => stateOf(s, ids[i])), [CAUGHT, CAUGHT, MET, MET, MET, CAUGHT, CAUGHT, UNMET]); assert.ok(grownOf(s, ids[1]) && grownOf(s, ids[6]) && !grownOf(s, ids[0]));
  const old = save({ book: { [ids[0]]: 1 } }); delete old.pages; delete old.trust; delete old.spar; assert.equal(stateOf(old, ids[0]), CAUGHT); assert.equal(stateOf(old, ids[1]), UNMET); assert.equal(stateOf(null, ids[0]), UNMET);
});

test('the counts are always the whole book, and every filter shows as many as it says', () => {
  for (const s of [save({}), save({ pages: { [ids[2]]: seen }, book: { [ids[0]]: 1, [ids[4]]: 5 } }), save({ book: Object.fromEntries(ids.map(id => [id, 3])) })]) {
    const n = countOf(s); assert.equal(n.all, SPECIES.length); assert.equal(n.unmet + n.met + n.caught, n.all); assert.equal(n.seen, n.met + n.caught);
    for (const f of FILTERS) assert.equal(through(s, f).length, n[f], f); assert.equal(FILTERS.slice(1).flatMap(f => through(s, f)).length, n.all); assert.equal(through(s, 'nonsense').length, n.all);
  }
  assert.deepEqual(countOf(save({})), { all: SPECIES.length, unmet: SPECIES.length, met: 0, caught: 0, seen: 0 });
});

test('a new kind in the list is a new page by itself, with the next number', () => {
  const more = [...SPECIES, { ...SPECIES[0], id: 'newone' }], s = save({ book: { [ids[0]]: 1 } }); assert.equal(countOf(s, more).all, SPECIES.length + 1); assert.equal(countOf(s, more).unmet, countOf(s).unmet + 1); assert.equal(noOf('newone', more), String(more.length).padStart(2, '0')); assert.equal(noOf(ids[0]), '01');
  assert.equal(new Set(ids.map(id => noOf(id))).size, ids.length); assert.equal(nextOf(ids[0], -1, SPECIES), ids.at(-1)); assert.equal(nextOf(ids.at(-1), 1, SPECIES), ids[0]); assert.equal(nextOf('x', 1, SPECIES), null); assert.equal(nextOf(ids[0], 1, [SPECIES[0]]), null);
  const nl = texts('nl'), zh = texts('zh'); for (const k of ['dex', 'tab.twelve', ...FILTERS.map(f => 'dex.f.' + f)]) for (const t of [nl, zh]) assert.ok(t.has(k) && !/twaalf|十二|\d/.test(t(k)), 'no fixed number in ' + k);
});

test('every kind has a hint before you meet it, without its name, and what it is strong against', () => {
  const nl = texts('nl'); for (const k of SPECIES) {
    const h = hintOf(k); assert.ok(h.area && nl.has('area.' + h.area), k.id); assert.ok(!(h.time && h.weather)); if (h.time) assert.ok(nl.has('time.' + h.time)); if (h.weather) assert.ok(nl.has('weather.' + h.weather)); assert.ok(livesOf(k).areas.length, k.id);
    const a = againstOf(k.family); if (k.family === 'dusk') assert.deepEqual(a, { strong: null, weak: null }); else { assert.equal(FAMILIES[k.family].beats, a.strong); assert.equal(FAMILIES[a.weak].beats, k.family); }
  }
  const page = withStars(0, ['seen', 'night']), l = starList(page); assert.equal(l.length, STARS.length); assert.equal(l.filter(q => q.on).length, starsOf(page));
});

test('what is new: once, never for an old save, and a family and the whole book when they are full', () => {
  const book = (...l) => save({ book: Object.fromEntries(l.map(id => [id, 1])) }), a = newsOf(book(ids[0]), null); assert.deepEqual([a.fresh, a.families, a.all], [[], [], false]); // no mark yet: everything counts as shown
  const mark = markOf(save({})), b = newsOf(save({ pages: { [ids[1]]: seen }, book: { [ids[0]]: 1 } }), mark); assert.deepEqual(b.fresh, [{ id: ids[0], state: CAUGHT }, { id: ids[1], state: MET }]); assert.equal(newsOf(save({ pages: { [ids[1]]: seen }, book: { [ids[0]]: 1 } }), b.mark).fresh.length, 0);
  assert.deepEqual(newsOf(save({ book: { [ids[0]]: 1, [ids[1]]: 1 } }), b.mark).fresh, [{ id: ids[1], state: CAUGHT }], 'from met to caught is new again');
  const fam = SPECIES.filter(q => q.family === 'ember').map(q => q.id), c = newsOf(book(...fam), markOf(book(...fam.slice(1)))); assert.deepEqual(c.families, ['ember']); assert.equal(c.all, false);
  const all = newsOf(book(...ids), markOf(book(...ids.slice(1)))); assert.equal(all.all, true); assert.equal(newsOf(book(...ids), all.mark).all, false); const more = [...SPECIES, { ...SPECIES[0], id: 'newone' }]; assert.equal(markOf(book(...ids), more).all, 0); assert.equal(newsOf(save({ book: Object.fromEntries(more.map(q => [q.id, 1])) }), all.mark, more).all, true, 'a longer book can be full once more');
});

test('the mark stays on this phone, and nonsense in it does no harm', () => {
  const m = box(), a = createProfile('a', m); assert.equal(a.dex, null); a.setDex(markOf(save({ book: { [ids[0]]: 1 } }))); assert.deepEqual(createProfile('a', m).dex, { kinds: { [ids[0]]: 2 }, families: [], all: 0 });
  m.setItem('sky.save.b', '{"dex":{"kinds":{"x":9,"y":1},"families":7,"all":"q"}}'); assert.deepEqual(createProfile('b', m).dex, { kinds: { y: 1 }, families: [], all: 0 }); m.setItem('sky.save.c', '{"dex":[1]}'); assert.equal(createProfile('c', m).dex, null);
});

test('the giants: nothing without their rules, and their own count when they are there', () => {
  assert.deepEqual(giantsOf(null, save({})), []); assert.deepEqual(giantsOf({}, save({})), []); const g = { GIANTS: [{ id: 'one', family: 'ember', name: ['Een', '一'], level: 20 }, { id: 'two', name: ['Twee', '二'] }, { id: 'three' }, { id: 'later', live: false }] };
  const l = giantsOf(g, save({ giants: { one: { n: 1 }, two: { n: 0, seen: true } } })); assert.deepEqual(l.map(q => q.state), [CAUGHT, MET, UNMET]); assert.deepEqual(l.map(q => q.no), ['01', '02', '03']); assert.equal(countOf(save({ giants: { one: { n: 1 } } })).caught, 0);
});

// ---- the name at the top
const at = (id, d, side = 0, ok = true) => ({ id, d, side, seen: ok }), start = () => ({ id: null, at: 0, last: 0 });

test('one name: the nearest before you, not behind a wall, and it does not jump', () => {
  const m = start(); assert.equal(chooseTag([], m, 0), null); assert.equal(chooseTag([at('a', TAG.far + 0.5)], m, 0), null, 'too far'); assert.equal(chooseTag([at('a', 4, 0, false)], m, 0), null, 'behind a wall');
  assert.equal(chooseTag([at('a', 8), at('b', 5)], m, 1).id, 'b'); for (let i = 0; i < 40; i++) assert.equal(chooseTag([at('a', 5 + Math.sin(i) * 0.8), at('b', 5 + Math.cos(i) * 0.8)], m, 1 + i * 0.2).id, 'b', 'two that walk about beside each other');
  assert.equal(chooseTag([at('a', 2), at('b', 7)], m, 20).id, 'a', 'much nearer: that one'); assert.equal(chooseTag([at('a', 7), at('b', 2)], m, 20.4).id, 'a', 'but not at once'); assert.equal(chooseTag([at('a', 7), at('b', 2)], m, 21.4).id, 'b');
  const n = start(); assert.equal(chooseTag([at('a', 6, 0.95), at('b', 7, 0)], n, 0).id, 'b', 'what you look at goes before what stands at the edge'); assert.equal(chooseTag([at('a', 3, 0.9), at('b', 3.2, 0)], start(), 0, 'a').id, 'a', 'whose button you have goes first');
});

test('it stays a moment after you walked away, and then it is gone', () => {
  const m = start(); chooseTag([at('a', 11)], m, 0); assert.equal(chooseTag([at('a', 13)], m, 1).id, 'a', 'at the border it does not flicker'); assert.equal(chooseTag([at('a', 14)], m, 1.2).id, 'a'); assert.equal(chooseTag([], m, 2.8).away, true); assert.equal(chooseTag([], m, 1 + TAG.after + 0.1), null); assert.equal(m.id, null);
  chooseTag([at('a', 5)], m, 10); assert.equal(chooseTag([at('b', 6)], m, 10.2).id, 'a'); assert.equal(chooseTag([at('b', 6)], m, 10.8).id, 'b', 'somebody else is there: sooner');
});

test('the look at one is worth it only for a star of meeting that is still open', () => { assert.ok(worthScan(0, ['seen', 'day'])); assert.ok(worthScan(seen, ['seen', 'day'])); assert.ok(!worthScan(withStars(0, ['seen', 'day']), ['seen', 'day'])); });

test('the label itself: new only once, the book hears of it once, gone in a fight', async () => {
  const node = tag => { const c = new Set(); return { tag, style: {}, dataset: {}, textContent: '', innerHTML: '', classList: { add: (...l) => l.forEach(q => c.add(q)), remove: (...l) => l.forEach(q => c.delete(q)), toggle: (q, v) => (v ? c.add(q) : c.delete(q)), contains: q => c.has(q) }, setAttribute() {}, append() {}, remove() {}, insertAdjacentHTML() {}, kids: {}, querySelector(q) { return q.startsWith('.') ? null : this.kids[q] ||= Object.assign(node(q), { parentNode: node('p') }); } }; };
  const was = globalThis.document; globalThis.document = { createElement: node }; try {
    const root = node('div'), asked = [], sounds = []; let state = { ...emptyState(), started: true }; const store = { get state() { return state; }, now: () => 1.8e12, do(a, x) { asked.push([a, x.wild]); state = { ...state, pages: { ...state.pages, [x.species]: withStars(0, ['seen', ...meetingStars(1.8e12)]) } }; return Promise.resolve({}); } };
    const E = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1.5, 6, 1], w = { camera: { fov: 60, aspect: 0.5, matrixWorld: { elements: E } } }, me = { x: 0, y: 0, z: 0 }, one = (id, z, x = 0) => [id, { wild: { id, species: ids[0], level: 3, stage: 0 }, B: { body: {} }, b: { x, y: 0, z, h: 0.6 } }], list = new Map([one('h.0.1', -4)]), C = { near: () => [] };
    const N = createNametag({ C, w, me, ui: { acting: null }, audio: { play: k => sounds.push(k) }, store, root, t: texts('nl'), wilds: () => ({ list, near: null }) }), run = (s, on = true) => { for (let i = 0; i < s * 20; i++) N.update(0.05, on); };
    run(1.5); assert.equal(N.now?.id, 'h.0.1'); assert.ok(root.classList.contains('is-near')); assert.deepEqual(asked, [['scan', 'h.0.1']]); assert.deepEqual(sounds, ['pick']); run(5); assert.equal(asked.length, 1); assert.equal(sounds.length, 1);
    list.clear(); list.set(...one('h.0.2', -5)); run(4); assert.equal(N.now?.id, 'h.0.2'); assert.equal(asked.length, 1, 'a second one of the same kind is not new'); assert.equal(sounds.length, 1); run(0.1, false); assert.equal(N.now, null); assert.ok(!root.classList.contains('is-near'));
    run(1); list.clear(); list.set(...one('h.0.3', 20)); run(4); assert.equal(N.now, null, 'behind the lens'); N.dispose();
  } finally { globalThis.document = was; }
});

// ---- the book hears of it
const world = { ...homes }, NOW = 1.8e12;

test('the server: a look writes it down as met, also when it is told late; not for somebody who never was there', async () => {
  const core = createCore(memoryDb(), world), run = (action, args, now = NOW) => core.run({ staff: 'p', name: 'p', action, args, now }); await run('start', { species: 'bambas' });
  const w = wildsAt(NOW, homes.HOMES).find(q => q.species !== 'bambas'), a = await run('scan', { wild: w.id, species: w.species }); assert.equal(stateOf(a, w.species), MET); assert.ok(a.pages[w.species] & 1);
  const late = wildsAt(NOW, homes.HOMES).find(q => q.species !== 'bambas' && q.species !== w.species); if (late) { const b = await run('scan', { wild: late.id }, NOW + 5 * 36e5); assert.equal(stateOf(b, late.species), MET, 'five hours later'); assert.equal(wildThen(late.id, NOW + 36e5, homes.HOMES).species, late.species); }
  await assert.rejects(run('scan', { wild: w.id }, NOW + LATE + WINDOW * 2), e => e.code === 'gone'); assert.equal(wildThen(w.id, NOW - WINDOW * 3, homes.HOMES), null, 'not before it was there'); await assert.rejects(run('scan', { wild: 'nowhere.0.1' }), e => e.code === 'gone'); for (const x of [null, 7, '', 'a.b.c', '.'.repeat(50)]) assert.equal(wildThen(x, NOW, homes.HOMES), null); assert.ok(GRACE < LATE);
});

test('without a connection it stands in the book at once, and is told later', async () => {
  const m = box(), sent = []; let up = true; const core = createCore(memoryDb(), world), call = async (action, args) => { if (!up) throw Object.assign(new Error('network'), { code: 'network' }); sent.push(action); return core.run({ staff: 'q', name: 'q', action, args, now: NOW }); };
  const S = createStore({ call, id: 'q', store: m, C: null, clock: () => NOW, patience: [5, 5] }); await S.do('hello'); await S.do('start', { species: 'bambas' }); up = false; const w = wildsAt(NOW, homes.HOMES).find(q => q.species !== 'bambas');
  const p = S.do('scan', { wild: w.id, species: w.species }); assert.equal(stateOf(S.state, w.species), MET, 'at once'); assert.equal(stateOf(createStore({ call, id: 'q', store: m, C: null, clock: () => NOW, patience: [5, 5] }).state, w.species), UNMET); up = true; await p; assert.ok(sent.includes('scan')); assert.equal(stateOf(S.state, w.species), MET); S.close();
});

test('every word and picture the new parts ask for is there', () => {
  const nl = texts('nl'); for (const f of ['book_dex.js', 'nametag.js']) { const src = readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8'); for (const m of src.matchAll(/(?<![\w.$])t\('([\w.]+)'/g)) assert.ok(nl.has(m[1]) || m[1].endsWith('.'), `${f}: ${m[1]}`); for (const m of src.matchAll(/(?<![\w.])icon\('(\w+)'/g)) assert.ok(ICONS.includes(m[1]), `${f}: picture ${m[1]}`); }
  for (const k of ['lamp0', 'lamp1', 'ask', 'crown', 'paw']) assert.ok(ICONS.includes(k), k); for (const s of [1, 2]) assert.ok(nl.has('dex.is.' + s)); for (const f of FILTERS) assert.ok(nl.has('dex.f.' + f) && (f === 'all' || nl.has('dex.none.' + f)), f);
});
