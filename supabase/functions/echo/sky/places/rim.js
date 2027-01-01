// WOLKENTUIN, the lands: the mossy rim of the turtle as something you bump into and stand on. The picture is assets/turtle.pack (echo/turtles.js); before this you walked through it and fell off the world.
//   rimWood(C)   the bodies: a shelf of moss outside the lawn, and behind it the hedge. places/wharf.js puts them down with the harbour, on the phone and at the service
//   rimAt(C, x, z)   how far (x, z) is inside the hedge, below 0: in it. Nobody lives, sleeps or waits in there
// On a wide land the rim is pressed down to a bank of a metre (Bellwater: turtle({ rim: .43 })). That is ground like the lawn: you walk up it, over it and back down. Only at its far side,
// where it bends down into the sky, something low stops your feet; over that you can still jump or fly.
// How high it stands is measured from the picture itself (tests/sky/tools/rim.cjs writes rim_table.js). Where a harbour lies there is none, there you go on board.
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and at the service
import { RIM } from './rim_table.js';

const { sin, cos, min, max, sqrt, atan2, PI, floor } = Math, N = 120, STEP = 2 * PI / N, made = {};
const table = land => made[land] ||= RIM[land] && Array.from({ length: N }, (_, i) => { const n = k => parseInt(RIM[land].slice(i * 18 + k * 3, i * 18 + k * 3 + 3), 36) / 100, wall = n(1); return wall ? { foot: n(0), wall, crest: n(2), high: n(3) - 10, end: n(4), half: n(5) - 10 } : null; });
const lerp = (a, b, t) => a + (b - a) * max(0, min(1, t));

// the foot of the hedge, every three degrees from one direction to another: a wide lawn runs on to there, or there is a ditch before the moss (places/skerry.js)
export const feet = (land, T, from, to) => { const l = table(land), out = []; for (let i = from / 3; i <= to / 3; i++) { const p = l[(i + N) % N]; if (p) out.push([T.x + sin(i * STEP) * (p.foot - 2), T.z + cos(i * STEP) * (p.foot - 2)]); } return out; };

// a rim nowhere higher than this is a bank: you walk on it
const BANK = 1.5, flat = {}; export const isBank = land => flat[land] ??= !!table(land) && table(land).every(p => !p || p.high < BANK);
// ground for a lawn (blobs of r, from the middle of the turtle; parts: from which to which degree) all round, `back` metres inside the place where the moss comes up through the lawn: a lawn that reaches them leaves no ditch before the bank
export const shore = (land, back, r, parts = [[0, 360]]) => (table(land) || []).flatMap((p, i) => (p && parts.some(([a, b]) => i * 3 >= a && i * 3 <= b) ? [[sin(i * STEP) * (p.wall - back), cos(i * STEP) * (p.wall - back), r]] : []));

export function rimAt(C, x, z) {
  const T = C.turtle, l = T && table(C.harbour?.key); if (!l) return 99; const dx = x - T.x, dz = z - T.z, r = sqrt(dx * dx + dz * dz), a = atan2(dx, dz) / STEP, u = a < 0 ? a + N : a, i = floor(u) % N, p = l[i], q = l[(i + 1) % N]; if (!p || !q) return 99;
  const t = u - floor(u); return max(lerp(p.wall, q.wall, t) - r, r - lerp(p.end, q.end, t));
}

export function rimWood(C) {
  const T = C.turtle, l = T && table(C.harbour?.key), out = []; if (!l) return out;
  const PART = 4; // twelve degrees to a piece: so only who is near it asks for it
  for (let i = 0; i < N; i += PART) { const at = []; for (let k = 0; k <= PART; k++) at.push(l[(i + k) % N]); if (!at.some((p, k) => k && p && at[k - 1])) continue;
    const a0 = i * STEP, seg = (x, z) => { const dx = x - T.x, dz = z - T.z; let a = atan2(dx, dz); if (a < 0) a += 2 * PI; let u = (a - a0) / STEP; if (u < -N / 2) u += N; if (u > N / 2) u -= N; const k = max(0, min(PART - 1, floor(u + 1e-9))) /* on the seam itself: the next piece, whatever the last digit says */, p = at[k], q = at[k + 1], r = sqrt(dx * dx + dz * dz); return { r, u, t: u - k, p, q, side: max(-u, u - PART) * STEP * r }; };
    const mix = (s, key) => lerp(s.p[key], s.q[key], s.t); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = 0;
    at.forEach((p, k) => { if (p) for (const r of [p.foot, p.end]) { const x = T.x + sin(a0 + k * STEP) * r, z = T.z + cos(a0 + k * STEP) * r; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); top = max(top, p.high); } });
    const all = at.filter(Boolean).flatMap(p => [p.high, p.half]); // span: between which heights the top lies (combat/profile_ground.js); lerp never goes past its ends, and where nothing stands it is T.y - 9
    const body = (o, sd, high, span) => out.push({ kind: 'land', look: 'none', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2 + 1, hz: (z1 - z0) / 2 + 1, x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1, sd: (x, z) => { const s = seg(x, z); return s.p && s.q ? max(sd(s), s.side - 0.02) : 9; }, top: Object.assign((x, z) => { const s = seg(x, z); return s.p && s.q ? high(s) : T.y - 9; }, span), ...o, ...(o.name === 'moss' ? { ring: (x, z) => { const s = seg(x, z); return s.p && s.q && s.side < 0.05 ? sd(s) : 9; } } : {}) }); // ring: how far to its edge without the seams between the pieces (the map)
    if (isBank(C.harbour?.key)) { // one piece of ground from under the lawn to the far side, as it is drawn: no step at the foot of the hedge
      body({ name: 'moss', y: T.y + top, h: 3 }, s => max(mix(s, 'foot') - s.r, s.r - mix(s, 'end')), s => { const r = s.r, foot = mix(s, 'foot'), wall = mix(s, 'wall'), crest = mix(s, 'crest'), high = mix(s, 'high'), end = mix(s, 'end'), mid = (crest + end) / 2; return T.y + (r < wall ? lerp(-4, 0.5, (r - foot) / max(0.1, wall - foot)) : r < crest ? lerp(0.5, high, (r - wall) / max(0.1, crest - wall)) : r < mid ? lerp(high, mix(s, 'half'), (r - crest) / max(0.1, mid - crest)) : lerp(mix(s, 'half'), 0, (r - mid) / max(0.1, end - mid))); }, { lo: T.y - 9, hi: T.y + max(0.5, ...all) });
      body({ name: 'high', edge: true, wall: true, y: T.y + 1.5, h: 1.45 }, s => max(mix(s, 'end') - 1.2 - s.r, s.r - mix(s, 'end') + 0.4), () => T.y + 1.5, { lo: T.y - 9, hi: T.y + 1.5 }); continue; } // 'high': nobody pulls himself up on it; lower than 1.5: nobody hangs on it
    body({ name: 'moss', y: T.y + 0.5, h: 1.2 }, s => max(mix(s, 'foot') - s.r, s.r - mix(s, 'wall') - 0.3), s => T.y + lerp(-4, 0.5, (s.r - mix(s, 'foot')) / max(0.1, mix(s, 'wall') - mix(s, 'foot'))), { lo: T.y - 9, hi: T.y + 0.5 });
    body({ name: 'rim', wall: true, y: T.y + top, h: top + 1.6 }, s => max(mix(s, 'wall') - s.r, s.r - mix(s, 'end')), s => { const u = (s.r - mix(s, 'crest')) / max(0.1, mix(s, 'end') - mix(s, 'crest')); return T.y + (u < 0.5 ? lerp(mix(s, 'high'), mix(s, 'half'), u * 2) : lerp(mix(s, 'half'), 0, u * 2 - 1)); }, { lo: T.y + min(-9, ...all), hi: T.y + max(0, ...all) }); }
  return out;
}
