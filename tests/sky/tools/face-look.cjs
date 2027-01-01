// The heads of the people you can be, near by, in the light of the game: who x face, from the front, three quarters and the side, on a clock of its own.
//   NODE_PATH=$(npm root -g) node tests/sky/tools/face-look.cjs <out.jpg> [who, comma: bo,lan] [faces, comma: open,shut,half,happy,wow,effort,sad,talk]     HOUR=.3 TIER=low VIEWS=front,quarter,side FAR=.62 AWAY=1 (the light version of afar) W=300 H=300 ROOT=<other tree> PAL=0
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), E = process.env;
const [, , out, heroes = 'bo,lan', faces = 'open,shut,wow'] = process.argv, R = path.resolve(E.ROOT || path.join(__dirname, '../../..')), W = +(E.W || 300), H = +(E.H || 300), VIEWS = (E.VIEWS || 'front,quarter,side').split(','), AT = (E.AT || '-6,0.2,-8,1.571').split(',').map(Number);
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml' }, CELL = { open: [0, 0], half: [1, 1], shut: [2, 2], happy: [3, 3], wow: [4, 4], effort: [5, 5], dizzy: [6, 6], sad: [7, 7], smile: [0, 3], talk: [0, 4], firm: [5, 0] };
function clock() {
  const pn = performance.now.bind(performance), dn = Date.now.bind(Date), raf = window.requestAnimationFrame.bind(window); let on = false, t = 0, d = 0, q = [], id = 1e6;
  performance.now = () => (on ? t : pn()); Date.now = () => (on ? Math.floor(d) : dn());
  window.requestAnimationFrame = f => { if (!on) return raf(ms => (on ? q.push([0, f]) : f(ms))); q.push([++id, f]); return id; }; const caf = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { q = q.filter(o => o[0] !== i); caf(i); };
  window.__hold = () => { t = pn(); d = dn(); on = true; }; window.__free = () => { on = false; const l = q; q = []; for (const [, f] of l) raf(f); }; window.__next = ms => { t += ms; d += ms; const l = q; q = []; for (const [, f] of l) f(t); };
}
const setup = ({ W, H, cols, rows, AT }) => {
  const g = __sky, w = g.w, cam = w.camera, real = w.render.bind(w), sheet = document.createElement('canvas'), cx = sheet.getContext('2d'), P = cam.position.clone(); sheet.width = cols * W; sheet.height = rows * (H + 18); cx.fillStyle = '#14202a'; cx.fillRect(0, 0, sheet.width, sheet.height); cx.font = '13px sans-serif'; g.set(...AT);
  { const gl = w.renderer.getContext(), full = (...a) => { a.find(o => ArrayBuffer.isView(o))?.fill(90); }; gl.getBufferSubData = full; gl.readPixels = full; } let draw = false, n = 0; w.render = dt => { if (draw) real(dt); };
  window.__S = {
    async go(k) { for (let i = 0; i < k; i++) { __next(1000 / 60); if (i % 4 === 0) await new Promise(r => setTimeout(r, 8)); } },
    async clear() { draw = true; for (let i = 0; i < 40; i++) { __next(16); await new Promise(r => setTimeout(r, 5)); if (i > 8 && !w.look.isWaiting?.(w.people.list.get('me').root)) break; } draw = false; },
    shot(view, name, cell, far, away) {
      const c = w.people.list.get('me'), m = c.bones.head, yaw = c.root.rotation.y, a = { front: 0, quarter: .7, side: 1.5, other: -.7, low: 0 }[view]; m.updateWorldMatrix(true, false); P.setFromMatrixPosition(m.matrixWorld); P.y += .09; const x = P.x, y = P.y, z = P.z;
      cam.position.set(x + Math.sin(yaw + a) * far, y + (view === 'low' ? .3 : .02) * far, z + Math.cos(yaw + a) * far); cam.lookAt(x, y, z); cam.fov = 34; cam.near = .05; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const [e, l] = cell; c.face.offset.set((e & 3) * .25, e > 3 ? .5 : 0); c.sight.skCell.value.set(e & 3, e >> 2, ((l & 3) - (e & 3)) * .25, ((l >> 2) - (e >> 2)) * .5); for (const o of c.near) o.visible = !away; c.away.visible = away; c.cell = c.lips = -1;
      draw = true; real(0); draw = false; const s = w.renderer.domElement, sq = Math.min(s.width, s.height), X = n % cols * W, Y = (n / cols | 0) * (H + 18); n++; cx.drawImage(s, (s.width - sq) / 2, (s.height - sq) / 2, sq, sq, X, Y + 18, W, H); cx.fillStyle = '#dfe9ea'; cx.fillText(name, X + 5, Y + 13);
    }, sheet: () => sheet.toDataURL('image/jpeg', .93) };
};
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(R, 'web', decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); s.end(b); }); }).listen(0); await new Promise(r => srv.once('listening', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }), bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (/error|warn/.test(m.type())) bad.push(m.text()); }); await p.addInitScript(clock);
  await p.goto(`http://127.0.0.1:${srv.address().port}/sky/play.html?place=${E.LAND || 'castle'}&tier=${E.TIER || 'low'}&hour=${E.HOUR || .3}&weather=clear&fresh=1&lang=en`); await p.waitForFunction(() => window.__sky?.state === 'play', null, { timeout: 120000 });
  const H_ = heroes.split(','), F_ = faces.split(','); await p.evaluate(setup, { W, H, cols: F_.length * VIEWS.length, rows: H_.length, AT }); await p.evaluate(() => __hold()); await p.evaluate(() => __S.go(260)); // the lantern of the evening has come up
  for (const who of H_) { await p.evaluate(async ({ who, pal }) => { const g = __sky, y = g.w.people.list.get('me'); g.save.setLook({ who }); g.w.people.dress(y, { who, palette: pal, umbrella: 1 }); await Promise.all((y.pics || []).map(q => q.ready)); await __S.go(90); await __S.clear(); }, { who, pal: +(E.PAL || 0) }); for (const f of F_) for (const v of VIEWS) await p.evaluate(a => __S.shot(...a), [v, `${who} ${f} ${v}`, CELL[f], +E.FAR || .62, !!E.AWAY]); }
  fs.writeFileSync(out, Buffer.from((await p.evaluate(() => __S.sheet())).split(',')[1], 'base64')); console.log(out, [...new Set(bad)].slice(0, 6).join('\n')); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
