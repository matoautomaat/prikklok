// The order at the end of the snow quest: both home, the painted film, her song with the palace that rises, and the palace stands. No card in between, and the story waits for no line.
import test from 'node:test'; import assert from 'node:assert/strict';
import { WORDS } from '../../web/sky/echo/snow/texts.js'; import { PLACES } from '../../web/sky/echo/snow/places.js';
import { SIZES, chromium, game, playing, serve, sings, stands, story, wait } from './snow/cinema_page.mjs';
for (const size of SIZES) test(`the painted film comes first, then the story film, then the palace; and the button on her page, at ${size.join('x')}`, { skip: !chromium && 'no Playwright', timeout: 600000 }, async () => {
  const S = await serve(); let g; try {
    g = await game(S, size, 'rise'); const { p } = g; await sings(p); await playing(p); await g.shot('first'); const a = await p.evaluate(() => { const c = __sky.parts.snow.conductor, v = document.querySelector('.cine video'); return { muted: v.muted, film: !!c.film, solids: c.solids.length, card: !!document.querySelector('.cine-v') }; }); assert.deepEqual([a.muted, a.film, a.card], [false, false, false]); assert.ok(S.film.length > 0); assert.ok(a.solids < 100, 'no palace before her song');
    const c = await p.locator('.cine-x').boundingBox(); await p.touchscreen.tap(c.x + 22, c.y + 22); await story(p); await wait(1500); await p.evaluate(() => __sky.parts.snow.conductor.film.skip()); await p.waitForFunction(() => !__sky.parts.snow.conductor.film && __sky.parts.snow.conductor.solids.length > 100, null, { timeout: 60000 }); await wait(1500); await stands(p, 'after the film'); assert.equal(await p.locator('.cine-v, .cine').count(), 0, 'no second film and no card after it');
    await p.evaluate(async () => { const { createStory } = await import('./echo/tales/book.js'), g = window.__sky; window.__book = createStory({ ui: g.ui, t: g.t, store: g.store, told: k => g.save.told(k), audio: null, save: g.save, rest: on => { window.__rest = on; } }); window.__book.open('ice'); }); await p.waitForSelector('.st-film', { timeout: 20000 }); await wait(500); await g.shot('page'); const b = await p.locator('.st-film').boundingBox(); assert.ok(b.y + b.height <= size[1] && b.height >= 44, 'the button can be reached'); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await playing(p); assert.equal(await p.evaluate(() => window.__rest), true);
    const x = await p.locator('.cine-x').boundingBox(); await p.touchscreen.tap(x.x + 22, x.y + 22); await wait(600); assert.equal(await p.evaluate(() => window.__rest), false); assert.ok(await p.locator('.st-film').count(), 'back on the page'); await p.evaluate(() => window.__book.close()); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
for (const size of SIZES) test(`no line, or the phone refuses: a calm card, and the story goes on, at ${size.join('x')}`, { skip: !chromium && 'no Playwright', timeout: 600000 }, async () => {
  const S = await serve(); let g; try {
    S.mode = 'gone'; g = await game(S, size, 'rise'); const { p } = g; await sings(p); await p.waitForSelector('.cine-v.is-on', { timeout: 60000 }); await wait(900); await g.shot('card'); const box = await p.locator('.cine-c').boundingBox(); assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= size[0] && box.y + box.height <= size[1], 'the card fits'); assert.deepEqual(await p.locator('.cine-c button').allTextContents(), [WORDS.b_film[0], WORDS.b_later[0]]); assert.ok(await p.evaluate(() => document.querySelector('.cine-c img').naturalWidth > 100));
    const later = await p.locator('.cine-c button').nth(1).boundingBox(); await p.touchscreen.tap(later.x + 20, later.y + 20); await story(p); assert.equal(await p.locator('.cine-v, .cine').count(), 0); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
test('the line breaks in the middle of the film: no question, her song begins by itself', { skip: !chromium && 'no Playwright', timeout: 400000 }, async () => {
  const S = await serve(); let g; try {
    S.mode = 'short'; g = await game(S, SIZES[1], 'rise'); const { p } = g; await sings(p); await playing(p); S.mode = 'gone'; await p.evaluate(() => { window.__asked = 0; new MutationObserver(() => { if (document.querySelector('.cine.is-lost, .cine-v')) window.__asked++; }).observe(document.body, { subtree: true, childList: true, attributes: true }); }); await story(p); assert.equal(await p.evaluate(() => window.__asked), 0, 'nothing to press'); await wait(1500); assert.equal(await p.locator('.cine').count(), 0, 'the black is gone'); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
test('with less movement too: the film skipped, the palace is drawn before you, and also when you open the game again', { skip: !chromium && 'no Playwright', timeout: 600000 }, async () => {
  const S = await serve(); let g; try {
    g = await game(S, SIZES[1], 'rise'); const { p } = g; await p.emulateMedia({ reducedMotion: 'reduce' }); await sings(p); await playing(p); const c = await p.locator('.cine-x').boundingBox(); await p.touchscreen.tap(c.x + 22, c.y + 22); await story(p); await wait(1500); await p.evaluate(() => __sky.parts.snow.conductor.film.skip()); await stands(p, 'less movement'); await wait(1500);
    await p.goto(p.url().replace('&snow=rise', '')); await p.waitForFunction(() => window.__sky && __sky.state === 'play' && __sky.parts.snow?.conductor, null, { timeout: 170000 }); await p.evaluate(({ x, z }) => __sky.set(x, .3, z, Math.PI), PLACES.player); await stands(p, 'opened again'); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
