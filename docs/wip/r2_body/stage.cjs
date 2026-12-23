// node stage.cjs "ids=g04,g05&step=.8" "x,y,z,tx,ty,tz[;...]" out.jpg [w h] [js]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [, , query, cams, out, w = '1200', h = '700', js = ''] = process.argv; const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1) })).newPage();
  p.on('console', m => { const s = m.text(); if (!/GPU stall|ReadPixels/.test(s)) console.log('[page]', s.slice(0, 300)); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8461}/my/stage.html?${query}`); await p.waitForFunction(() => window.S && S.ready, null, { timeout: 45000 }); let i = 0;
  for (const c of cams.split(';')) { const r = await p.evaluate(`(async()=>{ ${js}; S.step(40); S.cam(${c}); S.step(3); return [S.B.tris, S.renderer.info.render.calls]; })()`).catch(e => e.message.slice(0, 300)); console.log(JSON.stringify(r)); await p.screenshot({ path: path.resolve(__dirname, i ? out.replace('.', i + '.') : out), quality: out.endsWith('jpg') ? 88 : undefined, type: out.endsWith('jpg') ? 'jpeg' : 'png' }); i++; }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
