// node batch.cjs jobs.js : reads its list when it starts. jobs.js: module.exports = [{ q: 'hour=0.4', shots: [['a.png', 'js', wait]] }]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const jobs = require(path.resolve(process.argv[2])), t0 = Date.now(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const J of jobs) {
    const c = await b.newContext({ viewport: { width: J.w || 390, height: J.h || 844 }, deviceScaleFactor: J.dpr || 1, hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
    p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 400); if (/GPU stall|ReadPixels/.test(s) || seen.has(s) || n++ > 25) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
    try {
      if (J.svg) { await p.goto('file://' + path.resolve(__dirname, J.svg)); await p.screenshot({ path: path.resolve(__dirname, 'shots', J.svg.replace('.svg', '.png')) }); await c.close(); continue; }
      await p.goto(`http://127.0.0.1:8177/sky/play.html?lang=${J.lang || 'nl'}&film=0&weather=clear&tier=${J.tier || 'medium'}&${J.q}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 90000 }); console.log(J.q, 'playing after', Date.now() - t0, 'ms');
      for (let i = 0; i < 2; i++) { await p.waitForTimeout(300); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); }
      await p.evaluate(`(async () => { const g = __sky; if (!g.store.state.started) await g.store.do('start', { species: 'bambas' }).catch(() => {}); for (let i = 0; i < 700 && !g.parts.finds; i++) await new Promise(r => setTimeout(r, 100)); })()`); console.log('finds there', Date.now() - t0);
      if (J.level) { // the strongest friend at this level: written into the world kept in this browser, then once more from the start
        console.log('level', await p.evaluate(`(() => { __sky.store.close?.(); let n = 0; const walk = o => { if (o && typeof o === 'object') for (const k in o) { if (k === 'level' && typeof o[k] === 'number' && o.species) { o[k] = ${J.level}; n++; } else walk(o[k]); } }; for (const k of Object.keys(localStorage)) if (/^echo\\.world/.test(k)) { const v = JSON.parse(localStorage[k]); walk(v); localStorage[k] = JSON.stringify(v); } return n; })()`));
        await p.reload(); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play' && window.__sky.parts.finds, null, { timeout: 120000 }); console.log('again', await p.evaluate(() => __sky.store.state.creatures.map(c => c.level)), Date.now() - t0); for (let i = 0; i < 3; i++) { await p.waitForTimeout(400); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); } }
      for (const [f, js, wait] of J.shots) { const r = await p.evaluate(`(async () => { const g = __sky, F = g.parts.finds, nap = ms => new Promise(r => setTimeout(r, ms)); ${js} })()`).catch(e => 'JS: ' + e.message.slice(0, 400)); if (r !== undefined) console.log(f, typeof r === 'string' ? r : JSON.stringify(r)); await p.waitForTimeout(wait ?? 700); if (f) await p.screenshot({ path: path.resolve(__dirname, 'shots', f) }); }
    } catch (e) { console.log('FAIL', J.q, e.message.slice(0, 500)); await p.screenshot({ path: path.resolve(__dirname, 'shots', 'fail.png') }).catch(() => {}); }
    await c.close();
  }
  console.log('all', Date.now() - t0, 'ms'); await b.close();
})();
