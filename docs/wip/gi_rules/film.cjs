// node film.cjs job.js : one browser, many pictures. The job runs in the page (g = __sky) and calls snap('name'); the fight runs ahead without drawing
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const src = fs.readFileSync(path.resolve(__dirname, process.argv[2]), 'utf8'), q = (src.match(/^\/\/ query: (.*)$/m) || [])[1] || 'place=meadow&hour=0.4', port = process.env.PORT || 8391, t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set();
    p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 260); if (/GPU stall|ReadPixels/.test(s) || seen.has(s) || seen.size > 25) return; seen.add(s); say('[page]', s); }); p.on('pageerror', e => say('[error]', (e.stack || e.message).slice(0, 700)));
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let kept = []; window.HOLD = false; window.requestAnimationFrame = f => (window.HOLD ? (kept.push(f), 1) : raf(f)); window.GO_ON = () => { window.HOLD = false; const l = kept; kept = []; for (const f of l) raf(f); }; });
    await p.exposeFunction('snap', async n => { await p.screenshot({ path: path.resolve(__dirname, 'shots', n + '.png') }); say('snap', n); }); await p.exposeFunction('tell', s => say(typeof s === 'string' ? s : JSON.stringify(s)));
    await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&${q}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 120000 }); say('playing');
    const r = await p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)); for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click();\n${fs.readFileSync(path.join(__dirname, 'help.js'), 'utf8')}\n${src}\n})()`).catch(e => 'JS: ' + e.message.slice(0, 500)); say('end', JSON.stringify(r));
  } finally { await b.close(); }
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
