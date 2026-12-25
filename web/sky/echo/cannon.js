// WOLKENTUIN, the sky castle: the festive cannon on the grass before the gate. You hop in, only your head and your umbrella stick out; your thumb turns the barrel, a
// dotted bow shows where you come down; a tap lights the fuse, and with a soft boom you fly over the whole castle. In the air you may open your
// umbrella whenever you like and glide; without it you come down on your feet. Nobody is hurt, and there is no loading and no cloud in between.
//   const K = createCannon(X)     K.near  the button      K.busy  '' | 'in' | 'fuse' | 'fly'      K.view  the lens      K.hands(r)  every step of the rules
//   K.update(dt)     K.stop()  out again, or free in the air      K.where()  beside it      K.aim(yaw, u)  for the tests      K.dispose()
// You do not choose a power but a place: every bow is worked out so that it ends on the turtle (createAim), and as long as you glide after a shot a
// wind at the edge keeps you above it. So there is no direction that takes you away.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { P, DT } from '../sim.js';
import { maker } from './finds_shapes.js';

const { sin, cos, abs, min, max, hypot, atan2, exp, PI } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU), calm = (a, b, dt, w) => a + (b - a) * (1 - exp(-w * dt));
export const PIVOT = 1.25, LONG = 1.75, DEEP = 1.12, SINK = 4.6; // the hinge above the floor; hinge to mouth; how deep your feet stand in it; how fast you sink under the umbrella after a shot, m/s (from up here 2.1 would take a minute)
const FUSE = 0.95, WIDE = 1.15, RIM = 7, UPS = [17, 27]; // s; how far it can turn to each side, rad; how far from the edge the wind begins and every bow ends, m; how fast you go up at the nearest and the farthest place, m/s
const TEXTS = { 'cn.in': ['Climb in', '钻进去'], 'cn.name': ['Cannon', '大炮'], 'cn.fire': ['Fire!', '发射'], 'cn.out': ['Get out', '出来'], 'cn.aim': ['Turn with your thumb', '用拇指转动'], 'cn.open': ['Jump button: your umbrella', '按跳跃键：打开伞'] };

// how long you are in the air, with the same steps as sim.js: up with v, and down from y to floor
export function airTime(v, y, floor) { let t = 0; do { v = max(-P.MAXFALL, v - P.G * DT); y += v * DT; t += DT; } while ((y > floor || v > 0) && t < 30); return t; }

// where it may send you. ground: the lawn (sd < 0 is on it, top = how high). For a few directions the longest row of places a bow can reach without
// touching a wall is looked up once; between two directions the narrower of the two counts.
export function createAim(C, Q) {
  let loose = false; const g = C.solids[0], N = 25, STEP = 4, y0 = Q.y + PIVOT, hit = (x, y, z) => { for (const s of C.near(x, z)) { if (s === g || s.gone || s.vis === false || loose && !s.wall && max(s.r || 0, s.hx || 0, s.hz || 0) < 3.2) continue; const top = s.kind === 'ramp' ? max(s.y0, s.y1) : s.cy ?? s.y, far = s.kind === 'cyl' ? hypot(x - s.cx, z - s.cz) - s.r : s.sd ? s.sd(x, z) : hypot(max(0, abs(x - s.cx) - s.hx), max(0, abs(z - s.cz) - s.hz)); if (far < 0.7 && y < top + 0.3 && y + 1.7 > top - s.h) return s; } return null; };
  const high = D => clamp((D - 20) / 110), lift = u => mix(UPS[0], UPS[1], u);
  // a bow: the speed that brings you from the mouth to D metres away
  function bow(yaw, D, u) { const x = Q.x + sin(yaw) * D, z = Q.z + cos(yaw) * D, y = g.top(x, z), up = lift(u); let v = 12, pitch = 0, m = null; for (let i = 0; i < 5; i++) { pitch = atan2(up, v); m = { x: Q.x + sin(yaw) * cos(pitch) * (LONG - DEEP), y: y0 + sin(pitch) * (LONG - DEEP), z: Q.z + cos(yaw) * cos(pitch) * (LONG - DEEP) }; v = max(2, (D - cos(pitch) * (LONG - DEEP)) / airTime(up, m.y, y)); } return { x, y, z, D, v, up, pitch, from: m, T: airTime(up, m.y, y) }; }
  function free(b, yaw) { let { x, y, z } = b.from, v = b.up, t = 0; const sx = sin(yaw) * b.v, sz = cos(yaw) * b.v; while (t < b.T - 0.05) { for (let i = 0; i < 3; i++) { v = max(-P.MAXFALL, v - P.G * DT); y += v * DT; t += DT; } x += sx * DT * 3; z += sz * DT * 3; if (t > 0.12 && hit(x, y, z)) return false; } return true; }
  const c = (N - 1) / 2, turnOf = i => mix(-WIDE, WIDE, i / (N - 1));
  function scan() {
    const all = []; for (let i = 0; i < N; i++) { const yaw = Q.yaw + turnOf(i), l = []; let from = null; for (let D = 9; D < 260; D += STEP) { const x = Q.x + sin(yaw) * D, z = Q.z + cos(yaw) * D, ok = g.sd(x, z) < -RIM && free(bow(yaw, D, high(D)), yaw); if (ok) from ??= D; else if (from != null) { l.push([from, D - STEP]); from = null; } } all.push(l); }
    // from the middle outwards: every time the row that goes on best with the one before (a tower on the lawn cuts a direction in two)
    const long = q => q[1] - q[0], pick = (l, was) => l.reduce((m, q) => { const v = was ? min(q[1], was[1]) - max(q[0], was[0]) + 0.1 * long(q) : long(q); return v > (m?.[2] ?? 0) ? [q[0], q[1], v] : m; }, null), rows = all.map(() => null); rows[c] = pick(all[c]); for (const s of [-1, 1]) for (let i = c + s; all[i] && rows[i - s]; i += s) rows[i] = pick(all[i], rows[i - s]);
    // what a direction may do is also right for both its neighbours; so everything in between is right as well, and nothing jumps when you turn
    const l = rows.map((r, i) => { const q = [rows[i - 1] || r, r, rows[i + 1] || r]; if (!r) return null; const n = max(...q.map(v => v[0])), f = min(...q.map(v => v[1])); return f - n >= 4 ? [n, f] : null; }); let a = c, b = c; while (l[a - 1]) a--; while (l[b + 1]) b++; return { rows: l, a, b, ok: !!l[c] };
  }
  let S = scan(); if (!S.ok || S.b - S.a < 8 || S.rows[c][1] - S.rows[c][0] < 24) { loose = true; const L = scan(); if (L.ok) S = L; } // so many stepping stones in the way that hardly anything is left: then those do not count (you may come down on one, and jump on from there)
  const { rows: both, a, b, ok } = S;
  return {
    ok, loose, rows: both, lo: turnOf(a), hi: turnOf(b), // turned by so much from the middle, rad
    row(turn) { const f = clamp((turn + WIDE) / (2 * WIDE) * (N - 1), a, b), i = Math.floor(f), l = both[i], r = both[min(b, i + 1)]; return [mix(l[0], r[0], f - i), mix(l[1], r[1], f - i)]; },
    at(turn, u) { turn = clamp(turn, turnOf(a), turnOf(b)); const [n, f] = this.row(turn), D = mix(n, f, clamp(u)); return Object.assign(bow(Q.yaw + turn, D, high(D)), { turn, yaw: Q.yaw + turn }); },
  };
}
// where it stands (places/castle.js). Its middle looks a little towards the middle of the lawn: there is most room to turn
export const placeOf = C => { const Q = C.cannon || { x: -6, y: C.plan.F0, z: -55, yaw: 0 }; return { ...Q, yaw: Q.yaw + clamp(wrap(atan2(-Q.x, 10 - Q.z) - Q.yaw), -0.6, 0.6) }; };

// ------------------------------------------------------------ the shape: red lacquer and gold, and the mouth is that of a dragon. [what stands still, what turns with it]
function shapes() {
  const T = THREE, red = '#b8402f', deep = '#8c2a24', gold = '#e0b04a', pale = '#f4dc94', ivory = '#fff4dc', jade = '#3f9484', dark = '#33201f', B = maker(), G = maker(), cyl = (r, R, h, n = 10) => new T.CylinderGeometry(r, R, h, n), ball = (a = 9, b = 6) => new T.SphereGeometry(1, a, b), along = [PI / 2, 0, 0];
  // the carriage turns as well: two cheeks with a cloud at the end, and two wheels
  G.add(new T.BoxGeometry(1.2, 0.16, 1.7), deep, { at: [0, 0.36, -0.12] });
  for (const s of [-1, 1]) {
    G.add(new T.BoxGeometry(0.16, 0.62, 1.5), red, { at: [s * 0.68, 0.66, -0.12] }).add(new T.BoxGeometry(0.17, 0.44, 0.62), red, { at: [s * 0.68, 1.04, 0.04] }).add(cyl(0.2, 0.2, 0.26), gold, { at: [s * 0.7, PIVOT, 0], turn: [0, 0, PI / 2] }).add(new T.TorusGeometry(0.2, 0.06, 4, 12), gold, { at: [s * 0.68, 0.56, -0.98], turn: [0, PI / 2, 0] });
    G.add(new T.TorusGeometry(0.47, 0.085, 5, 18), deep, { at: [s * 0.96, 0.555, 0.2], turn: [0, PI / 2, 0] }).add(new T.TorusGeometry(0.385, 0.028, 3, 18), gold, { at: [s * 0.98, 0.555, 0.2], turn: [0, PI / 2, 0] }).add(ball(), gold, { at: [s * 1.0, 0.555, 0.2], size: [0.12, 0.13, 0.13] });
    for (let i = 0; i < 8; i++) G.add(new T.BoxGeometry(0.06, 0.8, 0.055), red, { at: [s * 0.96, 0.555, 0.2], turn: [i * PI / 8, 0, 0] });
  }
  // the barrel lies along +z, its hinge at 0
  const tube = [[0, -0.98], [0.3, -0.96], [0.52, -0.82], [0.6, -0.55], [0.6, 0.1], [0.56, 0.9], [0.58, 1.3], [0.66, LONG - 0.12], [0.66, LONG], [0.47, LONG], [0.45, LONG - 0.5], [0, LONG - 0.52]].map(([r, y]) => new T.Vector2(r, y)), R0 = new T.Color(red), D0 = new T.Color(deep), K0 = new T.Color(dark), scale = new T.Color('#d05a3c');
  B.add(new T.LatheGeometry(tube, 22), (x, y, z) => { const r = hypot(x, y); if (z > LONG - 0.54 && r < 0.475) return K0; const a = atan2(x, y) * 14 / TAU, row = Math.floor(z / 0.17), f = abs(((a + row * 0.5) % 1 + 1) % 1 - 0.5) * 2; return R0.clone().lerp(y < -0.2 ? D0 : scale, f * 0.55); }, { turn: along });
  for (const [z, r, w] of [[-0.6, 0.61, 0.055], [-0.05, 0.61, 0.045], [0.62, 0.585, 0.045], [1.2, 0.585, 0.05]]) B.add(new T.TorusGeometry(r, w, 4, 22), gold, { at: [0, 0, z] });
  B.add(new T.TorusGeometry(0.565, 0.1, 6, 22), gold, { at: [0, 0, LONG] }).add(ball(), gold, { at: [0, 0, -1.06], size: [0.15, 0.15, 0.15] }).add(cyl(0.02, 0.02, 0.34, 6), ivory, { at: [0, 0.62, -0.78], turn: [-0.5, 0, 0] });
  // the head: brow, eyes, nose, horns, whiskers, teeth above and below, a mane of clouds
  B.add(ball(16, 10), red, { at: [0, 0.68, LONG - 0.24], size: [0.52, 0.24, 0.46] }).add(ball(14, 9), red, { at: [0, 0.71, LONG + 0.14], size: [0.34, 0.17, 0.28] });
  for (const s of [-1, 1]) {
    B.add(ball(), ivory, { at: [s * 0.29, 0.86, LONG - 0.06], size: [0.15, 0.15, 0.13] }).add(ball(8, 5), dark, { at: [s * 0.3, 0.875, LONG + 0.045], size: [0.075, 0.085, 0.045] }).add(ball(6, 5), ivory, { at: [s * 0.275, 0.915, LONG + 0.082], size: [0.022, 0.022, 0.014] }).add(new T.TorusGeometry(0.155, 0.04, 4, 8, PI), gold, { at: [s * 0.29, 0.9, LONG - 0.03], turn: [-0.2, 0, -s * 0.25] });
    B.add(ball(9, 7), gold, { at: [s * 0.15, 0.78, LONG + 0.36], size: [0.09, 0.08, 0.07] }).add(ball(6, 5), dark, { at: [s * 0.15, 0.775, LONG + 0.42], size: [0.035, 0.035, 0.02] });
    B.add(new T.ConeGeometry(0.075, 0.62, 8), pale, { at: [s * 0.3, 1.02, LONG - 0.6], turn: [-0.95, 0, -s * 0.24] }).add(new T.ConeGeometry(0.045, 0.24, 7), pale, { at: [s * 0.4, 1.04, LONG - 0.46], turn: [0.1, 0, -s * 0.6] });
    const curve = new T.CatmullRomCurve3([[0.3, 0.7, 0.3], [0.62, 0.74, 0.42], [0.86, 0.56, 0.28], [1.02, 0.72, 0.04]].map(([x, y, z]) => new T.Vector3(s * x, y, LONG + z))); B.add(new T.TubeGeometry(curve, 9, 0.028, 4), gold);
    B.add(new T.ConeGeometry(0.06, 0.2, 7), ivory, { at: [s * 0.3, 0.5, LONG + 0.13], turn: [PI, 0, 0] }).add(new T.ConeGeometry(0.05, 0.17, 7), ivory, { at: [s * 0.32, -0.47, LONG + 0.13] });
    for (const [x, y, z, r] of [[0.62, 0.3, -0.18, 0.19], [0.68, 0.02, -0.26, 0.17], [0.6, -0.27, -0.2, 0.15], [0.52, 0.56, -0.34, 0.17]]) B.add(ball(9, 7), jade, { at: [s * x, y, LONG + z], size: [r, r, r * 1.25] });
  }
  B.add(ball(10, 6), deep, { at: [0, -0.61, LONG + 0.02], size: [0.4, 0.13, 0.3] }).add(new T.ConeGeometry(0.1, 0.34, 8), pale, { at: [0, -0.78, LONG + 0.12], turn: [2.7, 0, 0] });
  return [G.done(), B.done()];
}
const CSS = '.sky .cn{position:absolute;top:calc(var(--t) - 2px);left:50%;transform:translateX(-50%);display:flex;align-items:center;height:40px;padding:0 4px 0 16px;border-radius:20px;color:var(--ivory);background:rgba(20,44,50,.5);box-shadow:inset 0 0 0 1px rgba(255,246,220,.28);font:500 15px/1 var(--serif);opacity:0;visibility:hidden;transition:opacity .25s;pointer-events:auto}.sky .cn.is-on{opacity:1;visibility:visible}.sky .cn i{position:relative;width:36px;height:40px;display:grid;place-items:center}.cn::after{content:"";position:absolute;inset:-6px -8px}.cn svg{width:14px;height:14px;stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none}.is-aiming .sky-wish,.is-aiming .sky-mark,.is-aiming .rc-end{opacity:0!important}.is-aiming .rc-end{visibility:hidden}';

export function createCannon(X) {
  const { C, w, p, cam, t, save, ui } = X, Q = placeOf(C), A = createAim(C, Q), g = C.solids[0], root = ui.root; t.add?.(TEXTS); p.sink ??= 0;
  const play = (n, o) => { if (X.sound?.has?.(n)) X.sound.play(n, o); else X.audio?.play?.(n === 'boom' ? 'smash' : 'tap', o); }, once = (k, icon) => { if (save.told?.(k)) return; save.tell?.(k); ui.say?.(t(k), { icon, ms: 4200 }); };
  let phase = '', turn = clamp(0, A.lo, A.hi), u = 0.62, T = 0, near = null, held = true, open = false, bow = A.ok ? A.at(turn, u) : null, sail = false, kick = 0, sparks = 0;
  if (A.ok) C.more({ kind: 'cyl', look: 'none', x: Q.x, z: Q.z, r: 1.0, y: Q.y + 1.1, h: 1.1 });

  const css = document.createElement('style'), layer = ui.layer('cn-layer'), out = document.createElement('button'); css.textContent = CSS; document.head.append(css); out.type = 'button'; out.className = 'cn'; out.innerHTML = '<span></span><i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></i>'; const word = out.querySelector?.('span'); if (word) word.textContent = t('cn.out'); out.onclick = () => { X.audio?.play?.('tap'); leave(); }; layer.append(out);
  const marks = () => { out.classList.toggle('is-on', phase === 'in'); root?.classList.toggle('is-aiming', phase === 'in' || phase === 'fuse'); };

  // ------------------------------------------------------------ in, out, away
  const foot = b => ({ x: b.from.x, y: b.from.y, z: b.from.z }), beside = () => ({ x: Q.x - sin(Q.yaw) * 1.9, y: Q.y, z: Q.z - cos(Q.yaw) * 1.9, yaw: Q.yaw });
  const put = q => { p.x = q.x; p.y = q.y; p.z = q.z; p.vx = p.vy = p.vz = 0; if (q.yaw != null) p.yaw = q.yaw; p.ground = null; p.last = { x: p.x, y: p.y, z: p.z }; };
  function enter() { if (phase || !A.ok) return; phase = 'in'; T = 0; held = true; near = null; X.input?.reset?.(); p.glide = false; play('dock'); w.fx?.burst?.('dust', Q.x, Q.y + PIVOT, Q.z); once('cn.aim', 'hand'); marks(); }
  function leave() { if (phase !== 'in' && phase !== 'fuse') return; phase = ''; put(beside()); p.slip = 0; X.input?.reset?.(); marks(); }
  function fire() { if (phase !== 'in') return; phase = 'fuse'; T = 0; near = null; play('fuse', { at: [Q.x, Q.y + 1.5, Q.z] }); X.input?.tick?.(8); marks(); }
  function shoot() {
    const m = [Q.x + sin(bow.yaw) * cos(bow.pitch) * LONG, Q.y + PIVOT + sin(bow.pitch) * LONG, Q.z + cos(bow.yaw) * cos(bow.pitch) * LONG]; put({ ...foot(bow), yaw: bow.yaw }); phase = 'fly'; T = 0; open = false; held = true; kick = 1; p.vy = bow.up; p.jumps = 2; p.air = 1; p.dived = p.long = p.cut = false; p.silk = P.GLIDE;
    play('boom', { at: m }); w.fx?.burst?.('puff', ...m, { n: 12, scale: 2.2 }); w.fx?.burst?.('confetti', ...m, { n: 46 }); if (cam?.shake) cam.kick?.(24); X.input?.tick?.(30); once('cn.open', 'glide'); marks();
  }
  // from here the rules of every other jump: only the umbrella does not wear out and sinks faster, until you stand again
  function free() { phase = ''; p.slip = 0; p.jumps = 2; p.dived = false; p.silk = P.GLIDE; p.sink = SINK; sail = true; marks(); }

  // ------------------------------------------------------------ every step of the rules
  function hands(r) {
    const tap = r.jump && !held; held = !!r.jump; T += DT;
    if (phase === 'in' || phase === 'fuse') {
      if (phase === 'in') { const x = abs(r.x || 0) > 0.15 ? r.x : 0, z = abs(r.z || 0) > 0.15 ? r.z : 0; if (x || z) { turn = clamp(turn - x * 0.75 * DT, A.lo, A.hi); u = clamp(u - z * 0.6 * DT); bow = A.at(turn, u); } if (tap && T > 0.35) fire(); } else if (T >= FUSE) return shoot();
      put({ ...foot(bow), yaw: bow.yaw }); p.vy = P.G * DT; p.slip = 0.05; return; // you hang still: exactly what falling takes away
    }
    if (phase !== 'fly') return; const v = bow.v * (1 + 9 * DT / bow.v); p.vx = sin(bow.yaw) * v; p.vz = cos(bow.yaw) * v; p.slip = 0.05; p.yaw = bow.yaw; p.jumps = 2;
    if (p.ground || T > 0.4 && hypot(p.x - (was.x ?? p.x), p.z - (was.z ?? p.z)) < bow.v * DT * 0.3) return free(); was.x = p.x; was.z = p.z; // down, or against something
    if (tap) open = true; if (open) { if (p.vy > 0.45) p.vy *= 0.86; else free(); }
  }
  const was = {};

  // the wind at the edge of the turtle: as long as you are in the air after a shot it does not let you out
  const E = 0.6; function keep() { const d = g.sd(p.x, p.z) + RIM; if (d <= 0) return; let a = g.sd(p.x + E, p.z) - g.sd(p.x - E, p.z), b = g.sd(p.x, p.z + E) - g.sd(p.x, p.z - E); const l = hypot(a, b); if (l > 1e-4) { a /= l; b /= l; } else { const m = hypot(p.x, p.z) || 1; a = p.x / m; b = p.z / m; } const o = p.vx * a + p.vz * b, most = -min(9, d * 1.6); if (o > most) { p.vx += (most - o) * a; p.vz += (most - o) * b; } }

  // ------------------------------------------------------------ what you see
  const group = new THREE.Group(), barrel = new THREE.Group(), geos = [], DOTS = 30, V = new THREE.Vector3(), M = new THREE.Matrix4(), q0 = new THREE.Quaternion(); let dots = null, ring = null, body = null; group.name = 'cannon'; group.position.set(Q.x, Q.y, Q.z); group.rotation.y = Q.yaw + turn; barrel.position.y = PIVOT; group.visible = A.ok;
  try {
    const [a, b] = shapes(), paint = w.look.toon({ kind: 'plain', vertexColors: true }); body = new THREE.Mesh(a, paint); const tube = new THREE.Mesh(b, paint); body.castShadow = tube.castShadow = body.receiveShadow = true; barrel.add(tube); group.add(body, barrel); w.scene.add(group); geos.push(a, b);
    const s = new THREE.OctahedronGeometry(1, 1), o = new THREE.RingGeometry(0.82, 1, 36).rotateX(-PI / 2), light = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.92, fog: false, depthWrite: false }); dots = new THREE.InstancedMesh(s, light, DOTS); dots.frustumCulled = false; ring = new THREE.Mesh(o, new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.9, fog: false, depthWrite: false, side: THREE.DoubleSide })); dots.visible = ring.visible = false; dots.renderOrder = ring.renderOrder = 4; dots.name = ring.name = 'cannon_bow'; w.scene.add(dots, ring); geos.push(s, o, light, ring.material);
  } catch (e) { console.warn('sky: the cannon without a picture', e?.message); }
  function trace(time) { // the dots walk along the bow; far away they are bigger, so you see them as well
    if (!dots) return; const c = w.camera?.position, k = (time * 0.55) % 1; let v = bow.up, y = bow.from.y, i = 0, s = 0; const n = Math.round(bow.T / DT); for (let j = 0; j < DOTS; j++) { const to = (j + k) / DOTS * n; while (i < to - 1) { v = max(-P.MAXFALL, v - P.G * DT); y += v * DT; i++; } s = i * DT; const x = bow.from.x + sin(bow.yaw) * bow.v * s, z = bow.from.z + cos(bow.yaw) * bow.v * s, r = s < 0.1 ? 0.001 : clamp((c ? V.set(x, y + 0.9, z).distanceTo(c) : 20) * 0.0062, 0.07, 1.1); dots.setMatrixAt(j, M.makeScale(r, r, r).setPosition(x, y + 0.9, z)); }
    dots.instanceMatrix.needsUpdate = true; const r = max(2.6, (c ? V.set(bow.x, bow.y, bow.z).distanceTo(c) : 0) * 0.034) * (1 + 0.08 * sin(time * 3.4)); ring.position.set(bow.x, bow.y + 0.35, bow.z); ring.scale.set(r, 1, r);
  }
  // (from high up behind you: only then you see yourself in the mouth and the ground where you come down)
  let time = 0; const stopEach = ui.each?.(() => { // you stand in the barrel: along it, not upright
    const r = X.you?.root; if (!r) return; if (phase !== 'in' && phase !== 'fuse') return; const e = foot(bow); r.position.set(e.x, e.y, e.z); r.rotation.set(0, bow.yaw, 0); r.quaternion.multiply(q0.setFromAxisAngle(V.set(1, 0, 0), PI / 2 - bow.pitch)); r.updateMatrixWorld(true);
  });

  const K = {
    get near() { return near; }, get busy() { return phase; }, get sailing() { return sail; }, get bow() { return bow; }, aim_: A, place: Q, enter, fire, leave,
    get view() { return phase === 'in' || phase === 'fuse' ? { dist: 9, up: 1.6 } : phase === 'fly' ? { dist: w.camera?.aspect > 1 ? 13.5 : 11, up: 1.3 } : sail ? { dist: 8.2, up: 1.3 } : null; }, hands,
    aim(a, b) { turn = clamp(a, A.lo, A.hi); u = clamp(b); bow = A.at(turn, u); return bow; },
    pose(x) { if (phase === 'in' || phase === 'fuse') { x.anim = 'idle'; K.posed = true; } else if (K.posed) { x.anim = null; K.posed = false; } },
    update(dt) {
      time += dt; if (!A.ok) return; if (p.ground || p.dead > 0) { if (sail) { sail = false; p.sink = 0; } } else if (sail) { p.silk = P.GLIDE; if (!p.dive) p.dived = false; if (p.jumps < 2) p.jumps = 2; } if (sail || phase === 'fly') keep();
      const d = hypot(p.x - Q.x, p.z - Q.z); near = phase === 'in' ? { id: 'fire', d: 0, icon: 'cannon', label: t('cn.fire'), at: null, use: fire } : !phase && p.ground && d < 3 && abs(p.y - Q.y) < 1.4 ? { id: 'cannon', d: max(0.3, d - 1), x: Q.x, z: Q.z, icon: 'cannon', label: t('cn.in'), name: t('cn.name'), use: enter } : null;
      const far = hypot(p.x - Q.x, p.z - Q.z); group.visible = far < 160; if (body) body.castShadow = far < 40; group.rotation.y = Q.yaw + wrap(bow.yaw - Q.yaw); kick = max(0, kick - dt * 1.7); barrel.rotation.x = -bow.pitch; const back = 0.42 * kick * kick; barrel.position.set(0, PIVOT - sin(bow.pitch) * back, -cos(bow.pitch) * back);
      const see = phase === 'in' || phase === 'fuse'; if (dots) dots.visible = ring.visible = see; if (see) trace(time); if (phase === 'fuse' && (sparks -= dt) < 0) { sparks = 0.09; w.fx?.burst?.('sparks', Q.x - sin(bow.yaw) * cos(bow.pitch) * 0.8, Q.y + PIVOT + 0.75, Q.z - cos(bow.yaw) * cos(bow.pitch) * 0.8, { n: 4 }); }
      if (cam && (see || phase === 'fly') && !(cam.hands > 0)) { cam.yaw = wrap(cam.yaw + wrap(bow.yaw - cam.yaw) * (1 - exp(-4 * dt))); cam.pitch = calm(cam.pitch, see ? 1.06 : p.vy > 0 ? 0.3 : 0.55, dt, phase === 'fly' && p.vy > 0 ? 6 : 2.4); }
    },
    stop() { if (phase === 'fly') free(); else leave(); }, where: beside,
    dispose() { p.sink = 0; p.slip = 0; stopEach?.(); root?.classList.remove('is-aiming'); layer.remove(); css.remove(); group.removeFromParent(); dots?.removeFromParent(); dots?.dispose?.(); ring?.removeFromParent(); for (const o of geos) o.dispose?.(); },
  };
  return K;
}
