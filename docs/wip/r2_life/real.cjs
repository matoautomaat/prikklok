// film strips in the real game: node real.cjs "<query>" jobs.js [w h]      in jobs.js: await at('kitchen'), await out('name', { n, dt, cam, each, first })
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const [, , query, job, w = '300', h = '420'] = process.argv, port = process.env.PORT || 8137, t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1) }), p = await c.newPage(), seen = new Set();
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 300); if (m.type() !== 'error' || seen.has(s) || seen.size > 12 || /404|KHR/.test(s)) return; seen.add(s); console.log('[page]', s); }); p.on('pageerror', e => { const s = '[error] ' + (e.stack || e.message).slice(0, 400); if (!seen.has(s)) { seen.add(s); console.log(s); } });
  await p.exposeFunction('keep', (n, d) => fs.writeFileSync(path.resolve(__dirname, 'shots', n + '.jpg'), Buffer.from(d.split(',')[1], 'base64'))); await p.exposeFunction('say', s => console.log(s));
  await p.goto(`http://127.0.0.1:${port}/sky/play.html?lang=nl&film=0&weather=clear&tier=${process.env.TIER || 'medium'}&${query}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 200000 }); console.log('playing after', Date.now() - t0, 'ms');
  await p.evaluate(`(async () => { for (let i = 0; i < 100 && !(__sky.resto?.crowd && __sky.resto?.kitchen !== undefined || __sky.resto?.crowd); i++) await new Promise(r => setTimeout(r, 100)); })()`);
  const r = await p.evaluate(`(async () => { const g = __sky, nap = ms => new Promise(r => setTimeout(r, ms)), R = g.resto, C = R.crowd, A = R.at, w = g.w, cv = w.renderer.domElement, K = R.P.kitchen, log = { push: s => say(typeof s === 'string' ? s : JSON.stringify(s)) };
    const every = () => [...C.people, ...C.servers, ...C.cooks, ...C.bars], by = id => every().find(p => p.r.id === id), W = () => w.look.U?.night?.value || 0;
    const spot = async (x, z, yaw = 0, ms = 900) => { g.set(A.x + x, A.y + 0.2, A.z + z, yaw); await nap(ms); }, at = async (n, ms = 1500) => { const q = R.where(n); g.set(q.x, q.y, q.z, q.yaw); await nap(ms); };
    const cam = l => { const e = w.camera; e.position.set(A.x + l[0], A.y + l[1], A.z + l[2]); e.lookAt(A.x + l[3], A.y + l[4], A.z + l[5]); e.updateMatrixWorld(); };
    const on = (P, d, a = 0.5, h = 1.3, th = 0.95) => () => { const y = P.yaw + a; return [P.x + Math.sin(y) * d, P.y + h, P.z + Math.cos(y) * d, P.x, P.y + th, P.z]; };
    const sim = (t, dt = 1 / 60) => { for (let i = 0; i < Math.round(t / dt); i++) { C.update(dt, w.now || { x: g.at.x, y: g.at.y, z: g.at.z }, w.camera, W()); K?.update?.(dt, w.camera, W()); } };
    const out = async (name, o) => { const n = o.n || 8, k = document.createElement('canvas'), x = k.getContext('2d'), e = w.camera, f = e.fov, was = R.fade?.clear; k.width = cv.width * n; k.height = cv.height; if (o.fov) e.fov = o.fov; e.updateProjectionMatrix(); let i0;
      for (let i = 0; i < n; i++) { cam(o.cam()); if (i || o.first) sim(o.dt ?? 0.25); cam(o.cam()); R.fade?.clear(); w.render(1 / 60); i0 = { calls: w.renderer.info.render.calls, tris: w.renderer.info.render.triangles }; x.drawImage(cv, i * cv.width, 0); o.each?.(i); } e.fov = f; e.updateProjectionMatrix(); await keep(name, k.toDataURL('image/jpeg', 0.9)); say(name + ' ' + JSON.stringify(i0)); };
    try { ${fs.readFileSync(path.resolve(__dirname, job), 'utf8')} } catch (e) { return 'JS: ' + (e.stack || e.message).slice(0, 700); } })()`).catch(e => 'EV: ' + e.message.slice(0, 500));
  if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); console.log('all', Date.now() - t0, 'ms'); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
