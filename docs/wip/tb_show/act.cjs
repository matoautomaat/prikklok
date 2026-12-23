// node act.cjs name "js" "0.5x6,j0,..." ["js at j0" ...] : films in the browser of live.cjs
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const [, , name, js = '', times = '', ...rest] = process.argv, t0 = Date.now(), b = await chromium.connectOverCDP('http://127.0.0.1:' + (process.env.CDP || 9391)), p = b.contexts()[0].pages()[0];
  const cdp = await p.context().newCDPSession(p); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: +(process.env.RATE || 0.5) });
  const ev = s => p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)), run = s => __go(s, false), D = g.parts.duel; ${s} })()`).catch(e => 'JS: ' + e.message.slice(0, 500)), out = r => r !== undefined && r !== null && console.log(typeof r === 'string' ? r : JSON.stringify(r));
  out(await ev(js)); console.log('ready', Date.now() - t0); const files = []; let k = 0, at = 0; for (const f of fs.readdirSync(__dirname + '/shots')) if (new RegExp('^' + name + '_\\d+\\.png$').test(f)) fs.unlinkSync(__dirname + '/shots/' + f);
  for (const s of times.split(',').filter(Boolean)) {
    if (s[0] === 'j') { out(await ev(rest[+s.slice(1)])); continue; } if (Date.now() - t0 > +(process.env.MAX || 50000)) { console.log('no time left at', at); break; }
    const [d, x] = s.split('x').map(Number); for (let i = 0; i < (x || 1); i++) { at += d; await p.evaluate(() => __calm()); const r = await p.evaluate(d => __go(d), d); if (r) console.log(r); const f = path.resolve(__dirname, 'shots', `${name}_${String(k++).padStart(2, '0')}.png`); await p.screenshot({ path: f, timeout: 20000 }); files.push(f); }
  }
  console.log('all', Date.now() - t0, 'ms', files.length, 'pictures'); process.exit(0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
