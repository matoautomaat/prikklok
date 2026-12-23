// node shoot.cjs jobs.js [name] : jobs.js = module.exports = { query, w, h, shots: [{ name, js, steps, cam, strip: [n, every], crop }] }; one browser for all; strips are put together by strip.py
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const job = require(path.resolve(process.argv[2])), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: job.w || 900, height: job.h || 600 }, deviceScaleFactor: job.dpr || 1 })).newPage(); const t0 = Date.now();
  p.on('console', m => { const s = m.text(); if (!/GPU stall|ReadPixels/.test(s)) console.log('[page]', s.slice(0, 3000)); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 900)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8571}/my/stage.html?${job.query}`); await p.waitForFunction(() => window.S && S.ready, null, { timeout: 60000 }); console.log('ready', Date.now() - t0);
  for (const s of job.shots) {
    const [n, every] = s.strip || [1, 0]; for (let i = 0; i < n; i++) {
      const r = await p.evaluate(`(async()=>{ ${i ? '' : s.js || ''}; ${i ? `S.step(${every})` : `S.step(${s.steps ?? 20})`}; S.cam(${s.cam}); S.step(1, 0.001); return JSON.stringify(S.F.stat); })()`).catch(e => e.message.slice(0, 700)); if (!i || /rror/.test(r)) console.log(s.name, r); const f = path.resolve(__dirname, n > 1 ? `${s.name}_${i}.jpg` : s.name + '.jpg'); await p.screenshot({ path: f, quality: 88, type: 'jpeg', clip: s.clip }); if (n > 1 && i === n - 1) fs.writeFileSync(path.resolve(__dirname, s.name + '.n'), String(n));
    }
  }
  console.log('done', Date.now() - t0); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
