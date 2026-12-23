import { makeCourse } from '/home/user/prikklok-lands/web/sky/places/isles.js';
const C = makeCourse({ level: 2 });
const g = (x, z) => { let b = -99, l = -99; for (const s of C.near(x, z)) { if (s.kind === 'land') { if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.sd(x, z) < 0) l = Math.max(l, s.top(x, z)); } else { const r = s.r; const inn = r != null ? Math.hypot(x - s.cx, z - s.cz) < r + 0.3 : Math.abs(x - s.cx) < s.hx + .3 && Math.abs(z - s.cz) < s.hz + .3; if (inn && s.cy > -3) b = Math.max(b, s.cy); } } return [l, b]; };
const out = [];
for (let x = -34; x <= 34; x += 1) for (let z = -14; z <= 48; z += 1) {
  const [l, b] = g(x, z); if (l < -5 || b > l + 0.2) continue;
  for (let a = 0; a < 24; a++) { const w = a * Math.PI / 12, dx = Math.sin(w), dz = Math.cos(w); let ok = true;
    for (let k = 1.2; k < 7 && ok; k += 1.2) for (const q of [-1.9, 0, 1.9]) { const [m, n] = g(x + dx * k + dz * q, z + dz * k - dx * q); if (m > -8 || n > -8) { ok = false; break; } }
    if (!ok) continue; for (let k = 0; k < 4 && ok; k++) for (const q of [-1.5, 0, 1.5]) { const [m, n] = g(x - dx * k + dz * q, z - dz * k - dx * q); if (Math.abs(m - l) > 0.6 || n > m + 0.1) { ok = false; break; } }
    if (ok) out.push([Math.hypot(x - 1, z - 13).toFixed(1), x, z, a, l.toFixed(2), C.areaAt(x, z)?.key]); } }
out.sort((a, b) => a[0] - b[0]); console.log(out.length); for (const o of out.slice(0, 40)) console.log(o.join(' '));
