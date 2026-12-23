for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
const q = C.parties[1], g = by('g07'), k = by('g08'), m = q.who.reduce((a, p) => [a[0] + p.x / 4, a[1] + p.z / 4], [0, 0]); await spot(m[0] + 1.6, m[1] + 1.8, 0, 1500);
const mid = () => [m[0] + 2.3, 1.95, m[1] + 1.9, m[0], 0.95, m[1]];
C.now.toast(q); await out('m_toast', { n: 10, dt: 0.36, first: true, fov: 36, cam: mid });
C.now.laugh(q); await out('m_laugh', { n: 10, dt: 0.25, first: true, fov: 36, cam: mid });
C.now.pour(g, q.who[1]); await out('m_pour', { n: 10, dt: 0.45, first: true, fov: 34, cam: on(g, 2.0, 0.6, 1.5, 0.85) });
C.now.wave(k); await out('m_wave', { n: 10, dt: 0.25, first: true, fov: 32, cam: on(k, 1.7, 0.9, 1.15, 0.72) });
