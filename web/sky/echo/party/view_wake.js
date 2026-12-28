// PADDLE PAIR: how it looks. A round pond with reeds, two fat duck boats, floating lanterns. Each half of a boat has the colour of whoever sits there. Your oar has your colour; the foam says when you row at the same time.
import { R, REST, RISE, seat, side, boat, mates } from './rules/wake.js';
import { flock } from './heaven.js';
export const packs = [], tune = 'wake', demo = 5;
// a duck to sit in, two side by side: a wide hull with a tail and a head. L, R: the colours of the two halves
function duck(h, L, R) {
  const Z = [-1.75, -1.35, -0.5, 0.5, 1.25, 1.8, 2.05], W = [0.55, 1.12, 1.42, 1.42, 1.12, 0.55, 0.12], n = Z.length - 1, cream = '#fff3d6', wood = '#d9a566';
  for (const d of [-1, 1]) { const col = d < 0 ? L : R, face = (a, b, c, e, q) => (d < 0 ? h.quad(a, b, c, e, q) : h.quad(e, c, b, a, q)); // d: +x or -x
    for (let k = 0; k < n; k++) { const a = Z[k], b = Z[k + 1], u = W[k] * d, v = W[k + 1] * d; face([u * 0.8, -0.3, a], [v * 0.8, -0.3, b], [v, 0.3, b], [u, 0.3, a], cream); face([u, 0.3, a], [v, 0.3, b], [v * 1.02, 0.58, b], [u * 1.02, 0.58, a], col); face([u * 1.02, 0.58, a], [v * 1.02, 0.58, b], [v * 0.86, 0.58, b], [u * 0.86, 0.58, a], cream); face([u * 0.86, 0.58, a], [v * 0.86, 0.58, b], [v * 0.8, 0.16, b], [u * 0.8, 0.16, a], wood); face([u * 0.86, 0.16, a], [v * 0.86, 0.16, b], [0, 0.16, b], [0, 0.16, a], wood); }
    const u = W[0] * d; face([0, -0.3, Z[0]], [u * 0.8, -0.3, Z[0]], [u * 1.02, 0.58, Z[0]], [0, 0.58, Z[0]], cream); }
  h.box(0, 0.16, -0.12, 2.3, 0.2, 0.62, '#b97f4a').ball(0, 0.62, -1.75, 0.3, cream, 8, 1.1); // the bench and the tail
  h.tube(0, 0.35, 1.72, 0.34, 0.26, 0.75, 9, cream).ball(0, 1.32, 1.8, 0.46, cream, 11).ball(-0.19, 1.45, 2.17, 0.075, '#24383b', 6).ball(0.19, 1.45, 2.17, 0.075, '#24383b', 6).ball(0, 1.24, 2.28, 0.2, '#ff9a2e', 8, 0.5);
  return h;
}
function flower(h, out, inn) { // a paper lotus with a light in it
  for (const [m, r, y, q] of [[7, 0.62, 0.22, out], [6, 0.42, 0.42, inn]]) for (let k = 0; k < m; k++) { const a = (k + (m % 2) / 2) / m * 6.2832, b = 6.2832 / m * 0.5, p = (t, l, u) => [Math.cos(a + t) * l, u, Math.sin(a + t) * l], base = p(0, 0.1, 0), x = p(-b, r * 0.72, y * 0.6), z = p(b, r * 0.72, y * 0.6), top = p(0, r, y + 0.14); h.tri(base, top, z, q).tri(base, x, top, q).tri(base, z, top, q).tri(base, top, x, q); }
  return h.ball(0, 0.38, 0, 0.22, '#ffd66b', 9, 1.25);
}
export function create(St, env) {
  const { THREE } = env, h = St.heap(), N = 48, at = (r, k, y) => [Math.cos(k / N * 6.2832) * r, y, Math.sin(k / N * 6.2832) * r];
  const band = (r, q, y, u, col) => { for (let k = 0; k < N; k++) h.quad(at(r, k + 1, y), at(q, k + 1, u), at(q, k, u), at(r, k, y), typeof col === 'function' ? col(k) : col); };
  band(R + 0.35, R + 0.55, -0.3, 0.3, '#c99b62'); band(R + 0.55, R + 1.05, 0.3, 0.3, k => (k % 2 ? '#e8c890' : '#dcb878')); band(R + 1.05, R + 3.4, 0.28, 0.1, '#86c062'); band(R + 3.4, R + 4.6, 0.1, -0.8, '#6aa552'); 
  for (let k = 0; k < 26; k++) { const a = k * 0.2417 + (k % 3) * 0.05, r = R + 0.2 + (k % 4) * 0.05; if (k % 5 > 2) continue; for (let j = 0; j < 3; j++) { const x = Math.cos(a + j * 0.045) * r, z = Math.sin(a + j * 0.045) * r, y = 0.75 + (k + j * 2) % 3 * 0.2; h.tube(x, -0.1, z, 0.035, 0.03, y, 5, '#5f9a4a').tube(x, y - 0.2, z, 0.075, 0.075, 0.3, 6, '#8a5a34'); } } // cattails along the bank
  for (const [x, z, q] of [[-4.6, 3.7, 0.5], [-5.1, 3, 0.34], [4.9, 3.5, 0.48], [5.3, -2.4, 0.4], [0.6, -5.7, 0.46], [-0.3, -5.9, 0.32], [-5.4, -2.2, 0.42]]) h.tube(x, 0.05, z, q, q, 0.05, 11, '#5fae58');
  St.clay(h, { cast: false, sharp: 0.85 }); St.water(0);
  for (const [n, l] of [['tree_round', [[-7.6, 0.2, -5.2, 1, 0.7], [7.9, 0.2, -4.8, 3, 0.75]]], ['bush', [[-8.9, 0.1, -1.4, 0, 0.7], [9, 0.1, -0.8, 2, 0.7], [-3.4, 0.2, -8.6, 1, 0.7], [3.8, 0.2, -8.5, 4, 0.7]]]]) St.put(n, l, { lo: true });
  const lamp = flock(St, flower(St.heap(), '#ff9fb8', '#ffd0dc'), 9, { sharp: 0.5, glow: 0.35, cast: false }), rich = flock(St, flower(St.heap(), '#ffb52e', '#ffe07a'), 9, { sharp: 0.5, glow: 0.5, cast: false });
  const boats = [0, 1].map(b => { const g = new THREE.Group(), who = mates(env.seats.length, b), of = d => env.colours[who.find(i => side(env.seats.length, i) === d) ?? who[0] ?? 0]; St.root.add(g); St.clay(duck(St.heap(), of(1), of(-1)), { to: g, sharp: 0.6, glow: 0.12, cast: true }); return { g, who }; });
  const oars = env.seats.map((_, i) => { const g = new THREE.Group(), c = St.heap(), d = side(env.seats.length, i), col = env.colours[i]; g.rotation.order = 'YXZ'; c.tube(0, -1.15, 0, 0.055, 0.055, 1.75, 6, '#9a6a3e').box(0, -1.62, 0, 0.07, 0.62, 0.36, col).ball(0, 0.62, 0, 0.09, col, 6); St.root.add(g); St.clay(c, { to: g, sharp: 0.5, glow: 0.12, cast: false }); g.scale.setScalar(1.15); return { g, d }; });
  const geo = new THREE.RingGeometry(0.62, 0.8, 26).rotateX(-Math.PI / 2), mat = new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, depthWrite: false, toneMapped: false, fog: false }), ring = new THREE.Mesh(geo, mat); ring.renderOrder = 5; St.root.add(ring); let wet = 0;
  return {
    box: { x: 7.2, back: -6.9, front: 7, high: 1.6 }, tilt: 0.88, above: 2,
    draw(s, t, dt, act) {
      const M = boats.map(({ g, who }, b) => { const n = who.length || 1; let x = 0, z = 0, yaw = act[who[0]]?.yaw ?? 0; for (const i of who) { const [u, v] = seat([0, 0, 0, 0, act[i].yaw, 0], side(s.n, i)); x += (act[i].x - u) / n; z += (act[i].z - v) / n; } const roll = Math.sin(t * 0.09 + b * 2) * 0.035 - s.w[b][5] * 1.3; g.position.set(x, 0.02 + Math.sin(t * 0.07 + b) * 0.03, z); g.rotation.set(0, yaw, roll, 'YXZ'); return { x, z, yaw }; });
      act.forEach((a, i) => {
        const b = M[boat(s.n, i)], d = oars[i].d, k = Math.min(1, Math.max(0, (t - s.o[i]) / (REST + 3))), pull = k < 1 ? Math.sin(k * Math.PI) : 0, sweep = k < 1 ? Math.cos(k * Math.PI) * 0.75 : -0.15, [x, z] = seat([b.x, b.z, 0, 0, b.yaw, 0], d);
        a.x = x; a.z = z; a.yaw = b.yaw; a.y = 0.4; a.s = 1.45; a.anim = 'sit'; a.vx = a.vz = 0; a.ring = false; a.pitch = -pull * 0.22 + (k < 0.15 ? 0.1 : 0); if (s.p[i].h) a.face = 'dizzy'; else if (pull > 0.4) a.face = 'effort';
        const o = oars[i].g, [u, v] = seat([b.x, b.z, 0, 0, b.yaw, 0], d * 1.75); o.position.set(u, 0.98, v); o.rotation.set(-sweep, b.yaw, d * (pull > 0.05 ? -0.72 : -1.05)); // the blade goes back through the water, then rests above it
      });
      wet -= dt; if (wet < 0) { wet = 0.12; M.forEach((b, i) => { const w = s.w[i]; if (Math.hypot(w[2], w[3]) > 2.4) env.puff(b.x - Math.sin(b.yaw) * 1.7, 0.08, b.z - Math.cos(b.yaw) * 1.7, '#dff6ff', 1, 0.4); }); }
      lamp.clear(); rich.clear(); let gold = null; for (const q of s.q) { const up = Math.min(1, Math.max(0, 1 - (q[3] - t) / RISE)), z = up * (q[2] ? 1.45 + Math.sin(t * 0.25) * 0.1 : 1); (q[2] ? rich : lamp).add(q[0], 0.03 + Math.sin(t * 0.08 + q[0]) * 0.04, q[1], t * 0.012 + q[0], z); if (q[2] && up > 0) gold = q; } lamp.done(); rich.done();
      ring.visible = !!gold; if (gold) { ring.position.set(gold[0], 0.1, gold[1]); ring.scale.setScalar(1.5 + Math.sin(t * 0.25) * 0.2); }
    },
    on(k, i, x, z, s) {
      const ours = i >= 0 && boat(env.seats.length, i) === boat(env.seats.length, env.mine), all = i >= 0 ? mates(env.seats.length, boat(env.seats.length, i)) : [];
      if (k === 'row' || k === 'both') { const w = boats[boat(env.seats.length, i)].g, d = side(env.seats.length, i), [u, v] = seat([w.position.x, w.position.z, 0, 0, w.rotation.y, 0], d * 2.6); env.puff(u, 0.1, v, k === 'both' ? '#ffffff' : '#cdeffb', k === 'both' ? 7 : 3, 0.6); if (ours) env.sound.hiss({ f: 500, to: 1500, len: 0.13, vol: k === 'both' ? 0.13 : 0.08 }); if (k === 'both' && ours) env.sound.pop(4); }
      else if (k === 'get') { env.puff(x, 0.5, z, '#ffd9a0', 8); for (const j of all) env.word(j, '+1'); if (ours) env.sound.pop(6); } else if (k === 'gold') { env.puff(x, 0.7, z, '#ffd45e', 16); for (const j of all) env.word(j, '+3'); if (ours) env.sound.gold(); env.voice(i, 'wee'); }
      else if (k === 'bonk') { env.sound.bonk(); env.puff(x, 0.5, z, '#dff6ff', 12); for (const j of all) env.wobble(j, -1); env.voice(i, 'oh'); if (ours) env.shake(); } else if (k === 'bank') { env.puff(x * 1.15, 0.2, z * 1.15, '#dff6ff', 5); if (ours) env.sound.tone(150, { to: 90, len: 0.12, vol: 0.14, type: 'sine' }); } else if (k === 'shine') env.sound.tone(1300, { to: 1800, len: 0.2, vol: 0.06 });
    },
    stop() { lamp.stop(); rich.stop(); ring.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
