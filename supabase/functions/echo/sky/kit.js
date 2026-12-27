// WOK WARS: the box of bricks. Everything a world is built from: solids to stand
// on, things that turn, roll, swing and fall, ropes, rails and columns of steam.
// Everything that moves is a pure function of the race time, so phones never
// have to send it; only an old plank waits for somebody to step on it (sim.js).
// The way always goes towards -z. A solid's y is the height of its TOP; h is
// its thickness. A world is made with createKit() and closed with seal().
import { Math } from './combat/rt_exact.js'; // SPEED: the same last digit on every phone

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
    move: undefined, spin: undefined, conv: undefined, bounce: undefined, pop: undefined, period: undefined, phase: undefined, climb: undefined, push: undefined, crush: undefined, floor: undefined, tell: undefined, vis: undefined, blink: undefined, crumble: undefined, name: undefined, sd: undefined, top: undefined, blobs: undefined, hills: undefined, ragged: 0, x0: undefined, x1: undefined, z0: undefined, z1: undefined, rail: undefined, crack: undefined, broke: undefined, through: undefined, lens: undefined, wall: false, face: undefined, rim: undefined, front: undefined, away: undefined,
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
    // asked a million times while the world is built: the lists lie flat in rows of four, and are laid out again when something was added
    const flat = l => { const a = new Float64Array(l.length * 4); l.forEach((q, i) => { a[i * 4] = q[0]; a[i * 4 + 1] = q[1]; a[i * 4 + 2] = q[2]; a[i * 4 + 3] = q[3]; }); return a; }; let B = flat(blobs), H = flat(hills);
    const ph = R() * 50, sd = (px, pz) => {
      let d = 1e9; const ax = px - x, az = pz - z, n = blobs.length * 4; if (B.length !== n) B = flat(blobs);
      for (let i = 0; i < n; i += 4) { const bx = B[i], bz = B[i + 1], r = B[i + 2], e = Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz)) - r, u = melt - Math.abs(d - e); if (e < d) d = e; if (u > 0) d -= u * u / melt / 4; }
      return d > 6 || !ragged ? d : d + ragged * (Math.sin(px * 0.9 + ph) * Math.cos(pz * 0.7 - ph) + 0.5 * Math.sin(px * 2.1 - pz * 1.7 + ph * 2));
    };
    // asked at every step of a fight, also by the server: a hill that is too far away costs next to nothing (a course may still add one later)
    const top = (px, pz) => { let v = y; for (let i = 0; i < hills.length; i++) { const h = hills[i], a = px - x - h[0], b = pz - z - h[1], q = a * a + b * b, rr = h[2] * h[2]; if (q >= rr) continue; const u = 1 - q / rr; if (u > 0) v += h[3] * u * u * (3 - 2 * u); } return v; };
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [bx, bz, r] of blobs) { x0 = Math.min(x0, bx - r); x1 = Math.max(x1, bx + r); z0 = Math.min(z0, bz - r); z1 = Math.max(z1, bz + r); }
    const m = ragged * 1.5 + 0.5, s = add({ kind: 'land', x, y, z, h, look, hx: Math.max(-x0, x1) + m, hz: Math.max(-z0, z1) + m, ...o }); Object.assign(s, { sd, top, blobs, hills, ragged, x0: x + x0 - m, x1: x + x1 + m, z0: z + z0 - m, z1: z + z1 + m }); return s;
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
          o.x = lx; o.z = z0 - u; o.y = q > 0 ? lie : y1 + r - r * 0.8 * up / L + (s < DROP ? 6.5 * (1 - (s / DROP) * (s / DROP)) : 0);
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
    s.move = (t, o) => { const q = at(t) - hang; o.y += q < 0 ? high : q < FALL ? high * (1 - (q / FALL) * (q / FALL)) : fades ? (q < 1.15 ? 0 : high) : q < 0.75 ? 0 : high * Math.min(1, (q - 0.75) / UP); };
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
  const lift = (x, z, r, y0, y1, { v = 9, period = 0, on = 1, phase = 0, look = 'steam', hover = false } = {}) => { const l = { id: C.lifts.length, hover, x, z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, v, look, period, on: period ? t => mod(t + phase, period) < on : null }; C.lifts.push(l); return l; };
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
    const m = s.turns ? Math.max(s.hx, s.hz) : 0, ex = (s.kind === 'cyl' ? s.r : m || s.hx) + (s.move ? s.reach || 5 : 2), ez = (s.kind === 'cyl' ? s.r : m || s.hz) + (s.move ? s.reach || 5 : 2); // reach: how far it goes (a boat); turns: a beam that turns takes the room of its whole round
    for (let i = Math.floor((s.x - ex) / B); i <= Math.floor((s.x + ex) / B); i++) for (let j = Math.floor((s.z - ez) / B); j <= Math.floor((s.z + ez) / B); j++) (grid.get(gk(i, j)) || grid.set(gk(i, j), []).get(gk(i, j))).push(s);
  }
  let more = 0; // something that only comes when you get near (the walls and tables of the restaurant), and goes away again
  C.more = o => { const s = add(o), l = []; s.id = 80000 + more++; if (o.kind === 'ramp') Object.assign(s, { ux: o.ux, uz: o.uz, lhx: o.lhx, lhz: o.lhz }); const m = s.turns ? Math.max(s.hx, s.hz) : 0, ex = (s.kind === 'cyl' ? s.r : m || s.hx) + 2, ez = (s.kind === 'cyl' ? s.r : m || s.hz) + 2;
    for (let i = Math.floor((s.x - ex) / B); i <= Math.floor((s.x + ex) / B); i++) for (let j = Math.floor((s.z - ez) / B); j <= Math.floor((s.z + ez) / B); j++) { const g = grid.get(gk(i, j)) || grid.set(gk(i, j), []).get(gk(i, j)); g.push(s); l.push(g); }
    s.away = () => { for (const g of [C.solids, ...l]) { const i = g.indexOf(s); if (i >= 0) g.splice(i, 1); } s.gone = true; }; return s; };
  const none = [];
  C.near = (x, z) => grid.get(gk(Math.floor(x / B), Math.floor(z / B))) || none;
  C.movers = C.solids.filter(s => s.move || s.spin || s.swivel || s.blink);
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
  return Object.assign(K, { C, R, d, lv, rand, pick, mix, TEMPO, add, box, cyl, land, ramp, haz, osc, node, onto, fork, coin, line, lantern, gem, decor, water, falls, path, items, rollers, sweeper, hub, swing, wind, dropper, log, checkpoint, rail, vine, lift, moonAir, seal });
}

// Put everything that moves where it is at time t.
const _o = { x: 0, y: 0, z: 0 };
export function poseCourse(C, t) {
  for (let i = 0; i < C.movers.length; i++) { const s = C.movers[i];
    s.px = s.cx; s.py = s.cy; s.pz = s.cz; s.pyaw = s.cyaw;
    if (s.move) { _o.x = s.x; _o.y = s.y; _o.z = s.z; s.move(t, _o); s.cx = _o.x; s.cy = _o.y; s.cz = _o.z; }
    if (s.spin) s.cyaw = s.yaw + s.spin * t; else if (s.swivel) s.cyaw = s.yaw + s.swivel(t); // swivel: a turn with rests in it (the bridges of the demon castle)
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
