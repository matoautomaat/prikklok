// node strip.cjs "<query>" jobs.js      jobs.js: an async function body with S; for each picture: out('name', S.strip({...}) or 'shot')
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [, , query, jobs, ...args] = process.argv, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 700, height: 500 }, deviceScaleFactor: 1 }); p.on('console', m => { const s = m.text(); if (!/GL Driver|KHR_par|GPU stall/.test(s)) console.log('[page]', m.type(), s.slice(0, 400)); }); p.on('pageerror', e => console.log('[error]', String(e.stack || e.message || e).slice(0, 900), e.name));
  await p.route('**/__stage*', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><style>body{margin:0;background:#000}canvas{display:block}</style><script type="module" src="/__s.js"></script>' }));
  await p.route('**/__s.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'stage.js')) }));
  await p.exposeFunction('save', (n, d) => fs.writeFileSync(path.join(__dirname, 'shots', n + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  await p.goto('http://127.0.0.1:8137/__stage?' + query); await p.waitForFunction('window.S && S.ready', null, { timeout: 45000 });
  const r = await p.evaluate(`(async () => { const args = ${JSON.stringify(args)}, log = [], out = async (n, r) => { await save(n, r.png); log.push(n + ' ' + JSON.stringify(r.info)); }; ${fs.readFileSync(path.resolve(jobs), 'utf8')}\n return log; })()`).catch(e => 'JS: ' + (e.stack || e.message).slice(0, 900)); console.log(typeof r === 'string' ? r : r.join('\n'));
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
