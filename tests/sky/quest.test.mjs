// WOLKENTUIN: the quests on the screen (web/sky/echo/rules/quests.js): the step always follows the state of the story itself, in every order; a card comes once
// and never an older one after a newer one; nothing tells you where her home is before you had time to find it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../../web/sky/echo/snow/places.js';
import { HOME, QUESTS, cardOf, plain, questAt } from '../../web/sky/echo/rules/quests.js';
import { DAY, FOLLOW } from '../../web/sky/echo/rules/snow.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { standsAt } from '../../web/sky/echo/rules/story_form.js';

const Q = QUESTS[0], T = 1e12, at = (snow, o = {}) => { const told = new Set(o.told || []); return { s: { started: true, giants: o.giants || {}, tales: snow ? { snow } : {} }, now: T, told: k => told.has(k), areas: o.areas || [], level: o.level ?? 45 }; }, step = (snow, o) => { const v = questAt(Q, at(snow, o)); return v.n < 0 ? 'done' : v.steps[v.n].id; };

test('the present step is read from the story', () => {
  assert.equal(step(null), 'seek'); assert.equal(step(null, { told: ['sn.hint'] }), 'foe'); assert.equal(step({ key: 1 }), 'cage'); assert.equal(step({ e: 1, el: FOLLOW }), 'pal'); assert.equal(step({ e: 1, el: 400, b: 1 }), 'home');
  assert.equal(step({ e: 2, b: 1, bl: 400 }), 'meet', 'he knows where she is'); assert.equal(step({ e: 2, b: 1, bl: 400 }, { areas: [HOME] }), 'meet'); assert.equal(step({ e: 2, b: 0 }, { areas: [HOME] }), 'pal');
  assert.equal(step({ e: 2, b: 2 }), 'home', 'she went ahead: you still have to find it'); assert.equal(step({ e: 2, b: 2 }, { areas: [HOME] }), 'song'); assert.equal(step({ n: 1, e: 2, b: 2, until: T + 5 }), 'done'); assert.equal(step({ n: 1 }), 'seek', 'melted: she is in her cage again');
  assert.equal(step({ n: 1, until: T - 1, e: 2, b: 2 }), 'seek', 'the moment it melts'); assert.equal(step({ n: 1, until: T - DAY }, { told: ['sn.hint'] }), 'seek', 'what you saw in the first round does not count now'); assert.equal(step({ n: 1 }, { told: ['sn.1.hint'] }), 'foe'); assert.equal(step({ n: 1, key: 1 }), 'cage'); assert.equal(step({ n: 1, e: 1, el: 400, b: 1 }), 'home'); assert.equal(questAt(Q, { ...at(null), s: { tales: {} } }), null, 'not before your first animal');
});
test('the snowman first: his step is ticked, the present one stays the mountain', () => { const v = questAt(Q, at({ b: 1, bl: 100 })); assert.equal(v.steps[v.n].id, 'seek'); assert.equal(v.steps.find(s => s.id === 'pal').done, true); });
test('a card comes once, and an older one never after a newer one', () => {
  const told = new Set(), c = s => cardOf(Q, questAt(Q, at(s)), k => told.has(k)), take = k => { for (const q of [...k.skip, k.key]) told.add(q); };
  let k = c(null); assert.deepEqual(k.card, Q.cards.begin); take(k); assert.equal(c(null), null); k = c({ e: 1, el: 9 }); assert.deepEqual(k.card, Q.cards.free); take(k); assert.equal(c({ e: 2 }), null); k = c({ n: 1, until: T + 1 }); assert.deepEqual(k.card, Q.cards.end); take(k); assert.equal(c({ n: 1 }), null); assert.equal(c({ n: 1, e: 1, el: 5 }), null, 'round two is quiet');
  const old = cardOf(Q, questAt(Q, at({ n: 2, until: T + 5 })), () => false); assert.equal(old.card, null, 'done before the quests came: quiet'); assert.deepEqual(cardOf(Q, questAt(Q, at({ e: 1, el: 9 })), () => false).card, Q.cards.free, 'she is free before the first card came: the newest one');
});
test('what a hint says, and when', () => {
  const foe = (level, giants) => questAt(Q, at(null, { told: ['sn.hint'], level, giants })).steps[1].sub; assert.equal(GIANT.ashyoke.level, 43); const him = standsAt('ashyoke', 43, { hero: { level: 5 } }, 0); if (him > 11) assert.match(foe(5)[0], new RegExp('level ' + him)); else assert.equal(foe(5), null, 'the story form is no strong foe'); assert.equal(foe(43), null); assert.match(foe(43, { ashyoke: { n: 1 } })[0], /once more/);
  const home = el => questAt(Q, at({ e: 1, el, b: 1 })).steps[5].sub[0]; assert.doesNotMatch(home(FOLLOW), /Ebbstone/); assert.doesNotMatch(home(FOLLOW - 299), /Ebbstone/); assert.match(home(FOLLOW - 300), /Ebbstone/); assert.equal(plain({ e: 0, el: 0 }), false);
});
test('every text in two languages, and nobody says her name before the end', () => {
  for (const q of QUESTS) { const l = [q.title, ...Object.values(q.cards), ...q.steps.map(s => s.text)]; for (const o of l) { assert.equal(o.length, 2); assert.match(o[0].replaceAll('牛肉面', 'bull') /* the owner's name for the bull giant, also in English */, /^[\x20-\x7e]+$/); assert.match(o[1], /[\u4e00-\u9fff]/); } assert.ok(l.filter(o => o !== q.cards.end).every(o => !/Eira|霜澜/.test(o.join()))); }
});
test('the place of her home is one that the land really has: there the step is done', async () => {
  const C = (await import('../../web/sky/places/skerry.js')).makeCourse(); assert.ok(C.areas.some(a => a.key === HOME)); assert.equal(C.areaAt(PLACES.eira.x, PLACES.eira.z).key, HOME, 'where she stands and sings');
});
test('the awake day stays in the line, with the hours left, and goes at dusk', () => {
  const R = QUESTS.find(q => q.id === 'rose'), day = left => questAt(R, { s: { started: true, tales: { thorn: 3, rose: { n: 1, s: 0, c: 0, m: 0, t0: 0, d0: 0, base: 0, until: T + left } } }, now: T, told: () => true, areas: [], level: 45 });
  const v = day(5 * 3600000); assert.equal(v.all, true); assert.deepEqual(v.day.text, R.cards.end); assert.deepEqual(v.day.left, ['5 hours left', '还有5小时']); assert.deepEqual(day(20 * 60000).day.left, ['20 min left', '还有20分钟']); assert.equal(day(-1).day, null, 'the dusk: the story can be done again'); assert.equal(questAt(Q, at({ n: 1, until: T + 5 })).day, null);
});
