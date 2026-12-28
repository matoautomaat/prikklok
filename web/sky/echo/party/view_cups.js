// DIZZY CUPS: how it looks. The ring under a cup says how you feel; the arrows and the tea pot say which way.
import { THREE } from '../games/stage.js';
import { moods, numbers } from './bits.js';
import { WILD, TAU } from './rules/cups.js';
import { left } from './rules/kit.js';
export const packs = ['party_cups'], tune = 'cups', demo = 4;
const FINE = new THREE.Color('#35c46a'), WARN = new THREE.Color('#ffc42e'), BAD = new THREE.Color('#ff3b2a'), C = new THREE.Color(), M = new THREE.Matrix4();
export function create(St, env) {
  St.put('pt_tearound', [[0, 0, 0]], { lo: env.low }); const cup = [0, 1, 2, 3].map(i => St.crowd('pt_cup_' + i, 1, env.low, { cast: !env.low })), pot = St.crowd('pt_teapot', 1, env.low), way = [St.crowd('pt_way_l', 2), St.crowd('pt_way_r', 2)], star = St.crowd('pt_twirl', 16), mood = moods(), sign = numbers(St, 1), at = [0, 0, 0, 0], lean = [0, 0, 0, 0];
  const ring = new THREE.InstancedMesh(new THREE.RingGeometry(1.42, 1.72, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true, depthWrite: false }), 4); ring.frustumCulled = false; ring.renderOrder = 4; for (let i = 0; i < 4; i++) { ring.setColorAt(i, FINE); ring.setMatrixAt(i, M.makeScale(0, 0, 0)); } St.root.add(ring); let turn = 0, spin = 0, pop = 0, steam = 0;
  return {
    box: { get x() { return innerWidth < innerHeight ? 4.4 : 4.8; }, back: -3.4, front: 3.6, high: 2.6 }, tilt: 0.78, tall: 0.95, above: 1.95,
    draw(s, t, dt, act) {
      for (const m of [...cup, pot, ...way, star]) m.clear(); const now = left(s) <= WILD, round = now ? ((WILD * 30 - (s.end - t)) / 30) ** 2 * 0.035 * -1 : 0; pop *= Math.exp(-dt * 5); turn -= s.g * dt * 2.2; spin -= s.g * dt * (1.6 + pop * 6); const c = Math.cos(round), n = Math.sin(round);
      act.forEach((a, i) => {
        const q = s.p[i], w = s.w[i], z = s.z[i], x = a.x * c + a.z * n, Z = -a.x * n + a.z * c, sick = q.h > 0; a.x = x; a.z = Z; at[i] = (at[i] - w * TAU * dt) % TAU; lean[i] += ((sick ? 1 : 0) - lean[i]) * (1 - Math.exp(-dt * 8)); const v = Math.min(1, Math.abs(w) / 2.6), wob = Math.sin(t * 0.5 + i) * (z > 70 ? 0.09 : 0.02) * v + Math.sin(t * 0.22) * 0.12 * lean[i], tip = Math.cos(t * 0.5 + i) * (z > 70 ? 0.07 : 0.015) * v;
        cup[i].add(x, 0.05, Z, at[i], 1.06, wob, tip); Object.assign(a, { y: 0.36, s: 1.12, yaw: at[i], ring: false, vx: 0, vz: 0, hit: 0, roll: wob * 1.6 + Math.sin(t * 0.25) * 0.3 * lean[i], pitch: sick ? 0.25 + Math.sin(t * 0.17) * 0.2 : -0.12 * v, face: sick ? 'dizzy' : z > 72 ? 'wow' : w * s.g > 1.2 ? 'happy' : undefined, anim: sick ? 'sad' : Math.abs(w) > 1.3 ? 'cheer' : null });
        if (sick) for (let k = 0; k < 4; k++) { const b = t * 0.16 + k * 1.57; star.add(x + Math.cos(b) * 0.62, 2.35 + Math.sin(t * 0.3 + k) * 0.08, Z + Math.sin(b) * 0.62, 0, 1.25); }
        if (z < 50) C.copy(FINE).lerp(WARN, z / 50); else C.copy(WARN).lerp(BAD, (z - 50) / 35 > 1 ? 1 : (z - 50) / 35); if (z > 80 && Math.floor(t / 4) % 2) C.set('#ffffff'); ring.setColorAt(i, C); const S = 1 + (z > 70 ? Math.sin(t * 0.8) * 0.04 : 0); M.makeScale(S, 1, S); M.setPosition(x, 0.045, Z); ring.setMatrixAt(i, M);
      });
      const l = way[s.g > 0 ? 1 : 0], me = act[env.mine], wrong = s.f[env.mine] * s.g < -0.35, blink = wrong && Math.floor(t / 6) % 2 ? 1.12 : 1; l.add(0, 0.02, 0, spin, 0.86 * (1 + pop * 0.3)); l.add(me.x, 0.03, me.z, spin * 1.2, 1.24 * (1 + pop * 0.22) * blink); pot.add(0, Math.abs(Math.sin(t * 0.12)) * 0.05, 0, turn, 0.62 * (1 + pop * 0.25)); if ((steam -= dt) < 0) { steam = 0.35; env.puff(0, 1.2, 0, '#ffffff', 1, 0.4); }
      sign.say(0, now ? '×2' : '', 0, 2.4, 0, 1.5 + Math.sin(t * 0.3) * 0.12, '#ffd23a'); ring.instanceMatrix.needsUpdate = ring.instanceColor.needsUpdate = true; mood.draw(act, dt); for (const m of [...cup, pot, ...way, star]) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound, me = i === env.mine, a = env.act[i]; if (k === 'lap' || k === 'two') { env.word(i, k === 'two' ? '+2' : '+1'); if (me) S.tone(520 + Math.abs(env.act[i].s) * 200, { to: 1100, len: 0.08, vol: 0.13, type: 'sine' }); }
      else if (k === 'turn') { pop = 1; S.tone(700, { to: 350, len: 0.2, vol: 0.2 }); S.tone(350, { to: 900, t: 0.18, len: 0.28, vol: 0.2 }); env.kick(0.4); navigator.vibrate?.(20); } else if (k === 'sick') { S.tone(620, { to: 110, len: 0.9, vol: me ? 0.26 : 0.1 }); env.voice(i, 'aah'); env.puff(a.x, 1.6, a.z, '#b8f08a', 12, 0.8); if (me) env.kick(1); } else if (k === 'well') { S.pop(3); mood.set(i, 'laugh', 0.8, 'happy'); }
    },
    stop() { ring.removeFromParent(); ring.geometry.dispose(); ring.material.dispose(); ring.dispose(); sign.stop(); },
  };
}
