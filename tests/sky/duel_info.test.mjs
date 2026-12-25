// The card that explains an ability is made from the data of the move: every move, new ones too, explains itself in both languages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { texts } from '../../web/sky/texts.js';
import { MOVES, learnsOf } from '../../web/sky/echo/rules/moves.js';
import { GIANT_MOVES } from '../../web/sky/echo/rules/giants.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { createField } from '../../web/sky/echo/rules/field.js';
import { KNOWN, cardOf, chipsOf, infoOf } from '../../web/sky/echo/duel_info.js';
import { createProfile } from '../../web/sky/profile.js';

const T = { nl: texts('nl'), zh: texts('zh') }, ALL = [...Object.keys(MOVES), ...GIANT_MOVES.map(m => m.id)];
const lost = f => { const w = console.warn, l = []; console.warn = (...a) => l.push(a.join(' ')); try { f(); } finally { console.warn = w; } return l; };

test('every move explains itself, in English and Chinese, with nothing left open', () => {
  let n = 0; for (const [lang, t] of Object.entries(T)) for (const id of ALL) {
    let o, h; const w = lost(() => { o = infoOf(id, t); h = cardOf(o, t); }); assert.deepEqual(w, [], `${lang} ${id}`); n++;
    assert.ok(o.name && o.text && o.cost && o.wait && o.sign, id); assert.doesNotMatch(h, /undefined|NaN|null|\{\w\}|\[object/, `${lang} ${id}: ${h}`);
    assert.equal(o.lines.length >= Object.keys(MOVES[id].effect || {}).filter(k => k !== 'chance').length, true, `${id}: an effect without a line`);
    if (MOVES[id].power > 0) assert.ok(o.strength >= 1 && o.strength <= 5 && o.sure, id); else assert.equal(o.strength, 0);
    if (lang === 'zh') assert.doesNotMatch(h.replace(/<[^>]*>/g, ''), /[a-z]{3}/i, id);
  }
  assert.ok(n >= 120, 'cards: ' + n);
});

test('every effect the rules know has its own words', () => { for (const id of ALL) for (const k of Object.keys(MOVES[id].effect || {})) assert.ok(KNOWN.includes(k), `${id}: ${k}`); });

test('strong ones have more drops than taps, and a style counts', () => {
  const s = (id, style) => infoOf(id, T.nl, { style }).strength; assert.ok(s('skyrocket') === 5 && s('lampoil') === 1 && s('kilnbreath') > s('coaltoss')); assert.ok(s('kilnbreath', 'strong') > s('kilnbreath', 'quick'));
});

test('in a fight it says how it works on who stands there', () => {
  const c = (species, level = 10) => ({ id: species, species, stage: 0, level, temper: 'calm', hue: 'plain' }), at = (mine, foe, id) => { const F = createField({ seed: 5, mine: [{ ...c(mine), moves: learnsOf(mine).slice(0, 4).map(q => q.move) }], theirs: [{ ...c(foe), moves: learnsOf(foe).slice(0, 4).map(q => q.move) }] }); return infoOf(id, T.nl, { p: F.preview(id), left: 3 }); };
  const me = 'snippo'; for (const [foe, k] of [['bambas', 'good'], ['zijdra', 'bad'], ['lumi', 'even']]) { const o = at(me, foe, 'wicktap'); assert.equal(o.now[0].k, k, foe); assert.match(o.now[0].s, /Hits for \d+ to \d+/); assert.match(o.cost, /, 3 of \d+ left/); }
});

test('a chip for every ability, and all of every kind can be opened; the book shows no battle moves any more', () => {
  for (const s of SPECIES) { const h = chipsOf(learnsOf(s.id).map(q => ({ id: q.move, level: q.level > 1 ? q.level : 0 })), T.nl); assert.equal(h.match(/data-info=/g).length, learnsOf(s.id).length, s.id); }
  for (const f of ['book.js', 'book_dex.js']) assert.doesNotMatch(readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''), /chipsOf\(|movesOf\(|learnsOf\(/);
});

test('double speed is remembered, and an old save has it off', () => {
  const kept = new Map(), store = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) }, a = createProfile('x', store); assert.equal(a.settings.swift, false); a.set({ swift: true }); assert.equal(createProfile('x', store).settings.swift, true);
});
