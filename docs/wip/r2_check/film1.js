for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; } let n; const s = by('s1'); by('s2').rest_ = 9999; const T = by('g12');
const V = (a, d, h, f, t) => () => { const y = s.yaw + a; return [s.x + Math.sin(y) * d, s.y + h, s.z + Math.cos(y) * d, s.x + Math.sin(s.yaw) * f, s.y + t, s.z + Math.cos(s.yaw) * f]; };
await spot(T.x - 1.2, T.z + 2.2, 0, 700); C.serve(T.at.id, 'soup'); n = 0; while (!s.load && n++ < 1500) sim(0.05); sim(1.2); await out('w_walk', { n: 8, w: 200, h: 340, dt: 0.12, fov: 34, cam: V(1.2, 2.6, 1.35, 0, .85) });
n = 0; while (!(Math.hypot(s.x - T.x, s.z - T.z) < 1.25 && !s.walks) && n++ < 900) sim(0.05);
await out('w_serve', { n: 8, w: 200, h: 340, dt: 0.45, fov: 38, cam: V(1.0, 2.2, 1.75, .35, .95) });
const b = by('g03'); await spot(b.x + 1.6, b.z + 1.2, 0, 700); sim(1.5); C.now.eat(b); await out('w_eat', { n: 8, w: 200, h: 340, dt: 0.5, fov: 30, cam: () => { const y = b.yaw + 0.8; return [b.x + Math.sin(y) * 1.9, b.y + 1.4, b.z + Math.cos(y) * 1.9, b.x + Math.sin(b.yaw) * 0.2, b.y + 0.85, b.z + Math.cos(b.yaw) * 0.2]; } });
