// WOLKENTUIN, the palace of ice: what only the lens feels. The picture has roofs, eaves, towers and raw ice that carry nobody and stop nobody, so the lens stood behind them and you flew
// out of sight. These bodies are only for the lens and stand in no list of the game: under an eave it stays under it, before a tower it comes nearer. They follow castle.js, which knows nothing of them.
// Whoever adds something large to the palace: a row here, and tests/sky/snow_castle_lens.test.mjs says whether you stay in sight. Local metres, as in castle_plan.js.
import { createCastle } from './castle.js';
import { hit } from '../../lens.js';
import { H as MID } from './places.js';
import { moved, WELL, SLIDE } from './castle_plan.js';
const { abs, max, min, sin, cos, exp, sqrt, atan2, hypot, PI } = Math, SIDES = [-1, 1];
export function lensBodies() {
  const L = [], cyl = (x, z, r, y, h) => L.push({ kind: 'land', name: 'lens', x, y, z, hx: r, hz: r, h, sd: (a, b) => hypot(a - x, b - z) - r, top: () => y }), box = (x, z, hx, hz, y, h, less) => L.push({ kind: 'land', name: 'lens', x, y, z, hx, hz, h, sd: less || ((a, b) => { const u = abs(a - x) - hx, v = abs(b - z) - hz; return u > 0 && v > 0 ? hypot(u, v) : max(u, v); }), top: () => y }); // land: whoever is within its outline is not held by it
  // the great roof in three steps, open where the round stair goes up through it
  for (const [hx, z0, z1, y, h] of [[13.1, -13.9, 10, 14.2, 1.5], [10.8, -11.9, 7.7, 15.6, 1.4], [8.6, -10.3, 5.6, 17.3, 1.7]]) { const z = (z0 + z1) / 2, hz = (z1 - z0) / 2; box(0, z, hx, hz, y, h, (a, b) => { const u = abs(a) - hx, v = abs(b - z) - hz, e = u > 0 && v > 0 ? hypot(u, v) : max(u, v), w = b < WELL.z ? WELL.r + .15 - abs(a) : WELL.r + .15 - hypot(a, b - WELL.z); return max(e, w); }); }
  for (const s of SIDES) { box(s * 11.6, -1.75, 1.2, 8.1, 9.9, 1.4); box(s * 7.2, 7.7, 3.9, 1.7, 10.4, 1.3); box(s * 9, 9.6, 2.1, .4, 10.2, 1); // along the walls, and the two wings before the face
    box(s * 13.4, -2.4, .7, 10.4, 4.2, 5.4); // the frozen wave at its foot
    const y = s < 0 ? 0 : -3.4; cyl(s * 13.5, 6, 2.1, 27 + y, 28 + y); for (const [q, f, r] of [[4.9, 0, 4], [9, .3, 3.8], [14.6, .6, 3.4], [19.5, .8, 3], [23.8, 1, 2.6], [27.3, 1, 2]]) cyl(s * 13.5, 6, r, q + y * f, 1.5); // the gate towers, every roof
    cyl(s * 9.3, -9.1, 1.2, 31, 13); for (const [q, r] of [[20.2, 2.7], [24.4, 2.3], [28, 1.9], [30.8, 1.5]]) cyl(s * 9.3, -9.1, r, q, 1.2); } // the slim ones behind
  box(0, 8.1, 5.6, 2.1, 11.3, 1.5); box(0, 7, 4.2, 1.2, 12.6, 1.3); // over the gate
  box(0, 6.2, 2.6, .7, 13, 4.9); for (const s of SIDES) box(s * 2.15, 6.2, .7, .7, 13, 6); // and its ring: lower at the sides than in the middle
  // its foot at the water: the high end of the rail beside the stair, the frozen curtain next to it, the wave round the back, and the seven that broke against the shelf and stayed (castle_sea.js). low: often you look over it
  for (const s of SIDES) { for (let i = 2; i < 5; i++) { const y = .85 * i + 1.5; box(s * 5.5, 14.2 - i * 1.4, .5, .75, y, y + .3); L[L.length - 1].low = true; } box(s * 9.4, 8.35, 3.6, .45, 4.2, 4.6); box(s * 8.7, -13.3, 4.7, .6, 4.2, 5.4); } cyl(0, -12.9, 5.1, 4.2, 5.4);
  for (const [deg, wide, h] of [[52, 24, 1.5], [112, 30, 2.1], [150, 26, 1.7], [188, 30, 2.4], [228, 28, 1.8], [266, 28, 2.2], [306, 24, 1.5]]) { const g = deg * PI / 180, x = sin(g) * 18.3, z = cos(g) * 18.3 - 2, w = wide * PI / 360 * 18.3 * .8; box(x, z, w + .8, w + .8, h, h + 1.2, (a, b) => { const q = hypot(a, b + 2), t = atan2(a, b + 2) - g, u = abs(q - 18.3) - .75, v = abs(atan2(sin(t), cos(t))) * q - w; return u > 0 && v > 0 ? hypot(u, v) : max(u, v); }); L[L.length - 1].low = true; }
  cyl(0, -1.5, 7.9, 25.2, 1.5); cyl(0, -1.5, 6, 26, 1); // the pavilion
  // the raw ice: a wide foot and a thin top, leaning as it does there. [x, z, from, how high, how thick, leaning x, z, how thin above]
  const raw = (x, z, y0, h, r, a, b, slim) => { for (const [t, u, k] of [[0, .5, .98], [.45, .95, (1 + slim) / 2]]) { const m = (t + u) / 2, q = m * m; cyl(x + a * q, z + b * q, r * k, y0 + h * u, h * (u - t)); } };
  for (const s of SIDES) { const h = s < 0 ? 36 : 31;
    [[12.3, -10.2, h, 3.1, 1.6], [15, -11.4, h * .66, 2.4, 3.2], [12.4, -13.4, h * .52, 2.3, 1.8], [15.4, -8.4, h * .4, 2, 3.2], [9.6, -13, h * .4, 1.8, .3], [17.2, -10.4, h * .27, 1.7, 2.8], [13.4, -6.6, h * .3, 1.6, 1.8], [16.4, -13.4, h * .34, 1.7, 2.8], [8, -14.2, h * .22, 1.4, .2], [16.6, -6.4, h * .17, 1.4, 2.2]].forEach(([x, z, y, r, l], i) => raw(s * x, z, -1.2, y + 1.2, r, s * l * (i ? 1 : .5), z < -9 ? -l * .35 : l * .2, i ? .62 : .7));
    [[10.6, 6.3, 15.2, 1.7], [10.9, -9.7, 16.6, 1.9], [12.1, 4.2, 9.6, 1.3], [11.9, -3.4, 8.6, 1.25], [12.1, .6, 7.4, 1.15], [9, 7.5, 7.6, 1.05], [14.2, 2.6, 6.2, 1.5], [14.8, -2.6, 7.6, 1.6]].forEach(([x, z, y, r], i) => { const y0 = x > 13 ? -1.4 : 2.6; raw(s * x, z, y0, y - y0, r, s * (.4 + i * .12), z > 0 ? .3 : -.3, .72); });
    [[10.3, 4.4, 20.6, 1.6], [10.4, -9.3, 21.9, 1.75], [10.4, 1.4, 17.8, 1.15], [10.3, -1.6, 19.2, 1.2], [8.4, 5.6, 18, 1.15], [6.8, -9.9, 20.4, 1.35], ...(s < 0 ? [[10.4, -5.4, 20, 1.35]] : [])].forEach(([x, z, y, r]) => raw(s * x, z, 10.6, y - 10.6, r, s * (.9 + r * .4), z > 3 ? .7 : z < -8 ? -.8 : 0, .55)); }
  // the slide, from below: piece by piece. Whoever sits in it does not want them behind him (run.js: seat)
  for (let i = 2; i + 1 < SLIDE.length; i++) { const [a, b] = [SLIDE[i], SLIDE[i + 1]], n = max(1, Math.round(hypot(b[0] - a[0], b[2] - a[2]) / 1.3)); for (let k = 0; k < n; k++) { const u = (k + .5) / n; if (a[1] + (b[1] - a[1]) * u < 2) continue; cyl(a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, 1.35, a[1] + (b[1] - a[1]) * u + .8, 1.5); L[L.length - 1].slide = true; } }
  return L;
}
export const placeLens = H => lensBodies().map(s => { const q = { ...s, ...moved(s, H), x: s.x + H.x, z: s.z + H.z, cy: s.y }; q.cx = q.x; q.cz = q.z; return q; });

// How far back and how high the lens can be, seen from (x, y, z), about your neck: like lensAt in lens.js, which is for rooms and copied to the server; this one is only for the eye.
const FAN = 20, STEP = .07, WEIGH = 2.6, SPARE = .25, NEAR = 1.1, O = { back: 0, rise: 0 }, close = [], over = [];
export function eavesAt(L, x, y, z, yaw, rise, back) {
  close.length = over.length = 0; for (const s of L) { if (abs(x - s.cx) - s.hx > back + SPARE || abs(z - s.cz) - s.hz > back + SPARE) continue; const foot = s.cy - s.h; if (foot > y + (s.sd(x, z) < 0 ? -.2 : .35)) over.push(s); else if (s.cy > y + .12) { s.e = s.sd(x, z); close.push(s); } }
  const free = a => { const dx = -sin(yaw + a), dz = -cos(yaw + a); let d = back; for (const s of close) { const e = s.e, t = e < .03 && e > -.9 && s.sd(x + dx * .3, z + dz * .3) < e - .1 ? 0 /* you lean against it, it is a little round you: not through the rest of it */ : hit(s, x, z, dx, dz, d, SPARE); if (!s.low || y + rise * t / back < s.cy + .3) d = t; } return d; };
  let d = free(0); for (let i = 1; i <= FAN && i * STEP * WEIGH < d; i++) d = min(d, free(i * STEP) + i * STEP * WEIGH, free(-i * STEP) + i * STEP * WEIGH); // what is a little aside counts less: no leap round a corner
  let up = max(rise * (.85 + .15 * min(1, d / max(.1, back))), sqrt(max(0, 1.7 - d * d))); /* close by also lower: from high above you a leaning block comes in between */ const bx = x - sin(yaw) * d, bz = z - cos(yaw) * d; for (const s of over) if (s.sd(x, z) < SPARE || s.sd(bx, bz) < SPARE || s.sd((x + bx) / 2, (z + bz) / 2) < SPARE) up = min(up, max(s.cy - s.h - SPARE - y, sqrt(max(0, 1 - d * d)))); // under the eave, but never into your own head
  O.back = d; O.rise = up; return O;
}
// around cam.follow, as lens_hill.js: after the lens has found its place, from here to there with springs of its own. on(): the palace stands and you are near it and not in its hall
export function underEaves(cam, H, on) {
  const all = placeLens(H), ride = all.filter(s => !s.slide), plain = cam.follow, spring = (x, v, to, k, dt) => { const e = exp(-k * dt), a = x - to, t = (v + k * a) * dt; return [to + (a + t) * e, (v - k * t) * e]; };
  let w = 0, b = 0, vb = 0, r = 0, vr = 0, h = 0, vh = 0, sat = 0, m = 1, vm = 0, live = true; const mine = (p, dt, o = {}) => {
    const back = plain(p, dt, o), n = cam.now; if (!live || !on() || cam.view || cam.gliding || cam.indoors > .05) { w = 0; return back; }
    if (p.slide > 0 || p.ground?.surf === 'slide') sat = 1; else if (sat > 0) sat -= dt; const L = sat > 0 ? ride : all; // in the slide its own underside is not above you
    const e = max(.03, n.pitch), B = cos(e) * n.dist, R = sin(e) * n.dist, X0 = n.x - cos(n.yaw) * n.side, Z0 = n.z + sin(n.yaw) * n.side, up = n.y + n.up, to = p.glide ? min(up, p.y + n.up) : up; // it looks at you, not a metre above you, or a roof fits in between
    if (o.snap || !w) { h = to - up; vh = 0; } else [h, vh] = spring(h, vh, to - up, 9, dt); const y = up + h;
    if (o.snap || !w) { m = 1; vm = 0; } else [m, vm] = spring(m, vm, max(0, min(1, (hypot(B + b, R + r) - 1.3) / 2.6)), 9, dt); const X = p.x + (X0 - p.x) * m, Z = p.z + (Z0 - p.z) * m; // close by it does not look ahead of you, or you are under the picture
    eavesAt(L, X, y, Z, n.yaw, R, B); let d = O.back, q = O.rise; const v = hypot(p.vx || 0, p.vz || 0); if (v > .5 && !o.snap) { const t = min(.22, .9 / v); eavesAt(L, X + p.vx * t, y, Z + p.vz * t, n.yaw, R, B); d = min(d, O.back); q = min(q, R) === q ? min(q, O.rise) : O.rise < R ? O.rise : max(q, O.rise); } // also where you will be in a moment
    if (o.snap || !w) { b = o.snap ? d - B : 0; r = o.snap ? q - R : 0; vb = vr = 0; w = 1; } if (!o.snap) { [b, vb] = spring(b, vb, d - B, d - B < b ? 14 : 4, dt); [r, vr] = spring(r, vr, q - R, 9, dt); }
    if (abs(b) + abs(r) + abs(h) + 1 - m < .01) return back; const c = max(.02, B + b), u = max(0, R + r); let l = max(min(NEAR, n.dist), hypot(c, u)); const t = max(.03, atan2(u, c)), g = l * cos(t), f = hypot(X - sin(n.yaw) * g - p.x, Z - cos(n.yaw) * g - p.z, y + l * sin(t) - p.y - 1.2); if (f < NEAR) l += NEAR - f; /* what it looks at runs a little ahead of you: never in your own back */ cam.cut({ ...n, x: n.x + X - X0, z: n.z + Z - Z0, up: n.up + h, pitch: atan2(u, c), dist: l }); return back;
  }; cam.follow = mine; return () => { live = false; if (cam.follow === mine) cam.follow = plain; };
}
export function createPalace(K) { const c = createCastle(K); c.eaves = (cam, on) => underEaves(cam, K.places?.H || MID, on); return c; } // the palace of castle.js, with this beside it
