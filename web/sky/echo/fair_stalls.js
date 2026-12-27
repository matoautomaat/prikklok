// WOLKENTUIN, the fair: the stalls. Each is one thumb: tap (the jump button, or anywhere on the picture) at the right moment. Nobody can lose: what goes
// beside just does not count, after a while it goes by itself, and there is always something to carry home. What you win is only for the looks.
//   const L = createStalls(X, env)     L.near(me), L.busy, L.out, L.hands(r), L.update(dt, t), L.look(dt, camera, glide), L.pose(at, x), L.wear() once a picture
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { STALLS } from '../places/fair.js';

const { sin, cos, min, max, abs, PI, hypot, atan2, exp, floor } = Math, TAU = PI * 2, V = THREE.Vector3, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, soft = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const GONE = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -200, 0);

export function createStalls(X, { S, say, play, sound, clock, balloon }) {
  const { w, me, you, t, save, input } = X, P = S.P, M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), E = new THREE.Euler(), A = new V(), B = new V();
  const list = STALLS.map(([key, x, z]) => { const yaw = x < 0 ? PI / 2 : -PI / 2, c = cos(yaw), s = sin(yaw); return { key, x, z, yaw, w: (lx, ly, lz, o = {}) => { o.x = x + lx * c + lz * s; o.y = ly; o.z = z - lx * s + lz * c; return o; } }; }), O = {};
  let on = null, near = null; const put = (name, i, st, x, y, z, { ry = 0, rx = 0, rz = 0, s = 1 } = {}) => { st.w(x, y, z, O); M.makeRotationFromEuler(E.set(rx, ry + st.yaw, rz, 'YXZ')); if (s !== 1) M.scale(A.set(s, s, s)); P[name].set(i, M.setPosition(O.x, O.y, O.z)); }, hide = (name, n) => { for (let i = 0; i < n; i++) P[name].set(i, GONE); };
  const all = { ring: 6, pfish: 6, net: 1, bowl: 1, soup: 1, strand: 1, bun: 7, tray: 1, lamp0: 9, lamp1: 9, flame: 1 }, clear = () => { for (const k in all) hide(k, all[k]); };

  // ---------------------------------------------------------------- what you carry: { hat, hand: 'balloon' | 'mill' | '' }
  const told = k => !!save?.told?.('fair.' + k), tell = k => save?.tell?.('fair.' + k), mine = { hat: false, hand: '' }; clear();
  const won = k => { if (k === 'hat') mine.hat = true; else mine.hand = k; tell(k); say(k === 'balloon' ? 'balloon' : k, 'heart', 2800); play('chest'); sound('prize'); const p = me; w.fx?.burst?.('confetti', p.x, p.y + 1.7, p.z) ; };
  const bal = { x: 0, y: 0, z: 0, vx: 0, vz: 0, fresh: true }; let spin = 0, shown = false;
  function wear(dt, hidden) { // after everybody has taken their place
    const show = !hidden && (mine.hat || mine.hand); if (!show) { if (shown) { hide('hat', 1); hide('mill', 1); hide('sails', 1); hide('bal', 1); shown = false; bal.fresh = true; } return; } shown = true; const b = you.bones; if (!b?.head) return; you.root.updateMatrixWorld(true);
    if (mine.hat) P.hat.set(0, M.copy(b.head.matrixWorld).multiply(M2.makeRotationFromEuler(E.set(-0.12, 0, 0.10)).setPosition(-0.02, HAT, 0.0))); else P.hat.set(0, GONE);
    const h = b.hand_l || b.hand_r; A.setFromMatrixPosition(h.matrixWorld);
    if (mine.hand === 'balloon') { if (bal.fresh) { bal.x = A.x; bal.z = A.z; bal.fresh = false; } const k = 1 - exp(-dt * 3.2); bal.x += (A.x - bal.x) * k; bal.z += (A.z - bal.z) * k; const tx = clamp((bal.x - A.x) * 0.9 + 0.12 * sin(clock() * 1.3), -0.8, 0.8), tz = clamp((bal.z - A.z) * 0.9 + 0.09 * cos(clock() * 1.1), -0.8, 0.8); B.set(tx, 1, tz).normalize(); M.makeRotationAxis(E3.set(B.z, 0, -B.x).normalize(), Math.acos(clamp(B.y, -1, 1))); P.bal.set(0, M.setPosition(A.x, A.y, A.z)); } else P.bal.set(0, GONE);
    if (mine.hand === 'mill') { const v = hypot(you.vel?.x || 0, you.vel?.z || 0); spin += dt * (1.2 + v * 2.4); const yw = you.root.rotation.y || me.yaw; M.makeRotationFromEuler(E.set(-0.25, yw, 0, 'YXZ')).setPosition(A.x, A.y, A.z); P.mill.set(0, M); M.multiply(M2.makeRotationZ(spin).setPosition(0, 0.46, 0.05)); P.sails.set(0, M); } else { P.mill.set(0, GONE); P.sails.set(0, GONE); }
  }
  const E3 = new V(), HAT = 0.30;

  // ---------------------------------------------------------------- the games. st: the stall, g: this round. tap(): the thumb. step(dt): true = done
  const G = {
    idle(g, st, dt) { g.still = g.b > 0 ? 0 : (g.still || 0) + dt; if (g.still > 4) g.d.tap(g, st); }, // who does not tap eats all the same, slowly
    rings: { icon: 'ring', label: 'play', eye: [0, 2.25, 4.7], at: [0, 1.42, -0.3], fov: 58, tall: { eye: [0, 2.3, 5.5], at: [0, 1.32, -0.3], fov: 62 }, hide: true, tip: 't.rings', start: g => { g.n = 0; g.fly = null; g.on = []; g.hit = 0; g.x = 0; g.wait = 0; },
      // the bottles stand as in art/sky/fair.py: three rows of six
      spot: (row, x) => { const off = (row % 2) * 0.12, j = clamp(Math.round((x + 1.45 - off) / 0.58), 0, 5); return [-1.45 + j * 0.58 + off, 1.17 + row * 0.20, -0.30 - row * 0.27]; },
      tap: (g, st) => { if (g.fly || g.n >= 6 || g.wait > 0) return; const row = g.n % 3, q = G.rings.spot(row, g.x), good = abs(q[0] - g.x) < 0.17; g.fly = { k: 0, x: g.x, q, good, side: Math.sign(g.x - q[0]) || 1 }; sound('toss') || play('jump'); void st; },
      step: (g, st, dt) => {
        g.x = 1.0 * sin(g.t * 1.55 + g.n * 0.8); g.wait -= dt; const f = g.fly; if (f) { f.k += dt / 0.62; const k = min(1, f.k), x = mix(f.x, f.q[0], soft(k)), y = mix(1.45, f.q[1] + 0.30, k) + sin(PI * k) * 0.62, z = mix(1.25, f.q[2], k); if (f.k < 1) put('ring', g.n, st, x, y, z, { rx: 0.5 * (1 - k), ry: g.t * 9 }); else {
          const u = min(1, (f.k - 1) * 2.4); if (f.good) put('ring', g.n, st, f.q[0], mix(f.q[1] + 0.30, f.q[1] + 0.03, u * u), f.q[2], { rx: 0.25 * sin(u * 14) * (1 - u) }); else put('ring', g.n, st, f.q[0] + f.side * 0.27 * u, mix(f.q[1] + 0.30, f.q[1] + 0.02, u * u) + 0.10 * abs(sin(u * PI * 2)) * (1 - u), f.q[2] + 0.12 * u, { rz: f.side * 0.5 * sin(u * 9) * (1 - u) });
          if (!f.told) { f.told = true; if (f.good) { g.hit++; sound('ding') || play('coin'); st.w(f.q[0], f.q[1] + 0.3, f.q[2], O); w.fx?.burst?.('sparks', O.x, O.y, O.z, { n: 8 }); input.tick?.(12); } else play('land'); } if (u >= 1) { g.n++; g.fly = null; g.wait = 0.45; } } }
        for (let i = g.n + (f ? 1 : 0); i < 6; i++) { if (i === g.n) put('ring', i, st, g.x, 1.45 + 0.03 * sin(g.t * 3), 1.25, { rx: 0.55, ry: g.t * 0.8 }); else put('ring', i, st, 1.05 + (i % 2) * 0.05, 1.10 + (6 - i) * 0.045, 0.62); } if (g.t > 34 && !f && g.n < 6) G.rings.tap(g, st); return g.n >= 6 && (g.end = (g.end || 0) + dt) > 0.7; }, prize: () => 'balloon' },
    lanterns: { icon: 'lantern', label: 'play', eye: [0, 2.2, 4.7], at: [0, 1.75, -0.3], fov: 58, tall: { eye: [0, 2.2, 5.5], at: [0, 1.62, -0.3], fov: 62 }, hide: true, tip: 't.lanterns', start: g => { g.lit = Array(9).fill(0); g.pop = 0; g.up = 0; g.x = 0; g.y = 1.7; },
      spot: i => [-0.98 + (i % 3) * 0.98 + (floor(i / 3) % 2) * 0.0, 1.24 + floor(i / 3) * 0.50, 0.72 - floor(i / 3) * 0.18],
      tap: (g, st, own) => { if (g.up) return; let b = -1, d = own ? 9 : 0.36; for (let i = 0; i < 9; i++) if (!g.lit[i]) { const [x, y] = G.lanterns.spot(i), e = hypot(x - g.x, y + 0.08 - g.y); if (e < d) { d = e; b = i; } } if (b < 0) { play('tap'); return; } g.lit[b] = 0.001; const [x, y, z] = G.lanterns.spot(b); st.w(x, y, z + 0.2, O); w.fx?.burst?.('sparks', O.x, O.y, O.z, { n: 7 }); sound('ding', { pitch: 0.9 + 0.06 * g.lit.filter(Boolean).length }) || play('coin'); input.tick?.(10); },
      step: (g, st, dt) => { const n = g.lit.filter(Boolean).length; g.x = 1.12 * sin(g.t * 1.25); g.y = 1.74 + 0.56 * sin(g.t * 0.83 + 0.6); if (g.t > 30 && !g.up && (g.pop -= dt) < 0) { g.pop = 0.25; G.lanterns.tap(g, st, true); } if (n >= 9 && !g.up) { g.up = 0.001; sound('whistle'); say('nice', 'lantern', 2200); }
        if (g.up) g.up += dt; for (let i = 0; i < 9; i++) { const [x, y, z] = G.lanterns.spot(i), l = g.lit[i]; if (l) { g.lit[i] = min(1, l + dt * 3); const u = max(0, g.up - 0.4 - i * 0.12), s = 1 + 0.25 * sin(PI * g.lit[i]); put('lamp1', i, st, x + sin(u * 0.9 + i) * 0.22 * min(1, u), y + u * u * 0.34, z + u * 0.62, { s, ry: u * 0.4 }); P.lamp0.set(i, GONE); } else { put('lamp0', i, st, x, y, z); P.lamp1.set(i, GONE); } }
        if (g.up) P.flame.set(0, GONE); else put('flame', 0, st, g.x, g.y, 1.12, { s: 1 + 0.12 * sin(g.t * 11), rz: g.t }); if (g.up > 0.6) g.tilt = min(1, (g.tilt || 0) + dt * 0.5); return g.up > 4.6; }, prize: () => 'hat' },
    fish: { icon: 'fish', label: 'play', eye: [0, 2.95, 3.1], at: [0, 1.12, 0.12], fov: 60, tall: { eye: [0, 3.35, 4.1], at: [0, 1.05, 0.2], fov: 60 }, hide: true, tip: 't.fish', start: g => { g.got = Array(5).fill(0); g.dip = 0; g.n = 0; },
      spot: (i, tt) => { const a = tt * (0.62 + 0.07 * i) + i * 1.257, x = 1.32 * sin(a), z = 0.02 + 0.32 * sin(2 * a + i * 0.35); return [x, z, atan2(1.32 * cos(a), 0.64 * cos(2 * a + i * 0.35))]; },
      tap: (g, st, own) => { if (g.dip > 0) return; g.dip = 1; let b = -1, d = own ? 9 : 0.36; for (let i = 0; i < 5; i++) if (!g.got[i]) { const [x, z] = G.fish.spot(i, g.t + 0.12), e = hypot(x, z - 0.22); if (e < d) { d = e; b = i; } } g.catch = b; sound('splash', { vol: 0.5, pitch: 1.3 }) || play('land'); st.w(0, 1.25, 0.22, O); w.fx?.burst?.('puff', O.x, O.y, O.z, { n: 6 }); if (b >= 0) { g.got[b] = 0.001; g.n++; input.tick?.(12); sound('ding') || play('coin'); } },
      step: (g, st, dt) => { if (g.t > 32 && g.dip <= 0 && g.n < 5) G.fish.tap(g, st, true); g.dip = max(0, g.dip - dt * 1.15); const q = sin(PI * clamp(1 - g.dip, 0, 1)) * (g.dip > 0 ? 1 : 0); put('net', 0, st, 0.03 * sin(g.t * 2), 1.50 - 0.27 * sin(PI * min(1, g.dip * 1.0)), 0.22, { rx: -0.1 }); void q;
        for (let i = 0; i < 5; i++) { if (g.got[i]) { const k = g.got[i] = min(1, g.got[i] + dt * 1.1), u = soft(k); put('pfish', i, st, mix(0, -1.45 + g.got.slice(0, i).filter(Boolean).length * 0.0 + i * 0.30, u), mix(1.25, 1.42, u) + sin(PI * k) * 0.55, mix(0.22, 0.80, u), { ry: k * 6.28 + 0.4, rz: 0.2 * sin(g.t * 9) * (1 - k) }); } else { const [x, z, y] = G.fish.spot(i, g.t); put('pfish', i, st, x, 1.235 + 0.012 * sin(g.t * 3 + i), z, { ry: y + 0.18 * sin(g.t * 7 + i) }); } } return g.n >= 5 && (g.end = (g.end || 0) + dt) > 1.1; }, prize: () => 'mill' },
    noodles: { icon: 'bowl', label: 'eat', eye: [0.24, 1.70, -0.95], at: [-0.06, 1.16, 1.5], fov: 50, tip: 't.eat', food: 8, start: g => { g.n = 0; g.b = 0; },
      tap: g => { if (g.b > 0 || g.n >= 8) return; g.b = 1; play('step'); sound('pop', { vol: 0.4, pitch: 0.8 }); input.tick?.(8); }, step: (g, st, dt) => { G.idle(g, st, dt); put('bowl', 0, st, 0, 1.05, 0.62); const left = 1 - g.n / 8; put('soup', 0, st, 0, 1.08 + 0.115 * (0.25 + 0.75 * left), 0.62, { s: 0.62 + 0.38 * left, ry: g.t * 0.05 }); if (g.b > 0) { const was = g.b; g.b = max(0, g.b - dt * 1.55); const k = 1 - g.b; put('strand', 0, st, 0.02, mix(1.27, mouth(), soft(k * 1.5)), mix(0.64, 1.36, soft(k * 1.4)), { rx: 0.1, ry: PI, s: k > 0.72 ? 1 - (k - 0.72) * 2.6 : 1 }); if (was > 0.3 && g.b <= 0.3) { g.n++; w.fx?.burst?.('puff', ...pt(st, 0, 1.45, 1.3)); if (g.n === 8) { say('yum', 'heart', 2400); g.joy = 1; } } } else P.strand.set(0, GONE); return g.n >= 8 && (g.end = (g.end || 0) + dt) > 1.6; } },
    buns: { icon: 'dumpling', label: 'eat', eye: [0.30, 1.80, -0.24], at: [-0.10, 1.13, 1.5], fov: 56, tall: { eye: [0.26, 1.84, -0.34], at: [-0.06, 0.94, 1.3], fov: 56 }, tip: 't.eat', start: g => { g.n = 0; g.b = 0; },
      tap: g => { if (g.b > 0 || g.n >= 6) return; g.b = 1; play('step'); sound('pop', { vol: 0.5 }); input.tick?.(8); }, step: (g, st, dt) => { put('tray', 0, st, 0, 1.05, 0.60); G.idle(g, st, dt); const now = g.b > 0 ? g.n : -1; if (g.b > 0) g.b = max(0, g.b - dt * 1.5); for (let i = 0; i < 6; i++) { const a = i / 5 * TAU, x = i < 5 ? 0.165 * sin(a) : 0, z = 0.60 + (i < 5 ? 0.165 * cos(a) : 0); if (i < g.n) P.bun.set(i, GONE); else if (i === now) { const k = 1 - g.b; put('bun', i, st, mix(x, 0, soft(k * 1.6)), mix(1.10, mouth() - 0.12, soft(k * 1.5)) + sin(PI * min(1, k * 1.5)) * 0.08, mix(z, 1.40, soft(k * 1.4)), { ry: k * 3, s: k > 0.75 ? 1 - (k - 0.75) * 3 : 1 }); if (g.b <= 0.02) { g.n++; g.b = 0; if (g.n === 6) { say('yum', 'heart', 2400); g.joy = 1; } } } else put('bun', i, st, x, 1.10, z, { ry: a }); } return g.n >= 6 && (g.end = (g.end || 0) + dt) > 1.6; } },
    gifts: { icon: 'heart', label: 'try', eye: [-0.75, 1.72, -0.10], at: [0.0, 1.12, 1.9], fov: 58, tall: { eye: [-0.75, 1.66, -0.25], at: [0.05, 1.52, 1.9], fov: 64 }, tip: 't.gifts', free: true, start: g => { g.i = mine.hat ? (mine.hand === 'mill' ? 4 : 3) : mine.hand === 'mill' ? 2 : mine.hand ? 1 : 0; }, tap: g => { g.i = (g.i + 1) % 6; mine.hat = g.i >= 3; mine.hand = ['', 'balloon', 'mill', '', 'mill', 'balloon'][g.i]; bal.fresh = true; play('tap'); sound('pop', { pitch: 1 + g.i * 0.05 }); w.fx?.burst?.('sparks', me.x, me.y + 1.3, me.z, { n: 8 }); }, step: () => false },
  };
  const pt = (st, x, y, z) => { st.w(x, y, z, O); return [O.x, O.y, O.z]; }, mouth = () => { const h = you.bones?.head; if (!h) return 1.3; return clamp(A.setFromMatrixPosition(h.matrixWorld).y + 0.09, 0.9, 1.7); };

  // ---------------------------------------------------------------- in and out
  const lens = { yaw: 0, k: 0 }, stand = {}; const OUT = { id: 'out', d: 0, x: 0, y: 0, z: 0, icon: 'back', label: t('fair.stop'), use: () => stop() };
  const calm = v => X.root?.classList.toggle('is-acts', v); /* no walking and no jumping here: only the way out is left, and the whole picture is the button */
  function begin(st) { input.surface?.('buttons'); calm(true); held = false; down = null; const d = G[st.key]; clear(); on = { st, d, t: 0, k: 0 }; d.start(on); st.w(clamp(0, -1, 1), 0, 1.52, stand); Object.assign(on, { x0: me.x, y0: me.y, z0: me.z, yaw0: me.yaw }); env.hold(0.8); say(d.tip, 'hand', 3400); play('tap'); }
  function stop(done) { if (!on) return; input.surface?.(); calm(false); down = null; const { d, st } = on, o = on; on = null; clear(); if (body) body.anim = null; if (done && d.prize) won(d.prize(o)); env.back(st.yaw + PI); void o; }
  const env = { hold() {}, back() {} }; let body = null; // body: how you are drawn (X in main.js)
  let held = false; const tap = () => { if (on && on.t > 0.7) on.d.tap(on, on.st); };
  // The on-screen jump control already reaches hands(). Counting the same
  // pointer here as well turned a single tap into two plays at a stall.
  let down = null;
  const pd = e => {
    if (on && !down && !e.target.closest?.('button,[data-b]'))
      down = { id: e.pointerId, t: performance.now(), x: e.clientX, y: e.clientY };
  };
  const pu = e => {
    if (!down || down.id !== e.pointerId) return;
    if (on && e.type === 'pointerup' && performance.now() - down.t < 320 && hypot(e.clientX - down.x, e.clientY - down.y) < 14) tap();
    down = null;
  };
  addEventListener('pointerdown', pd, true); addEventListener('pointerup', pu, true); addEventListener('pointercancel', pu, true);
  for (const s of list) { s.words = [t('fair.' + G[s.key].label), t('fair.' + s.key)]; s.stand = s.w(0, 0, 2.1, {}); s.front = s.w(0, 0, 1.6, {}); }

  return {
    env, mine, list, G, get on() { return on; }, get busy() { return on ? 'stall.' + on.st.key : ''; }, get out() { return OUT; }, get view() { return on ? { dist: 4, up: 1 } : null; }, wear, begin: k => begin(list.find(s => s.key === k)), tap,
    near(at) { let b = null, d = 1.9; for (const s of list) { const e = hypot(at.x - s.front.x, at.z - s.front.z); if (e < d) { d = e; b = s; } } near = b; return b && { id: 'stall.' + b.key, d, x: b.x, y: 1, z: b.z, icon: G[b.key].icon, label: b.words[0], name: b.words[1], use: () => begin(b) }; },
    update(dt) { if (!on) return; on.t += dt; on.k = min(1, on.k + dt / 0.5); if (on.d.step(on, on.st, dt) && on) stop(true); },
    // where the lens is: pos and what it looks at
    lens(pos, at) { if (!on) return 0; const { st } = on, d = w.camera.aspect < 0.85 && on.d.tall || on.d, u = soft(on.tilt || 0); /* tall: upright all of it fits between the edges */ st.w(...d.eye, O); pos.set(O.x, O.y, O.z); st.w(d.at[0], d.at[1] + u * 2.6, d.at[2] + u * 1.2, O); at.set(O.x, O.y, O.z); return d.fov; }, get hides() { return !!on?.d.hide && on.k > 0.5; },
    pose(at, x) { body = x; if (!on) return; const k = soft(on.k), { st } = on; at.x = mix(on.x0, stand.x, k); at.z = mix(on.z0, stand.z, k); at.yaw = on.yaw0 + (((st.yaw + PI - on.yaw0) % TAU + TAU * 1.5) % TAU - PI) * k; at.vx = at.vy = at.vz = 0; at.moving = false; x.x = at.x; x.z = at.z; x.yaw = at.yaw; x.anim = on.joy ? 'cheer' : 'idle'; },
    hands(r) { if (r.jump && !held) tap(); held = !!r.jump; }, stop: () => stop(), where(n) { const s = list.find(q => q.key === n); return s ? { x: s.stand.x, y: 0, z: s.stand.z, yaw: s.yaw + PI } : null; },
    dispose() { if (on) { input.surface?.(); calm(false); } if (body && on) body.anim = null; removeEventListener('pointerdown', pd, true); removeEventListener('pointerup', pu, true); removeEventListener('pointercancel', pu, true); },
  };
}
