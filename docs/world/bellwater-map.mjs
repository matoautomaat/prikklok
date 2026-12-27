// Draws docs/world/bellwater-map.webp (before and after, same scale) from the numbers of the land itself, and prints the walking times.
//   NODE_PATH=$(npm root -g) node docs/world/bellwater-map.mjs
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { writeFileSync } from 'node:fs';
import * as L from '../../web/sky/places/bellwater_land.js';
import { lawn } from '../../web/sky/places/turtle.js';
const PACE = 7, len = p => p.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - p[i][0], z - p[i][1]), 0), n1 = v => Math.round(v * 10) / 10;
export const times = L.LEGS.map(l => { const a = l.pts[0], b = l.pts.at(-1), m = len(l.pts); return { id: l.id, from: l.from[0], to: l.to[0], road: Math.round(m), seconds: Math.round(m / PACE), straight: Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])) }; });
// what it was: the land of December 2026, for the picture
const OLD = { road: [[0, 40], [-2, 31], [-14, 24], [-28, 26], [-41, 21], [-46, 13], [-55, 6], [-54, -5], [-43, -9], [-30, -6], [-19, 2], [-8, 5], [4, 5], [16, 5], [29, 11], [42, 16], [54, 11], [59, 2], [55.6, -4], [55.4, -28.6], [46, -31], [38, -38], [28, -36], [19, -31.2], [-3.5, -31], [-12, -29]],
  river: [[13, -17], [8.5, -10], [5, -2], [4, 6], [7, 13], [13, 19], [21, 25], [30, 31], [38, 38]], pool: [[-42, 4, 7.5], [-46, 7, 5], [-37.5, 1.5, 5]], high: [[36, -34, [[0, -1, 11], [13, 2, 8.5], [-11, 0, 8.4], [5, -4, 8]]], [-22, -27, [[0, 0, 18.6], [1, -13, 9], [11, 3, 9.5]]]],
  places: [['Wharf', 0, 40, 'main'], ['Croaker', -37, 1.5, 'giant'], ['Plough', 43.5, 8.6, 'giant'], ['Bellhart', -22, -27, 'giant'], ['Seven Beds', 52, 36, 'princess'], ['Trader', 16.5, 40.5, 'princess'], ['Bell Spire', 30, 92, 'main']] };
const at = (x, z) => `${n1(x)},${n1(z)}`, line = (p, c, w, o = '') => `<polyline points="${p.map(q => at(...q)).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const blobs = (x, z, l, c, g = 0) => l.map(([a, b, r]) => `<circle cx="${n1(x + a)}" cy="${n1(z + b)}" r="${r + g}" fill="${c}"/>`).join('');
const cliff = (x, z, l, c, h) => blobs(x, z + Math.min(5, h * .22), l, '#7d6a55', 1.2) + blobs(x, z, l, c);
const mark = { main: '#fff6dd', giant: '#d8442f', princess: '#e58bc0' }, dot = (x, z, k, s = 1) => `<circle cx="${x}" cy="${z}" r="${3.6 * s}" fill="${mark[k]}" stroke="#2d2a26" stroke-width="${1.1 * s}"/>`;
const text = (x, z, t, s = 8.4, a = 'middle', c = '#2b2a28') => `<text x="${x}" y="${z}" font-size="${s}" text-anchor="${a}" fill="${c}" stroke="#fffbea" stroke-width="${s * .26}" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
const TINT = { field1: '#cfc35e', field2: '#dccb62', village: '#dcae74', upper: '#e6b9b4', gorgeE: '#9fb29b', gorgeW: '#9fb29b', gorgeN: '#8ba39b', eyrie: '#c8d2d4', moor: '#a7a0bb' }, SUN = { heron: '#a9b96a', dyke: '#a9b96a', otter: '#a9b96a', fox: '#a9b96a', drum: '#a9b96a', gull: '#a9b96a', root1: '#7f9a58', root2: '#7f9a58' };
const C = L.MIDDLE, high = (y, b, c) => cliff(0, 0, b, c, y), REG = [[-128, 22, 'REED LAKES 芦苇湖'], [-18, -26, 'PASTURES 钟铃牧场'], [-160, -128, 'TERRACES 梯田'], [-30, -144, 'BELL ORCHARDS 铃花果园'], [152, -100, 'MOSSY WOOD 苔根老林'], [150, -206, 'WATERFALL GORGE 飞瀑峡'], [-44, -238, 'HIGH MOORS 雾原'], [196, -4, 'SPIRE BAY 钟石湾']];
const ridge = ([, ...p], c) => `<g transform="translate(0 2)">${line(p, '#7d6a55', 17.4)}</g>${line(p, c, 16)}`;
const now = `<g>${blobs(C.x, C.z + 8, lawn(L.SIZE), '#6d5a45', 3)}${blobs(C.x, C.z, lawn(L.SIZE), '#8fbb62')}
 ${line(L.RIVERS.lower, '#4fa3b8', 8)}${L.LAKES.map(([x, z, r]) => blobs(x, z, [[0, 0, r]], '#4fa3b8')).join('')}
 ${['field1', 'field2', 'village', 'upper'].map(k => { const [y, , b] = L.HIGHLAND[k]; return high(y, b, TINT[k]); }).join('')}${line(L.RIVERS.upper, '#4fa3b8', 8)}
 ${Object.entries(L.RIDGES).map(([k, r]) => ridge(r, SUN[k])).join('')}
 ${Object.values(L.HEADS).map(([y, , b]) => high(y, b, '#97a85c')).join('')}
 ${['gorgeE', 'gorgeW', 'gorgeN', 'moor', 'eyrie'].map(k => { const [y, , b] = L.HIGHLAND[k]; return high(y, b, TINT[k]); }).join('')}
 <circle cx="${L.TEMPLE.x}" cy="${L.TEMPLE.z}" r="${L.TEMPLE.r}" fill="#5aa7b4" stroke="#8d8577" stroke-width="3"/>${line([[121, -203], [121, -196]], '#e9fbff', 9)}${line([[69, -71], [69, -64]], '#e9fbff', 8)}
 ${blobs(L.MOVED.spire[2][0], L.MOVED.spire[2][1], [[0, 0, 13]], '#9a8c79')}
 ${L.LEGS.map(l => line(l.pts, '#6a5136', 5.4) + line(l.pts, '#f4e3b8', 3.6)).join('')}${line([[141, -172], [103, -172]], '#a5522f', 3.4)}
 ${L.SHORT.map(([, how, p]) => line(p, { rail: '#c02f2f', glide: '#7a4fc4', lift: '#19a0a8', boat: '#0f5f9e', gate: '#d07a12' }[how], 2.2, 'stroke-dasharray="4 3.6"')).join('')}
 ${L.PLACES.map(([n, x, z, k]) => dot(x, z, k) + text(x, n[0] === 'Trader from the Palace' ? z + 12 : z - 6.4, n[0], 7.4)).join('')}${REG.map(([x, z, t]) => text(x, z, t, 9.6, 'middle', '#3c4a2c')).join('')}
 ${times.map((t, i) => { const p = L.LEGS[i].pts, m = p[Math.floor(p.length * .5)]; return `<circle cx="${m[0]}" cy="${m[1]}" r="8.4" fill="#26435a"/><text x="${m[0]}" y="${m[1] + 2.8}" font-size="8" text-anchor="middle" fill="#fff">${t.seconds}s</text>`; }).join('')}</g>`;
const was = `<g>${blobs(0, 4, lawn(1), '#6d5a45', 2)}${blobs(0, 0, lawn(1), '#8fbb62')}${line(OLD.river, '#4fa3b8', 7)}${OLD.pool.map(([x, z, r]) => blobs(x, z, [[0, 0, r]], '#4fa3b8')).join('')}${OLD.high.map(([x, z, b]) => cliff(x, z, b, '#b4b9a0', 8)).join('')}${line(OLD.road, '#6a5136', 4)}${line(OLD.road, '#f4e3b8', 2.6)}${blobs(30, 92, [[0, 0, 13]], '#9a8c79')}${OLD.places.map(([n, x, z, k]) => dot(x, z, k, .8) + text(x, z - 5, n, 6)).join('')}</g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-460 -300 710 430" width="1775" height="1075" font-family="Noto Sans CJK SC, WenQuanYi Zen Hei, sans-serif" font-weight="600"><rect x="-460" y="-300" width="710" height="430" fill="#bfdfe9"/>
 ${now}<g transform="translate(-350 -60)">${was}</g>${text(-350, -140, 'BEFORE', 15)}${text(-350, -126, '150 × 110 m, one road of 48 s', 8)}${text(0, -282, 'AFTER', 15)}${text(-350, 72, 'same scale', 8)}
 ${text(-448, 92, 'red dot: giant · pink: princess · dark circle: seconds on foot (7 m/s)', 7.4, 'start')}${text(-448, 104, 'dashed: red rail · purple over the roofs · teal lift · blue boat · orange gate', 7.4, 'start')}
 <line x1="120" y1="112" x2="220" y2="112" stroke="#222" stroke-width="2"/>${text(170, 106, '100 m = 14 s', 8)}</svg>`;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.table(times); console.log('whole road', times.reduce((s, t) => s + t.road, 0), 'm', times.reduce((s, t) => s + t.seconds, 0), 's');
  const { chromium } = createRequire(import.meta.url)('playwright'); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1775, height: 1075 } });
  await p.setContent(`<body style="margin:0">${svg}</body>`); const png = await p.screenshot(); await b.close();
  const out = process.argv[2] || fileURLToPath(new URL('./bellwater-map.png', import.meta.url)); writeFileSync(out, png);
}
