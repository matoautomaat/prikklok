// The phone is turned round with a thumb on the glass (input.js): you walk on, the thumb does not have to come up. NODE_PATH=$(npm root -g)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)';
let server, browser, page, cdp;
const PAGE = `<meta name=viewport content="width=device-width"><style>body{margin:0}#r,.sky-pad{position:fixed;inset:0;touch-action:none}.sky-btns{position:fixed;right:0;bottom:0;width:60px;height:60px}.sky-tb{width:60px;height:60px;position:absolute}</style><div id=r></div>
<script type=module>import { createInput } from './sky/input.js'; const i = window.i = createInput(document.querySelector('#r')); i.attach(); window.read = () => { const o = i.read(); return [o.x, o.z].map(v => Math.round(v * 100) / 100); };</script>`;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { if (q.url === '/') { s.setHeader('content-type', 'text/html'); return s.end(PAGE); } try { const b = await readFile(new URL('.' + q.url, WEB)); s.setHeader('content-type', 'text/javascript'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });
const open = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); page = await c.newPage(); cdp = await c.newCDPSession(page); await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.read); };
const touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) }), read = () => page.evaluate(() => window.read());
const lying = async () => { await page.setViewportSize({ width: 844, height: 390 }); await page.waitForFunction(() => matchMedia('(orientation: landscape)').matches); await page.waitForTimeout(80); };

test('turned while walking: you go on, and the thumb steers from where it is now', { skip }, async () => {
  await open(); await touch('touchStart', [80, 700]); await touch('touchMove', [80, 650]); assert.deepEqual(await read(), [0, -1]);
  await lying(); assert.deepEqual(await read(), [0, -1], 'the hero walks on');
  await touch('touchMove', [300, 200]); assert.deepEqual(await read(), [0, -1], 'the first new place of the thumb is no push');
  await touch('touchMove', [344, 244]); const [x, z] = await read(); assert.ok(x > 0.6 && z > -0.8, `${x} ${z}`);
  await touch('touchEnd'); assert.deepEqual(await read(), [0, 0], 'let go is let go');
  await touch('touchStart', [100, 300]); await touch('touchMove', [100, 250]); assert.deepEqual(await read(), [0, -1], 'and a new thumb walks');
  await touch('touchEnd');
});
test('a thumb that got lost in the turn does not walk on for ever, and the next one works', { skip }, async () => {
  await open(); await touch('touchStart', [80, 700]); await touch('touchMove', [80, 650]); await lying(); await page.waitForTimeout(1600); assert.deepEqual(await read(), [0, 0]);
  await touch('touchEnd'); await touch('touchStart', [100, 300]); await touch('touchMove', [100, 250]); assert.deepEqual(await read(), [0, -1]); await touch('touchEnd');
});
test('a thumb that looks round while the phone turns does not throw the view about', { skip }, async () => {
  await open(); await touch('touchStart', [300, 600]); await touch('touchMove', [320, 600]); await page.evaluate(() => window.i.look({})); await lying();
  await touch('touchMove', [700, 100]); assert.deepEqual(await page.evaluate(() => { const o = window.i.look({}); return [o.lookX, o.lookY]; }), [0, 0]);
  await touch('touchMove', [710, 100]); assert.equal(await page.evaluate(() => window.i.look({}).lookX), 10); await touch('touchEnd');
});
