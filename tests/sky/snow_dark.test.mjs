// The dark between the films of the snow quest holds by order, not by time. A slow phone is imitated: while a film gives the picture back, every picture takes 200 to 400 ms.
// Asked at every drawing of the game itself: whose picture is this, and how black is what lies over it? The picture changes hands (game -> film, film -> game) only under a black that was
// already there in the picture before.
import test from 'node:test'; import assert from 'node:assert/strict';
import { WORDS } from '../../web/sky/echo/snow/texts.js'; import { LAST } from '../../web/sky/echo/snow/film.js'; import { SIZES, chromium, game, playing, serve, sings, stands, story, wait } from './snow/cinema_page.mjs';
const BLACK = .999, only = { skip: !chromium && 'no Playwright', timeout: 900000 };
const watch = p => p.evaluate(() => {
  const L = window.__L = [], C = () => __sky.parts.snow.conductor, r = __sky.w.renderer, real = r.render, op = e => (e ? +getComputedStyle(e).opacity : 0); let on = true, last = -1;
  const look = () => { const f = C().film, who = !f?.on ? 'game' : f.flight ? 'flight' : 'story', own = document.querySelector('.snowfly s'), v = document.querySelector('.cine video'), n = r.info.render.frame; return { t: Math.round(performance.now()), n, who, black: Math.max(op(document.querySelector('.snowdark')), op(document.querySelector('.cine')), op(own), op(document.querySelector('.snowfilm s'))), video: op(v), drawn: v ? v.readyState >= 2 && v.currentTime > 0 : false }; };
  const raf = window.requestAnimationFrame.bind(window), f = () => { if (!on) return; L.push(look()); raf(f); }; // it comes after the game in the same picture: the game asked first
  window.requestAnimationFrame = q => raf(ms => { q(ms); if (window.__slow && performance.now() - last > 20) { const till = performance.now() + 200 + 200 * Math.random(); while (performance.now() < till); last = performance.now(); } }); raf(f); window.__off = () => { on = false; };
});
const slow = (p, on) => p.evaluate(on => { window.__slow = on; }, on), list = p => p.evaluate(() => window.__L);
const rule = (l, what) => { let hands = 0; for (let i = 2; i < l.length; i++) if (l[i].who !== l[i - 1].who) { hands++; for (const q of [l[i - 1], l[i]]) assert.ok(q.black > BLACK, `${what}: ${l[i - 1].who} -> ${l[i].who} under ${q.black} of black: ${JSON.stringify(l.slice(Math.max(0, i - 3), i + 3))}`); } return hands; };
const gone = p => p.waitForFunction(() => !__sky.parts.snow.conductor.film && !document.querySelector('.cine,.snowdark,.snowfly'), null, { timeout: 120000 }), T = (p, t) => p.waitForFunction(t => { const T = __sky.parts.snow.conductor.film?.T; return T > t && T < 60; } /* before it begins its clock still stands at the end of the time before */, t, { timeout: 120000 });
const skip = async p => { const b = await p.locator('.snowfilm button').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }, flying = p => p.waitForFunction(() => __sky.parts.snow.conductor.film?.flight, null, { timeout: 120000 });
const cross = async p => { const c = await p.locator('.cine-x').boundingBox(); await p.touchscreen.tap(c.x + 22, c.y + 22); }, late = p => p.evaluate(t => __sky.parts.snow.conductor.parts.song.play({ from: t }), LAST - 3);

// a fade that runs LATE seconds behind the clock, as when the phone was busy at the moment it began
const behind = (p, s) => p.addStyleTag({ content: `.snowdark, .cine { transition-delay: ${s}s !important }` });
const manual = l => { for (const q of l) if (q.video > .02) assert.ok(q.drawn, 'the light comes with its first picture: ' + JSON.stringify(q)); };

for (const size of SIZES) for (const how of ['skipped', 'to its end']) test(`pictures of 200 to 400 ms, the film ${how}, at ${size.join('x')}: no flash of the game`, only, async () => {
  const S = await serve(); let g; try {
    g = await game(S, size, 'rise'); const { p } = g; await sings(p); await watch(p); await slow(p, true); await story(p); await T(p, 1.5); if (how === 'skipped') await skip(p); else await late(p);
    await playing(p); await wait(1500); await cross(p); await flying(p); await gone(p); const l = await list(p); assert.equal(rule(l, how), 4, 'into the film, out of it, into the flight, out of it: ' + [...new Set(l.map(q => q.who))]); await slow(p, false); await stands(p, how); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
for (const size of SIZES) test(`the black is late, at ${size.join('x')}: the films wait for it, also when Tuantuan shows them again, and when only the painted one is chosen`, only, async () => {
  const S = await serve(); let g; try {
    g = await game(S, size, 'rise'); const { p } = g; await behind(p, .4); await sings(p); await watch(p); await story(p); await T(p, 1.5); await skip(p); await playing(p); await wait(1200); await cross(p); await flying(p); await gone(p); let l = await list(p); assert.equal(rule(l, 'the first time'), 4); manual(l); await stands(p, 'the first time');
    const pal = async k => { // with a finger: talk to him, "show me the films again", which one
      await p.evaluate(() => { __L.length = 0; const S = __sky.parts.snow.conductor, b = S.figures.b.B.root.position; __sky.set(b.x + 1.2, b.y + .3, b.z + 1.2, 3.9); }); await p.waitForFunction(() => __sky.parts.snow.conductor.near?.id === 'in_b' && __sky.offer?.key === 'snow.in_b' /* his Talk is the large button; for half a second it still says what stood there before */, null, { timeout: 60000 }); const a = await p.locator('.sky-act [data-do=act]').filter({ has: p.getByText('Talk', { exact: true }) }).boundingBox(); await p.touchscreen.tap(a.x + a.width / 2, a.y + a.height / 2);
      for (const w of ['b_films', k]) { const b = p.getByText(WORDS[w][0], { exact: true }).last(); await b.waitFor({ timeout: 60000 }); await wait(700); const q = await b.boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); } };
    await pal('b_both'); await story(p); await T(p, 1.5); await skip(p); await playing(p); await wait(1200); await cross(p); await flying(p); await gone(p); l = await list(p); assert.equal(rule(l, 'through Tuantuan'), 4); manual(l); await stands(p, 'again');
    await pal('b_painted'); await playing(p); await wait(1500); l = await list(p); const lit = l.findIndex(q => q.video > 0); assert.ok(lit > 1); for (const q of l.slice(lit - 1)) assert.ok(q.black > BLACK, 'the painted film alone began under ' + q.black); manual(l); await cross(p); await gone(p); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
