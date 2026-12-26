// The book: you and your gear (echo/you.js), your bag (echo/bag.js), the settings (echo/settings.js), the words, and that old saves lose nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { kindSign } from '../../web/sky/echo/kind_art.js';
import { createYou, wearing, changes, listFor, scoreOf, handsArt, LEFT, RIGHT } from '../../web/sky/echo/you.js';
import { createBag, STUFF, SHELVES } from '../../web/sky/echo/bag.js';
import { createSettings } from '../../web/sky/echo/settings.js';
import { say } from '../../web/sky/echo/words_you.js';
import { texts } from '../../web/sky/texts.js';
import { improveCost, plusOf, ITEMS, SLOTS, heroOf, changeHero, statsOf } from '../../web/sky/echo/rules/hero.js';
import { HANDS, canShield } from '../../web/sky/echo/rules/spells.js';
import { PAD } from '../../web/sky/combat/controller.js';
import { WEAR_ID } from '../../web/sky/echo/rules/wear.js';

const sky = new URL('../../web/sky/', import.meta.url), all = Object.keys(ITEMS), words = lang => Object.assign((k, o) => texts(lang)(k, o), { of: a => a[lang === 'nl' ? 0 : 1], lang });
const bare = h => h.replace(/<svg[^]*?<\/svg>/g, '').replace(/<canvas[^>]*><\/canvas>/g, '').replace(/<[^>]*>/g, ' ');
// somebody who has everything, with the real rules as the service
function world(lang = 'nl', make = h => h) {
  const h = heroOf({}); h.level = 60; h.dust = 500; h.bag = all.slice(); h.found = all.slice(); make(h); const S = { hero: h, creatures: [], team: { walk: [], fight: [] }, things: [], spots: {}, bag: { crystals: 3, dumplings: 2, shards: {}, stones: { reed: 4, quartz: 1 }, lanterns: { paper: 1, jade: 0, gold: 0, sky: 0 } } }, sent = [], figures = [], went = [];
  const ctx = { zh: lang === 'zh', t: words(lang), say: (k, o) => say(lang === 'zh', k, o), icon: () => '', glyph: () => '', audio: {}, hooks: { look() {}, set() {}, together: false }, save: { look: { who: 'lan', palette: 0, umbrella: 0 }, seen: all.slice(), see(l) { this.seen.push(...l); }, keepSword(id) { this.sword = id; }, settings: { sfx: 1, music: 1, quality: 'auto', sens: 1 } }, store: { state: S, do: async () => ({}) }, hero: () => heroOf(S), C: { spots: [] }, go: (...a) => went.push(a), again() {}, figure: o => figures.push(o), touch: () => true,
    async send(a) { sent.push(a); const n = structuredClone(heroOf(S)); const r = changeHero(n, a); if (typeof r === 'string') return false; S.hero = n; return true; } };
  return { ctx, S, sent, figures, went };
}
const settle = () => new Promise(r => setTimeout(r, 5));

test('every item: it can be tried on, the figure shows it at once, and the button really puts it on', async () => {
  for (const lang of ['nl', 'zh']) for (const id of all) {
    const W = world(lang, h => { h.gear = heroOf({}).gear; }), P = createYou(W.ctx), slot = ITEMS[id].slot; P.open({ place: slot }); P.tap({ item: id }); const s = W.figures.at(-1).stats, html = P.html(); assert.doesNotMatch(html + P.around(), /undefined|NaN|\[object/, id); assert.equal(P.item, id);
    assert.ok(html.includes(W.ctx.t.of(ITEMS[id].name).replace(/&/g, '&amp;').replace(/'/g, '&#39;')) || html.includes(W.ctx.t.of(ITEMS[id].name)), id); if (lang === 'zh') assert.doesNotMatch(bare(html), /[a-z]{4}/i, id); assert.equal(W.sent.length, 0, 'trying on asks nothing of the service');
    P.tap({ do: 'wear' }); await settle(); const h = heroOf(W.S); assert.equal(h.gear[slot], id, id); if (slot === 'weapon') assert.equal(s.weapon ?? id, statsOf(h).weapon ?? id); if (slot === 'offhand') assert.ok(canShield(ITEMS[h.gear.weapon].family), 'a shield brings a sword');
  }
});
test('one hand or two: a big weapon lets the shield rest, and the shield comes back with the sword', async () => {
  const W = world(), P = createYou(W.ctx), shield = all.find(i => ITEMS[i].slot === 'offhand'), staff = all.find(i => ITEMS[i].family === 'staff'); await W.ctx.send({ equip: 'sword2' }); await W.ctx.send({ equip: shield });
  P.open({ place: 'weapon' }); P.tap({ item: staff }); assert.match(P.around(), /is-rest[^>]*data-place="offhand"/); assert.match(bare(P.html()), /Two hands/); P.tap({ do: 'wear' }); await settle(); let h = heroOf(W.S); assert.equal(h.gear.weapon, staff); assert.equal(h.gear.offhand, shield, 'kept, not lost'); assert.equal(W.ctx.save.sword, 'sword2');
  P.open({ place: 'offhand' }); assert.equal(W.figures.at(-1).stats.family, 'sword', 'looking at the shield shows you with the sword that goes with it'); assert.equal(W.figures.at(-1).stats.shield, true); assert.match(P.html(), /data-do="wear"/); P.tap({ do: 'wear' }); await settle(); h = heroOf(W.S); assert.equal(h.gear.weapon, 'sword2', 'the sword you had before'); assert.equal(h.gear.offhand, shield); assert.doesNotMatch(P.around(), /is-rest/);
  P.open({ place: 'helmet' }); const html = P.html(); assert.ok(P.item && P.item === html.match(/data-item="(\w+)" aria-pressed="true"/)[1]); assert.notEqual(handsArt(true), handsArt(false, true)); for (const f of Object.keys(HANDS)) assert.equal(canShield(f), f === 'sword' || f === 'wand');
});
test('new, favourite, taking apart, bringing back', async () => {
  const W = world(), P = createYou(W.ctx), id = 'staff1'; W.ctx.save.seen = all.filter(i => i !== id); assert.equal(P.dot(), true); P.open({}); assert.match(P.around(), /data-place="weapon"[^>]*>(?:(?!<button).)*you-dot/); P.open({ place: 'weapon' }); P.tap({ item: id }); assert.match(P.html(), /you-dot/); P.back(); assert.equal(P.dot(), false, 'seen');
  P.open({ item: id }); P.tap({ do: 'star' }); await settle(); assert.ok(heroOf(W.S).favorites.includes(id)); P.tap({ do: 'more' }); assert.doesNotMatch(P.html(), /data-do="break"/, 'a favourite cannot be taken apart'); P.tap({ do: 'more' }); P.tap({ do: 'star' }); await settle();
  P.tap({ do: 'more' }); P.tap({ do: 'break' }); await settle(); let h = heroOf(W.S); assert.ok(!h.bag.includes(id)); assert.ok(h.found.includes(id)); P.open({ place: 'weapon', item: id }); P.tap({ item: id }); assert.match(P.html(), /data-do="restore"/); P.tap({ do: 'restore' }); await settle(); assert.ok(heroOf(W.S).bag.includes(id));
});
test('the workshop: better in three steps, make what you never had, and one thing to work towards', async () => {
  for (const lang of ['nl', 'zh']) {
    const W = world(lang, h => { h.bag = ['sword0', 'staff1', 'chest0']; h.found = h.bag.slice(); h.dust = 1000; }), P = createYou(W.ctx), H = () => heroOf(W.S); P.open({ place: 'weapon', item: 'staff1' });
    for (let n = 1; n <= 3; n++) { if (!/data-do="improve"/.test(P.html())) P.tap({ do: 'more' }); const was = H().dust, cost = improveCost(H(), 'staff1'); assert.match(P.html(), /class="up"/); P.tap({ do: 'improve' }); await settle(); assert.equal(plusOf(H(), 'staff1'), n); assert.equal(H().dust, was - cost); assert.match(P.html(), new RegExp('\\+' + n)); if (lang === 'zh') assert.doesNotMatch(bare(P.html()), /[a-z]{4}/i); }
    assert.doesNotMatch(P.html(), /data-do="improve"/, 'three steps and no more'); P.tap({ do: 'more' }); P.tap({ do: 'turn' }); const id = P.item; assert.ok(id && !H().bag.includes(id) && !H().found.includes(id)); assert.doesNotMatch(P.html(), /undefined|NaN/);
    P.tap({ do: 'goal' }); await settle(); assert.equal(H().goal, id); P.open({}); assert.match(P.html(), new RegExp('data-goal="' + id)); P.tap({ goal: id }); assert.equal(P.item, id); assert.match(P.html(), /data-do="make"/); P.tap({ do: 'make' }); await settle(); assert.ok(H().bag.includes(id)); P.open({}); assert.doesNotMatch(P.html(), /data-goal/);
  }
  const W = world('nl', h => { h.bag = ['sword0', 'staff1']; h.found = h.bag.slice(); h.dust = 0; h.v = 0; }); W.ctx.hero = () => ({ ...heroOf(W.S), v: undefined }); const P = createYou(W.ctx); P.open({ place: 'weapon', item: 'staff1' }); assert.doesNotMatch(P.html(), /data-do="turn"/, 'an old service: nothing is offered'); P.tap({ do: 'more' }); assert.doesNotMatch(P.html(), /data-do="improve"/);
});
test('comparing: the same numbers as the rules, at most three, biggest first', () => {
  const h = world().ctx.hero(); for (const id of all) { const n = wearing(h, id), d = changes(statsOf(h), statsOf(n)); assert.ok(d.length <= 3); for (const [k, v, q] of d) assert.ok(Math.abs(v - q - statsOf(h)[k]) < 1e-9); } assert.deepEqual([...LEFT, ...RIGHT].sort(), Object.keys(SLOTS).sort()); assert.equal(h.bag.length, all.length, 'the one you look at stays as it was');
  const L = listFor(h, 'ring2'); assert.ok(L.length && L.every(i => ITEMS[i].slot === 'ring'));
});
test('the signs above your weapons: how many of each, one tap filters, the next shows all again; nothing about skills', () => {
  const W = world(), P = createYou(W.ctx), ids = () => [...P.html().matchAll(/data-item="(\w+)"/g)].map(m => m[1]), kinds = [...new Set(all.filter(i => ITEMS[i].slot === 'weapon').map(i => ITEMS[i].family))]; P.open({ place: 'weapon' }); const s = P.html(), n = ids().length;
  assert.deepEqual([...s.matchAll(/data-kind="(\w+)"/g)].map(m => m[1]).sort(), kinds.sort()); for (const k of kinds) { assert.ok(kindSign(k), k); P.tap({ kind: k }); assert.ok(ids().length && ids().every(i => ITEMS[i].family === k), k); assert.equal(ITEMS[P.item].family, k, 'you see one of that kind'); assert.match(P.html(), new RegExp(`data-kind="${k}" aria-pressed="true"[^]*?<small>${ids().length}</small>`)); P.tap({ kind: k }); assert.equal(ids().length, n); }
  assert.equal(W.sent.length, 0); assert.equal(new Set(kinds.map(kindSign)).size, kinds.length, 'no two alike'); P.open({ place: 'weapon', kind: 'bow' }); assert.equal(P.only, 'bow'); P.open({ place: 'helmet' }); assert.doesNotMatch(P.html(), /data-kind/); P.open({}); assert.doesNotMatch(P.html() + s, /data-skill|you-four|you-with/);
});
test('the best first, and an arrow up or down beside what you wear', () => {
  const W = world(), P = createYou(W.ctx), h = W.ctx.hero(), L = listFor(h, 'helmet'), G = listFor(h, 'weapon'); for (let i = 1; i < L.length; i++) assert.ok(scoreOf(h, L[i - 1]) >= scoreOf(h, L[i]) - 1e-6); for (let i = 1; i < G.length; i++) assert.ok(ITEMS[G[i - 1]].rarity >= ITEMS[G[i]].rarity); P.open({ place: 'weapon' }); assert.equal(P.html().match(/data-item="(\w+)"/)[1], h.gear.weapon, 'what you wear in front'); for (const [, id, rest] of P.html().matchAll(/data-item="(\w+)"([^]*?)<\/button>/g)) { const w = h.gear.weapon, d = ITEMS[id].family === ITEMS[w].family ? scoreOf(h, id) - scoreOf(h, w) : ITEMS[id].rarity - ITEMS[w].rarity; if (id === h.gear.weapon) assert.match(rest, /you-ok/); else if (Math.abs(d) > 1e-6) assert.match(rest, d > 0 ? /you-arrow up/ : /you-arrow down/, id); }
});
test('a refusal changes nothing, and an old save without the new fields opens', async () => {
  const W = world(); W.ctx.send = async () => false; const P = createYou(W.ctx), was = JSON.stringify(heroOf(W.S)); P.open({ place: 'weapon', item: 'axe1' in ITEMS ? 'axe1' : 'staff1' }); P.tap({ do: 'wear' }); await settle(); assert.equal(JSON.stringify(heroOf(W.S)), was);
  const before = heroOf({}); delete before.tree; delete before.kits; delete before.v; for (const state of [{}, { hero: before }]) { const O = world(); O.ctx.store.state = { ...O.S, hero: state.hero }; O.ctx.hero = () => heroOf(O.ctx.store.state); const Q = createYou(O.ctx); Q.open(null); assert.doesNotMatch(Q.html() + Q.around(), /undefined|NaN/); }
});
test('the bag: every shelf and everything on it, in both languages', () => {
  for (const lang of ['nl', 'zh']) { const W = world(lang), B = createBag(W.ctx); for (const [shelf] of SHELVES) { B.open({ shelf }); const h = B.html(); assert.doesNotMatch(h, /undefined|NaN|\[object/); if (lang === 'zh') assert.doesNotMatch(bare(h), /[a-z]{4}/i, shelf); assert.ok(B.cast().key); } B.open('stuff'); for (const k of STUFF) { B.tap({ kind: k }); assert.ok(bare(B.html()).trim().length > 20); assert.doesNotMatch(B.html(), /undefined/); } B.open('paper'); assert.equal(B.make.kind, 'paper'); }
});
test('the settings: every row in both languages, and two buttons of a controller never do the same', () => {
  for (const lang of ['nl', 'zh']) { const W = world(lang), store = {}; globalThis.localStorage ??= { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }; const P = { assist: 1, particles: 'auto', reduced: false, shake: true, pad: { ...PAD } }; W.ctx.hooks.fight = () => ({ settings: P }); const Q = createSettings(W.ctx); for (const fold of ['fight', 'how', 'pad']) { Q.tap({ fold }); assert.doesNotMatch(Q.html(), /undefined|NaN/); if (lang === 'zh') assert.doesNotMatch(bare(Q.html()).replace(/View|Start/g, ''), /[a-z]{5}/i); }
    const [a, b] = Object.keys(PAD), was = P.pad[b]; Q.input({ dataset: { pad: a }, value: String(was) }); assert.equal(P.pad[a], was); assert.equal(new Set(Object.values(P.pad)).size, Object.keys(PAD).length); }
});
test('every word of the book is there twice, and the old journal is gone', () => {
  for (const f of ['you', 'bag', 'settings', 'book']) { const s = readFileSync(new URL(`echo/${f}.js`, sky), 'utf8'); for (const m of s.matchAll(/\bsay\('([a-zA-Z.0-9]+)'[,)]/g)) for (const zh of [false, true]) assert.ok(say(zh, m[1]) && say(zh, m[1]) !== m[1], `${f}: ${m[1]}`); }
  assert.ok(!existsSync(new URL('combat/journal.js', sky))); assert.doesNotMatch(readFileSync(new URL('combat/integration.js', sky), 'utf8'), /journal/);
});
test('a cloak that lies folded under your own wings says so, and only then', () => {
  for (const lang of ['nl', 'zh']) {
    const W = world(lang), P = createYou(W.ctx), look = W.ctx.save.look, line = () => { P.open({ place: 'cloak' }); P.tap({ item: 'cloak3' }); return bare(P.html()); }, folded = lang === 'zh' ? /现在看不到/ : /You do not see it now/;
    assert.doesNotMatch(line(), folded); look.back = 'sundown'; const said = line(); assert.match(said, folded); assert.ok(said.includes(W.ctx.t.of(WEAR_ID.sundown.name))); assert.doesNotMatch(said, /\{w\}/);
    look.who = 'masker'; assert.doesNotMatch(line(), folded, 'he never has them on, so his cloak is there to see'); look.who = 'lan'; look.back = ''; assert.doesNotMatch(line(), folded);
  }
});
