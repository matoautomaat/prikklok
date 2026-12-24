// WOLKENTUIN: bare trodden earth at the homes of the visitors, so that tall grass does not hide what you look for: under the first prints and
// round each thing you touch. A row may ask for more: bare: [[x, z, r], ...]. main.js gives it to the world before the grass is sown (nature.js: chart).
import { HABITATS } from '../rules/habitat.js';

export function bareOf(land, rows = HABITATS) {
  const out = [];
  for (const row of rows) if (row.land === land) {
    for (const [x, z, r] of row.bare ?? []) out.push({ x, z, r });
    for (const s of row.steps) {
      if (s.kind === 'follow') for (let k = 0; k + 1 < s.marks.length; k++) { const [ax, az] = s.marks[k], [bx, bz] = s.marks[k + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.8)); for (let i = 0; i <= n; i++) out.push({ x: ax + (bx - ax) * i / n, z: az + (bz - az) * i / n, r: 0.26 + 0.1 * ((i * 7 + k) % 3) }); }
      else if (s.kind !== 'still') for (const q of [...(s.parts ?? s.spots ?? s.things ?? []), ...(s.holes ?? [])]) out.push({ x: q.at[0], z: q.at[1], r: 0.62 });
    }
  }
  return out;
}
