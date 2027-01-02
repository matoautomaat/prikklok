// WOLKENTUIN: what somebody says and the line of the quest win over names, signs and loot (web/sky/echo/speech_first.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { STRONG, WEAK, createSpeechFirst, under } from '../../web/sky/echo/speech_first.js';

const box = (left, top, w, h) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h });
const el = r => { const c = new Set(); return { r, c, getBoundingClientRect: () => r, classList: { add: k => c.add(k), remove: k => c.delete(k) } }; };
function page(o) { let f = null, gone = 0; const root = { ownerDocument: { createElement: () => ({ remove() { gone++; } }), head: { append() {} } }, querySelectorAll: q => (q === STRONG ? o.speech : q === WEAK ? o.labels : /sky-hint/.test(q) ? o.hints : o.keys) || [] }; const S = createSpeechFirst({ root, ui: { each(g) { f = g; return () => { f = null; }; } } }); return { S, step: dt => f?.(dt), get gone() { return gone; }, get runs() { return !!f; } }; }

test('over it, beside it, just touching it', () => { const a = box(100, 100, 50, 20); assert.equal(under(a, [box(120, 110, 80, 40)]), true); assert.equal(under(a, [box(200, 100, 50, 20)]), false); assert.equal(under(a, [box(149, 100, 50, 20)]), false, 'one pixel is no lying over'); assert.equal(under(a, []), false); });
test('a label steps back while a balloon is there, and comes back after it; what lies free is never touched', () => {
  const sign = el(box(110, 100, 40, 30)), free = el(box(300, 300, 40, 30)), say = [el(box(100, 90, 120, 50))], o = { speech: say, labels: [sign, free] }, p = page(o); p.step(.016); assert.ok(sign.c.has('sf-under')); assert.equal(free.c.size, 0); assert.equal(p.S.hidden, 1);
  o.speech = []; p.step(.016); assert.ok(sign.c.has('sf-under'), 'not looked at in every picture'); p.step(.25); assert.equal(sign.c.size, 0);
});
test('something without a size is not there; a word about the buttons gives way to the button alone', () => {
  const sign = el(box(10, 10, 20, 20)), hint = el(box(200, 300, 100, 20)), o = { speech: [el(box(0, 0, 0, 0))], labels: [sign], hints: [hint], keys: [el(box(180, 290, 90, 44))] }, p = page(o); p.step(.016); assert.equal(sign.c.size, 0); assert.ok(hint.c.has('sf-under')); o.keys = []; o.speech = [el(box(200, 300, 100, 20))]; p.step(.25); assert.equal(hint.c.size, 0);
});
test('when you leave the land everything is as it was', () => { const sign = el(box(10, 10, 20, 20)), p = page({ speech: [el(box(0, 0, 50, 50))], labels: [sign] }); p.step(.016); assert.equal(sign.c.size, 1); p.S.dispose(); assert.equal(sign.c.size, 0); assert.equal(p.gone, 1); assert.equal(p.runs, false); });
test('what you can press or must read stays: never the balloon, the line, a button, a bar of a fight or an arrow to who attacks you', () => { for (const k of ['tl-b', 'tl-q', 'qu-line', 'sky-do', 'rt-label', 'rt-life', 'qm']) assert.ok(!WEAK.includes(k), k); assert.match(WEAK, /rt-moods i:not\(\[hidden\]\):not\(\.is-arrow\)/); });
