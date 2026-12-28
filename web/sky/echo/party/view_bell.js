// BELL SKIP: how it looks. The two beasts at the ends hop with the rope they turn; the rope is one bent tube that goes round.
import { high } from './rules/bell.js';
export const packs = ['party_ride'], tune = 'bell', demo = 6;
const END = 6.3, MID = 1.9, WIDE = 1.86;
export function create(St, env) {
  const { THREE } = env; St.put('pt_arena', [[0, 0, 0]], { lo: env.low });
  const l = []; for (let k = 0; k <= 28; k++) { const x = -END + k / 28 * END * 2; l.push(new THREE.Vector3(x, -WIDE * Math.sqrt(Math.max(0, 1 - (Math.abs(x) / END) ** 5)), 0)); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 44, 0.085, 6), mat = new THREE.MeshBasicMaterial({ color: '#e8452f', toneMapped: false, fog: false }), rope = new THREE.Mesh(geo, mat), shade = new THREE.Mesh(new THREE.PlaneGeometry(END * 1.9, 0.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false, fog: false })); rope.position.y = MID; rope.frustumCulled = false; shade.position.y = 0.04; shade.renderOrder = 2; St.root.add(rope, shade);
  const beast = [-1, 1].map(side => { const g = new THREE.Group(); g.position.set(side * (END + 0.85), 1, 0); g.rotation.y = -side * 0.5; St.root.add(g); for (const n of ['pt_roll_ball', 'pt_roll_head']) for (const m of St.put(n, [[0, 0, 0]], { lo: env.low, cast: true, to: g })) m.frustumCulled = false; return g; });
  let gold = 0;
  return {
    box: { x: 7.4, back: -3.2, front: 2.6, high: 3.9 }, tilt: 0.42, tall: 0.5, above: 2.1,
    draw(s, t, dt, act) {
      const back = s.t - t, a = s.a - s.v * back, w = a * Math.PI * 2; rope.rotation.x = w; gold += ((s.g ? 1 : 0) - gold) * Math.min(1, dt * 12); mat.color.set(s.g ? '#ffd23c' : '#e8452f'); rope.scale.set(1, 1 + gold * 0.02, 1);
      const y = MID - Math.cos(w) * WIDE; shade.position.z = -Math.sin(w) * WIDE; shade.material.opacity = 0.34 * Math.max(0.15, 1 - y / 3.8); shade.scale.z = 1 + y * 0.6;
      beast.forEach((g, i) => { g.position.y = 1.1 + Math.max(0, Math.sin(w)) * 0.3; g.rotation.z = Math.sin(w) * 0.12 * (i ? 1 : -1); });
      act.forEach((q, i) => { q.yaw = 0; q.vx = q.vz = 0; const h = high(s, i, back); q.y = h; if (h > 0) q.lift = (s.j[i] > 8 ? 1 : -1) * 3; if (s.p[i].h) { q.face = 'dizzy'; q.anim = 'sad'; } else if (s.o[i]) q.face = 'sad'; else if (s.l[i] > 7) q.face = 'happy'; });
    },
    on(k, i, x) {
      if (k === 'jump') { if (i === env.mine) env.sound.tone(300, { to: 520, len: 0.1, vol: 0.1, type: 'sine' }); } else if (k === 'over') { env.word(i, '+1'); if (i === env.mine) env.sound.pop(1); } else if (k === 'fine') { env.word(i, '+2'); env.puff(x, 0.3, 0, '#ffffff', 5, 0.7); if (i === env.mine) env.sound.pop(5); } else if (k === 'gold') { env.word(i, '★'); env.puff(x, 1.4, 0, '#ffd45e', 14); if (i === env.mine) env.sound.gold(); } else if (k === 'trip') { env.sound.bonk(); env.voice(i, 'oh'); env.wobble(i, -1); env.puff(x, 0.4, 0, '#ecd9a8', 12); if (i === env.mine) env.shake(); } else if (k === 'whip' || k === 'pass') env.sound.hiss({ f: 900, to: 2400, len: 0.09, vol: 0.12 }); else if (k === 'shine') env.sound.tone(1400, { to: 1900, len: 0.2, vol: 0.07 });
    },
    stop() { for (const m of [rope, shade]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } },
  };
}
