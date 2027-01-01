// WOLKENTUIN: the other big stories on the screen (web/sky/echo/rules/quests_more.js): steps in any order, what you did long ago is ticked at once, never more
// than one line, the line of the place where you are, and nobody gets a row of cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS, cardOf, contextOf, lineOf, questAt, questOf } from '../../web/sky/echo/rules/quests.js';
import { PRIZES, takePrize } from '../../web/sky/echo/rules/hero.js';
import { CHOICE, FAIR_ONES, HARD, REST_OF, choiceIn, embersWith } from '../../web/sky/echo/rules/quests_more.js';
import { TALE, TALES } from '../../web/sky/echo/rules/tales.js';
import { FIRST_FOUR, GIANT, GIANTS, KEEP_LORDS } from '../../web/sky/echo/rules/giants.js';
import { SIGNS } from '../../web/sky/echo/quest_sign.js';

const T = 1e12, won = (...l) => Object.fromEntries(l.map(id => [id, { met: 1, n: 1 }])), all = id => TALE[id].steps.length;
const at = (o = {}) => { const told = new Set(o.told || []); return { s: { started: true, giants: {}, tales: {}, guards: {}, ...o.s }, now: T, told: k => told.has(k), areas: o.areas || [], level: o.level ?? 60, land: o.land, area: o.area }; };
const step = (id, o) => { const v = questAt(questOf(id), at(o)); return v && (v.n < 0 ? 'done' : v.steps[v.n].id); }, best = (c, { hidden = [], first = null, last = null } = {}) => lineOf(QUESTS.map(q => [q, questAt(q, c)]).filter(([q, v]) => v && !hidden.includes(q.id)), c, { sought: first, last }), line = (o, w) => best(at(o), w)?.[0].id ?? null, DONE = { snow: { n: 1, e: 2, b: 2, until: 2e12 } } /* she is home and the palace stands */;

test('the princesses: all of them are in it, the one of the land where you are comes first, the one you are helping before that', () => {
  assert.deepEqual([...FAIR_ONES].sort(), TALES.filter(q => q.id !== 'ice' && q.id !== 'thorn').map(q => q.id).sort()); assert.deepEqual(REST_OF, ['ice', 'thorn'], 'these two have a big story of their own');
  assert.equal(step('hidden', { land: 'isles' }), null, 'a new player hears of the snow first'); assert.equal(step('hidden', { land: 'bellwater' }), 'apple'); assert.equal(step('hidden', { land: 'bellwater', s: { tales: { carpet: 1 } } }), 'carpet'); assert.equal(step('hidden', { land: 'castle', s: { tales: { carpet: 1 } } }), 'carpet', 'you are in the middle of helping her'); assert.equal(step('hidden', { land: 'castle' }), 'braid');
  assert.equal(step('hidden', { land: 'castle', told: ['cs.done'] }), 'reader'); assert.equal(step('hidden', { land: 'fair', s: { tales: { sea: 1 } } }), 'sea'); assert.equal(step('hidden', { land: 'fair', s: { tales: DONE } }), 'frog');
  const L = Object.fromEntries(FAIR_ONES.filter(id => id !== 'braid').map(id => [id, all(id)])); assert.equal(step('hidden', { s: { tales: L } }), 'braid'); assert.equal(step('hidden', { s: { tales: L }, told: ['cs.done'] }), 'done');
  assert.equal(step('hidden', { s: { tales: L, guards: { cs_dragon: { n: 1 } } } }), 'done', 'another phone: the service knows it'); assert.equal(step('hidden', { s: { tales: L, guards: { cs_dragon: { n: 1 } } }, told: ['cs.dragon'] }), 'braid', 'the dragon just gave in: she still waits');
});
test('the giants: any order, and the door is the last', () => {
  assert.equal(step('lights', { land: 'isles' }), null); assert.equal(step('lights', { land: 'peak' }), 'nian'); assert.equal(step('lights', { s: { giants: won('nian', 'diepbek') } }), 'krakel'); assert.equal(step('lights', { s: { giants: won(...FIRST_FOUR) } }), GIANTS[4].id); assert.equal(step('lights', { s: { giants: won(...GIANTS.map(g => g.id)) } }), 'done');
  assert.equal(step('lights', { s: { giants: { nian: { met: 1, n: 0, lost: 4 } } } }), 'nian', 'met is not beaten'); for (let i = 0; i < 16; i++) { const l = FIRST_FOUR.filter((_, k) => i >> k & 1), v = questAt(questOf('lights'), at({ land: 'peak', s: { giants: won(...l) } })); assert.equal(v.steps[4].now, l.length === 4); }
});
test('the demon castle: the gate, and four lords', () => {
  assert.equal(step('embers', { land: 'isles' }), null); assert.equal(step('embers', { land: 'castle' }), 'gate'); assert.equal(step('embers', { land: 'castle', areas: ['castle', 'demon'] }), 'knell'); assert.equal(step('embers', { s: { giants: won('knell') } }), 'ozmarel', 'whoever beat one of them came through the gate'); assert.equal(step('embers', { s: { giants: won(...KEEP_LORDS.map(g => g.id)) } }), 'done');
  assert.deepEqual(questOf('embers').steps.slice(1).map(s => s.id), [...KEEP_LORDS.map(g => g.id), 'choose']);
});
test('one line, and the right one', () => {
  assert.equal(line({ land: 'isles' }), 'snow'); assert.equal(line({ land: 'peak' }), 'snow', 'she is there, first her'); const free = { snow: { e: 1, el: 300 } }; assert.equal(line({ land: 'castle', s: { tales: free } }), 'snow', 'while she walks with you'); const went = { snow: { e: 2, el: 0 } };
  assert.equal(line({ land: 'peak', s: { tales: went } }), 'snow', 'on her way home'); assert.equal(line({ land: 'skerry', s: { tales: went } }), 'snow', 'her home'); assert.equal(line({ land: 'skerry', areas: ['sk_rime'], s: { tales: went } }), 'snow'); assert.equal(line({ land: 'castle', area: 'castle' }), 'hidden'); assert.equal(line({ land: 'castle', area: 'demon' }), 'embers'); assert.equal(line({ land: 'fair' }), 'snow'); assert.equal(line({ land: 'haunt' }), 'rose'); assert.equal(line({ land: 'peak', s: { tales: { snow: { n: 1, e: 0, b: 0, until: 0 } } } }), 'lights', 'her story begins again: now the giants'); assert.equal(line({ land: 'peak', level: 22, s: { tales: { snow: { n: 1, e: 0, b: 0, until: 0 } } } }), 'hidden', 'and the drum before the bull of the second time');
  assert.equal(line({ land: 'peak', s: { tales: { soldier: 2 } } }), 'hidden', 'you are helping her'); assert.equal(line({ land: 'peak', s: { tales: { soldier: 2, snow: { e: 0, key: 1 } } } }), 'snow', 'you have the key of the cage');
  assert.equal(line({ land: 'isles', s: { tales: DONE } }), 'hidden'); assert.equal(line({ land: 'isles' }, { hidden: ['snow', 'rose'] }), null); assert.equal(line({ land: 'isles', s: { tales: DONE } }, { first: 'embers' }), 'embers'); assert.equal(line({ land: 'isles', s: { tales: DONE } }, { first: 'embers', hidden: ['embers'] }), 'hidden');
  const old = { land: 'peak', told: ['cs.done'], s: { tales: { ...DONE, ...Object.fromEntries(FAIR_ONES.map(id => [id, all(id)])) }, giants: won(...GIANTS.map(g => g.id), ...KEEP_LORDS.map(g => g.id)) } }; const no = { hidden: ['rose'] }; assert.equal(line(old, no), null); assert.equal(line(old, { ...no, first: 'snow' }), null, 'nothing left: no line');
  for (const q of QUESTS.filter(q => q.modest)) assert.equal(cardOf(q, questAt(q, at(old)), () => false).card, null, 'it was over long ago: quiet');
});
test('the four lights get a card, once', () => { const q = questOf('lights'), told = new Set(['qu.lights.begin']), k = cardOf(q, questAt(q, at({ s: { giants: won(...FIRST_FOUR) } })), s => told.has(s)); assert.deepEqual(k.card, q.cards.door); told.add(k.key); assert.equal(cardOf(q, questAt(q, at({ s: { giants: won(...FIRST_FOUR) } })), s => told.has(s)), null); });
test('texts: two languages, short enough for the line, and no princess is named', () => {
  const names = TALES.flatMap(q => q.who).filter(n => !/princess|公主/.test(n)); for (const q of QUESTS.filter(q => q.modest)) {
    assert.ok(SIGNS[q.sign]); const small = q.steps.flatMap(s => [1, 45].flatMap(level => [{}, Object.fromEntries(FAIR_ONES.map(id => [id, 1])), { carpet: 2 }].map(tales => s.sub(at({ level, s: { tales } }))))), L = [q.title, ...Object.values(q.cards), ...q.steps.map(s => s.text), ...small];
    for (const o of L) { assert.equal(o.length, 2); assert.match(o[0], /^[\x20-\x7e]+$/); assert.match(o[1], /[\u4e00-\u9fff]/); assert.ok(!/[A-Za-z]/.test(o[1])); for (const n of names) assert.ok(!o.join().includes(n), n); } for (const s of q.steps) assert.ok(s.text[0].length < 34 && s.text[1].length < 14, s.id);
  }
  const foe = l => questOf('lights').steps[0].sub(at({ level: l }))[0]; assert.match(foe(5), new RegExp(`Strong foe: level ${GIANT.nian.level}`)); assert.doesNotMatch(foe(34), /Strong/);
});
test('what the screen and the book look at is the same', () => { const save = { told: () => false, areas: ['demon'] }, c = contextOf({ store: { state: { started: true, hero: { level: 20, xp: 0 }, giants: {}, tales: {} }, now: () => T }, save, land: 'castle', area: 'demon' }); assert.equal(best(c)[0].id, 'embers'); assert.equal(best(c)[1].steps[1].now, true); });
test('nobody is sent to a sure defeat: what he can do now comes first, else the level is said calmly', () => {
  assert.equal(HARD, 5); const S = o => ({ land: 'peak', ...o }), k = (o, w) => { const l = best(at(o), w); return l && [l[0].id, l[1].steps[l[1].n].id, l[1].hard]; };
  assert.deepEqual(k(S({ level: 29, s: { tales: DONE } })), ['hidden', 'soldier', 0], 'the giants begin at 34'); assert.deepEqual(k(S({ level: 30, s: { tales: DONE } })), ['lights', 'nian', 0]);
  assert.deepEqual(k(S({ level: 5, s: { tales: DONE } })), ['hidden', 'frog', 0], 'nothing on this mountain yet: another land'); assert.deepEqual(k({ land: 'bellwater', level: 5, s: { tales: DONE } }), ['hidden', 'carpet', 0], 'seven before thirteen');
  assert.deepEqual(k({ land: 'isles', level: 20 }), ['snow', 'seek', 0], 'to look for her is for everybody'); assert.deepEqual(k({ land: 'isles', level: 20, told: ['sn.hint'] }), ['snow', 'foe', 0], 'the bull of the story is as strong as you can bear');
  for (const level of [22, 24]) { // two who really play
    assert.deepEqual(k({ land: 'castle', area: 'demon', level, areas: ['demon'], s: { tales: DONE } }), ['embers', 'knell', 0]); assert.deepEqual(k({ land: 'castle', area: 'castle', level, s: { tales: DONE } }), ['hidden', 'braid', 0]); assert.deepEqual(k(S({ level, s: { tales: DONE } })), ['hidden', 'soldier', 0], 'no giant can be done yet, the drum can');
    assert.deepEqual(k({ land: 'castle', area: 'demon', level, areas: ['demon'], s: { tales: DONE, giants: won('knell') } }), ['hidden', 'braid', 0], 'after the bell the judge is 30: something else first');
  }
  const L = { ...DONE, ...Object.fromEntries(FAIR_ONES.map(id => [id, all(id)])) }, old = { told: ['cs.done'], level: 20, s: { tales: L, giants: won('knell') } }; assert.deepEqual(k(old, { hidden: ['rose'] }), ['lights', 'nian', GIANT.nian.level], 'nothing easier is left: calmly, with its level'); assert.deepEqual(k(old, { first: 'embers' }), ['embers', 'ozmarel', 30], 'your own choice stays');
  assert.equal(step('hidden', { told: ['cs.done'], level: 20, s: { tales: { ...L, archer: 0, soldier: 1 } } }), 'soldier'); assert.equal(questAt(questOf('hidden'), at({ told: ['cs.done'], level: 5, s: { tales: { ...L, archer: 1 } } })).hard, 0, 'her fight is over: only the climb is left');
});
test('the ultimate in the real rules: it asks after the win, is over when the service took the choice, and never hangs on an old win', () => {
  const lords = won(...KEEP_LORDS.map(g => g.id)), see = hero => { const v = questAt(questOf('embers'), at({ s: { giants: lords, hero } })); return v.all ? 'done' : v.steps[v.n].id; }; assert.ok(CHOICE);
  assert.equal(see({ bosses: { vesper: 1 } }), 'choose'); const h = { bosses: { vesper: 1 } }; takePrize(h, PRIZES[0]); assert.equal(see(h), 'done'); assert.equal(see({ ...h, bosses: { vesper: 2 } }), 'done', 'the second one is a present, no duty'); assert.equal(see({ bosses: {} }), 'done'); assert.equal(see(undefined), 'done');
});
test('the choice of an ultimate: only when it is really there', () => {
  if (!CHOICE) assert.ok(!questOf('embers').steps.some(s => s.id === 'choose' || /ultimate/.test(s.sub(at())[0])), 'no promise yet');
  assert.equal(choiceIn({}), null); const q = embersWith(choiceIn({ PRIZES: [64, 65] })), lords = won(...KEEP_LORDS.map(g => g.id)), a = questAt(q, at({ s: { giants: lords } })); assert.equal(a.steps[a.n].id, 'choose'); assert.equal(a.all, false); assert.equal(questAt(q, at({ s: { giants: lords, hero: { won: [65] } } })).all, true);
  const v = questAt(q, at({ s: { giants: won('knell', 'ozmarel', 'vhorrak') } })); assert.match(v.steps[v.n].sub[0], /^A new ultimate waits at the top/); for (const s of q.steps) for (const o of [s.text, s.sub(at())]) { assert.equal(o.length, 2); assert.match(o[1], /[\u4e00-\u9fff]/); }
});
test('what you are in the middle of goes before what has not begun or has no end', () => {
  const eira = { snow: { n: 0, e: 1, el: 300, b: 0, key: 1 } }, home = { snow: { n: 0, e: 1, el: 300, b: 1, key: 1 } }, day = { rose: { s: 5, n: 1, until: 2e12 } }, half = { rose: { s: 2 } }, giants = won('nian', 'krakel');
  assert.equal(questAt(questOf('rose'), at({ s: { tales: day } })).day?.left.length, 2, 'the day really lasts'); assert.equal(questAt(questOf('rose'), at({ s: { tales: half } })).begun, true);
  // Eira just freed on the mountain: home with her, not to a giant, also with giants beaten and in their own land
  for (const g of [{}, giants]) assert.equal(line({ land: 'peak', s: { tales: eira, giants: g } }), 'snow'); { const [, v] = best(at({ land: 'peak', s: { tales: eira } })); assert.equal(v.steps[v.n].id, 'pal'); } for (const land of ['bellwater', 'castle', 'skerry', 'haunt', 'isles']) assert.equal(line({ land, s: { tales: { ...eira, ...(land === 'haunt' ? day : {}) } } }), 'snow', land);
  // Elowen's awake day in the haunt, with nothing of the princesses begun; in another land the day stays until you have begun something new
  assert.equal(line({ land: 'haunt', s: { tales: day } }), 'rose'); for (const land of ['bellwater', 'peak', 'castle']) assert.equal(line({ land, s: { tales: { ...day, ...DONE } } }), 'rose', land); assert.equal(line({ land: 'haunt', s: { tales: { ...day, apple: 1 } } }), 'hidden', 'in the middle of helping somebody');
  assert.equal(line({ land: 'peak', s: { tales: { ...day, ...DONE }, giants } }), 'lights', 'you have begun the giants'); assert.equal(line({ land: 'bellwater', s: { tales: { ...day, ...DONE, frog: all('frog') } } }), 'hidden', 'you found one of them before'); assert.equal(line({ land: 'fair', s: { tales: { ...day, ...DONE, frog: all('frog') }, giants } }), 'rose', 'but only in their own land');
  // both half done: the one that goes on in this land, else the one you moved last
  assert.equal(line({ land: 'haunt', s: { tales: { ...home, ...half } } }, { last: 'rose' }), 'snow', 'she walks with you'); const both = { snow: { ...home.snow, e: 2 }, ...half }; /* she went ahead */ assert.equal(line({ land: 'haunt', s: { tales: both } }, { last: 'snow' }), 'rose'); assert.equal(line({ land: 'skerry', s: { tales: both } }, { last: 'rose' }), 'snow'); for (const last of ['snow', 'rose']) assert.equal(line({ land: 'fair', s: { tales: both } }, { last }), last);
  assert.equal(line({ land: 'peak', s: { tales: { ...eira, soldier: 1 } } }), 'snow', 'she walks with you: before the drum of this land'); assert.equal(line({ land: 'peak', s: { tales: { ...eira, soldier: 1 } } }, { last: 'hidden' }), 'snow'); assert.equal(line({ land: 'peak', s: { tales: { ...eira, soldier: 1 } } }, { first: 'hidden' }), 'hidden', 'only the book goes before her'); assert.equal(line({ land: 'haunt', s: { tales: both } }, { first: 'snow' }), 'snow', 'the book goes before everything');
  const mark = (land, tales) => questAt(questOf('hidden'), at({ land, s: { tales } })).mark; assert.equal(mark('peak', { apple: 1 }), mark('bellwater', { apple: 1 }), 'to travel is not to move a story'); assert.notEqual(mark('peak', { apple: 1 }), mark('peak', { apple: 2 }));
});
