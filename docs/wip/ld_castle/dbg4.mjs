import * as M from '/home/user/prikklok-lands/web/sky/places/castle.js';
const C = M.makeCourse({ level: 'medium' });
for (const s of C.solids) if (Math.hypot(s.x + 30, s.z + 53) < 9 && s.y > 25) console.log(s.kind, s.look, s.x.toFixed(1), s.y.toFixed(1), s.z.toFixed(1), s.r || [s.hx, s.hz], s.h);
for (const h of [...C.hazards, ...C.winds, ...C.lifts]) if (Math.hypot(h.x + 30, h.z + 53) < 9) console.log('haz', h.kind, h.x, h.y, h.z);
