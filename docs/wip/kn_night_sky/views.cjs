// many views in one session: node views.cjs <prefix> '<json [{n,place,h,w,js,ui}]>'  env PORT TIER W H DPR WAIT
const { chromium } = require('playwright'), path = require('path');
const AT = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'places.json')));
(async () => {
  const [, , pre, jobs] = process.argv, list = JSON.parse(jobs), port = process.env.PORT || 42041, t0 = Date.now(), first = AT[list[0].place];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 844) }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 1500); if (/GPU stall|ReadPixels/.test(s) || seen.has(s) || n++ > 10) return; seen.add(s); if (m.type() !== 'log') console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&at=${first.at || 'road'}&hour=0.4`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 100000 }).catch(async e => { console.log('state', await p.evaluate(() => JSON.stringify({ sky: !!window.__sky, state: window.__sky?.state, prog: document.body.innerText.slice(0, 200) }))); throw e; });
  await p.evaluate(() => { const g = __sky, L = g.w.look, o = L.time; window.__h = 0.4; window.__w = 'clear'; L.time = (q, i) => o({ ...q, hour: window.__h, phase: window.__h < 0.29 ? 'morning' : window.__h < 0.54 ? 'noon' : window.__h < 0.75 ? 'dusk' : 'night', weather: window.__w }, i); });
  const hide = await p.addStyleTag({ content: '.sky.shot > *:not(canvas) { visibility: hidden !important } .sky-canvas { visibility: visible !important }' });
  if (process.env.FULL !== '0') await p.waitForFunction(() => __sky.G.full, null, { timeout: 60000 }).catch(() => console.log('not full'));
  console.log('ready', Date.now() - t0); let was = '';
  for (const j of list) {
    const P = AT[j.place], r = await p.evaluate(async ({ P, j, was }) => { const g = __sky; document.querySelector('.sky')?.classList.toggle('shot', !j.ui); window.__h = j.h; window.__w = j.w || 'clear'; if (j.place !== was) { if (P.at) { const q = g.parts.resto.where(P.at); g.set(q.x, q.y, q.z, q.yaw); g.cam.yaw = q.yaw; } else { g.set(P.x, P.y, P.z, P.yaw); g.cam.yaw = P.yaw; } g.cam.pitch = P.pitch ?? 0.28; }
      if (j.pitch !== undefined) g.cam.pitch = j.pitch; if (j.yaw !== undefined) g.cam.yaw = j.yaw; g.w.look.time({}, true); if (j.js) { const r = await eval('(async()=>{' + j.js + '})()'); if (r !== undefined) return r; } }, { P, j, was }).catch(e => 'JS ' + e.message.slice(0, 300));
    if (r !== undefined) console.log(j.n, JSON.stringify(r)); await p.waitForTimeout(j.place !== was ? (j.wait || 1800) : (j.wait || +(process.env.WAIT || 500))); if (j.place !== was) await p.evaluate(() => __sky.w.look.time({}, true)); was = j.place; if (j.after) console.log(j.n, JSON.stringify(await p.evaluate(s => eval('(async()=>{' + s + '})()'), j.after).catch(e => e.message.slice(0, 300)))); await p.screenshot({ path: path.join(__dirname, 'shots', `${pre}_${j.n}.png`) });
  }
  console.log('all', Date.now() - t0); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 900)); process.exit(1); });
