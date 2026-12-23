import * as M from '/home/user/prikklok-lands/web/sky/places/castle.js';
const C = M.makeCourse({ level: 'medium' });
console.log(Object.keys(C).join(' '));
for (const d of C.decor) if (Math.abs(d.x) < 1.6 && d.z < -27 && d.z > -36) console.log('decor', d.name || d.k, d.x, d.y, d.z, d.s || d.scale);
for (const s of C.solids) if (Math.abs(s.x) < 1.2 && s.z < -26 && s.z > -36 && s.y > 40) console.log('solid', s.kind, s.look, s.x, s.y, s.z, s.r || [s.hx, s.hz], s.h);
