// one place, many hours: node strip.cjs <place> <prefix> <hours,comma> [weather] [js]   env: TIER, W, H, DPR, WAIT
const { chromium } = require('/home/user/prikklok-kin/node_modules/playwright'), path = require('path');
const AT = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'places.json')));
(async () => {
  const [, , place, pre, hours, weather = 'clear', js = ''] = process.argv, port = process.env.PORT || 8171, t0 = Date.now(), P = AT[place];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 844) }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 900); if (/GPU stall|ReadPixels/.test(s) || seen.has(s) || n++ > 12) return; seen.add(s); if (m.type() !== 'log') console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=${weather}&tier=${process.env.TIER || 'medium'}&at=${P.at || 'road'}&hour=0.4`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 50000 });
  if (!process.env.UI) await p.addStyleTag({ content: '.sky > *:not(canvas) { visibility: hidden !important } .sky-canvas { visibility: visible !important }' });
  await p.evaluate(({ P, weather }) => { const g = __sky, L = g.w.look, o = L.time; window.__h = 0.4; window.__w = weather; L.time = (q, i) => o({ ...q, hour: window.__h, phase: window.__h < 0.29 ? 'morning' : window.__h < 0.54 ? 'noon' : window.__h < 0.75 ? 'dusk' : 'night', weather: window.__w }, i); if (P.at && P.x !== undefined) { const q = g.parts.resto.where(P.at); }
    else if (P.x !== undefined) { g.set(P.x, P.y, P.z, P.yaw); g.cam.yaw = P.yaw; } if (P.pitch !== undefined) g.cam.pitch = P.pitch; }, { P, weather });
  await p.waitForTimeout(P.at ? 2500 : 1200); if (process.env.FULL) await p.waitForFunction(() => __sky.G.full, null, { timeout: 40000 }).catch(() => console.log('not full'));
  console.log(place, 'ready', Date.now() - t0);
  for (const h of hours.split(',')) { const r = await p.evaluate(async ({ h, js }) => { const g = __sky; window.__h = +h; g.w.look.time({}, true); if (js) { const r = await eval('(async()=>{' + js + '})()'); if (r !== undefined) return r; } }, { h, js }).catch(e => 'JS ' + e.message.slice(0, 300)); if (r !== undefined) console.log(JSON.stringify(r)); await p.waitForTimeout(+(process.env.WAIT || 700)); await p.screenshot({ path: path.join(__dirname, 'shots', `${pre}_${h}.png`) }); }
  console.log('all', Date.now() - t0); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
