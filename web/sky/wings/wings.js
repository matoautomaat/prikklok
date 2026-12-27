// PRINCESS WINGS: one pair on somebody's back, in place of the umbrella. One drawing a person. Fetched when the first person wears them (people.js).
//   const W = createWings(look, { info })   W.dress(c, id | '')   W.step(c, up, dt, p, forced)   W.pose(c, up, dt) before hair and cloth   W.off(c)   W.warm()
//   c.wings: { open 0..1, tips: [left, right] in the world, fresh: they opened this moment, first: asked to open where you stand (the moment you get them) }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { WING_ID } from './list.js';
import { DRAWN, feathers, place, blade } from './shape.js';
import { createPaint } from './paint.js';

const { Vector3, Quaternion, Matrix4 } = THREE, V = (...a) => new Vector3(...a), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), soft = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// where they sit on the back of everybody, in the axes of the chest; size: how large for this figure; fold: how much the folded tips lean out over coat and hair, over: further back over a cloak
export const FIT = {
  lan: { at: [.062, .10, -.128], size: .97, fold: .10 }, bo: { at: [.075, .08, -.140], size: 1.04, fold: .10 }, xin: { at: [.066, .10, -.140], size: 1, fold: .12 },
  asami: { at: [.056, .08, -.172], size: .95, fold: .14 }, masker: { at: [.074, .07, -.170], size: 1.06, fold: .10 },
};
const CAPE = ['x_cl3', 'x_cm3', 'x_cr3'], CLOAK = .075, TUCK = new Set(['sit', 'belly', 'slide', 'roll', 'tumble', 'flip', 'getup', 'dive', 'hang', 'wall_slide']), calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const a = V(), b = V(), q = new Quaternion(), q1 = new Quaternion(), q2 = new Quaternion(), M = new Matrix4(), M2 = new Matrix4(), rest = new Quaternion(), UPX = V(1, 0, 0);

export function createWings(look, { colours }) {
  const kinds = new Map(), made = new Set();
  function kindOf(id) {
    let k = kinds.get(id); if (k) return k; const D = DRAWN[id] || DRAWN.ice, F = feathers(D), { P, U, I } = blade(look.tier === 'low' ? 5 : 7), g = new THREE.BufferGeometry(), n = F.length * 2, aW = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); for (let i = 0; i < n; i++) { const f = F[i % F.length]; aW.set([f.seed, f.kind, 0, f.at / 3], i * 4); }
    kinds.set(id, k = { D, F, g, n, aW, paint: createPaint(look, id) }); return k;
  }
  function dress(c, id) {
    const w = c.wings, col = colours?.(c) || '#ffffff'; if (!id || !WING_ID[id]) return off(c); if (w && w.id === id && w.mesh.parent === c.model) { tint(w, col); return; } const was = w ? { open: w.open, v: w.v } : null; off(c);
    const k = kindOf(id), g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, k.g.attributes[n]); g.setIndex(k.g.index);
    g.setAttribute('aWing', new THREE.InstancedBufferAttribute(k.aW.slice(), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(k.n * 3), 3)); g.boundingSphere = new THREE.Sphere(V(), 2);
    const mesh = new THREE.InstancedMesh(g, k.paint, k.n); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.name = 'wings'; mesh.frustumCulled = false; mesh.castShadow = look.tier !== 'low'; mesh.receiveShadow = false; c.model.add(mesh);
    c.wings = { id, k, mesh, open: 0, v: 0, t: 0, glow: 0, beat: [0, 0], tuck: 0, turn: 0, yaw: null, arms: 0, armV: 0, still: '', tips: [V(), V()], local: [[0, 0, 0], [0, 0, 0]], first: false, fresh: false, seen: 0, ...was }; made.add(c); tint(c.wings, col);
  }
  function tint(w, col) { if (w.col === col) return; w.col = col; const t = new THREE.Color(col), l = Math.max(t.r, t.g, t.b, .05), A = w.mesh.geometry.attributes.aTint; for (let i = 0; i < A.count; i++) A.setXYZ(i, t.r / l, t.g / l, t.b / l); A.needsUpdate = true; }
  function off(c) { const w = c.wings; if (!w) return; w.mesh.removeFromParent(); w.mesh.geometry.dispose(); w.mesh.dispose(); c.wings = null; made.delete(c); }

  // ---------------------------------------------------------------- open and folded. up: you glide (or somebody wants to see them)
  function step(c, up, dt, p, forced) {
    const w = c.wings; if (!w) return; if (w.mesh.parent !== c.model) { c.model.add(w.mesh); w.still = ''; } const h = Math.min(dt, 1 / 30), on = (up || w.first) && !w.away, kind = c.motion?.kind;
    if (on && !w.on) { w.t = 0; w.glow = 1; w.fresh = true; } else w.fresh = false; w.on = on; w.t += dt;
    w.v += ((on ? 1 : 0) - w.open) * (on ? 210 : 150) * h - w.v * (on ? 19 : 25) * h; w.open = clamp(w.open + w.v * h, 0, 1.14); if (!on && w.open < .004) w.open = w.v = 0; w.glow = Math.max(0, w.glow - dt * .9);
    // out of the way: smaller and flat against the back while you fight, sit, ride, roll or carry something
    const tuck = !on && (forced || p?.sit || TUCK.has(kind) || c.fights) ? 1 : 0; w.tuck += (tuck - w.tuck) * (1 - Math.exp(-dt * 12));
    // a few strong beats, then they lie on the wind; now and then one soft beat. In a bend the outer one reaches, the inner one gives
    const yaw = c.root.rotation.y, om = w.yaw === null || dt <= 0 ? 0 : clamp(wrap(yaw - w.yaw) / dt, -5, 5); w.yaw = yaw; w.turn += (om * .10 - w.turn) * (1 - Math.exp(-dt * 6));
    const T = w.t, strong = calm ? 0 : .70 * (1 - soft((T - .85) / .75)), again = calm ? 0 : .20 * soft((T - 3.4) % 4.6 < 1.05 && T > 3.4 ? Math.sin(((T - 3.4) % 4.6) / 1.05 * Math.PI) : 0), f = -.13 + strong * -Math.cos(Math.min(T, 1.65) * 14.2) + again * Math.sin((T - 3.4) % 4.6 / 1.05 * Math.PI * 2) + (calm ? 0 : .035 * Math.sin(T * 1.7));
    w.beat[0] = f + w.turn; w.beat[1] = f - w.turn; w.down = strong * Math.sin(Math.min(T, 1.65) * 14.2);
    const fit = FIT[c.who] || FIT.lan, back = c.caped ? CLOAK : 0; w.fit ||= { at: [0, 0, 0], size: 1, fold: 0 }; w.fit.at[0] = fit.at[0]; w.fit.at[1] = fit.at[1]; w.fit.at[2] = fit.at[2] - back * (1 - soft(w.open) * .5); w.fit.size = fit.size; let lift = 0; if (w.open < .9) { // a cloak that streams back carries the folded ends along (as combat/view_carry.js does for a weapon)
      if (c.caped) lift = clamp((c.vel ? Math.hypot(c.vel.x, c.vel.z) : 0) * .07, 0, .55); else for (const k of CAPE) { const o = c.bones[k]; if (!o) continue; c.bones.chest.worldToLocal(a.setFromMatrixPosition(o.matrixWorld)); if (a.y < -.2) lift = Math.max(lift, (-a.z + fit.at[2] + .06) / Math.max(.2, -.10 - a.y)); } }
    w.lift = (w.lift || 0) + (clamp(lift, 0, .85) - (w.lift || 0)) * (1 - Math.exp(-dt * 14)); w.fit.fold = fit.fold + (c.caped ? .06 : 0) + w.lift;
    M.copy(c.model.matrixWorld).invert(); M2.multiplyMatrices(M, c.bones.chest.matrixWorld); w.mesh.position.setFromMatrixPosition(M2); w.mesh.quaternion.setFromRotationMatrix(M2.extractRotation(M2)); // on the chest, whatever it does
    const sign = w.open === 0 && w.glow === 0 ? `${w.tuck.toFixed(2)}${c.caped}${c.who}${w.lift.toFixed(2)}` : ''; if (!sign || sign !== w.still) { // folded they do not change: nothing is sent to the chip
      place(w.k.D, w.k.F, { open: w.open, beat: w.beat, tuck: w.tuck, sway: calm ? 0 : .02 * Math.sin(T * 2.1) }, w.fit, w.mesh.instanceMatrix.array, w.local); w.mesh.instanceMatrix.needsUpdate = true;
      const A = w.mesh.geometry.attributes.aWing, n = w.k.F.length; for (let i = 0; i < w.k.n; i++) { const o = w.k.F[i % n]; A.array[i * 4 + 2] = w.glow > 0 ? w.glow * soft((T * 3.2 - o.at / 3 - o.k * .3) * 2) * (1.5 - o.at / 6) : 0; } A.needsUpdate = true; w.still = sign;
    }
    w.mesh.updateMatrixWorld(true); for (let i = 0; i < 2; i++) w.tips[i].fromArray(w.local[i]).applyMatrix4(w.mesh.matrixWorld);
  }

  // ---------------------------------------------------------------- how you fly: on the wind, the arms free. Over the glide of moves.js, so every figure keeps its own shape
  const aim = (bone, child, x, y, z, over, k) => { a.copy(child.position).normalize(); b.set(x, y, z).normalize(); q.setFromUnitVectors(a, b); q1.copy(over).invert().multiply(q); bone.quaternion.slerp(q1, k); };
  const world = (q0, ...l) => { q0.identity(); for (const n of l) q0.multiply(n.quaternion); return q0; };
  function pose(c, up, dt) {
    const w = c.wings; if (!w) return; w.arms += ((up ? 1 : 0) - w.arms) * (1 - Math.exp(-dt * (up ? 9 : 13))); const k = soft(w.arms); if (k < .004) return; const B = c.bones, t = w.t, pull = w.down || 0, soft_ = calm ? 0 : Math.sin(t * 1.7);
    // the body lies forward on the air, a stroke lifts it; the head looks where you go
    const lie = .74 + .06 * soft_ - .16 * pull; rest.setFromAxisAngle(UPX, lie); q2.copy(B.hips.quaternion); const lean = 2 * Math.atan2(q2.z, q2.w); q.setFromAxisAngle(a.set(0, 0, 1), clamp(wrap(lean), -.5, .5)); rest.premultiply(q); B.hips.quaternion.slerp(rest, k); B.hips.position.y += k * (.10 + .05 * pull); B.hips.position.z += -.10 * k;
    q.setFromAxisAngle(UPX, -.10); B.spine.quaternion.slerp(q, k); q.setFromAxisAngle(UPX, -.12); B.chest.quaternion.slerp(q, k * .9); q.setFromAxisAngle(UPX, -.24); q.multiply(B.neck.quaternion); B.neck.quaternion.slerp(q, k); q.setFromAxisAngle(UPX, -.22); q.multiply(B.head.quaternion); B.head.quaternion.slerp(q, k);
    for (const n of ['l', 'r']) { const s = n === 'l' ? 1 : -1, over = world(rest, B.spine, B.chest); // in the axes of the hips
      if (B['shoulder_' + n]) { q.identity(); B['shoulder_' + n].quaternion.slerp(q, k); }
      aim(B['upperarm_' + n], B['forearm_' + n], s * .80, -.42 + .10 * pull, .12 + .06 * soft_, over, k); over.multiply(B['upperarm_' + n].quaternion); aim(B['forearm_' + n], B['hand_' + n], s * .66, -.70, .22, over, k); q.identity(); B['hand_' + n].quaternion.slerp(q, k);
      const back = n === 'l' ? 0 : 1; over.identity(); aim(B['thigh_' + n], B['shin_' + n], s * .07, -1, back ? .30 + .04 * soft_ : .02, over, k); over.copy(B['thigh_' + n].quaternion); aim(B['shin_' + n], B['foot_' + n], s * .03, -1, back ? -.62 : -.16 - .05 * soft_, over, k); q.setFromAxisAngle(UPX, .75); B['foot_' + n].quaternion.slerp(q, k); }
    B.hips.updateMatrixWorld(true);
  }
  return { dress, step, pose, off, kindOf, dispose() { for (const c of [...made]) off(c); for (const k of kinds.values()) { k.g.dispose(); k.paint.dispose(); } kinds.clear(); } };
}
