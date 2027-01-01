import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
const read = f => readFile(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8');
test('an open list (friends, dances) lies over bubbles, marks and "Decorate", and never on the book', async () => {
  const o = await read('online.js'), h = await read('house.js'), z = +o.match(/\.sky-layer:has\(>\.on-pop:not\(\[hidden\]\)\)\{z-index:(\d+)\}/)?.[1];
  assert.ok(z > +h.match(/\.hs-layer\{[^}]*z-index:(\d+)/)[1]); assert.match(o, /\.sky:not\(\[data-view=play\]\) \.on-pop\{display:none\}/);
});
test('while you cook the friends and dance buttons are away: the recipe bar lies there', async () => { const o = await read('online.js'); for (const b of ['on-btn', 'da-btn']) assert.match(o, new RegExp(`\\.is-cook \\.${b},[^{]*\\{display:none !important\\}`)); });
