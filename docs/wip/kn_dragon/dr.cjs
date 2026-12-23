// node dr.cjs '[{"n":"a","lane":"wave","k":0,"t":60,"hour":0.4,"weather":"clear","at":[0,20],"yaw":null,"photo":0,"wait":600,"js":""}]' : pictures of the dragons in the real game, one start for all
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const list = JSON.parse(process.argv[2]), port = 8471, t0 = Date.now(), W = +(process.env.W || 390), H = +(process.env.H || 844);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(); let n = 0;
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 700); if (/GPU stall|ReadPixels|parallel_shader/.test(s) || seen.has(s) || n++ > 25) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => console.log('[error]', (e.stack || e.message).slice(0, 700)));
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&hour=0.4`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 90000 });
  for (let i = 0; i < 3; i++) { await p.waitForTimeout(400); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); }
  await p.waitForFunction(() => window.__sky.parts.dragons, null, { timeout: 60000 }).catch(() => console.log('no dragons')); console.log('ready', Date.now() - t0);
  await p.evaluate(() => { const g = __sky, L = g.w.look, was = L.time.bind(L); g.fix = { hour: 0.4, weather: 'clear' }; const q = () => ({ hour: g.fix.hour, weather: g.fix.weather, phase: g.fix.hour < 0.29 ? 'morning' : g.fix.hour < 0.54 ? 'noon' : g.fix.hour < 0.75 ? 'dusk' : 'night', k: 0.5 }); L.time = (s, i) => was(q(), i); g.lit = () => was(q(), true);
    const D = g.parts.dragons; g.fly = (lane, k, t) => { const every = { wave: 270, round: 330, pair: 500, pass: 450 }[lane]; D.ahead = 0; let n = Math.floor(D.now / every) + 1 + k, a = D.plan(lane, n); D.ahead = a.t0 + t - D.now; return a; };
    g.aim = (key, up = 0) => { const q = D.list.find(b => b.key.startsWith(key)); if (!q) return 'not there'; const i = 0, e = g.at, dx = q.P[i] - e.x, dz = q.P[i + 2] - e.z; g.cam.yaw = Math.atan2(dx, dz); return [q.key, 'far', Math.round(q.d), 'y', Math.round(q.P[1]), 'deg', Math.round(Math.atan2(q.P[1] - 5, Math.hypot(dx, dz)) * 57.3), 'kind', q.body.kind, 'in', q.in]; }; });
  for (const s of list) {
    const r = await p.evaluate(async s => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)); g.fix.hour = s.hour ?? 0.4; g.fix.weather = s.weather || 'clear'; g.lit(); if (s.at) g.set(s.at[0], 6, s.at[1], Math.PI); if (g.state === 'photo' && !s.photo) g.parts.photo.close(); let a = null; if (s.lane) a = g.fly(s.lane, s.k || 0, s.t); await nap(400); let w = s.lane ? g.aim(s.lane) : ''; if (s.yaw != null) g.cam.yaw = s.yaw; if (s.photo && g.state !== 'photo') { g.photo(); await nap(500); } if (s.js) w = await eval('(async()=>{' + s.js + '})()') ?? w; await nap(s.wait || 700); if (s.lane && s.keep) g.fly(s.lane, s.k || 0, s.t); await nap(60); const D = g.parts.dragons; return JSON.stringify([s.n, w, g.w.renderer.info.render.calls, g.w.renderer.info.render.triangles, D.list.length]); }, s).catch(e => 'JS ' + e.message.slice(0, 300));
    console.log(r); await p.screenshot({ path: path.resolve(__dirname, 'shots', s.n + '.png') });
  }
  console.log('all', Date.now() - t0); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
