// node v.cjs "terrace,bar" [hour] [w h]  -> shots/<name>_<hour>.png, several views in one page load
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const names = process.argv[2].split(','), hour = process.argv[3] || '0.4', w = +(process.argv[4] || 900), h = +(process.argv[5] || 700), VS = JSON.parse(fs.readFileSync(path.join(__dirname, 'views.json'))), body = fs.readFileSync(path.join(__dirname, 'view.js'), 'utf8');
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 900); if (/GPU stall|ReadPixels|without/.test(s) || n++ > 12 || m.type() === 'log') return; console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
  await p.goto(`http://127.0.0.1:8131/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&at=${process.env.AT || 'terrace'}&hour=${hour}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 55000 }); await p.evaluate('(async()=>{await __sky.resto.ready})()');
  for (const v of names) { const r = await p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)), V = ${JSON.stringify(VS[v])}; ${process.env.JS || ''}; ${body} })()`).catch(e => e.message.slice(0, 300)); console.log(v, r); await p.screenshot({ path: path.join(__dirname, 'shots', `${v}_${hour}.png`) }); }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
