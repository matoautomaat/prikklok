// The card castle: what you see and read. Every card, object, room and discipline has its own painting, every line is there in both
// languages, and the pictures only use what the page allows (no address outside).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PICS, hasPic, pic } from '../../web/sky/echo/cards/art.js';
import * as D from '../../web/sky/echo/cards/data.js';
import { cardSigns } from '../../web/sky/echo/cards/rules.js';
import { KEYS, texts } from '../../web/sky/texts.js';

const src = fs.readFileSync(new URL('../../web/sky/echo/cards/table.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../../web/sky/sky.css', import.meta.url), 'utf8');

test('every card, object, room and discipline has a painting of its own', () => {
  const need = [...D.CARDS.map(c => c.id), ...D.RELICS.map(r => r.id), ...Object.keys(D.KINDS).map(k => 'r.' + k), ...D.DISCIPLINES.map(d => 'd.' + d.id)];
  for (const id of need) assert.ok(hasPic(id), id);
  const cards = D.CARDS.map(c => pic(c.id)); assert.equal(new Set(cards).size, cards.length); // no two cards look the same
});
test('a painting is a whole drawing that stands on itself', () => {
  for (const id of PICS) { const u = decodeURIComponent(pic(id).match(/src="data:image\/svg\+xml,([^"]+)"/)[1]); assert.ok(!/NaN|undefined|null/.test(u), id); assert.ok(!/href=|url\((?!#)/.test(u), id); assert.equal((u.match(/<g[ >]/g) || []).length, (u.match(/<\/g>/g) || []).length, id); assert.ok(u.length < 16000, `${id} ${u.length}`); }
});
test('the little signs: at most three, and each has a shape', () => {
  const shapes = new Set([...src.slice(src.indexOf('export const SIGN'), src.indexOf('const COIN')).matchAll(/(\w+): svg\(/g)].map(m => m[1]));
  for (const c of D.CARDS) for (const plus of [0, 1, 2]) { const l = cardSigns(c.id, plus); assert.ok(l.length > 0 && l.length <= 3, c.id); for (const q of l) assert.ok(shapes.has(q.s), q.s); }
});
test('every line the table asks for is there, in English and Chinese', () => {
  const used = new Set([...src.matchAll(/'(cc\.[a-z.]+[a-z])'/g)].map(m => m[1])), nl = texts('nl'), zh = texts('zh'); assert.ok(used.size > 50);
  for (const k of used) assert.ok(KEYS.includes(k), k); for (const d of D.DISCIPLINES) assert.ok(KEYS.includes('cc.d.' + d.id), d.id); for (const k of ['play', 'play.pc', 'next', 'end', 'echo']) assert.ok(KEYS.includes('cc.hint.' + k), k);
  for (const k of KEYS.filter(k => k.startsWith('cc.'))) { assert.ok(nl(k) && zh(k), k); assert.doesNotMatch(nl(k), /shift|schedule|wage|salary|\bhours|\bwork/i, k); if (k.startsWith('cc.hint')) assert.ok(nl(k).length <= 56, `${k}: a hint is short`); }
});
test('no letter smaller than 12 points', () => {
  const part = css.slice(css.indexOf('/* ---- the card castle'), css.indexOf('/* ---- map (')); assert.ok(part.length > 1000);
  for (const m of part.matchAll(/(?:font: [^;}]*?|font-size: )(\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 12, m[0]);
});
test('a tap too many costs nothing: not a turn, not the card in the lamp, not a choice', () => { // seen in a browser on 24 December; these lines keep it so
  assert.match(src, /if \(doing !== 'end'\) next = a; return;/); assert.match(src, /Date\.now\(\) - kept < 700/); assert.match(src, /pick: v => \{ pickd = v;/); assert.match(src, /if \(uid && !\[\.\.\.HAND\.children\]\.some/); assert.match(src, /if \(since < 700\) return;/); assert.match(src, /if \(now - paid < 450\) return;/); assert.match(css, /\.cc-hand \{ isolation: isolate;/);
});
