// node studio.cjs out.png '{"rows":[{"who":"lan","head":"straw"}],"yaws":[0,90,180,270],"pose":"idle","zoom":"head"}'   (S/slot_low.sh in front)
// draws every row from every yaw in one picture, in the real light of the game (people.js + wear.js), without the world
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const WEB = '/tmp/claude-0/s/315604982439/scratchpad/kn_cf/cand/web', MIME = { '.js': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/__/') ? path.join(__dirname, u.slice(4)) : path.join(WEB, u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, t0 = Date.now(), out = process.argv[2];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1200, height: 1200 } }), seen = new Set();
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 400); if (/GPU stall|ReadPixels/.test(s) || seen.has(s)) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 900)));
  await p.goto(`http://127.0.0.1:${port}/__/studio.html`); await p.waitForFunction(() => window.ready, null, { timeout: 200000 });
  for (const [name, job] of Object.entries(JSON.parse(fs.readFileSync(out, 'utf8')))) { try { const r = await p.evaluate(`window.shoot(${JSON.stringify(job)})`); fs.writeFileSync(`${__dirname}/look/${name}.png`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, JSON.stringify(r.log), Date.now() - t0, 'ms'); } catch (e) { console.log('FAIL', name, e.message.slice(0, 500)); } }
  await b.close(); srv.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 900)); process.exit(1); });
