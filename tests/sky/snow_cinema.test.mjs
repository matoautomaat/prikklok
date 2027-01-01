// The cinema of the snow quest: an ice screen that stays, a button on her page; the film is fetched only when chosen or when it comes by itself (snow_cinema_story.test.mjs), in pieces as an iPhone asks.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { WORDS } from '../../web/sky/echo/snow/texts.js'; import { FILES } from '../../web/sky/files.js'; import { PLACES, SCREEN, SHORE, onShore } from '../../web/sky/echo/snow/places.js'; import { PLUMS } from '../../web/sky/echo/snow/plants.js'; import { H } from '../../web/sky/echo/snow/places.js'; import { place, solids } from '../../web/sky/echo/snow/castle_plan.js'; import { solids as bridge } from '../../web/sky/echo/snow/bridge_plan.js'; import { createProfile } from '../../web/sky/profile.js';
import { ROOT, SIZES, before, chromium, game, playing, press, serve, wait } from './snow/cinema_page.mjs'; const read = f => fs.readFileSync(ROOT + f, 'utf8');

test('the film stands in no list of what is fetched beforehand', () => {
  assert.ok(FILES['film/eira.mp4'] && FILES['film/eira.jpg'], 'its version is known');
  const all = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => (f.name === 'vendor' || f.name === 'assets' ? [] : f.isDirectory() ? all(d + f.name + '/') : /\.(js|css|html|json|webmanifest)$/.test(f.name) ? [d + f.name] : []));
  assert.deepEqual(all(ROOT).filter(f => /eira\.mp4/.test(fs.readFileSync(f, 'utf8'))).map(f => f.slice(ROOT.length)).sort(), ['sky/echo/snow/cinema.js', 'sky/files.js']);
  assert.deepEqual(all(ROOT).filter(f => /serviceWorker|caches\.open/.test(fs.readFileSync(f, 'utf8'))), [], 'a service worker came: let film/eira.mp4 past it, with its ranges, and out of its cache');
  assert.doesNotMatch(read('sky/early.js'), /cinema|film\/|snow\/screen/); assert.doesNotMatch(read('index.html'), /cinema|eira/);
});
test('wherever the book is opened, the game can stand still for the film', () => { let n = 0; for (const f of ['sky/main.js', 'sky/echo/tales.js']) for (const m of read(f).matchAll(/createStory\(\{([^}]*)\}/g)) { n++; assert.match(m[1], /\bsave\b/, f); assert.match(m[1], /\brest\b/, f); } assert.equal(n, 2); });
test('its header comes first, so it plays while it still loads', () => { const b = fs.readFileSync(ROOT + 'sky/assets/film/eira.mp4'), at = {}; for (let i = 0; i < b.length;) { let n = b.readUInt32BE(i); const k = b.toString('latin1', i + 4, i + 8); if (n === 1) n = Number(b.readBigUInt64BE(i + 8)); at[k] ??= i; if (!n) break; i += n; } assert.ok(at.moov < at.mdat); });
test('words in both languages, and the screen stands free', () => {
  for (const k of ['b_film', 'b_later', 'try_film', 'screen']) assert.ok(WORDS[k]?.length === 2 && /[一-鿿]/.test(WORDS[k][1]) && !/[一-鿿]/.test(WORDS[k][0]), k);
  const x = SCREEN.x - SHORE.x, z = SCREEN.z - SHORE.z; assert.ok(onShore(SCREEN.x, SCREEN.z)); for (const q of [PLACES.open, PLACES.player, PLACES.eira, PLACES.pal, PLACES.lantern]) assert.ok(Math.hypot(q.x - SCREEN.x, q.z - SCREEN.z) > 3.5); for (const q of PLUMS) assert.ok(Math.hypot(q[0] - x, q[1] - z) > 2.5, 'a plum tree');
  for (const s of [...place(H, solids()), ...bridge()]) if (s.sd) assert.ok(s.sd(SCREEN.x, SCREEN.z) > 1, s.name); else if (s.hx) assert.ok(Math.abs(s.x - SCREEN.x) > s.hx + 1 || Math.abs(s.z - SCREEN.z) > s.hz + 1, s.name); else if (s.r) assert.ok(Math.hypot(s.x - SCREEN.x, s.z - SCREEN.z) > s.r + 1, s.name);
});
test('seen once stays in the save that there already is', () => { const m = new Map(), box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }, a = createProfile('x', box); assert.ok(!a.told('sn.cinema')); a.tell('sn.cinema'); a.flush?.(); return wait(1200).then(() => assert.ok(createProfile('x', box).told('sn.cinema'))); });

// ---- in the page, with fingers

for (const size of SIZES) test(`with fingers at ${size.join('x')}: the ice screen, sound from the tap, pause, the cross, and the game goes on`, { skip: !chromium && 'no Playwright', timeout: 400000 }, async () => {
  const S = await serve(); let g; try {
    g = await game(S, size, 'gone'); const { p } = g; await before(p); await g.near('cinema'); await wait(1500); await g.shot('screen'); assert.equal(S.film.length, 0, 'nothing of the film before you choose it');
    await p.evaluate(() => { const A = window.AudioContext.prototype, r = A.resume; window.__woke = 0; A.resume = function () { window.__woke++; return r.call(this); }; });
    await p.waitForFunction(w => __sky.offer?.label === w, WORDS.b_film[0], { timeout: 60000 }); const act = await p.locator('.sky-act .sky-do[data-do="act"]').boundingBox(); await p.touchscreen.tap(act.x + act.width / 2, act.y + act.height / 2); await playing(p); const a = await g.v(); assert.deepEqual([a.paused, a.muted, a.inline, a.w, a.h], [false, false, true, 1280, 720]); assert.ok(S.film[0].range?.startsWith('bytes=0-')); assert.equal(S.film[0].v, FILES['film/eira.mp4']); await g.shot('film');
    const f0 = await g.frames(), at0 = await p.evaluate(() => [__sky.p.x, __sky.p.z]); await p.evaluate(() => { window.__woke = 0; }); const [W, H_] = size;
    await p.touchscreen.tap(W * .3, H_ * .6); await wait(500); let v = await g.v(); assert.ok(v.paused && v.cls.includes('is-still')); await g.shot('still'); await p.touchscreen.tap(W * .3, H_ * .6); await wait(700); v = await g.v(); assert.ok(!v.paused && !v.cls.includes('is-still'));
    assert.equal(await g.frames(), f0, 'the game draws nothing'); assert.equal(await p.evaluate(() => window.__woke), 0, 'no touch wakes the sound of the game'); assert.deepEqual(await p.evaluate(() => [__sky.p.x, __sky.p.z]), at0); assert.equal(await p.evaluate(() => document.querySelectorAll('.cine button:not(.cine-n)').length), 1, 'one cross, nothing else');
    const x = await p.locator('.cine-x').boundingBox(); assert.ok(x.width >= 44 && x.x + x.width <= W); await p.touchscreen.tap(x.x + 22, x.y + 22); await wait(1600); assert.equal(await p.locator('.cine').count(), 0); assert.ok(await g.frames() > f0, 'and goes on'); assert.ok(await p.evaluate(() => window.__woke) > 0, 'with its sound'); assert.ok(!(await p.evaluate(() => __sky.save.told('sn.cinema'))), 'a second of it is not seen');
    await press(p, WORDS.b_film[0]); await playing(p); await p.evaluate(() => { const v = document.querySelector('.cine video'); v.currentTime = v.duration - 1; }); await p.waitForFunction(() => !document.querySelector('.cine'), null, { timeout: 40000 }); assert.ok(await p.evaluate(() => __sky.save.told('sn.cinema')), 'seen to the end'); assert.ok(S.film.some(q => /^bytes=[1-9]/.test(q.range || '')), 'a jump asks for a later piece'); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
test('no connection, a line that breaks and a line that says nothing: try again goes on where it was', { skip: !chromium && 'no Playwright', timeout: 400000 }, async () => {
  const S = await serve(); let g; try {
    g = await game(S, SIZES[1], 'gone', 'zh'); const { p } = g, lost = ms => p.waitForSelector('.cine.is-lost .cine-n', { timeout: ms }), again = async () => { const b = await p.locator('.cine-n').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }; await before(p); await g.near('cinema'); await wait(400);
    S.mode = 'gone'; await press(p, WORDS.b_film[1]); await lost(30000); assert.equal(await p.locator('.cine-n').textContent(), WORDS.try_film[1]); await g.shot('lost'); S.mode = 'silent'; await again(); await wait(1500); assert.ok((await g.v()).cls.includes('is-wait')); await g.shot('wait'); await lost(30000); S.mode = 'short'; await again(); await playing(p); S.mode = 'gone'; await lost(90000); const t = (await g.v()).t; assert.ok(t > 1, 'it had begun'); S.mode = 'good'; await again(); await p.waitForFunction(t => { const v = document.querySelector('.cine video'); return !v.paused && v.currentTime > t - .5 && v.currentTime < t + 60; }, t, { timeout: 40000 }); assert.ok(!(await g.v()).cls.includes('is-lost')); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
