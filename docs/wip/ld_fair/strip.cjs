// node strip.cjs "place=fair&hour=0.72" name "fast:0,3,6,9|wheel:0,20" [w h]   a film strip of rides: seconds after getting in; "x:" js before with @js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const [, , query, name, plan, w = '390', h = '844'] = process.argv, port = process.env.PORT || 8147, dir = path.resolve(__dirname, 'shots', 's_' + name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set();
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 300); if (/GPU stall|ReadPixels|KHR_par/.test(s) || seen.has(s)) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => { const s = (e.stack || e.message).slice(0, 600); if (!seen.has(s)) console.log('[error]', s); seen.add(s); });
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&${query}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play' && window.__sky.resto?.rides, null, { timeout: 60000 });
  await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); await p.waitForTimeout(800); let n = 0;
  const frames = k => p.evaluate(k => new Promise(r => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f(); }), k);
  for (const one of plan.split('|')) { const [k, ts, js = ''] = one.split(':'); await p.evaluate(k => { const L = __sky.resto; if (L.ride.on) L.stop(); L.enter(k); }, k.replace(/[^a-z]/g, '')); await frames(2); await p.evaluate(() => __sky.resto.settle()); let at = 0;
    for (const t of ts.split(',')) { await p.evaluate(([d, js]) => { __sky.resto.seek(d); if (js) (0, eval)(js); }, [+t - at, js]); at = +t; await frames(3); await p.screenshot({ path: path.join(dir, String(n++).padStart(3, '0') + '_' + k + '_' + t + '.png') }); } }
  console.log(await p.evaluate(() => { const i = __sky.w.renderer.info; return JSON.stringify({ calls: i.render.calls, tris: i.render.triangles }); })); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
