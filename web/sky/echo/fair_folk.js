// WOLKENTUIN, the fair: who walks about, who stands behind the counters, and the small text balloons. Walkers go round as a pure function of the clock,
// so everybody meets the same people at the same place. Figures: folk.js.
//   const L = createFolks(X, clock)     L.update(dt, t), L.say({ x, y, z } | actor, key, seconds), L.dispose()
import { balloonRoom } from './tales/clear.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createFolk } from './folk.js';
import { STALLS } from '../places/fair.js';
import { AT } from '../places/fair_rides.js';

const { sin, cos, PI, hypot, atan2, floor } = Math, TAU = PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// a walk: a closed line, made round at the corners, walked at v metres a second
function walk(pts, v, phase) {
  const n = pts.length, L = [], N = 24 * n; for (let i = 0; i < N; i++) { const u = i / N * n, j = floor(u), f = u - j, q = k => pts[(j + k + n) % n], [a, b, c, d] = [q(-1), q(0), q(1), q(2)], at = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); L.push([at(0), at(1), 0]); }
  let s = 0; for (let i = 0; i < N; i++) { const a = L[i], b = L[(i + 1) % N]; a[2] = s; s += hypot(b[0] - a[0], b[1] - a[1]); }
  return (t, o) => { const q = (((t * v + phase * s) % s) + s) % s; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (L[m][2] <= q) a = m; else b = m; } const A = L[a], B = L[(a + 1) % N], l = (a + 1 < N ? B[2] : s) - A[2] || 1, k = (q - A[2]) / l; o.x = A[0] + (B[0] - A[0]) * k; o.z = A[1] + (B[1] - A[1]) * k; o.yaw = atan2(B[0] - A[0], B[1] - A[1]); return o; };
}
// where the keeper stands: beside the middle, up, back, turned
const BEHIND = { rings: [2.62, 0, 0.7, -0.25], noodles: [0.86, 0.28, -0.76], fish: [0.3, 0.28, -0.78], lanterns: [0.1, 0.28, -0.6], buns: [0.2, 0.28, -0.74], gifts: [0.4, 0.28, -0.72] };
const round = (x, z, r, n = 8, d = 1) => Array.from({ length: n }, (_, i) => [x + r * sin(d * i / n * TAU), z + r * cos(d * i / n * TAU)]);

export function createFolks(X, clock) {
  const { w, me, C, ui, t } = X, V = new THREE.Vector3(), layer = ui.layer?.('fr-layer') || X.root, css = document.createElement('style'), talks = [], hang = balloonRoom(); let F = null, gone = false;
  css.textContent = '.fr-b{position:absolute;left:0;top:0;max-width:min(60vw,260px);padding:7px 13px 8px;border-radius:17px;background:rgba(255,252,243,.95);color:#3b3344;font:500 16px/1.3 var(--serif,serif);text-align:center;box-shadow:0 3px 14px rgba(40,40,80,.22);opacity:0;transition:opacity .2s;pointer-events:none;will-change:transform}.fr-b.is-on{opacity:1}.fr-b::after{content:"";position:absolute;left:calc(50% + var(--tail,0px));bottom:-6px;width:12px;height:12px;margin-left:-6px;background:inherit;transform:rotate(45deg);border-radius:3px}'; document.head.append(css);
  const [sx, sz] = AT.square, tag = [[-13, 24], [-20, 27], [-23, 20], [-17, 16.6], [-12.6, 19], [-16, 23]], errand = [[-2.4, 34], [-2.6, 27], [-3.4, 12], [-7.4, 2], [-17.4, -1], [-10, -8.6], [-6.6, 3], [3.4, 12], [2.6, 27], [2.4, 34], [0, 37]], walkers = [walk(tag, 2.7, 0), walk(tag, 2.7, 0.055), walk(tag, 2.7, 0.12), walk(errand, 2.3, 0.4), walk([[2.3, 36], [2.4, 26], [2.6, 12], [0, 8.4], [-2.6, 12], [-2.4, 26], [-2.3, 36], [0, 39.4]], 0.95, 0), walk([[-2.9, 28], [-2.7, 14], [-4, 6], [-8.6, -1], [-6, -9.4], [0, -12], [6.4, -9], [8.8, -1], [4.2, 6.2], [2.9, 14], [2.9, 28], [0, 30.6]], 0.85, 0.35), walk(round(sx, sz, 7.4, 8), 0.8, 0.1), walk(round(sx, sz, 8.8, 9, -1), 0.9, 0.55), walk([[-11, -1.4], [-17, 1.4], [-19.6, 9.8], [-25, 13.8], [-31, 14.4], [-24, 12], [-18.4, 7], [-13, -2.6]], 0.85, 0.2), walk([[11, -1.4], [17, 1], [20.6, 8.6], [27, 13.4], [33, 15], [27.6, 15.4], [18.8, 10], [14, 0.4]], 0.9, 0.7), walk([[0.9, -15], [1.1, -23], [0, -25], [-1.1, -23], [-1, -15], [0, -13.4]], 0.7, 0.4), walk([[10, -10], [26, -11.4], [34, -9.4], [36, -8.2], [26, -9.6], [11, -8]], 0.9, 0.15)];
  const stand = [[-19.2, 8.2, -2.0, 'wave'], [-20.4, 9.6, -2.1, 'idle'], [3.0, -23.0, 2.9, 'idle'], [19.6, 7.4, 1.8, 'wave'], [35.2, 14.6, 1.2, 'point'], [-24.4, -14.0, -2.2, 'idle']], A = [], K = [], O = {};
  const ready = (async () => { const f = await createFolk({ w, look: w.look, kinds: ['visitor', 'keeper'] }); if (gone) return f.dispose(); F = f; walkers.forEach((go, i) => { const a = F.make('visitor', { variant: i < 3 ? 2 + i * 4 : i, size: i < 3 ? 0.94 + i * 0.05 : 1 }); A.push({ a, go }); }); stand.forEach(([x, z, yaw, act], i) => { const a = F.make('visitor', { variant: i + 9 }); a.set(x, C.solids[0].top(x, z), z, yaw); A.push({ a, act, x, z, wait: i * 1.7, seen: 0 }); }); STALLS.forEach(([key, x, z], i) => { const s = x < 0 ? 1 : -1, a = F.make('keeper', { variant: i }), [lx, ly, lz, turn = 0] = BEHIND[key]; a.set(x + s * lz, ly, z - s * lx, s * PI / 2 + turn); K.push({ a, key, x, z, said: 0 }); });
    // who sits: on the benches, two by two, one eats, one looks at the wheel
    C.fair.benches.forEach(([x, z, yaw], i) => { const y = C.solids[0].top(x, z), c = cos(yaw), s = sin(yaw); for (const q of i % 3 === 1 ? [-0.36, 0.38] : [i % 2 ? 0.3 : -0.3]) { const a = F.make('visitor', { variant: i * 2 + (q > 0 ? 1 : 0) }); a.set(x + c * q + s * 0.05, y, z - s * q + c * 0.05, yaw); a.play('sit'); A.push({ a, act: 'idle', x: x + c * q + s * 0.05, z: z - s * q + c * 0.05, wait: 0, seen: 0, sits: true }); } }); })().catch(e => console.warn('fair: without visitors', e?.message));
  const L = {
    ready, get F() { return F; }, get walkers() { return A; }, get keepers() { return K; }, hide: null,
    say(who, key, sec = 2.4) { const e = document.createElement('div'); e.className = 'fr-b'; e.textContent = t(key); layer.append(e); talks.push({ who, e, T: sec, t: 0 }); if (talks.length > 3) talks[0].T = 0; },
    update(dt, T, { busy } = {}) {
      if (!F) return; const h = (x, z) => C.solids[0].top(x, z);
      for (const o of A) { const { a } = o; if (o.go) { o.go(T, O); a.set(O.x, h(O.x, O.z), O.z, O.yaw); } else { O.x = o.x; O.z = o.z; if ((o.wait -= dt) < 0) { o.wait = 5 + (o.x * 7 % 3 + 3) % 3; if (o.act !== 'idle') a.play(o.act, { once: true }); } } const d = hypot(O.x - me.x, O.z - me.z); if (d < 5 && !busy) { a.look(me.x, me.y + 1.2, me.z); if (!o.seen) { o.seen = 1; if (!o.go && !o.sits) a.play('wave', { once: true }); } } else { a.look(null); if (d > 12) o.seen = 0; } }
      if (busy) for (const b of talks) b.T = Math.min(b.T, 0); // you play already: nobody asks you any more
      for (const k of K) { const d = hypot(k.x - me.x, k.z - me.z), on = busy === 'stall.' + k.key; k.a.show(!on || k.key === 'gifts'); if (d < 5) k.a.look(me.x, me.y + 1.2, me.z); else k.a.look(null); if (d < 3.4 && !busy && !k.said) { k.said = 1; k.a.play('wave', { once: true }); L.say(k.a, k.key === 'noodles' || k.key === 'buns' ? 'fair.s.eat' : 'fair.s.play', 2.2); } if (d > 14) k.said = 0; }
      F.update(dt);
    },
    draw(dt) { const W = innerWidth, H = innerHeight; for (let i = talks.length - 1; i >= 0; i--) { const b = talks[i]; b.T = b.who.shadow ? Math.min(b.T, 0) - dt : b.T - dt; b.t += dt; if (b.T < -0.3) { b.e.remove(); talks.splice(i, 1); continue; } const q = b.who.at ? b.who.at('head') : b.who; V.set(q.x, q.y + 0.28, q.z).project(w.camera); const on = b.T > 0 && b.t > 0.05 && V.z < 1; b.e.classList.toggle('is-on', on); if (V.z >= 1) continue; const hw = b.e.offsetWidth / 2 + 8; hang(b.e, clamp((V.x + 1) / 2 * W, hw, W - hw), clamp((1 - V.y) / 2 * H - 12, b.e.offsetHeight + 60, H - 190), (1 - V.y) / 2 * H, W); } },
    dispose() { gone = true; F?.dispose(); css.remove(); for (const b of talks) b.e.remove(); },
  }; void clock; return L;
}
