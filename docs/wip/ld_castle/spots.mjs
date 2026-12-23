import * as M from '/home/user/prikklok-lands/web/sky/places/castle.js';
const C = M.makeCourse({ level: 'medium' }), P = C.plan; const { max, abs, hypot } = Math;
const hit = (x, y, z, r = 0.4) => { const o = []; for (const q of C.solids) { if (q.kind === 'land' || q.kind === 'ramp' || q.y < y + 0.3 || q.y - q.h > y + 1.6) continue; const d = q.kind === 'cyl' ? hypot(x - q.x, z - q.z) - q.r : max(abs(x - q.x) - q.hx, abs(z - q.z) - q.hz); if (d < r) o.push([q.kind, q.look, q.x.toFixed(1), q.y.toFixed(1), q.z.toFixed(1), 'd=' + d.toFixed(2)].join(' ')); } return o; };
const say = (n, x, y, z, r) => { const h = hit(x, y, z, r); console.log(h.length ? 'HIT ' : 'ok  ', n, [x, y, z].map(v => v.toFixed(1)).join(','), h.join(' | ')); };
console.log(Object.keys(P).join(' '));
for (const g of C.guards) say('guard ' + g.id, g.x, g.y, g.z, 0.5);
for (const [i, a] of (P.armour || []).entries()) say('armour ' + i, a.x ?? a[0], a.y ?? a[1], a.z ?? a[2], 0.45);
for (const h of C.homes) { say('home ' + h.id + ' r' + h.r, h.x, h.y, h.z, 0.5); let bad = 0; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; if (hit(h.x + Math.sin(a) * h.r * 0.8, h.y, h.z + Math.cos(a) * h.r * 0.8, 0.35).length) bad++; } if (bad) console.log('     round it blocked', bad, 'of 24'); }
for (const f of C.finds) if (f.y > 40) say('find ' + f.kind, f.x, f.y, f.z, 0.3);
