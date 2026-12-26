// The map of Ebbstone Coast, before and after, as an svg: node tests/sky/tools/skerry-map.mjs > docs/world/skerry.svg   (the walking times too: --times)
import { lawn } from '../../../web/sky/places/turtle.js';
import { BLOBS, shoreOf } from '../../../web/sky/places/skerry_beach.js';
import * as P from '../../../web/sky/places/skerry_plan.js';
import * as F from '../../../web/sky/places/skerry_discover.js';
import { PACE } from '../../../web/sky/kit.js';
const len = l => l.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0), T = P.TURTLE;
export const times = () => Object.fromEntries([...Object.entries(P.WAYS), ...Object.entries(P.SPOKES)].map(([k, l]) => [k, [Math.round(len(l)), Math.round(len(l) / PACE)]]));
if (process.argv.includes('--times')) { console.log(times()); process.exit(); }
const out = [], X0 = -175, Z0 = -290, W = 505, H = 400, OX = 0, OLD = { x: 700, z: -90 };
const c = (x, z, r, f, o = 1, more = '') => out.push(`<circle cx="${x.toFixed(1)}" cy="${z.toFixed(1)}" r="${r}" fill="${f}" opacity="${o}" ${more}/>`);
const line = (l, s, w, more = '') => out.push(`<polyline points="${l.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`);
const text = (x, z, s, z2 = 7, f = '#24333a', a = 'middle') => out.push(`<text x="${x}" y="${z}" font-size="${z2}" fill="${f}" text-anchor="${a}" stroke="#fffaf0" stroke-width="1.6" paint-order="stroke">${s}</text>`);
const ground = (lawnBlobs, [x, z], f) => { for (const [a, b, r] of lawnBlobs) c(a + x, b + z, r + 2, '#8c8a6a'); for (const [a, b, r] of lawnBlobs) c(a + x, b + z, r, f); };
const sea = (dx, dz) => { const l = []; for (let x = -92; x <= -30; x += 4) l.push([x + dx, shoreOf(x) + dz]); out.push(`<polygon points="${[...l, [-30 + dx, 87 + dz], [-92 + dx, 87 + dz]].map(q => q.join()).join(' ')}" fill="#7fc3cf"/>`); };
// after
ground(lawn(T.size), [T.x, T.z], '#cbd39c'); for (const [a, b, r] of BLOBS) c(a, b, r, '#efe0b4'); sea(0, 0);
const TINT = { sk_wharf: '#d9c08a', sk_salt: '#b9c98b', sk_beach: '#f1dfae', sk_dunes: '#ecd59c', sk_pines: '#7f9c78', sk_snow: '#f4f8fd', sk_rime: '#cfe2ec', sk_shore: '#a59a86', sk_stones: '#8f8f93', sk_cliffs: '#b8b3a2', sk_pools: '#9fc6c0', sk_lamp: '#b79bb0', sk_ebb: '#9ec4a4' };
out.push('<g filter="url(#soft)">'); for (const [k, x, z, r] of P.REGIONS) c(x, z, r * .95, TINT[k], .85); out.push('</g>');
for (const w of P.WALLS) { line(w.pts, '#4d5146', w.w + 2); line(w.pts, '#7f8a66', w.w - 2); } // the ridges
for (const l of [...Object.values(P.WAYS), ...Object.values(P.SPOKES)]) { line(l, '#7d6a42', 4.4, 'opacity=".5"'); line(l, '#fbeec4', 3); }
for (const [k, , x, z] of F.LAID) c(x, z, 2.6, '#c65f3f', 1, 'stroke="#fff" stroke-width=".8"');
for (const [n, x, z] of P.MAIN) c(x, z, 5, '#2c5f73', 1, 'stroke="#fff" stroke-width="1.4"');
const names = { sk_wharf: 'Ebbstone Wharf', sk_salt: 'Saltgrass', sk_beach: 'Coral Beach', sk_dunes: 'Wreck Dunes', sk_pines: 'Hush Pines', sk_snow: 'Snow headland', sk_rime: 'Rime Flats', sk_shore: 'Sleeping Shore', sk_stones: 'Basalt Field', sk_cliffs: 'Gull Cliffs', sk_pools: 'Tide-pool Maze', sk_lamp: 'Lamp Hill', sk_ebb: 'Ebb Rocks' };
for (const [k, x, z] of P.REGIONS) text(x, z + (k === 'sk_beach' ? 14 : k === 'sk_wharf' ? 22 : k === 'sk_snow' ? -26 : 12), names[k], 9);
const mid = l => l[l.length >> 1], tm = times(); for (const k in P.WAYS) { const [x, z] = mid(P.WAYS[k]); text(x, z - 7, `${tm[k][0]} m, ${tm[k][1]} s`, 7, '#7a2f1c'); } text(80, -148, `up ${tm.climb[1]} s`, 7, '#7a2f1c');
// before, on the same scale
const o = [385 - 0, -215]; ground(lawn(1), o, '#cbd39c'); for (const [a, b, r] of BLOBS) c(a + o[0], b + o[1], r, '#efe0b4'); sea(...o);
const WEST = [[0, 40], [-4, 31], [-15, 24.5], [-28, 20], [-35, 11], [-32, 0], [-21, -5], [-10, -8]], EAST = [[0, 40], [9, 32], [22, 28], [33, 19], [34, 6], [27, -4], [20, -10]], WAY = [[-1, 40.4], [-18, 41.8], [-41, 45], [-60, 43]];
for (const l of [WEST, EAST, WAY]) line(l.map(q => [q[0] + o[0], q[1] + o[1]]), '#fbeec4', 3); for (const [n, x, z, dy] of [['wharf', 0, 40, 10], ['beach', -60, 43, 10], ['palace', -54, -22, -6], ['Skerrok', -4.5, -10.5, -8]]) { c(x + o[0], z + o[1], 4, '#2c5f73', 1, 'stroke="#fff"'); text(x + o[0], z + o[1] + dy, n, 7); }
text(385, -281, 'BEFORE, same scale', 10); text(385, -120, `wharf to beach ${Math.round(len(WAY) / PACE)} s`, 7, '#7a2f1c'); text(385, -110, `wharf to Skerrok ${Math.round(len(WEST) / PACE)} s`, 7, '#7a2f1c');
text(-165, -274, 'AFTER: the great Ebbstone Coast', 12, '#24333a', 'start'); line([[330, 60], [380, 60]], '#24333a', 1.5); text(355, 54, '50 m, 7 s running', 7);
c(345, 0, 5, '#2c5f73'); text(354, 3, 'main place', 7, '#24333a', 'start'); c(345, 14, 2.6, '#c65f3f'); text(354, 17, 'something to discover', 7, '#24333a', 'start');
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X0} ${Z0} ${W + 115} ${H - 10}" font-family="sans-serif"><defs><filter id="soft"><feGaussianBlur stdDeviation="9"/></filter></defs><rect x="${X0}" y="${Z0}" width="700" height="${H}" fill="#dfeef2"/>${out.join('\n')}</svg>`);
