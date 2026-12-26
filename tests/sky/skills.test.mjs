// The page of your skills, without a screen: every skill has a place, a picture and words in both languages, and every tap asks the service the right thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkills, GRID, put, bestOf, kindsOf, setOf, topOf } from '../../web/sky/echo/skills.js';
import { brings, nextUp, lineOf } from '../../web/sky/echo/level_up.js';
import { MORE_ART } from '../../web/sky/combat/glyph_spells_more.js';
import { BRANCHES, GIFTS, freeOf } from '../../web/sky/echo/rules/spells.js';
import { heroOf, changeHero, statsOf } from '../../web/sky/echo/rules/hero.js';
import { PLACES } from '../../web/sky/echo/rules/spells.js';
import { SKILLS } from '../../web/sky/combat/rt_skills.js';
import { SPELL_ART } from '../../web/sky/combat/glyph_spells.js';
import { GIFT_ART, ROOT_ART } from '../../web/sky/combat/glyph_gifts.js';
import { SHOWS } from '../../web/sky/combat/stage_shows.js';
import { WORDS, say } from '../../web/sky/echo/words_you.js';

const ALL = BRANCHES.flatMap(b => [...b.spells, ...b.gifts].map(String)), soon = () => new Promise(r => setTimeout(r, 0));
function make({ level = 14, zh = false, old = false, weapon = 'sword0', bag = ['staff2', 'bow1', 'offhand0'], tree = {} } = {}) {
  const h = structuredClone(heroOf({})); Object.assign(h, { level, tree, v: old ? undefined : 2 }); h.bag = [...new Set([...h.bag, ...bag, weapon])]; h.gear.weapon = weapon;
  const sent = [], shown = [], G = { ready: true, playing: null, rankNow: 0, show(k, o) { shown.push([k, o]); this.playing = k; return true; }, stop() { this.playing = null; }, warm() {}, shine() { sent.shone = (sent.shone || 0) + 1; }, again() {} };
  const ctx = { t: Object.assign(k => k, { of: q => (Array.isArray(q) ? q[zh ? 1 : 0] : q) }), zh, icon: k => `<svg data-i="${k}"></svg>`, audio: { play() {} }, say: (k, o) => { assert.ok(WORDS[k]?.[1], 'no words for ' + k); return say(zh, k, o); }, hero: () => h, stage: G, again() {}, figure() {},
    async send(a) { sent.push(a); if (old) return false; const n = structuredClone(h); try { changeHero(n, a); } catch (e) { sent.refused = e.code || e.message; return false; } for (const k in h) delete h[k]; Object.assign(h, n); return true; } };
  return { P: createSkills(ctx), h, sent, shown, G };
}
test('every skill hangs in the tree once, with its own picture and an example', () => {
  const at = Object.values(GRID).flat(2).filter(Boolean).map(String); assert.deepEqual([...at].sort(), [...ALL].sort()); assert.equal(new Set(at).size, at.length);
  for (const k of ALL) { assert.ok(SHOWS[k], 'no example for ' + k); assert.ok(GIFTS[k] ? GIFT_ART[k] : SPELL_ART[k] || MORE_ART[k], 'no picture for ' + k); if (GIFTS[k]) assert.ok(WORDS['gift.' + k]?.[1], k); }
  for (const b of BRANCHES) { assert.ok(ROOT_ART[b.id]); assert.ok(SHOWS['root.' + b.id], 'no example for lesson ' + b.id); assert.deepEqual(GRID[b.id].flat().filter(Boolean).map(String).sort(), [...b.spells, ...b.gifts].map(String).sort()); }
  const inks = [...Object.values(GIFT_ART), ...Object.values(ROOT_ART), ...Object.values(SPELL_ART)].map(q => q[0]); assert.equal(new Set(inks).size, inks.length);
});
for (const zh of [false, true]) test('every page can be written, ' + (zh ? 'Chinese' : 'Dutch'), () => {
  for (const o of [{}, { level: 1 }, { level: 60, weapon: 'staff2' }, { old: true }]) {
    const { P, shown } = make({ zh, ...o }), whole = s => { assert.doesNotMatch(s, /undefined|NaN|\[object|null/); return s; }; P.open(); assert.match(whole(P.html()), /data-branch="life"/); P.tap({ four: '1' }); assert.match(whole(P.html()), /data-choose/); P.back();
    for (const b of BRANCHES) { P.tap({ branch: b.id }); whole(P.html()); P.tap({ node: 'root' }); whole(P.html()); for (const k of [...b.spells, ...b.gifts]) { P.tap({ node: String(k) }); assert.match(whole(P.html()), new RegExp(`data-node="${k}" aria-pressed="true"`)); assert.equal(shown.at(-1)[0], String(k)); } P.back(); }
  }
});
test('learning costs a point, shows it, and taking back gives it again', async () => {
  const { P, h, sent, shown } = make({ level: 3 }), free = freeOf(h); P.open({ gift: 'hand' }); assert.match(P.html(), /data-do="learn"/); P.tap({ do: 'learn' }); await soon();
  assert.deepEqual(sent.at(-1), { tree: { hand: 1 } }); assert.equal(sent.shone, 1); assert.equal(freeOf(h), free - 1); assert.match(P.html(), /is-new/); assert.equal(shown.at(-1)[1].sound, false);
  P.tap({ node: 'swing' }); P.tap({ do: 'learn' }); await soon(); assert.equal(h.tree.swing, 1);
  P.tap({ node: 'hand' }); P.tap({ do: 'less' }); await soon(); assert.deepEqual(h.tree, {}); assert.match(P.html(), /Full swing/); assert.equal(freeOf(h), free);
});
test('what is not open says why, and asks nothing', async () => {
  const { P, sent } = make({ level: 1 }); P.open({ gift: 'swing' }); assert.match(P.html(), /First learn Steady hand/); P.tap({ do: 'learn' }); await soon(); assert.equal(sent.length, 0);
  P.open({ skill: 37 }); assert.doesNotMatch(P.html(), /data-do="learn"/);
});
test('taking everything back asks twice', async () => {
  const { P, h } = make({ tree: { hand: 2 } }); P.open(); P.tap({ do: 'all' }); await soon(); assert.equal(h.tree.hand, 2); P.tap({ do: 'all' }); await soon(); assert.deepEqual(h.tree, {});
});
test('three places for every kind of weapon, and the others stay as they were', async () => {
  const { P, h } = make({ level: 60 }), before = structuredClone(h.skills); P.open({ kind: 'staff' }); assert.equal(P.kind, 'staff'); assert.equal((P.html().match(/data-four=/g) || []).length, PLACES);
  P.tap({ four: '0' }); P.tap({ choose: '37' }); await soon(); assert.equal(setOf(h, 'staff')[0], 37); assert.deepEqual(h.skills, before); assert.equal(h.gear.weapon, 'sword0');
  const staff = setOf(h, 'staff').slice(); P.tap({ choose: '21' }); await soon(); assert.deepEqual(setOf(h, 'staff'), staff, 'a staff cannot carry it');
  P.tap({ kind: 'sword' }); P.tap({ four: '0' }); P.tap({ choose: '37' }); await soon(); assert.equal(h.skills[0], 37, 'the spells of a character go with every weapon');
});
test('two that change places stay different', () => { assert.deepEqual(put([1, 2, 3], 0, 3), [3, 2, 1]); assert.deepEqual(put([1, 2, 3], 1, 9), [1, 9, 3]); });
test('the weapon that a skill asks for is one tap away', async () => {
  const { P, h } = make({ level: 60 }); h.gear.weapon = 'staff2'; P.open({ skill: 21 }); assert.match(P.html(), /data-hold="sword"/); P.tap({ do: 'hold', hold: 'sword' }); await soon(); assert.equal(h.gear.weapon, bestOf(h, 'sword')); assert.equal(kindsOf(h)[0], 'sword');
});
test('an old service: everything can be seen, nothing can be learned', async () => { const { P, sent } = make({ old: true }); P.open({ gift: 'hand' }); const s = P.html(); assert.match(s, /Opens soon/); P.tap({ do: 'learn' }); await soon(); assert.ok(!sent.some(q => q.tree)); });
test('arrows walk over the tree', () => { const { P } = make(); P.open({ branch: 'dance' }); assert.equal(P.node, '21'); P.move(1, 0); assert.equal(P.node, '40'); P.move(0, 1); assert.equal(P.node, '41'); P.move(0, -1); P.move(0, -1); assert.equal(P.node, 'root'); });
test('a new level: the points and what opened', () => {
  assert.equal(brings(3, 5).points, 2); const n = nextUp(1); assert.ok(n.level > 1 && n.spells.length); assert.deepEqual(brings(n.level - 1, n.level).spells, n.spells); assert.equal(nextUp(60), null); const l = lineOf(n.level - 1, n.level, true); assert.equal(l.names.length, n.spells.length); assert.match(l.pts, /1/);
  assert.ok(statsOf(make().h).skills); assert.equal(topOf(20), 1); assert.equal(topOf(19), 4); assert.equal(topOf('hand'), 3); assert.ok(SKILLS[1]);
});
test('a skill says how many hits fill it and how many uses wait, a gift says nothing of the kind', () => {
  const { P } = make({ level: 60 }); P.open({ skill: 1 }); assert.match(P.html(), /Every 7 hits · up to 3/); assert.match(P.html(), /sk-class is-basic/); P.open({ skill: 37 }); assert.match(P.html(), /Every 40 hits/); assert.match(P.html(), /sk-class is-ultimate/);
  P.open({ skill: 'hand' }); assert.doesNotMatch(P.html(), /sk-class|Every \d/);
});
test('one spell, four rows: charges, stronger, faster and an added element, each for a point and back again', async () => {
  const { P, h, sent, shown } = make({ level: 12 }), free = freeOf(h); P.open({ skill: 38 }); assert.match(P.html(), /data-do="raise"/); P.tap({ do: 'raise' });
  const s = P.html(); assert.equal((s.match(/class="sk-up"/g) || []).length, 4); assert.match(s, /3 at once/); assert.doesNotMatch(s, /undefined|NaN/);
  P.tap({ up: '38c' }); await soon(); assert.deepEqual(sent.at(-1), { tree: { '38c': 1 } }); assert.match(P.html(), /4 at once/); assert.doesNotMatch(P.html(), /data-up="38c"/, 'four at the most');
  P.tap({ up: '38f' }); await soon(); P.tap({ up: '38' }); await soon(); P.tap({ el: '2' }); await soon(); assert.deepEqual(h.tree, { 38: 2, '38c': 1, '38f': 1, '38e': 2 }); assert.equal(freeOf(h), free - 4); assert.match(P.html(), /jumps to a second/);
  assert.doesNotMatch(P.html(), /data-el="1"/, 'fire has fire already'); assert.deepEqual(statsOf(h).up[38], { need: .9, store: 4, added: 'lightning' }); assert.equal(shown.at(-1)[1].stats.up[38]?.added, 'lightning');
  P.tap({ el: '2' }); await soon(); P.tap({ down: '38f' }); await soon(); assert.deepEqual(h.tree, { 38: 2, '38c': 1 }); assert.equal(freeOf(h), free - 2); assert.equal(P.back(), true); assert.match(P.html(), /Every 7 hits · up to 4/); assert.equal(P.branch, 'storm');
});
test('no page of a spell to improve has a hole in it', () => { for (const zh of [false, true]) { const { P, h } = make({ level: 60, zh }); h.sovereign = true; for (const b of BRANCHES) for (const id of b.spells) { P.open({ skill: id }); P.tap({ do: 'raise' }); assert.doesNotMatch(P.html(), /undefined|NaN|\[object|null/, id); assert.match(P.html(), /sk-ups/); } } });
