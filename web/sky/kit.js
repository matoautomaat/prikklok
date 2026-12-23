// WOK WARS: the box of bricks. Everything a world is built from: solids to stand
// on, things that turn, roll, swing and fall, ropes, rails and columns of steam.
// Everything that moves is a pure function of the race time, so phones never
// have to send it; only an old plank waits for somebody to step on it (sim.js).
// The way always goes towards -z. A solid's y is the height of its TOP; h is
// its thickness. A world is made with createKit() and closed with seal().

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// below the route runs a stream, WIDE to each side; next to it lie the banks
export const STREAM = -4, BANK = -1.1, WIDE = 14;
export const PACE = 7; // how fast a runner runs, m/s: gaps and rhythms are made for it
const TAU = Math.PI * 2, mod = (a, b) => ((a % b) + b) % b;


export function createKit({ seed = 1, level = 1 } = {}) {
  const K = { zone: 0 };
  const R = rng(seed * 7919 + level);
  const d = [0, 0.15, 0.5, 0.95][level];
  const lv = (a, b, c) => [a, b, c][level - 1];
  const rand = (a, b) => a + (b - a) * R();
  const pick = a => a[Math.floor(R() * a.length)];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const C = { seed, level, air: [], solids: [], hazards: [], winds: [], vines: [], lifts: [], items: [], coins: [], clouds: [], decor: [], lanterns: [], gems: [], water: [], falls: [], paths: [], checkpoints: [], nodes: [], sections: [], zones: [], finish: null, length: 0 };
  const c = { x: 0, y: 0, z: 0 };
  const TEMPO = lv(0.82, 0.96, 1.1); // how fast the mountain's clock ticks for what turns, drifts and swings

  // ---------------------------------------------------------- building
  // every solid has the same fields: that keeps the sum per step small
  const blank = () => ({
    id: 0, kind: 'box', x: 0.1, y: 0.1, z: 0.1, yaw: 0, h: 1, surf: 'normal', look: 'wood', zone: 0, r: undefined, hx: undefined, hz: undefined, lhx: undefined, lhz: undefined, y0: undefined, y1: undefined, ux: undefined, uz: undefined,
    cx: 0.1, cy: 0.1, cz: 0.1, cyaw: 0.1, px: 0.1, py: 0.1, pz: 0.1, pyaw: 0.1, show: undefined, warn: undefined, gone: false, trod: null, hitT: undefined, far: undefined, near: undefined,
    move: undefined, spin: undefined, conv: undefined, bounce: undefined, pop: undefined, period: undefined, phase: undefined, climb: undefined, push: undefined, crush: undefined, floor: undefined, tell: undefined, vis: undefined, blink: undefined, crumble: undefined, name: undefined, sd: undefined, top: undefined, blobs: undefined, hills: undefined, ragged: 0, x0: undefined, x1: undefined, z0: undefined, z1: undefined, wide: false, area: undefined, rail: undefined, crack: undefined, broke: undefined, through: undefined, lens: undefined, wall: false, away: undefined,
  });
  const add = o => {
    const s = Object.assign(blank(), { id: C.solids.length, zone: K.zone }, o);
    if (s.kind !== 'cyl') { s.lhx = s.hx; s.lhz = s.hz; }
    if (s.kind === 'ramp') { s.ux = 0; s.uz = -1; }
    s.cx = s.px = s.x; s.cy = s.py = s.y; s.cz = s.pz = s.z; s.cyaw = s.pyaw = s.yaw;
    C.solids.push(s);
    return s;
  };
  const box = (x, y, z, hx, hz, o = {}) => add({ kind: 'box', x, y, z, hx, hz, ...o });
  const cyl = (x, y, z, r, o = {}) => add({ kind: 'cyl', x, y, z, r, ...o });
  // An island. blobs: [dx, dz, r] circles that melt together into one outline;
  // hills: [dx, dz, r, h] round hills, or hollows when h < 0; ragged: how uneven
  // the edge is, in metres. sd() and top() are also what the picture is made from.
  const land = ({ x, y, z, blobs, hills = [], h = 6, k: melt = 3, ragged = 0.45, look = 'grass', ...o }) => {
    const ph = R() * 50, sd = (px, pz) => {
      let d = 1e9; const ax = px - x, az = pz - z;
      for (const [bx, bz, r] of blobs) { const e = Math.hypot(ax - bx, az - bz) - r, u = Math.max(melt - Math.abs(d - e), 0) / melt; d = Math.min(d, e) - u * u * melt / 4; }
      return d > 6 || !ragged ? d : d + ragged * (Math.sin(px * 0.9 + ph) * Math.cos(pz * 0.7 - ph) + 0.5 * Math.sin(px * 2.1 - pz * 1.7 + ph * 2));
    };
    const top = (px, pz) => { let v = y; for (const [bx, bz, r, up] of hills) { const u = 1 - ((px - x - bx) ** 2 + (pz - z - bz) ** 2) / (r * r); if (u > 0) v += up * u * u * (3 - 2 * u); } return v; };
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [bx, bz, r] of blobs) { x0 = Math.min(x0, bx - r); x1 = Math.max(x1, bx + r); z0 = Math.min(z0, bz - r); z1 = Math.max(z1, bz + r); }
    const m = ragged * 1.5 + 0.5, s = add({ kind: 'land', x, y, z, h, look, hx: Math.max(-x0, x1) + m, hz: Math.max(-z0, z1) + m, ...o }); Object.assign(s, { sd, top, blobs, hills, ragged, x0: x + x0 - m, x1: x + x1 + m, z0: z + z0 - m, z1: z + z1 + m }); return s;
  };
  // A large land of many blobs, for a tiled world (tiles.js draws it piece by piece near you). The same solid as land(): sd, top, x0 x1 z0 z1, and s.wide.
  // It throws no dice, but it takes a number: call it after everything that was there before. blobs, hills: as in land().
  // ways: [{ pts: [[dx, dz, up], ...], r, soft }] a line where the ground lies at that height (up: above y): a road, a river bed; one point: a flat place.
  // The last one wins. bays: how far the coast wanders in and out, m; roll: soft waves in the ground, m. Inside, every 32 m square knows only what counts there.
  const wides = [], SQ = 32, SIN = Float64Array.from({ length: 1026 }, (_, i) => Math.sin(i / 1024 * TAU)), sin = a => { const v = a * 162.97466172610083 + 1048576, i = Math.floor(v), k = i & 1023; return SIN[k] + (SIN[k + 1] - SIN[k]) * (v - i); }, cos = a => sin(a + 1.5707963267948966); // from a table: five times as quick, and close enough for a coast
  const wide = ({ x, y, z, blobs, hills = [], ways = [], h = 9, k: melt = 8, ragged = 0.6, bays = 0, roll = 0, look = 'grass', ph = 7.3, ...o }) => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [bx, bz, r] of blobs) { x0 = Math.min(x0, bx - r); x1 = Math.max(x1, bx + r); z0 = Math.min(z0, bz - r); z1 = Math.max(z1, bz + r); }
    const m = ragged * 1.5 + bays * 1.6 + 0.5, gx = x0 - m - SQ / 2, gz = z0 - m - SQ / 2, W = Math.ceil((x1 - x0 + 2 * m + SQ) / SQ), H = Math.ceil((z1 - z0 + 2 * m + SQ) / SQ);
    const flat = l => Float64Array.from(l.flat()), all = flat(blobs.map(b => b.slice(0, 3)));
    const legs = ways.map(({ pts, r, soft }) => ({ r, soft, l: (pts.length > 1 ? pts.slice(1).map((b, i) => [pts[i], b]) : [[pts[0], pts[0]]]).map(([a, b]) => { const u = b[0] - a[0], v = b[1] - a[1]; return [a[0], a[1], u, v, 1 / (u * u + v * v || 1), a[2] || 0, (b[2] || 0) - (a[2] || 0)]; }) }));
    // what counts in a square: a: its blobs, b: its hills, c: its ways
    const cell = (i, j) => { const u0 = gx + i * SQ, v0 = gz + j * SQ, u1 = u0 + SQ, v1 = v0 + SQ, near = (bx, bz) => Math.hypot(Math.max(u0 - bx, 0, bx - u1), Math.max(v0 - bz, 0, bz - v1));
      const own = new Set(); for (let q = 0; q < 81; q++) { const px = u0 + (q % 9) * SQ / 8, pz = v0 + Math.floor(q / 9) * SQ / 8; let e = 1e9; for (const [bx, bz, r] of blobs) e = Math.min(e, Math.hypot(px - bx, pz - bz) - r); blobs.forEach(([bx, bz, r], k) => { if (Math.hypot(px - bx, pz - bz) - r < e + melt * 1.5 + SQ / 5) own.add(k); }); } // felt at 81 places: which circles can still matter between them
      return { a: flat(blobs.filter((b, k) => own.has(k)).map(b => b.slice(0, 3))), b: flat(hills.filter(([bx, bz, r]) => near(bx, bz) < r).map(([bx, bz, r, up]) => [bx, bz, 1 / (r * r), up])),
        c: legs.map(({ r, soft, l }) => ({ r, soft, most: (r + soft) ** 2, l: flat(l.filter(([a, b, u, v]) => Math.max(u0 - Math.max(a, a + u), Math.min(a, a + u) - u1) < r + soft && Math.max(v0 - Math.max(b, b + v), Math.min(b, b + v) - v1) < r + soft)) })).filter(q => q.l.length) }; };
    const cells = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) cells.push(cell(i, j));
    const rest = { a: all, b: new Float64Array(0), c: [] }, at = (ax, az) => { const i = Math.floor((ax - gx) / SQ), j = Math.floor((az - gz) / SQ); return i < 0 || j < 0 || i >= W || j >= H ? rest : cells[j * W + i]; };
    const sd = (px, pz) => {
      const ax = px - x, az = pz - z, l = at(ax, az).a; let d = 1e9;
      for (let i = 0; i < l.length; i += 3) { const u = ax - l[i], v = az - l[i + 1], e = Math.sqrt(u * u + v * v) - l[i + 2], q = e - d; if (q >= melt) continue; if (q <= -melt) { d = e; continue; } const w = 1 - Math.abs(q) / melt; d = (q < 0 ? e : d) - w * w * melt * 0.25; }
      if (d > 12 || d < -12) return d; let v = 0, w = 1 - d * d / 144; w *= w; // the coast itself is only worked out near the coast
      if (bays) v += bays * (sin(px * 0.105 + ph + 1.4 * sin(pz * 0.052)) * cos(pz * 0.088 - ph) + 0.5 * sin(px * 0.21 - pz * 0.24 + ph * 3));
      if (ragged) v += ragged * (sin(px * 0.9 + ph) * cos(pz * 0.7 - ph) + 0.5 * sin(px * 2.1 - pz * 1.7 + ph * 2));
      return d + v * w;
    };
    const top = (px, pz) => {
      const ax = px - x, az = pz - z, { b, c } = at(ax, az); let v = y;
      if (roll) v += roll * (sin(px * 0.13 + pz * 0.05 + ph) * sin(pz * 0.11 - px * 0.03) + 0.45 * sin(px * 0.24 - pz * 0.19 + ph));
      for (let i = 0; i < b.length; i += 4) { const u = ax - b[i], w = az - b[i + 1], q = 1 - (u * u + w * w) * b[i + 2]; if (q > 0) v += b[i + 3] * q * q * (3 - 2 * q); }
      for (let n = 0; n < c.length; n++) { const { r, soft, most, l } = c[n]; let d = most, up = 0; // the nearest place on the line, and how high it is there
        for (let i = 0; i < l.length; i += 7) { const u = ax - l[i], w = az - l[i + 1]; let t = (u * l[i + 2] + w * l[i + 3]) * l[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = u - l[i + 2] * t, f = w - l[i + 3] * t, q = e * e + f * f; if (q < d) { d = q; up = l[i + 5] + l[i + 6] * t; } }
        if (d < most) { d = Math.sqrt(d); if (d <= r) v = y + up; else { const t = 1 - (d - r) / soft; v += (y + up - v) * t * t * (3 - 2 * t); } } }
      return v;
    };
    const s = add({ kind: 'land', x, y, z, h, look, hx: Math.max(-x0, x1) + m, hz: Math.max(-z0, z1) + m, ...o }); Object.assign(s, { sd, top, blobs, hills, ragged, wide: true, x0: x + x0 - m, x1: x + x1 + m, z0: z + z0 - m, z1: z + z1 + m });
    wides.push(s); C.tiled = true; return s;
  };
  // Trees on the wide lands, with the body of their trunk: in a round place, about one every `every` metres, older and closer together towards the middle.
  // kinds: names; what stands together is often the same kind. keep: [[x, z, r]] stays open; roads (C.paths) and water stay open too. Own dice: nothing else changes.
  const TRUNK = { tree_round: [0.26, 2.2, 0.3], tree_gold: [0.26, 2.2, 0.3], tree_maple: [0.26, 2.2, 0.3], bamboo: [0.45, 2.4, 0.3], elder_a: [1.55, 8, 0], elder_b: [1.15, 6, 0], bush: null }; // half width, height, how deep in the ground; at size 1
  const wood = (x, z, r, { kinds = ['tree_round'], every = 7, keep = [], seed = Math.round(x * 31 + z * 17 + 5000), size = [1.2, 1.9], steep = 0.5, edge = 2.4, road = 2.2 } = {}) => {
    const D = rng(seed), out = [], n = Math.ceil(r / every), high = (a, b) => { let v = null; for (const s of wides) if (s.sd(a, b) < -edge) { const t = s.top(a, b); if (v == null || t > v) v = t; } return v; };
    const free = (a, b) => { for (const [kx, kz, kr] of keep) if ((a - kx) ** 2 + (b - kz) ** 2 < kr * kr) return false;
      for (const w of C.water) for (const [bx, bz, br] of w.blobs) if ((a - w.x - bx) ** 2 + (b - w.z - bz) ** 2 < (br + 1.2) ** 2) return false;
      for (const { pts, w } of C.paths) for (let i = 1; i < pts.length; i++) { const [px, pz] = pts[i - 1], u = pts[i][0] - px, v = pts[i][1] - pz, t = Math.max(0, Math.min(1, ((a - px) * u + (b - pz) * v) / (u * u + v * v || 1))); if ((a - px - u * t) ** 2 + (b - pz - v * t) ** 2 < (w / 2 + road) ** 2) return false; }
      return true; };
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = x + (i + (j & 1) * 0.5 + (D() - 0.5) * 0.85) * every, b = z + (j * 0.9 + (D() - 0.5) * 0.85) * every, q = Math.hypot(a - x, b - z) / r, luck = D(), kin = D(), s = D(), yaw = D() * TAU;
      if (q > 1 || luck < (q - 0.55) * 1.1 || !free(a, b)) continue; const y = high(a, b); if (y == null) continue; const e = 0.7, g = high(a + e, b), g2 = high(a - e, b), g3 = high(a, b + e), g4 = high(a, b - e); if (g == null || g2 == null || g3 == null || g4 == null || Math.hypot(g - g2, g3 - g4) / (2 * e) > steep) continue;
      const wave = 0.5 + 0.5 * Math.sin(a * 0.071 + seed) * Math.cos(b * 0.083 - seed), name = kinds[Math.min(kinds.length - 1, Math.floor((kin * 0.55 + wave * 0.45) * kinds.length))], k = size[0] + (size[1] - size[0]) * (s * 0.6 + (1 - q) * 0.4), t = TRUNK[name];
      const elder = name.startsWith('elder'), K_ = elder ? 0.7 + 0.25 * s : k, d = decor(name, a, y - (elder ? 0.12 : 0.04), b, yaw, K_, { wood: true }); if (t) cyl(a, y + t[1] * K_, b, t[0] * K_, { look: 'none', h: t[1] * K_ + t[2] }); out.push(d); }
    return out;
  };
  // from height y0 at the near end to y1 at the far end
  const ramp = (x, z, hx, hz, y0, y1, o = {}) => add({ kind: 'ramp', x, y: Math.max(y0, y1), z, hx, hz, y0, y1, ...o });
  const haz = o => { const h = Object.assign({ id: 0, zone: K.zone, kind: '', look: undefined, x: 0.1, y: 0.1, z: 0.1, floor: undefined, len: undefined, r0: undefined, rad: undefined, arms: 1, high: false, force: 0, r: undefined, half: 0, L: undefined, z0: undefined, z1: undefined, v: undefined, ang: undefined, pos: undefined, far: 0.1, near: 0.1, when: -1.5, a: 0.1, w: 0.1, wx: 0.1, wy: 0.1, wz: 0.1, wv: 0.1, on: true, o: { x: 0.1, y: 0.1, z: 0.1, on: true, falls: false, vx: 0.1, vz: 0.1, v: 0.1, roll: 0.1 } }, o, { id: C.hazards.length }); C.hazards.push(h); return h; };
  const osc = (axis, amp, w, ph) => (t, o) => { o[axis] += amp * Math.sin(t * TEMPO * w + ph); };

  // Where a sensible runner goes; bots follow these. on: a solid to land on,
  // any: one of these will do. alt: another line starts here.
  const node = (x, y, z, o = {}) => { C.nodes.push({ x, y, z, r: 1.1, fx: 0, fz: -1, ...o }); };
  const onto = (s, o = {}) => { const l = [].concat(s), q = l[0]; C.nodes.push({ x: q.x, y: q.y, z: q.z, fx: 0, fz: -1, any: l.map(k => k.id), r: 1, ...o }); };
  // Two ways to the same place: the usual one, and a short one for who dares.
  const fork = (skill, main, short) => {
    const f = C.nodes.length - 1; main(); const m = C.nodes.length - 1;
    C.nodes[f].alt = { to: m + 1, skill }; short(); C.nodes[m].next = C.nodes.length; for (let i = m + 1; i < C.nodes.length; i++) C.nodes[i].side = true;
  };
  const coin = (x, y, z) => C.coins.push({ id: C.coins.length, x, y: y + 0.9, z });
  // a lantern to light by running past; (x, y, z) is where its foot stands. A gem is a golden dumpling: a secret, only a few
  const lantern = (x, y, z, o = {}) => { const l = { id: C.lanterns.length, x, y, z, lit: false, yaw: 0, ...o }; C.lanterns.push(l); return l; };
  const gem = (x, y, z, o = {}) => { const g = { id: C.gems.length, x, y: y + 0.9, z, got: false, ...o }; C.gems.push(g); return g; };
  const line = (n, f) => { for (let i = 0; i < n; i++) { const [x, y, z] = f(n > 1 ? i / (n - 1) : 0); coin(x, y, z); } }; // coins along a curve, f(0..1) -> [x, floor, z]
  // scenery, water and the way: only for the picture, you cannot touch them
  const decor = (name, x, y, z, yaw = 0, s = 1, o = {}) => { const d = { name, x, y, z, yaw, s, ...o }; C.decor.push(d); return d; };
  const water = (x, y, z, blobs) => C.water.push({ x, y, z, blobs });
  const falls = (x, y, z, w, drop, yaw = 0) => C.falls.push({ x, y, z, w, drop, yaw });
  const path = (w, ...pts) => C.paths.push({ pts, w });
  const items = (y, z, xs) => xs.forEach(x => C.items.push({ id: C.items.length, x, y: y + 1, z, until: 0 }));

  // ---------------------------------------------------------- dangers
  // Things that roll down a slope, one after the other, in changing lanes. Each
  // drops on the top edge, lies there for a moment, and only then comes down.
  const DROP = 0.75, REST = 0.55;
  function rollers({ x, z0, L, y0, up, lanes, every, v, looks, r: [r0, r1], ditch = 2.2 }) {
    const n = Math.ceil((DROP + REST + L / v + 1.6) / every), P = n * every, ph = rand(0, P), order = [];
    for (let j = 0; j < n; j++) { // never the lane of the one before it, nor of the one after it
      const l = lanes.filter(q => q !== order[j - 1] && (lanes.length < 4 || q !== order[j - 2]) && (j < n - 1 || q !== order[0])); order.push(pick(l));
      const lx = x + order[j], r = rand(r0, r1), look = pick(looks), y1 = y0 + up;
      haz({ kind: 'ball', look, r, force: 9, z0, z1: z0 - L, v,
        pos(t, o) {
          const s = mod(t + ph - j * every, P), q = s - DROP - REST, a = 12, w = v / a; // q: rolling since
          const go = q <= 0 ? 0 : q < w ? a * q * q / 2 : v * (q - w / 2), u = L - r * 0.8 - go; // u: metres from the foot
          const lie = u > 0 ? y0 + up * Math.min(1, u / L) + r : y0 + r - u * u * 0.62;
          o.x = lx; o.z = z0 - u; o.y = q > 0 ? lie : y1 + r - r * 0.8 * up / L + (s < DROP ? 6.5 * (1 - (s / DROP) ** 2) : 0);
          o.on = u > -ditch - r * 0.6; o.falls = s < DROP; o.vx = 0; o.vz = q <= 0 ? 0 : Math.min(v, a * q); o.v = v;
          o.roll = go / r + (q <= 0 && s > DROP ? Math.sin((s - DROP) * 17) * 0.05 : 0);
        } });
    }
  }
  // A pole that turns around a stone post: at the knees (jump) or at the head (slide).
  const LOWBAR = 0.48, HIGHBAR = 1.24;
  function sweeper(x, y, z, len, w, { high = false, arms = 1, ph = rand(0, TAU) } = {}) {
    haz({ kind: 'bar', look: 'sweeper', x, y: y + (high ? HIGHBAR : LOWBAR), z, floor: y, len, r0: 0.7, rad: 0.24, arms, high, force: 8.5, ang: t => ph + w * t });
  }
  const hub = (x, y, z) => cyl(x, y + 2, z, 0.8, { look: 'hub', h: 2 });
  // Something heavy on ropes, across the way. half: how far a trunk sticks out to each side.
  function swing(look, y, z, x, { ph = rand(0, TAU), w = 1.25 + 0.7 * d } = {}) {
    haz({ kind: 'swing', look, x, y: y + 7.95, z, L: 7, r: look === 'ram' ? 0.6 : 0.9, half: look === 'ram' ? 0.8 : 0, force: 9, ang: t => 0.95 * Math.sin(t * TEMPO * w + ph) });
  }
  // Wind in gusts, now from one side and then from the other. It warns first.
  function wind(z1, z0, force, { x0 = -WIDE, x1 = WIDE, period = lv(5, 4.4, 3.8), blow = lv(1.3, 1.5, 1.6) } = {}) {
    const ph = rand(0, period), first = pick([0, 1]), WARN = 1.2;
    const side = t => (mod(Math.floor((t + ph) / period) + first, 2) ? 1 : -1);
    C.winds.push({ x0, x1, z0, z1, side: t => side(t + WARN),
      push(t) { const q = mod(t + ph, period); return q < blow ? side(t) * force * Math.sqrt(Math.sin(Math.PI * q / blow)) : 0; },
      warn(t) { const q = mod(t + ph, period) - period + WARN; return q > 0 ? q / WARN : 0; } });
  }
  // A thing that hangs above its place, shakes, drops, stays a moment and goes.
  function dropper(s, { P, ph, floor, high, fades = false }) {
    const UP = 0.7, hang = P - (fades ? 1.35 : 0.75 + UP), SHAKE = 1.22, FALL = 0.26; // seconds; P must leave room for all of the shaking
    const at = t => mod(t + ph, P);
    s.crush = true; s.floor = floor;
    s.tell = t => { const q = at(t) - hang + SHAKE; return q > 0 && q < SHAKE ? q / SHAKE : 0; };
    s.move = (t, o) => { const q = at(t) - hang; o.y += q < 0 ? high : q < FALL ? high * (1 - (q / FALL) ** 2) : fades ? (q < 1.15 ? 0 : high) : q < 0.75 ? 0 : high * Math.min(1, (q - 0.75) / UP); };
    if (fades) s.vis = t => { const q = at(t) - hang; return q < 0.8 ? Math.min(1, at(t) / 0.35) : q < 1.15 ? 1 - (q - 0.8) / 0.35 : 0; }; // it melts, and a new one grows
  }
  // Logs across a stair or a ledge: jump over the low one, slide under the high one.
  function log(x, y, z, hx, high) {
    if (high) box(x, y + 2.1, z, hx + 1.3, 0.42, { look: 'beam', h: 1.15, name: 'high' });
    else box(x, y + 0.75, z, hx, 0.3, { look: 'beam', h: 0.75, name: 'low' });
  }

  function checkpoint(s, z = s.z, o = {}) { C.checkpoints.push({ x: s.x, y: s.y, z, hx: s.hx, hz: s.hz, fx: 0, fz: -1, node: C.nodes.length, zone: K.zone, s: -z, ...o }); }
  // a thin bamboo to ride on: from (x, z0, y0) to (x, z1, y1)
  const rail = (x, z0, z1, y0, y1, o = {}) => ramp(x, (z0 + z1) / 2, 0.16, (z0 - z1) / 2, y0, y1, { look: 'rail', h: 0.3, rail: true, ...o });
  // a rope that swings towards the moon and back; (x, y, z) is where it hangs from
  const vine = (x, y, z, L, { amp = 0.75, w = 1.5, ph = 0, look = 'rope' } = {}) => { const v = { id: C.vines.length, x, y, z, L, look, ang: t => amp * Math.sin(w * t + ph) }; C.vines.push(v); return v; };
  // a column of steam that carries you up at v m/s; period/on: in bursts
  const lift = (x, z, r, y0, y1, { v = 9, period = 0, on = 1, phase = 0, look = 'steam' } = {}) => { const l = { id: C.lifts.length, x, z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, v, look, period, on: period ? t => mod(t + phase, period) < on : null }; C.lifts.push(l); return l; };
  // where you weigh less: g = part of the usual weight
  const moonAir = (z1, z0, g = 0.45) => C.air.push({ z0, z1, g });

  // Close the world. finish: { x, y, z }; sea(z): how high the water (or the clouds) is; dead: how far below that you are lost
  function seal({ finish, sea = () => -8, wide = WIDE, ends = 6, zones = [] }) {
    C.finish = { fx: 0, fz: -1, s: 4 - finish.z, ...finish }; C.length = C.finish.s;
    C.sea = sea; C.level = z => sea(z) - STREAM - 0.2; C.wet = () => true; C.wide = wide; // you are lost when your feet are 0 m under the sea
    C.zones = zones.map((q, k) => ({ k, x0: -wide, x1: wide, ...q })); // { key, z1 (near), z0 (far) }
    C.zoneAt = (x, z) => { for (const q of C.zones) if (z > q.z0) return q.k; return C.zones.length ? C.zones.at(-1).k : 0; };

  // How far along the route someone is, from the last checkpoint they touched.
  C.progress = p => {
    const a = C.checkpoints[p.cp], b = C.checkpoints[p.cp + 1], len = (b ? b.s : C.finish.s + 6) - a.s;
    return a.s + Math.max(-6, Math.min(len, a.z - p.z));
  };

  // A grid, so a runner only looks at what is near.
  const B = 6, grid = new Map(), gk = (i, j) => i * 4096 + j;
  for (const s of C.solids) {
    const m = s.turns ? Math.max(s.hx, s.hz) : 0, ex = (s.kind === 'cyl' ? s.r : m || s.hx) + (s.move ? 5 : 2), ez = (s.kind === 'cyl' ? s.r : m || s.hz) + (s.move ? 5 : 2); // turns: a beam that turns takes the room of its whole round
    for (let i = Math.floor((s.x - ex) / B); i <= Math.floor((s.x + ex) / B); i++) for (let j = Math.floor((s.z - ez) / B); j <= Math.floor((s.z + ez) / B); j++) if (!s.wide || s.sd((i + 0.5) * B, (j + 0.5) * B) < 10) (grid.get(gk(i, j)) || grid.set(gk(i, j), []).get(gk(i, j))).push(s);
  }
  let more = 0; // something that only comes when you get near (the walls and tables of the restaurant), and goes away again
  C.more = o => { const s = add(o), l = []; s.id = 80000 + more++; if (o.kind === 'ramp') Object.assign(s, { ux: o.ux, uz: o.uz, lhx: o.lhx, lhz: o.lhz }); const ex = (s.kind === 'cyl' ? s.r : s.hx) + 2, ez = (s.kind === 'cyl' ? s.r : s.hz) + 2;
    for (let i = Math.floor((s.x - ex) / B); i <= Math.floor((s.x + ex) / B); i++) for (let j = Math.floor((s.z - ez) / B); j <= Math.floor((s.z + ez) / B); j++) { const g = grid.get(gk(i, j)) || grid.set(gk(i, j), []).get(gk(i, j)); g.push(s); l.push(g); }
    s.away = () => { for (const g of [C.solids, ...l]) { const i = g.indexOf(s); if (i >= 0) g.splice(i, 1); } s.gone = true; }; return s; };
  const none = [];
  C.near = (x, z) => grid.get(gk(Math.floor(x / B), Math.floor(z / B))) || none;
  C.movers = C.solids.filter(s => s.move || s.spin || s.blink);
  C.crumbles = C.solids.filter(s => s.crumble); C.cracks = C.solids.filter(s => s.crack);
  // everything that can hit you, with the stretch where it does
  C.risks = [...C.hazards, ...C.solids.filter(s => s.crush || s.push)];
  for (const s of C.risks) { const e = (s.kind === 'bar' ? s.len + 0.3 : s.kind === 'box' ? s.hz : s.r) + 0.6; s.far = s.kind === 'ball' ? s.z1 - 1.5 : s.z - e; s.near = s.kind === 'ball' ? s.z0 + 3.5 : s.z + e; }
  C.risks.sort((a, b) => b.near - a.near);
  const byZ = new Map();
  for (const h of C.hazards) for (let i = Math.floor(h.far / B); i <= Math.floor(h.near / B); i++) (byZ.get(i) || byZ.set(i, []).get(i)).push(h);
  C.hazardsAt = z => byZ.get(Math.floor(z / B)) || none;
    return C;
  }
  return Object.assign(K, { C, R, d, lv, rand, pick, mix, TEMPO, add, box, cyl, land, wide, wood, ramp, haz, osc, node, onto, fork, coin, line, lantern, gem, decor, water, falls, path, items, rollers, sweeper, hub, swing, wind, dropper, log, checkpoint, rail, vine, lift, moonAir, seal });
}

// Put everything that moves where it is at time t.
const _o = { x: 0, y: 0, z: 0 };
export function poseCourse(C, t) {
  for (const s of C.movers) {
    s.px = s.cx; s.py = s.cy; s.pz = s.cz; s.pyaw = s.cyaw;
    if (s.move) { _o.x = s.x; _o.y = s.y; _o.z = s.z; s.move(t, _o); s.cx = _o.x; s.cy = _o.y; s.cz = _o.z; }
    if (s.spin) s.cyaw = s.yaw + s.spin * t;
    if (s.tell) s.warn = s.tell(t);
    if (s.vis) { s.show = s.vis(t); s.gone = s.show < 0.6; }
    if (s.blink) {
      const b = s.blink, k = (((t + b.phase) % b.period) + b.period) % b.period;
      s.gone = k >= b.on; s.warn = s.gone ? 0 : Math.max(0, 1 - (b.on - k) / 0.8);
      s.show = !s.gone ? 1 : Math.max(1 - (k - b.on) / 0.25, (k - b.period + 0.35) / 0.35, 0); // it grows just before you can stand on it
    }
  }
}
// where a solid will be at time t, and whether it will be there at all
export function solidAt(s, t, o) { o.x = s.x; o.y = s.y; o.z = s.z; if (s.move) s.move(t, o); return o; }
export function there(s, t) {
  if (s.blink) return (((t + s.blink.phase) % s.blink.period) + s.blink.period) % s.blink.period < s.blink.on;
  if (s.vis) return s.vis(t) >= 0.6;
  return s.trod == null || t - s.trod < s.crumble.hold || t - s.trod > s.crumble.hold + s.crumble.back;
}
// popcorn: is this pad going off at time t?
export const popping = (s, t) => (((t + s.phase) % s.period) + s.period) % s.period < 0.22;

export const dailySeed = (dt = new Date()) => dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate();
