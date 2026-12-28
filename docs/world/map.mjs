// Draws docs/world/map-<land>.svg from layout.mjs and prints how long every road takes.   node docs/world/map.mjs
import { writeFileSync } from 'node:fs';
import { LANDS, RUN, long, blobs } from './layout.mjs';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const [key, L] of Object.entries(LANDS)) {
  const o = [], P = pts => pts.map(p => p.join(',')).join(' '), T = (x, z, s, t, c = '#2b3440', w = 400, a = 'middle') => o.push(`<text x="${x}" y="${z}" font-size="${s}" fill="${c}" font-weight="${w}" text-anchor="${a}" stroke="#fffaea" stroke-width="${s * .22}" paint-order="stroke" stroke-linejoin="round">${esc(t)}</text>`);
  const all = blobs(L).map(([x, z, r]) => `<circle cx="${x}" cy="${z}" r="${r}"/>`).join('');
  // the turtle: head at +x, legs at the corners, tail
  o.push(`<g fill="#7f9a78" stroke="#5c7357" stroke-width="2"><ellipse cx="258" cy="0" rx="46" ry="36"/><ellipse cx="-246" cy="0" rx="30" ry="12"/>${[[165, -150], [165, 150], [-165, -150], [-165, 150]].map(([x, z]) => `<ellipse cx="${x}" cy="${z}" rx="52" ry="24" transform="rotate(${x * z > 0 ? 40 : -40} ${x} ${z})"/>`).join('')}</g><g fill="#a08d6b">${all.replace(/r="([\d.]+)"/g, (_, r) => `r="${+r + 9}"`)}</g><clipPath id="c">${all}</clipPath><g fill="#d9dca6">${all}</g><g clip-path="url(#c)" filter="url(#f)">${L.regions.map(([, x, z, r, c]) => `<circle cx="${x}" cy="${z}" r="${r + 14}" fill="${c}" opacity=".8"/>`).join('')}</g>`);
  if (L.rock) o.push(`<circle cx="${L.rock[0]}" cy="${L.rock[1]}" r="${L.rock[2]}" fill="#b9c9e6" stroke="#7c8aa8" stroke-width="3"/>`);
  o.push(`<g fill="#6fb6cf">${L.water.map(([x, z, r]) => `<circle cx="${x}" cy="${z}" r="${r}"/>`).join('')}</g>`);
  for (const r of L.ridges) o.push(`<polyline points="${P(r)}" fill="none" stroke="#6d675f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${P(r)}" fill="none" stroke="#a49c8f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
  for (const [, , pts] of L.roads) o.push(`<polyline points="${P(pts)}" fill="none" stroke="#7b6236" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${P(pts)}" fill="none" stroke="#fdf0c8" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>`);
  for (const [x, z, t] of L.small) { o.push(`<circle cx="${x}" cy="${z}" r="3" fill="#e2a52e" stroke="#fff" stroke-width="1"/>`); T(x, z - 4.5, 5.6, t, '#6b4a10'); }
  for (const [t, x, z] of L.passes) { o.push(`<rect x="${x - 5}" y="${z - 5}" width="10" height="10" transform="rotate(45 ${x} ${z})" fill="#7a4fa3" stroke="#fff" stroke-width="1.5"/>`); T(x, z + 14, 7, t, '#5a3580', 600); }
  for (const [t, x, z] of L.regions) T(x, z + (t === 'River Gorge' ? 14 : -28), 11, t, '#22303c', 700);
  { const [t, x, z] = L.mark; o.push(`<path d="M${x - 7} ${z + 8}L${x} ${z - 18}L${x + 7} ${z + 8}Z" fill="#c4472f" stroke="#fff" stroke-width="1.8"/>`); T(x, z + 18, 8, t, '#a2331d', 700); }
  for (const [t, [x, z]] of Object.entries(L.mains)) { o.push(`<circle cx="${x}" cy="${z}" r="6.500" fill="#1f6f8b" stroke="#fff" stroke-width="2"/>`); T(x, z + 17, 9, t, '#10495e', 700); }
  // the old land at the same scale
  const ox = -330, oz = -150; o.push(`<g transform="translate(${ox} ${oz})" fill="#d9dca6" stroke="#8a7a5b" stroke-width="2"><rect x="${-L.old.hx}" y="${-L.old.hz}" width="${L.old.hx * 2}" height="${L.old.hz * 2}" rx="50"/></g>`); T(ox, oz, 11, 'today', '#22303c', 700); T(ox, oz + 13, 8, '150 x 110 m, same scale');
  const lines = L.roads.map(([a, b, pts]) => `${a} to ${b}: ${Math.round(long(pts))} m, ${Math.round(long(pts) / RUN)} s`); console.log(`${L.name}\n  ` + lines.join('\n  '));
  T(-405, 60, 13, L.name + ', 450 x 330 m', '#22303c', 700, 'start'); lines.forEach((t, i) => T(-405, 80 + i * 13, 8.5, t, '#22303c', 400, 'start'));
  [['#1f6f8b', 'main place'], ['#7a4fa3', 'transition'], ['#c4472f', 'landmark, seen from everywhere'], ['#e2a52e', 'something small to find'], ['#8a8276', 'ridge you go round']].forEach(([c, t], i) => { o.push(`<circle cx="-400" cy="${158 + i * 12}" r="4" fill="${c}"/>`); T(-392, 161 + i * 12, 8, t, '#22303c', 400, 'start'); });
  writeFileSync(new URL(`map-${key}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-420 -225 740 450" width="1480" height="900" font-family="Helvetica, Arial, sans-serif"><filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter><rect x="-420" y="-225" width="740" height="450" fill="#bfe0f0"/>${o.join('')}</svg>\n`);
}
