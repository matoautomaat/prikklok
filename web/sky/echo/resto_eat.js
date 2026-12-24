// CHEN'S GARDEN: how you eat yourself. One tap = one round: the sticks go to the food, pick, come up, the mouth opens, and they go back empty while you
// chew. Tap faster and the round goes faster. The arm is set after the clip, and the tool runs from what it touches through your fingers, so it is always held.
//   const E = createEater({ thing, reach, mid })     thing(list): paints shapes to one mesh; reach(bones, side, point, how much, tilt, grip)
//   E.begin(kind, food, mouth)  food: [x, y, z] in the axes of the figure    E.bite(then)  then: at the moment the food leaves the plate
//   E.tick(dt) -> { lean, nod, face }    E.bend(bones): after the clip    E.lay(): the tool goes down beside the plate    E.end()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, min, max } = Math, PI = Math.PI, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), soft = u => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
export const ROUND = 1.5, AT = { food: 0.30, pick: 0.44, up: 0.50, mouth: 0.92, shut: 1.08, down: 1.45 }; // seconds in one round
const BITE = { noodles: ['#e7c16c', 0.013, 1.5], curry: ['#d99a35', 0.012, 1], rice: ['#f1e3bd', 0.013, 0.9], babi: ['#a8482b', 0.013, 0.8], scampi: ['#ee8a5a', 0.013, 1], dumplings: ['#f3e2c4', 0.016, 0.8], soup: ['#dca24a', 0.016, 0.45], duck: ['#8f4423', 0.013, 0.7], rolls: ['#cf8a3c', 0.013, 1.1] };
export const roundAt = (t, spoon) => { // where the tip is in a round: up 0 at the food .. 1 at the mouth, dip 0 above it .. 1 in it, have: something on it, open: the mouth
  const { food, pick, up, mouth, shut, down } = AT; return { up: t < up ? 0 : t < shut ? soft((t - up) / (mouth - up)) : 1 - soft((t - shut) / (down - shut)), dip: soft(t / food) * (1 - soft((t - pick) / 0.14)), have: t > (food + pick) / 2 && t < (mouth + shut) / 2, open: t > mouth - 0.24 && t < shut + 0.02, tilt: spoon ? soft((t - mouth + 0.06) / 0.14) * (1 - soft((t - shut) / 0.15)) : 0 };
};
export function createEater({ thing, reach }) {
  let on = null, kind = '', food = [0, 0.8, 0.45], mouth = [0, 0.05, 0.12], t = 9, wait = 0, n = 0, chew = 9, then = [], laid = 0, laying = false, clock = 0, now = roundAt(9), took = false; const tool = {}, tip = V(), goal = V(), hand = V(), palm = V(), T = V(), lips = V(), last = V(), A = V(), B = V(), q0 = Q(), q1 = Q(), q2 = Q(), Y = new THREE.Vector3(0, 1, 0); let fresh = true;
  const cyl = (a, b, l) => new THREE.CylinderGeometry(a, b, l, 7).translate(0, l / 2, 0), dot = (r, x, y, z) => new THREE.SphereGeometry(r, 9, 7).scale(x, y, z);
  const make = { sticks: () => thing([[cyl(0.0042, 0.0026, 0.235).rotateZ(-0.05).translate(0.001, 0, 0), '#7a3b22'], [cyl(0.0042, 0.0026, 0.235).rotateZ(0.02).translate(-0.001, 0, 0), '#6b321c']]), // the points at 0, the thick ends up
    spoon: () => thing([[dot(0.021, 0.8, 1.05, 0.36).translate(0, 0.014, 0.001), '#f4efe4'], [cyl(0.0045, 0.0048, 0.105).translate(0, 0.032, 0), '#f4efe4']]) };
  const get = k => tool[k] ||= make[k](), bit = k => tool['b_' + k] ||= (([c, r, y]) => { const m = thing([[dot(r, 1, y, 0.9), c], [dot(r * 0.7, 1, y, 1).translate(r * 0.6, -r * 0.5, r * 0.3), c]]); return m; })(BITE[k] || BITE.rice);
  const spoon = () => kind === 'soup', grip = () => (spoon() ? 0.105 : 0.150);
  const frame = (by, names, out, q) => { out.set(0, 0, 0); q.identity(); for (const k of names) { const b = by[k]; if (!b) continue; out.add(A.copy(b.position).applyQuaternion(q)); q.multiply(b.quaternion); } }, HEAD = ['hips', 'spine', 'chest', 'neck', 'head'], ARM = ['hips', 'spine', 'chest', 'shoulder_r', 'upperarm_r', 'forearm_r', 'hand_r'];
  return {
    get on() { return on; }, get tip() { return tip; }, get lips() { return lips; }, get now() { return now; }, get hand() { return hand; },
    begin(k, at, m) { kind = k; food = at; if (m) mouth = m; on = get(spoon() ? 'spoon' : 'sticks'); t = 9; wait = n = laid = 0; chew = 9; then = []; laying = false; fresh = true; now = roundAt(9); },
    bite(f) { if (t >= AT.down) { t = 0; took = false; n++; then = [f]; } else { wait = min(2, wait + 1); then.push(f); } },
    lay() { laying = true; },
    tick(dt) {
      clock += dt; if (t < 9) t += dt * (1 + wait * 0.95); if (!took && t > (AT.food + AT.pick) / 2) { took = true; then.shift()?.(); } const was = now; now = roundAt(t, spoon()); if (was.have && !now.have) chew = 0; chew += dt;
      if (t >= AT.down && t < 9) { if (wait > 0) { wait--; t = 0; took = false; n++; } else t = 9; } laid = clamp(laid + (laying && t >= 9 ? dt : -dt * 3) / 0.7);
      const c = chew < 2.4 && !now.open ? 0.5 - 0.5 * cos(chew / 0.42 * PI) : 0; // chewing: a small beat of the jaw, the mouth shut
      return { lean: 0.10 + 0.13 * now.up + 0.04 * now.dip, nod: 0.24 - 0.20 * now.up + 0.035 * c, face: now.open ? 'hup' : chew < 2.2 ? (c > 0.5 ? 'firm' : 'open') : chew < 4 && laid > 0.5 ? 'happy' : undefined };
    },
    bend(by) {
      if (!on || !by.hand_r) return; frame(by, HEAD, lips, q0); lips.add(A.fromArray(mouth).applyQuaternion(q0));
      const a = n * 2.4, w = 0.018 + 0.014 * ((n * 7) % 3); goal.set(food[0] + sin(a) * w - 0.012, food[1] + mix(0.045, spoon() ? -0.008 : 0.004, now.dip) + 0.004 * sin(clock * 1.7), food[2] + cos(a) * w - 0.012); B.set(-0.155, food[1] - 0.012, food[2] - 0.10); goal.lerp(B, soft(laid)); // laid: the tool rests on the table
      tip.copy(goal).lerp(lips, now.up); tip.y += 0.03 * sin(now.up * PI); tip.z += 0.03 * sin(now.up * PI);
      // where the handle points: back over the hand at the plate, across from the side at the mouth
      const az = mix(0.62, spoon() ? 1.25 : 1.75, now.up), el = mix(spoon() ? 0.95 : 0.85, spoon() ? 0.12 + 0.35 * now.tilt : -0.12, now.up); T.set(-sin(az) * cos(el), sin(el), -cos(az) * cos(el)); if (laid) T.lerp(B.set(-0.35, 0.03, -0.94), soft(laid)).normalize();
      palm.copy(tip).addScaledVector(T, grip()); palm.x -= 0.026; palm.y -= mix(0.004, 0.018, now.up); palm.z -= 0.026 * (1 - now.up); if (laid > 0) palm.y += 0.10 * soft(laid) * (1 - soft((laid - 0.5) * 2)), palm.lerp(B.set(-0.19, food[1] + 0.005, food[2] - 0.22), soft((laid - 0.4) / 0.6));
      const p = [palm.x, palm.y, palm.z]; reach(by, 'r', p, 1, 0, 0.75 * (1 - laid) + 0.25); reach(by, 'l', [0.150, food[1] - 0.004, food[2] - 0.13], 1, 0, 0.3);
      frame(by, ARM, hand, q1); hand.add(A.set(-0.045 * 1.30, -0.052 * 1.30, 0.020).applyQuaternion(q1)); // where the fingers close
      if (laid < 0.5) T.copy(hand).sub(tip).normalize(); // from the point through the fingers, always
      const h = by.hand_r; if (on.parent !== h) h.add(on); on.visible = true; q2.setFromUnitVectors(Y, T); q0.copy(q1).invert(); frame(by, ARM, palm, q1); on.position.copy(tip).sub(palm).applyQuaternion(q0); on.quaternion.copy(q0).multiply(q2);
      const b = bit(kind); if (b.parent !== on) on.add(b); b.visible = now.have; b.position.set(0, spoon() ? 0.016 : 0.004, spoon() ? 0.005 : 0);
    },
    end() { if (on) { on.visible = false; on.removeFromParent(); } for (const k in tool) tool[k].visible = k === 'x'; on = null; },
    dispose() { for (const k in tool) { tool[k].removeFromParent(); tool[k].geometry.dispose(); } }, tools: tool,
  };
}
