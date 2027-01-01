// The page of your skills, without a screen: every skill has a place, a picture and words in both languages, and every tap asks the service the right thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkills, GRID, put, rolesOf, fill, powerOf, bestOf, kindsOf, setOf, topOf } from '../../web/sky/echo/skills.js';
import { brings, nextUp, lineOf } from '../../web/sky/echo/level_up.js';
import { MORE_ART } from '../../web/sky/combat/glyph_spells_more.js';
import { BRANCHES, GIFTS, SPELLS, classOf, forceOf, freeOf } from '../../web/sky/echo/rules/spells.js';
import { heroOf, changeHero, statsOf } from '../../web/sky/echo/rules/hero.js';
import { PLACES, fits } from '../../web/sky/echo/rules/spells.js';
import { SKILLS } from '../../web/sky/combat/rt_skills.js';
import { SPELL_ART } from '../../web/sky/combat/glyph_spells.js';
import { GIFT_ART, ROOT_ART } from '../../web/sky/combat/glyph_gifts.js';
import { SHOWS } from '../../web/sky/combat/stage_shows.js';
import { opensAt } from '../../web/sky/echo/rules/spells.js';
import { WORDS, say } from '../../web/sky/echo/words_you.js';

const ALL = BRANCHES.flatMap(b => [...b.spells, ...b.gifts].map(String)), soon = () => new Promise(r => setTimeout(r, 0));
function make({ level = 14, zh = false, old = false, weapon = 'sword0', bag = ['staff2', 'bow1', 'offhand0'], tree = {} } = {}) {
  const h = structuredClone(heroOf({})); Object.assign(h, { level, tree, v: old ? undefined : 2 }); h.bag = [...new Set([...h.bag, ...bag, weapon])]; h.gear.weapon = weapon;
  const sent = [], shown = [], went = [], G = { ready: true, playing: null, rankNow: 0, show(k, o) { shown.push([k, o]); this.playing = k; return true; }, stop() { this.playing = null; }, warm() {}, shine() { sent.shone = (sent.shone || 0) + 1; }, again() {} };
  const ctx = { t: Object.assign(k => k, { of: q => (Array.isArray(q) ? q[zh ? 1 : 0] : q) }), zh, icon: k => `<svg data-i="${k}"></svg>`, audio: { play() {} }, say: (k, o) => { assert.ok(WORDS[k]?.[1], 'no words for ' + k); return say(zh, k, o); }, hero: () => h, stage: G, again() {}, figure() {}, go: (...a) => went.push(a),
    async send(a) { sent.push(a); if (old) return false; const n = structuredClone(h); try { changeHero(n, a); } catch (e) { sent.refused = e.code || e.message; return false; } for (const k in h) delete h[k]; Object.assign(h, n); return true; } };
  return { P: createSkills(ctx), h, sent, shown, went, G };
}
test('every skill hangs in the tree once, with its own picture and an example', () => {
  const at = Object.values(GRID).flat(2).filter(Boolean).map(String); assert.deepEqual([...at].sort(), [...ALL].sort()); assert.equal(new Set(at).size, at.length);
  for (const k of ALL) { assert.ok(SHOWS[k], 'no example for ' + k); assert.ok(GIFTS[k] ? GIFT_ART[k] : SPELL_ART[k] || MORE_ART[k], 'no picture for ' + k); if (GIFTS[k]) assert.ok(WORDS['gift.' + k]?.[1], k); }
  for (const b of BRANCHES) { assert.ok(ROOT_ART[b.id]); assert.ok(SHOWS['root.' + b.id], 'no example for lesson ' + b.id); assert.deepEqual(GRID[b.id].flat().filter(Boolean).map(String).sort(), [...b.spells, ...b.gifts].map(String).sort()); }
  const inks = [...Object.values(GIFT_ART), ...Object.values(ROOT_ART), ...Object.values(SPELL_ART)].map(q => q[0]); assert.equal(new Set(inks).size, inks.length);
});
for (const zh of [false, true]) test('every page can be written, ' + (zh ? 'Chinese' : 'Dutch'), () => {
  for (const o of [{}, { level: 1 }, { level: 60, weapon: 'staff2' }, { old: true }]) {
    const { P, shown } = make({ zh, ...o }), whole = s => { assert.doesNotMatch(s, /undefined|NaN|\[object|null/); return s; }; P.open(); for (const i of '012') { P.tap({ four: i }); assert.match(whole(P.html()), /data-choose/); } for (const id of Object.keys(SPELLS)) { P.tap({ choose: id }); assert.match(whole(P.html()), /sk-det/); if (zh) assert.doesNotMatch(P.html().replace(/<svg[^]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' '), /[a-z]{4}/i, id); assert.equal(P.back(), true); } P.tap({ do: 'tree' }); assert.match(whole(P.html()), /data-branch="life"/);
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
test('three places for every kind of weapon, nothing changes before the button, and the others stay as they were', async () => {
  const { P, h, sent } = make({ level: 60 }), before = structuredClone(h.skills), old = structuredClone(setOf(h, 'staff')); P.open({ kind: 'staff' }); assert.equal(P.kind, 'staff'); assert.equal((P.html().match(/data-four=/g) || []).length, PLACES);
  P.tap({ choose: '37' }); await soon(); assert.equal(sent.length, 0, 'looking asks nothing'); assert.deepEqual(setOf(h, 'staff'), old); assert.match(P.html(), /data-do="put"/); P.tap({ do: 'put' }); await soon(); assert.ok(setOf(h, 'staff').slice(0, 3).includes(37)); assert.deepEqual(h.skills, before); assert.equal(h.gear.weapon, 'sword0');
  const staff = setOf(h, 'staff').slice(); P.tap({ choose: '21' }); assert.doesNotMatch(P.html(), /data-do="put"/); P.tap({ do: 'put' }); await soon(); assert.deepEqual(setOf(h, 'staff'), staff, 'a staff cannot carry it');
  P.open({ kind: 'sword' }); P.tap({ choose: '37' }); P.tap({ do: 'put' }); await soon(); assert.ok(h.skills.slice(0, 3).includes(37), 'the spells of a character go with every weapon');
});
test('one place for each class: a list holds only skills of that class, and each place says which', () => {
  const { P, h } = make({ level: 60 }); P.open(); const R = ['basic', 'medium', 'ultimate'];
  for (let i = 0; i < 3; i++) { P.tap({ four: String(i) }); assert.equal(P.cls, R[i]); const s = P.html(), ids = [...s.matchAll(/data-choose="(\d+)"/g)].map(m => +m[1]); assert.deepEqual([...ids].sort((a, b) => a - b), Object.keys(SPELLS).map(Number).filter(id => classOf(id) === R[i]).sort((a, b) => a - b)); assert.doesNotMatch(s, /data-kind|it-art|Only (Lan|Bo|Xin)/, 'nothing about weapons, no lock of a person'); }
});
test('a set of old keeps its order, and the bar becomes whole when the missing class comes in', () => {
  assert.deepEqual(rolesOf([1, 38, 23]), ['basic', 'ultimate', 'medium']); assert.deepEqual(rolesOf([8, 23, 1]), ['ultimate', 'medium', 'basic']); assert.deepEqual(rolesOf([19, 23, 9]), ['medium', 'basic', 'ultimate']);
  assert.deepEqual(fill([8, 23, 1], 9), [1, 9, 8], 'every change puts them in order'); assert.deepEqual(fill([1, 38, 23], 53), [1, 23, 53]); assert.deepEqual(fill([1, 38, 23], 16), [16, 23, 38], 'who stands in stays at the end');
  for (const c of ['basic', 'medium', 'ultimate']) for (const id of Object.keys(SPELLS).map(Number).filter(id => classOf(id) === c)) { const n = fill([1, 38, 23], id); assert.equal(new Set(n).size, 3); assert.ok(n.includes(id)); assert.ok(n.filter(q => classOf(q) === 'ultimate').length <= 1); }
  for (const [id, own] of [[8, 165], [53, 165], [1, 51]]) assert.ok(Math.abs(powerOf(id) - own * forceOf(id)) <= forceOf(id) / 2 + 1, id + ': with the force of its class, as in the fight'); assert.equal(powerOf(23), 0);
});
test('taking out: the bar always keeps three, and the page says who came', async () => {
  const { P, h } = make({ level: 60 }); P.open({ skill: 53 }); P.tap({ do: 'put' }); await soon(); assert.ok(h.skills.slice(0, 3).includes(53)); assert.match(P.html(), /data-do="out"/); P.tap({ do: 'out' }); await soon(); assert.ok(!h.skills.slice(0, 3).includes(53)); assert.equal(new Set(h.skills.slice(0, 3)).size, 3); assert.match(P.html(), /takes its place/); assert.match(P.html(), /data-do="put"/);
});
test('every skill is for everybody: with the level nothing is shut, whoever you are, and no name stands on a lock', () => {
  for (const who of ['lan', 'bo', 'xin', 'asami', 'masker']) { const { P, h } = make({ level: 60 }); h.who = who; P.open(); for (let i = 0; i < 3; i++) { P.tap({ four: String(i) }); const s = P.html(); assert.doesNotMatch(s, /Opens soon|Only /); for (const [, c, id] of s.matchAll(/class="(sk-c[^"]*)" data-choose="(\d+)"/g)) assert.equal(/is-shut/.test(c), opensAt(+id) > 60 || !fits(+id, { kind: 'sword', shield: !!h.gear.offhand }), who + ' ' + id); } }
});
test('always basic, medium, ultimate: a missing class is an open place, and the page starts there', async () => {
  const { P, h } = make({ level: 60 }); h.skills = [21, 38, 23, 1]; P.open(); assert.equal(P.cls, 'ultimate'); const s = P.html(), L = [...s.matchAll(/data-four="(\d)"[^>]*aria-label="([^"]*)"/g)].map(m => m[1] + m[2].split(':')[0]); assert.deepEqual(L, ['0Basic', '1Medium', '2Ultimate']);
  assert.match(s, /class="is-open" data-four="2"/); assert.match(s, /Choose your ultimate/); assert.equal((s.match(/is-open/g) || []).length, 1); P.tap({ four: '0' }); assert.equal(P.cls, 'basic'); P.tap({ four: '2' }); assert.equal(P.cls, 'ultimate');
  P.tap({ choose: '53' }); P.tap({ do: 'put' }); await soon(); assert.deepEqual(h.skills.slice(0, 3).map(classOf), ['basic', 'medium', 'ultimate']); assert.doesNotMatch(P.html(), /is-open/); P.open(); assert.equal(P.cls, 'basic');
  const n = make({ level: 1 }); n.P.open(); assert.equal(n.P.cls, 'basic'); assert.doesNotMatch(n.P.html(), /Choose your ultimate/, 'nothing to choose yet');
});
test('the damage on the card of an ultimate is what one animal really loses, so they can be compared', async () => {
  const { createCombat } = await import('../../web/sky/combat/rules.js'), { needOf } = await import('../../web/sky/combat/rt_spells.js'), L = Object.keys(SPELLS).map(Number).filter(id => classOf(id) === 'ultimate' && powerOf(id)); assert.ok(L.length > 7);
  for (const id of L) for (const rank of [1, 4]) {
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [{ species: 'dakko', id: 'e0', level: 1, x: 0, y: 0, z: 2.4, yaw: Math.PI }], stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank } } }), e = F.enemies[0]; e.hp = e.max = 50000; e.rest = 99999; F.hero.charge[id] = needOf(id, F.stats.cdr);
    for (let i = 0; i < (id === 59 ? 1400 : 700); i++) F.step({ x: 0, z: 0, skill: i ? 0 : id, held: i < 3 ? id : 0 }, 1 / 60); const k = (e.max - e.hp) / powerOf(id, rank); assert.ok(k > .9 && k < 1.3, id + ' rank ' + rank + ': ' + k.toFixed(2));
  }
});
test('two that change places stay different', () => { assert.deepEqual(put([1, 2, 3], 0, 3), [3, 2, 1]); assert.deepEqual(put([1, 2, 3], 1, 9), [1, 9, 3]); });
test('the weapon that a skill asks for: one tap to it, on the page Equipment', async () => {
  const { P, h, went } = make({ level: 60 }); h.gear.weapon = 'staff2'; P.open({ skill: 21 }); assert.match(P.html(), /data-arm="sword"/); P.tap({ arm: 'sword' }); await soon(); assert.deepEqual(went, [['you', { place: 'weapon', kind: 'sword' }]]); assert.equal(h.gear.weapon, 'staff2', 'nothing changes here'); assert.equal(bestOf(h, 'staff'), 'staff2'); assert.equal(kindsOf(h)[0], 'staff');
});
test('an old service: everything can be seen, nothing can be learned', async () => { const { P, sent } = make({ old: true }); P.open({ gift: 'hand' }); const s = P.html(); assert.match(s, /Opens soon/); P.tap({ do: 'learn' }); await soon(); assert.ok(!sent.some(q => q.tree)); });
test('arrows walk over the tree', () => { const { P } = make(); P.open({ branch: 'dance' }); assert.equal(P.node, '21'); P.move(1, 0); assert.equal(P.node, '40'); P.move(0, 1); assert.equal(P.node, '41'); P.move(0, -1); P.move(0, -1); assert.equal(P.node, 'root'); });
test('a new level: the points and what opened', () => {
  assert.equal(brings(3, 5).points, 2); const n = nextUp(1); assert.ok(n.level > 1 && n.spells.length); assert.deepEqual(brings(n.level - 1, n.level).spells, n.spells); assert.equal(nextUp(60), null); const l = lineOf(n.level - 1, n.level, true); assert.equal(l.names.length, n.spells.length); assert.match(l.pts, /1/);
  assert.ok(statsOf(make().h).skills); assert.equal(topOf(20), 1); assert.equal(topOf(19), 4); assert.equal(topOf('hand'), 3); assert.ok(SKILLS[1]);
});
test('a skill says how many uses wait in three small figures, without the line about hits (the owner took it out); a gift says nothing of the kind', () => {
  const { P } = make({ level: 60 }); P.open({ skill: 1 }); assert.match(P.html(), /<b>3<\/b><small>Charges/); assert.doesNotMatch(P.html(), /Every \d+ hits/); assert.match(P.html(), /sk-class is-basic/); P.open({ skill: 37 }); assert.match(P.html(), /<b>3<\/b><small>Charges/); assert.doesNotMatch(P.html(), /Every \d+ hits|more times/); assert.match(P.html(), /sk-class is-ultimate/);
  P.open({ skill: 'hand' }); assert.doesNotMatch(P.html(), /sk-class|Every \d/);
});
test('an ultimate: all three from the start, nothing to buy there, and a step bought long ago is a free point again', () => {
  const { P, h } = make({ level: 30, tree: { '37c': 2 } }); assert.equal(freeOf(h), 30); P.open({ skill: 37 }); P.tap({ do: 'raise' }); const s = P.html();
  assert.match(s, /Save up to 3/); assert.doesNotMatch(s, /data-up="37c"|data-down="37c"|undefined|NaN/);
});
test('a basic spell, three rows: stronger, faster charging and an added element, each for a point and back again', async () => {
  const { P, h, sent, shown } = make({ level: 12 }), free = freeOf(h); P.open({ skill: 38 }); assert.match(P.html(), /data-do="raise"/); P.tap({ do: 'raise' });
  const s = P.html(); assert.equal((s.match(/class="sk-up"/g) || []).length, 3); assert.doesNotMatch(s, /at once/); assert.match(s, /Faster charging/); assert.match(s, /ready after 26 hits/); assert.match(s, /\b23\b/); assert.doesNotMatch(s, /22\.1/); assert.doesNotMatch(s, /undefined|NaN/);
  for (let n = 1; n < 5; n++) { P.tap({ up: '38f' }); await soon(); assert.deepEqual(sent.at(-1), { tree: { '38f': n } }); } assert.match(P.html(), /ready after 13 hits/); assert.doesNotMatch(P.html(), /data-up="38f"/, 'four at the most'); for (let n = 0; n < 4; n++) { P.tap({ down: '38f' }); await soon(); } assert.deepEqual(h.tree, {});
  P.tap({ up: '38f' }); await soon(); P.tap({ up: '38' }); await soon(); P.tap({ el: '2' }); await soon(); assert.deepEqual(h.tree, { 38: 2, '38f': 1, '38e': 2 }); assert.equal(freeOf(h), free - 3); assert.match(P.html(), /jumps to a second/);
  assert.doesNotMatch(P.html(), /data-el="1"/, 'fire has fire already'); assert.deepEqual(statsOf(h).up[38], { need: .85, added: 'lightning' }); assert.equal(shown.at(-1)[1].stats.up[38]?.added, 'lightning');
  P.tap({ el: '2' }); await soon(); P.tap({ down: '38f' }); await soon(); assert.deepEqual(h.tree, { 38: 2 }); assert.equal(freeOf(h), free - 1); assert.equal(P.back(), true); assert.match(P.html(), /<b>3<\/b><small>Charges/); assert.equal(P.branch, 'storm');
});
test('no page of a spell to improve has a hole in it', () => { for (const zh of [false, true]) { const { P, h } = make({ level: 60, zh }); h.sovereign = true; for (const b of BRANCHES) for (const id of b.spells) { P.open({ skill: id }); P.tap({ do: 'raise' }); assert.doesNotMatch(P.html(), /undefined|NaN|\[object|null/, id); assert.match(P.html(), /sk-ups/); } } });
