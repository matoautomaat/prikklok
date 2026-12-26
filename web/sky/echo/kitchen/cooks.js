// WOK TOGETHER: the cooks. The same figures as everywhere (people.js), with a white hat with a band in their own colour, an apron, and arms that do
// what the state says: carry, chop, wash, spray. The state decides, this only shows it.
//   const K = createCooks(X, stage)      X: { w, at, tier, reduced }
//   K.set([{ look, color, me }])         one per cook; somebody who stays keeps his body
//   K.pose(S, drawn, dt, t)              drawn[c] = { x, z, yaw }: where he stands in this picture. Also tells the stage (stage.drawn)
//   K.remove()                           they are gone; set() may come again
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { newRunner } from '../../sim.js';
import { FLOOR } from './plan.js';
import { make } from './shapes.js';
import { HOLD } from './stage.js';

const { PI, sin, cos, sqrt, max, min, abs, exp, hypot } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), LAYER = 5, OFF = ['head', 'face', 'back'], UPPER = 0.222, FORE = 0.265;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), qt = () => new THREE.Quaternion(), AX = v3(1, 0, 0), AZ = v3(0, 0, 1), DOWN = { l: v3(cos(0.8727), -sin(0.8727), 0), r: v3(-cos(0.8727), -sin(0.8727), 0) }, q0 = qt(), q1 = qt(), q2 = qt(), q3 = qt(), v0 = v3(), v1 = v3(), v2 = v3(), v4 = v3(), pole = v3(), M = new THREE.Matrix4();

// an arm that reaches for a point (as in resto_kitchen.js). T: to his left, up, ahead; k: how much
function reach(by, s, T, k) {
  const up = by['upperarm_' + s], fore = by['forearm_' + s], hand = by['hand_' + s], fing = by['fingers_' + s]; if (!up || !fore || !hand || k < 0.01) return; v0.set(0, 0, 0); q0.identity(); for (const n of ['hips', 'spine', 'chest', 'shoulder_' + s]) { const b = by[n]; if (!b) return; v0.add(v1.copy(b.position).applyQuaternion(q0)); q0.multiply(b.quaternion); } v0.add(v1.copy(up.position).applyQuaternion(q0));
  v1.set(T[0], T[1], T[2]).sub(v0); const d = clamp(v1.length(), 0.1, UPPER + FORE - 0.004), c = (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d); v1.normalize(); pole.set(s === 'l' ? 0.7 : -0.7, -1, -0.35); pole.addScaledVector(v1, -pole.dot(v1)).normalize(); v2.copy(v1).multiplyScalar(c).addScaledVector(pole, sqrt(max(0, 1 - c * c))); v4.copy(v1).multiplyScalar(d).addScaledVector(v2, -UPPER).normalize();
  q1.setFromUnitVectors(DOWN[s], v2); q2.setFromUnitVectors(DOWN[s], v4); fore.quaternion.slerp(q3.copy(q1).invert().multiply(q2), k); up.quaternion.slerp(q0.invert().multiply(q1), k); hand.quaternion.slerp(q2.identity(), k); fing?.quaternion.slerp(q2.setFromAxisAngle(AZ, (s === 'l' ? -1 : 1) * 0.8), k);
}

// the hat (its foot at 0) and the two halves of the apron (0: the middle of the body)
const hat = color => { const S = make(), r = 0.125; S.turn([[r, 0], [r * 1.05, 0.075]], 12, color, 0); S.turn([[r * 1.0, 0.07], [r * 1.12, 0.12], [r * 1.62, 0.17], [r * 1.72, 0.235], [r * 1.35, 0.30], [r * 0.6, 0.325], [0.001, 0.325]], 12, '#fffaf0', 0); return S; };
const cloth = (w0, w1, y0, y1, z0, z1, color, edge) => { // a bent sheet before the body, wider or narrower at its foot
  const S = make(), n = 6, p = (i, y, w, z, h) => { const a = (i / n - 0.5) * 2; return [a * w, y, z - a * a * h]; };
  const face = (l, f, col) => S.quad(...l.map(q => S.p(q[0], q[1], q[2], q[0] * 3 * f, 0.25, f, col, 0)));
  for (let i = 0; i < n; i++) { const a = p(i, y0, w0, z0, 0.10), b = p(i + 1, y0, w0, z0, 0.10), c = p(i + 1, y1, w1, z1, 0.09), d = p(i, y1, w1, z1, 0.09); face([a, b, c, d], 1, color); face([b, a, d, c], -1, color); if (edge) { const e = (q, k) => [q[0], q[1] + k, q[2] + 0.004]; face([e(a, 0), e(b, 0), e(b, 0.04), e(a, 0.04)], 1, edge); } }
  return S;
};

export function createCooks(X, stage) {
  const { w, at = { x: 0, y: 0, z: 0, yaw: 0 }, reduced = false } = X, low = (X.tier || w.look?.tier) === 'low', list = [], GROUND = { look: 'wood', cx: 0, cy: 0, cz: 0 }, place = {}; let served = 0, glad = 0;
  const world = (x, y, z, o) => { const c = cos(at.yaw || 0), s = sin(at.yaw || 0); o.x = at.x + x * c + z * s; o.y = at.y + y; o.z = at.z - x * s + z * c; return o; };

  // hat and apron hang on the bones; how high the hat sits follows from the shape of this head
  const bind = (c, n) => { const i = c.skeleton.bones.findIndex(b => b === c.bones[n]); return i < 0 ? null : v3().setFromMatrixPosition(M.copy(c.skeleton.boneInverses[i]).invert()); };
  const bare = K => { for (const o of K.on) { o.removeFromParent(); o.geometry.dispose(); } K.on.length = 0; K.model = null; };
  function dress(K) {
    bare(K); const c = K.c; K.model = c.model; const head = bind(c, 'head'), hips = bind(c, 'hips'), chest = bind(c, 'chest') || bind(c, 'spine'); if (!head || !hips || !chest) return; const put = (S, bone, x, y, z) => { const o = stage.mesh(S); o.name = 'cook_wear'; o.castShadow = o.receiveShadow = false; o.position.set(x, y, z); c.bones[bone].add(o); K.on.push(o); return o; };
    let top = head.y + 0.2, mid = head.z, n = 0; const p = c.head.geometry?.attributes?.position; if (p) { let lo = 9, hi = -9, zs = 0; for (let i = 0; i < p.count; i++) { v0.fromBufferAttribute(p, i); hi = max(hi, v0.y); lo = min(lo, v0.y); } for (let i = 0; i < p.count; i++) { v0.fromBufferAttribute(p, i); if (v0.y > hi - 0.08) { zs += v0.z; n++; } } if (Number.isFinite(hi) && hi > head.y) { top = hi; mid = n ? zs / n : head.z; } }
    K.top = top; const h = put(hat(K.color), 'head', 0, top - head.y - 0.045, mid - head.z - 0.055); h.rotation.x = -0.30; h.scale.setScalar(0.84);
    const front = K.front; put(cloth(0.155, 0.125, 0, 0.27, front, front + 0.015, '#fff8ea', ''), c.bones.chest ? 'chest' : 'spine', 0, (hips.y + 0.05) - chest.y, -chest.z); put(cloth(0.21, 0.165, -0.26, 0.07, front + 0.06, front + 0.005, '#fff8ea', K.color), 'hips', 0, 0, -hips.z);
  }
  function set(l) {
    while (list.length > l.length) { const K = list.pop(); bare(K); w.people.remove(K.id); }
    l.forEach((o, i) => { let K = list[i], look = { who: 'lan', palette: 0, umbrella: 0, ...o.look }; for (const k of OFF) delete look[k]; const s = JSON.stringify(look); if (K && K.look === s && K.color === o.color) { K.me = !!o.me; return; } if (K) { bare(K); w.people.remove(K.id); }
      const id = 'cook:' + i; let c = null; for (const q of [look, { who: 'lan', palette: i }]) { try { c = w.people.make(id, q); break; } catch (e) { console.warn('sky: a cook in plain clothes', e?.message || e); } } if (!c) return; c.root.userData.first = true; c.busy = true;
      K = list[i] = { id, c, look: s, color: o.color || '#e8503a', me: !!o.me, on: [], model: null, front: 0.17, p: newRunner(id), was: null, k: 0, work: 0, lean: 0, scare: 0, l: [0.17, 1, 0.3], r: [-0.17, 1, 0.3], X: { still: true, face: undefined, look: undefined, body: null } };
      K.X.body = () => { const by = c.bones, f = K.lean; if (abs(f) > 0.01) by.spine?.quaternion.multiply(q2.setFromAxisAngle(AX, f)); if (K.k > 0.01) { reach(by, 'l', K.l, K.k); reach(by, 'r', K.r, K.k); } };
    });
  }
  const what = h => (h ? h.k + (h.f || '') + (h.n ?? '') + (h.in?.length ?? '') : '');
  function pose(S, drawn, dt, t) {
    stage.drawn = drawn; dt = min(dt, 0.1); if ((S.served | 0) > served) glad = 1.4; served = S.served | 0; glad = max(0, glad - dt); const T = stage.time ?? t, e = 1 - exp(-dt * 16), hot = S.st?.some(q => q.f > 0);
    list.forEach((K, i) => {
      const c = K?.c, s = S.cooks?.[i], d = drawn?.[i] || s; if (!c || !s || !c.look) { if (c) c.root.visible = false; return; } /* no look: this person is still being fetched */ if (K.model !== c.model && c.model && c.skeleton) dress(K);
      const o = world(d.x, FLOOR, d.z, place), yaw = (d.yaw || 0) + (at.yaw || 0), p = K.p, a = at.yaw || 0, vx = s.vx || 0, vz = s.vz || 0; p.x = o.x; p.y = o.y; p.z = o.z; p.yaw = yaw; p.vx = vx * cos(a) + vz * sin(a); p.vz = -vx * sin(a) + vz * cos(a); p.vy = 0; p.ground = GROUND; GROUND.cx = o.x; GROUND.cy = o.y; GROUND.cz = o.z;
      const X_ = K.X, q = s.busy && s.s >= 0 ? S.pl?.[s.s] : null, chop = q?.kind === 'board', wash = q?.kind === 'sink', spray = s.busy && s.hold?.k === 'spray', now = what(s.hold); X_.x = o.x; X_.y = o.y; X_.z = o.z; X_.yaw = yaw;
      if (K.was !== null && K.was !== now && !reduced) c.squash = min(c.squash, -0.25); K.was = now;
      // where the hands want to be
      const L = K.l, R = K.r, to = (h, x, y, z) => { h[0] += (x - h[0]) * e; h[1] += (y - h[1]) * e; h[2] += (z - h[2]) * e; }; let k = 0, lean = clamp(s.dash > 0 ? 0.42 : 0, 0, 1);
      if (q && (chop || wash)) { // how far away the thing is, to his left and ahead
        k = 1; const dx = q.x - d.x, dz = q.z - d.z, sy = sin(d.yaw), cy = cos(d.yaw), side = clamp(dx * cy - dz * sy, -0.2, 0.2), far = clamp(dx * sy + dz * cy, 0.25, 0.6) - 0.09; lean = 0.24;
        if (chop) { const u = abs(cos(T * 6 * PI)) ** 0.8; to(L, side + 0.13, 1.0, far); R[0] = side - 0.10; R[1] = 1.02 + 0.2 * u; R[2] = far; } else { const u = T * 9; to(L, side + 0.10 + 0.04 * cos(u), 0.98, far + 0.05 * sin(u)); to(R, side - 0.10 + 0.05 * cos(u + 2), 0.98, far + 0.05 * sin(u + 2)); }
      } else if (s.hold) { k = 1; const pl = s.hold.k === 'plate' || s.hold.k === 'dirty', wide = spray ? 0.06 : pl ? 0.17 : 0.13, y = HOLD.up + (spray ? 0.14 : pl ? 0.0 : 0.03) + (!reduced && hypot(vx, vz) > 0.5 ? abs(sin(T * 11 + i)) * 0.03 : 0); to(L, wide, y, HOLD.ahead - (spray ? 0.02 : 0.05)); to(R, -wide, y + (spray ? 0.05 : 0), HOLD.ahead - (spray ? 0.1 : 0.05)); if (spray) lean = -0.10; }
      // a flame close by: he leans away from it, throws his arms up when they are empty, and hops
      let near = 0, away = 0; if (hot && !s.busy) S.st.forEach((v, j) => { const f = v.f > 0 && S.pl[j]; if (!f) return; const u = hypot(f.x - d.x, f.z - d.z), n = clamp((1.9 - u) / 0.7); if (n > near) { near = n; away = ((f.x - d.x) * sin(d.yaw || 0) + (f.z - d.z) * cos(d.yaw || 0)) / (u || 1); } }); K.scare += (near - K.scare) * (1 - exp(-dt * 8));
      if (near > 0) { lean -= 0.32 * near * away; if (!s.hold) { k = near; const u = reduced ? 0 : sin(T * 15 + i * 2) * 0.05; to(L, 0.27, 1.42 + u, 0.12); to(R, -0.27, 1.42 - u, 0.12); } } const hop = reduced ? 0 : K.scare * abs(sin(T * 8 + i)) * 0.09;
      K.k += (k - K.k) * (1 - exp(-dt * 20)); K.lean += (lean - K.lean) * e; X_.face = glad > 0 ? 'happy' : s.dash > 0 || spray ? 'firm' : hot ? 'wow' : chop || wash ? 'smile' : undefined;
      w.people.pose(c, p, o.x, o.y + hop, o.z, yaw, dt, t, X_); c.umb.visible = false;
      c.root.traverse(n => { if (n.layers.mask) n.layers.enable(LAYER); }); // look.js hides what is not painted yet (mask 0): that comes back by itself, and then it is ours in the next picture
      if (low && !c.isFar && !K.me && list.length > 2) w.people.detail(c, true);
    });
  }
  return { set, pose, get list() { return list; }, remove() { for (const K of list) if (K) { bare(K); w.people.remove(K.id); } list.length = 0; served = glad = 0; if (stage) stage.drawn = null; } };
}
