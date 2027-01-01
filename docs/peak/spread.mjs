// Draws the giants' mountain from above, from the measures of the game itself.   node docs/peak/spread.mjs  -> docs/peak/spread.svg (not kept; the picture beside SPREAD.md is made from it); prints how far apart everything is
import { writeFileSync } from 'node:fs';
import { makeCourse, TERRACE, YARD } from '../../web/sky/places/peak.js';
import { floorAt } from '../../web/sky/sim.js';
import { ROADS as EAST, PIT } from '../../web/sky/places/peak_east.js';
import { ROADS as KING, WALLS, RIVER, BRIDGES, SQUARE, PARADE } from '../../web/sky/places/bull_land.js';
import { WAY, BACK } from '../../web/sky/places/peak_way.js';
import { LINE } from '../../web/sky/places/peak_road.js';
import { out } from '../../web/sky/places/peak_turn.js';
const C = makeCourse({ level: 1 }); C.late(); const o = [], STEP = 3, tint = (x, y) => (x > 424 ? '#6b5a58' : x > 262 ? '#a8755c' : y > 30 ? '#eef2f6' : y > 9 ? '#b9c3a8' : '#93b57f');
for (let z = -130; z < 132; z += STEP) { let from = null, c = null; const put = x => { if (c) o.push(`<rect x="${from}" y="${z}" width="${x - from}" height="${STEP + .2}" fill="${c}"/>`); }; for (let x = -130; x <= 640; x += STEP) { const y = floorAt(C, x + 1.5, z + 1.5, 140), n = y > -4 ? tint(x, y) : null; if (n !== c) { put(x); from = x; c = n; } } put(640); }
const line = (p, w, c = '#f6e3ae') => o.push(`<polyline points="${p.map(q => q.slice(0, 2).join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`);
o.push(`<rect x="${RIVER.x - RIVER.half}" y="-84" width="${RIVER.half * 2}" height="168" fill="#ff7a22"/>`); for (const b of BRIDGES) o.push(`<rect x="${RIVER.x - 5}" y="${b.z - b.half}" width="10" height="${b.half * 2}" fill="#cbbfc4"/>`);
for (const r of Object.values(EAST)) if (Array.isArray(r)) line(r, 3); for (const r of Object.values(KING)) line(r.pts, r.w * 2, '#cbbfc4'); line(WAY, 3); line(BACK, 2); line(LINE.map(q => out(...q)), 5, '#a58f8a');
for (const [x, z, a, b] of WALLS) o.push(`<rect x="${x - a}" y="${z - b}" width="${a * 2}" height="${b * 2}" fill="#2c2430"/>`);
const giants = C.guards.filter(g => g.giant).map(g => ({ id: g.id, x: g.x, z: g.z, y: g.y, r: g.r || 15 })), NAME = { nian: 'Old Nian 老年兽', krakel: 'Krakel (under)', diepbek: 'Diepbek (under)', donderwiek: 'Donderwiek (summit)', holle: 'Holle (under)', ashyoke: 'Ashyoke 牛肉面', empress: 'Empress 千足女皇' }, spot = { empress: TERRACE, ashyoke: YARD, nian: PIT };
const T = (x, z, t, s = 9, c = '#1d2530') => o.push(`<text x="${x}" y="${z}" font-size="${s}" fill="${c}" text-anchor="middle" stroke="#fffaf0" stroke-width="2.4" paint-order="stroke" font-weight="700">${t}</text>`);
for (const g of giants) { const q = spot[g.id] || g, under = g.y < -4; o.push(`<circle cx="${q.x}" cy="${q.z}" r="${spot[g.id]?.r || 12}" fill="${under ? 'none' : '#c4472f55'}" stroke="#c4472f" stroke-width="2" ${under ? 'stroke-dasharray="4 3"' : ''}/>`); T(q.x, q.z + 3, NAME[g.id] || g.id, 8, '#8c2415'); }
T(0, 84, 'Ship'); T(20, 47, 'Camp'); o.push('<rect x="3" y="50" width="16" height="16" fill="#3d7fd966" stroke="#3d7fd9" stroke-width="1.5"/>'); T(35, 61, 'free: 16 x 16', 7, '#2a5ea8'); T(160, -12, "The Daughter's Back 幼狮背", 11); T(SQUARE.x - 2, SQUARE.z + 24, 'Market', 8); T(PARADE.x, PARADE.z + 24, 'Parade ground', 8); T(336, -96, 'The Horned Kingdom 牛角王国', 12); T(412, -40, 'Horned Gate 牛角关', 8); T(500, 56, 'The long road: rocks, gates, hammers', 9);
writeFileSync(new URL('spread.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-135 -135 780 275" width="1560" height="550" font-family="Helvetica, Arial, sans-serif"><rect x="-135" y="-135" width="780" height="275" fill="#dfe7ef"/>${o.join('')}</svg>`);
const top = giants.filter(g => g.y > -4); for (let i = 0; i < top.length; i++) for (let k = 0; k < i; k++) console.log(`${top[k].id} - ${top[i].id}: ${Math.round(Math.hypot(top[i].x - top[k].x, top[i].z - top[k].z))} m`);
const long = p => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); for (const [k, p] of [...Object.entries(EAST).filter(e => Array.isArray(e[1])), ...Object.entries(KING).map(([k, r]) => ['king ' + k, r.pts]), ['to the empress', WAY], ['round the back', BACK]]) console.log(`road ${k}: ${Math.round(long(p))} m`);
