// WOLKENTUIN: bare trodden earth at the homes of the visitors, so that tall grass does not hide what you look for: under the first prints and
// round each thing you touch. A row may ask for more: bare: [[x, z, r], ...]. main.js gives it to the world before the grass is sown (nature.js: chart).
import { HABITATS } from '../rules/habitat.js';

// The corners of the hidden princesses (rules/tales.js comes much later; this is all the first picture needs of them): a floor without grass.
export const CORNERS = {
  bellwater: [[-70, -117.5, 3.6], [-72.04, -119.25, 0.7], [-74.1, -121.6, 0.9], [-79.4, -122.6, 0.5], [-78.6, -126.6, 0.5], [-75.6, -129.4, 0.5], [-72, -129.2, 0.5], [176.2, -32.5, 4.4], [190, 17.3, 4.5]], skerry: [[203.8, -46, 5.9], [211.6, -42.6, 0.6], [209.4, -50.8, 0.6], [208.4, -39.4, 0.6], [-75, -215.4, 5.4], [154.6, 28.4, 1.2]], peak: [[44, -9.9, 4.4], [-13, -62, 4]],
  haunt: [[53.6, -26, 4.6]], castle: [[-30, -49.8, 4.2], [-24.4, -46.4, 0.6], [-34.9, -42.6, 0.6], [-25.2, -53.8, 0.6]],
  isles: [[62.4, 20.2, 2.2], [58.4, 23.8, 0.6], [67.4, 24.4, 0.6], [69.2, 18.6, 0.6]],
};

export function bareOf(land, rows = HABITATS) {
  const out = rows === HABITATS ? (CORNERS[land] ?? []).map(([x, z, r]) => ({ x, z, r })) : [];
  for (const row of rows) if (row.land === land) {
    for (const [x, z, r] of row.bare ?? []) out.push({ x, z, r });
    for (const s of row.steps) {
      if (s.kind === 'follow') for (let k = 0; k + 1 < s.marks.length; k++) { const [ax, az] = s.marks[k], [bx, bz] = s.marks[k + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.8)); for (let i = 0; i <= n; i++) out.push({ x: ax + (bx - ax) * i / n, z: az + (bz - az) * i / n, r: 0.26 + 0.1 * ((i * 7 + k) % 3) }); }
      else if (s.kind !== 'still') for (const q of [...(s.parts ?? s.spots ?? s.things ?? []), ...(s.holes ?? [])]) out.push({ x: q.at[0], z: q.at[1], r: 0.62 });
    }
  }
  return out;
}

// The hidden princesses: open for everybody.
export const TALES_ON = !/[?&]notales/.test(globalThis.location?.search || ''); // for everybody since release 42; ?notales looks without
