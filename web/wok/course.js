// WOK WARS: the courses. A course is built from a seed, so the same seed gives
// the same mountain everywhere (a ghost, a daily challenge, other phones).
// Everything that moves is a pure function of the race time.
//
// The route is one straight climb: always towards -z, never down, with the
// finish on the summit. Six zones from the rice terraces to the snow and the
// temple. Between two sections there is a stair. A solid's y is the height of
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
const TAU = Math.PI * 2;

export function makeCourse({ seed = 1, level = 1, only = null } = {}) {
  const R = rng(seed * 7919 + level);
  const d = [0, 0.15, 0.5, 0.95][level];
  const rand = (a, b) => a + (b - a) * R();
  const pick = a => a[Math.floor(R() * a.length)];
  const C = { seed, level, solids: [], hazards: [], items: [], coins: [], clouds: [], checkpoints: [], nodes: [], sections: [], zones: [], finish: null, length: 0 };
  const c = { x: 0, y: 0, z: 0 };
  const SLOW = [0, 0.6, 0.74, 0.88][level]; // how fast the mountain's clock ticks: everything that moves, turns or rolls
  const UP = 0.94; // what throws you up, for the gravity in sim.js
  let zone = 0;

  // ---------------------------------------------------------- building
  const add = o => {
    const s = { id: C.solids.length, kind: 'box', yaw: 0, h: 1, surf: 'normal', look: 'wood', zone, ...o };
    if (s.kind !== 'cyl') { s.lhx = s.hx; s.lhz = s.hz; }
    if (s.kind === 'ramp') { s.ux = 0; s.uz = -1; }
    if (s.conv) s.conv = s.conv.map(v => v * SLOW);
    if (s.spin) s.spin *= SLOW;
    if (s.move) { const mv = s.move; s.move = (t, o) => mv(t * SLOW, o); }
    if (s.bounce) s.bounce *= UP;
    if (s.pop) { s.pop *= UP; s.period /= SLOW; s.phase /= SLOW; }
    s.cx = s.px = s.x; s.cy = s.py = s.y; s.cz = s.pz = s.z; s.cyaw = s.pyaw = s.yaw;
    C.solids.push(s);
    return s;
  };
  const box = (x, y, z, hx, hz, o = {}) => add({ kind: 'box', x, y, z, hx, hz, ...o });
  const cyl = (x, y, z, r, o = {}) => add({ kind: 'cyl', x, y, z, r, ...o });
  // from height y0 at the near end to y1 at the far end
  const ramp = (x, z, hx, hz, y0, y1, o = {}) => add({ kind: 'ramp', x, y: Math.max(y0, y1), z, hx, hz, y0, y1, ...o });
  const haz = o => {
    const h = { id: C.hazards.length, zone, ...o, ca: 1, sa: 0 };
    if (o.kind === 'ball') h.pos = (t, q) => { o.pos(t * SLOW, q); q.vx = 0; q.v = q.vz *= SLOW; };
    else h.ang = t => o.ang(t * SLOW);
    C.hazards.push(h);
  };
  // where a sensible runner goes; bots follow these
  const node = (x, y, z, o = {}) => { C.nodes.push({ x, y, z, r: 1.1, fx: 0, fz: -1, ...o }); };
  const onto = (s, o = {}) => C.nodes.push({ x: s.x, y: s.y, z: s.z, fx: 0, fz: -1, on: s.id, r: 1, ...o });
  const coin = (x, y, z) => C.coins.push({ id: C.coins.length, x, y: y + 0.9, z });
  const coins = (x, y, z0, n, step = 1.5) => { for (let i = 0; i < n; i++) coin(x, y, z0 - i * step); };
  const items = (y, z, xs) => xs.forEach(x => C.items.push({ id: C.items.length, x, y: y + 1, z, until: 0 }));

  const osc = (axis, amp, w, ph) => (t, o) => { o[axis] += amp * Math.sin(t * w + ph); };

  // a landing with a checkpoint; c is left at its far edge
  function landing(name, hz = 2.8, hx = 6) {
    const z = c.z - hz;
    const s = box(c.x, c.y, z, hx, hz, { look: 'counter', h: 1.4, name });
    checkpoint(s, z);
    node(c.x, c.y, z, { spread: hx * 0.6, r: 1.6 });
    c.z -= hz * 2;
    return s;
  }
  function checkpoint(s, z) { C.checkpoints.push({ x: s.x, y: s.y, z: s.z, hx: s.hx, hz: s.hz, fx: 0, fz: -1, node: C.nodes.length, zone, s: -z }); }
  // stone stairs, straight up
  function stairs(up, hx = 4.4) {
    const L = up / 0.72, x = c.x;
    ramp(x, c.z - L / 2, hx, L / 2, c.y, c.y + up, { look: 'stairs', h: 1.6 });
    const side = pick([-1, 0, 1]) * 2;
    for (let i = 0; i < 4; i++) { const u = 0.2 + i * 0.2; coin(x + side, c.y + up * u, c.z - L * u); }
    node(x, c.y, c.z - 0.6, { spread: hx * 0.6 }); node(x, c.y + up, c.z - L - 0.4, { spread: hx * 0.6, r: 1.4 });
    c.y += up; c.z -= L;
  }

  // ---------------------------------------------------------- sections
  const S = {
    // Round chopping boards that turn under your feet.
    boards() {
      // a wide field: rows of three and two, everybody finds a way of their own
      const n = 5, W = level === 1 ? 6 : 6.9, up = 0.7; // mild: no gaps side by side
      let lane = pick([-1, 1]);
      for (let i = 0; i < n; i++) {
        const z = c.z - 3.6 - i * 6.4, xs = i % 2 ? [-W / 2, W / 2] : [-W, 0, W];
        const y = c.y + i * up;
        xs.forEach(dx => {
          const small = level > 1 && i > 0 && R() < 0.3 && dx !== 0, r = small ? 2.2 : level === 1 ? 3 : 3.1;
          const s = cyl(c.x + dx, y, z, r, { look: 'board', h: 0.7, spin: pick([1, -1]) * (0.35 + 0.6 * d) });
          if (i % 2 ? Math.sign(dx) === lane : dx === 0) onto(s);
          if (R() < 0.5) coin(c.x + dx, y, z);
          if (!small && i % 2 === 0 && dx !== 0) cyl(c.x + dx, y + 0.9, z, 0.7, { look: 'tofuround', h: 0.9, bounce: 13 });
        });
        if (i % 2) lane = -lane;
      }
      c.z -= 3.6 + (n - 1) * 6.4 + 4; c.y += n * up;
    },
    // Onions roll down the ramp; hide behind the pepper mills.
    onions() {
      const L = 30, up = 9, hx = 7.4;
      ramp(c.x, c.z - L / 2, hx, L / 2, c.y, c.y + up, { look: 'cloth', h: 1.2 });
      const y0 = c.y, z0 = c.z, x0 = c.x, at = u => y0 + up * Math.max(0, Math.min(1, u / L));
      const lanes = [-5.8, -2.9, 0, 2.9, 5.8], v = 6.5 + 3 * d, P = (L + 6) / v;
      lanes.forEach((lx, i) => {
        const r = rand(1, 1.35), n = level === 3 ? 2 : 1, ph = rand(0, P);
        for (let k = 0; k < n; k++) {
          haz({ kind: 'ball', look: i % 2 ? 'onion' : 'onionred', r, force: 9, z0, z1: z0 - L,
            pos(t, o) {
              const s = (((t + ph + k * P * 1.25) % (P * (n === 2 ? 2.5 : 1.7))) + P * 4) % (P * (n === 2 ? 2.5 : 1.7));
              const u = L + 1 - s * v;
              o.x = x0 + lx; o.z = z0 - u; o.on = u > -4;
              o.y = at(u) + r - (u < 0 ? u * u * 0.4 : 0); o.vx = 0; o.vz = v; o.roll = s * v / r;
            } });
        }
      });
      for (let i = 0; i < 4; i++) {
        const u = 6 + i * 6, px = [-4.35, 1.45, 4.35, -1.45][(i + (seed % 3)) % 4];
        cyl(c.x + px, at(u) + 2.6, c.z - u, 0.75, { look: 'mill', h: 3 }); cyl(c.x - px, at(u + 3) + 2.6, c.z - u - 3, 0.75, { look: 'mill', h: 3 });
        node(c.x + px + (px > 0 ? -1.3 : 1.3), at(u - 2), c.z - u + 2, { spread: 0.4 });
        coin(c.x + px, at(u - 1.6), c.z - u + 1.6);
      }
      node(c.x, c.y + up, c.z - L + 1, { spread: 3 });
      c.y += up; c.z -= L;
    },
    // Conveyor belts, one side with you and one against you.
    belts() {
      const n = 4, len = 8.5;
      let side = pick([1, -1]);
      for (let i = 0; i < n; i++) {
        const z = c.z - 0.2 - len / 2 - i * (len + 1.9), v = 3 + 2.4 * d, y = c.y + i * 0.8;
        box(c.x + side * 2.9, y, z, 2.8, len / 2, { look: 'belt', h: 0.8, conv: [0, -v] });
        box(c.x - side * 2.9, y, z, 2.8, len / 2, { look: 'beltback', h: 0.8, conv: [0, v * 0.9] });
        const jx = c.x + side * rand(1.8, 4);
        box(jx, y + 1.1, z, 0.7, 0.7, { look: 'tofu', h: 1.1 });
        node(c.x + side * 2.9 + (jx > c.x + side * 2.9 ? -1.5 : 1.5), y, z + 1, { spread: 0.3 });
        node(c.x + side * 2.6, y, z - len / 2 + 0.9, { spread: 0.8 });
        coins(c.x - side * 3, y, z + 2, 3);
        if (R() < 0.75) side = -side;
      }
      c.z -= 0.2 + n * len + (n - 1) * 1.9 + 1.5; c.y += n * 0.8;
    },
    // Dumplings and tofu drifting in the sauce river.
    river() {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const z = c.z - 3 - i * 4.7, ph = rand(0, TAU), w = 0.55 + 0.45 * d, main = i % 2, y = c.y + i * 0.65;
        const s = main
          ? cyl(c.x + rand(-1, 1), y + 0.1, z, 1.55, { look: 'dumpling', h: 1.1, bounce: 11 })
          : box(c.x, y, z, 1.8, 1.4, { look: 'tofuraft', h: 0.8, move: osc('x', 1.4 + d, w, ph) });
        onto(s);
        const qx = c.x + pick([-1, 1]) * rand(4.6, 5.4); if (i % 2) coin(qx, y + 2, z - 1);
        cyl(qx, y + 0.1, z - 1, 1.2, { look: 'dumpling', h: 1, bounce: 13 });
      }
      c.z -= 3 + (n - 1) * 4.7 + 3; c.y += n * 0.65;
    },
    // Bamboo steamers come down.
    steamers() {
      const L = 27, hx = 5.6;
      box(c.x, c.y, c.z - L / 2, hx, L / 2, { look: 'tiles', h: 1 });
      const y = c.y, P = 3.6 - 1.1 * d;
      for (let row = 0; row < 4; row++) for (let k = -1; k <= 1; k++) {
        const ph = rand(0, P), z = c.z - 4.4 - row * 6;
        cyl(c.x + k * 3.7, y + 1.3, z, 1.65, { look: 'steamer', h: 1.3, crush: true, floor: y, move(t, o) {
          const s = (((t + ph) % P) + P) % P / P;
          // hang high, shake, drop, rest, go up
          const up = s < 0.45 ? 1 : s < 0.52 ? 1 - ((s - 0.45) / 0.07) ** 2 : s < 0.72 ? 0 : (s - 0.72) / 0.28;
          o.y += up * 5.6 + (s > 0.36 && s < 0.45 ? Math.sin(s * 400) * 0.06 : 0);
        } });
        if (k === 0) { const lane = c.x + pick([-1, 1]) * 1.85; node(lane, y, z + 2.4, { spread: 0.2 }); node(lane, y, z - 2.2, { spread: 0.2 }); }
        else if (R() < 0.5) coin(c.x + k * 3.7, y, z);
      }
      c.z -= L;
    },
    // A rolling pin up across the gorge, with swinging ladles.
    ladles() {
      const L = 28, up = 5, z0 = c.z, y0 = c.y, at = z => y0 + up * (z0 - z) / L;
      ramp(c.x, z0 - L / 2, 1.6 - 0.45 * d, L / 2, y0, y0 + up, { look: 'pin', h: 0.9 });
      ramp(c.x + 4.2, z0 - L / 2, 0.5, L / 2 - 1.5, at(z0 - 1.5) + 0.6, at(z0 - L + 1.5) + 0.6, { look: 'chop', h: 0.4 });
      for (let i = 0; i < 12; i++) coin(c.x + 4.2, at(z0 - 4 - i * 1.8) + 0.6, z0 - 4 - i * 1.8);
      for (let i = 0; i < 4; i++) {
        const z = z0 - 5 - i * 6, w = 1.25 + 0.7 * d, ph = rand(0, TAU), Lr = 7;
        haz({ kind: 'swing', look: 'ladle', x: c.x, y: at(z) + 7.9, z, L: Lr, r: 0.95, force: 9, ang: t => 0.95 * Math.sin(t * w + ph) });
        node(c.x, at(z + 2.4), z + 2.4, { r: 0.8, hold: C.hazards.length - 1 }); node(c.x, at(z - 1.9), z - 1.9, { r: 0.8 });
      }
      node(c.x, y0 + up, z0 - L + 0.6, { r: 0.8 });
      c.y += up; c.z -= L;
    },
    // Popcorn throws you up on the high shelf; the sugar cubes are the stairs.
    popcorn() {
      const y = c.y, up = 5.4, z0 = c.z;
      box(c.x, y, z0 - 5.5, 6.5, 5.5, { look: 'pan', h: 1 });
      [-3.8, 0, 3.8].forEach((dx, i) => {
        const ph = rand(0, 2);
        const s = cyl(c.x + dx, y + 0.25, z0 - 7.6, 1.35, { look: 'popcorn', h: 0.4, pop: 17.8, period: 2.3, phase: ph });
        if (i === 1) onto(s, { pad: true, r: 0.7 });
        coin(c.x + dx, y + 6, z0 - 8.5);
      });
      const side = pick([1, -1]);
      for (let i = 0; i < 4; i++) box(c.x + side * 8, y + 1.25 * (i + 1), z0 - 3 - i * 2.9, 1.2, 1.2, { look: 'sugar', h: 1.6 });
      box(c.x, y + up, z0 - 11 - 4, 7.5, 4, { look: 'shelf', h: 1.2 });
      box(c.x, y + up - 1.2, z0 - 11.6, 7, 0.4, { look: 'shelfwall', h: up - 1.2 + 1 });
      node(c.x, y + up, z0 - 13, { spread: 3, air: true });
      items(y + up, z0 - 15, [c.x - 3, c.x + 3]);
      c.y += up; c.z -= 19;
    },
    // The freezer: ice and sliding cubes.
    ice() {
      const y = c.y, z0 = c.z, w = 1 + 0.7 * d;
      box(c.x, y, z0 - 7, 5.5, 7, { look: 'ice', surf: 'ice', h: 1 });
      const s1 = pick([1, -1]);
      [3.5, 9].forEach((u, i) => { box(c.x, y + 1.5, z0 - u, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5, push: true, move: osc('x', 4, w, i * 2 + s1) }); });
      node(c.x + s1 * 3, y, z0 - 6); node(c.x + s1 * 2.4, y, z0 - 13);
      const y1 = y + 0.8, y2 = y + 1.6;
      box(c.x + s1 * 2.4, y1, z0 - 19.5, 1.7, 4, { look: 'ice', surf: 'ice', h: 1 });
      node(c.x + s1 * 2.4, y1, z0 - 16.6); node(c.x + s1 * 2.4, y1, z0 - 22.4);
      box(c.x - s1 * 1.2, y2, z0 - 28.4, 3.6, 3.4, { look: 'ice', surf: 'ice', h: 1 });
      box(c.x - s1 * 2.4, y2 + 1.5, z0 - 28.4, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5, push: true, move: osc('x', 2.4, w * 1.1, 1) });
      box(c.x - s1 * 4.6, y1 + 1, z0 - 17.5, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5 }); coin(c.x - s1 * 4.6, y1 + 1, z0 - 17.5);
      box(c.x - s1 * 4.6, y1 + 1, z0 - 21.6, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5 }); coin(c.x - s1 * 4.6, y1 + 1, z0 - 21.6);
      node(c.x + s1 * 1, y2, z0 - 27); node(c.x, y2, z0 - 31);
      c.y = y2;
      c.z -= 33;
    },
    // Climb the noodles, or bounce straight over on the big dumpling.
    noodles() {
      const y = c.y, z0 = c.z;
      box(c.x, y, z0 - 5, 6, 5, { look: 'tiles', h: 1 });
      box(c.x, y + 4, z0 - 13, 6, 3, { look: 'noodle', climb: true, h: 5 });
      node(c.x, y, z0 - 8.4, { spread: 2.5 }); node(c.x, y + 4, z0 - 11.4, { spread: 2, climb: true });
      box(c.x, y + 7.2, z0 - 21, 6, 5, { look: 'noodle', climb: true, h: 8 });
      const s = pick([1, -1]);
      cyl(c.x + s * 4, y + 0.7, z0 - 6, 1.6, { look: 'dumpling', h: 0.9, bounce: 19.5 });
      coin(c.x + s * 4, y + 6, z0 - 7); coin(c.x + s * 4, y + 8, z0 - 10); coin(c.x + s * 4, y + 8, z0 - 13);
      node(c.x, y + 4, z0 - 15.2, { spread: 1.5 }); node(c.x, y + 7.2, z0 - 17.4, { spread: 2, climb: true });
      node(c.x, y + 7.2, z0 - 25, { spread: 2 });
      c.y += 7.2; c.z -= 26;
    },
    // Rows of jars in a cloud of flour.
    flour() {
      const L = 25, y = c.y, z0 = c.z;
      box(c.x, y, z0 - L / 2, 6.4, L / 2, { look: 'floured', h: 1 });
      let gap = rand(-4, 4);
      for (let i = 0; i < 4; i++) {
        const z = z0 - 4 - i * 5.6;
        gap = gap > 0 ? rand(-4.4, -1.6) : rand(1.6, 4.4);
        for (let k = 0; k < 7; k++) {
          const x = -5.4 + k * 1.8;
          if (Math.abs(x - gap) > 1.75) cyl(c.x + x, y + 2.7, z, 0.88, { look: k % 2 ? 'jar' : 'jar2', h: 2.7 });
        }
        node(c.x + gap, y, z + 1.6, { r: 0.8 }); node(c.x + gap, y, z - 1.4, { r: 0.8 });
        coin(c.x + gap, y, z);
        C.clouds.push({ x: c.x + rand(-2, 2), y: y + 1.6, z: z - 1.5, r: 5 });
      }
      c.z -= L;
    },
    // Serving trays going back and forth.
    trays() {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const z = c.z - 3.4 - i * 5.6, along = i % 3 === 2, w = 0.7 + 0.5 * d, ph = rand(0, TAU);
        const y = c.y + i * 0.7, s = box(c.x, y, z, 2.1, 1.7, { look: 'tray', h: 0.35, move: along ? osc('y', 0.9, w * 1.2, ph) : osc('x', 2.6 + d, w, ph) });
        onto(s);
        if (i % 2) coin(c.x, y, z);
      }
      c.z -= 3.4 + (n - 1) * 5.6 + 3; c.y += n * 0.7;
    },
  };

  // ---------------------------------------------------------- the course
  const ZONES = ['pantry', 'conveyor', 'steamers', 'river', 'freezer', 'gate'];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const section = k => {
    if (C.sections.length) stairs(k === 'noodles' || k === 'popcorn' ? 5 : 8.5);
    landing(k);
    if (C.sections.length % 2 === 1 || R() < 0.35) items(c.y, c.z + 2.4, [c.x - 3.5, c.x, c.x + 3.5]);
    C.sections.push({ key: k, zone });
    S[k]();
    c.x = Math.max(-2, Math.min(2, c.x + rand(-1.2, 1.2)));
  };
  { // the start: a wide terrace at the foot
    const s = box(0, 0, 4, 8, 8, { look: 'start', h: 1.6, name: 'start' });
    checkpoint(s, 4); Object.assign(C.checkpoints[0], { node: 0 });
    c.z = -4;
  }
  if (only) [].concat(only).forEach(section);
  else {
    const extra = mix(['trays', 'popcorn', 'noodles']);
    section('boards'); section('onions');
    if (level === 3) section('flour');
    zone = 1; section('belts');
    if (level > 1) section(extra[0]);
    zone = 2; section('steamers');
    if (level === 3) section(extra[1]);
    zone = 3; mix(level === 1 ? [pick(['river', 'ladles'])] : ['river', 'ladles']).forEach(section);
    zone = 4; section('ice');
    zone = 5; section(level === 1 ? 'trays' : extra[2]);
  }

  // The end: plates, and one last long stair to the gate on the summit.
  stairs(6); landing('finale');
  C.sections.push({ key: 'finale', zone });
  items(c.y, c.z + 2.4, [c.x - 3, c.x + 3]);
  for (let i = 0; i < 4; i++) {
    const s = cyl(c.x + Math.sin(i * 1.3 + 0.6) * 2, c.y + 0.9 * (i + 1), c.z - 2.6 - i * 4.4, 2.1, { look: 'plate', h: 0.5, spin: i % 2 ? 0.5 : -0.5 });
    onto(s); coin(s.x, s.y, s.z);
  }
  c.y += 4.4; c.z -= 2.6 + 3 * 4.4 + 2.2;
  box(c.x, c.y, c.z - 2, 5.5, 2, { look: 'counter', h: 1.4 }); node(c.x, c.y, c.z - 2, { spread: 2 }); c.z -= 4;
  stairs(12, 5.5);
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
  C.movers = C.solids.filter(s => s.move || s.spin);
  return C;
}

// Put everything that moves where it is at time t.
const _o = { x: 0, y: 0, z: 0 };
export function poseCourse(C, t) {
  for (const s of C.movers) {
    s.px = s.cx; s.py = s.cy; s.pz = s.cz; s.pyaw = s.cyaw;
    if (s.move) { _o.x = s.x; _o.y = s.y; _o.z = s.z; s.move(t, _o); s.cx = _o.x; s.cy = _o.y; s.cz = _o.z; }
    if (s.spin) s.cyaw = s.yaw + s.spin * t;
  }
}
// popcorn: is this pad going off at time t?
export const popping = (s, t) => (((t + s.phase) % s.period) + s.period) % s.period < 0.22;

export const dailySeed = (dt = new Date()) => dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate();
