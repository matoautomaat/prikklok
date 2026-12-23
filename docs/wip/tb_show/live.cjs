// node live.cjs "hour=0.4" : one browser that stays open with the game loaded and its clock stopped (costs nothing while nobody films). act.cjs films in it.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
(async () => {
  const query = process.argv[2] || 'hour=0.4', port = 8391, dpr = +(process.env.DPR || 1), W = +(process.env.VW || 390), H = +(process.env.VH || 844), t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--remote-debugging-port=' + (process.env.CDP || 9391)] });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(150000);
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 500); if (/GPU stall|ReadPixels|KHR_par/.test(s)) return; fs.appendFileSync(__dirname + '/live.log', s + '\n'); }); p.on('pageerror', e => fs.appendFileSync(__dirname + '/live.log', '[error] ' + (e.stack || e.message).slice(0, 900) + '\n'));
  await p.route('**/echo/duel.js*', async r => { const t = fs.readFileSync('/home/user/prikklok-turtle/web/sky/echo/duel.js', 'utf8'); r.fulfill({ contentType: 'text/javascript', body: t.replace('export function createDuel(o) {', 'export function createDuel(o) { globalThis.__o = o;').replace("'./duel_ui.js'", `'./duel_ui.js?v=${Date.now()}'`) }); });
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window); let q = [], ms = 0, hand = false; window.requestAnimationFrame = f => (hand ? (q.push(f), q.length) : raf(f));
    window.__hand = async () => { if (hand) return; const g = __sky; hand = true; await new Promise(r => setTimeout(r, 200)); ms = performance.now(); const real = g.w.render; g.w.render = dt => { if (window.__draw) real.call(g.w, dt); else { g.w.look.U.time.value += dt; g.w.look.meet(); } }; };
    window.__calm = async () => { const g = __sky; for (let i = 0; i < 150 && g.w.look.waiting; i++) { g.w.look.meet(); await new Promise(r => setTimeout(r, 12)); } };
    window.__go = async (sec, draw = true, step = 0.034) => { const m = Math.max(1, Math.round(sec / step)); for (let i = 1; i <= m; i++) { window.__draw = draw && i === m; ms += step * 1000; const l = q; q = []; for (const f of l) f(ms); if (!l.length) return 'no frames'; await null; await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } };
    window.__again = async () => { const g = __sky; g.parts.duel?.dispose(); const m = await import('/sky/echo/duel.js?v=' + Date.now()); g.parts.duel = m.createDuel(globalThis.__o || g.__need()); const l = document.querySelector('link[href*="sky.css"]'); if (l) { const n = l.cloneNode(); n.href = l.href.split('?')[0] + '?v=' + Date.now(); await new Promise(r => { n.onload = r; n.onerror = r; l.after(n); }); l.remove(); } };
  });
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=${process.env.LG || 'nl'}&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&${query}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 150000 });
  await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); await p.evaluate(() => __hand()); fs.writeFileSync(__dirname + '/live.ok', String(Date.now() - t0)); console.log('open', Date.now() - t0);
  setTimeout(() => { b.close(); process.exit(0); }, 95 * 60e3);
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
