// HANDS OFF, in a real page: you walk up to a giant, let go and watch it come in. Four seconds into the fight you are still in it; do you never touch the game again, then you are home after about ten seconds and nothing is lost.
// Two things went wrong here: how you walked up to it stayed "a hand on the game" for the whole fight (main.js: G.push), so it never ended; and who had not walked was sent home a second after the first blow. NODE_PATH=$(npm root -g)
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
  page = await browser.newPage({ viewport: { width: 420, height: 240 } });
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), { serverEngine } = await import('../../web/sky/combat/profile_server.js'), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine);
  for (const [action, args] of [['start', { species: 'porsela', rid: 'hands-start-1' }], ['hero', { enter: true, rid: 'hands-hero-01' }]]) await core.run({ staff: 'b', action, args, now: Date.now(), roll: .1 }); Object.assign(db.S.players.b.hero, { level: 60, who: 'lan' });
  await page.addInitScript(v => localStorage.setItem('echo.world.b', v), JSON.stringify(db.dump())); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?place=peak&tier=low&hour=0.4&weather=clear&lang=en&me=b`);
  await page.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.combat?.lair, null, { timeout: 180000 }); await page.waitForTimeout(3000);
});
after(async () => { await browser?.close(); server?.close(); });

for (const [id, name] of [['ashyoke', 'the cow in his yard'], ['nian', 'Nian']]) test(name + ': who watches stays in the fight, who has put the phone away is home after ten seconds, nothing lost', { skip, timeout: 240000 }, async () => {
  const out = await page.evaluate(async id => {
    const g = __sky, C = () => g.parts.combat, nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms) => { const T = performance.now(); for (;;) { const v = f(); if (v) return v; if (performance.now() - T > ms) return null; await nap(15); } }, key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true }));
    const q = g.C.guards.find(q => q.id === id), lost = () => g.store.state.giants?.[id]?.lost || 0, l0 = lost(), n = Math.hypot(q.stand.x - q.x, q.stand.z - q.z) || 1, far = Math.max(n, 9), yaw = Math.atan2(q.x - q.stand.x, q.z - q.stand.z);
    g.set(q.x + (q.stand.x - q.x) * far / n, q.stand.y + .3, q.z + (q.stand.z - q.z) * far / n, yaw); await nap(2500);
    key('KeyW', true); const began = await until(() => C().on, 60000); key('KeyW', false); if (!began) return { began: false }; // you walk up to it, and let go
    const F = await until(() => C().fight?.frame > 1 && C().fight, 60000); if (!F) return { began: true, first: false };
    const t0 = performance.now(), keep = setInterval(() => { F.hero.hp = F.hero.max; }, 50); /* it may not fell you: this is about the hands */ await nap(4000); const four = C().on && !F.result;
    await until(() => !C().on, 45000); clearInterval(keep); return { began: true, first: true, four, sec: (performance.now() - t0) / 1000, on: !!C().on, result: F.result, lost: lost() - l0 };
  }, id);
  assert.equal(out.began && out.first, true, JSON.stringify(out)); assert.equal(out.four, true, 'still in the fight after four seconds: ' + JSON.stringify(out));
  assert.equal(out.on, false, 'home by itself: ' + JSON.stringify(out)); assert.equal(out.result, 'escape'); assert.ok(out.sec > 9 && out.sec < 25, out.sec.toFixed(1) + ' s'); assert.equal(out.lost, 0);
});
