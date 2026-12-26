// SHELL DASH: how it looks. A sand road round a small green island, a rim of red and cream stones, the sea round it. The carts are the turtles that were here before.
import { OUT, IN, STRIPS, spot, B } from './rules/race.js';
import { cart } from '../games/road.js';
export const packs = [], tune = 'race', demo = 5;
export function create(St, env) {
  const { THREE } = env, h = St.heap(), N = 56, el = (r, k, y) => { const a = k / N * Math.PI * 2; return [Math.cos(a) * r[0], y, Math.sin(a) * r[1]]; }, grow = (r, v) => [r[0] + v, r[1] + v];
  const band = (r, q, y, u, col) => { for (let k = 0; k < N; k++) h.quad(el(r, k + 1, y), el(q, k + 1, u), el(q, k, u), el(r, k, y), typeof col === 'function' ? col(k) : col); };
  band(IN, OUT, 0, 0, k => (k % 4 < 2 ? '#ecd5a2' : '#e2c792')); band(OUT, grow(OUT, 0.25), 0, 0.4, k => (k % 2 ? '#d9553f' : '#fff3d8')); band(grow(OUT, 0.25), grow(OUT, 0.7), 0.4, 0.35, k => (k % 2 ? '#d9553f' : '#fff3d8')); band(grow(OUT, 0.7), grow(OUT, 2.6), 0.3, -0.5, '#f3e2b4');
  band(grow(IN, -0.45), IN, 0.42, 0, k => (k % 2 ? '#2f8fa0' : '#fff3d8')); band([0.01, 0.01], grow(IN, -0.45), 0.75, 0.42, '#7fc05c');
  for (let k = -4; k < 4; k++) for (const j of [0, 1]) h.box(0.35 + j * 0.42, 0.012, B + (k + 0.5) * 0.5, 0.42, 0.02, 0.5, (k + j) % 2 ? '#24383b' : '#fffaea');
  St.clay(h, { cast: false, sharp: 0.85 }); St.water(-0.3); for (const [n, l] of [['tree_round', [[-1.9, 0.5, -0.1, 1, 0.62], [2, 0.5, 0.1, 3, 0.55]]], ['bush', [[0, 0.6, 0, 2, 0.8], [-3.1, 0.45, 0.2, 1, 0.55], [3.2, 0.45, -0.2, 4, 0.55]]], ['rock_a', [[-12.8, -0.6, -6.5, 1, 1.5], [12.6, -0.6, -6, 3, 1.7]]]]) St.put(n, l, { lo: true });
  const geo = new THREE.BufferGeometry(), tri = []; for (const k of [-0.55, 0.1, 0.75]) tri.push(-0.8, 0, k - 0.45, 0, 0, k + 0.3, 0, 0, k - 0.05, 0.8, 0, k - 0.45, 0, 0, k - 0.05, 0, 0, k + 0.3); geo.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); const mat = new THREE.MeshBasicMaterial({ color: '#ff8a2a', side: THREE.DoubleSide, toneMapped: false, fog: false }), strips = STRIPS.map(q => { const m = new THREE.Mesh(geo, mat), [x, z] = spot(...q), [u, v] = spot(q[0] - 0.05, q[1]); m.position.set(x, 0.04, z); m.rotation.y = Math.atan2(u - x, v - z); m.scale.set(1.15, 1, 1.15); St.root.add(m); return m; });
  const carts = env.seats.map((_, i) => { const g = new THREE.Group(), c = cart(St.heap(), i, false, env.colours[i]); St.root.add(g); const m = St.clay(c, { to: g, sharp: 0.4, glow: 0.12, cast: true }); m.rotation.y = Math.PI; m.scale.setScalar(0.86); return g; }), spin = [0, 0, 0, 0]; let trail = 0;
  return {
    box: { x: 9.6, back: -6.1, front: 6.2, high: 2.2 }, tilt: 0.86, above: 1.9,
    draw(s, t, dt, act) {
      const k = 0.5 + 0.5 * Math.sin(t * 0.5); mat.color.setRGB(1, 0.42 + k * 0.4, 0.1 + k * 0.1); trail -= dt; const smoke = trail < 0; if (smoke) trail = 0.06;
      act.forEach((a, i) => { const p = s.p[i], g = carts[i]; spin[i] = p.h ? spin[i] + dt * 15 : 0; const side = (p.vx * Math.cos(a.yaw) - p.vz * Math.sin(a.yaw)) * 0.035; g.position.set(a.x, 0, a.z); g.rotation.set(0, a.yaw + spin[i], -side, 'YXZ'); a.y = 0.62; a.s = 1.15; a.anim = 'sit'; a.vx = a.vz = 0; a.roll = -side; if (p.h) a.face = 'dizzy'; else if (s.z[i]) a.face = 'happy';
        if (smoke && (s.z[i] || p.d)) env.puff(a.x - Math.sin(a.yaw) * 1.1, 0.3, a.z - Math.cos(a.yaw) * 1.1, s.z[i] ? '#ffb13c' : '#fff6dc', 2, 0.5); });
    },
    on(k, i, x, z) { if (k === 'zoom') { if (i === env.mine) env.sound.whoosh(); env.puff(x, 0.4, z, '#ffc04a', 8); } else if (k === 'lap') { env.word(i, env.say(['Lap!', '一圈！'])); if (i === env.mine) env.sound.gold(); } },
    stop() { for (const m of strips) m.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
