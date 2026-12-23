// ECHO ISLES: the trials, two in every zone. The rules are in rules/trials.js, the places in places/isles.js (C.trials), the shapes in
// trials_shapes.js. `push`: a paved board with rocks; you lean on one and it slides a square, until each lies on its ring. One button
// takes a step back, one puts everything back. `run`: a road of jumps past paper lanterns to a flag. The clock starts when you leave the
// start and only counts for yourself; a fall brings you back to the last lantern.
//   createTrials({ w, C, cam, me, p, X, W, fx, audio, ui, t, store, feel, show, hop, root }) -> {
//     near: { id, d, x, z, icon, label, name, sub, use } or null     what the one button can do here
//     on, steer(r)       a board has the screen: what the figure does, asked for once in every step of the rules (main.js)
//     now, last, start(id), races, run, on_(what, f)     for whoever runs along (friends.js): the run you are on, the last one you finished
//     update(dt, camera, night), stop(), dispose() }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { heading } from '../camera.js';
import { icon } from '../icons.js';
import { pushBoard, pushDone, pushStep } from './rules/trials.js';
import { boardShape, lanternShape, rockShape, TINT } from './trials_shapes.js';

const SEE = 70, NEAR = 42, BODY = 40, STEP = 1 / 60, WALK = 0.27, PUSH = 0.46, LEAN = 0.13, GATE = 2.5, DROP = 6.5, LOST = 26, WAY = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const { hypot, sin, cos, min, max, abs, atan2, PI } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = k => k * k * (3 - 2 * k), wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
export const clock = (s, zh = false) => { const n = Math.round(s * 10) / 10, m = Math.floor(n / 60), r = (n - m * 60).toFixed(1).replace('.', zh ? '.' : ','); return m ? `${m}:${r.padStart(4, '0')}` : r; };

export function createTrials({ w, C, cam, me, p, X = {}, fx, audio, ui, t, store, feel = null, show, hop = null, root = null }) {
  const group = new THREE.Group(), own = [], look = w.look, U = look.U, zh = t.lang === 'zh'; group.name = 'trials'; w.scene.add(group); const sound = () => audio;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), put = (x, y, z, yaw = 0, s = 1, rx = 0, rz = 0) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz)), S.set(s, s, s));
  const all = C.trials || [], boards = all.filter(q => q.kind === 'push'), runs = all.filter(q => q.kind === 'run'), mine = id => store.state.trials?.[id] || null, zone = q => t('area.' + q.area);
  let T = 0, near = null, closed = false;

  // ------------------------------------------------------------ the boards: how each lies now stays as long as the game is open
  const B = boards.map(q => { const b = pushBoard(q.rows); return { q, b, way: '', mesh: null, bodies: null, lit: 0, at: b.rocks.map(r => ({ x: r[0], y: r[1] })), won: false }; }), cell = (q, i, j) => ({ x: q.x + (i - (q.w - 1) / 2) * q.cell, z: q.z + (j - (q.h - 1) / 2) * q.cell });
  const most = B.reduce((n, o) => n + o.b.rocks.length, 0), rg = rockShape(), rm = look.toon({ vertexColors: true, kind: 'stone' }), bm = look.toon({ vertexColors: true, kind: 'stone' }), rocks = new THREE.InstancedMesh(rg, rm, max(1, most)); own.push(rg); rocks.count = 0; rocks.visible = false; rocks.frustumCulled = false; rocks.castShadow = rocks.receiveShadow = true; rocks.name = 'trial rocks'; rocks.setColorAt(0, new THREE.Color('#fff')); group.add(rocks); look.outline?.(rocks, 1);
  const tint = Object.fromEntries(Object.entries(TINT).map(([k, l]) => [k, new THREE.Color(l[5]).lerp(new THREE.Color('#ffffff'), 0.32)]));
  function paved(o) { if (o.mesh) return; const g = boardShape(o.q); own.push(g); o.mesh = new THREE.Mesh(g, bm); o.mesh.position.set(o.q.x, o.q.y, o.q.z); o.mesh.receiveShadow = true; o.mesh.name = o.q.id; group.add(o.mesh); }
  // the rocks are solid for who walks over the board; while you push them only the squares count
  function firm(o, yes) { if (!yes) { o.bodies?.forEach(s => s.away()); o.bodies = null; return; } if (o.bodies) return; o.bodies = o.b.rocks.map(([i, j]) => { const c = cell(o.q, i, j); return C.more({ kind: 'box', x: c.x, y: o.q.y + 1.12, z: c.z, hx: 0.64, hz: 0.64, h: 1.12, look: 'none' }); }); }

  // ------------------------------------------------------------ pushing
  const O = { x: 0, y: 0, z: 0, yaw: 0, pitch: 1.05, dist: 20, fov: 46, up: 0.3, look: 0, shift: 0 }, go = { x: 0, z: 0 }, dir = { x: 0, z: 0 }; let G = null;
  // the whole board in the picture, also in a narrow one: the long side goes up when the screen is taller than wide
  function frame(o) {
    const { q } = o, wide = typeof innerWidth === 'number' ? innerWidth / max(1, innerHeight) : 0.46, tall = wide < 1, turned = tall ? q.w > q.h : q.w < q.h, yaws = turned ? [PI / 2, -PI / 2] : [PI, 0], from = cam?.now?.yaw ?? cam?.yaw ?? 0; if (G.yaw == null || G.turned !== turned) { G.yaw = q.far ? yaws.sort((a, b) => sin(b) * (q.door.x - q.x) + cos(b) * (q.door.z - q.z) - sin(a) * (q.door.x - q.x) - cos(a) * (q.door.z - q.z))[0] : yaws.sort((a, b) => abs(wrap(a - from)) - abs(wrap(b - from)))[0]; G.turned = turned; }
    const e = tall ? 1.02 : 0.98, fov = tall ? 50 : 42, a = (turned ? q.hz : q.hx) + 0.35, b = (turned ? q.hx : q.hz) + 0.35, k = Math.tan(fov * PI / 360), lo = tall ? -0.6 : -0.86, hi = tall ? 0.74 : 0.86; let d = 8, mid = 0;
    for (; d < 60; d += 0.4) { let x = 0, y0 = 9, y1 = -9; for (const s of [-1, 1]) for (const h of [0, 1.3]) { const f = d + s * b * cos(e) - h * sin(e), y = (s * b * sin(e) + h * cos(e)) / (f * k); x = max(x, a / (f * k * wide)); y0 = min(y0, y); y1 = max(y1, y); } mid = (y0 + y1) / 2; if (x < 0.95 && y1 - y0 < hi - lo) break; }
    O.x = q.x; O.y = q.y; O.z = q.z; O.yaw = G.yaw; O.pitch = e; O.dist = d; O.fov = fov; O.up = 0; O.shift = ((lo + hi) / 2 - mid) / 2; // shift: a part of the height, up
  }
  const settled = o => { o.at.forEach((r, i) => { r.x = o.b.rocks[i][0]; r.y = o.b.rocks[i][1]; }); }, home = o => { const c = cell(o.q, o.b.x, o.b.y); return { x: c.x, y: o.q.y, z: c.z }; };
  function fresh(o) { o.b = pushBoard(o.q.rows); o.way = ''; o.won = false; }
  function back() { // one step back: the whole way again but for the last step
    const o = G?.o; if (!o || !o.way || G.done || G.move) return; const l = o.way.slice(0, -1); fresh(o); for (const s of l) pushStep(o.b, s); o.way = l; G.hold = 0; settled(o); place(home(o)); sound()?.play?.('fold', { vol: 0.5 }); bar();
  }
  function again() { const o = G?.o; if (!o || G.done || G.move) return; fresh(o); settled(o); place(home(o)); sound()?.play?.('fold'); fx?.burst?.('dust', p.x, p.y, p.z); bar(); }
  function place(c) { p.x = c.x; p.y = c.y; p.z = c.z; p.vx = p.vy = p.vz = 0; }
  const bar = () => { if (!G?.el) return; const none = !G.o.way.length; for (const k of ['back', 'again']) G.el.querySelector(`[data-tr=${k}]`)?.classList.toggle('is-dim', none); };

  function push(o) {
    return show(() => new Promise(done => {
      const { q } = o; if (o.won) { fresh(o); settled(o); } firm(o, false); near = null; const c = home(o);
      G = { o, T: 0, way: null, hold: 0, wait: 0, move: null, done: null, end: done, yaw: null, in: { x: p.x, y: p.y, z: p.z, k: 0, to: c, far: hypot(p.x - c.x, p.z - c.z) }, drag: null, want: null, once: null, el: null, off: null, leaned: 0 };
      frame(o); cam?.glide?.(0.7); G.off = ui.each?.(view); sheet(o); sound()?.play?.('pick');
    }), 600);
  }
  // your thumb anywhere on the picture: which way it goes is the way you walk, for as long as it stays there
  function sheet(o) {
    if (!ui.layer) return; const el = G.el = ui.layer('tr-push'); if (!el?.addEventListener) return; const first = !Object.keys(store.state.trials || {}).some(k => /^push/.test(k)) && !o.way;
    el.innerHTML = `<div class="tr-pad"></div><p class="tr-line">${t(first ? 'trial.how' : 'trial.push')}</p><div class="tr-bar">${[['back', 'back', 'trial.back'], ['again', 'again', 'trial.again'], ['stop', 'close', 'trial.stop']].map(([k, i, s]) => `<button type="button" class="sky-round" data-tr="${k}" aria-label="${t(s)}">${icon(i)}</button>`).join('')}</div>`;
    const pad = el.firstChild, g = G; let id = null, x0 = 0, y0 = 0; const end = e => { if (e.pointerId === id) { id = null; g.drag = null; } };
    pad.addEventListener('pointerdown', e => { if (id != null) return; e.preventDefault(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; g.drag = { x: 0, z: 0 }; try { pad.setPointerCapture(id); } catch { /* fine */ } });
    pad.addEventListener('pointermove', e => { if (e.pointerId !== id || !g.drag) return; const dx = e.clientX - x0, dy = e.clientY - y0, l = hypot(dx, dy); if (l < 12) { g.drag.x = g.drag.z = 0; return; } g.drag.x = dx / l; g.drag.z = dy / l; if (!g.drag.told) { g.drag.told = true; g.once = { x: dx / l, z: dy / l }; } if (l > 38) { x0 += dx * (1 - 38 / l); y0 += dy * (1 - 38 / l); } }); // the middle comes along, so turning back is quick
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    el.addEventListener('click', e => { const k = e.target.closest?.('[data-tr]')?.dataset.tr; if (k === 'back') back(); else if (k === 'again') again(); else if (k === 'stop') leave(); }); bar();
  }
  // which way the thumb means on the squares: the strongest side first, the other one when there is a wall
  function meant(r) {
    const s = G.drag && hypot(G.drag.x, G.drag.z) > 0.1 ? G.drag : hypot(r?.x || 0, r?.z || 0) > 0.35 ? r : G.once; if (!s) return null; heading(G.yaw, s.x, s.z, dir); const a = abs(dir.x) > abs(dir.z) ? (dir.x > 0 ? 'r' : 'l') : dir.z > 0 ? 'd' : 'u', b = abs(dir.x) > abs(dir.z) ? (dir.z > 0 ? 'd' : 'u') : dir.x > 0 ? 'r' : 'l';
    return { a, b: min(abs(dir.x), abs(dir.z)) > 0.42 ? b : null };
  }
  const could = (b, s) => pushStep({ ...b, rocks: b.rocks.map(r => [...r]) }, s);
  function steer(r) { // one step of the rules. The figure goes exactly along the squares; its speed is only told to the rules, for how it moves
    go.x = go.z = 0; X.push = 0; if (!G) return go; const { o } = G, { q, b } = o; G.T += STEP;
    if (G.in) { // a hop onto your square, over whatever lies there
      const i = G.in, dur = clamp(i.far / 9, 0.3, 0.7); i.k = min(1, i.k + STEP / dur); const k = i.k, y = i.y + (i.to.y - i.y) * k + 4 * k * (1 - k) * (0.6 + i.far * 0.12); p.x = i.x + (i.to.x - i.x) * k; p.z = i.z + (i.to.z - i.z) * k; p.y = y; p.vx = p.vz = 0; p.vy = k < 1 ? (0.5 - k) * 9 : 0; p.ground = null; if (k < 1) p.yaw = atan2(i.to.x - i.x, i.to.z - i.z); else { G.in = null; place(i.to); sound()?.play?.('fold', { vol: 0.3 }); } return go;
    }
    if (G.done) { const c = home(o); p.x = c.x; p.z = c.z; p.vx = p.vz = 0; return go; }
    if (G.move) {
      const m = G.move; m.k = min(1, m.k + STEP / m.dur); const [dx, dz] = WAY[m.way], a = cell(q, m.x, m.y), k = m.push ? ease(m.k) * 0.5 + m.k * 0.5 : m.k; p.x = a.x + dx * q.cell * k; p.z = a.z + dz * q.cell * k; p.yaw = atan2(dx, dz); const v = q.cell / m.dur; p.vx = dx * v; p.vz = dz * v; go.x = dx * v / 7; go.z = dz * v / 7;
      if (m.push) { X.push = 1; const s = o.at[m.i]; s.x = m.x + dx + dx * k; s.y = m.y + dz + dz * k; } if (m.k < 1) return go;
      G.move = null; G.wait = m.push ? 0 : LEAN; place(home(o)); if (m.push) { settled(o); const on = 'x*'.includes(q.rows[o.b.rocks[m.i][1]][o.b.rocks[m.i][0]]); sound()?.play?.('land_stone', { vol: 0.7 }); if (on) { sound()?.play?.('note', { n: 7 + o.b.rocks.filter(([x, y]) => 'x*'.includes(q.rows[y][x])).length * 2, on: 'bl', vol: 0.9 }); const c = cell(q, ...o.b.rocks[m.i]); fx?.burst?.('sparkle', c.x, q.y + 1.2, c.z); } if (pushDone(o.b)) { solved(); return go; } }
    }
    const s = meant(r); G.once = null; if (!s) { G.hold = G.wait = 0; G.way = null; return go; } let k = s.a, what = could(b, k); if (!what && s.b && could(b, s.b)) { k = s.b; what = could(b, k); } p.yaw = atan2(...WAY[k]); if (k !== G.way) { G.way = k; G.hold = G.wait = 0; } G.hold += STEP;
    if (!what) { const [dx, dz] = WAY[k]; if (b.rocks.some(c => c[0] === b.x + dx && c[1] === b.y + dz)) { X.push = 0.6; if (G.hold > 0.1 && T > G.leaned) { G.leaned = T + 1.2; sound()?.play?.('land_stone', { vol: 0.25, pitch: 0.7 }); } } place(home(o)); return go; } // it does not give way
    const rocky = what === 'push'; if (rocky && G.wait > 0) { G.wait -= STEP; X.push = 0.5; return go; } // you came walking: first a moment against it, so that nobody pushes by accident
    const i = rocky ? b.rocks.findIndex(c => c[0] === b.x + WAY[k][0] && c[1] === b.y + WAY[k][1]) : -1; G.move = { way: k, push: rocky, i, k: 0, dur: rocky ? PUSH : WALK, x: b.x, y: b.y }; pushStep(b, k); if (o.way.length < 1990) o.way += k; else { again(); return go; } if (o.way.length === 2) G.el?.querySelector?.('.tr-line')?.classList.add('is-off'); if (rocky) sound()?.play?.('brush', { vol: 0.6, pitch: 0.6 }); bar(); return go;
  }
  async function solved() {
    const g = G, { o } = g, { q } = o; g.done = true; o.won = true; X.push = 0; feel?.react?.('happy', 2.6); if (X) X.anim = 'cheer'; sound()?.play?.('finish'); for (const [i, j] of o.b.rocks) { const c = cell(q, i, j); fx?.burst?.('petals', c.x, q.y + 1.3, c.z); }
    let r = null, bad = false; const sent = store.do('trial', { id: q.id, steps: o.way }); sent.catch(() => {}); try { r = await Promise.race([sent, new Promise(ok => setTimeout(ok, 2500))]); } catch (e) { bad = e?.code !== 'network'; }
    if (closed || G !== g) return; setTimeout(() => { if (closed) return; if (G === g) leave(); setTimeout(() => { if (!closed) ui.say(bad ? t('say.later') : got(r) || t('trial.solved'), { icon: bad ? '' : 'crystal', ms: 4600 }); }, 300); }, 900); // no film: a moment to see it, and you walk on
  }
  function got(r) { const s = r?.got?.stones; return s ? t('trial.got', { s: Object.entries(s).map(([k, n]) => `${n} ${t('stone.' + k)}`).join(zh ? '、' : ', ') }) : ''; }
  function leave() { const g = G; if (!g) return; G = null; X.push = 0; if (X.anim === 'cheer') X.anim = null; g.off?.(); g.el?.remove?.(); settled(g.o); if (g.in || g.move) place(home(g.o)); p.ground = null; firm(g.o, true); g.end(); }
  function view(dt) { if (!G) return; frame(G.o); cam?.orbit?.(O, dt, 3); }

  // ------------------------------------------------------------ running
  let R = null, last = null, calm = 0; const hear = { go: new Set(), flag: new Set(), stop: new Set() }, tell = (k, o) => { for (const f of hear[k]) try { f(o); } catch (e) { console.error(e); } };
  const lg = lanternShape(), lm = look.toon({ vertexColors: true, kind: 'cloth', glow: 0.55 }), lamps = new THREE.InstancedMesh(lg, lm, 24); own.push(lg); lamps.count = 0; lamps.visible = false; lamps.frustumCulled = false; lamps.name = 'trial lanterns'; lamps.setColorAt(0, new THREE.Color('#fff')); group.add(lamps); look.outline?.(lamps, 0.8);
  const LIT = new THREE.Color('#ffc861'), DARK = new THREE.Color('#e9ded0'), NEXT = new THREE.Color('#ff8f6b'), here = q => hypot(p.x - q.start.x, p.z - q.start.z);
  function begin(q) {
    if (R) end(); near = null; R = { q, id: q.id, t: 0, gate: 0, going: false, el: null, shown: '', back: null, fell: 0 }; p.fallsHere = 0; sound()?.play?.('gong', { vol: 0.7 }); feel?.react?.('smile', 1); strip(); tell('go', { id: q.id }); return true;
  }
  function start(id) { // from beside a friend: when it is near you ride there on a cloud, else it cannot
    const q = runs.find(e => e.id === id); if (!q || G || R?.id === id) return false; const d = here(q); if (d < q.start.r + 0.6) return begin(q); if (d > 70 || !hop) return false;
    Promise.resolve(hop({ x: q.start.x, y: q.start.y, z: q.start.z, yaw: q.start.yaw })).then(() => { if (!closed && here(q) < q.start.r + 1) begin(q); }); return true;
  }
  function strip() {
    if (!ui.layer) return; const el = R.el = ui.layer('tr-run'); if (!el?.addEventListener) return; el.innerHTML = `<div class="tr-time">${icon('flag')}<b></b><i></i><button type="button" class="tr-x" aria-label="${t('trial.stop')}">${icon('close')}</button></div>`; el.addEventListener('click', e => { if (e.target.closest?.('.tr-x')) { end(true); ui.say(t('trial.stopped'), { ms: 1800 }); } });
    R.b = el.querySelector('b'); R.i = el.querySelector('i');
  }
  function end(quiet) { const r = R; if (!r) return; R = null; r.el?.remove?.(); calm = 1.2; tell('stop', { id: r.id }); if (quiet) sound()?.play?.('fold', { vol: 0.5 }); }
  const target = r => r.q.gates[r.gate] || r.q.flag, turnTo = q => { const a = atan2(q.x - p.x, q.z - p.z); p.yaw = a; if (cam) { cam.yaw = a; } };
  function running(dt) {
    const r = R, q = r.q, busy = !!root?.classList?.contains('is-quiet'); if (busy) return end(); // something else got the screen
    if (r.back) { if (!(p.dead > 0)) { turnTo(target(r)); r.back = null; } } if (!r.going) { if (here(q) > q.start.r + 0.15 || p.y > q.start.y + 2.4) { r.going = true; sound()?.play?.('note', { n: 9, on: 'bl', vol: 0.7 }); } else return void write(r); } r.t += dt;
    const g = q.gates[r.gate], d = hypot(me.x - target(r).x, me.z - target(r).z), dy = me.y - target(r).y;
    if (g) { if (d < GATE && dy > -1.2 && dy < 4) { r.gate++; p.fallsHere = 0; sound()?.play?.('note', { n: 7 + r.gate * 2, on: 'bl', vol: 0.9 }); fx?.burst?.('sparkle', g.x, g.y + 2.3, g.z); } }
    else if (d < q.flag.r + 0.3 && abs(dy) < 1.2 && p.ground) return flag(r);
    const low = min(target(r).y, (q.gates[r.gate - 1] || q.start).y) - DROP; if (!r.back && !(p.dead > 0) && p.y < low) { const b = q.gates[r.gate - 1] || q.start; p.last = { x: b.x, y: b.y, z: b.z }; p.fallsHere = 0; p.dead = 0.3; r.back = b; r.fell++; }
    let far = 1e9; for (const e of [q.start, ...q.pts, q.flag]) far = min(far, hypot(me.x - e.x, me.z - e.z)); if (far > LOST) { end(); return; } write(r);
  }
  function write(r) { if (!r.b) return; const s = clock(r.t, zh), k = `${s} ${r.gate}`; if (k === r.shown) return; r.shown = k; r.b.textContent = s; r.i.textContent = `${r.gate}/${r.q.gates.length}`; }
  async function flag(r) {
    const q = r.q, s = Math.round(r.t * 1000) / 1000, was = mine(q.id)?.best; end(); calm = 2.5; last = { id: q.id, s }; tell('flag', { id: q.id, s }); feel?.react?.('happy', 2.6); sound()?.play?.('finish'); fx?.burst?.('petals', q.flag.x, q.flag.y + 1.6, q.flag.z); fx?.burst?.('sparkle', me.x, me.y + 1.4, me.z);
    if (X && !X.anim && hypot(p.vx, p.vz) < 9) { X.anim = 'cheer'; setTimeout(() => { if (X.anim === 'cheer') X.anim = null; }, 1500); }
    const sent = store.do('trial', { id: q.id, ms: max(q.least * 1000, Math.round(s * 1000)) }); sent.catch(() => {}); let a = null; try { a = await Promise.race([sent, new Promise(ok => setTimeout(ok, 1500))]); } catch { /* the time is yours all the same */ } if (closed) return;
    const better = was != null && s * 1000 < was; ui.say(t(was == null ? 'trial.time' : better ? 'trial.best' : 'trial.time2', { s: clock(s, zh), b: clock((was ?? 0) / 1000, zh) }), { icon: 'flag', ms: 4200 }); const g = got(a); if (g) setTimeout(() => { if (!closed) ui.say(g, { icon: 'crystal', ms: 3800 }); }, 4400);
  }

  // ------------------------------------------------------------ soft light: on a ring with its rock, under the next lantern, on the flag
  const N = 48, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), gg = new THREE.BufferGeometry(), px = { value: 500 }, size = new THREE.Vector2(); own.push(gg); let nd = 0; for (const [k, a, n] of [['position', pos, 3], ['col', col, 3], ['siz', siz, 1]]) gg.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { px, fogNear: U.fogNear, fogFar: U.fogFar },
    vertexShader: 'attribute vec3 col; attribute float siz; uniform float px, fogNear, fogFar; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); c = col * (1.0 - 0.7 * smoothstep(fogNear, fogFar, -m.z)) * smoothstep(0.4, 1.8, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = siz * px / max(0.5, -m.z); }',
    fragmentShader: 'varying vec3 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(min(c * (pow(1.0 - r, 2.2) * 0.55 + pow(max(0.0, 1.0 - r * 2.6), 2.0)), vec3(0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  own.push(halo); const dots = new THREE.Points(gg, halo); dots.frustumCulled = false; dots.renderOrder = 6; dots.name = 'trials light'; dots.visible = false; group.add(dots); const dot = (x, y, z, c, a, s) => { if (nd >= N || a < 0.01) return; pos[nd * 3] = x; pos[nd * 3 + 1] = y; pos[nd * 3 + 2] = z; col[nd * 3] = c.r * a; col[nd * 3 + 1] = c.g * a; col[nd * 3 + 2] = c.b * a; siz[nd++] = s; }, WARM = new THREE.Color('#ffd98a');

  // ------------------------------------------------------------ every picture
  function update(dt, camera, night = 0) {
    T += dt; near = null; nd = 0; calm -= dt; if (w.renderer?.getDrawingBufferSize) px.value = w.renderer.getDrawingBufferSize(size).y; const glow = 0.6 + 0.4 * night, walk = !!p.ground && !G && !R && calm < 0;
    let n = 0, close = 99, made = false; for (const o of B) {
      const { q } = o, d = hypot(me.x - q.x, me.z - q.z), vis = d < SEE; if (vis && !o.mesh && !made) { made = true; paved(o); } if (o.mesh) o.mesh.visible = vis; if (G?.o !== o) { if (d < BODY) firm(o, true); else if (d > BODY + 8) firm(o, false); } if (!vis || d > NEAR) continue; if (d < close) close = d; const grow = clamp((NEAR - d) / 5); // far away only the floor
      const right = o.b.rocks.map(([i, j]) => 'x*'.includes(q.rows[j][i])); o.at.forEach((r, i) => { const c = cell(q, r.x, r.y), a = i * 2.1 + q.w; rocks.setMatrixAt(n, put(c.x, q.y, c.z, a, grow)); rocks.setColorAt(n++, tint[q.area]); if (right[i] && r.x === o.b.rocks[i][0] && r.y === o.b.rocks[i][1]) { dot(c.x, q.y + 1.3, c.z, WARM, (0.5 + 0.12 * sin(T * 2 + i)) * glow, 1.9); dot(c.x, q.y + 0.3, c.z, WARM, 0.35 * glow, 2.6); } });
      const ex = max(0, abs(me.x - q.x) - q.hx), ez = max(0, abs(me.z - q.z) - q.hz), e = hypot(ex, ez); if (walk && e < 1.4 && abs(me.y - q.y) < 1.8) { const c = mine(q.id); offer({ id: q.id, d: 0.4 + e * 0.6, x: q.x, z: q.z, icon: 'hand', label: t('trial.push'), name: zone(q), sub: c ? t('trial.done') : '', use: () => push(o) }); }
    } rocks.count = n; rocks.visible = n > 0; rocks.castShadow = close < 24; if (n) { rocks.instanceMatrix.needsUpdate = true; rocks.instanceColor.needsUpdate = true; }
    if (R) running(dt); n = 0; for (const q of runs) {
      const d = here(q), r = R?.q === q ? R : null; if (d > NEAR && !r) continue; const grow = r ? 1 : clamp((NEAR - d) / 5); q.gates.forEach((g, i) => { const lit = r && i < r.gate, next = r && i === r.gate; if (n >= 24) return; const y = g.y + 2.45 + sin(T * 1.3 + i * 1.7) * 0.1; lamps.setMatrixAt(n, put(g.x, y, g.z, T * 0.3 + i, (next ? 1.12 + 0.08 * sin(T * 5) : 0.95) * grow, 0, sin(T * 1.1 + i) * 0.06)); lamps.setColorAt(n++, lit ? LIT : next ? NEXT : DARK); if (lit || next || night > 0.3) dot(g.x, y, g.z, next ? NEXT : WARM, (next ? 0.75 : lit ? 0.5 : 0.25) * glow, next ? 3.4 : 2.2); if (next) dot(g.x, g.y + 0.25, g.z, WARM, 0.5 * glow, 2.6); });
      if (r && r.gate === q.gates.length) { dot(q.flag.x, q.flag.y + 2.4, q.flag.z, WARM, (0.7 + 0.2 * sin(T * 4)) * glow, 4); dot(q.flag.x, q.flag.y + 0.3, q.flag.z, WARM, 0.55 * glow, 3); }
      if (walk && d < q.start.r && abs(me.y - q.start.y) < 1.2) { const c = mine(q.id); offer({ id: q.id, d: 0.5 + d * 0.2, x: q.pts[0].x, z: q.pts[0].z, icon: 'flag', label: t('trial.run'), name: zone(q), sub: c?.best ? t('trial.mine', { s: clock(c.best / 1000, zh) }) : '', use: () => begin(q) }); }
    } lamps.count = n; lamps.visible = n > 0; if (n) { lamps.instanceMatrix.needsUpdate = true; lamps.instanceColor.needsUpdate = true; }
    dots.visible = nd > 0; if (nd) { gg.setDrawRange(0, nd); for (const k of ['position', 'col', 'siz']) gg.attributes[k].needsUpdate = true; }
  }
  const offer = o => { if (!near || o.d < near.d) near = o; };
  const NOW = { id: '', x: 0, y: 0, z: 0, t: 0 };
  return {
    get near() { return near; }, get on() { return !!G; }, steer, update, boards: B, runs, start, push: id => { const o = B.find(e => e.q.id === id); return o && !G ? push(o) : null; }, back, again, leave,
    get now() { return R ? Object.assign(NOW, { id: R.id, x: me.x, y: me.y, z: me.z, t: R.t }) : null; }, get last() { return last; }, get run() { return R ? { id: R.id, t: R.t, gate: R.gate } : null; }, races: runs.map(q => ({ id: q.id, area: q.area, start: q.start, flag: q.flag })),
    hear(k, f) { hear[k]?.add(f); return () => hear[k]?.delete(f); }, get count() { return { n: all.filter(q => mine(q.id)).length, of: all.length }; },
    sights(l) { for (const o of B) if (!G && hypot(me.x - o.q.x, me.z - o.q.z) < 14) o.at.forEach((r, i) => { const c = cell(o.q, r.x, r.y); l.push({ k: o.q.id + i, x: c.x, y: o.q.y + 0.9, z: c.z, d: 0 }); }); }, // what your eyes go to (feel.js)
    stop() { if (G) leave(); end(); },
    dispose() { closed = true; if (G) { G.off?.(); G.el?.remove?.(); G = null; } R?.el?.remove?.(); R = null; for (const o of B) firm(o, false); group.removeFromParent(); for (const g of own) g.dispose(); rocks.dispose(); lamps.dispose(); },
  };
}
