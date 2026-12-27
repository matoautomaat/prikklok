// How it looks when you ride: a chosen hero on a chosen animal in the real page (tier low, 844 x 390), on a clock of its own, so every picture is of one exact moment.
//   NODE_PATH=$(npm root -g) node tests/sky/tools/ride-look.cjs <start of the output files> <hero> <clothes> <animal> [animal ...]
//   hero: lan bo xin asami masker · clothes: plain | full (helmet, harness, cloak, shield, staff) | robe (staff and cloak) · animal: a species, or `all` for every one that can carry you
//   ROOT=<another checkout>   LAND=castle AT=x,y,z,yaw another place   TIER=low
// Writes <start>_<animal>_<hero>_<clothes>.jpg: a row for every moment (getting on, stand, first steps, run, turn begins, turn, sprint, jump, glide, land), and in it: side, front, behind, and what YOU see.
// And .json with what was measured, in centimetres. What the numbers cannot say is in the picture: look at it.
//   in      parts of you that are inside the skin of the animal        through  points of the animal that are inside your trunk or head (tail, mane, horns)
//   seat    from your seat down to its skin: + you float, - you sink    feet     its lowest point above the ground: + it floats, - it sinks
//           9 cm is taken for the thickness of your seat, so compare with `stand`. Where a mane or a tree stands over your seat (snippo) it finds that first: then it says nothing
//   jerk    how suddenly you / the animal change speed up and down and sideways between two pictures, against what the runner itself does (99 of 100 pictures are under it)
//   hides   of 6 points on your way (4 to 24 m ahead), how many the animal covers   fills  how much of the picture it takes
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , out, hero, clothes, ...asked] = process.argv, R = path.resolve(process.env.ROOT || path.join(__dirname, '../../..')), TIER = process.env.TIER || 'low', LAND = process.env.LAND || 'castle', AT = (process.env.AT || '-6,0.2,-8,1.571').split(',').map(Number);
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml' };
const GEAR = { plain: {}, robe: { weapon: 'staff2', cloak: 'cloak3' }, full: { weapon: 'staff2', offhand: 'offhand2', helmet: 'helmet3', chest: 'chest3', gloves: 'gloves3', boots: 'boots3', cloak: 'cloak3' } };

// ---- in the page
function clock() { // time only goes on when we say so
  const pn = performance.now.bind(performance), dn = Date.now.bind(Date), raf = window.requestAnimationFrame.bind(window); let on = false, t = 0, d = 0, q = [], id = 1e6;
  performance.now = () => (on ? t : pn()); Date.now = () => (on ? Math.floor(d) : dn());
  window.requestAnimationFrame = f => { if (!on) return raf(ms => (on ? q.push([0, f]) : f(ms))); q.push([++id, f]); return id; }; const caf = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { q = q.filter(o => o[0] !== i); caf(i); };
  window.__hold = () => { t = pn(); d = dn(); on = true; }; window.__next = ms => { t += ms; d += ms; const l = q; q = []; for (const [, f] of l) f(t); };
}
async function setup({ COLS, W, H, rows }) {
  const g = __sky, w = g.w, cam = w.camera, V = cam.position.constructor, M4 = cam.matrixWorld.constructor, real = w.render.bind(w), sheet = document.createElement('canvas'), cx = sheet.getContext('2d'), v = new V(), o = new V(), m = new M4(); sheet.width = COLS * W; sheet.height = rows * (H + 22) + 26; cx.fillStyle = '#14202a'; cx.fillRect(0, 0, sheet.width, sheet.height); cx.font = '15px sans-serif';
  let draw = false; w.render = dt => { if (draw) real(dt); }; const { floorAt } = await import('/sky/sim.js');
  const key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })), S = window.__S = { keys: new Set(), rec: [], row: 0 };
  const rig = () => { const B = g.parts.ride.back, c = g.parts.ride.sit.now; if (B && c) { c.root.updateWorldMatrix(true, true); B.root.updateWorldMatrix(true, true); } return { B, c }; }, /* no picture is drawn in between: then nobody else puts the bones in the world */ at = (b, a = new V()) => a.setFromMatrixPosition(b.matrixWorld);
  function skin(B) { // where every point of its skin is now, without the outline
    const f = B.body.form.geometry, n = f.attributes.position.count / 2, P = f.attributes.position, J = f.attributes.skinIndex, Wt = f.attributes.skinWeight, F = B.body.frame.boneMatrices, out = new Float32Array(n * 3); B.body.mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < n; i++) { v.set(0, 0, 0); let s = 0; for (let k = 0; k < 4; k++) { const a = Wt.getComponent(i, k); if (a) { s += a; v.addScaledVector(o.fromBufferAttribute(P, i).applyMatrix4(m.fromArray(F, J.getComponent(i, k) * 16)), a); } } if (s) v.multiplyScalar(1 / s); v.applyMatrix4(B.body.mesh.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    const idx = f.index.array, tri = []; for (let i = 0; i < idx.length; i += 3) if (idx[i] < n && idx[i + 1] < n && idx[i + 2] < n) tri.push(idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3); return { p: out, tri };
  }
  function hits(S, e, d, far = 1e9) { const l = [], p = S.p, T = S.tri; for (let i = 0; i < T.length; i += 3) { // every distance at which this line goes through its skin
      const a = T[i], b = T[i + 1], c = T[i + 2], ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], px = d.y * bz - d.z * by, py = d.z * bx - d.x * bz, pz = d.x * by - d.y * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-10) continue;
      const tx = e.x - p[a], ty = e.y - p[a + 1], tz = e.z - p[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, w = (d.x * qx + d.y * qy + d.z * qz) / det; if (w < 0 || u + w > 1) continue; const k = (bx * qx + by * qy + bz * qz) / det; if (k > 1e-4 && k < far) l.push(k); } return l; }
  const DIRS = [[1, .013, .021], [-1, .017, .011], [.02, 1, .014], [.011, .02, 1], [.017, .013, -1]].map(q => new V(...q).normalize()), lost = (S, q) => DIRS.filter(d => hits(S, q, d).length % 2).length >= 4;
  const LIMBS = ['chest', 'neck', 'head', 'shin_l', 'shin_r', 'foot_l', 'foot_r', 'forearm_l', 'forearm_r', 'hand_l', 'hand_r'];
  function measure() {
    const { B, c } = rig(); if (!B || !c) return null; const K = c.bones, S = skin(B), y0 = floorAt(g.C, g.at.x, g.at.z, g.at.y + 0.4), hip = at(K.hips), O = { in: LIMBS.filter(k => K[k] && lost(S, at(K[k]))), through: 0 };
    const chest = at(K.chest), head = at(K.head), top = head.clone().add(head.clone().sub(at(K.neck)).normalize().multiplyScalar(0.2)), low = hip.clone().lerp(chest, 0.45); let least = 1e9; const L = [[low, chest, 0.095], [chest, head, 0.05], [head, top, 0.095]], d = new V(), q = new V();
    for (let i = 0; i < S.p.length; i += 3) { if (S.p[i + 1] < y0 + 0.4) { const f = floorAt(g.C, S.p[i], S.p[i + 2], y0 + 0.5); if (Math.abs(f - y0) < 0.6) least = Math.min(least, S.p[i + 1] - f); } /* the ground under that point: on a slope the middle says nothing */ q.set(S.p[i], S.p[i + 1], S.p[i + 2]); if (q.distanceTo(chest) > 0.6) continue; if (L.some(([a, b, r]) => { d.subVectors(b, a); const u = Math.max(0, Math.min(1, q.clone().sub(a).dot(d) / d.lengthSq())); return q.distanceTo(a.clone().addScaledVector(d, u)) < r; })) O.through++; }
    const down = new V(0, -1, 0), from = hip.clone(); from.y += 0.5; const l = hits(S, from, down, 1.4).sort((a, b) => a - b); O.seat = l.length ? +((l[0] - 0.5 - 0.09) * 100).toFixed(1) : null; O.feet = least > 1e8 ? +((low.y - y0) * 100).toFixed(1) : +(least * 100).toFixed(1); return O;
  }
  function yours() { // from the camera you really have
    const { B } = rig(); if (!B) return {}; const S = skin(B), E = cam.position; let x0 = 1, x1 = -1, y0 = 1, y1 = -1; cam.updateMatrixWorld(); for (let i = 0; i < S.p.length; i += 9) { v.set(S.p[i], S.p[i + 1], S.p[i + 2]).project(cam); if (v.z > 1) continue; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    const cl = a => Math.max(-1, Math.min(1, a)); let n = 0; for (const f of [4, 8, 12, 16, 20, 24]) { const a = g.at.yaw, q = new V(g.at.x + Math.sin(a) * f, 0, g.at.z + Math.cos(a) * f); q.y = floorAt(g.C, q.x, q.z, g.at.y + 1.5); if (!(q.y > -50)) q.y = g.at.y; const d = q.clone().sub(E), far = d.length(); if (hits(S, E, d.normalize(), far - 0.1).length) n++; } return { hides: n, fills: Math.max(0, Math.round((cl(x1) - cl(x0)) * (cl(y1) - cl(y0)) * 25)) };
  }
  const E0 = new V(), Q0 = cam.quaternion.clone(); function shot(name) { // the same moment from four sides
    const { B, c } = rig(), Y = S.row++ * (H + 22) + 26, F0 = cam.fov, M = measure(), U = yours(); E0.copy(cam.position); Q0.copy(cam.quaternion); draw = true; const yaw = B ? B.root.rotation.y : g.at.yaw, tall = B?.tall ?? 1, hy = c ? at(c.bones.head).y : g.at.y + 1.6, mid = new V(g.at.x, (g.at.y + hy) / 2 + 0.1, g.at.z), D = Math.max(3.1, (hy - g.at.y + 0.9) * 1.55 + (tall - 1) * 0.4);
    const views = [['side', yaw + Math.PI / 2, 0.12], ['front', yaw + 0.12, 0.14], ['behind', yaw + Math.PI - 0.12, 0.3], ['you', null]]; views.forEach(([n, a, h], i) => { if (a === null) { cam.position.copy(E0); cam.quaternion.copy(Q0); cam.fov = F0; } else { cam.position.set(mid.x + Math.sin(a) * D, mid.y + h * D, mid.z + Math.cos(a) * D); cam.lookAt(mid); cam.fov = 44; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); real(0.001); const e = w.renderer.domElement; cx.drawImage(e, 0, 0, e.width, e.height, i * W, Y, W, H); });
    draw = false; cam.position.copy(E0); cam.quaternion.copy(Q0); cam.fov = F0; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const bad = M && (M.in.length || M.through > 2 || Math.abs(M.seat ?? 9) > 6); cx.fillStyle = bad ? '#ffb28a' : '#dfe9ea'; cx.fillText(`${name}   v ${Math.hypot(g.p.vx, g.p.vz).toFixed(1)}  ${M ? `in: ${M.in.join(' ') || '-'}   through: ${M.through}   seat ${M.seat}   feet ${M.feet}   hides ${U.hides}/6   fills ${U.fills}%` : 'NOT RIDING'}`, 6, Y + H + 16); return { name, v: +Math.hypot(g.p.vx, g.p.vz).toFixed(1), ...M, ...U };
  }
  function go(n, keys = [], phase = '', deep = 0) { // n pictures of 1/60 s
    for (const k of S.keys) if (!keys.includes(k)) { key(k, false); S.keys.delete(k); } for (const k of keys) if (!S.keys.has(k)) { key(k, true); S.keys.add(k); } const out = { in: {}, through: 0, seat: [], feet: [], n: 0 };
    for (let i = 0; i < n; i++) { __next(1000 / 60); const { B, c } = rig(); if (!B || !c) continue; const h = at(c.bones.hips), r = B.root.position; S.rec.push([phase, h.x, h.y, h.z, r.x, r.y, r.z, g.at.x, g.at.y, g.at.z, g.p.ground ? 1 : 0]); if (deep && i % deep === 0) { const M = measure(); out.n++; for (const k of M.in) out.in[k] = (out.in[k] || 0) + 1; out.through = Math.max(out.through, M.through); if (M.seat !== null) out.seat.push(M.seat); out.feet.push(M.feet); } }
    return out;
  }
  Object.assign(S, { shot, go, title: s => { cx.fillStyle = '#ffd98a'; cx.fillText(s, 6, 18); }, sheet: () => sheet.toDataURL('image/jpeg', 0.86) });
}
// what changed suddenly: the difference of two steps after each other, in cm, of you and of the animal, less what the runner itself did
function jerks(rec) { const by = {}; for (let i = 2; i < rec.length; i++) { const [a, b, c] = [rec[i - 2], rec[i - 1], rec[i]]; if (a[0] !== c[0]) continue; const f = k => Math.hypot(...[0, 1, 2].map(j => (c[k + j] - 2 * b[k + j] + a[k + j]) - (c[7 + j] - 2 * b[7 + j] + a[7 + j]))) * 100; const o = by[c[0]] ||= { you: [], animal: [] }; o.you.push(f(1)); o.animal.push(f(4)); } for (const k in by) for (const q of ['you', 'animal']) { const l = by[k][q].sort((x, y) => x - y); by[k][q] = +l[Math.floor(l.length * 0.99)].toFixed(1); } return by; }

(async () => {
  if (!out || !asked.length || !GEAR[clothes]) { console.log('see the first lines of this file'); process.exit(1); }
  const I = f => import(R + '/web/sky/' + f), { RIDES } = await I('echo/rules/grow.js'), kinds = asked[0] === 'all' ? Object.keys(RIDES) : asked, { createCore } = await I('echo/rules/core.js'), { memoryDb } = await I('echo/rules/memory.js'), { serverEngine } = await I('combat/profile_server.js');
  const db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); await core.run({ staff: 'v', action: 'start', args: { species: 'porsela', rid: 'setup-start-1' }, now: Date.now(), roll: .1 }); await core.run({ staff: 'v', action: 'hero', args: { enter: true, rid: 'setup-hero-1' }, now: Date.now(), roll: .1 });
  const world = k => { const D = db.dump(), P = D.players.v, c = D.creatures.c1; Object.assign(c, { species: k, stage: 1, level: 40, hearts: 5 }); P.owned = { wear: [], people: ['xin', 'asami', 'masker'] }; Object.assign(P.hero, { level: 40, gear: { ...P.hero.gear, ...GEAR[clothes] } }); const own = Object.values(P.hero.gear); P.hero.bag = [...new Set([...P.hero.bag, ...own])]; P.hero.found = [...new Set([...P.hero.found, ...own])]; return JSON.stringify(D); };
  const s = http.createServer((q, a) => { try { const f = path.join(R, 'web', decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(path.join(R, 'web'))) throw 0; const b = fs.readFileSync(f); a.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); a.end(b); } catch { a.statusCode = 404; a.end(); } }).listen(0, '127.0.0.1'); await new Promise(r => s.once('listening', r)); const P = s.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const k of kinds) {
    const t0 = Date.now(), c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
    try {
      await p.addInitScript(clock); await p.addInitScript(w => { try { localStorage.setItem('echo.world.v', w); } catch { /* */ } }, world(k));
      await p.goto(`http://127.0.0.1:${P}/sky/play.html?place=${LAND}&tier=${TIER}&me=v&hour=.4&weather=clear&lang=en&who=${hero}`); await p.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.ride && __sky.parts.pack?.at?.('c1')?.body, null, { polling: 200 });
      await p.evaluate(a => __sky.set(...a), AT); await p.waitForTimeout(2500);
      await p.waitForFunction(() => { const g = __sky, B = g.parts.pack.at('c1'); return B?.body && B.body.mesh.layers.mask && !g.w.look.isWaiting(B.root) && g.w.look.waiting === 0 && (window.__calm = (window.__calm || 0) + 1) > 4; }, null, { polling: 200 }); // what is new stays unseen until its paint is ready (look.js): the armour and the animal must be there before the clock stops
      const rows = 10; await p.evaluate(setup, { COLS: 4, W: 422, H: 195, rows }); await p.evaluate(() => { const g = __sky; g.cam.yaw = g.p.yaw; __hold(); }); await p.waitForTimeout(400); await p.evaluate(() => __S.go(20));
      const on = await p.evaluate(() => { const r = __sky.parts.ride; r.start(); __S.go(20, [], 'on'); const q = [__S.shot('getting on')]; __S.go(70, [], 'stand', 6); return [r.on, q]; }); if (!on[0]) throw new Error('it does not carry you'); if (!await p.evaluate(() => __sky.parts.ride.back.body.mesh.layers.mask)) throw new Error('the animal is not drawn yet: these pictures would say nothing');
      const res = await p.evaluate(at => { const S = __S, g = __sky, L = S.first = [], D = {}, back = () => { S.go(1, [], '-'); g.set(...at); g.cam.yaw = at[3]; S.go(50, [], '-'); }, W = ['KeyW'];
        D.stand = S.go(30, [], 'stand', 5); L.push(S.shot('stand')); S.go(10, W, 'start'); L.push(S.shot('first steps')); D.run = S.go(80, W, 'run', 5); L.push(S.shot('run')); D['turn in'] = S.go(9, ['KeyW', 'KeyA'], 'turn in', 3); L.push(S.shot('turn begins')); D.turn = S.go(30, ['KeyW', 'KeyA'], 'turn', 5); L.push(S.shot('turn')); back();
        S.go(50, W, 'run'); g.parts.ride.sprint(); D.sprint = S.go(60, W, 'sprint', 5); L.push(S.shot('sprint')); back();
        S.go(50, W, 'run'); S.go(14, ['KeyW', 'Space'], 'jump', 4); L.push(S.shot('jump')); D.jump = S.go(6, W, 'jump', 3); let n = 0; while (!g.p.ground && n++ < 120) S.go(1, W, 'jump'); D.land = S.go(3, W, 'land', 1); L.push(S.shot('land')); S.go(25, W, 'land'); back();
        S.go(50, W, 'run'); S.go(16, ['KeyW', 'Space'], 'glide'); S.go(3, W, 'glide'); D.glide = S.go(38, ['KeyW', 'Space'], 'glide', 5); L.push(S.shot('glide' + (g.p.glide ? '' : ' (it did not glide)'))); S.go(1, [], '-');
        const sum = o => { const mid = l => l.length ? l.slice().sort((a, b) => a - b)[l.length >> 1] : null; return { in: Object.fromEntries(Object.entries(o.in).map(([a, b]) => [a, `${b}/${o.n}`])), through: o.through, seat: [Math.min(...o.seat), mid(o.seat), Math.max(...o.seat)], feet: [Math.min(...o.feet), mid(o.feet), Math.max(...o.feet)] }; }; for (const q in D) D[q] = sum(D[q]); return { shots: L, during: D, rec: S.rec.filter(r => r[0] !== '-') }; }, AT);
      const jerk = jerks(res.rec), name = `${out}_${k}_${hero}_${clothes}`, sec = Math.round((Date.now() - t0) / 1000); const uri = await p.evaluate(s => { __S.title(s); return __S.sheet(); }, `${k} · ${hero} · ${clothes} · ${LAND} · ${TIER}        side / front / behind / what you see`); fs.writeFileSync(name + '.jpg', Buffer.from(uri.split(',')[1], 'base64')); fs.writeFileSync(name + '.json', JSON.stringify({ animal: k, hero, clothes, shots: [...on[1], ...res.shots], during: res.during, jerk, errs }, null, 1));
      console.log(`${k} (${hero}, ${clothes}) ${sec} s`); for (const q in res.during) { const d = res.during[q], j = jerk[q]; console.log('  ', q.padEnd(7), 'in', JSON.stringify(d.in), ' through', d.through, ' seat', d.seat.join(' / '), ' feet', d.feet.join(' / '), j ? ` jerk you ${j.you} animal ${j.animal}` : ''); } console.log('   hides', res.shots.map(q => q.hides).join(' '), ' fills', res.shots.map(q => q.fills).join(' '), errs.length ? errs : '');
    } catch (e) { bad = 1; console.log(k, 'FAILED', e.message.slice(0, 400), errs.slice(0, 3)); }
    await c.close();
  }
  await b.close(); s.close(); process.exit(bad);
})();
