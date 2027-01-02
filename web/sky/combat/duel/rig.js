// SIVARRE'S BODY: from a row of numbers (a pose) to bones. No clips from a file: every joint is worked out in each picture, so that a blow can begin from wherever the
// last one ended, both feet stay where they stand on the ground, and the blade is exactly where it is drawn. All in the place of the figure itself: +z is where it looks,
// +x its own left, metres, y up. The mesh: art/sky/duel/build.py. What each number means: CH.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { loadPack } from '../../look.js';
import { unpack } from '../../people.js';
const { sin, cos, min, max, abs, hypot, PI, sqrt, acos, exp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), RAD = PI / 180;
// degrees and metres. az: 0 straight ahead, + to its own left. el: + up; a blade may go over the top (el beyond 90 points back)
export const CH = ['hx', 'hy', 'hz', 'hyaw', 'hp', 'hr', // the hips: aside, height (0 = upright), forward; turned, leaning forward, leaning to its left
  'tw', 'bend', 'lean', // the chest against the hips: turned, forward, to its left
  'ny', 'np', 'look', // the head: turned, down; look: how much it follows you by itself
  'ga', 'ge', 'gr', // the right hand, seen from the middle between the shoulders: az, el, how far
  'ba', 'be', // the blade: az, el
  'la', 'le', 'lr', 'two', // the left hand in the same way; two: 1 = it holds the hilt
  'lx', 'lz', 'lw', 'rx', 'rz', 'rw', // where the left and the right foot want to stand, and how far they turn out
  'heel', 'drop', // drop: 1 = the blade has left the hand
  'air', 'spin', 'flip']; // metres off the ground; degrees the whole figure has turned round; and head over heels
export const IX = Object.fromEntries(CH.map((k, i) => [k, i])), N = CH.length;
const ARM = V(sin(40 * RAD), -cos(40 * RAD), 0), UP = .62, FORE = .58, THIGH = .81, SHIN = .8215, GRIP = .125, MID = V(0, 2.60, -.01), BLADE = [.17, 2.48];
const TAIL = [['a', 30, .74], ['b', 92, 1.12], ['c', 150, 1.52], ['d', 210, 1.52], ['e', 268, 1.12], ['f', 330, .74]]; // as in build.py
export const reach = { hilt: BLADE[0], tip: BLADE[1] };
let coming = null, pack = null;
export const load = () => coming ||= loadPack(new URL('../../assets/beasts/sivarre.pack', import.meta.url).href).then(g => { const geo = {}; g.scene.traverse(o => { if (o.isMesh) { unpack(o.geometry); o.geometry.boundingSphere = new T.Sphere(V(0, 1.7, 0), 4); geo[o.name] = o.geometry; } }); return pack = { geo, bones: g.scene.userData.bones }; }).catch(e => { coming = null; throw e; });

const m3 = new T.Matrix4(), va = V(), vb = V(), vc = V();
const frame = (q, a, b) => { va.copy(a); vb.copy(b); vc.crossVectors(va, vb).normalize(); vb.crossVectors(vc, va); return q.setFromRotationMatrix(m3.makeBasis(va, vb, vc)); }; // a exactly, b as near as it goes
export const aim = (az, el, out) => out.set(sin(az * RAD) * cos(el * RAD), sin(el * RAD), cos(az * RAD) * cos(el * RAD));

export function createRig(look, { mirror = true } = {}) {
  const root = new T.Group(); root.name = 'beast_sivarre'; const { geo, bones: B } = pack, n = B.length, at = Object.fromEntries(B.map((b, i) => [b[0], i])), bind = B.map(b => V(b[2], b[3], b[4])), bones = B.map(b => { const o = new T.Bone(); o.name = b[0]; o.matrixAutoUpdate = false; root.add(o); return o; });
  const pos = bind.map(b => b.clone()), rot = bind.map(Q), one = V(1, 1, 1);
  const inv = bind.map(b => new T.Matrix4().makeTranslation(-b.x, -b.y, -b.z)), skeleton = new T.Skeleton(bones, inv);
  const paint = look.toon({ kind: 'metal', vertexColors: true, color: '#fefeff', gloss: .5, sheen: .3, rim: .8, tint: [1.15, 1.05, .98] }).clone(); paint.side = T.DoubleSide;
  const steel = look.toon({ kind: 'metal', vertexColors: true, color: '#fdfeff', rim: .7 }).clone(), light = new T.MeshBasicMaterial({ color: 0x9ffff0, toneMapped: false });
  const mesh = (k, m, shadow) => { const q = new T.SkinnedMesh(geo[k], m); q.bind(skeleton, new T.Matrix4()); q.castShadow = shadow; q.receiveShadow = true; q.frustumCulled = false; q.name = 'sivarre_' + k; root.add(q); return q; };
  const meshes = { body: mesh('body', paint, true), blade: mesh('blade', steel, true), light: mesh('light', light, false) };
  // fixed turns of the limbs as they lie in the mesh
  const Z = V(0, 0, 1), base = {}; for (const [k, s] of [['l', 1], ['r', -1]]) { const a = ARM.clone(); a.x *= s; const hinge = V().crossVectors(a, Z); base['arm_' + k] = frame(Q(), a, hinge).invert(); base['hand_' + k] = frame(Q(), a, Z).invert(); } base.leg = frame(Q(), V(0, -1, 0), V(1, 0, 0)).invert(); base.sword = frame(Q(), V(0, 1, 0), Z).invert();
  // ---- the cloth: chains that swing. Each point is pulled to where it would hang, falls, and never goes into a leg or the floor
  const chains = []; { for (const [k, deg, L] of TAIL) { const a = deg * RAD, d = V(.34 * sin(a), -1, .34 * cos(a)).normalize(), o = V(sin(a), 0, cos(a)), i = at[`coat_${k}0`]; chains.push({ i, n: 3, hold: at.hips, d, o, len: L / 3, soft: 30, drag: 5.5, heavy: 6, open: [.80, .62, .5], base: frame(Q(), d, o).invert(), coat: true }); }
    const p = [0, 1, 2, 3].map(j => bind[at['plume_' + j]]), end = p[3].clone().add(V(0, -.34, 0)); chains.push({ i: at.plume_0, n: 4, hold: at.head, pts: [...p, end], soft: 40, drag: 7, heavy: 3, open: [.90, .80, .72, .66] }); }
  for (const c of chains) { c.rest = Array.from({ length: c.n + 1 }, (_, j) => (c.pts ? c.pts[j].clone() : bind[c.i].clone().addScaledVector(c.d, c.len * j)).sub(bind[c.hold])); c.seg = c.rest.slice(1).map((r, j) => r.distanceTo(c.rest[j])); c.p = c.rest.map(() => V()); c.v = c.rest.map(() => V()); c.q = c.seg.map((_, j) => c.base || frame(Q(), c.rest[j + 1].clone().sub(c.rest[j]).normalize(), V(1, 0, 0)).invert()); }
  const S = { hips: V(), mid: V(), grip: V(), blade: V(0, 1, 0), edge: V(0, 0, 1), head: V(), chest: V(), foot: [V(), V()], stretch: 0, reachedBy: 0 };
  const qa = Q(), qb = Q(), qc = Q(), e = new T.Euler(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), dir = V(), pole = V(), hinge = V(), eul = (q, x, y, z) => q.setFromEuler(e.set(x, y, z, 'YXZ'));
  const off = (o, a, b, q) => o.subVectors(bind[a], bind[b]).applyQuaternion(q); // from bone b to bone a, turned
  // two bones from `from` to `to`; the joint between points along `pole`. -> how much too far it was
  function limb(a, b, from, to, l1, l2, pole, key) {
    dir.subVectors(to, from); let d = dir.length(); const most = (l1 + l2) * .9985, over = max(0, d - most); d = clamp(d, .05, most); dir.normalize(); v4.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (v4.lengthSq() < 1e-6) v4.set(0, 0, 1).addScaledVector(dir, -dir.z); v4.normalize(); hinge.crossVectors(v4, dir).normalize();
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = sqrt(1 - c * c); v1.copy(dir).multiplyScalar(c).addScaledVector(v4, s); pos[a].copy(from); pos[b].copy(from).addScaledVector(v1, l1); frame(rot[a], v1, hinge).multiply(base[key]); v2.copy(from).addScaledVector(dir, d).sub(pos[b]).normalize(); frame(rot[b], v2, hinge).multiply(base[key]); return over;
  }
  function hand(k, grip, D, s, give) { // the hand that holds something pointing along D at `grip`; or, with no D, a loose hand
    const sh = pos[at['upper_' + k]], P = pole.set(s * .55, -.62, -.45).applyQuaternion(give); v3.subVectors(grip, sh).normalize().addScaledVector(P, -.35).normalize(); const d = D || v4.copy(Z).applyQuaternion(rot[at.chest]); v3.addScaledVector(d, -v3.dot(d)); if (v3.lengthSq() < .01) v3.set(0, -1, 0).addScaledVector(d, d.y); v3.normalize();
    const h = at['hand_' + k]; frame(rot[h], v3, d).multiply(base['hand_' + k]); const wrist = pos[h].copy(grip).addScaledVector(v3, -GRIP); const over = limb(at['upper_' + k], at['fore_' + k], sh, wrist, UP, FORE, pole.set(s * .55, -.62, -.45).applyQuaternion(give), 'arm_' + k);
    if (over > 0) { wrist.copy(pos[at['fore_' + k]]).addScaledVector(v2, FORE); } return over;
  }
  // P: the pose. feet: [{ x, y, z, yaw, lift, pitch }] left and right, in the place of the figure. look: where it looks, or null. edge: which way the edge goes
  const cap = [], chestQ = Q(), fall = { on: false, tip: V(), flat: V(), el: 0, v: 0, y: 0, vy: 0 }; let gone = 0;
  function solve(P, feet, look, edge, flinch) {
    gone = P[IX.drop]; const g = k => P[IX[k]], f = flinch || { p: 0, r: 0, y: 0 };
    // hips: as low as the longest leg asks for
    const h = pos[at.hips].set(g('hx'), 1.86 + g('hy'), g('hz')); eul(qa, g('hp') * RAD, g('hyaw') * RAD, -g('hr') * RAD); S.stretch = 0;
    for (const [i, k, s] of [[0, 'l', 1], [1, 'r', -1]]) { const q = feet[i]; off(v1, at['thigh_' + k], at.hips, qa).add(h); const ax = q.x, az = q.z, ay = q.y + .17 + q.lift, flat = hypot(v1.x - ax, v1.z - az), most = (THIGH + SHIN) * .995, room = sqrt(max(.01, most * most - flat * flat)), need = v1.y - ay - room; if (need > 0) { const up = min(need, .17); q.raise = up; S.stretch = max(S.stretch, need - up); } else q.raise = 0; }
    h.y -= S.stretch; rot[at.hips].copy(qa); S.hips.copy(h);
    const tw = (g('hyaw') + g('tw')) * RAD + f.y, bp = (g('hp') + g('bend')) * RAD + f.p, br = -(g('hr') + g('lean')) * RAD + f.r; eul(chestQ, bp, tw, br); rot[at.spine].copy(qa).slerp(chestQ, .5); pos[at.spine].copy(h).add(off(v1, at.spine, at.hips, qa)); rot[at.chest].copy(chestQ); pos[at.chest].copy(pos[at.spine]).add(off(v1, at.chest, at.spine, rot[at.spine]));
    pos[at.neck].copy(pos[at.chest]).add(off(v1, at.neck, at.chest, chestQ));
    // the head: its own turn, and as far after you as a neck goes
    let hy = tw + g('ny') * RAD, hp = bp * .35 + g('np') * RAD; if (look && g('look') > 0) { v1.subVectors(look, pos[at.neck]); const y = Math.atan2(v1.x, v1.z), p = -Math.atan2(v1.y - .2, hypot(v1.x, v1.z)), k = g('look'); let d = Math.atan2(sin(y - tw), cos(y - tw)); d = clamp(d, -1.25, 1.25); hy += (tw + d - hy) * k; hp += (clamp(p, -.5, .75) - hp) * k; }
    eul(rot[at.head], hp, hy, br * (.3 + .75 * clamp((Math.abs(g('hr')) - 30) / 30))); /* who lies down lays down the head */ rot[at.neck].copy(chestQ).slerp(rot[at.head], .5); pos[at.head].copy(pos[at.neck]).add(off(v1, at.head, at.neck, rot[at.neck])); S.head.copy(pos[at.head]);
    // the middle between the shoulders, from there both hands are measured (they do not turn with the chest: what is written is where they go)
    S.mid.copy(pos[at.chest]).add(v1.subVectors(MID, bind[at.chest]).applyQuaternion(chestQ)); S.chest.copy(S.mid);
    aim(g('ga'), g('ge'), S.grip).multiplyScalar(g('gr')).add(S.mid); aim(g('ba'), g('be'), S.blade); S.grip.y = max(S.grip.y, .13);
    v2.copy(edge); v2.addScaledVector(S.blade, -v2.dot(S.blade)); if (v2.lengthSq() < 1e-5) v2.set(0, -1, 0).addScaledVector(S.blade, S.blade.y); S.edge.copy(v2.normalize());
    const left = aim(g('la'), g('le'), v3).multiplyScalar(g('lr')).add(S.mid).clone(), two = g('two'); left.y = max(left.y, .13); if (two > 0) { v1.copy(S.grip).addScaledVector(S.blade, -.235); left.lerp(v1, two); }
    for (const [k, s, to] of [['l', 1, left], ['r', -1, S.grip]]) { // the collar bone goes along a little
      const i = at['shoulder_' + k], u = at['upper_' + k]; pos[i].copy(pos[at.chest]).add(off(v1, i, at.chest, chestQ)); v1.subVectors(to, pos[i]).applyQuaternion(qb.copy(chestQ).invert()); const up = clamp((v1.y + .1) * .34, -.12, .42), fw = clamp(v1.z * .30, -.28, .36); eul(qb, 0, -s * fw, s * up); rot[i].copy(chestQ).multiply(qb); pos[u].copy(pos[i]).add(off(v1, u, i, rot[i])); }
    const over = hand('r', S.grip, S.blade, -1, chestQ); S.reachedBy = over; if (over > 0) { S.grip.copy(pos[at.hand_r]).add(v1.copy(ARM).setX(-ARM.x).multiplyScalar(GRIP).applyQuaternion(rot[at.hand_r])); if (two > .5) left.copy(S.grip).addScaledVector(S.blade, -.235); }
    hand('l', left, two > .35 ? S.blade : null, 1, chestQ);
    frame(rot[at.sword], S.blade, S.edge).multiply(base.sword); pos[at.sword].copy(S.grip);
    // legs
    for (const [i, k, s] of [[0, 'l', 1], [1, 'r', -1]]) {
      const q = feet[i], t = at['thigh_' + k], sn = at['shin_' + k], ft = at['foot_' + k], to = at['toe_' + k], pitch = q.pitch + Math.asin(clamp(q.raise / .25, 0, .95)); off(v1, t, at.hips, qa).add(h); pos[t].copy(v1);
      eul(qb, 0, q.yaw, 0); eul(qc, pitch, q.yaw, 0); const ball = v3.subVectors(bind[to], bind[ft]).setX(0).applyQuaternion(qb).add(v2.set(q.x, q.y + .17 + q.lift, q.z)); pos[to].copy(ball); rot[to].copy(q.air > 0 ? qb.clone().slerp(qc, q.air) : qb); rot[ft].copy(qc); pos[ft].copy(ball).sub(v1.subVectors(bind[to], bind[ft]).setX(0).applyQuaternion(qc));
      const knee = pole.set(sin(q.yaw) * .9 + s * .12 * cos(q.yaw) + sin(g('hyaw') * RAD) * .5, q.down ? -.9 : .05, cos(q.yaw) * .9 + cos(g('hyaw') * RAD) * .5), over = limb(t, sn, pos[t].clone(), pos[ft], THIGH, SHIN, knee, 'leg'); if (over > .002) pos[ft].copy(pos[sn]).addScaledVector(v2, SHIN);
    }
    cap.length = 0; for (const k of ['l', 'r']) cap.push([pos[at['thigh_' + k]], pos[at['shin_' + k]], .20], [pos[at['shin_' + k]], pos[at['foot_' + k]], .15]);
  }
  // ---- cloth. The figure moves through the world, its points are kept there
  const world = new T.Matrix4(), back = new T.Matrix4(), wq = Q(), near = V(), ab = V(), ca = [V(), V(), V(), V()], cb = [V(), V(), V(), V()];
  let first = true;
  // the sword that left the hand: its point finds the ground first, and then it topples over and lies there
  function topple(dt, low) {
    if (gone < .5) { fall.on = false; return; } const L = reach.tip;
    if (!fall.on) { fall.on = true; fall.el = Math.asin(clamp(-S.blade.y, .1, .98)); fall.flat.copy(S.blade).setY(0).normalize(); fall.tip.copy(S.grip).addScaledVector(S.blade, L); fall.v = .2; fall.vy = 0; }
    if (fall.tip.y > low) { fall.vy += 9.8 * dt; fall.tip.y = max(low, fall.tip.y - fall.vy * dt); fall.tip.addScaledVector(fall.flat, .3 * dt); } else { fall.tip.y = max(low, fall.tip.y); fall.v += 14.7 * cos(fall.el) / L * dt; fall.el -= fall.v * dt; if (fall.el < .012) { fall.el = .012; fall.v = fall.v > .5 ? -fall.v * .2 : 0; } }
    S.blade.copy(fall.flat).multiplyScalar(cos(fall.el)).setY(-sin(fall.el)); S.grip.copy(fall.tip).addScaledVector(S.blade, -L); S.edge.set(-fall.flat.z, 0, fall.flat.x); frame(rot[at.sword], S.blade, S.edge).multiply(base.sword); pos[at.sword].copy(S.grip);
  }
  function swing(dt, wind, floorY) {
    topple(min(dt, .05), floorY - root.position.y + .10); root.updateWorldMatrix(true, false); world.copy(root.matrixWorld); back.copy(world).invert(); wq.setFromRotationMatrix(world); cap.forEach((c, i) => { ca[i].copy(c[0]).applyMatrix4(world); cb[i].copy(c[1]).applyMatrix4(world); });
    const steps = dt > .02 ? 2 : 1, h = min(dt, .05) / steps;
    for (const c of chains) {
      const q = rot[c.hold]; for (let j = 0; j <= c.n; j++) { v1.copy(c.rest[j]).applyQuaternion(q).add(pos[c.hold]).applyMatrix4(world); if (first || c.p[j].distanceToSquared(v1) > 16) { c.p[j].copy(v1); c.v[j].set(0, 0, 0); } (c.to ||= c.rest.map(() => V()))[j].copy(v1); }
      for (let k = 0; k < steps && h > 0; k++) { c.p[0].copy(c.to[0]);
        for (let j = 1; j <= c.n; j++) { const p = c.p[j], v = c.v[j], far = j / c.n; v3.subVectors(c.to[j], c.p[j]).multiplyScalar(c.soft * (1.25 - .85 * far)); v3.y -= c.heavy * far; v3.addScaledVector(wind, far * 1.1); v.addScaledVector(v3, h).multiplyScalar(exp(-c.drag * h)); v4.copy(p); p.addScaledVector(v, h);
          if (c.coat) for (let i = 0; i < 4; i++) { ab.subVectors(cb[i], ca[i]); const t = clamp(near.subVectors(p, ca[i]).dot(ab) / ab.lengthSq()); near.copy(ca[i]).addScaledVector(ab, t); v3.subVectors(p, near); const d = v3.length(), r = cap[i][2]; if (d < r && d > 1e-4) p.addScaledVector(v3, (r - d) / d * .8); }
          if (p.y < floorY + .04) p.y = floorY + .04;
          v3.subVectors(p, c.p[j - 1]).normalize(); ab.subVectors(c.to[j], c.to[j - 1]).normalize(); const open = v3.dot(ab), most = c.open[j - 1]; if (open < most) { v3.addScaledVector(ab, -open).normalize().multiplyScalar(sqrt(1 - most * most)).addScaledVector(ab, most); if (!Number.isFinite(v3.x)) v3.copy(ab); }
          p.copy(c.p[j - 1]).addScaledVector(v3, c.seg[j - 1]); v.subVectors(p, v4).divideScalar(h); if (v.lengthSq() > 400) v.setLength(20); } }
      for (let j = 0; j < c.n; j++) { const i = c.i + j; pos[i].copy(c.p[j]).applyMatrix4(back); v1.copy(c.p[j + 1]).applyMatrix4(back).sub(pos[i]).normalize(); v2.copy(c.o || one).applyQuaternion(q); if (!c.o) v2.set(1, 0, 0).applyQuaternion(q); frame(rot[i], v1, v2).multiply(c.q[j]); } }
    first = false;
  }
  const write = () => { for (let i = 0; i < n; i++) { bones[i].matrix.compose(pos[i], rot[i], one); bones[i].matrixWorldNeedsUpdate = true; } };
  return { root, meshes, skeleton, paint, steel, light, S, pos, rot, at, solve, swing, write, fresh() { first = true; }, dispose() { skeleton.dispose(); paint.dispose(); steel.dispose(); light.dispose(); } };
}
