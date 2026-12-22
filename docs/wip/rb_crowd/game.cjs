// node shot.cjs "at=bar&hour=0.4" out.png ["js run in the page (g = __sky), its answer is printed" [w h]]   several: "a.png,b.png" and js parts split by @@
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [, , query, out, js = '', w = '390', h = '844'] = process.argv, port = process.env.PORT || 8123, t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 300); if (/GPU stall|ReadPixels/.test(s) || seen.has(s) || n++ > 25) return; seen.add(s); if (m.type() !== 'log') console.log('[page]', s); else console.log('[log]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
  // my own test only: resto.js with the line break it misses (line 90), as long as the file is not repaired
  await p.route('**/echo/resto.js*', async r => { const q = await r.fetch(), t = await q.text(), f = t.replace(/(do not see the front room) (guard\('crowd')/, '$1\n    $2'); console.log('resto.js', f === t ? 'as it is' : 'REPAIRED IN THE TEST'); await r.fulfill({ response: q, body: f }); });
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&${query}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 50000 }); console.log('playing after', Date.now() - t0, 'ms');
  for (let i = 0; i < 3; i++) { await p.waitForTimeout(500); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); }
  await p.evaluate(`(async () => { const g = __sky; for (let i = 0; i < 100 && !(g.resto && !(g.resto.loading)); i++) await new Promise(r => setTimeout(r, 100)); await g.resto?.ready; })()`);
  const list = out.split(','), jss = js.split('@@');
  for (let i = 0; i < list.length; i++) { const r = await p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)); ${jss[i] || jss[jss.length - 1] || ''} })()`).catch(e => 'JS: ' + e.message.slice(0, 300)); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); await p.waitForTimeout(+(process.env.WAIT || 900)); await p.screenshot({ path: path.resolve(__dirname, 'shots', list[i]) }); }
  console.log('all', Date.now() - t0, 'ms'); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
