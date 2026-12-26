// Where a find comes to lie: flat, safe ground beside the beaten animal, on your side of it and in your sight. Pure sums, nothing is drawn or decided here.
const { sin, cos, atan2, abs, hypot } = Math, TURNS = [.75, -.75, 1.25, -1.25, .25, 2, -2, Math.PI];
export const FAR = 32; // further away than this nobody sees it lie any more: then only the card tells
// Flat enough, and not at an edge: the ground all round is there too.
export function flat(floor, x, z, y, r = .42) {
  const h = floor(x, z, y); if (!Number.isFinite(h) || abs(h - y) > .8) return null;
  for (let i = 0; i < 4; i++) { const q = floor(x + r * sin(i * 1.571), z + r * cos(i * 1.571), h); if (!Number.isFinite(q) || abs(q - h) > .22) return null; }
  return h;
}
// -> a place for each of n things, never two on one place. p: you, e: where the animal fell.
export function places({ floor, visible = () => true, p, e, n = 1, r = .5 }) {
  const out = [], to = atan2(p.x - e.x, p.z - e.z), clear = (x, z) => out.every(q => hypot(q.x - x, q.z - z) > .8) && hypot(p.x - x, p.z - z) > .7;
  for (const d of [r + .65, r + 1.2]) for (const a of TURNS) {
    if (out.length >= n) return out;
    const x = e.x + d * sin(to + a), z = e.z + d * cos(to + a); if (!clear(x, z)) continue;
    const y = flat(floor, x, z, e.y); if (y !== null && visible(p, { x, y, z })) out.push({ x, y, z });
  }
  // It fell on a rock or over an edge: then beside you, where you can stand.
  for (const a of TURNS) { if (out.length >= n) break; const x = p.x + 1.1 * sin(to + a + Math.PI), z = p.z + 1.1 * cos(to + a + Math.PI), y = clear(x, z) ? flat(floor, x, z, p.y) : null; if (y !== null) out.push({ x, y, z }); }
  return out;
}
