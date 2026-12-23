// many pictures from one page. node cam.cjs "hour=0.4" jobs.js  -> jobs.js: list of [file, js] ; env PORT, W, H
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [, , query, file] = process.argv, port = process.env.PORT || 8341, t0 = Date.now(), jobs = eval(fs.readFileSync(file, 'utf8'));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 844) }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 400); if (/GPU stall|ReadPixels/.test(s) || seen.has(s) || n++ > 25) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=${process.env.LANG_ || 'nl'}&film=0&weather=${process.env.WEATHER || 'clear'}&tier=medium&${query}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 60000 }); console.log('playing after', Date.now() - t0, 'ms');
  await p.evaluate(`(async()=>{for(let i=0;i<240&&!__sky.parts?.village;i++)await new Promise(r=>setTimeout(r,250));for(const b of document.querySelectorAll('button'))if(b.textContent.includes('Toch zo')&&b.offsetParent)b.click();})()`); console.log('village after', Date.now() - t0, 'ms');
  for (const [out, js, wait] of jobs) { const r = await p.evaluate(`(async () => { const g = __sky, V = g.parts.village, C = g.C, nap = ms => new Promise(r => setTimeout(r, ms)); ${js} })()`).catch(e => 'JS: ' + e.message.slice(0, 300)); if (r !== undefined) console.log(out, typeof r === 'string' ? r : JSON.stringify(r)); if (out) { await p.waitForTimeout(wait ?? 900); await p.screenshot({ path: out }); } console.log(out, Date.now() - t0, 'ms'); }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
