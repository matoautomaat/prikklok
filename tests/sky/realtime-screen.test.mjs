// What stands on the glass in a fight: a new player gets three short lines and then never again, a controller finds its way
// through the menus, the card says what now, and the longest words of both languages fit on the smallest phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LINES, MOST, createLessons } from '../../web/sky/combat/hints.js';
import { REPEAT, createHand, next } from '../../web/sky/combat/pad_menu.js';
import { createParts } from '../../web/sky/combat/reward_parts.js';
import { goalOf, ITEMS } from '../../web/sky/combat/reward_words.js';
import { changeHero, heroOf } from '../../web/sky/echo/rules/hero.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { sizes } from '../../web/sky/combat/diamond.js';

const bench = () => {
  const kept = new Set(), l = createLessons({ told: k => kept.has(k), tell: k => kept.add(k) }), foe = { hp: 10, cue: null };
  const F = { stats: { skills: [38, 21, 8] }, hero: { breath: 0, action: null, answer: 0 }, enemies: [foe], result: null }, seen = [];
  const run = (n, ev = []) => { for (let i = 0; i < n; i++) { const k = l.fight(F, i ? [] : ev, 1 / 60)?.k; if (k && seen.at(-1) !== k) seen.push(k); } };
  return { kept, l, foe, F, seen, run };
};

test('the first fight: get away when it winds up, strike back at once, then a spell; three lines and that was it', () => {
  const { kept, l, foe, F, seen, run } = bench(); l.begin(); assert.equal(l.first, true);
  foe.cue = {}; run(1); assert.equal(l.now.k, 'swipe', 'at the first sign');
  run(20, [{ type: 'dodge' }]); assert.equal(l.now, null); foe.cue = null; F.hero.answer = 1.4; run(1); assert.equal(l.now.k, 'back', 'while the answer counts');
  F.hero.answer = 0; run(1); assert.equal(l.now, null, 'not a moment longer'); F.hero.answer = 1.4; run(1); assert.equal(l.now.k, 'back', 'the next chance, as long as it was not done');
  run(2, [{ type: 'hit', answer: true }]); assert.equal(l.now, null); assert.ok(kept.has('rt.back')); F.hero.answer = 0;
  F.hero.breath = 100; run(200); assert.equal(new Set(seen).size, MOST); assert.deepEqual([...new Set(seen)], ['swipe', 'back', 'full']);
  run(1, [{ type: 'cast', skill: 21 }]); run(900); assert.equal(new Set(seen).size, MOST, 'no fourth one');
  l.end(); l.begin(); assert.equal(l.first, false); const n = seen.length; run(300); F.hero.breath = 0; foe.cue = {}; F.hero.answer = 1.4; run(300); assert.deepEqual(seen.slice(n).filter(k => k !== 'hold'), [], 'never again');
});

test('who does not do it reads it twice, not for ever: after the fight it is over', () => {
  const { kept, l, foe, seen, run } = bench(); l.begin(); foe.cue = {};
  for (let i = 0; i < 12; i++) run(400, [{ type: 'hurt' }]);
  assert.equal(seen.length, 1); // one kind of line
  l.end(); assert.ok(kept.has('rt.swipe')); assert.ok(!kept.has('rt.back'), 'never shown: it still may come once');
});

test('a dodge that dodged nothing is no chance: nobody says "strike now"', () => {
  const { l, F, run } = bench(); l.begin(); F.hero.answer = 1; F.hero.hasty = true; run(3); assert.equal(l.now, null);
});

test('a controller: the nearest button in the direction, a held direction repeats, a button counts when it is let go', () => {
  const spots = [{ x: 100, y: 100 }, { x: 200, y: 104 }, { x: 100, y: 200 }, { x: 300, y: 100 }];
  assert.equal(next(spots[0], spots, [1, 0]), 1); assert.equal(next(spots[0], spots, [0, 1]), 2); assert.equal(next(spots[0], spots, [-1, 0]), -1); assert.equal(next(spots[1], spots, [1, 0]), 3);
  const pad = (...on) => ({ axes: [0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) })) }), read = createHand();
  assert.deepEqual(read(pad(13)).way, [0, 1]); let n = 0; for (let i = 0; i < REPEAT[0] + REPEAT[1]; i++) if (read(pad(13)).way) n++; assert.equal(n, 2);
  assert.deepEqual(read(pad(0)).up, []); assert.deepEqual(read(pad()).up, [0]); assert.deepEqual(read(pad()).up, []);
  assert.deepEqual(read({ ...pad(), axes: [0, -.9] }).way, [0, -1], 'the stick too');
  read(pad()); read(pad(9)); read.fresh(); read(pad(9)); assert.deepEqual(read(pad()).up, [], 'Start opened this page: letting go of it does not close it'); read(pad(9)); assert.deepEqual(read(pad()).up, [9], 'the next one does');
});

// Wide enough letters: a Chinese sign is one em, a bold Latin letter .58 on average, a space or thin sign less.
const wide = (s, px) => [...s].reduce((n, c) => n + (/[\u2e80-\uffef]/.test(c) ? 1 : /[ .,:·'!?il|]/.test(c) ? .3 : /[A-ZMW]/.test(c) ? .72 : .56), 0) * px;
const words = (s, zh) => zh ? [s] : s.split(' ');

test('320 px wide: every line of help fits in two rows beside the weapon, in both languages', () => {
  const box = Math.min(.46 * 320, 230) - 24, { s, a } = sizes(320, 568);
  for (const [k, l] of Object.entries(LINES)) l.glass.forEach((text, i) => {
    assert.ok(wide(text, 15) <= box * 1.85, `${k}: ${text}`); for (const w of words(text, i)) assert.ok(wide(w, 15) <= box || i, `${k}: ${w}`);
  });
  assert.ok(12 + .87 * s + s / 2 + a / 2 + 9 + box + 24 <= 320, 'and the line itself stays on the glass');
});

test('320 px wide: the name and level of every animal fit above its bar', () => {
  for (const q of SPECIES) for (const form of q.stages) for (const i of [0, 1]) assert.ok(wide(form.name[i] + '  ·  60', 13) <= .6 * 320 - 24, form.name[i]);
});

test('what now: how much is missing, or a button to the very thing when it can be done; who is near', () => {
  const p = zh => createParts({ word: (a, b) => zh ? b : a, t: { lang: zh ? 'zh' : 'nl', of: q => q[zh ? 1 : 0] } }), text = s => s.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const h = { ...structuredClone(heroOf({})), dust: 1 }, id = Object.keys(ITEMS).find(i => { const q = structuredClone(h); try { changeHero(q, { goal: i }); } catch { return false; } const g = goalOf(q); return g && g.kind !== 'win' && g.need > 1; });
  changeHero(h, { goal: id }); const g = goalOf(h);
  assert.match(text(p(false).next(g)), new RegExp(`Nog ${g.need - g.have} stof voor`)); assert.doesNotMatch(p(false).next(g), /button/);
  assert.match(text(p(true).next(g)), new RegExp(`再得 ${g.need - g.have} 星屑`));
  const can = p(false).next({ ...g, have: g.need }); assert.match(can, new RegExp(`data-go="${id}"`)); assert.match(text(can), /Je kunt/);
  assert.match(text(p(false).next(null, { name: 'Kwaki', level: 4 })), /Vlakbij: Kwaki, niveau 4/); assert.equal(p(false).next(null), '');
});

// ui.js needs a whole page; the piece itself is lifted out of the file, so that the test reads what the game runs.
test('Turn your phone: once on this device, for a moment, and never in the way of playing upright', () => {
  const src = readFileSync(new URL('../../web/sky/ui.js', import.meta.url), 'utf8'), from = src.indexOf('let turned = false; function tip()'), body = src.slice(from, src.indexOf('\n  }', from) + 4);
  assert.ok(from > 0); assert.match(src, /root\.classList\.add\('is-upright'\)/); assert.doesNotMatch(src, /turnOnce/);
  const kept = new Map(), page = (tall, broken = false) => { const cls = new Set(), later = []; const win = { localStorage: { getItem: k => { if (broken) throw 1; return kept.get(k); }, setItem: (k, v) => { if (broken) throw 1; kept.set(k, v); } }, matchMedia: () => ({ matches: q.tall }) }, turn = { classList: { add: c => cls.add(c), remove: c => cls.delete(c) } };
    const q = { tall, cls, later, tip: new Function('win', 'turn', 'root', 'soon', 'at', body + '; return tip;')(win, turn, { classList: { contains: () => true } }, (_, ms, f) => later.push(f), null), run: () => later.shift()?.() }; return q; };
  let q = page(false); q.tip(); q.run(); assert.equal(q.cls.size, 0, 'on a wide screen it is never shown'); assert.equal(kept.size, 0); q.tall = true; q.tip(); q.run(); assert.ok(q.cls.has('is-on')); assert.ok(kept.has('sky.turn')); q.run(); assert.equal(q.cls.size, 0, 'and it goes by itself');
  q = page(true); q.tip(); q.run(); assert.equal(q.cls.size, 0, 'the second time it is not even shown');
  q = page(true, true); q.tip(); q.run(); assert.ok(q.cls.has('is-on'), 'a private window has no memory: shown, no fault'); q.tip(); assert.equal(q.later.length, 1);
});
