// NIAN RIDE: how it looks. The round beast rolls under its rider: the ball turns, its face looks where it goes, its tail wags.
import { WAIT, BALL, rider, high } from './rules/ride.js';
export const packs = ['party_ride'], tune = 'ride', demo = 4;
export function create(St, env) {
  const { THREE } = env, ball = new THREE.Group(), body = new THREE.Group(), tail = new THREE.Group(), axis = new THREE.Vector3(), turn = new THREE.Quaternion(); St.put('pt_arena', [[0, 0, 0]], { lo: env.low }); body.add(tail); tail.position.set(0, 0.3, -1.05); St.root.add(ball, body);
  for (const [n, to] of [['pt_roll_ball', ball], ['pt_roll_head', body], ['pt_saddle', body], ['pt_roll_tail', tail]]) for (const m of St.put(n, [[0, 0, 0]], { lo: env.low, cast: true, to })) m.frustumCulled = false;
  let hop = 0, dust = 0, yaw = 0, was = -1;
  return {
    box: { x: 7.5, back: -7, front: 7.6, high: 3.9 }, tilt: 0.84, above: 2.3,
    draw(s, t, dt, act) {
      const r = rider(s), a = act[r], p = s.p[r], v = Math.hypot(p.vx, p.vz), back = s.t - t; if (r !== was) { was = r; yaw = a.yaw; } yaw += Math.atan2(Math.sin(a.yaw - yaw), Math.cos(a.yaw - yaw)) * (1 - Math.exp(-dt * 9)); hop = s.w > 0 ? Math.abs(Math.sin((WAIT - s.w + 1 - back) * 0.42)) * 0.22 : 0;
      if (v > 0.1) { axis.set(p.vz / v, 0, -p.vx / v); ball.quaternion.premultiply(turn.setFromAxisAngle(axis, v * dt / BALL)); }
      ball.position.set(a.x, BALL + hop, a.z); body.position.copy(ball.position); body.rotation.set(Math.min(0.16, v * 0.02), yaw, 0, 'YXZ'); tail.rotation.y = Math.sin(t * 0.5) * 0.6;
      if ((dust -= dt) < 0 && v > 4) { dust = 0.09; env.puff(a.x - p.vx * 0.13, 0.15, a.z - p.vz * 0.13, '#ecd9a8', 2, 0.5); }
      act.forEach((q, i) => { if (i === r) { q.y = BALL + 1.24 + hop; q.yaw = yaw; q.anim = 'sit'; q.s = 1.3; q.ring = false; q.vx = q.vz = 0; q.face = 'happy'; return; } const y = high(s, i, back); q.y = y * 1.15; if (y > 0) q.lift = (s.j[i] > 11 ? 1 : -1) * 3; const d = Math.hypot(q.x - a.x, q.z - a.z); if (s.p[i].h) { q.pitch = -0.5; q.face = 'dizzy'; } else if (d < 3.4) q.face = 'wow'; });
    },
    on(k, i, x, z) {
      if (k === 'roll') { env.sound.bonk(); env.sound.splat(); env.puff(x, 0.8, z, '#ffe08a', 14); env.voice(i, 'aah'); env.wobble(i, -1); env.word(was, '+1'); if (i === env.mine || was === env.mine) env.shake(); } else if (k === 'over') { env.voice(i, 'wee'); env.puff(x, 1.8, z, '#ffffff', 6); } else if (k === 'clean') { env.sound.gold(); env.word(i, '+2'); } else if (k === 'jump') env.sound.boing(); else if (k === 'mount') { env.sound.roar(); env.puff(x, 1.2, z, env.colours[i], 18); env.voice(i, 'ha'); } else if (k === 'rush') { env.sound.whoosh(); env.puff(x, 0.4, z, '#ecd9a8', 8); } else if (k === 'wall') { env.sound.splat(); env.puff(x, 0.7, z, '#ffd98a', 12); }
    },
  };
}
