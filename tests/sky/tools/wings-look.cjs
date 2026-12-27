// PRINCESS WINGS on real people in the real page (844 x 390), on a clock of its own, so every picture is of one exact moment.
//   NODE_PATH=$(npm root -g) node tests/sky/tools/wings-look.cjs <out.jpg> [heroes, comma] [moments, comma: fold walk open beat glide turn]     TIER=low HOUR=.3 WING=ice GEAR=full LAND=castle AT=x,y,z,yaw VIEWS=behind,side,you
//   hero: lan bo xin asami masker own.   A row for every hero, two or three views of every moment
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , out, heroes = 'lan,bo,xin,asami,masker,own', moments = 'fold,glide'] = process.argv, R = path.resolve(process.env.ROOT || path.join(__dirname, '../../..')), E = process.env, TIER = E.TIER || 'medium', LAND = E.LAND || 'castle', AT = (E.AT || '-6,0.2,-8,1.571').split(',').map(Number), VIEWS = (E.VIEWS || 'behind,side').split(','), W = +(E.W || 300), H = +(E.H || 300);
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml' };
const GEAR = { full: { weapon: 'greatsword2', helmet: 'helmet3', chest: 'chest3', gloves: 'gloves3', boots: 'boots3', cloak: 'cloak3' }, shield: { offhand: 'offhand2' }, cloak: { cloak: 'cloak3' }, bow: { weapon: 'bow2' }, spear: { weapon: 'spear2' } }[E.GEAR];
const bad_ = []; const OWN = { v: 1, skin: 6, hair: 6, tone: 2, brow: 1, eye: 1, iris: 2, nose: 0, jaw: 0, mouth: 1, dots: 0, scar: 0, beard: 0, build: 1 };
function clock() {
  const pn = performance.now.bind(performance), dn = Date.now.bind(Date), raf = window.requestAnimationFrame.bind(window); let on = false, t = 0, d = 0, q = [], id = 1e6;
  performance.now = () => (on ? t : pn()); Date.now = () => (on ? Math.floor(d) : dn());
  window.requestAnimationFrame = f => { if (!on) return raf(ms => (on ? q.push([0, f]) : f(ms))); q.push([++id, f]); return id; }; const caf = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { q = q.filter(o => o[0] !== i); caf(i); };
  window.__hold = () => { t = pn(); d = dn(); on = true; }; window.__free = () => { on = false; const l = q; q = []; for (const [, f] of l) raf(f); }; window.__next = ms => { t += ms; d += ms; const l = q; q = []; for (const [, f] of l) f(t); };
}
const setup = ({ W, H, cols, rows }) => {
  const g = __sky, w = g.w, cam = w.camera, V = cam.position.constructor, real = w.render.bind(w), sheet = document.createElement('canvas'), cx = sheet.getContext('2d'); sheet.width = cols * W; sheet.height = rows * (H + 18); cx.fillStyle = '#14202a'; cx.fillRect(0, 0, sheet.width, sheet.height); cx.font = '13px sans-serif';
  { const gl = w.renderer.getContext(), full = (...a) => { a.find(o => ArrayBuffer.isView(o))?.fill(90); }; gl.getBufferSubData = full; gl.readPixels = full; } // pictures are left out here: the guard of a black screen (echo/watch.js) must not build the game again
  let draw = false; w.render = dt => { if (draw) real(dt); }; const keys = new Set(), key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })); let n = 0;
  window.__S = {
    go(c, l = []) { for (const k of keys) if (!l.includes(k)) { key(k, false); keys.delete(k); } for (const k of l) if (!keys.has(k)) { key(k, true); keys.add(k); } for (let i = 0; i < c; i++) __next(1000 / 60); },
    async clear() { draw = true; for (let i = 0; i < 40; i++) { __next(16); await new Promise(r => { const o = new MessageChannel(); o.port1.onmessage = r; o.port2.postMessage(0); }); if (i > 6 && !w.look.isWaiting?.(w.people.list.get('me').root)) break; } draw = false; },
    shot(view, name, far) {
      const P0 = cam.position.clone(), Q0 = cam.quaternion.clone(), F0 = cam.fov, A0 = cam.aspect, c = w.people.list.get('me'), yaw = c.root.rotation.y, mid = c.root.position.clone(); mid.y += .95; const D = far, a = { behind: Math.PI, half: Math.PI - .62, side: Math.PI / 2 + .25, front: .15, quarter: Math.PI * .78, above: Math.PI }[view], up = { above: 1.1, behind: .26 }[view] ?? .12;
      if (view !== 'you') { cam.position.set(mid.x + Math.sin(yaw + a) * D, mid.y + up * D, mid.z + Math.cos(yaw + a) * D); cam.lookAt(mid); cam.fov = 40; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true); draw = true; real(0); draw = false;
      const s = w.renderer.domElement, X = n % cols * W, Y = (n / cols | 0) * (H + 18); n++; let sw = s.width, sh = s.height, sx = 0, sy = 0; const k = W / H; if (view !== 'you' || 1) { if (sw / sh > k) { sx = (sw - sh * k) / 2; sw = sh * k; } else { sy = (sh - sw / k) / 2; sh = sw / k; } } cx.drawImage(s, sx, sy, sw, sh, X, Y + 18, W, H); cx.fillStyle = '#dfe9ea'; cx.fillText(name, X + 5, Y + 13);
      cam.position.copy(P0); cam.quaternion.copy(Q0); cam.fov = F0; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    }, sheet: () => sheet.toDataURL('image/jpeg', .9), info: () => ({ calls: w.renderer.info.render.calls, tris: w.renderer.info.render.triangles }),
  };
};
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(R, 'web', decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); s.end(b); }); }).listen(0); await new Promise(r => srv.once('listening', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: +(E.DPR || 1.5) }), bad = bad_; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (/error|warn/.test(m.type())) bad.push(m.text()); }); await p.addInitScript(clock);
  if (GEAR) { // a saved world in which these things are yours, as the service would keep it
    const I = f => import(R + '/web/sky/' + f), { createCore } = await I('echo/rules/core.js'), { memoryDb } = await I('echo/rules/memory.js'), { serverEngine } = await I('combat/profile_server.js'), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); await core.run({ staff: 'v', action: 'start', args: { species: 'porsela', rid: 'setup-start-1' }, now: Date.now(), roll: .1 }); await core.run({ staff: 'v', action: 'hero', args: { enter: true, rid: 'setup-hero-1' }, now: Date.now(), roll: .1 });
    const D = db.dump(), P = D.players.v; P.owned = { wear: [], people: ['xin', 'asami', 'masker'] }; Object.assign(P.hero, { level: 40, gear: { ...P.hero.gear, ...GEAR } }); const own = Object.values(P.hero.gear); P.hero.bag = [...new Set([...P.hero.bag, ...own])]; P.hero.found = [...new Set([...P.hero.found, ...own])]; (P.tales ??= {}).snow = { n: 1 }; await p.addInitScript(w => { try { localStorage.setItem('echo.world.v', w); } catch { /* */ } }, JSON.stringify(D));
  }
  await p.goto(`http://127.0.0.1:${srv.address().port}/sky/play.html?place=${LAND}&tier=${TIER}&hour=${E.HOUR || .3}&weather=clear${GEAR ? '&me=v' : '&fresh=1'}`); await p.waitForFunction(() => window.__sky?.state === 'play', null, { timeout: 120000 });
  const H_ = heroes.split(','), M_ = moments.split(','); await p.evaluate(setup, { W, H, cols: M_.length * VIEWS.length, rows: H_.length }); await p.evaluate(l => { window.__long = l; __hold(); }, GEAR ? 160 : 90);
  if (GEAR) { await p.evaluate(() => { __free(); }); await p.waitForFunction(() => __sky.parts.combat, null, { timeout: 90000 }); await p.waitForTimeout(4000); await p.evaluate(() => { __sky.save.tell('wing.ice'); __hold(); }); }
  for (const who of H_) {
    await p.evaluate(async ({ who, wing, OWN, pal }) => { const g = __sky, y = g.w.people.list.get('me'); y.trying = wing; __sky.save.setLook({ who: who === 'own' ? 'lan' : who, wing }); g.w.people.dress(y, { who: who === 'own' ? 'lan' : who, palette: pal, umbrella: 1, wing, ...(who === 'own' ? { own: OWN } : {}) }); await Promise.all((y.pics || []).map(q => q.ready)); for (let i = 0; i < 99 && !y.wings; i++) await new Promise(r => { const o = new MessageChannel(); o.port1.onmessage = r; o.port2.postMessage(0); }); await y.wings?.k.P.ready; }, { who, wing: E.WING || 'ice', OWN, pal: +(E.PAL || 0) }); await p.evaluate(async () => { for (let i = 0; i < +(window.__long || 90); i++) { __S.go(1); await new Promise(r => setTimeout(r, 15)); } await __S.clear(); });
    for (const m of M_) {
      await p.evaluate(async ({ m, AT }) => { const S = __S, g = __sky; g.set(...AT); S.go(30); await S.clear();
        if (m === 'walk') S.go(50, ['KeyW']); else if (m !== 'fold') { g.set(...AT); g.p.y += 9; const F = ['KeyW', 'Space']; S.go(4, ['KeyW']); S.go(5, F); S.go(6, ['KeyW']); for (let i = 0; i < 80 && !g.p.glide; i++) S.go(1, F); if (!g.p.glide) console.warn('no glide', g.p.y, !!g.p.ground); const y0 = g.p.y; S.go({ open: 8, beat: 22, glide: 125, turn: 100 }[m] ?? 60, F); if (m === 'turn') S.go(26, [...F, 'KeyD']); console.warn(m, y0, g.p.y, g.p.glide, g.p.silk); } }, { m, AT });
      for (const v of VIEWS) await p.evaluate(({ v, n, far }) => __S.shot(v, n, far), { v, n: `${who} · ${m} · ${v}`, far: m === 'fold' || m === 'walk' ? 3.2 : 5.4 }); 
    } console.log(who, await p.evaluate(() => { const g = __sky, c = g.w.people.list.get('me'); return JSON.stringify({ armour: !!c.armour, caped: c.caped, aside: c.aside, arms: c.bones.chest.children.filter(o => o.isMesh || o.isGroup).map(o => o.name), hips: c.bones.hips.children.filter(o => o.isMesh).map(o => o.name), parts: Object.keys(g.parts).join() }); }), JSON.stringify(await p.evaluate(() => __S.info())));
  }
  fs.writeFileSync(out, Buffer.from((await p.evaluate(() => __S.sheet())).split(',')[1], 'base64')); console.log([...new Set(bad)].slice(0, 8).join('\n')); await b.close(); srv.close();
})().catch(e => { console.error(e); console.log([...new Set(bad_)].slice(0, 12).join('\n')); process.exit(1); });
