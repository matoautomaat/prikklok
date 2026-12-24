// WOLKENTUIN: the dragon at the tower door. 22 joints of half a metre follow each other: the head leads, the rest comes later, like a rope with muscles.
//   const a = F.make('dragon');   a.set(x, y, z, yaw) = where his head is (on the ground under it) and where he looks
//   a.wrap({ x, z, r, y, h })     he lies round a round tower: middle, half width, foot of it, how high he begins (2.6)      a.wrap(null) = free
//   a.play('idle' | 'coil' | 'sleep' | 'rise' | 'roar' | 'bow' | 'fly' | 'wake' | 'talk')      a.look, a.mood, a.glow, a.at('head' | 'face' | 'chest') as the others
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { ROW, DATA } from './folk_draw.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, sqrt, exp } = Math, TAU = PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), near = a => ((a + PI) % TAU + TAU) % TAU - PI, S = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const K = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * S((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const NS = 22, SEG = 0.52, FAT = i => { const s = i / (NS - 1), a = [[0, 0.25], [0.06, 0.275], [0.2, 0.355], [0.42, 0.345], [0.62, 0.27], [0.82, 0.17], [0.95, 0.095], [1, 0.06]]; for (let j = 1; j < a.length; j++) if (s <= a[j][0]) return a[j - 1][1] + (a[j][1] - a[j - 1][1]) * (s - a[j - 1][0]) / (a[j][0] - a[j - 1][0]); return 0.06; };
const EYE = [1.0, 0.78, 0.22];
const SETS = [['#FFFFFF', '#FFFFFF', '#3F9C8A', '#FFE9BC', '#FFE08A', '#D8605A', '#FFFFFF', '#FFF4DC'], ['#FFFFFF', '#FFFFFF', '#5A78C0', '#FFEBD0', '#FFC49A', '#D8605A', '#FFFFFF', '#FFF4DC'], ['#FFE7B0', '#FFFFFF', '#E0A02E', '#FFF1CC', '#FFD060', '#D8503A', '#FFFFFF', '#FFF4DC']];
const LONG = { roar: 2.6, bow: 3.4, rise: 2.4, wake: 2.6, talk: 2.4, nod: 1.6, wave: 2.6, laugh: 2.4, scared: 1.6, call: 2.6 };
// goals: how high the head, how far ahead, its turn, nod, tilt, the jaw, light in the eyes, how much the body swims
const H = 0, F = 1, HY = 2, HP = 3, HR = 4, JAW = 5, GLOW = 6, SWIM = 7, LOW = 8, NG = 9, FIRM = [9, 9, 16, 22, 16, 60, 10, 6, 6];
export function createDragons({ D }) {
  const B = D.extras.bones.dragon, REST = D.extras.folk.dragon.rest, I = Object.fromEntries(B.map((b, i) => [b[0], i])), V3 = THREE.Vector3, f = new V3(), u = new V3(), r = new V3(), q = new V3(), m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), e = new THREE.Euler(), c3 = new THREE.Color(), WORLD = B.map(() => new THREE.Matrix4());
  const MOVES = {
    sleep(g, t) { g[H] = 0.34 + sin(t * 0.9) * 0.015; g[F] = 0.3; g[HP] = 0.06; g[GLOW] = 0; g[SWIM] = 0.12; g[LOW] = 1; },
    wake(g, t) { const k = S((t - 0.6) / 1.4); g[H] = 0.34 + k * 1.9; g[HP] = 0.06 + K(t, [0.6, 0], [1.2, -0.4], [2.2, 0]); g[GLOW] = t < 0.3 ? 0 : t < 0.45 ? 0.8 : t < 0.6 ? 0.1 : 1; g[HR] = sin(t * 9) * 0.10 * S(1 - abs(t - 1.7)); g[JAW] = K(t, [0.7, 0], [1.2, 0.7], [1.9, 0]); },
    rise(g, t) { const k = K(t, [0, 0], [1.1, 1]); g[H] = 2.2 + k * 1.3; g[F] = -0.3 * k; g[HP] = 0.30 * k; g[SWIM] = 0.8; },
    roar(g, t) { const a = K(t, [0, 0], [0.6, 1], [0.8, 1], [1.05, 0]), b = K(t, [0.8, 0], [1.05, 1], [2.0, 1], [2.6, 0]); g[H] = 2.2 + a * 0.75 - b * 0.35; g[F] = -a * 0.7 + b * 1.0; g[HP] = -a * 0.45 + b * 0.02; g[HR] = b * sin(t * 21) * 0.05; g[HY] = b * sin(t * 17) * 0.04; g[JAW] = a * 0.15 + b * 1.05; g[GLOW] = 1 + b * 0.6; g[SWIM] = 1; },
    bow(g, t) { const k = K(t, [0, 0], [1.4, 1], [2.6, 1], [3.4, 0]); g[H] = 2.2 - k * 1.75; g[F] = k * 0.9; g[HP] = k * 0.32; g[GLOW] = 1 - k * 0.55; g[SWIM] = 0.4; },
    talk(g, t) { g[JAW] = max(0, sin(t * 9 + sin(t * 4) * 2)) * 0.45; g[HP] = sin(t * 3.4) * 0.07; g[HR] = sin(t * 1.4) * 0.07; },
    laugh(g, t) { const b = abs(sin(t * 7)); g[JAW] = 0.35 + b * 0.35; g[H] = 2.25 + b * 0.10; g[HP] = -0.22 + b * 0.08; }, scared(g, t) { g[H] = 2.7; g[F] = -0.8; g[HR] = sin(t * 30) * 0.02; g[JAW] = 0.3; g[GLOW] = 1.3; }, nod(g, t) { g[HP] = max(0, sin(t * 6)) * 0.35; }, wave(g, t) { g[HR] = sin(t * 5) * 0.18; }, call(g, t) { g[H] = 2.6; g[HP] = -0.3; g[JAW] = max(0, sin(t * 4)) * 0.7; },
    fly(g, t) { g[H] = 0; g[F] = 0; g[HP] = sin(t * 1.3) * 0.06; g[HR] = sin(t * 0.9) * 0.12; g[SWIM] = 1.6; },
  };
  const SOLE = {}, soles = n => SOLE[n] ||= (() => { // the outermost points of a foot, seen from its knee
    const Q = D.parts.dragon, b = I[n + '2'], R = REST[b], L = []; for (let i = 0; i < Q.v; i++) if (Q.J[i * 4] === b && Q.W[i * 4] > 200) L.push([Q.P[i * 3] - R[0], Q.P[i * 3 + 1] - R[1], Q.P[i * 3 + 2] - R[2]]); const out = new Set(); for (let i = 0; i < 18 && L.length; i++) { const a = i * 2.4, y = -0.95 + i / 18, h = Math.sqrt(1 - y * y); let best = L[0], m = -9; for (const p of L) { const d = p[0] * cos(a) * h + p[1] * y + p[2] * sin(a) * h; if (d > m) { m = d; best = p; } } out.add(best); } return [...out]; })();
  function make({ variant = 0, size = 1 } = {}) {
    D.lot('dragon'); const g = new Float64Array(NG), k = new Float64Array(NG), v = new Float64Array(NG), J = Array.from({ length: NS }, () => new V3()), JV = J.map(() => new V3()), T = J.map(() => new V3()), trail = [], way = { p: new Float64Array(12), v: new Float64Array(12) }; let ups = J.map(() => new V3(0, 1, 0));
    const P = { kind: 'dragon', kindKey: 'dragon', variant, size, slot: D.slot(), height: 3 * size, x: 0, y: 0, z: 0, yaw: 0, px: 0, pz: 0, vx: 0, vz: 0, on: true, seen: false, d: 0, shown: 1, reach: 2.2, wide: 8 * size, move: 'idle', was: 'idle', t: 0, end: 0, then: null, speed: 1, life: 0, eye: null, says: false, fresh: true, born: true, age: 0, round: null, glow_: 1, legs: {} };
    { const rows = D.rows, o = P.slot * ROW * 4; rows.fill(0, o, o + ROW * 4); SETS[variant % SETS.length].forEach((h, i) => { c3.set(h); if (i === 4) c3.multiplyScalar(1.7); rows.set([c3.r, c3.g, c3.b], o + DATA + i * 4); }); rows.set([1, 0.8, 0.5, 1], o + DATA + 36); }
    // where joint i would like to be
    function goal(i, dt) {
      const s = i * SEG * size, t = P.life, sw = k[SWIM], hx = P.x + sin(P.yaw) * k[F] * size, hz = P.z + cos(P.yaw) * k[F] * size, hy = P.y + k[H] * size, o = T[i], thick = FAT(i) * size, w = P.round;
      if (P.move === 'fly') { let left = s, a = trail.length - 1; o.set(P.x, P.y, P.z); while (a > 0 && left > 0) { const n = trail[a], b = trail[a - 1], l = n.distanceTo(b); if (l >= left) { o.copy(n).lerp(b, left / l); left = 0; } else { left -= l; a--; o.copy(b); } } if (left > 0) { const b = trail[0] || o; o.set(b.x - sin(P.yaw) * left, b.y, b.z - cos(P.yaw) * left); } const amp = min(1, s / 2) * 0.42 * size; o.y += sin(t * 2.2 - s * 0.95 / size) * amp; o.x += cos(P.yaw) * sin(t * 1.5 - s * 0.7 / size) * amp * 0.8; o.z -= sin(P.yaw) * sin(t * 1.5 - s * 0.7 / size) * amp * 0.8; return; }
      if (w) { // the neck comes from the tower, the body lies round it and goes down
        const R = w.r + 0.42 * size, a0 = atan2(P.x - w.x, P.z - w.z), dir = w.dir || 1, neck = 3.1 * size, top = (w.y ?? P.y) + (w.h ?? 2.6) * size, len = (NS - 1) * SEG * size - neck, at = l => { const a = a0 + dir * (0.55 + l / R), h2 = top + ((w.y ?? P.y) + 0.36 * size - top) * S(l / len * 1.05); return q.set(w.x + sin(a) * R, h2 + sin(l * 1.1 - t * 0.7) * 0.08 * sw, w.z + cos(a) * R); };
        if (s >= neck) { o.copy(at(s - neck)); return; } const b = s / neck, c = 1 - b, e1 = at(0).clone(); const c1x = hx - sin(P.yaw) * 1.1 * size, c1y = hy + 0.35 * size, c1z = hz - cos(P.yaw) * 1.1 * size, a = a0 + dir * 0.55, tx = cos(a) * dir, tz = -sin(a) * dir, c2x = e1.x - tx * 1.2 * size + sin(a) * 0.3, c2y = e1.y + 0.55 * size, c2z = e1.z - tz * 1.2 * size + cos(a) * 0.3, w0 = c * c * c, w1 = 3 * c * c * b, w2 = 3 * c * b * b, w3 = b * b * b;
        o.set(hx * w0 + c1x * w1 + c2x * w2 + e1.x * w3, hy * w0 + c1y * w1 + c2y * w2 + e1.y * w3 + sin(t * 1.1 - s) * 0.05 * sw, hz * w0 + c1z * w1 + c2z * w2 + e1.z * w3); return;
      }
      // free on the ground: the neck stands like an S, the body lies in a ring behind it
      const neck = 3.0 * size, sy = sin(P.yaw), cy = cos(P.yaw), R = 1.45 * size; let lx, ly, lz; const zc = -2.2 * size;
      if (s < neck) { const b = s / neck, c = 1 - b, w0 = c * c * c, w1 = 3 * c * c * b, w2 = 3 * c * b * b, w3 = b * b * b, g0 = thick; lx = 0 * w0 + 0 * w1 + 0.9 * size * w2 + R * w3; lz = 0 * w0 - 0.9 * size * w1 + (zc + 1.6 * size) * w2 + zc * w3; ly = (hy - P.y) * w0 + (hy - P.y) * 1.08 * w1 + max(g0, (hy - P.y) * 0.10) * w2 + g0 * w3; }
      else { const a = (s - neck) / R, r2 = R + 0.16 * size * a * 0.6; lx = cos(a) * r2; lz = zc - sin(a) * r2; ly = thick + max(0, sin(a * 2.4 - t * 0.8)) * 0.16 * size * sw * (1 - i / NS) + (a > 5.2 ? 0.45 * size * S((a - 5.2) / 1.2) : 0); }
      o.set(hx + cy * lx + sy * lz, P.y + ly, hz - sy * lx + cy * lz);
    }
    function put(M, b, W) { const o = P.slot * ROW * 4 + b * 16, a = REST[b]; m.copy(W); const n = m.elements; for (let i = 0; i < 12; i++) M[o + i] = n[i]; M[o + 12] = n[12] - (n[0] * a[0] + n[4] * a[1] + n[8] * a[2]); M[o + 13] = n[13] - (n[1] * a[0] + n[5] * a[1] + n[9] * a[2]); M[o + 14] = n[14] - (n[2] * a[0] + n[6] * a[1] + n[10] * a[2]); M[o + 15] = 1; }
    const swing = (i, to, firm, dt, soft = 0.4) => { way.v[i] += ((to - way.p[i]) * firm - way.v[i] * 2 * soft * sqrt(firm)) * dt; return (way.p[i] += way.v[i] * dt); };
    const hang = (b, p, x, y, z) => { const W = WORLD[I[b]]; e.set(x, y, z, 'YXZ'); m2.makeRotationFromEuler(e); const a = REST[I[b]], c = REST[I[p]]; m3.makeTranslation(a[0] - c[0], a[1] - c[1], a[2] - c[2]); W.copy(WORLD[I[p]]).multiply(m3).multiply(m2); put(D.rows, I[b], W); }; // a bone on another one, turned a little
    function pose(dt) {
      P.life += dt; P.t += dt * P.speed; const t = P.life; g.fill(0); g[H] = 2.2 + sin(t * 0.8) * 0.06; g[GLOW] = 1; g[SWIM] = 0.6; g[HY] = sin(t * 0.37) * 0.22; g[HR] = sin(t * 0.5) * 0.05; g[HP] = sin(t * 0.8 + 1) * 0.03 + 0.12; const mv = MOVES[P.move]; mv?.(g, P.t); if (P.says) g[JAW] = max(g[JAW], max(0, sin(t * 11 + sin(t * 5) * 2)) * 0.4);
      if (P.end && P.t > P.end) { const then = P.then; P.end = 0; P.then = null; P.play(P.was); then?.(); }
      if (P.eye && P.move !== 'sleep') { const j = J[0], dx = P.eye[0] - j.x, dz = P.eye[2] - j.z, y = near(atan2(dx, dz) - P.yaw); if (abs(y) < 2.1) { g[HY] = clamp(y, -1.1, 1.1); g[HP] = g[HP] * 0.4 - clamp(atan2(P.eye[1] - j.y, max(0.5, hypot(dx, dz))), -0.9, 0.7); } }
      if (P.fresh) { k.set(g); v.fill(0); } const n = min(6, Math.ceil(dt / 0.02)), h = dt / n; for (let a = 0; a < n; a++) for (let i = 0; i < NG; i++) { v[i] += ((g[i] - k[i]) * FIRM[i] - v[i] * 1.7 * sqrt(FIRM[i])) * h; k[i] += v[i] * h; }
      if (P.move === 'fly') { const l = trail.at(-1); if (!l || l.distanceTo(q.set(P.x, P.y, P.z)) > 0.15) { trail.push(new V3(P.x, P.y, P.z)); if (trail.length > 110) trail.shift(); } } else trail.length = 0;
      for (let i = 0; i < NS; i++) goal(i, dt);
      if (P.fresh) { for (let i = 0; i < NS; i++) { J[i].copy(T[i]); JV[i].set(0, 0, 0); } P.fresh = false; }
      const ground = P.move === 'fly' ? -1e9 : P.y; for (let a = 0; a < n; a++) for (let i = 0; i < NS; i++) { const w = P.move === 'fly' ? 90 : 46 - i * 1.4, j = J[i], s = JV[i]; q.subVectors(T[i], j).multiplyScalar(w).addScaledVector(s, -1.75 * sqrt(w)); s.addScaledVector(q, h); j.addScaledVector(s, h); }
      for (let i = 1; i < NS; i++) { q.subVectors(J[i], J[i - 1]); const l = q.length() || 1; J[i].copy(J[i - 1]).addScaledVector(q, SEG * size / l); const low = ground + FAT(i) * size * 0.92; if (J[i].y < low) J[i].y = low; }
      const M = D.rows; let mx = 0, my = 0, mz = 0; u.set(0, 1, 0);
      const HD = new THREE.Matrix4().makeRotationFromEuler(e.set(k[HP], P.yaw + k[HY], k[HR], 'YXZ')); f.setFromMatrixColumn(HD, 2);
      for (let i = 0; i < NS; i++) {
        const a = J[max(0, i - 1)], b = J[min(NS - 1, i + 1)]; if (i === 0) { q.subVectors(J[0], J[1]).normalize(); q.lerp(f, 0.35).normalize(); } else q.subVectors(a, b).normalize(); const d = u.dot(q); u.addScaledVector(q, -d).normalize(); const flat = 1 - abs(q.y); r.set(0, 1, 0).addScaledVector(q, -q.y); if (r.lengthSq() > 0.02) u.lerp(r.normalize(), 0.35 + 0.5 * flat).normalize(); r.crossVectors(u, q).normalize(); u.crossVectors(q, r);
        const breath = 1 + sin(t * 1.5) * 0.022 * (i > 2 && i < 10 ? 1 : 0); WORLD[i].makeBasis(r, u, q); const W = WORLD[i], E = W.elements; for (let c = 0; c < 11; c++) E[c] *= size; E[12] = J[i].x; E[13] = J[i].y; E[14] = J[i].z; m3.copy(W); const n2 = m3.elements; for (let c = 0; c < 8; c++) n2[c] *= breath; put(M, i, m3); mx += J[i].x; my += J[i].y; mz += J[i].z;
      }
      P.mx = mx / NS; P.my = my / NS; P.mz = mz / NS;
      { const W = WORLD[I.head]; q.set(REST[I.head][0], REST[I.head][1], REST[I.head][2]).applyMatrix4(WORLD[0]); W.copy(HD); for (let c = 0; c < 11; c++) W.elements[c] *= size; W.setPosition(q); put(M, I.head, W); hang('jaw', 'head', k[JAW] * 0.62 + 0.02, 0, 0); }
      const turning = near(P.yaw + k[HY] - (P.hw ?? P.yaw)) / max(dt, 0.01); P.hw = P.yaw + k[HY]; for (const [s, i] of [['l', 0], ['r', 4]]) { const sd = s === 'l' ? 1 : -1; hang(`w${s}1`, 'head', swing(i, sin(t * 1.4 + sd) * 0.16 - k[JAW] * 0.2, 20, h * n), swing(i + 1, sin(t * 1.1 + sd * 0.7) * 0.14 - clamp(turning * 0.25, -0.6, 0.6), 18, h * n), 0); hang(`w${s}2`, `w${s}1`, swing(i + 2, sin(t * 1.4 + sd - 1) * 0.30, 14, h * n), swing(i + 3, sin(t * 1.1 + sd * 0.7 - 1) * 0.28 - clamp(turning * 0.35, -0.8, 0.8), 12, h * n), 0); }
      for (const [n2, i] of [['fl', 4], ['fr', 4], ['bl', 12], ['br', 12]]) { const sd = n2[1] === 'l' ? 1 : -1, up = (J[i].y - ground) / size, swim = P.move === 'fly' ? sin(t * 2.2 - i * 0.5 + sd) * 0.35 + 0.5 : 0, c = P.legs[n2] ||= { f: NaN, w: 0 }; let want = P.round ? 0.75 : clamp(1 - (up - 0.34) / 0.62, 0, 1);
        const bend = fold => { hang(n2 + '1', 'b' + i, swim + fold * 0.15 + sin(t * 0.9 + i + sd) * 0.03, 0, sd * fold * 1.02); hang(n2 + '2', n2 + '1', swim * 0.8, 0, -sd * fold * 0.72); }, low = () => { const E = WORLD[I[n2 + '2']].elements; let y = 9; for (const [a, b, d] of soles(n2)) y = min(y, E[1] * a + E[5] * b + E[9] * d + E[13]); return y; };
        if (c.w > want + 0.1) want = c.w - 0.1; bend(want); if (!P.round && up < 1.4) for (let j = 0; j < 14 && low() < ground + 0.01; j++) bend(want += 0.05); c.w = want; // the foot stands on the ground, never in it: bend further until it does
        c.f = c.f === c.f ? c.f + (want - c.f) * min(1, dt * 14) : want; bend(c.f); if (!P.round && c.f < want && low() < ground - 0.03) bend(c.f = want); }
      const o = P.slot * ROW * 4 + DATA; M[o + 7] = k[GLOW] * P.glow_; { const shut = P.move === 'sleep' ? 1 : P.life % 5.3 < 0.16 ? 1 : 0; P.lid = (P.lid ?? shut) + (shut - (P.lid ?? shut)) * min(1, dt * (shut && P.move !== 'sleep' ? 40 : 9)); const l = P.lid, q = 0.62 * l; for (let i = 0; i < 3; i++) { const skin = M[o + 8 + i] * q; M[o + 4 + i] = skin + (1 - l) * EYE[i]; M[o + i] = skin + (1 - l) * 0.02; } M[o + 7] *= 1 - l; } // the lids: eye and pupil take the colour of the skin
    }
    Object.assign(P, {
      set(x, y, z, yaw) { if (P.born || hypot(x - P.x, y - P.y, z - P.z) > 4) P.fresh = true; P.born = false; P.x = x; P.y = y; P.z = z; if (yaw !== undefined) P.yaw = yaw; return P; }, wrap(o) { P.round = o; P.fresh = true; return P; },
      play(m1, { once = false, then = null, speed = 1 } = {}) { if (m1 === 'coil' || m1 === 'guard' || m1 === 'float') m1 = 'idle'; if (m1 === P.move && !once && !P.end) return P; if (once) { if (!P.end) P.was = P.move; P.end = LONG[m1] || 2; P.then = then; } else { P.end = 0; P.then = null; } if ((m1 === 'fly') !== (P.move === 'fly')) trail.length = 0; P.move = m1; P.t = 0; P.speed = speed; return P; },
      look(x, y, z) { P.eye = x === null || x === undefined ? null : typeof x === 'object' ? [x.x, x.y, x.z] : [x, y, z]; return P; }, fade(a) { P.shown = clamp(a, 0, 1); return P; }, glow(a) { P.glow_ = a; return P; }, mood() { return P; }, talk(on = true) { P.says = !!on; return P; }, show(on = true) { P.on = !!on; return P; }, update() {},
      at(n) { const l = n === 'face' ? [0, 0.05, 1.1] : n === 'head' ? [0, 0.75, 0.3] : null; if (l) { q.set(l[0], l[1], l[2]).applyMatrix4(WORLD2()); return { x: q.x, y: q.y, z: q.z }; } const j = J[n === 'chest' ? 4 : 0]; return { x: j.x, y: j.y, z: j.z }; }, joints: J, remove() { const i = P.list?.indexOf(P) ?? -1; if (i >= 0) P.list.splice(i, 1); if (P.on !== null) D.drop(P.slot); P.on = null; }, tick: pose,
    });
    const WORLD2 = () => { const o = P.slot * ROW * 4 + I.head * 16, a = REST[I.head]; m2.fromArray(D.rows, o); m2.multiply(m3.makeTranslation(a[0], a[1], a[2])); return m2; };
    return P;
  }
  return { make };
}
