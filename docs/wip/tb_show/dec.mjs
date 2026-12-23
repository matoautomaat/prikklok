import * as I from '/home/user/prikklok-turtle/web/sky/places/isles.js';
const m = I.makeCourse({ level: 2 }), n = {}; for (const d of m.decor) (n[d.name] ||= { c: 0, s: 0 }).c++, n[d.name].s = Math.max(n[d.name].s, d.s || 1); console.log(Object.entries(n).map(([k, v]) => `${k}:${v.c}x${v.s.toFixed(1)}`).join(' ')); console.log(Object.keys(I), m.decor[0]);
console.log(JSON.stringify(I.SIZE), JSON.stringify(Object.fromEntries(Object.entries(I.PIECES).map(([k, v]) => [k, [v.r, v.hx, v.hz, v.h]]))).slice(0, 3000));
const near = (x, z, r) => m.decor.filter(d => Math.hypot(d.x - x, d.z - z) < r).map(d => `${d.name} ${d.x.toFixed(1)},${d.y.toFixed(1)},${d.z.toFixed(1)} s${d.s}`); console.log(near(-15, 24, 10)); console.log(m.homes.map(h => `${h.id}:${h.area}:${h.x.toFixed(0)},${h.y.toFixed(1)},${h.z.toFixed(0)} r${h.r} ${h.kind}`).join(' | ')); console.log(Object.keys(m).join());
console.log(JSON.stringify(m.wonders).slice(0, 1500)); console.log(m.wonders.map(q => q.kind + ':' + (q.s || '') + (q.r || '')).join(' '));
console.log(JSON.stringify(m.stones)); console.log(JSON.stringify(m.spots).slice(0,600)); console.log(JSON.stringify(m.areas).slice(0,900));
