// node live.cjs "<query>": a browser that stays open with the game loaded; its clock is ours (frames, Date and timers). env PORT CDP LG TIER SAVE OFFR
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const query = process.argv[2] || '', port = process.env.PORT || 8611, cdp = process.env.CDP || 9611, t0 = Date.now(), log = __dirname + '/live' + cdp + '.log'; fs.writeFileSync(log, ''); try { fs.unlinkSync(__dirname + '/live' + cdp + '.ok'); } catch {}
  const say = s => fs.appendFileSync(log, s + '\n');
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--remote-debugging-port=' + cdp] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(600000);
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 600); if (/GPU stall|ReadPixels|KHR_par/.test(s)) return; say(s); }); p.on('pageerror', e => say('[error] ' + (e.stack || e.message).slice(0, 900))); p.on('requestfailed', r => say('[no] ' + r.url())); p.on('response', async r => { if (r.status() >= 400) say('[' + r.status() + '] ' + r.url()); });
  let bytes = 0; const list = []; p.on('response', async r => { const n = +(r.headers()['content-length'] || 0); bytes += n; list.push([n, r.url().replace(/^.*?\/\/[^/]+/, ''), Date.now() - t0]); fs.writeFileSync(__dirname + '/net' + cdp + '.json', JSON.stringify(list)); });
  await p.addInitScript(save => {
    if (save) for (const k in save) localStorage.setItem(k, save[k]);
    const raf = window.requestAnimationFrame.bind(window), T = window.setTimeout.bind(window), CT = window.clearTimeout.bind(window), D = Date.now.bind(Date), PN = performance.now.bind(performance); let q = [], ms = 0, day = 0, hand = false, n = 1e6; const late = new Map();
    window.__nap = m => new Promise(r => T(r, m)); window.requestAnimationFrame = f => (hand ? (q.push(f), q.length) : raf(f)); Date.now = () => (hand ? day : D()) + (window.__shift || 0); performance.now = () => (hand ? ms : PN());
    window.setTimeout = (f, m = 0, ...a) => { if (!hand || typeof f !== 'function') return T(f, m, ...a); const id = ++n; late.set(id, { f: () => f(...a), at: ms + m }); return id; }; window.clearTimeout = id => { late.delete(id); CT(id); }; window.__pn = PN;
    window.__hand = async () => { if (hand) return; const g = __sky; ms = PN(); day = D(); hand = true; await window.__nap(200); const real = g.w.render; g.w.render = dt => { if (window.__draw) real.call(g.w, dt); else { g.w.look.U.time.value += dt; g.w.look.meet(); } }; };
    window.__calm = async () => { const g = __sky; for (let i = 0; i < 200 && g.w.look.waiting; i++) { g.w.look.meet(); await window.__nap(12); } };
    window.__cost = []; window.__go = async (sec, draw = true, step = 0.034) => { const m = Math.max(1, Math.round(sec / step)); for (let i = 1; i <= m; i++) { window.__draw = draw && i === m; ms += step * 1000; day += step * 1000; for (const [id, o] of [...late]) if (o.at <= ms) { late.delete(id); o.f(); } const l = q; q = []; const a = PN(); for (const f of l) f(ms); if (!window.__draw) { __cost.push(PN() - a); if (__cost.length > 60000) __cost.shift(); } if (!l.length) return 'no frames'; await null; if (i % 3 === 0 || i === m) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } };
  }, process.env.SAVE ? JSON.parse(fs.readFileSync(process.env.SAVE, 'utf8')) : null);
  if (process.env.BLOCK) for (const u of process.env.BLOCK.split(',')) await p.route('**/' + u + '*', r => r.fulfill({ status: 404, body: '' }));
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=${process.env.LG || 'nl'}&tier=${process.env.TIER || 'medium'}&${query}`);
  await p.waitForFunction(() => window.__sky && /play|film|turn/.test(window.__sky.state), null, { timeout: 600000 }); say('play at ' + (Date.now() - t0) + ' bytes ' + bytes); fs.writeFileSync(__dirname + '/first' + cdp + '.txt', String(bytes));
  await p.waitForFunction(() => window.__sky.G.full || window.__sky.starters.length, null, { timeout: 240000 }).catch(() => say('not full')); say('full at ' + (Date.now() - t0) + ' bytes ' + bytes);
  await p.evaluate(() => __hand()); fs.writeFileSync(__dirname + '/live' + cdp + '.ok', String(Date.now() - t0)); console.log('open', Date.now() - t0);
  setTimeout(() => { b.close(); process.exit(0); }, 80 * 60e3);
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
