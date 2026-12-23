// route.mjs "x,z;x,z;..."   a way on foot past these points (site), for pace.sh
import { flood } from '/home/user/prikklok-r2/tests/sky/resto_ground.mjs';
const P = process.argv[2].split(';').map(q => q.split(',').map(Number)); let l = [];
for (let i = 0; i < P.length - 1; i++) { const f = flood(0.5, P[i]), w = f.path(...P[i + 1], 1.5); if (!w) { console.error('no way', P[i], P[i + 1]); continue; } l.push(...w); }
const o = [l[0]]; for (let i = 1; i < l.length - 1; i++) { const a = o.at(-1), b = l[i], c = l[i + 1], t = Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); if (t > 0.01 || Math.hypot(b[0] - a[0], b[1] - a[1]) > 2.5) o.push(b); } o.push(l.at(-1)); console.log(o.map(q => q.map(v => v.toFixed(1)).join(',')).join(';'));
