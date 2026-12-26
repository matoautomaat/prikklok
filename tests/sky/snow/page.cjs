// The coast with the film ready to be put at any moment (window.F.film.pose(T)). For sheet.cjs and record.cjs.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
exports.open = async ({ width, height, tier, port, hour = .4, words = false, dpr = 1 }) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true }), bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text()); });
  await p.route('**/tests/sky/snow/**', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'stubs.js'), 'utf8').replace(/\.\.\/\.\.\/\.\.\/web\//g, '/') }));
  await p.route('**/places/skerry.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '../../../web/sky/places/skerry.js'), 'utf8').replace("['tree_gold', -58, -14, 1, 2]", "['tree_gold', -74, -2, 1, 2]") })); // it stood in the middle of the eruption: B moves it
  await p.route('**/echo/rules/tales.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '../../../web/sky/echo/rules/tales.js'), 'utf8').replace("at: [-46, -36.4], r: 12, lift: { r: 5.2, h: 4.4 }", "at: [-146, -236.4], r: 12, lift: { r: 5.2, h: 4.4 }") })); // the old ice hill goes (A does it)
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?place=skerry&tier=${tier}&hour=${hour}&weather=clear&lang=en&fresh=1&combat=0`); await p.waitForFunction(() => window.__sky && __sky.state !== 'load', null, { timeout: 110000 }); await p.waitForTimeout(2500);
  await p.evaluate(async words => { const m = await import('/tests/sky/snow/stubs.js'); window.F = await m.setUp({}); const s = document.createElement('style'); s.textContent = '.sky > *:not(canvas):not(.snowfilm) { display: none !important } .snowfilm button { display: none !important }'; document.head.append(s); if (words) window.F.film.words(true); }, words);
  return { b, p, bad };
};
