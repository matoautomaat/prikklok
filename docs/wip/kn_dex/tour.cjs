// several pictures in one turn at the door: node tour.cjs job1.js [job2.js]. A job file: first line JSON { query, save, w, h, prof, dpr }, then parts between lines of @@.
// a part may name its picture with //=name.png and a size with //~w,h ; g = __sky
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const HELP = `const g = __sky, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 20000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await nap(100); return !!f(); };
const near = async (want, d = 5) => { const L = g.wilds.filter(q => !want || want(q)); for (const q of L.slice(0, 7)) { g.set(q.x + 7, q.y + 1.5, q.z, -Math.PI / 2); if (!await until(() => g.parts.wild && g.parts.wild.list && g.parts.wild.list.get(q.id) && g.parts.wild.list.get(q.id).B && g.parts.wild.list.get(q.id).B.body , 16000)) continue; const o = g.parts.wild.list.get(q.id); for (const a of [0, 1.57, 3.14, 4.71, 0.8, 2.4]) { const b = o.b; g.set(b.x + Math.sin(a) * d, b.y + 0.8, b.z + Math.cos(a) * d, a + Math.PI); await nap(1400); await until(() => g.parts.nametag && g.parts.nametag.now && g.parts.nametag.now.id === q.id, 1500); const n = g.parts.nametag && g.parts.nametag.now; if (n && n.id === q.id) return q.species + ' at ' + a + ' d ' + n.d.toFixed(1); } } return 'none of ' + L.length; };`;
(async () => {
  const port = process.env.PORT || 8475, saves = JSON.parse(fs.readFileSync(path.join(__dirname, 'saves.json'))), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const job of process.argv.slice(2)) {
    const src = fs.readFileSync(path.join(__dirname, job), 'utf8'), nl = src.indexOf('\n'), o = JSON.parse(src.slice(0, nl)), parts = src.slice(nl + 1).split('\n@@\n'), t0 = Date.now(); let n = 0; const seen = new Set();
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1.25, hasTouch: true, isMobile: true }), p = await c.newPage();
    await p.addInitScript(([s, prof]) => { if (localStorage.getItem('dextest')) return; localStorage.setItem('dextest', '1'); if (s) localStorage.setItem('echo.world.me', JSON.stringify(s)); if (prof) localStorage.setItem('sky.save.me', JSON.stringify(prof)); }, [saves[o.save || 'some'] || null, o.prof || null]);
    p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 300); if (/GPU stall|ReadPixels|parallel_shader/.test(s) || seen.has(s) || n++ > 20) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 600)));
    try {
      await p.goto(`http://127.0.0.1:${port}/sky/play.html?${o.query || ''}&lang=nl&film=0&weather=clear&tier=low`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 170000 }); console.log(job, 'playing after', Date.now() - t0, 'ms');
      for (let i = 0; i < 2; i++) { await p.waitForTimeout(300); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/Toch zo|就这样|这样玩/.test(b.textContent) && b.offsetParent) b.click(); }); }
      for (const part of parts) {
        const name = (part.match(/\/\/=(\S+)/) || [])[1], size = part.match(/\/\/~(\d+),(\d+)/); if (size) { await p.setViewportSize({ width: +size[1], height: +size[2] }); await p.waitForTimeout(400); }
        const r = await p.evaluate(`(async () => { ${HELP}\n${part}\n })()`).catch(e => 'JS: ' + e.message.slice(0, 400)); if (r !== undefined) console.log(name || '-', typeof r === 'string' ? r : JSON.stringify(r)); if (name) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(__dirname, 'shots', name) }); }
      }
    } catch (e) { console.log(job, 'FAIL', e.message.slice(0, 300), await p.evaluate(() => document.body.innerText.slice(0, 200)).catch(() => '')); }
    console.log(job, 'done', Date.now() - t0, 'ms'); await c.close();
  }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
