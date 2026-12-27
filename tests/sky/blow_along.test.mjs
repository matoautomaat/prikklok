// AGAIN, in a real page: you strike an animal, your ticket is still on its way, and in that moment a friend's fight takes the animal over. Your blow counts: you fight along with it.
// (It was dropped without a word.) The friend is a pretend one, no second page. NODE_PATH=$(npm root -g)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp' };
let server, browser, page;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), { serverEngine } = await import('../../web/sky/combat/profile_server.js'), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); // somebody who fights already
  for (const [action, args] of [['start', { species: 'porsela', rid: 'along-start-1' }], ['hero', { enter: true, rid: 'along-hero-01' }]]) await core.run({ staff: 'b', action, args, now: Date.now(), roll: .1 }); Object.assign(db.S.players.b.hero, { level: 45, who: 'lan' });
  await page.addInitScript(v => localStorage.setItem('echo.world.b', v), JSON.stringify(db.dump())); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?tier=low&hour=0.4&weather=clear&lang=en&friends=1&me=b`);
  await page.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.wild && __sky.parts.combat, null, { timeout: 180000 });
  await page.evaluate(() => __sky.save.set({ together: true })); await page.waitForFunction(() => __sky.parts.friends?.foes, null, { timeout: 120000 });
});
after(async () => { await browser?.close(); server?.close(); });

test('the blow that waited for its ticket begins your part of the friend’s fight', { skip, timeout: 280000 }, async () => {
  const out = await page.evaluate(async () => {
    const g = __sky, W = g.parts.wild, C = g.parts.combat, F = g.parts.friends.foes, nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 60000) => { const T = performance.now(); for (;;) { const v = f(); if (v) return v; if (performance.now() - T > ms) return null; await nap(30); } };
    const { wildsAt } = await import('/sky/echo/rules/wilds.js'), who = () => { const now = g.store.now(); return wildsAt(now, g.C.homes).filter(q => !q.boss && q.until - now > 38000).sort((a, b) => (a.herd || 0) - (b.herd || 0) /* one alone, if there is one now */).map(q => ({ q, h: g.C.homes.find(h => h.id === q.home) })).find(({ h }) => !['water', 'air'].includes(h.kind) && h.y < 12 && h.y > -1); }, one = await until(who, 90000);
    let open; const door = new Promise(r => { open = r; }), real = g.store.do; let asked = 0;
    g.store.do = async (a, x) => { const v = real(a, x); if (a === 'hunt') { asked++; v.catch(() => {}); await door; } return v; }; // the slow line: the answer is what comes late, not the work of the first question (loading the rules takes seconds on a busy machine)
    if (!one) return { why: 'nobody lives here now' }; const { h } = one; let { q } = one; g.set(h.x, h.y + .3, h.z + 5, Math.PI); let o = await until(() => { const o = W.list.get(q.id); return o?.B && o.b && o.fade > .9 && o; }); if (!o) return { why: 'it did not come' };
    const close = () => { const a = Math.atan2(o.b.x - g.p.x, o.b.z - g.p.z); g.set(o.b.x - Math.sin(a) * 1.7, (o.b.base ?? o.b.y) + .1, o.b.z - Math.cos(a) * 1.7, a); };
    const press = async () => { close(); await nap(120); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ', bubbles: true })); await nap(60); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ', bubbles: true })); };
    let struck = null; const watch = m => { if (!m.B || m.B.seen_) return; const old = m.B.do; m.B.seen_ = true; m.B.do = function (k, ...a) { if (k === 'hop' && !C.on) struck = m; return old?.call(this, k, ...a); }; }; // it jumps up: the blow is kept
    for (let i = 0; i < 12 && !struck; i++) { for (const m of W.list.values()) if (m.home === o.home) watch(m); await press(); await until(() => struck, 700); } if (!struck) return { why: 'no blow was kept', on: !!C.on };
    o = struck; q = o.wild; const E = { x: o.b.x, y: o.b.base ?? o.b.y, z: o.b.z, yaw: 0 }, m = { id: q.id, f: { id: q.id }, seen: true, E, lent: true, d: 1 }, S = { P: { id: 'a', name: 'An' }, kind: 'wild', L: [m] };
    F.hit = (p, reach) => { const d = Math.hypot(E.x - p.x, E.z - p.z); return d < reach ? { S, q: m, d } : null; }; W.lend(q.id, true); await until(() => o.fade < .3, 5000); await nap(1300); open(); // now the ticket comes in
    const on = !!await until(() => C.on, 6000); return { on, with: C.fight?.enemies.map(e => e.id), id: q.id, asked };
  });
  assert.ok(out.on, 'you fight along: ' + JSON.stringify(out)); assert.ok(out.with.includes(out.id), 'the very animal you struck');
});
