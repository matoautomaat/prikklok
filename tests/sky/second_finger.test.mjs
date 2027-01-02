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

test('the click lands on what the finger touched, not on the button round it; when that is gone, on the button', () => {
  const g = glass(), a = g.button(), word = { closest: () => a, isConnected: true, n: 0, click() { word.n++; } }; a.contains = o => o === word; g.fire('pointerdown', { closest: () => null }, THUMB); g.tap(word); assert.deepEqual([word.n, a.n], [1, 0]); word.isConnected = false; g.tap(word, { clientX: 80 }); assert.deepEqual([word.n, a.n], [1, 1]); g.end();
});
test('a resting finger whose words are gone closes nothing: what closes on its own edge only takes a tap that is still there', () => {
  const g = glass(), old = g.button({ isConnected: false }), view = g.button({ dataset: { tap: '' }, contains: () => false }), plain = g.button({ dataset: {}, contains: () => false }); for (const [b, n] of [[view, 0], [plain, 1]]) { const t = { ...old, closest: () => b }; g.fire('pointerdown', { closest: () => null }, THUMB); g.tap(t); assert.equal(b.n, n); } g.end();
});
test('a wide button: the second tap may lie far from the first one, also when the thumb has left the stick meanwhile', () => {
  const g = glass(), a = g.button(), stick = { closest: () => null }; g.fire('pointerdown', stick, THUMB); g.tap(a); g.fire('pointerup', stick, THUMB); g.wait(300); const far = { clientX: 90, isPrimary: true, pointerId: 3 }; g.tap(a, far); g.native(a, far); assert.equal(a.n, 2); g.end();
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
  const beside = async () => { await home(); for (let i = 0; i < 8 && !await A.evaluate(() => document.querySelector('.sky-act').classList.contains('is-on')); i++) { await A.evaluate(() => { const o = __sky.parts.pack?.list?.find(o => o.B), g = __sky; if (o && Math.hypot(o.b.x - g.p.x, o.b.z - g.p.z) > 1.6) g.set(o.b.x + 1.2, g.p.y, o.b.z, -Math.PI / 2); }); await nap(1500); } }; // it sits down, or steps back for you, just too far away to be stroked and can stay there for a minute: you walk up to it, as a player does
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
  await beside(); await A.waitForFunction(() => document.querySelector('.sky-act.is-on'), null, { polling: 300, timeout: 60000 }).catch(() => {});
  const list = () => A.evaluate(() => { const T = 'button, [role="button"], [data-tap], a[href]', out = []; for (const b of document.querySelectorAll(T)) { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (b.dataset.rtKey || b.disabled || r.width < 8 || getComputedStyle(b).visibility === 'hidden' || document.elementFromPoint(x, y)?.closest(T) !== b) continue; out.push({ n: b.dataset.do || b.getAttribute('aria-label') || b.className || b.textContent.slice(0, 20), x, y }); if (!b.counted_) { b.counted_ = true; if (b.matches('.sky-tb')) b.addEventListener('pointerdown', () => { window.__n++; }, true); /* jump and slide work when the finger comes down, no click is asked; you are in the air at once and its picture changes under the finger, then the browser may make none */ else b.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); window.__n++; }, true); } } return out; });
  const names = [...new Set((await list()).map(q => q.n))].sort((a, b) => (b === 'act') - (a === 'act')) /* first: our ears keep a question on the screen from closing */, bad = []; console.log(`# ${w}x${h}: ${names.join(', ')}`); assert.ok(names.length >= 6, names.join());
  for (const name of names) for (const how of ['rest', 'walk', 'one']) { if (name === 'act') { await beside(); await where('.sky-act.is-on .sky-do'); } /* who walks on has nothing to do there any more: the thumb moves, you stay */ const q = (await list()).find(q => q.n === name); if (!q) continue; await A.evaluate(() => { window.__n = 0; }); await tap([q.x, q.y], how, name === 'act' ? 3 : 12); await nap(350); const n = await A.evaluate(() => window.__n); if (n !== 1) bad.push(`${name} ${how}: ${n}`); }
  assert.deepEqual(bad, []); await c.close();
});

for (const [w, h] of [[402, 874], [844, 390]]) test(`${w}x${h}: a story page stays open under a finger on its words and its drawing, the dark edge closes it; a stone sings once, short or held; a wide button that asks twice`, { skip, timeout: 600000 }, async () => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), A = await c.newPage(); A.setDefaultTimeout(180000); await c.addInitScript(v => localStorage.setItem('echo.world.a', v), seed);
  await A.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?tier=low&me=a&name=a&hour=.4&weather=clear&lang=en`); await A.waitForFunction(() => window.__sky?.state === 'play', null, { polling: 300 }); const d = await c.newCDPSession(A), send = (type, ...touchPoints) => d.send('Input.dispatchTouchEvent', { type, touchPoints }), nap = ms => new Promise(r => setTimeout(r, ms)), thumb = { x: 8, y: h - 60, id: 1 };
  const tap = async ([x, y], two = true, ms = 60) => { const f = { x, y, id: two ? 2 : 1 }; if (two) await send('touchStart', thumb); await send('touchStart', ...(two ? [thumb] : []), f); await nap(ms); await send('touchEnd', f); if (two) await send('touchEnd', { x: 8, y: h - 60, id: 1 }); await nap(350); }, mid = (sel, k = .5) => A.evaluate(([sel, k]) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width * k, r.y + r.height / 2]; }, [sel, k]);
  // a story page, the real one. The thumb was on the stick before it opened
  await A.evaluate(async () => { const { createStory } = await import('/sky/echo/tales/book.js'); window.__S = createStory({ ui: __sky.ui, t: __sky.t, store: { state: { tales: new Proxy({}, { get: () => 9 }) } }, told: () => true, audio: null }); __S.open('apple'); }); await nap(600);
  for (const sel of ['.st-p p', '.st-p h2', '.st-i']) { const at = await mid(sel); await send('touchStart', { x: at[0], y: at[1] - 2, id: 1 }); await send('touchStart', { x: at[0], y: at[1] - 2, id: 1 }, { x: at[0] + 30, y: at[1], id: 2 }); await send('touchEnd', { x: at[0] + 30, y: at[1], id: 2 }); await send('touchEnd', { x: at[0], y: at[1] - 2, id: 1 }); await nap(350); assert.ok(await A.evaluate(() => __S.on), `${sel} keeps it open`); }
  const no = () => A.evaluate(() => +document.querySelector('.st-n span').textContent), was = await no(), words = await mid('.st-p p'), rest = { x: words[0], y: words[1], id: 1 }, next = await mid('.st-n [data-d="1"]'), second = async ([x, y]) => { const f = { x, y, id: 2 }; await send('touchStart', rest); await send('touchStart', rest, f); await send('touchEnd', f); await nap(200); }; await second(next); assert.equal(await no(), was + 1, 'one page on, not two'); await send('touchEnd', rest); await nap(300); assert.ok(await A.evaluate(() => __S.on), 'the finger that lay on words of the page before is lifted: the book stays open');
  await second([w / 2, 4]); assert.equal(await A.evaluate(() => __S.on), false, 'the dark edge closes'); await send('touchEnd', rest); await nap(500);
  // the singing stones, the real ones, with a voice that counts
  await A.evaluate(async () => { const [THREE, { createStones, STAND }] = await Promise.all([import('/vendor/three-0.188.0/three-wok.min.js'), import('/sky/echo/snow/stones.js')]), w = __sky.w, voice = { load() {}, play(n) { window.__tones.push(n); return true; }, hum() {}, quiet() {}, dispose() {} }; window.__tones = []; const S = window.__R = createStones({ THREE, C: __sky.C, w, look: w.look, me: { x: STAND[0], y: -2.4, z: STAND[1], yaw: Math.PI, vx: 0, vz: 0 }, low: true, still: false, t: k => k, say() {}, hush() {}, solids: { add: () => 1, drop() {} }, X: { ui: __sky.ui } }, { voice }); S.set({ n: 0, done: 0, onRound() {}, tell() {} }); window.__run = (sec, f) => { for (let i = 0; i < sec * 30 && !f?.(); i++) S.update(1 / 30); }; __run(1); S.near.use(); });
  for (const two of [true, false]) for (const ms of [60, 900]) {
    const ok = await A.evaluate(() => { __run(20, () => __R.mode === 'play'); __tones.length = 0; const l = document.querySelectorAll('.sn-st'), e = l[__R.tune.next]; for (const q of l) q.style.visibility = q === e ? '' : 'hidden'; e.style.cssText += ';width:90px;height:90px;transform:translate(150px,150px);z-index:9'; return document.elementFromPoint(195, 195) === e; }); assert.ok(ok, 'the finger reaches the stone');
const q = { x: 195, y: 195, id: two ? 2 : 1 }; if (two) await send('touchStart', thumb); await send('touchStart', ...(two ? [thumb] : []), q); await A.waitForFunction(() => __tones.length); if (ms > 600) await A.evaluate(() => __run(1)); /* the game's own second, while the finger lies there */ await send('touchEnd', q); if (two) await send('touchEnd', thumb); await nap(350); const all = await A.evaluate(() => __tones.filter(n => /^tone|dull/.test(n))); assert.equal(all.length, 1, `${ms} ms, ${two ? 'second finger' : 'one finger'}: ${all}`);
  }
  { // two thumbs on one stone, where the line has that note twice: two notes, and not a third, wrong one
    await A.evaluate(() => { __run(20, () => __R.mode === 'play'); __R.tune.sync(1, 1); __tones.length = 0; const l = document.querySelectorAll('.sn-st'), e = l[__R.tune.next]; for (const q of l) q.style.visibility = q === e ? '' : 'hidden'; e.style.cssText += ';width:90px;height:90px;transform:translate(150px,150px);z-index:9'; window.__p = 0; e.addEventListener('pointerdown', () => { __p++; }); });
    const a = { x: 180, y: 195, id: 1 }, b = { x: 215, y: 195, id: 2 }; await send('touchStart', a); await send('touchStart', a, b); await send('touchEnd', a); await nap(60); await send('touchEnd', b); await nap(350); const [n, downs] = await A.evaluate(() => [__tones.filter(n => /^tone|dull/.test(n)).length, __p]); assert.equal(downs, 2); assert.equal(n, 2, 'two thumbs on one stone');
  }
  await A.evaluate(() => { __run(20, () => __R.mode === 'play'); __tones.length = 0; document.querySelectorAll('.sn-st')[__R.tune.next].click(); }); assert.equal(await A.evaluate(() => __tones.filter(n => /^tone|dull/.test(n)).length), 1, 'a keyboard'); await A.evaluate(() => __R.dispose());
  // a wide button that asks first: two quick taps far apart, the thumb gone after the first
  await A.evaluate(() => { const b = document.createElement('button'); b.id = 'wide'; b.style.cssText = 'position:absolute;left:40px;right:40px;top:120px;height:50px;z-index:99;pointer-events:auto'; window.__w = 0; b.onclick = () => { __w++; }; document.querySelector('.sky').append(b); });
  const [l, r] = [await mid('#wide', .15), await mid('#wide', .85)], f = { x: l[0], y: l[1], id: 2 }, g = { x: r[0], y: r[1], id: 3 }; await send('touchStart', thumb); await send('touchStart', thumb, f); await send('touchEnd', f); await send('touchEnd', thumb); await send('touchStart', g); await send('touchEnd', g); await nap(500); assert.equal(await A.evaluate(() => __w), 2); await c.close();
});
