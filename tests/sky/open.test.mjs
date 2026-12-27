// A file of the game that does not come: asked for again after a wait, then one button; never an empty screen. In the whole game: node tests/sky/tools/refuse.cjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { script, pause, refused, MOST, TRIES } from '../../web/sky/open.js';
import { bytes } from '../../web/sky/fetch.js';
const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
test('a script that did not come is asked for again, a fault in it is not', async () => {
  const waits = [], wait = async n => { waits.push(n); }; let n = 0;
  assert.equal(await script(async () => { if (++n < 3) throw new TypeError('Failed to fetch dynamically imported module: x'); return 'in'; }, { wait }), 'in'); assert.deepEqual(waits, [1, 2]);
  n = 0; await assert.rejects(script(async () => { n++; throw new TypeError('Importing a module script failed.'); }, { wait }), /Importing/); assert.equal(n, TRIES);
  n = 0; await assert.rejects(script(async () => { n++; throw new SyntaxError('x is not defined'); }, { wait })); assert.equal(n, 1);
  n = 0; await assert.rejects(script(async () => { n++; throw new TypeError('Load failed'); }, { wait, live: () => n < 2 })); assert.equal(n, 2, 'who went back to the app is not kept busy');
});
test('the wait: longer each time, what the server asks, never endless', () => {
  for (const [n, after, low] of [[1, 0, 1], [3, 0, 4], [1, '7', 7], [1, 9999, MOST], [2, 'Wed, 21 Oct', 2]]) { const s = pause(n, after) / 1000; assert.ok(s >= low && s <= low * 1.15 + 1e-9, `${n} ${after}: ${s}`); }
  assert.deepEqual([403, 404, 408, 410, 429, 500, 503].map(refused), [true, false, true, false, true, true, true]);
});
test('a picture that is refused: again, from the server itself and not the refusal on the shelf', async () => {
  const f = new URL('../../web/sky/assets/fx/fx_s.webp', import.meta.url), good = readFileSync(f), said = [], waits = [], no = (status, after) => new Response('no', { status, headers: after ? { 'retry-after': after } : {} });
  const b = await bytes(f.href, { wait: async (n, a) => { waits.push([n, a]); }, get: async (u, o) => { said.push(o.cache); return said.length === 1 ? no(403, '30') : said.length === 2 ? no(503) : new Response(good); } });
  assert.equal(b.byteLength, good.length); assert.deepEqual(said, ['force-cache', 'no-cache', 'no-cache']); assert.deepEqual(waits, [[1, '30'], [2, null]]);
  let n = 0; await assert.rejects(bytes(f.href, { wait: async () => {}, get: async () => { n++; return no(404); } })); assert.equal(n, 1);
});
test('the door: the loading picture at once, a button after a few times, and then the game', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright'); let shut = true, asked = 0, part = 0;
  const F = { '/p.html': '<!doctype html><body></body>', '/sky/open.js': read('open.js'), '/sky/main.js': 'export const start = async o => { o.root.append("PLAYS"); return { close() {} }; };' };
  const s = createServer((q, r) => { const u = q.url.split('?')[0], no = u === '/sky/main.js' && shut || u === '/sky/combat/open.css' && part++ < 1; if (u.endsWith('.css')) F[u] ??= read(u.slice(5)); if (u === '/sky/main.js') asked++; r.writeHead(no ? 403 : F[u] ? 200 : 404, { 'content-type': u.endsWith('.js') ? 'text/javascript' : u.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(no ? 'no' : F[u] || ''); }); await new Promise(r => s.listen(0, r));
  const b = await chromium.launch(); try {
    for (const [lang, word] of [['en', 'Try again'], ['zh', '再试一次']]) {
      shut = true; asked = part = 0; const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(`http://127.0.0.1:${s.address().port}/p.html`);
      await p.evaluate(lang => { import('/sky/open.js').then(m => m.start({ root: document.body, lang })); }, lang); await p.waitForSelector('.sky-load.is-on [data-line]'); assert.equal(await p.locator('[data-do=retry]').isVisible(), false);
      const k = p.locator('[data-do=retry]'); await k.waitFor({ timeout: 20000 }); assert.equal(await k.textContent(), word); assert.ok((await k.boundingBox()).height >= 44); assert.equal(asked, TRIES); assert.equal(part, 2, 'a style that sky.css brings along: once more, and that is enough');
      shut = false; await k.click(); await p.waitForFunction(() => document.body.textContent.includes('PLAYS')); assert.equal(await p.locator('.sky-door').count(), 0); await p.close();
    }
  } finally { await b.close(); s.close(); }
});
test('the line falls away during a style: no empty screen, it is asked for again and the game comes', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), open = []; try {
    for (const cut of ['/sky/sky.css', '/sky/combat/open.css']) {
      let n = 0; const errs = [], F = { '/p.html': '<!doctype html><head><link rel="stylesheet" href="/sky/sky.css"></head><body></body>', '/sky/open.js': read('open.js'), '/sky/main.js': 'export const start = async o => { o.root.append("PLAYS"); return { close() {} }; };' };
      const s = createServer((q, r) => { const u = q.url.split('?')[0]; if (u === cut && n++ < 2) return q.socket.destroy(); /* twice: a browser may ask once more by itself */ if (u.endsWith('.css')) F[u] ??= read(u.slice(5)); r.writeHead(F[u] ? 200 : 404, { 'content-type': u.endsWith('.js') ? 'text/javascript' : u.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(F[u] || ''); }); open.push(s); await new Promise(r => s.listen(0, r));
      const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/p.html`); await p.evaluate(() => { import('/sky/open.js').then(m => m.start({ root: document.body, lang: 'en' })); });
      await p.waitForFunction(() => document.body.textContent.includes('PLAYS'), null, { timeout: 25000 }); assert.deepEqual(errs, [], cut);
      assert.ok(await p.evaluate(() => [...document.styleSheets].some(s => { try { return s.href.endsWith('/sky/sky.css') && s.cssRules.length > 20; } catch { return false; } })), 'the styles are there: ' + cut); await p.close();
    }
  } finally { await b.close(); for (const s of open) s.close(); }
});
