// node film.cjs "hour=0.4" name "js: start something (g = __sky, S = helpers)" "0.5,1,1.5" ["choice js at a question" ...]
// The game's clock is driven by hand: between two pictures nothing is drawn, so a whole fight fits in a minute.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const [, , query, name, js = '', times = '1', ...rest] = process.argv, port = process.env.PORT || 8391, t0 = Date.now(), dpr = +(process.env.DPR || 1), W = +(process.env.VW || 390), H = +(process.env.VH || 844);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 400); if (/GPU stall|ReadPixels|KHR_par/.test(s) || seen.has(s) || n++ > 25) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 900)));
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window); let q = [], ms = 0, hand = false; window.requestAnimationFrame = f => (hand ? (q.push(f), q.length) : raf(f));
    window.__hand = async () => { const g = __sky; hand = true; await new Promise(r => setTimeout(r, 200)); ms = performance.now(); const real = g.w.render; g.w.render = dt => { if (window.__draw) real.call(g.w, dt); else { g.w.look.U.time.value += dt; g.w.look.meet(); } }; window.__calm = async () => { for (let i = 0; i < 150 && g.w.look.waiting; i++) { g.w.look.meet(); await new Promise(r => setTimeout(r, 12)); } }; };
    window.__go = async (sec, draw = true, step = 0.034) => { const m = Math.max(1, Math.round(sec / step)); for (let i = 1; i <= m; i++) { window.__draw = draw && i === m; ms += step * 1000; const l = q; q = []; for (const f of l) f(ms); if (!l.length) return 'no frames'; await null; await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } };
  });
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=${process.env.LG || 'nl'}&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&${query}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 50000 });
  await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); });
  const ev = s => p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)), run = s => __go(s, false); ${s} })()`).catch(e => 'JS: ' + e.message.slice(0, 400)), out = r => r !== undefined && console.log(typeof r === 'string' ? r : JSON.stringify(r));
  console.log('playing', Date.now() - t0); await p.evaluate(() => __hand()); out(await ev(js)); console.log('ready', Date.now() - t0); const cdp = await c.newCDPSession(p); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: +(process.env.RATE || 0.35) });
  const list = times.split(','), files = []; let at = 0, k = 0; for (const s of list) {
    if (s[0] === 'j') { out(await ev(rest[+s.slice(1)])); continue; } if (Date.now() - t0 > +(process.env.MAX || 52000)) { console.log('no time left at', at); break; }
    const [d, x] = s.split('x').map(Number); for (let i = 0; i < (x || 1); i++) { at += d; await p.evaluate(() => __calm()); const r = await p.evaluate(d => __go(d), d); if (r) console.log(r); const f = path.resolve(__dirname, 'shots', `${name}_${String(k++).padStart(2, '0')}.png`); await p.screenshot({ path: f }); files.push(f); }
  }
  fs.writeFileSync(path.resolve(__dirname, 'shots', name + '.txt'), files.join('\n')); console.log('all', Date.now() - t0, 'ms', files.length, 'pictures'); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
