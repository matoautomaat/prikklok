// several pictures in one turn at the door: node tour.cjs job1.js [job2.js]. A job file: first line JSON { query, save, w, h, prof, dpr }, then parts between lines of @@.
// a part may name its picture with //=name.png and a size with //~w,h ; g = __sky
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const HELP = `const g = __sky, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 20000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await nap(100); return !!f(); };
const frames = async n => { for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); };
const near = async (want, d = 5) => { const L = g.wilds.filter(q => !want || want(q)), log = []; for (const q of L.slice(0, 4)) { g.set(q.x + 7, q.y + 1.5, q.z, -Math.PI / 2); const has = () => { const o = g.parts.wild && g.parts.wild.list && g.parts.wild.list.get(q.id); return o && o.B && o.B.body && o; }; if (!await until(has, 14000)) { log.push(q.species + ' no body'); continue; } for (const a of [0, 1.57, 3.14, 4.71]) { const o = has(); if (!o) { log.push('left'); break; } const b = o.b; g.set(b.x + Math.sin(a) * d, b.y + 0.6, b.z + Math.cos(a) * d, a + Math.PI); await frames(6); g.parts.nametag.update(0.4, true); await frames(3); g.parts.nametag.update(0.4, true); const n = g.parts.nametag.now, e = g.parts.nametag.list.find(k => k.id === q.id); if (n && n.id === q.id) return q.species + ' at ' + a + ' d ' + n.d.toFixed(1); log.push(q.species + ' ' + (e ? 'd ' + e.d.toFixed(1) + ' side ' + e.side.toFixed(2) + ' seen ' + e.seen : 'not in list') + ' now ' + (n && n.wild.species)); } } return 'none of ' + L.length + ': ' + log.join(' | '); };`;
const more = q => q + (q.includes('lang=') ? '' : '&lang=nl') + (q.includes('weather=') ? '' : '&weather=clear') + '&film=0&tier=low';
(async () => {
  const port = process.env.PORT || 8475, saves = JSON.parse(fs.readFileSync(path.join(__dirname, 'saves.json'))), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const job of process.argv.slice(2)) {
    const src = fs.readFileSync(path.join(__dirname, job), 'utf8'), nl = src.indexOf('\n'), o = JSON.parse(src.slice(0, nl)), parts = src.slice(nl + 1).split('\n@@\n'), t0 = Date.now(); let n = 0; const seen = new Set();
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1.25, hasTouch: true, isMobile: true }), p = await c.newPage();
    await p.addInitScript(([s, prof]) => { if (localStorage.getItem('dextest')) return; localStorage.setItem('dextest', '1'); if (s) localStorage.setItem('echo.world.me', JSON.stringify(s)); if (prof) localStorage.setItem('sky.save.me', JSON.stringify(prof)); }, [saves[o.save || 'some'] || null, o.prof || null]);
    p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 300); if (/GPU stall|ReadPixels|parallel_shader/.test(s) || seen.has(s) || n++ > 20) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 600)));
    try {
      await p.goto(`http://127.0.0.1:${port}/sky/play.html?${more(o.query || '')}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 170000 }); console.log(job, 'playing after', Date.now() - t0, 'ms');
      for (let i = 0; i < 2; i++) { await p.waitForTimeout(300); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/Toch zo|就这样|这样玩/.test(b.textContent) && b.offsetParent) b.click(); }); }
      for (const part of parts) {
        const t1 = Date.now(), name = (part.match(/\/\/=(\S+)/) || [])[1], size = part.match(/\/\/~(\d+),(\d+)/); if (size) { await p.setViewportSize({ width: +size[1], height: +size[2] }); await p.waitForTimeout(400); }
        const r = await p.evaluate(`(async () => { ${HELP}\n${part}\n })()`).catch(e => 'JS: ' + e.message.slice(0, 400)); if (r !== undefined) console.log(((Date.now() - t1) / 1000).toFixed(0) + 's', name || '-', typeof r === 'string' ? r : JSON.stringify(r)); if (name) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(__dirname, 'shots', name) }); }
      }
    } catch (e) { console.log(job, 'FAIL', e.message.slice(0, 300), await p.evaluate(() => document.body.innerText.slice(0, 200)).catch(() => '')); }
    console.log(job, 'done', Date.now() - t0, 'ms'); await c.close();
  }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
