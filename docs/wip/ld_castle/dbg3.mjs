import * as M from '/home/user/prikklok-lands/web/sky/places/castle.js';
const C = M.makeCourse({ level: 'medium' });
C.way.forEach((g, i) => { const s = [].concat(g.s)[0] || {}; console.log(i, s.look, [s.cx ?? s.x, s.cy ?? s.y ?? s.y1, s.cz ?? s.z].map(v => (+v).toFixed(1)).join(','), s.r ? 'r' + s.r : 'h' + s.hx + 'x' + s.hz, g.rest || '', g.lift ? 'lift' : '', g.vine ? 'vine' : ''); });
console.log(C.plan.rests.map(r => [r.key, r.x, r.y, r.z].join(',')).join(' | '));
