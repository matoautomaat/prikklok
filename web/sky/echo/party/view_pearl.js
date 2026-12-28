// PEARL MAGNET: how it looks. Four big magnets to sit on, pearls that trail behind them like ducklings, a bowl in every corner.
import { HZ, DT } from './rules/kit.js';
import { REST } from './rules/pearl.js';
export const packs = ['party_pearl'], tune = 'pearl', demo = 9;
export function create(St, env) {
  St.put('pt_basin', [[0, 0, 0]], { lo: env.low }); const seat = St.crowd('pt_magnet', 4, env.low, { cast: !env.low }), white = St.crowd('pt_pearl', 14, env.low), gold = St.crowd('pt_pearl_gold', 14, env.low);
  const { THREE } = env, geo = new THREE.RingGeometry(0.84, 1, 40).rotateX(-Math.PI / 2), pull = env.seats.map((_, i) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: env.colours[i], transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 5; St.root.add(m); return m; });
  return {
    box: { x: 7.4, back: -6.6, front: 7.6, high: 1.6 }, tilt: 0.86, above: 2.2,
    draw(s, t, dt, act) {
      seat.clear(); white.clear(); gold.clear(); const back = (s.t - t) * DT;
      act.forEach((a, i) => { const p = s.p[i], sway = Math.sin(t * 0.35 + i) * 0.03 * Math.min(1, Math.hypot(p.vx, p.vz) / 3); seat.add(a.x, 0, a.z, a.yaw, 1.15, sway); a.y = 0.56; a.anim = 'sit'; a.roll = sway; a.vx = a.vz = 0; a.s = 1.45; a.ring = false; if (p.c > REST - 14) a.face = 'effort';
        const k = 1 - (p.c - (REST - 16)) / 16, m = pull[i], calls = p.c > REST - 16 && k <= 1; { const r = calls ? 4.3 * (1 - k * 0.7) : 1.3; m.position.set(a.x, 0.09, a.z); m.scale.set(r, 1, r); m.material.opacity = calls ? 0.3 + k * 0.65 : 0.95; } });
      s.q.forEach((q, k) => { const own = q[5], falls = own < 0 ? Math.max(0, (q[6] - t) / HZ) : 0, r = q[4] ? 0.45 : 0.3, x = q[0] - q[2] * back, z = q[1] - q[3] * back; (q[4] ? gold : white).add(x, r * 1.25 + falls * falls * 14 + (own >= 0 ? Math.abs(Math.sin(t * 0.3 + k)) * 0.16 : 0), z, t * 0.03 + k, 1.25, q[4] ? 0.2 : 0, own >= 0 ? t * 0.2 : 0); });
      for (const m of [seat, white, gold]) m.done();
    },
    on(k, i, x, z) {
      if (k === 'home') { env.sound.pop(i * 2); env.puff(x, 0.6, z, '#fff6ea', 5); env.word(i, '+1'); } else if (k === 'gold') { env.sound.gold(); env.puff(x, 0.8, z, '#ffd45e', 16); env.word(i, '+3'); env.voice(i, 'wee'); } else if (k === 'pull') { env.sound.tone(180, { to: 620, len: 0.26, vol: 0.14, type: 'sine' }); env.wobble(i, -0.5); } else if (k === 'steal') { env.sound.boing(); env.voice(i, 'oh'); if (i === env.mine) env.word(i, '!'); }
    },
    stop() { geo.dispose(); for (const m of pull) { m.removeFromParent(); m.material.dispose(); } },
  };
}
