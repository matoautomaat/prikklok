// The small card after a win, and the page of a thing: only what the service said, a double is never "new", nothing is told twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWinCard } from '../../web/sky/combat/view_win.js';
import { createParts } from '../../web/sky/combat/reward_parts.js';
import { compare, goalOf, inOrder, nearestSkill, placeFor, readReward, together } from '../../web/sky/combat/reward_words.js';
import { ITEMS, heroOf, reward, changeHero } from '../../web/sky/echo/rules/hero.js';

const hero = (o = {}) => ({ ...structuredClone(heroOf({})), ...o });
function stage({ lang = 'nl', h = hero(), wear = async () => {} } = {}) {
  const set = new Set(), all = [];
  const el = { classList: { add: (...k) => k.forEach(q => set.add(q)), remove: (...k) => k.forEach(q => set.delete(q)), toggle: (k, v) => v ? set.add(k) : set.delete(k) },
    set innerHTML(v) { this.html = v; all.push(v); this.lastChild = { children: [] }; this.wear = [...v.matchAll(/data-wear="(\w+)" data-slot="(\w+)"/g)].map(m => ({ dataset: { wear: m[1], slot: m[2] }, blur() {}, classList: { add(k) { this.k = k; } } })); this.look = /<button/.test(v) ? {} : null; },
    querySelector() { return this.look; }, querySelectorAll() { return this.wear; }, remove() {} };
  const had = globalThis.document; globalThis.document = { createElement: () => el };
  const zh = lang === 'zh', card = createWinCard({ box: { append() {} }, t: { lang, of: p => p[zh ? 1 : 0] }, word: (a, b) => zh ? b : a, settings: {}, open() {}, hero: () => h, wear }); globalThis.document = had;
  return { card, el, all };
}
const text = html => html.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('a real double from the rules: "you had this already", the exact dust, no "new" and nothing to put on', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const h = hero({ bag: Object.keys(ITEMS), found: Object.keys(ITEMS) }), was = (h.bosses.nian = 1, h.dust), a = { won: true, hunt: 'q1', ...reward(h, { boss: 'nian', level: 4, casts: [], reactions: [] }, () => .4), hero: h };
  const r = readReward(a, 1), { card, el } = stage({ h }); card.show(r);
  const double = r.gained.find(g => g.dust), s = text(el.html);
  assert.ok(double); assert.equal(h.dust - was, r.dust); assert.match(s, /You had it already/); assert.match(s, new RegExp(`Became ${double.dust} dust`)); assert.doesNotMatch(s, /New ·|Put on/); assert.doesNotMatch(el.html, /data-wear/);
  if (r.dust > double.dust) assert.match(s, new RegExp(`\\+${r.dust - double.dust} dust`)); // together exactly what came in
});

test('a new thing: rarity, what it does, better or not, and one tap puts it on; a refusal is said', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const h = hero({ gear: { weapon: 'sword0' }, bag: ['sword0', 'boots2'] }), asked = []; let ok = true;
  const { card, el } = stage({ h, wear: async (...q) => { asked.push(q); if (!ok) throw new Error('no'); } });
  card.show(readReward({ won: true, heroXP: 40, gained: [{ id: 'boots2', dust: 0 }], hero: h }));
  const s = text(el.html); for (const k of [/New/, /Rare/, /Boots · Jade/, /You wore nothing here yet/, /▲ Walking speed \+/]) assert.match(s, k);
  const b = el.wear[0]; await b.onclick(); assert.deepEqual(asked, [['boots2', 'boots']]); assert.match(b.textContent, /^On/);
  ok = false; card.show(readReward({ won: true, gained: [{ id: 'boots2', dust: 0 }], hero: h })); const c = el.wear[0]; await c.onclick(); assert.equal(c.textContent, 'That did not work'); assert.equal(c.disabled, false);
});

test('nothing is invented: a lost fight, an older answer, a retry', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  assert.equal(readReward({ won: false, how: 'lose' }), null); assert.equal(readReward(null), null);
  const { card, el, all } = stage(); card.show(readReward({ won: true, hunt: 'a', heroXP: 5, loot: 'bow2' }));
  assert.match(text(el.html), /Bow · Jade/); assert.doesNotMatch(text(el.html), /New/); // nobody said that it is new
  const n = all.length; card.show(readReward({ won: true, hunt: 'a', heroXP: 5, loot: 'bow2', again: true })); assert.equal(all.length, n);
  assert.equal(readReward({ won: true, gained: [{ id: 'nonsense', dust: 0 }] }).gained.length, 0);
});

test('the next fight began at once: the reward waits and comes after it, together with the new one', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { card, el } = stage(); card.show({ ...readReward({ won: true, hunt: 'a', heroXP: 20, dust: 1, gained: [{ id: 'bow2', dust: 0 }] }), names: 'Mosso' });
  card.hold(true); assert.equal(el.hidden, true);
  card.show({ ...readReward({ won: true, hunt: 'b', heroXP: 30, dust: 4, gained: [{ id: 'bow3', dust: 3 }] }), names: 'Kwaki' }); assert.equal(el.hidden, true);
  card.hold(false); assert.equal(el.hidden, false); const s = text(el.html); for (const k of [/\+50/, /Mosso \+ Kwaki/, /Bow · Jade/, /you had it already \+3/]) assert.match(s, k);
  card.hold(true); assert.equal(card.fail('x'), false); card.hold(false);
});

test('who fell after beating one of them reads that, and not that it was won', () => {
  const { card, el } = stage(); card.wait('Mosso', true); assert.match(text(el.html), /Nice try you beat Mosso/); assert.doesNotMatch(text(el.html), /You won/);
  card.show({ xp: 12, names: 'Mosso', lost: true }); assert.match(text(el.html), /Nice try you beat Mosso/); assert.match(text(el.html), /\+12/);
  card.hold(true); card.wait('Mosso', true); card.hold(false); assert.doesNotMatch(text(el.html), /You won/);
});
test('waiting: the win is said at once, the reward only when it is known', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { card, el } = stage(); card.hold(true); card.wait('Mosso'); assert.equal(el.hidden, true); card.hold(false);
  assert.equal(el.hidden, false); assert.match(text(el.html), /You won Mosso/); assert.doesNotMatch(text(el.html), /experience|dust|\+/); card.quiet(); assert.equal(el.hidden, true);
});

test('comparing: against the right place, with a plain verdict', () => {
  const h = hero({ gear: { weapon: 'sword1', ring: 'ring3' } });
  assert.equal(placeFor(h, 'ring1'), 'ring2'); assert.equal(placeFor({ gear: { ring: 'ring3', ring2: 'ring1' } }, 'ring2'), 'ring2');
  assert.equal(compare(h, 'sword1').verdict, 'worn'); assert.equal(compare(h, 'boots1').verdict, 'empty'); assert.equal(compare(h, 'greatsword2').kind, true); assert.equal(compare(h, 'greatsword2').verdict, 'mixed');
  assert.equal(compare(h, 'thunder').verdict, 'mixed'); // a power of its own is not a number
  for (const q of compare(h, 'staff3').diffs) assert.ok(q.d !== 0);
  assert.equal(JSON.stringify(h.gear), JSON.stringify({ weapon: 'sword1', ring: 'ring3' }));
});

test('order, spells and the goal, in both languages', () => {
  assert.deepEqual(inOrder([{ id: 'bow4', dust: 5 }, { id: 'bow1', dust: 0 }, { id: 'bow3', dust: 0 }]).map(q => q.id), ['bow3', 'bow1', 'bow4']);
  assert.equal(nearestSkill([{ id: 1, uses: 5, rank: 2 }, { id: 38, uses: 4, rank: 2, up: true }]).id, 38); assert.equal(nearestSkill([{ id: 1, uses: 5 }, { id: 38, uses: 9 }]).left, 1); assert.equal(nearestSkill([]), null);
  assert.equal(together({ xp: 1, dust: 1, gained: [], opened: [], mastery: [{ id: 1, uses: 4, up: true }], levels: 1 }, { xp: 2, dust: 0, gained: [], opened: [], mastery: [{ id: 1, uses: 5 }], levels: 0 }).mastery[0].up, true);
  const h = hero({ dust: 3 });
  for (const [id, nl, zh] of [['bow0', /improve/, /强化/], ['bow4', /make/, /打造/], ['moon', /Defeat/, /击败/]]) {
    changeHero(h, { goal: id }); const g = goalOf(h); assert.ok(g, id);
    assert.match(text(createParts({ word: a => a, t: { lang: 'nl', of: p => p[0] } }).goal(g)), nl); const c = text(createParts({ word: (a, b) => b, t: { lang: 'zh', of: p => p[1] } }).goal(g)); assert.match(c, zh); assert.doesNotMatch(c, /[a-z]{3}/i);
  }
});
