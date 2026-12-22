// node shot.cjs "<query>" out.png "<js to run on S before the picture>" [w h]   -> also prints errors and what the js gives back
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [, , query, out, js = '', w = '900', h = '640'] = process.argv, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 }); p.on('console', m => console.log('[page]', m.type(), m.text().slice(0, 400))); p.on('pageerror', e => console.log('[error]', e.stack.slice(0, 700)));
  await p.route('**/__stage*', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><style>body{margin:0;background:#000}canvas{display:block}</style><script type="module" src="/__s.js"></script>' }));
  await p.route('**/__s.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'stage.js')) }));
  await p.goto('http://127.0.0.1:8123/__stage?' + query); await p.waitForFunction('window.S && S.ready', null, { timeout: 40000 });
  const list = out.split(','), jss = js.split('@@'); for (let i = 0; i < list.length; i++) { const r = await p.evaluate(`(async () => { ${jss[i] || jss[jss.length - 1]} })()`); if (r !== undefined) console.log(JSON.stringify(r)); await p.screenshot({ path: path.join(__dirname, 'shots', list[i]) }); }
  await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
