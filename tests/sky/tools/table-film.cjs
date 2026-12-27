// The guests at the table (and you), from close by, as a film strip: the real page, with a clock of our own, so every picture is exactly where it should be.
//   python3 -m http.server 8080 -d web &
//   node tests/sky/tools/table-film.cjs <what> out.jpg [n] [step s] [tier]       what: sit up eat drink tell laugh wipe pour full me friend
//   me, friend: you at chair SEAT=f1.0 (your friend at SEAT2=f1.1), TAP=0.85 seconds between bites, OFF=8: stand up then
// SKY=http://localhost:8080   SIZE=360x300 one picture   WHO=g03   SIDE=1.1 (where the lens stands, radians from the front)   FAR=1.5   HIGH=1.25   LOOK=0.95   DISH=noodles what he eats   DUMP=1 also numbers
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process');
const [, , what = 'eat', out = 'strip.jpg', n = 12, step = 0.25, tier = 'high'] = process.argv, E = process.env, SKY = E.SKY || 'http://localhost:8080', [W, H] = (E.SIZE || '360x300').split('x').map(Number);
exports.open = async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, deviceScaleFactor: +E.DPR || 1 }), bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { // our clock: hold(true), then step(ms)
    const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance); let held = false, t = 0, q = []; window.requestAnimationFrame = f => (held ? (q.push(f), q.length) : raf(f)); performance.now = () => (held ? t : now());
    window.hold = () => { t = now(); held = true; }; window.stepOn = ms => { t += ms; const l = q; q = []; for (const f of l) f(t); };
    let n = 7; window.dice = () => { n = 7; Math.random = () => { n = n + 0x6d2b79f5 | 0; let q = Math.imul(n ^ n >>> 15, 1 | n); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; };
  });
  await p.goto(`${SKY}/sky/play.html?tier=${tier}&hour=${E.HOUR || 0.45}&weather=clear&lang=en&fresh=1&combat=0`); await p.waitForFunction(() => window.__sky && __sky.state !== 'load', null, { timeout: 110000 });
  await p.evaluate(async () => { const g = __sky, m = await import('/sky/places/resto_plan.js'), w = m.toWorld(-3.0, m.FLOOR + 0.05, -1); window.PLAN = m; g.w.setTier = () => false; g.set(w.x, w.y, w.z, 0); const s = document.createElement('style'); s.textContent = '.sky > *:not(canvas) { display: none !important }'; document.head.append(s); });
  await p.waitForFunction(() => __sky.parts.resto?.part?.('acts') && __sky.parts.resto.part('crowd'), null, { timeout: 90000, polling: 300 }); await p.waitForTimeout(2500);
  await p.evaluate(() => { hold(); const R = __sky.parts.resto, C = window.C = R.part('crowd'), at = R.at, w = __sky.w, up = R.update; window.EYE = null;
    R.update = function (...a) { up.apply(this, a); };
    const see = () => { const e = window.EYE; if (!e) return; const q = PLAN.toWorld(...e.from, at), l = PLAN.toWorld(...e.to, at), c = w.camera; c.position.set(q.x, q.y, q.z); c.up.set(0, 1, 0); c.lookAt(l.x, l.y, l.z); if (e.fov) { c.fov = e.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); };
    const cu = C.update; C.update = function (dt, m, cam, night) { see(); return cu.call(this, dt, m, w.camera, night); }; const L = w.look, r = L.render; if (r) L.render = function (...a) { see(); return r.apply(this, a); }; const rr = w.renderer.render; w.renderer.render = function (s, c) { if (c === w.camera) see(); return rr.call(this, s, c); };
    for (const q of C.parties) { q.stay = 1e9; q.fun = q.cheer = q.tea = 1e9; } });
  return { b, p, bad };
};
if (require.main === module) (async () => {
  const { b, p, bad } = await exports.open(), dir = fs.mkdtempSync('/tmp/strip-');
  const own = what === 'me' || what === 'friend';
  if (own) await p.evaluate(({ what, E }) => { // you at a free chair (SEAT), a tap TAP seconds apart; friend: a second figure who hears only words
    dice(); const g = __sky, R = g.parts.resto, play = window.PLAY = R.part('play'), id = E.SEAT || 'f1.0', S = play.spots.find(q => q.id === id), s = S.seat, x = s.x + Math.cos(s.yaw) * 0.8 - Math.sin(s.yaw) * 0.35, z = s.z - Math.sin(s.yaw) * 0.8 - Math.cos(s.yaw) * 0.35, q = PLAN.toWorld(x, s.y + 0.05, z, R.at); g.set(q.x, q.y, q.z, 0);
    for (const o of C.people) if (o.at?.table === s.table) { o.on = false; } const a = (+E.SIDE || 1) + s.yaw, d = +E.FAR || 1.6; window.EYE = { from: [s.x + Math.sin(a) * d, s.y + (+E.HIGH || 1.3), s.z + Math.cos(a) * d], to: [s.x + Math.sin(s.yaw) * (+E.AHEAD || 0.15), s.y + (+E.LOOK || 0.9), s.z + Math.cos(s.yaw) * (+E.AHEAD || 0.15)], fov: +E.FOV || 45 };
    window.T = 0; const tap = +E.TAP || 0.85; let last = 0; const one = window.stepOn; let F = null;
    if (what === 'friend') { const f = play.spots.find(q => q.id === (E.SEAT2 || 'f1.1')).seat, w = PLAN.toWorld(f.x + 0.8, f.y, f.z, R.at), c = g.w.people.make('mate:film', { who: 'bo' }), up = play.update, V = {}; F = { P: { id: 'film', doing: { what: '' } }, o: { x: w.x, y: w.y, z: w.z, yaw: 0 } }; const p0 = { ground: { look: 'wood' }, vx: 0, vy: 0, vz: 0 };
      play.update = function (dt, n) { up.call(this, dt, n); const t = window.T; F.P.doing.what = t < 0.5 ? '' : t < 4 ? 'seat.' + f.id : t < (+E.BYE || 34) ? `seat.${f.id}.scampi.${Math.max(0, 9 - Math.floor(Math.max(0, t - 5) / 1.1))}` : 'seat.' + f.id + '.up'; if (t > (+E.BYE || 34) + 4) F.P.doing.what = ''; for (const k in V) delete V[k]; V.still = true; play.mates.mate(F, V, dt); const at = V.put || [w.x, w.y, w.z]; g.w.people.pose(c, p0, at[0], at[1], at[2], V.yaw || 0, dt, t, V); }; }
    window.stepOn = ms => { T += ms / 1000; if (T > 0.1 && !window.used) { window.used = 1; S.use(); } if (E.OFF && T > +E.OFF && !window.off) { window.off = 1; play.use(); } if (T - last > tap && (!E.TAPS || T < +E.TAPS)) { last = T; play.tap(); } one(ms); };
  }, { what, E });
  const id = E.WHO || 'g03'; if (!own) await p.evaluate(({ id, what, E }) => {
    dice(); const P = window.P = C.people.find(q => q.r.id === id && q.party), a = (+E.SIDE || 0.9) + P.yaw, d = +E.FAR || 1.5, x = P.x + Math.sin(P.yaw) * 0.25, z = P.z + Math.cos(P.yaw) * 0.25; window.EYE = { from: [x + Math.sin(a) * d, P.y + (+E.HIGH || 1.3), z + Math.cos(a) * d], to: [x, P.y + (+E.LOOK || 0.92), z], fov: +E.FOV || 45 };
    const far = PLAN.toWorld(-3, PLAN.FLOOR + 0.05, -1); __sky.set(far.x, far.y, far.z, 0); P.cool = 1e9; if (E.DISH) C.dishes.set(P.at.id, [E.DISH, 1]);
  }, { id, what, E }); if (!own) for (let i = 0; i < 90; i++) await p.evaluate(() => stepOn(1000 / 60));
  if (!own) await p.evaluate(({ what }) => { const N = C.now; const f = { sit: () => { N.sit(P); }, up: () => N.sit(P), pour: () => N.pour(P, P) }[what] || (() => (N[what].length && what === 'laugh' ? N.laugh(P.party) : N[what](P))); f(); }, { what });
  const skip = +E.SKIP || 0; for (let i = 0; i < skip * 60; i++) await p.evaluate(() => stepOn(1000 / 60));
  const files = []; for (let i = 0; i < n; i++) { const f = `${dir}/${String(i).padStart(3, '0')}.png`; await p.screenshot({ path: f }); files.push(f); await p.evaluate(k => { for (let i = 0; i < k; i++) stepOn(1000 / 60); }, Math.round(step * 60)); }
  execFileSync('python3', ['-c', `import sys\nfrom PIL import Image,ImageDraw\nl=[Image.open(f).convert('RGB') for f in sys.argv[3:]]\nw,h=l[0].size\nc=int(sys.argv[2]);r=-(-len(l)//c)\no=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(l):\n  ImageDraw.Draw(m).text((6,4),'%.2f s'%(i*${step}+${skip}),fill=(255,255,255))\n  o.paste(m,(i%c*w,i//c*h))\no.save(sys.argv[1],quality=86)`, out, String(E.COLS || 4), ...files]);
  console.log('strip', out, bad.length ? 'ERRORS ' + JSON.stringify(bad.slice(0, 4)) : 'no errors'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
