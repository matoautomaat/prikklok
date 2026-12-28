// CLOUD GARDEN: what stands wholly behind the walls of a house, worked out by itself. lighter.js (createHoles) asks per hole: does it lie somewhere in the sight through this window? A garden always does, for one leaf of it.
// Here a line goes out from the lens in every direction, through doors, arches and windows, into the next room and on, until a wall stops it. A box that no line reaches is not drawn. No question to the graphics card,
// so no late answer; and it does not matter which way you look, so nothing comes too late when you turn. A line is worked out only when somebody asks for it.
//   const L = createWalls()   L.look(rooms, eye) before each picture (rooms: resto_rooms.js)   L.hides(box, pad) is that box, pad metres wider, wholly behind a wall
export const LINE = { round: 256, high: 72, up: 1.25, hole: .12, skim: .012, wide: .12, gap: .02, thin: 3, rest: .02, deep: 5 }; // lines all round, and from straight ahead up and down so far (radians); metres a hole counts as wider (skim: and that part of how far off it is), and a box, or that part of how far off it is (the lines go apart); a hole narrower than so many lines gets a few of its own; metres in which nothing is worked out again; holes in a row
const TAU = Math.PI * 2, OPEN = 1e9;

export function createWalls() {
  const { round: N, high: H, up } = LINE, far = new Float32Array(N * H), side = new Int8Array(N * H), wall = new Float32Array(N * H), when = new Int32Array(N * H), sin = new Float32Array(N), cos = new Float32Array(N), sy = new Float32Array(H), cy = new Float32Array(H), slits = [], e = [0, 0, 0], d = [0, 0, 0], R = [0, 0, 0, 0, 0, 0, 0, 0, 0], X = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < N; i++) { sin[i] = Math.sin(i / N * TAU); cos[i] = Math.cos(i / N * TAU); } for (let j = 0; j < H; j++) { const a = ((j + .5) / H * 2 - 1) * up; sy[j] = Math.sin(a); cy[j] = Math.cos(a); }
  let rooms = null, home = null, on = false, n = 0, ex = NaN, ey = NaN, ez = NaN, lines = 0; const next = new Map(), of = h => next.get(h);
  const inside = (b, x, y, z) => x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5];
  // where does this line (d) stop: t metres, a: the side it stops on (1 x, 2 y, 3 z, minus: it looks the other way), at: where that wall stands
  let t = 0, a = 0, at = 0;
  function trace() {
    let r = home, k = 0, was = 0; lines++;
    for (;;) {
      if (++k > LINE.deep) { t = OPEN; a = 0; return; } const b = r.box; t = OPEN; a = 0; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) continue; const q = d[i] > 0 ? b[i + 3] : b[i], s = (q - e[i]) / d[i]; if (s < t) { t = s; a = d[i] > 0 ? i + 1 : -i - 1; at = q; } }
      if (t < was) { t = OPEN; a = 0; return; } was = t; // it only just touched the opening: better too much than too little
      let hole = null; const m = Math.abs(a) - 1, more = LINE.hole + t * LINE.skim; for (let just = 0; just < 2 && !hole; just++) for (const h of r.holes) { // first the one it really goes through, then one it passes closely
        let far2 = 0; if (just) for (let c = 0; c < 3; c++) { const p = e[c] + d[c] * t, o = Math.max(Math.min(h[c], h[c + 3]) - p, 0, p - Math.max(h[c], h[c + 3])); far2 += o * o; } if (just && far2 <= more * more) { hole = h; break; }
        const i = h[0] === h[3] ? 0 : h[1] === h[4] ? 1 : 2; if (Math.abs(d[i]) < 1e-9 || (d[i] > 0) !== (h[i] > (b[i] + b[i + 3]) / 2)) continue; const s = (h[i] - e[i]) / d[i]; if (i !== m && Math.abs(s - t) > .5) continue; const g = just ? more : 0; let ok = true; for (let c = 0; c < 3 && ok; c++) if (c !== i) { const p = e[c] + d[c] * s; ok = p >= Math.min(h[c], h[c + 3]) - g && p <= Math.max(h[c], h[c + 3]) + g; } if (ok) { hole = h; break; } }
      if (!hole) return; const two = of(hole), to = two && (two[0] === r ? two[1] : two[0]); if (!to) { t = OPEN; a = 0; return; } r = to;
    }
  }
  const line = (i, j) => { const q = j * N + i; if (when[q] !== n) { when[q] = n; d[0] = sin[i] * cy[j]; d[1] = sy[j]; d[2] = cos[i] * cy[j]; trace(); far[q] = t; side[q] = a; wall[q] = at; } return q; };
  // the piece of the sky a box fills: R = first and last line round, first and last up, then the same four as angles. false: it is right above, below or round you
  function reach(x0, y0, z0, x1, y1, z1) {
    const dx = Math.max(x0 - ex, 0, ex - x1), dz = Math.max(z0 - ez, 0, ez - z1), near = Math.hypot(dx, dz); if (near < .05) return false; const wide = Math.hypot(Math.max(Math.abs(x0 - ex), Math.abs(x1 - ex)), Math.max(Math.abs(z0 - ez), Math.abs(z1 - ez)));
    const mid = Math.atan2((x0 + x1) / 2 - ex, (z0 + z1) / 2 - ez); let lo = 0, hi = 0; for (let k = 0; k < 4; k++) { let w = Math.atan2((k & 1 ? x1 : x0) - ex, (k & 2 ? z1 : z0) - ez) - mid; w -= TAU * Math.round(w / TAU); if (w < lo) lo = w; if (w > hi) hi = w; }
    const top = y1 - ey, low = y0 - ey, A = Math.atan2(top, top > 0 ? near : wide), B = Math.atan2(low, low < 0 ? near : wide); if (A > up || B < -up) return false;
    R[0] = Math.floor((mid + lo) / TAU * N); R[1] = Math.ceil((mid + hi) / TAU * N); R[2] = Math.max(0, Math.floor((B / up + 1) / 2 * H - .5)); R[3] = Math.min(H - 1, Math.ceil((A / up + 1) / 2 * H - .5)); R[4] = mid + lo; R[5] = mid + hi; R[6] = B; R[7] = A; return true;
  }
  // does a line reach the box X, g metres wider, before it stops
  function hits(X, g, ux, uy, uz, stop, m, w) {
    if (m > 0 ? X[m - 1] >= w - .02 : m < 0 && X[2 - m] <= w + .02) return false; let s0 = 0, s1 = stop; // all of it lies beyond this wall
    let p = 1 / (ux || 1e-9), k = (X[0] - g - ex) * p, l = (X[3] + g - ex) * p; s0 = Math.max(s0, Math.min(k, l)); s1 = Math.min(s1, Math.max(k, l)); if (s0 > s1) return false;
    p = 1 / (uy || 1e-9); k = (X[1] - g - ey) * p; l = (X[4] + g - ey) * p; s0 = Math.max(s0, Math.min(k, l)); s1 = Math.min(s1, Math.max(k, l)); if (s0 > s1) return false;
    p = 1 / (uz || 1e-9); k = (X[2] - g - ez) * p; l = (X[5] + g - ez) * p; return Math.max(s0, Math.min(k, l)) <= Math.min(s1, Math.max(k, l));
  }
  // a narrow opening: lines of its own through it, five across
  function fine(s) {
    const nx = s.w <= LINE.thin + 1 ? 5 : s.w + 1, ny = s.u <= LINE.thin + 1 ? 5 : s.u + 1, l = new Float32Array(nx * ny * 6); let q = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a_ = s.a + (s.b - s.a) * (i + .5) / nx, b_ = s.low + (s.top - s.low) * (j + .5) / ny; l[q++] = d[0] = Math.sin(a_) * Math.cos(b_); l[q++] = d[1] = Math.sin(b_); l[q++] = d[2] = Math.cos(a_) * Math.cos(b_); trace(); l[q++] = t; l[q++] = a; l[q++] = at; } return l;
  }
  return {
    get on() { return on; }, get lines() { return lines; }, get turn() { return n; }, // turn: another number, another place: what you know of a box holds as long as this stays the same
    look(list, eye) {
      if (!list?.length) { on = false; rooms = null; return false; } if (on && list === rooms && Math.abs(eye.x - ex) + Math.abs(eye.y - ey) + Math.abs(eye.z - ez) < LINE.rest) return true; // you stand still: all lines stay as they are
      if (list !== rooms) { rooms = list; next.clear(); for (const r of list) for (const h of r.holes) { const l = next.get(h); if (l) l.push(r); else next.set(h, [r]); } }
      home = null; for (const r of list) if (inside(r.box, eye.x, eye.y, eye.z)) { home = r; break; } on = !!home; if (!on) return false;
      e[0] = ex = eye.x; e[1] = ey = eye.y; e[2] = ez = eye.z; n++; slits.length = 0;
      for (const r of list) for (const h of r.holes) { // a door seen from beside, or a small one far away, can lie between two lines
        if (of(h)[0] !== r) continue; if (!reach(Math.min(h[0], h[3]), Math.min(h[1], h[4]), Math.min(h[2], h[5]), Math.max(h[0], h[3]), Math.max(h[1], h[4]), Math.max(h[2], h[5]))) continue;
        const w = R[1] - R[0], u = R[3] - R[2]; if (Math.min(w, u) <= LINE.thin + 1) slits.push({ i0: R[0] - 1, i1: R[1] + 1, j0: R[2] - 1, j1: R[3] + 1, a: R[4], b: R[5], low: Math.max(R[6], -up), top: Math.min(R[7], up), w, u, l: null });
      }
      return true;
    },
    hides(b, pad = 0) {
      if (!on) return false; const x0 = b.min.x - pad, y0 = b.min.y - pad, z0 = b.min.z - pad, x1 = b.max.x + pad, y1 = b.max.y + pad, z1 = b.max.z + pad, dx = Math.max(x0 - ex, 0, ex - x1), dz = Math.max(z0 - ez, 0, ez - z1), g = Math.max(LINE.wide, Math.hypot(dx, dz) * LINE.gap); X[0] = x0; X[1] = y0; X[2] = z0; X[3] = x1; X[4] = y1; X[5] = z1;
      const o = home.box; if (x1 > o[0] + .02 && x0 < o[3] - .02 && y1 > o[1] + .02 && y0 < o[4] - .02 && z1 > o[2] + .02 && z0 < o[5] - .02) return false; // in your own room
      if (!reach(x0 - g, y0 - g, z0 - g, x1 + g, y1 + g, z1 + g)) return false; const i0 = R[0], i1 = R[1], j0 = R[2], j1 = R[3];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = (i % N + N) % N, q = line(c, j); if (hits(X, g, sin[c] * cy[j], sy[j], cos[c] * cy[j], far[q], side[q], wall[q])) return false; }
      for (const s of slits) { const k = Math.round((i0 + i1 - s.i0 - s.i1) / 2 / N) * N; if (s.j1 < j0 || s.j0 > j1 || s.i1 + k < i0 || s.i0 + k > i1) continue; const l = s.l ||= fine(s); for (let i = 0; i < l.length; i += 6) if (hits(X, g, l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5])) return false; }
      return true;
    },
  };
}
