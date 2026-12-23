// WOK WARS: the courses. A course is built from a seed, so the same seed gives
// the same mountain everywhere (a ghost, a daily challenge, other phones).
// Everything that moves is a pure function of the race time; only an old plank
// waits for somebody to step on it (sim.js).
//
// The route is one straight climb: always towards -z, never down, with the
// finish on the summit. Six zones from the rice terraces to the snow and the
// temple, each with its own pool of sections. Between two sections there is a
// stair, and most stairs have something on them. A solid's y is the height of
// its TOP; h is its thickness.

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

// Which sections can come in which zone, and how many of them on each level.
const POOL = [
  ['boards', 'onions', 'posts'],
  ['belts', 'bridge', 'sweepers', 'rams', 'jars'],
  ['steamers', 'lotus', 'popcorn', 'noodles', 'river'],
  ['ladles', 'pistons', 'river', 'rams', 'bridge'],
  ['ice', 'ridge', 'icicles'],
  ['trays', 'sweepers', 'pistons', 'lotus', 'posts', 'popcorn'],
];
const COUNT = [null, [2, 1, 1, 1, 1, 1], [2, 1, 1, 2, 1, 1], [1, 2, 1, 2, 1, 1]];
const ZONES = ['pantry', 'conveyor', 'steamers', 'river', 'freezer', 'gate'];

export function makeCourse({ seed = 1, level = 1, only = null } = {}) {
  const R = rng(seed * 7919 + level);
  const d = [0, 0.15, 0.5, 0.95][level];
  const lv = (a, b, c) => [a, b, c][level - 1];
  const rand = (a, b) => a + (b - a) * R();
  const pick = a => a[Math.floor(R() * a.length)];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const C = { seed, level, solids: [], hazards: [], winds: [], items: [], coins: [], clouds: [], checkpoints: [], nodes: [], sections: [], zones: [], finish: null, length: 0 };
  const c = { x: 0, y: 0, z: 0 };
  const TEMPO = lv(0.82, 0.96, 1.1); // how fast the mountain's clock ticks for what turns, drifts and swings
  let zone = 0;

  // ---------------------------------------------------------- building
  // every solid has the same fields: that keeps the sum per step small
  const blank = () => ({
    id: 0, kind: 'box', x: 0.1, y: 0.1, z: 0.1, yaw: 0, h: 1, surf: 'normal', look: 'wood', zone: 0, r: undefined, hx: undefined, hz: undefined, lhx: undefined, lhz: undefined, y0: undefined, y1: undefined, ux: undefined, uz: undefined,
    cx: 0.1, cy: 0.1, cz: 0.1, cyaw: 0.1, px: 0.1, py: 0.1, pz: 0.1, pyaw: 0.1, show: undefined, warn: undefined, gone: false, trod: null, hitT: undefined, far: undefined, near: undefined,
    move: undefined, spin: undefined, conv: undefined, bounce: undefined, pop: undefined, period: undefined, phase: undefined, climb: undefined, push: undefined, crush: undefined, floor: undefined, tell: undefined, vis: undefined, blink: undefined, crumble: undefined, name: undefined,
  });
  const add = o => {
    const s = Object.assign(blank(), { id: C.solids.length, zone }, o);
    if (s.kind !== 'cyl') { s.lhx = s.hx; s.lhz = s.hz; }
    if (s.kind === 'ramp') { s.ux = 0; s.uz = -1; }
    s.cx = s.px = s.x; s.cy = s.py = s.y; s.cz = s.pz = s.z; s.cyaw = s.pyaw = s.yaw;
    C.solids.push(s);
    return s;
  };
  const box = (x, y, z, hx, hz, o = {}) => add({ kind: 'box', x, y, z, hx, hz, ...o });
  const cyl = (x, y, z, r, o = {}) => add({ kind: 'cyl', x, y, z, r, ...o });
  // from height y0 at the near end to y1 at the far end
  const ramp = (x, z, hx, hz, y0, y1, o = {}) => add({ kind: 'ramp', x, y: Math.max(y0, y1), z, hx, hz, y0, y1, ...o });
  const haz = o => { const h = Object.assign({ id: 0, zone, kind: '', look: undefined, x: 0.1, y: 0.1, z: 0.1, floor: undefined, len: undefined, r0: undefined, rad: undefined, arms: 1, high: false, force: 0, r: undefined, half: 0, L: undefined, z0: undefined, z1: undefined, v: undefined, ang: undefined, pos: undefined, far: 0.1, near: 0.1, when: -1.5, a: 0.1, w: 0.1, wx: 0.1, wy: 0.1, wz: 0.1, wv: 0.1, on: true, o: { x: 0.1, y: 0.1, z: 0.1, on: true, falls: false, vx: 0.1, vz: 0.1, v: 0.1, roll: 0.1 } }, o, { id: C.hazards.length }); C.hazards.push(h); return h; };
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
  const STONES = [['boulder'], ['boulder'], ['boulder'], ['boulder', 'onionred', 'onion'], ['snowball'], ['boulder', 'onionred']];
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

  // ---------------------------------------------------------- between the sections
  // a landing with a checkpoint; c is left at its far edge
  function landing(name, hz = 2.8, hx = 6) {
    const z = c.z - hz;
    const s = box(c.x, c.y, z, hx, hz, { look: 'counter', h: 1.4, name });
    checkpoint(s, z);
    node(c.x, c.y, z, { spread: hx * 0.6, r: 1.6, rest: true });
    c.z -= hz * 2;
    return s;
  }
  function checkpoint(s, z) { C.checkpoints.push({ x: s.x, y: s.y, z: s.z, hx: s.hx, hz: s.hz, fx: 0, fz: -1, node: C.nodes.length, zone, s: -z }); }
  // stone stairs, straight up, with a rail to each side. kind: what is on them
  function stairs(up, kind = 'plain', hx = 4.4) {
    const roll = kind === 'rollers', logs = kind === 'logs', x = c.x, L = up / 0.72, FLAT = 3.4;
    if (roll) c.z -= 2.2; // what rolls down falls in the ditch
    const z0 = c.z, y0 = c.y, at = u => y0 + up * u / L;
    const steps = (a, b, off = 0) => {
      const z = z0 - off - (a + b) / 2; ramp(x, z, hx, (b - a) / 2, at(a), at(b), { look: 'stairs', h: 1.6 });
      for (const k of [-1, 1]) ramp(x + k * (hx + 0.27), z, 0.27, (b - a) / 2, at(a) + 1.1, at(b) + 1.1, { look: 'rail', h: 2 });
    };
    if (kind === 'broken') { const g = lv(1.3, 1.7, 2) / 2; steps(0, L / 2 - g); steps(L / 2 + g, L); } // a piece of the stair is gone
    else if (logs) { steps(0, L / 2); box(x, at(L / 2), z0 - L / 2 - FLAT / 2, hx, FLAT / 2, { look: 'counter', h: 1.6 }); steps(L / 2, L, FLAT); }
    else steps(0, L);
    const side = pick([-1, 0, 1]) * 2.9;
    for (let i = 0; i < 4; i++) { const u = 0.2 + i * 0.2; coin(x + side, y0 + up * u, z0 - L * u); }
    node(x, y0, z0 - 0.8, { spread: hx * 0.6, rest: true });
    if (roll) rollers({ x, z0, L, y0, up, lanes: hx > 5 ? [-3.9, -1.3, 1.3, 3.9] : [-2.9, 0, 2.9], every: hx > 5 ? lv(1.15, 0.85, 0.68) : lv(1.7, 1.2, 0.9), v: lv(5.2, 6.4, 7.4), looks: STONES[zone], r: hx > 5 ? [0.8, 0.95] : [0.85, 1.05] });
    if (kind === 'logs') {
      log(x, at(L / 2), z0 - L / 2 - FLAT * 0.55, hx, true); log(x, at(L * 0.24), z0 - L * 0.24, hx);
      if (level > 1) log(x, at(L * 0.76), z0 - L * 0.76 - FLAT, hx); if (level === 3) log(x, at(L * 0.4), z0 - L * 0.4, hx);
      node(x, at(L / 2), z0 - L / 2 - 0.5, { spread: hx * 0.5, r: 1 }); c.z -= FLAT;
    }
    c.y += up; c.z -= L;
    node(x, c.y, c.z - 0.6, { spread: hx * 0.6, r: 1.4, free: roll ? hx - 0.6 : 0 });
  }

  // ---------------------------------------------------------- sections
  const S = {
    // Round chopping boards that turn under your feet, and dumplings that throw you over a whole row.
    boards() {
      const n = 5, W = lv(5.8, 6.3, 6.6), up = 0.7, step = lv(7.2, 7.5, 7.8), r = lv(2.75, 2.5, 2.2), z0 = c.z, y0 = c.y, s = pick([-1, 1]);
      for (let i = 0; i < n; i++) {
        const z = z0 - r - 1 - i * step, y = y0 + i * up;
        const l = (i % 2 ? [-W / 2, W / 2] : [-W, 0, W]).map(dx => cyl(c.x + dx, y, z, r, { look: 'board', h: 0.7, spin: pick([1, -1]) * (0.45 + 0.7 * d) * TEMPO }));
        onto(l.filter(q => i % 2 || q.x === c.x || level > 1), { rest: true }); l.forEach(q => { if (R() < 0.4) coin(q.x, y, z); });
        if (level > 1 && i === 2) { hub(c.x, y, z); sweeper(c.x, y, z, r - 0.1, lv(0, 1.5, 1.9) * pick([1, -1])); }
        if (i % 2 === 0 && i < n - 1) { cyl(c.x + s * W, y + 0.9, z, 0.75, { look: 'tofuround', h: 0.9, bounce: 15 }); for (let k = 1; k < 4; k++) coin(c.x + s * W, y + 3.6 - (k - 2) ** 2 * 0.5, z - k * step * 0.36); }
      }
      c.z -= r * 2 + 1 + (n - 1) * step + 0.8; c.y += (n - 1) * up;
    },
    // Boulders and onions roll down the ramp. Hide behind the pepper mills, or run over the trunk beside it.
    onions() {
      const L = 32, up = 9.5, hx = 7.2; c.z -= 2.4;
      const y0 = c.y, z0 = c.z, x0 = c.x, at = u => y0 + up * Math.max(0, Math.min(1, u / L)), s = pick([-1, 1]);
      ramp(x0, z0 - L / 2, hx, L / 2, y0, y0 + up, { look: 'cloth', h: 1.2 });
      rollers({ x: x0, z0, L, y0, up, lanes: [-5.8, -2.9, 0, 2.9, 5.8], every: lv(0.95, 0.62, 0.46), v: lv(6, 7.4, 8.8), looks: ['boulder', 'onion', 'onionred'], r: [1, 1.25], ditch: 2.4 });
      fork(0.75, () => {
        node(x0, y0, z0 - 0.8, { spread: 3, rest: true });
        for (let i = 0; i < 4; i++) {
          const u = 6 + i * 7, px = [-4.35, 1.45, 4.35, -1.45][(i + (seed % 3)) % 4];
          cyl(x0 + px, at(u) + 2.6, z0 - u, 0.75, { look: 'mill', h: 3.4 }); cyl(x0 - px, at(u + 3.4) + 2.6, z0 - u - 3.4, 0.75, { look: 'mill', h: 3.4 });
          node(x0 + px, at(u - 1.8), z0 - u + 1.8, { r: 1.4, free: hx - 0.7 }); coin(x0 + px, at(u - 1.8), z0 - u + 1.8);
        }
        node(x0, y0 + up, z0 - L - 0.6, { spread: 3, free: hx - 0.7 });
      }, () => { // the trunk: no boulders, but two holes and nothing beside it
        const x = x0 + s * (hx + 1.15), cut = [0, 10, 20, L - 3], g = lv(1, 1.4, 1.8);
        node(x0 + s * 5.6, y0, z0 + 3.2, { r: 0.7 });
        for (let i = 0; i < 3; i++) {
          const a = cut[i] + (i ? g : -1.2), b = cut[i + 1] - (i < 2 ? g : 0); ramp(x, z0 - (a + b) / 2, lv(0.75, 0.62, 0.5), (b - a) / 2, y0 + 0.3 + up * a / L, y0 + 0.3 + up * b / L, { look: 'beam', h: 0.8 });
          node(x, y0 + 0.3 + up * a / L, z0 - a - 0.5, { r: 0.7 }); node(x, y0 + 0.3 + up * b / L, z0 - b + 0.4, { r: 0.7 });
          for (let u = a + 2; u < b - 1; u += 2) coin(x, y0 + 0.3 + up * u / L, z0 - u);
        }
      });
      c.y += up; c.z -= L;
    },
    // Plum blossom posts: hop from one to the next. The far row is shorter, with bigger holes.
    posts() {
      const n = 8, step = lv(3.5, 3.9, 4.2), r = lv(1, 0.88, 0.78), wide = lv(1.3, 1.7, 2), s = pick([-1, 1]), up = 0.42, x0 = c.x, z0 = c.z, y0 = c.y, w = 1.3 + d, L = n * step;
      const post = (x, y, z, o = {}) => cyl(x, y, z, r, { look: 'post', h: 6, ...o });
      fork(0.8, () => {
        for (let i = 0; i < n; i++) {
          const y = y0 + (i + 1) * up, z = z0 - 0.6 - (i + 0.7) * step;
          if (i === 4) { onto(box(x0, y, z, 2.2, 1.3, { look: 'rock', h: 1.2 }), { rest: true }); items(y, z, [x0]); continue; }
          const q = post(x0 + (i % 2 ? 1 : -1) * wide, y, z, level > 1 && i % 3 === 2 ? { move: osc('y', lv(0, 0.6, 0.85), w, rand(0, TAU)) } : {}); onto(q); if (i % 2) coin(q.x, y, z);
        }
      }, () => {
        const far = Math.max(3, Math.round(L / (step * lv(1.45, 1.55, 1.65)))), gap = L / far;
        for (let i = 0; i < far; i++) { const q = post(x0 + s * (5.4 - i * 0.25), y0 + (i + 1) * up * n / far, z0 - (i + 0.62) * gap); onto(q); coin(q.x, q.y, q.z); }
      });
      c.z -= L + 0.7; c.y += n * up;
    },
    // Conveyor belts: one side with you, one against you. A pole turns over some of them.
    belts() {
      const n = 4, len = 9.4, gap = lv(1.7, 2.3, 2.9); let side = pick([1, -1]);
      for (let i = 0; i < n; i++) {
        const z = c.z - 0.3 - len / 2 - i * (len + gap), v = lv(2.4, 3.6, 4.8), y = c.y + i * 0.8, turn = i % 2 === 1 && (level > 1 || i === 3);
        box(c.x + side * 2.9, y, z, 2.8, len / 2, { look: 'belt', h: 0.8, conv: [0, -v] });
        box(c.x - side * 2.9, y, z, 2.8, len / 2, { look: 'beltback', h: 0.8, conv: [0, v * 0.9] });
        if (turn) { hub(c.x, y, z); sweeper(c.x, y, z, 5.5, lv(1, 1.35, 1.6) * pick([1, -1]), { arms: lv(1, 1, 2), high: level === 3 && i === 3 }); node(c.x + side * 3, y, z + 3.2, { spread: 0.8 }); }
        else {
          const jx = c.x + side * rand(2, 3.8); box(jx, y + 1.1, z, 0.7, 0.7, { look: 'tofu', h: 1.1 });
          node(c.x + side * 2.9 + (jx > c.x + side * 2.9 ? -1.6 : 1.6), y, z + 1, { spread: 0.3 });
        }
        node(c.x + side * 2.6, y, z - len / 2 + 0.9, { spread: 0.8, rest: false });
        for (let k = 0; k < 3; k++) coin(c.x - side * 3, y, z + 2 - k * 1.6);
        if (R() < 0.75) side = -side;
      }
      c.z -= 0.3 + n * len + (n - 1) * gap + 0.7; c.y += (n - 1) * 0.8;
    },
    // A rope bridge of old planks. They break a moment after you step on them: keep moving.
    bridge() {
      const n = 14, step = 2.5, up = 0.24, x0 = c.x, y0 = c.y, z0 = c.z, s = pick([-1, 1]), crumble = { hold: lv(0.8, 0.55, 0.42), back: lv(2.6, 3.2, 3.6) };
      const plank = (x, i, u) => box(x, y0 + (i + 1) * up, z0 - u, 1.85, 1.1, { look: 'plank', h: 0.3, crumble });
      fork(0.72, () => {
        let gone = -9;
        for (let i = 0; i < n; i++) {
          const u = 1.35 + i * step;
          if (i === 7) { onto(box(x0, y0 + (i + 1) * up, z0 - u, 3.8, 1.2, { look: 'bridge', h: 0.5 }), { rest: true }); continue; }
          const holes = i > 1 && i - gone > 1 && R() < lv(0.12, 0.3, 0.5) ? (gone = i, pick([-1, 1])) : 0;
          onto([-1, 1].filter(k => k !== holes).map(k => plank(x0 + k * 1.95, i, u)), { run: true });
          if (R() < 0.35) coin(x0 + (holes ? -holes : pick([-1, 1])) * 1.95, y0 + (i + 1) * up, z0 - u);
        }
      }, () => { // the broken half: only every second plank is left
        for (let i = 0; i < n / 2; i++) { const k = i * 2 + 0.8, q = box(x0 + s * 6.4, y0 + (k + 1) * up, z0 - 1.35 - k * step, 1.25, 0.95, { look: 'plank', h: 0.3, crumble }); onto(q); coin(q.x, q.y, q.z); }
      });
      if (level === 3) wind(z0 - 4, z0 - n * step, 9);
      c.z -= 1.35 + (n - 1) * step + 1.1 + 0.4; c.y += n * up;
    },
    // Round stone platforms with turning poles: jump the low one, slide under the high one.
    sweepers() {
      const n = 3, r = lv(5, 4.7, 4.5), gap = lv(1.6, 2.1, 2.6), up = 0.7, x0 = c.x, y0 = c.y, z0 = c.z, dir = pick([1, -1]), w = lv(1.3, 1.65, 2), s = pick([-1, 1]), mode = pick([['low', 'high', 'both'], ['high', 'low', 'both']]);
      const at = i => z0 - gap * 0.5 - r - i * (r * 2 + gap);
      fork(0.85, () => {
        for (let i = 0; i < n; i++) {
          const y = y0 + i * up, z = at(i), m = level === 1 && i === 2 ? 'low' : mode[i], q = i % 2 ? dir : -dir, side = pick([-1, 1]), ph = rand(0, TAU);
          cyl(x0, y, z, r, { look: 'lotus', h: 1.1, name: 'round' }); hub(x0, y, z);
          if (m !== 'high') sweeper(x0, y, z, r - 0.2, w * q, { arms: m === 'both' ? 1 : lv(1, 2, 2), ph });
          if (m !== 'low') sweeper(x0, y, z, r - 0.2, -w * q * (m === 'both' ? 0.8 : 1), { high: true, arms: m === 'both' ? 1 : lv(1, 2, 2), ph: ph + 2 });
          node(x0 + side * 1.2, y, z + r - 1, { r: 1 }); node(x0 + side * 2.6, y, z, { r: 1.2, spread: 0.6 }); node(x0 + side * 1.4, y, z - r + 0.9, { r: 1 });
          coin(x0 - side * 2.6, y, z); coin(x0 - side * 2.6, y, z - 1.6);
        }
      }, () => { // past the poles over small pads that come and go
        const L = n * (r * 2 + gap), m = Math.round(L / lv(4.6, 5, 5.4)), g = L / m, P = lv(3.8, 3.2, 2.8);
        for (let i = 0; i < m; i++) { const q = cyl(x0 + s * 7.6 - (i === m - 1 ? s : 0), y0 + up * i * n / m + 0.1, z0 - (i + 0.45) * g, 1.25, { look: 'lotus', h: 0.45, blink: { period: P, on: P * 0.62, phase: -i * (g / PACE + 0.06) } }); onto(q); coin(q.x, q.y, q.z); }
      });
      c.z = at(n - 1) - r - 1; c.y += (n - 1) * up;
    },
    // A narrow trunk with battering rams across it. Or hop over the posts beside it.
    rams() {
      const len = 13.5, hx = lv(0.92, 0.76, 0.62), k = lv(2, 2, 3), x0 = c.x, y0 = c.y, z0 = c.z, up = 2, s = pick([-1, 1]), rest = 2.6;
      const L = len * 2 + rest + 1.2;
      fork(0.7, () => {
        for (let j = 0; j < 2; j++) {
          const z = z0 - 0.4 - j * (len + rest + 0.4), y = y0 + j * up, at = u => y + up * u / len;
          ramp(x0, z - len / 2, hx, len / 2, y, y + up, { look: 'beam', h: 0.9 });
          for (let i = 0; i < k; i++) { const u = len * (i + 0.75) / (k + 0.5); node(x0, at(u - 2.3), z - u + 2.3, { r: 0.6, rest: true }); swing('ram', at(u), z - u, x0); if (R() < 0.6) coin(x0, at(u), z - u); }
          node(x0, y + up, z - len + 0.5, { r: 0.7 });
          if (!j) { box(x0, y + up, z - len - 0.2 - rest / 2, 2.6, rest / 2, { look: 'rock', h: 1.2 }); node(x0, y + up, z - len - 1.3, { r: 0.9, rest: true }); items(y + up, z - len - 1.4, [x0 - 1.4]); }
        }
      }, () => {
        const step = lv(4.8, 5.2, 5.6), n = Math.round(L / step), g = L / n;
        for (let i = 0; i < n; i++) { const q = cyl(x0 + s * (i === n - 1 ? 5.4 : 7.7), y0 + up * 2 * (i + 0.6) / n, z0 - (i + 0.5) * g, lv(1, 0.88, 0.78), { look: 'post', h: 6 }); onto(q); coin(q.x, q.y, q.z); }
      });
      c.z -= L + 0.2; c.y += up * 2;
    },
    // Rows of jars in a cloud of flour, each with one door. Or up over the lids.
    jars() {
      const n = 4, L = 27, y = c.y, z0 = c.z, half = lv(1.75, 1.6, 1.5);
      box(c.x, y, z0 - L / 2, 6.4, L / 2, { look: 'floured', h: 1 });
      let gap = rand(-4, 4);
      for (let i = 0; i < n; i++) {
        const z = z0 - 4.2 - i * 6; gap = gap > 0 ? rand(-4.4, -2) : rand(2, 4.4);
        for (let k = 0; k < 7; k++) { const x = -5.4 + k * 1.8; if (Math.abs(x - gap) > half) cyl(c.x + x, y + 2.7, z, 0.88, { look: k % 2 ? 'jar' : 'jar2', h: 2.7 }); }
        node(c.x + gap, y, z + 1.7, { r: 0.9 }); node(c.x + gap, y, z - 1.4, { r: 0.8 }); coin(c.x + gap, y, z);
        C.clouds.push({ x: c.x + rand(-2, 2), y: y + 1.6, z: z - 1.5, r: 5 });
        if (level > 1 && i % 2) { const q = z + 3; hub(c.x, y, q); sweeper(c.x, y, q, 5.8, lv(0, 1.3, 1.7) * pick([1, -1]), { arms: lv(1, 1, 2) }); }
      }
      c.z -= L;
    },
    // Bamboo steamers come down. The trunk beside them is free, but narrow and broken.
    steamers() {
      const n = 5, row = 5.4, L = n * row + 1.6, hx = 5.6, y = c.y, x0 = c.x, z0 = c.z, P = lv(3.4, 2.9, 2.7), s = pick([-1, 1]);
      box(x0, y, z0 - L / 2, hx, L / 2, { look: 'tiles', h: 1 });
      fork(0.8, () => {
        for (let i = 0; i < n; i++) {
          const z = z0 - 3.6 - i * row; node(x0, y, z + 2.6, { spread: 2.5, free: hx - 0.7, rest: true, r: 1.2 });
          for (let k = -1; k <= 1; k++) { dropper(cyl(x0 + k * 3.7, y + 1.3, z, 1.65, { look: 'steamer', h: 1.3 }), { P, ph: rand(0, P), floor: y, high: 5.6 }); if (R() < 0.3) coin(x0 + k * 3.7, y, z); }
        }
        node(x0, y, z0 - L + 0.8, { spread: 2, free: hx - 0.7 });
      }, () => {
        const x = x0 + s * (hx + 1.5), m = 4, g = (L - 1.5) / m; node(x0 + s * 5.4, y, z0 + 0.8, { r: 0.7 });
        for (let i = 0; i < m; i++) { const hz = g / 2 - lv(0.8, 1.1, 1.35), z = z0 - (i + 0.5) * g; box(x, y + 0.5, z, lv(0.7, 0.58, 0.48), hz, { look: 'beam', h: 0.7 }); node(x, y + 0.5, z + hz - 0.4, { r: 0.7 }); node(x, y + 0.5, z - hz + 0.3, { r: 0.7 }); coin(x, y + 0.5, z); coin(x, y + 0.5, z - 1.4); }
      });
      c.z -= L;
    },
    // Lotus pads that come and go, in a wave that runs up the pond. The posts at the side always stay.
    lotus() {
      const n = 7, step = lv(5, 5.5, 5.9), r = lv(1.95, 1.75, 1.6), dx = lv(2.2, 2.5, 2.8), P = lv(3.9, 3.3, 2.8), up = 0.4, x0 = c.x, y0 = c.y, z0 = c.z, L = n * step, s = pick([-1, 1]), ph = rand(0, P);
      fork(0.78, () => {
        for (let i = 0; i < n; i++) {
          const y = y0 + (i + 1) * up, z = z0 - (i + 0.55) * step;
          if (i === 3) { onto(box(x0, y, z, 3, 1.3, { look: 'rock', h: 1.2 }), { rest: true }); items(y, z, [x0 + 1.8]); continue; }
          onto([-1, 1].map((k, j) => cyl(x0 + k * dx, y, z, r, { look: 'lotus', h: 0.55, blink: { period: P, on: P * 0.64, phase: ph + j * P / 2 - i * (step / PACE + 0.12) } })));
          if (i % 2) coin(x0 + pick([-1, 1]) * dx, y, z);
        }
      }, () => {
        const m = Math.round(L / lv(5, 5.6, 6)), g = L / m;
        for (let i = 0; i < m; i++) { const q = cyl(x0 + s * (i === m - 1 ? 5 : 7.2), y0 + up * n * (i + 0.7) / m, z0 - (i + 0.55) * g, lv(0.95, 0.82, 0.75), { look: 'post', h: 6 }); onto(q); coin(q.x, q.y, q.z); }
      });
      c.z -= L + 0.4; c.y += n * up;
    },
    // Popcorn throws you up on the high shelf; the sugar cubes are the slow stairs.
    popcorn() {
      const y = c.y, up = 5.4, z0 = c.z, side = pick([1, -1]);
      box(c.x, y, z0 - 5.5, 6.5, 5.5, { look: 'pan', h: 1 });
      if (level > 1) { hub(c.x, y, z0 - 3.4); sweeper(c.x, y, z0 - 3.4, 3, lv(0, 1.5, 2) * side); }
      const pads = [-3.8, 0, 3.8].map((dx, i) => { const ph = rand(0, 2); coin(c.x + dx, y + 6, z0 - 8.5); return cyl(c.x + dx, y + 0.25, z0 - 8.2, 1.3, { look: 'popcorn', h: 0.4, pop: 18.7, period: lv(2.3, 2.1, 1.9), phase: ph + i * 0.7 }); });
      node(c.x + side * 3.6, y, z0 - 3, { r: 1.2 }); onto(pads, { pad: true, r: 0.7 });
      for (let i = 0; i < 4; i++) box(c.x + side * 8, y + 1.25 * (i + 1), z0 - 3 - i * 2.9, 1.2, 1.2, { look: 'sugar', h: 1.6 });
      box(c.x, y + up, z0 - 15.5, 7.5, 4.5, { look: 'shelf', h: 1.2 });
      box(c.x, y + up - 1.2, z0 - 11.6, 7, 0.4, { look: 'shelfwall', h: up - 1.2 + 1 });
      node(c.x, y + up, z0 - 13.4, { spread: 3, air: true });
      if (level > 1) log(c.x, y + up, z0 - 17, 7.4, R() < 0.5);
      items(y + up, z0 - 15, [c.x - 3, c.x + 3]);
      c.y += up; c.z -= 20;
    },
    // Climb the noodles, or bounce straight over on the big dumpling.
    noodles() {
      const y = c.y, z0 = c.z, s = pick([1, -1]);
      box(c.x, y, z0 - 5, 6, 5, { look: 'tiles', h: 1 });
      box(c.x, y + 4, z0 - 13, 6, 3, { look: 'noodle', climb: true, h: 5 });
      box(c.x, y + 7.2, z0 - 21, 6, 5, { look: 'noodle', climb: true, h: 8 });
      fork(0.6, () => {
        node(c.x - s * 1.5, y, z0 - 8.4, { spread: 1.5 }); node(c.x - s * 1.5, y + 4, z0 - 11.4, { spread: 1.5, climb: true });
        node(c.x, y + 4, z0 - 15.2, { spread: 1.5 }); node(c.x, y + 7.2, z0 - 17.4, { spread: 2, climb: true });
      }, () => {
        onto(cyl(c.x + s * 4, y + 0.7, z0 - 6.4, 1.6, { look: 'dumpling', h: 0.9, bounce: 19.4 })); node(c.x + s * 3, y + 7.2, z0 - 18, { air: true, r: 2 });
      });
      for (let i = 0; i < 4; i++) coin(c.x + s * 4, y + [4.5, 7, 7.8, 7.6][i], z0 - 7.4 - i * 2.1);
      if (level > 1) { hub(c.x, y + 7.2, z0 - 21.5); sweeper(c.x, y + 7.2, z0 - 21.5, 5.4, lv(0, 1.35, 1.7) * s, { high: R() < 0.4, arms: lv(1, 1, 2) }); node(c.x + s * 3, y + 7.2, z0 - 21.5, { r: 1.4 }); }
      node(c.x, y + 7.2, z0 - 25, { spread: 2 });
      c.y += 7.2; c.z -= 26;
    },
    // Tofu rafts drift in the river, dumplings throw you up.
    river() {
      const n = 7, step = lv(5.2, 5.6, 6), w = 0.6 + 0.45 * d, z0 = c.z, y0 = c.y, up = 0.6, s = pick([-1, 1]);
      fork(0.74, () => {
        for (let i = 0; i < n; i++) {
          const z = z0 - 2.9 - i * step, y = y0 + i * up;
          if (i === 3) { onto(box(c.x, y, z, 2.6, 1.3, { look: 'rock', h: 1.2 }), { rest: true }); continue; }
          onto(i % 2 ? cyl(c.x + rand(-1.4, 1.4), y + 0.1, z, 1.55, { look: 'dumpling', h: 1.1, bounce: 12 }) : box(c.x, y, z, lv(1.9, 1.7, 1.55), lv(1.5, 1.35, 1.2), { look: 'tofuraft', h: 0.8, move: osc('x', 1.6 + 1.2 * d, w, rand(0, TAU)) }));
          if (i % 2 === 0) coin(c.x, y, z);
        }
      }, () => { // only dumplings: one long bounce
        const L = (n - 1) * step + 2, m = Math.round(L / lv(6.6, 7, 7.4)), g = L / m;
        for (let i = 0; i < m; i++) { const q = cyl(c.x + s * (5.8 + (i % 2) * 1.1), y0 + 0.2 + up * n * (i / m), z0 - 1.6 - (i + 0.35) * g, lv(1.35, 1.2, 1.1), { look: 'dumpling', h: 1, bounce: 14.2 }); onto(q); coin(q.x, q.y + 2.8, q.z - g / 2); }
      });
      c.z -= 2.9 + (n - 1) * step + 2.2; c.y += (n - 1) * up;
    },
    // A rolling pin up across the gorge, with swinging ladles. The chopsticks beside it are free, but thin.
    ladles() {
      const L = 29, up = 5, z0 = c.z, y0 = c.y, at = u => y0 + up * u / L, n = lv(3, 4, 4), s = pick([-1, 1]), x1 = c.x + s * 7.4;
      fork(0.72, () => {
        ramp(c.x, z0 - L / 2, lv(1.45, 1.15, 0.9), L / 2, y0, y0 + up, { look: 'pin', h: 0.9 });
        for (let i = 0; i < n; i++) { const u = L * (i + 0.8) / (n + 0.6); node(c.x, at(u - 2.6), z0 - u + 2.6, { r: 0.8, rest: true }); swing('ladle', at(u), z0 - u, c.x); if (i % 2) coin(c.x, at(u), z0 - u); }
        node(c.x, y0 + up, z0 - L + 0.6, { r: 0.8 });
      }, () => {
        const m = 3, g = (L - 1) / m, half = lv(0.62, 0.5, 0.42); node(c.x + s * 5.4, y0, z0 + 0.8, { r: 0.7 });
        for (let i = 0; i < m; i++) { const a = i * g + (i ? lv(0.8, 1.1, 1.4) : 0.3), b = (i + 1) * g - lv(0.8, 1.1, 1.4); ramp(x1, z0 - (a + b) / 2, half, (b - a) / 2, at(a) + 0.3, at(b) + 0.3, { look: 'chop', h: 0.4 }); node(x1, at(a) + 0.3, z0 - a - 0.5, { r: 0.6 }); node(x1, at(b) + 0.3, z0 - b + 0.3, { r: 0.6 }); for (let u = a + 1.5; u < b; u += 2) coin(x1, at(u) + 0.3, z0 - u); }
      });
      c.y += up; c.z -= L;
    },
    // Stone blocks shoot out of the wall and sweep the ledge. Or run over the trunk they cannot reach.
    pistons() {
      const n = lv(5, 6, 6), step = lv(4.4, 4.1, 3.9), L = n * step + 3.4, hx = lv(2.7, 2.3, 2), s = pick([-1, 1]), x0 = c.x, y0 = c.y, z0 = c.z, up = 2.4, at = u => y0 + up * u / L, P = lv(3.6, 3, 2.6), ph = rand(0, P);
      const wall = x0 + s * (hx + 1.5), reach = lv(hx * 1.35, hx * 2 - 0.7, hx * 2 - 0.5), TELL = 1.2, OUT = 0.24, STAY = lv(0.35, 0.45, 0.45), BACK = 0.6;
      fork(0.76, () => {
        ramp(x0, z0 - L / 2, hx, L / 2, y0, y0 + up, { look: 'rock', h: 1.4 });
        ramp(wall, z0 - L / 2, 1.5, L / 2, y0 + 3.4, y0 + up + 3.4, { look: 'rock', h: 4.6, name: 'wall' });
        for (let i = 0; i < n; i++) {
          const u = 3.2 + i * step, q = box(wall - s * 0.32, at(u) + 1.85, z0 - u, 1.2, 1.1, { look: 'piston', h: 1.8, push: true }), my = ph - i * (step / PACE) * lv(1.3, 1.6, 2.6) - i * rand(0, 0.25);
          const k = t => mod(t + my, P) - (P - TELL - OUT - STAY - BACK); // seconds since it began to move
          q.tell = t => { const e = k(t); return e > 0 && e < TELL ? e / TELL : 0; };
          q.move = (t, o) => { const e = k(t); o.x -= s * reach * (e < 0 ? 0 : e < TELL ? 0.1 * Math.min(1, e * 2.5) : e < TELL + OUT ? 0.1 + 0.9 * ((e - TELL) / OUT) ** 2 : e < TELL + OUT + STAY ? 1 : 1 - (e - TELL - OUT - STAY) / BACK); };
          node(x0 - s * lv(1.5, 0.4, 0.2), at(u - step / 2), z0 - u + step / 2, { r: 0.8, rest: true });
          if (level > 1 && i === (level === 3 ? 1 : 3)) log(x0, at(u + step / 2), z0 - u - step / 2, hx + 0.3, true);
          if (i % 2) coin(x0 - s * (hx - 0.6), at(u), z0 - u);
        }
        node(x0, y0 + up, z0 - L + 0.6, { r: 0.9 });
      }, () => {
        const x = x0 - s * (hx + 2.7), m = 3, g = (L + 0.6) / m, h = lv(0.62, 0.52, 0.44); node(x0 - s * 4.6, y0, z0 + 0.8, { r: 0.7 });
        for (let i = 0; i < m; i++) { const a = i * g + lv(0.6, 0.9, 1.2), b = (i + 1) * g - lv(0.6, 0.9, 1.2); ramp(x, z0 - (a + b) / 2, h, (b - a) / 2, at(a), at(b), { look: 'beam', h: 0.7 }); node(x, at(a), z0 - a - 0.4, { r: 0.6 }); node(x, at(b), z0 - b + 0.3, { r: 0.6 }); for (let u = a + 1.5; u < b; u += 2) coin(x, at(u), z0 - u); }
      });
      c.y += up; c.z -= L;
    },
    // Ice and sliding cubes, and a wind that blows you off.
    ice() {
      const y = c.y, z0 = c.z, w = (1 + 0.7 * d) * TEMPO / 0.8, s = pick([1, -1]), y1 = y + 0.8, y2 = y + 1.6;
      box(c.x, y, z0 - 7, 5.5, 7, { look: 'ice', surf: 'ice', h: 1 });
      lv([3.5, 9], [3.2, 6.8, 10.4], [3, 6.4, 9.8]).forEach((u, i) => { const ph = i * 2 + s; box(c.x, y + 1.5, z0 - u, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5, push: true, move: (t, o) => { o.x += 4 * Math.sin(t * w + ph); } }); });
      fork(0.7, () => {
        node(c.x + s * 3, y, z0 - 6, { free: 4.2, rest: true }); node(c.x + s * 2.4, y, z0 - 13, { r: 1, rest: true });
        box(c.x + s * 2.4, y1, z0 - 20, lv(1.7, 1.45, 1.25), 4.2, { look: 'ice', surf: 'ice', h: 1 });
        node(c.x + s * 2.4, y1, z0 - 16.9, { r: 0.9 }); node(c.x + s * 2.4, y1, z0 - 23.4, { r: 0.9 });
      }, () => {
        node(c.x - s * 4, y, z0 - 6, { free: 4.2, rest: true }); node(c.x - s * 4.6, y, z0 - 13, { r: 1, rest: true });
        for (let i = 0; i < 3; i++) { const q = box(c.x - s * (4.6 - (i === 2 ? 0.8 : 0)), y + 1 + i * 0.35, z0 - 16.9 - i * 4.1, lv(1.1, 0.95, 0.85), lv(1.1, 0.95, 0.85), { look: 'icecube', surf: 'ice', h: 1.5 }); onto(q); coin(q.x, q.y, q.z); }
        items(y + 1.7, z0 - 25.1, [c.x - s * 3.8]);
      });
      box(c.x - s * 1.2, y2, z0 - 30, 3.6, 3.4, { look: 'ice', surf: 'ice', h: 1 });
      { const x = c.x - s * 2.4; box(x, y2 + 1.5, z0 - 30, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5, push: true, move: (t, o) => { o.x += 2.4 * Math.sin(t * w * 1.1 + 1); } }); }
      wind(z0 - 14.5, z0 - 26, lv(6, 9, 12));
      node(c.x + s * 1, y2, z0 - 28); node(c.x, y2, z0 - 32.6);
      c.y = y2; c.z -= 34;
    },
    // The snow ridge: a trunk in the wind, or the wide slope with snowballs.
    ridge() {
      const L = 27, up = 5.5, x0 = c.x, y0 = c.y, s = pick([-1, 1]); c.z -= 2.4;
      const z0 = c.z, at = u => y0 + up * u / L, hx = 3.4, xs = x0 + s * 3, xb = x0 - s * 4.6, h = lv(0.8, 0.66, 0.54);
      ramp(xs, z0 - L / 2, hx, L / 2, y0, y0 + up, { look: 'floured', h: 1.2 });
      rollers({ x: xs, z0, L, y0, up, lanes: [-2.2, 0, 2.2], every: lv(1.7, 1.15, 0.88), v: lv(5.6, 6.8, 8), looks: ['snowball'], r: [0.8, 1], ditch: 2.4 });
      fork(0.68, () => {
        node(xs, y0, z0 - 0.8, { spread: 1.5, rest: true });
        for (let i = 1; i < 4; i++) node(xs, at(i * L / 4), z0 - i * L / 4, { free: hx - 0.6, r: 1.5 });
        node(xs, y0 + up, z0 - L - 0.6, { free: hx - 0.6 });
      }, () => {
        const m = 3, g = (L + 1.6) / m;
        for (let i = 0; i < m; i++) {
          const a = i * g + (i ? 1.1 : -1.2), b = (i + 1) * g - 1.1, y = u => y0 + up * (u + 1.2) / (L + 1.4); ramp(xb, z0 - (a + b) / 2, h, (b - a) / 2, y(a), y(b), { look: 'beam', h: 0.8 });
          node(xb, y(a), z0 - a - 0.5, { r: 0.6 }); node(xb, y(b), z0 - b + 0.4, { r: 0.6 }); for (let u = a + 1.5; u < b; u += 2) coin(xb, y(u), z0 - u);
        }
      });
      wind(z0, z0 - L, lv(6, 9, 11.5), { x0: Math.min(xb - 2, xb + 2), x1: Math.max(xb - 2, xb + 2) });
      c.y += up; c.z -= L;
    },
    // Icicles let go, row after row. Beside them a trunk, and logs to duck under.
    icicles() {
      const n = 7, row = 3.7, L = n * row + 2, hx = 4.3, x0 = c.x, z0 = c.z, y0 = c.y, up = 2, at = u => y0 + up * u / L, P = lv(3.5, 3, 2.8), s = pick([-1, 1]), ph = rand(0, P);
      ramp(x0, z0 - L / 2, hx, L / 2, y0, y0 + up, { look: 'rock', h: 1.2 });
      fork(0.82, () => {
        for (let i = 0; i < n; i++) {
          const u = 2.8 + i * row; node(x0, at(u - 1.8), z0 - u + 1.8, { spread: 2, free: hx - 0.6, rest: true, r: 1 });
          if (level > 1 && i === 3) { log(x0, at(u) + 0.05, z0 - u, hx, true); continue; }
          for (let k = -1; k <= 1; k++) dropper(cyl(x0 + k * 2.75 + rand(-0.3, 0.3), at(u) + 3, z0 - u, 0.8, { look: 'icicle', h: 3 }), { P, ph: ph - i * 0.45 + mod(k * (1 + i % 2), 3) * P / 3, floor: at(u), high: 4.4, fades: true });
          if (i % 2) coin(x0 + pick([-1, 0, 1]) * 2.75, at(u), z0 - u);
        }
        node(x0, y0 + up, z0 - L + 0.6, { spread: 2, free: hx - 0.6 });
      }, () => {
        const x = x0 + s * (hx + 1.7), m = 4, g = (L - 2) / m, h = lv(0.65, 0.55, 0.46); node(x0 + s * 5.4, y0, z0 + 0.8, { r: 0.7 });
        for (let i = 0; i < m; i++) { const a = i * g + lv(0.6, 0.9, 1.2), b = (i + 1) * g - lv(0.6, 0.9, 1.2); ramp(x, z0 - (a + b) / 2, h, (b - a) / 2, at(a) + 0.3, at(b) + 0.3, { look: 'beam', h: 0.7 }); node(x, at(a) + 0.3, z0 - a - 0.4, { r: 0.6 }); node(x, at(b) + 0.3, z0 - b + 0.3, { r: 0.6 }); coin(x, at((a + b) / 2) + 0.3, z0 - (a + b) / 2); }
        if (level > 1) wind(z0, z0 - L, lv(0, 7, 9), { x0: x - 1.2, x1: x + 1.2 });
      });
      c.y += up; c.z -= L;
    },
    // Serving trays go back and forth, and a ram swings over two of them.
    trays() {
      const n = 6, step = lv(5.3, 5.8, 6.2), s = pick([-1, 1]), z0 = c.z, y0 = c.y, up = 0.7, hx = lv(2.2, 1.95, 1.75), hz = lv(1.8, 1.6, 1.45);
      fork(0.8, () => {
        for (let i = 0; i < n; i++) {
          const z = z0 - 3.2 - i * step, along = i % 3 === 2, w = 0.75 + 0.5 * d, y = y0 + i * up;
          if (i === 3) { onto(box(c.x, y, z, 2.6, 1.4, { look: 'rock', h: 1.2 }), { rest: true }); items(y, z, [c.x]); continue; }
          onto(box(c.x, y, z, hx, hz, { look: 'tray', h: 0.35, move: along ? osc('y', 0.9, w * 1.2, rand(0, TAU)) : osc('x', 2.4 + d, w, rand(0, TAU)) }), { rest: !along });
          if ((i === 2 && level > 1) || i === 5) swing('ram', y + (along ? 0.9 : 0), z, c.x); if (i % 2) coin(c.x, y, z);
        }
      }, () => {
        const L = 3.2 + (n - 1) * step, m = Math.round(L / lv(4.7, 5.2, 5.7)), g = L / m;
        for (let i = 0; i < m; i++) { const q = cyl(c.x + s * (i === m - 1 ? 6 : 7.6), y0 + up * n * (i + 0.3) / m, z0 - (i + 0.55) * g, lv(1, 0.86, 0.78), { look: 'post', h: 6, ...(level > 1 && i % 2 ? { move: osc('y', 0.7, 1.5 + d, i) } : {}) }); onto(q); coin(q.x, q.y, q.z); }
      });
      c.z -= 3.2 + (n - 1) * step + 2.2; c.y += (n - 1) * up;
    },
  };

  // ---------------------------------------------------------- the course
  // what is on a stair: never the same twice in a row
  const SOLID = ['onions', 'popcorn', 'noodles', 'jars', 'steamers', 'belts', 'ice', 'ridge'];
  let before = null;
  const dress = () => { const l = lv(['rollers', 'logs', 'rollers', 'broken', 'plain'], ['rollers', 'rollers', 'logs', 'broken'], ['rollers', 'rollers', 'rollers', 'logs', 'broken']).filter(k => k !== before || (level > 1 && k === 'rollers')); return before = pick(l); };
  const section = k => {
    if (C.sections.length) stairs(k === 'noodles' || k === 'popcorn' ? 5.5 : k === 'onions' ? 6 : 8.5, dress());
    landing(k);
    if (C.sections.length % 2 === 0) items(c.y, c.z + 2.4, [c.x, c.x - 3.5, c.x + 3.5]); // the middle one first: nearest to the landing, not to a side way
    C.sections.push({ key: k, zone, z: c.z });
    S[k]();
    if (!SOLID.includes(k)) { box(c.x, c.y, c.z - 0.9, 6.6, 0.9, { look: 'rock', h: 1.2 }); node(c.x, c.y, c.z - 0.9, { spread: 3, r: 1.2 }); c.z -= 1.8; } // both lines end here
    c.x = Math.max(-2, Math.min(2, c.x + rand(-1.2, 1.2)));
  };
  { // the start: a wide terrace at the foot
    const s = box(0, 0, 4, 8, 8, { look: 'start', h: 1.6, name: 'start' });
    checkpoint(s, 4); Object.assign(C.checkpoints[0], { node: 0 });
    c.z = -4;
  }
  if (only) [].concat(only).forEach(section);
  else {
    const had = new Set(), same = { rams: 'ladles', ladles: 'rams' }; // no section twice, and not the same idea twice
    for (zone = 0; zone < 6; zone++) for (const k of mix(POOL[zone].filter(q => !had.has(q))).slice(0, 9).filter(q => !had.has(same[q])).slice(0, COUNT[level][zone])) if (!had.has(same[k])) { had.add(k); section(k); }
    zone = 5;
  }

  // The end, harder than all before: a round of poles, plates between the rams,
  // and one last long stair to the gate on the summit.
  stairs(7, 'logs'); landing('finale');
  C.sections.push({ key: 'finale', zone, z: c.z });
  items(c.y, c.z + 2.4, [c.x - 3, c.x + 3]);
  {
    const r = 5.4, z = c.z - 1.4 - r, y = c.y, s = pick([-1, 1]), w = lv(1.1, 1.5, 1.9);
    cyl(c.x, y, z, r, { look: 'lotus', h: 1.1, name: 'round' }); hub(c.x, y, z);
    sweeper(c.x, y, z, r - 0.2, w, { arms: lv(1, 2, 2) }); if (level > 1) sweeper(c.x, y, z, r - 0.2, -w * 0.75, { high: true, arms: lv(1, 1, 2) });
    node(c.x + s * 1.2, y, z + r - 1, { r: 1 }); node(c.x + s * 2.9, y, z, { r: 1.2, spread: 0.6 }); node(c.x + s * 1.2, y, z - r + 1, { r: 1 });
    c.z = z - r;
    const step = lv(5.2, 5.6, 6);
    for (let i = 0; i < 4; i++) {
      const q = cyl(c.x + Math.sin(i * 1.3 + 0.6) * 1.8, y + 0.9 * (i + 1), c.z - 3.2 - i * step, lv(2.1, 1.9, 1.75), { look: 'plate', h: 0.5, spin: (i % 2 ? 0.6 : -0.6) * TEMPO });
      onto(q, { rest: true }); coin(q.x, q.y, q.z); if (i < 3 && (i % 2 === 0 || level === 3)) swing('ram', q.y, q.z, q.x); // none on the last one: it would hang in the picture at the summit
    }
    c.y += 4.4; c.z -= 3.2 + 3 * step + 3;
  }
  landing('summit', 2.4, 5.5); C.sections.push({ key: 'summit', zone, z: c.z });
  stairs(13, 'rollers', 5.6);
  const end = box(c.x, c.y, c.z - 13, 11, 13, { look: 'finish', h: 1.6 });
  C.finish = { x: c.x, y: c.y, z: c.z - 4, fx: 0, fz: -1, s: 4 - c.z, id: end.id };
  C.length = C.finish.s;
  node(c.x, c.y, c.z - 7, { spread: 4 }); node(c.x, c.y, c.z - 11, { spread: 4 });

  // ---------------------------------------------------------- the mountain below it
  // The height of the route at every metre, never falling towards the top.
  const Z0 = 14, N = Math.ceil(Z0 - C.finish.z) + 30, low = new Float64Array(N).fill(Infinity);
  for (const s of C.solids) {
    const hz = s.kind === 'cyl' ? s.r : s.hz;
    for (let i = Math.max(0, Math.ceil(Z0 - s.z - hz)); i <= Math.min(N - 1, Z0 - s.z + hz); i++) low[i] = Math.min(low[i], s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * ((i - Z0 + s.z) / (2 * hz) + 0.5) : s.y);
  }
  for (let i = N - 1, m = C.finish.y; i >= 0; i--) low[i] = m = Math.min(m, low[i]);
  const soft = low.map((_, i) => { let a = 0, w = 0; for (let k = -4; k <= 4; k++) { const q = 5 - Math.abs(k); a += low[Math.max(0, Math.min(N - 1, i + k))] * q; w += q; } return a / w; });
  C.level = z => { const u = Math.max(0, Math.min(N - 1.001, Z0 - z)), i = Math.floor(u); return soft[i] + (soft[i + 1] - soft[i]) * (u - i); };
  C.wet = x => Math.abs(x) < WIDE;

  // ---------------------------------------------------------- the zones
  // Every zone is a band across the mountain, from its first landing to the next.
  for (let k = 0; k < 6; k++) {
    const a = C.checkpoints.find(q => q.zone === k), b = C.checkpoints.find(q => q.zone > k); if (!a) continue;
    const z1 = k && C.zones.length ? a.z + a.hz : 40, z0 = b ? b.z + b.hz : C.finish.z - 60;
    C.zones.push({ k, key: ZONES[k], x0: -WIDE, x1: WIDE, z0, z1, y0: C.level(z1), y1: C.level(z0) });
  }
  C.zoneAt = (x, z) => { for (const r of C.zones) if (z > r.z0) return r.k; return C.zones.at(-1).k; };

  // How far along the route someone is, from the last checkpoint they touched.
  C.progress = p => {
    const a = C.checkpoints[p.cp], b = C.checkpoints[p.cp + 1], len = (b ? b.s : C.finish.s + 6) - a.s;
    return a.s + Math.max(-6, Math.min(len, a.z - p.z));
  };

  // A grid, so a runner only looks at what is near.
  const B = 6, grid = new Map(), gk = (i, j) => i * 4096 + j;
  for (const s of C.solids) {
    const ex = (s.kind === 'cyl' ? s.r : s.hx) + (s.move ? 5 : 2), ez = (s.kind === 'cyl' ? s.r : s.hz) + (s.move ? 5 : 2);
    for (let i = Math.floor((s.x - ex) / B); i <= Math.floor((s.x + ex) / B); i++) for (let j = Math.floor((s.z - ez) / B); j <= Math.floor((s.z + ez) / B); j++) (grid.get(gk(i, j)) || grid.set(gk(i, j), []).get(gk(i, j))).push(s);
  }
  const none = [];
  C.near = (x, z) => grid.get(gk(Math.floor(x / B), Math.floor(z / B))) || none;
  C.movers = C.solids.filter(s => s.move || s.spin || s.blink);
  C.crumbles = C.solids.filter(s => s.crumble);
  // everything that can hit you, with the stretch where it does
  C.risks = [...C.hazards, ...C.solids.filter(s => s.crush || s.push)];
  for (const s of C.risks) { const e = (s.kind === 'bar' ? s.len + 0.3 : s.kind === 'box' ? s.hz : s.r) + 0.6; s.far = s.kind === 'ball' ? s.z1 - 1.5 : s.z - e; s.near = s.kind === 'ball' ? s.z0 + 3.5 : s.z + e; }
  C.risks.sort((a, b) => b.near - a.near);
  const byZ = new Map();
  for (const h of C.hazards) for (let i = Math.floor(h.far / B); i <= Math.floor(h.near / B); i++) (byZ.get(i) || byZ.set(i, []).get(i)).push(h);
  C.hazardsAt = z => byZ.get(Math.floor(z / B)) || none;
  return C;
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
