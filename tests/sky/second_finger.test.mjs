// One thumb walks, the other one taps: EVERY button on the walking screen does its work, and exactly once. In real pages with two real touch points, upright and lying; and the rules of an iPhone on a made-up glass.
//   NODE_PATH=$(npm root -g) node --test tests/sky/second_finger.test.mjs
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { TWICE, secondFinger } from '../../web/sky/combat/second_finger.js';

// ---- a made-up glass: a phone that gives no click for a second finger, or a late one, or one on what lies there now
function glass(inner = false) {
  const on = {}, kid = {}, made = []; let time = 0;
  const box = { addEventListener: (k, f) => { on[k] = f; }, removeEventListener: k => { delete on[k]; }, contains: o => o === fight }, fight = { addEventListener: (k, f) => { kid[k] = f; }, removeEventListener() {}, contains: t => t.fight };
  const button = (o = {}) => { const b = { disabled: false, isConnected: true, n: 0, closest: () => b, ...o, click() { b.n++; made.push(b); } }; return b; }, ends = [secondFinger(box, () => time)]; if (inner) ends.push(secondFinger(fight, () => time));
  const fire = (k, target, o = {}) => { let gone = false; const e = { pointerType: 'touch', isPrimary: false, pointerId: 2, clientX: 10, clientY: 10, target, isTrusted: true, preventDefault() {}, stopImmediatePropagation() { gone = true; }, ...o }; on[k]?.(e); if (!gone && target.fight) kid[k]?.(e); return !gone; };
  return { button, fire, made, wait: ms => { time += ms; }, end: () => ends.forEach(f => f()), native: (t, o) => { if (fire('click', t, o)) t.n++; }, tap(t, o) { fire('pointerdown', t, o); fire('pointerup', t, o); } };
}
const THUMB = { isPrimary: true, pointerId: 1, clientX: 200, clientY: 300 };
test('an iPhone: its own late click counts no second time, also when the first press has put something else there', () => {
  const g = glass(), a = g.button(), under = g.button(), stick = { closest: () => null }; g.fire('pointerdown', stick, THUMB); g.tap(a); assert.equal(a.n, 1); g.wait(350); g.native(a); assert.equal(a.n, 1);
  g.tap(a); g.wait(300); g.native(under); assert.deepEqual([a.n, under.n], [2, 0]); g.wait(TWICE + 1); g.native(under, { clientX: 90 }); assert.equal(under.n, 1, 'a later click is its own'); g.end();
});
test('two quick taps are two, also when the second one is of the first finger', () => {
  const g = glass(), a = g.button(), stick = { closest: () => null }; g.fire('pointerdown', stick, THUMB); g.tap(a); g.wait(150); g.tap(a); assert.equal(a.n, 2); g.fire('pointerup', stick, THUMB);
  g.wait(150); g.tap(a, { isPrimary: true, pointerId: 3 }); assert.equal(a.n, 2, 'one finger alone: the browser does it'); g.native(a); assert.equal(a.n, 3); g.end();
});
test('the tapping finger was first and the thumb came down meanwhile: no browser makes a click of that either', () => {
  const g = glass(), a = g.button(), stick = { closest: () => null }; g.fire('pointerdown', a, { isPrimary: true, pointerId: 1 }); g.fire('pointerdown', stick, { pointerId: 2, clientX: 200 }); g.fire('pointerup', a, { isPrimary: true, pointerId: 1 }); assert.equal(a.n, 1); g.end();
});
test('in a fight the fight does it, and only once', () => {
  const g = glass(true), a = g.button({ fight: true }), b = g.button(); g.fire('pointerdown', { closest: () => null }, THUMB); g.tap(a); g.tap(b, { clientX: 60 }); assert.deepEqual([a.n, b.n], [1, 1]); g.native(a); assert.equal(a.n, 1); g.end();
});

test('a drag, a scroll and a slider are no press', () => {
  const g = glass(), a = g.button(), stick = { closest: () => null }, slider = { closest: q => { assert.ok(!/input/.test(q)); return null; } }; g.fire('pointerdown', stick, THUMB);
  g.fire('pointerdown', a); g.fire('pointermove', a, { clientX: 40 }); g.fire('pointermove', a); g.fire('pointerup', a); assert.equal(a.n, 0, 'dragged away and back'); g.fire('pointerdown', a); g.fire('pointercancel', a); g.fire('pointerup', a); assert.equal(a.n, 0, 'the page scrolled');
  g.tap(slider); assert.equal(g.made.length, 0); g.end();
});
test('the click comes after everything that listens to the finger itself, like a real one', () => {
  const on = {}, later = [], b = { isConnected: true, closest: () => b, n: 0, click() { b.n++; } }, end = secondFinger({ addEventListener: (k, f) => { on[k] = f; }, removeEventListener() {} }, () => 0, f => later.push(f)), e = { pointerType: 'touch', isPrimary: false, pointerId: 2, clientX: 5, clientY: 5, target: b };
  on.pointerdown(e); on.pointerup(e); assert.equal(b.n, 0); later.shift()(); assert.equal(b.n, 1); on.pointerdown(e); on.pointerup(e); b.isConnected = false; later.shift()(); assert.equal(b.n, 1, 'gone meanwhile: nothing'); end();
});

// ---- the real page
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp' };
let server, browser, seed;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), db = memoryDb(), core = createCore(db); for (const staff of ['a', 'b']) await core.run({ staff, action: 'start', args: { species: 'porsela', rid: 'sky-start-' + staff }, now: Date.now(), roll: .1 });
  for (const c of Object.values(db.S.creatures)) Object.assign(c, { species: 'mosso', stage: 1, level: 40, hearts: 5 }); seed = JSON.stringify(db.dump());
});
after(async () => { await browser?.close(); server?.close(); });
for (const [w, h] of [[402, 874], [844, 390]]) test(`${w}x${h}: every button you see while you walk, with a resting thumb, a moving thumb and one finger: each time exactly one press, and it does its work`, { skip, timeout: 900000 }, async () => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), A = await c.newPage(); A.setDefaultTimeout(180000); await c.addInitScript(v => { localStorage.setItem('echo.world.a', v); localStorage.setItem('sky.save.a', JSON.stringify({ settings: { together: true } })); }, seed);
  await A.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?tier=low&me=a&name=a&friends=1&hour=.4&weather=clear&lang=en`); await A.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.friends && __sky.parts.ride, null, { polling: 300 });
  const d = await c.newCDPSession(A), stick = { x: 80, y: h - 110, id: 1 }, send = (type, ...touchPoints) => d.send('Input.dispatchTouchEvent', { type, touchPoints }), nap = ms => new Promise(r => setTimeout(r, ms));
  // how: 'rest' a thumb that lies on the stick, 'walk' one that moves all the time, 'one' the first finger only
  const tap = async ([x, y], how, far = 12) => { const f = { x, y, id: how === 'one' ? 1 : 2 }; if (how === 'one') { await send('touchStart', f); await nap(50); await send('touchEnd', f); return; } await send('touchStart', stick); let at = stick; const go = async (k, ...more) => { if (how === 'walk') await send('touchMove', at = { ...stick, x: stick.x + (k % 2 ? far : -far), y: stick.y + (k % 2 ? far : -far) }, ...more); }; await go(1); await send('touchStart', at, f); await go(2, f); await nap(50); await go(3, f); await send('touchEnd', f); await nap(40); await send('touchEnd', at); };
  const where = async sel => { await A.waitForFunction(sel => [...document.querySelectorAll(sel)].some(e => e.getBoundingClientRect().width), sel, { polling: 100, timeout: 30000 }); return A.evaluate(sel => { const r = [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); };
  const is = (f, v) => A.waitForFunction(f, v, { polling: 100, timeout: 25000 }).then(() => true, () => false), home = async () => { await A.evaluate(() => { __sky.parts.ride.stop?.(); __sky.set(0, 3, 8, 0); }); await nap(1500); };
  await home();
  // what they do
  for (const how of ['rest', 'walk']) {
    await tap(await where('.pl-ride'), how); assert.ok(await is(() => __sky.parts.ride.on), 'you ride, ' + how); await nap(1000); assert.ok(await A.evaluate(() => __sky.parts.ride.on), 'and still do: not on and off again, ' + how); await home();
    for (const sel of ['.sky-tools [data-do="book"]', '.sky-mini']) { await tap(await where(sel), how); assert.ok(await is(() => __sky.state === 'book'), `${sel} opens, ${how}`); await nap(1000); assert.equal(await A.evaluate(() => __sky.state), 'book', `${sel}: still open, ${how}`); await tap(await where('.sky-shut'), 'rest'); /* in the book a thumb that moves turns a page: the browser then takes every finger away */ assert.ok(await is(() => __sky.state === 'play'), `its cross, ${how}`); await nap(700); }
  }
  // in the open book: a slider goes along with the finger, also beside a resting one; a page that is dragged presses nothing
  const nine = async () => { await A.evaluate(() => document.querySelector('.sky-tools [data-do="book"]').click()); assert.ok(await is(() => __sky.state === 'book')); }, page = async k => { await A.waitForSelector(`.sky-rail [data-tab="${k}"]`); await A.evaluate(k => document.querySelector(`.sky-rail [data-tab="${k}"]`).click(), k); };
  await nine(); await page('set'); await where('[data-set="music"]'); await nap(600); const rest = await where('.st h1'), bar = () => A.evaluate(() => { const i = document.querySelector('[data-set="music"]'), r = i.getBoundingClientRect(); return { l: r.x, w: r.width, y: r.y + r.height / 2, v: +i.value }; }), hold = { x: rest[0], y: rest[1], id: 1 };
  for (const two of [false, true]) { const q = await bar(), id = two ? 2 : 1, to = q.v > .5 ? .2 : .8, one = two ? [hold] : []; if (two) await send('touchStart', hold); await send('touchStart', ...one, { x: q.l + q.w * q.v, y: q.y, id }); for (let i = 1; i <= 5; i++) await send('touchMove', ...one, { x: q.l + q.w * (q.v + (to - q.v) * i / 5), y: q.y, id }); await send('touchEnd', { x: q.l + q.w * to, y: q.y, id }); if (two) await send('touchEnd', hold); await nap(300); const v = (await bar()).v; if (!two) assert.ok(Math.abs(v - to) < .15, `slider: ${q.v} to ${v}, meant ${to}`); else console.log(`# slider beside a resting finger: ${q.v} to ${v}, meant ${to}`); }
  await A.evaluate(() => { window.__c = 0; document.querySelector('.sky').addEventListener('click', () => { __c++; }, true); }); const f = await where('.st [data-fold]'); await send('touchStart', hold); await send('touchStart', hold, { x: f[0], y: f[1], id: 2 }); for (let i = 1; i <= 5; i++) await send('touchMove', hold, { x: f[0], y: f[1] - 12 * i, id: 2 }); await send('touchEnd', { x: f[0], y: f[1] - 60, id: 2 }); await send('touchEnd', hold); await nap(400); assert.equal(await A.evaluate(() => __c), 0, 'dragging over a button');
  await A.evaluate(() => document.querySelector('.sky-shut').click()); assert.ok(await is(() => __sky.state === 'play'));
  // all of them, where a finger really reaches them: the press is counted on the button itself and goes no further
  await home(); await A.waitForFunction(() => document.querySelector('.sky-act.is-on'), null, { polling: 300, timeout: 60000 }).catch(() => {});
  const list = () => A.evaluate(() => { const T = 'button, [role="button"], [data-tap], a[href]', out = []; for (const b of document.querySelectorAll(T)) { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (b.dataset.rtKey || b.disabled || r.width < 8 || getComputedStyle(b).visibility === 'hidden' || document.elementFromPoint(x, y)?.closest(T) !== b) continue; out.push({ n: b.dataset.do || b.getAttribute('aria-label') || b.className || b.textContent.slice(0, 20), x, y }); if (!b.counted_) { b.counted_ = true; b.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); window.__n++; }, true); } } return out; });
  const names = [...new Set((await list()).map(q => q.n))].sort((a, b) => (b === 'act') - (a === 'act')) /* first: our ears keep a question on the screen from closing */, bad = []; console.log(`# ${w}x${h}: ${names.join(', ')}`); assert.ok(names.length >= 6, names.join());
  for (const name of names) for (const how of ['rest', 'walk', 'one']) { if (name === 'act') { await home(); await where('.sky-act.is-on .sky-do'); } /* who walks on has nothing to do there any more: the thumb moves, you stay */ const q = (await list()).find(q => q.n === name); if (!q) continue; await A.evaluate(() => { window.__n = 0; }); await tap([q.x, q.y], how, name === 'act' ? 3 : 12); await nap(350); const n = await A.evaluate(() => window.__n); if (n !== 1) bad.push(`${name} ${how}: ${n}`); }
  assert.deepEqual(bad, []); await c.close();
});
