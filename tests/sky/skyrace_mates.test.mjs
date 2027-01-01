// The ring race with a friend, two real pages: what you fly with is what he sees. (He saw you with bare hands: the page told him nothing of the glide, and nothing of the wings you borrowed.) NODE_PATH=$(npm root -g)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp' }, P = {};
let server, browser;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), db = memoryDb(), core = createCore(db), c = await browser.newContext({ viewport: { width: 320, height: 160 } });
  for (const staff of ['a', 'b']) await core.run({ staff, action: 'start', args: { species: 'porsela', rid: 'sky-start-' + staff }, now: Date.now(), roll: .1 });
  await c.addInitScript(v => { for (const k of ['a', 'b']) { localStorage.setItem('echo.world.' + k, v); localStorage.setItem('sky.save.' + k, JSON.stringify({ settings: { together: true } })); } }, JSON.stringify(db.dump()));
  await Promise.all(['a', 'b'].map(async (k, i) => { const p = P[k] = await c.newPage(); p.setDefaultTimeout(180000); await p.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?place=bellwater&tier=low&me=${k}&name=${k}&friends=1&hour=.4&weather=clear&lang=en`); await p.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.resto?.skyrace, null, { polling: 300 }); await p.evaluate(x => __sky.set(x, 2, 39, Math.PI), 6.5 + i * 2); await p.waitForFunction(() => __sky.parts.friends?.figs.size, null, { polling: 300 }); }));
});
after(async () => { await browser?.close(); server?.close(); });

test('a friend sees the wings you borrowed, and the umbrella of who flies with it', { skip, timeout: 420000 }, async () => {
  const style = { a: 'umbrella', b: 'wings' }, seen = p => p.waitForFunction(() => { const c = [...__sky.parts.friends.figs.values()][0]?.c; return c && (c.wings?.open > .9 && c.wings.mesh.visible ? 'wings' : !c.wings && c.open > .9 ? 'umbrella' : false); }, null, { polling: 200, timeout: 30000 }).then(h => h.jsonValue(), () => 'bare hands');
  await Promise.all(['a', 'b'].map((k, i) => P[k].evaluate(([s, i]) => { const r = __sky.parts.resto.skyrace; r.style = s; __sky.parts.resto.skyrace.go({ friends: { ids: ['a', 'b'], names: ['a', 'b'], mine: i, at: __sky.store.now() + 3000 } }); }, [style[k], i])));
  await Promise.all(['a', 'b'].map(k => P[k].waitForFunction(() => __sky.parts.resto.skyrace.phase === 'fly', null, { polling: 100 })));
  assert.deepEqual([await seen(P.a), await seen(P.b)], ['wings', 'umbrella']);
  // the cross, while the other thumb steers (it did nothing: a second finger never gives a click)
  const d = await P.b.context().newCDPSession(P.b), x = await P.b.evaluate(() => { const r = document.querySelector('.sr-top button').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 2 }; }), thumb = { x: 50, y: 120, id: 1 }, touch = (type, ...touchPoints) => d.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', thumb); await touch('touchStart', thumb, x); await touch('touchEnd', x); await P.b.waitForFunction(() => !__sky.parts.resto.skyrace.phase, null, { polling: 100, timeout: 30000 }); await touch('touchEnd', thumb); // over: only what is really yours
  await P.a.waitForFunction(() => { const c = [...__sky.parts.friends.figs.values()][0]?.c; return c && !c.wings; }, null, { polling: 200, timeout: 60000 });
  // and the card that asks the other one along: its buttons too, while that one walks
  await P.a.evaluate(() => __sky.parts.resto.skyrace.quit()); await P.a.waitForFunction(() => !__sky.parts.resto.skyrace.phase && __sky.p.ground, null, { polling: 200, timeout: 30000 }); await new Promise(r => setTimeout(r, 2500));
  await P.b.evaluate(() => { const r = __sky.parts.resto.skyrace; r.mode = 'friends'; r.pick(); }); await P.b.waitForFunction(() => { const b = [...document.querySelectorAll('.sr-card button')].find(b => b.textContent.trim() === 'a'); b?.click(); return !!b; }, null, { polling: 200, timeout: 30000 });
  const e = await P.a.context().newCDPSession(P.a), no = () => P.a.evaluate(() => { const b = [...document.querySelectorAll('.sr-card:not([hidden]) button')].find(b => b.textContent.trim() === 'Not now'), r = b?.getBoundingClientRect(); return r?.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 2 } : null; });
  let q = null; for (let i = 0; i < 100 && !(q = await no()); i++) await new Promise(r => setTimeout(r, 300)); assert.ok(q, 'the card came'); assert.ok(await P.a.evaluate(() => [...document.querySelectorAll('.pl-ride')].every(b => getComputedStyle(b).visibility === 'hidden')), 'no Ride button on the card'); const go = (type, ...touchPoints) => e.send('Input.dispatchTouchEvent', { type, touchPoints }); await go('touchStart', thumb); await go('touchStart', thumb, q); await go('touchEnd', q); await P.a.waitForFunction(() => document.querySelector('.sr-card').hidden, null, { polling: 100, timeout: 20000 }); await go('touchEnd', thumb);
});
