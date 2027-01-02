// WOK WARS: the box of bricks. Everything a world is built from: solids to stand
// on, things that turn, roll, swing and fall, ropes, rails and columns of steam.
// Everything that moves is a pure function of the race time, so phones never
// have to send it; only an old plank waits for somebody to step on it (sim.js).
// The way always goes towards -z. A solid's y is the height of its TOP; h is
// its thickness. A world is made with createKit() and closed with seal().
import { Math } from './combat/rt_exact.js'; // SPEED: the same last digit on every phone

// SPEED: circles that melt together (an outline, a pond), asked at one spot. A great land has a hundred of them, and nearly all lie too far away to count there. In squares of eight metres is kept which ones do,
// in their own order. What is left out lies more than four melts further than the nearest one, so the answer is the same to a hundred-thousandth of a millimetre or so (tests/sky/big/near.test.mjs), and page and service run this same code
const SQ = 8, HALF = SQ * 0.70710678 + 0.01;
export function nearOnes(B, n, melt) {
  const m = new Map(), all = B; return (ax, az) => {
    const i = Math.floor(ax / SQ), j = Math.floor(az / SQ), k = i * 8192 + j; let l = m.get(k); if (l) return l; if (m.size > 20000) return all;
    const cx = (i + 0.5) * SQ, cz = (j + 0.5) * SQ, e = []; let low = 1e9; for (let q = 0; q < n; q += 4) { const dx = cx - B[q], dz = cz - B[q + 1], d = Math.sqrt(dx * dx + dz * dz) - B[q + 2]; e.push(d); if (d < low) low = d; }
    const o = []; for (let q = 0; q < n; q += 4) if (e[q / 4] <= low + 2 * HALF + 4 * melt) o.push(B[q], B[q + 1], B[q + 2], B[q + 3]); l = Float64Array.from(o); m.set(k, l); return l; };
}

// the hills that reach a square of eight metres, in their own order: the same sum. l: [[x, z, r, ...], ...]; one that is added later is seen at the next question
export function nearHills(l) {
  let m = new Map(), n = l.length; return (ax, az) => {
    if (n !== l.length) { m = new Map(); n = l.length; } const i = Math.floor(ax / SQ), j = Math.floor(az / SQ), k = i * 8192 + j; let o = m.get(k); if (o) return o; if (m.size > 20000) return l;
    const cx = (i + 0.5) * SQ, cz = (j + 0.5) * SQ; o = l.filter(h => { const dx = cx - h[0], dz = cz - h[1], r = h[2] + HALF; return dx * dx + dz * dz < r * r; }); m.set(k, o); return o; };
}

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
    const flat = l => { const a = new Float64Array(l.length * 4); l.forEach((q, i) => { a[i * 4] = q[0]; a[i * 4 + 1] = q[1]; a[i * 4 + 2] = q[2]; a[i * 4 + 3] = q[3]; }); return a; }; let B = flat(blobs), few = blobs.length > 7 ? nearOnes(B, B.length, melt) : null;
    const ph = R() * 50, sd = (px, pz, _, calm) => { /* calm 1: deep inside without the ripples of the edge, for a picture that only asks whether it is far (nature.js) */
      let d = 1e9; const ax = px - x, az = pz - z; if (B.length !== blobs.length * 4) { B = flat(blobs); few = blobs.length > 7 ? nearOnes(B, B.length, melt) : null; } const L = few ? few(ax, az) : B, n = L.length;
      for (let i = 0; i < n; i += 4) { const bx = L[i], bz = L[i + 1], r = L[i + 2], e = Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz)) - r, u = melt - Math.abs(d - e); if (e < d) d = e; if (u > 0) d -= u * u / melt / 4; }
      return d > 6 || !ragged || calm === 1 && d < -5 ? d : d + ragged * (Math.sin(px * 0.9 + ph) * Math.cos(pz * 0.7 - ph) + 0.5 * Math.sin(px * 2.1 - pz * 1.7 + ph * 2));
    };
    // asked at every step of a fight, also by the server: a hill that is too far away costs next to nothing (a course may still add one later)
    const reach = nearHills(hills), top = (px, pz) => { let v = y; const l = hills.length > 5 ? reach(px - x, pz - z) : hills; for (let i = 0; i < l.length; i++) { const h = l[i], a = px - x - h[0], b = pz - z - h[1], q = a * a + b * b, rr = h[2] * h[2]; if (q >= rr) continue; const u = 1 - q / rr; if (u > 0) v += h[3] * u * u * (3 - 2 * u); } return v; };
    // between which heights the top lies (combat/profile_ground.js leaves out land wholly above or below); looked at again when a hill was added. A course that puts another top in its place says nothing, and is asked every time
    let known = -1, lo = y, hi = y; const span = () => { if (known !== hills.length) { known = hills.length; lo = hi = y; for (const h of hills) if (h[3] < 0) lo += h[3]; else hi += h[3]; } };
    Object.defineProperties(top, { lo: { get: () => (span(), lo) }, hi: { get: () => (span(), hi) } });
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

// ================================================================ the things to discover: only what stands in your way (places/discover.js tells how to
// use it). It lives here because the first picture may ask for no more scripts (tests/sky/files.test.mjs), and every land has this file already.
const { sin, cos, tan, PI, min } = Math;
export const HUES = { basalt: [.62, .62, .74], moss: [1, 1, 1], sand: [1.12, 1, .84] }; // the colour of its stone
export const ROOM = { bench: 3, nest: 3, flock: 6, cave: 11, wreck: 9, harp: 5, ruin: 8, spring: 5, gate: 5.5, tree: 7, den: 10.5, shrine: 10, park: 7.6 }; // metres round it that must be free and about level (the nest has a track of 14 m in front besides)
export const TREE = { steps: 8, y0: .85, rise: .80, turn: .62, a0: .98 }; // the stair of the hollow tree
export const WRECK = { yard: i => ({ r: 1.78, a: i * PI / 2 + .6, y: 2.95 + i * 1.30 }), deck: z => .45 + (5.2 - z) / 10.4 * 1.9 };
export const DEN = { front: 0, back: 2.15, niche: 4.10, boat: [1.2, -.9, .4] }; // where its two doors and its curtain are
export const SHRINE = { rings: [[5.9, 4.8, 2.8], [4.8, 3.7, 1.9], [3.7, 2.6, 1.0]], floor: .1, bells: [[PI, 5.35, 2.8], [.95, 3.15, 1.0], [4.55, 2.0, .1]], water: [2.35, 1.45, .55, -.3] }; // rings: out, in, top
// the small park with the stone tables (art/sky/parks.py has the same measures): its tables with their stools, its benches, trees and lanterns
export const PARK = { tables: [{ g: 'chess', x: -2.35, z: .55 }, { g: 'four', x: 2.35, z: .55 }, { g: 'round', x: 0, z: -2.95 }], benches: [[-5, -2.5, 1.15], [5, -2.5, -1.15]], trees: [[-5.5, 1.5, 1], [5.6, 1, .92], [-1.9, -6.3, 1.12], [3.6, -5.6, .86]], lights: [[-1.55, 4.9], [1.55, 4.9]],
  stools: t => (t.g === 'round' ? [0, 1, 2, 3, 4].map(i => ({ x: t.x + sin(i * TAU / 5) * 1.55, z: t.z + cos(i * TAU / 5) * 1.55, yaw: i * TAU / 5 + PI })) : [-1, 1].map(s => ({ x: t.x + s * .98, z: t.z, yaw: -s * PI / 2 }))) }; // yaw: who sits there looks at the table
const steps = [[0, 3.5], [1.6, 3], [3.6, 2.6], [6, 2.15], [8.5, 1.8]];
const thick = y => { for (let i = 1; i < steps.length; i++) if (y <= steps[i][0]) { const [a, r] = steps[i - 1], [b, q] = steps[i]; return r + (q - r) * (y - a) / (b - a); } return 1.8; };
export const stair = i => ({ a: TREE.a0 + i * TREE.turn, y: TREE.y0 + i * TREE.rise, r: thick(TREE.y0 + i * TREE.rise) + .72 });

// L: { cyl, box, ramp } in the measures of the model: x to the right, z to the front, y the top
const BUILD = {
  bench(L) { L.box(0, .485, 0, .97, .31, .5); L.cyl(1.4, 2.4, -.15, .13, 2.9); L.cyl(-1.42, .44, .05, .24, .8); },
  nest(L) { L.cyl(0, .22, 0, 1.18, .6); for (let i = 0; i < 7; i++) { const a = PI * .46 + i / 6 * PI * 1.08; L.cyl(sin(a) * 1.74, .72, cos(a) * 1.74, .40, 1.2); } },
  flock() {},
  cave(L) {
    for (let i = 0; i < 13; i++) { const a = .74 + i / 12 * (TAU - 1.48); L.cyl(sin(a) * 6.95, 4.2, cos(a) * 6.95, 1.6, 5.2); }
    for (const s of [-1, 1]) L.cyl(s * 3.15, 3.6, 6.3, .95, 4.4, { lens: true });
    for (let i = 0; i < 9; i++) { const a = .2 + i / 9 * TAU; L.cyl(sin(a) * 4.7, 5.85, cos(a) * 4.7, 1.85, 1); }
    for (let i = 0; i < 6; i++) { const a = .5 + i / 6 * TAU; L.cyl(sin(a) * 2.6, 6.45, cos(a) * 2.6, 1.3, .8); }
    for (const a of [2.05, PI, 4.23]) L.cyl(sin(a) * 4.2, 1.2, cos(a) * 4.2, .72, 1.6);
  },
  wreck(L) {
    const d = WRECK.deck; L.ramp(0, -1.7, 1.9, 3.5, d(1.8), d(-5.2), 1.6); L.ramp(0, 3.5, 1.45, 1.7, d(5.2), d(1.8), 1.2); L.box(0, .95, 6.0, .75, .8, 1.6);
    for (const s of [-1, 1]) { L.ramp(s * 2.0, -2.2, .13, 4, d(1.8) + .46, d(-6.2) + .46, 2); L.ramp(s * 1.6, 3.5, .15, 1.7, d(5.2) + .5, d(1.8) + .46, 1.4); }
    L.box(0, 3.52, -5.15, 1.75, 1.15, 1.6); L.box(1.35, 2.97, -3.75, .36, .25, .9); L.box(-1.05, 3.95, -5.5, .31, .21, .5);
    L.box(0, 7.7, -1.55, 1.9, .35, 3.1, { lens: true }).gone = true; /* the sail: only for the lens, or it would hang between you and the wheel */ L.cyl(0, 9.7, -1, .22, 9.5); for (let i = 0; i < 4; i++) { const q = WRECK.yard(i); L.box(sin(q.a) * q.r, q.y, cos(q.a) * q.r - 1, .475, .475, .12); } L.cyl(0, 8.15, -1, 1.12, .3); L.box(0, 8.47, -1.45, .26, .17, .3);
    for (const [x, y, z, r] of [[2.6, .7, -1.5, .9], [2.3, .8, -4.6, 1.1], [-2, .8, -4.2, 1.0], [.9, .8, -7.0, 1.0], [1.8, .6, 6.6, .6]]) L.cyl(x, y, z, r, 1.6);
  },
  harp(L) { for (const s of [-1, 1]) { L.cyl(s * 2.6, 3, 0, .5, 3.6); L.cyl(s * 2.6, .30, .5, .42, .8); } },
  ruin(L) {
    for (const [a, b, y, h] of [[-5, -1.12, 1.74, 2.4], [-4.28, -1.12, 2.52, .8], [-3.48, -1.12, 3.3, .8], [1.12, 5, 1.74, 2.4], [1.12, 3.87, 2.52, .8], [1.12, 2.62, 3.3, .8]]) L.box((a + b) / 2, y, -3.2, (b - a) / 2, .45, h);
    L.box(0, 4.13, -3.2, 1.8, .52, .82); for (const s of [-1, 1]) L.box(s * 1.75, 3, -5, .3, 1.45, 3.6); L.box(0, 2.45, -6.45, 2.05, .3, 3); L.cyl(0, .8, -5.35, .42, 1.2);
    for (const x of [-2.7, 0, 2.7]) { L.cyl(x, .12, .6, .9, .6); L.cyl(x, 1.9, .6, .6, 1.9); }
    for (const [x, z, r, y] of [[-4.6, -1.6, .65, .6], [4.9, -1.5, .75, .7], [4, 2.6, .42, .4], [-4.2, 2.9, .36, .35], [3.6, 1.2, .42, .55], [4.6, .7, .42, .55]]) L.cyl(x, y, z, r, 1);
    return { door: L.box(0, 3.31, -3.2, 1.12, .22, 3.7, { lens: true }) };
  },
  spring(L) {
    for (let i = 0; i < 11; i++) { const a = .62 + i / 10 * (TAU - 1.24), b = -cos(a) > 0 ? cos(a) * cos(a) : 0; L.cyl(sin(a) * 2.95, .5 + .5 * b, cos(a) * 2.95, .5, 1); }
    L.cyl(0, .2, 2.75, .5, .6); L.cyl(.2, 1.5, -3.4, .95, 2); L.cyl(1.6, 1, -3.3, .7, 1.6); L.cyl(2.95, 1.34, 1.35, .28, 1.8); L.box(-2.75, .335, 1.55, .47, .23, .5);
  },
  gate(L) {
    for (const s of [-1, 1]) { L.box(s * 1.45, 4.08, 0, .32, .52, 4.6); for (const [a, b, y, h] of [[1.5, 4.2, 1.74, 2.4], [1.5, 3.7, 2.46, .74]]) L.box(s * (a + b) / 2, y, 0, (b - a) / 2, .42, h); L.cyl(s * 4.3, .85, .1, .6, 1.4); }
    L.box(0, 4.95, 0, 2.7, .7, 1.1); return { door: L.box(0, 3.5, 0, 1.13, .1, 3.9, { lens: true }) };
  },
  tree(L) {
    for (let i = 0; i < 14; i++) { const a = .76 + i / 13 * (TAU - 1.52); L.cyl(sin(a) * 2.88, 3.3, cos(a) * 2.88, .62, 4, { lens: true }); }
    L.cyl(0, 5.4, 0, 2.5, 2.2); L.cyl(0, 8, 0, 2.0, 2.6); L.cyl(0, 11, 0, 1.6, 1.5); L.cyl(0, 9.5, 0, 1.6, 1.5); L.cyl(0, .5, 0, .5, .6);
    for (let i = 0; i < TREE.steps; i++) { const q = stair(i); L.cyl(sin(q.a) * q.r, q.y, cos(q.a) * q.r, .9, .3); }
    const a = TREE.a0 + TREE.steps * TREE.turn + .12, y = TREE.y0 + TREE.steps * TREE.rise, B = L.at(sin(a) * 3.05, cos(a) * 3.05, a);
    B.box(0, y, -.08, 1.65, 1.45, .2); B.box(0, y + .3, .95, .65, .21, .3); B.box(0, y + .92, 1.42, 1.65, .06, .92); B.box(1.68, y + .92, .33, .06, 1.05, .92);
  },
  den(L) {
    const S = DEN.niche, nx = sin(S) * 6.75, nz = cos(S) * 6.75;
    for (const a of [.62, .96, 1.30, 1.65, 2.65, 2.97, 3.28, 3.60, 4.60, 4.96, 5.32, 5.66]) L.cyl(sin(a) * 6.65, 3.5, cos(a) * 6.65, 1.3, 4.5, { lens: true });
    for (let i = 0; i < 9; i++) { const a = .2 + i / 9 * TAU; L.cyl(sin(a) * 4.9, 5.0, cos(a) * 4.9, 1.8, 1); } for (let i = 0; i < 6; i++) { const a = .5 + i / 6 * TAU; L.cyl(sin(a) * 2.7, 5.9, cos(a) * 2.7, 1.5, .9); } L.cyl(0, 6.2, 0, 1.6, .9);
    for (const u of [0, .8, -.8, 1.5, -1.5]) L.cyl(nx + sin(S + u) * 2.7, 3.4, nz + cos(S + u) * 2.7, .85, 4.4, { lens: true }); L.cyl(nx, 4.0, nz, 2.2, .7); L.at(sin(S) * 7.75, cos(S) * 7.75, S).box(0, 1.2, 0, .65, .2, 1.6);
    for (const [x, top, z, w, v] of [[.55, .86, -4.25, .43, .1], [-.42, .85, -4.45, .42, -.2], [.1, 1.64, -4.35, .39, .35], [3.75, .76, .95, .38, .5]]) L.at(x, z, v).box(0, top, 0, w, w, w * 2); for (const [x, z, k] of [[1.75, -4.25, 1], [3.95, 2, .9], [-4.15, 1.4, 1.05], [-3.5, 2.55, .85]]) L.cyl(x, k, z, .43 * k, k + .3);
    const [x, z, v] = DEN.boat, door = L.at(x, z, v).box(0, .78, 0, 1.25, .48, 1); door.gone = true; return { door }; // the boat hangs in the air at first
  },
  shrine(L) {
    for (const [i, [o, n, top]] of SHRINE.rings.entries()) { const m = [14, 12, 12][i], r = (o + n) / 2; for (let j = 0; j < m; j++) { const a = (j + .5) / m * TAU; L.at(sin(a) * r, cos(a) * r, a).box(0, top, 0, tan(PI / m) * o + .02, (o - n) / 2, top + .8); } }
    L.cyl(0, SHRINE.floor, 0, 2.8, .8); L.ramp(0, 7.9, 1.62, 1.98, 0, 2.8, 1); for (const s of [-1, 1]) { L.cyl(s * 2, 4.6, 5.75, .25, 1.9); L.ramp(s * 1.98, 7.9, .17, 1.98, .3, 3.1, 1.2); }
    for (const [a, h] of [[1.25, 1.5], [2.2, .7], [4.1, 1.7], [5.05, .5]]) L.cyl(sin(a) * 5.4, 2.8 + h, cos(a) * 5.4, .3, h + .2); for (const [a, r, y] of SHRINE.bells) L.at(sin(a) * r, cos(a) * r, a).box(0, y + 1.68, 0, .6, .1, 1.7); L.cyl(0, .62, 0, 1.3, .7);
    return { door: L.cyl(0, 1.9, 0, 3.75, .85), below: L.cyl(0, 1.0, 0, 2.65, .85) }; // under the water, as long as it stands: you wade, you never drown
  },
  park(L) {
    for (const t of PARK.tables) { L.cyl(t.x, .79, t.z, t.g === 'round' ? .94 : .6, .9); for (const q of PARK.stools(t)) L.cyl(q.x, .46, q.z, .24, .6); }
    for (const [x, z, a] of PARK.benches) L.at(x, z, a).box(0, .48, 0, .92, .25, .7); for (const [x, z, k] of PARK.trees) L.cyl(x, 3 * k, z, .24 * k, 3.4 * k); for (const [x, z] of PARK.lights) L.cyl(x, 2.4, z, .16, 2.7);
  },
};
export const KINDS = Object.keys(BUILD);

export function lay(K, C, kind, { id, x, z, y = C.ground(x, z), yaw = 0, size = 1, hue = 'moss', level = 1, ...more }) {
  if (!BUILD[kind]) throw new Error('nothing to discover is called ' + kind);
  if (!id || C.discover?.some(q => q.id === id)) throw new Error('needs an id of its own: ' + kind + ' ' + id);
  const from = (X, Z, w) => { const c = cos(w), s = sin(w), O = { look: 'none', name: 'discover' }, p = (a, b) => [X + (a * c + b * s) * size, Z + (b * c - a * s) * size]; return {
    cyl(a, top, b, r, h, o) { const [q, u] = p(a, b); return K.cyl(q, y + top * size, u, r * size, { ...O, h: h * size, ...o }); },
    box(a, top, b, hx, hz, h, o) { const [q, u] = p(a, b); return K.box(q, y + top * size, u, hx * size, hz * size, { ...O, h: h * size, yaw: w, turns: true, ...o }); },
    ramp(a, b, hx, hz, y0, y1, h, o) { const [q, u] = p(a, b); return K.ramp(q, u, hx * size, hz * size, y + y0 * size, y + y1 * size, { ...O, h: h * size, yaw: w, turns: true, ...o }); },
    at(a, b, v) { const [q, u] = p(a, b); return from(q, u, w + v); },
  }; };
  const r = min(ROOM[kind], 9) * size, q = { id, kind, x, y, z, yaw, size, hue: HUES[hue] ?? hue, level, ...more, ...BUILD[kind](from(x, z, yaw)) };
  q.bare = kind === 'flock' ? [] : [{ x, z, r: (kind === 'cave' ? 7.4 : kind === 'den' ? 7.2 : kind === 'shrine' ? 6.4 : kind === 'wreck' ? 3.4 : kind === 'ruin' ? 5 : kind === 'tree' ? 4 : kind === 'spring' ? 3.2 : kind === 'park' ? 7 : r * .55) * size }]; // no tall grass through its floor (nature.js)
  if (kind === 'park') C.decor = C.decor.filter(d => !/^(bush|flowers|reeds|heath)$/.test(d.name) || (d.x - x) * (d.x - x) + (d.z - z) * (d.z - z) > 46); // no bush through a table
  (C.discover ||= []).push(q); return q;
}

// ---- where the food for the animals lies hidden, by land. What is in it: echo/rules/treasures.js (DISHES, FEASTS_AT), the same id.
//   hideFood(C, 'isles')     after K.seal(...), a third: the ground, where the land has no C.ground. Then: node tests/sky/isles.test.mjs --write; node tests/sky/lands.test.mjs --write; node tests/echo/copy.mjs
// [id, area, x, z, y]: without a y it lies on the ground. Saved games know the ids: a place may move, a number never means something else.
// The feasts of the home islands lie where the star pieces were: behind the water, on the highest rock, at the far ends.
// Those that fill again (SPRINGS: is_dish1 to 5, hn_dish1) are the easy ones: you walk there, no jump.
const HIDE = {
  isles: [
    ['is_dish1', 'grove', -80, 21, -1.43], ['is_dish2', 'ember', 85, 45, 6.6], ['is_dish3', 'falls', 42, -46, 1.4], ['is_dish4', 'crags', 60, -82, 21], ['is_dish5', 'meadow', 37, -21, 1.55],
    ['is_dish6', 'grove', -53, 38, -2.4], ['is_dish7', 'ember', 52, 39, 0.6], ['is_dish8', 'falls', -16, -94, 10.8], ['is_dish9', 'crags', 67.6, -14.4, 4.8], ['is_dish10', 'falls', -30.6, -76, 2.3],
    ['is_dish11', 'camp', -16, -6.4, 2.2], ['is_dish12', 'meadow', 14, -35, 2.7], ['is_dish13', 'crags', 30, -60, 17.2], ['is_dish14', 'moon', 105, -91, -12],
    ['is_feast1', 'grove', -82, 2, -2.4], ['is_feast2', 'ember', 86, 51, 9.6], ['is_feast3', 'falls', -7, -75, -0.98], ['is_feast4', 'crags', 82.2, -49.6, 18], ['is_feast5', 'meadow', -38, 21, 1.9],
  ],
  castle: [['cs_dish1', 'castle', 6, 2.4, 2.3], ['cs_dish2', 'castle', 12, 0.4, 3.4], ['cs_dish3', 'castle', -24.9, -15.9, 55.4], ['cs_dish4', 'castle', -8.6, -81, 78], ['cs_dish5', 'castle', -12.6, -89, 93.2], ['cs_dish6', 'castle', -18.4, 5, 4.7]],
  peak: [['pk_dish1', 'camp', 40, 6, 0.15], ['pk_dish2', 'camp', -26, -8, -8.95], ['pk_dish3', 'camp', -22, 25.5, 46.05], ['pk_dish4', 'camp', -3.4, 12.13, 58.25], ['pk_dish5', 'camp', -35, -32, -18.95]],
  haunt: [['hn_dish1', 'haunt', -17, 30], ['hn_dish2', 'haunt', 40, -8], ['hn_dish3', 'haunt', -12, -38], ['hn_dish4', 'haunt', -30, -46], ['hn_dish5', 'haunt', 55, 9], ['hn_dish6', 'haunt', -5, -17, 9.2]],
  fair: [['fa_dish1', 'fair', 62, 18], ['fa_dish2', 'fair', -60, -6]],
  bellwater: [['bw_dish1', 'camp', -16, -162], ['bw_dish2', 'camp', -174, -7, 0.21], ['bw_dish3', 'camp', 22, -255], ['bw_dish4', 'camp', 192, -166], ['bw_dish5', 'camp', -208, -131]],
  skerry: [['sk_dish1', 'camp', -142, -53], ['sk_dish2', 'camp', -108, 26], ['sk_dish3', 'camp', 232, -118], ['sk_dish4', 'camp', 176, -226]],
};
export const hideFood = (C, land, ground = C.ground) => { for (const [id, area, x, z, y] of HIDE[land]) C.finds.push({ id, area, kind: id.includes('_feast') ? 'feast' : 'dish', x, y: y ?? ground(x, z) + .05, z }); };
