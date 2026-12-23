// node many.cjs scenes.js : several fights, one after the other, in the browser of live.cjs. scenes.js: module.exports = [{ name, at: [x, y, z, yaw], mine, theirs, seed, f0: '{...}', times, js: [...] }]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const list = require(path.resolve(process.argv[2])), t0 = Date.now(), b = await chromium.connectOverCDP('http://127.0.0.1:' + (process.env.CDP || 9411)), p = b.contexts()[0].pages()[0], cdp = await p.context().newCDPSession(p), stage = fs.readFileSync(__dirname + '/stage.js', 'utf8');
  await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.6 }); const out = r => r !== undefined && r !== null && console.log(typeof r === 'string' ? r : JSON.stringify(r));
  const ev = s => p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)), run = s => __go(s, false), D = g.parts.duel, ask = async () => { for (let i = 0; i < 200 && g.parts.duel.phase !== "ask"; i++) await run(0.1); }; ${s} })()`).catch(e => 'JS: ' + e.message.slice(0, 500));
  for (const q of list) {
    if (Date.now() - t0 > 46000) { console.log('no time for', q.name); break; } for (const f of fs.readdirSync(__dirname + '/shots')) if (new RegExp('^' + q.name + '_\\d+\\.png$').test(f)) fs.unlinkSync(__dirname + '/shots/' + f);
    if (q.size) { await p.setViewportSize({ width: q.size[0], height: q.size[1] }); await new Promise(r => setTimeout(r, 400)); await p.evaluate(() => __go(0.2, false)); }
    out(q.name + ': ' + await ev(q.start || `const [X0, Y0, Z0, YAW] = ${JSON.stringify(q.at)}, MINE = ${JSON.stringify(q.mine)}, THEIRS = ${JSON.stringify(q.theirs)}, SEED = ${q.seed ?? 3}, F0 = ${q.f0 || '{}'}; ${stage}`)); let k = 0;
    for (const s of q.times.split(',').filter(Boolean)) { if (s[0] === 'j') { out(await ev(q.js[+s.slice(1)])); continue; } if (Date.now() - t0 > 56000) break;
      const [d, x] = s.split('x').map(Number); for (let i = 0; i < (x || 1); i++) { await p.evaluate(() => __calm()); if (d < 0) { await p.evaluate(d => __go(d, false), -d); continue; } const r = await p.evaluate(d => __go(d), d); if (r) console.log(r); await p.screenshot({ path: path.join(__dirname, 'shots', `${q.name}_${String(k++).padStart(2, '0')}.png`), timeout: 20000 }); } }
  }
  console.log('all', Date.now() - t0, 'ms'); process.exit(0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
