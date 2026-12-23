// node stage.cjs out.png "show args as js" [w h]     several with @@ and commas
const { chromium } = require('playwright');
(async () => { const [, , out, js, w = '1200', h = '700'] = process.argv; const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 400); if (!/GPU stall|ReadPixels/.test(s)) console.log(s); }); p.on('response', r => { if (r.status() > 399) console.log(r.status(), r.url()); }); p.on('pageerror', e => console.log('ERR', e.message.slice(0, 500)));
  await p.goto(`http://127.0.0.1:8391/i.html?w=${w}&h=${h}`); await p.waitForFunction('window.ready', null, { timeout: 90000 }); const O = out.split(','), J = js.split('@@');
  for (let i = 0; i < O.length; i++) { console.log(JSON.stringify(await p.evaluate(`show(${J[i]})`))); await p.screenshot({ path: O[i] }); } await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
