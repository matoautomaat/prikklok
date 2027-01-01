import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import { bookWait } from '../../web/sky/echo/book_wait.js';
test('the first tap on the book shows an empty page at once, and its cross closes it', () => {
  const made = [], x = { setAttribute() {} }, root = { ownerDocument: { createElement: () => ({ setAttribute() {}, querySelector: () => x, remove() { made.pop(); } }) }, querySelector: () => null, insertBefore: e => made.push(e) };
  const w = bookWait({ root, icon: () => '' }, k => k); assert.equal(made.length, 1); assert.equal(w.gone, false); x.onclick(); assert.equal(made.length, 0); assert.equal(w.gone, true);
});
test('main.js: the page stands before the pages are fetched, and a closed one does not open the book later', async () => {
  const s = await readFile(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), f = s.slice(s.indexOf('async function openBook('), s.indexOf('function closeBook('));
  assert.ok(f.indexOf('bookWait(ui, t)') > 0 && f.indexOf('bookWait(ui, t)') < f.indexOf('await book_()')); assert.match(f, /wait\?\.gone/); assert.match(f, /G\.bookWait && !G\.bookWait\.gone/);
});
test('no fight starts under the empty page, and it goes when a film, a journey or a fight comes', async () => {
  const s = await readFile(new URL('../../web/sky/main.js', import.meta.url), 'utf8'); assert.match(s, /available: \(\) => play\(\) && !parts\.ride\?\.on && !\(G\.bookWait && !G\.bookWait\.gone\)/); assert.match(s, /!G\.bookWait\.gone && \(scene \|\| G\.leaving \|\| parts\.combat\?\.on \|\| p\.dead > 0\)\) G\.bookWait\.shut\(\)/);
});
