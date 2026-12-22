// WOK WARS: the courses. A course is built from a seed, so the same seed gives
// the same kitchen everywhere (a ghost, a daily challenge, later other phones).
// Everything that moves is a pure function of the race time.
//
// The map is one connected kitchen of six zones. The route turns through it in
// five straight runs: east, north, west, north, east. Sections are written in
// the run's own frame, where forward is -z, and turned into place by add().
// A solid's y is the height of its TOP; h is its thickness.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SAUCE_Y = -4, WORKTOP_Y = -1.1;
const TAU = Math.PI * 2;

export function makeCourse({ seed = 1, level = 1, only = null } = {}) {
  const R = rng(seed * 7919 + level);
  const d = [0, 0.15, 0.5, 0.95][level];
  const rand = (a, b) => a + (b - a) * R();
  const pick = a => a[Math.floor(R() * a.length)];
  const C = { seed, level, solids: [], hazards: [], items: [], coins: [], clouds: [], checkpoints: [], nodes: [], sections: [], zones: [], shortcut: [], finish: null, length: 0 };
  const c = { x: 0, y: 0, z: 0 };
  // the frame of the run being built: quarter turns, 0 = north (-z), 1 = east, 3 = west
  const F = { x: 0, z: 0, rot: 0, ca: 1, sa: 0 };
  const turnTo = rot => { F.rot = rot; F.ca = [1, 0, -1, 0][rot]; F.sa = [0, 1, 0, -1][rot]; };
  const wx = (x, z) => F.x + x * F.ca - z * F.sa, wz = (x, z) => F.z + x * F.sa + z * F.ca;
  let zone = 0;

  // ---------------------------------------------------------- building
  const add = o => {
    const s = { id: C.solids.length, kind: 'box', yaw: 0, h: 1, surf: 'normal', look: 'wood', zone, ...o };
    const { ca, sa, x: fx, z: fz } = F, lx = s.x, lz = s.z;
    s.x = wx(lx, lz); s.z = wz(lx, lz);
    s.yaw -= F.rot * Math.PI / 2;
    if (s.kind !== 'cyl') { s.lhx = s.hx; s.lhz = s.hz; if (F.rot % 2) { s.hx = s.lhz; s.hz = s.lhx; } }
    if (s.kind === 'ramp') { s.ux = sa; s.uz = -ca; }
    if (s.conv) s.conv = [s.conv[0] * ca - s.conv[1] * sa, s.conv[0] * sa + s.conv[1] * ca];
    if (s.move) { const mv = s.move, l = { x: 0, y: 0, z: 0 }; s.move = (t, o) => { l.x = lx; l.y = o.y; l.z = lz; mv(t, l); o.x = fx + l.x * ca - l.z * sa; o.z = fz + l.x * sa + l.z * ca; o.y = l.y; }; }
    s.cx = s.px = s.x; s.cy = s.py = s.y; s.cz = s.pz = s.z; s.cyaw = s.pyaw = s.yaw;
    C.solids.push(s);
    return s;
  };
  const box = (x, y, z, hx, hz, o = {}) => add({ kind: 'box', x, y, z, hx, hz, ...o });
  const cyl = (x, y, z, r, o = {}) => add({ kind: 'cyl', x, y, z, r, ...o });
  // from height y0 at the near end to y1 at the far end
  const ramp = (x, z, hx, hz, y0, y1, o = {}) => add({ kind: 'ramp', x, y: Math.max(y0, y1), z, hx, hz, y0, y1, ...o });
  const haz = o => {
    const { ca, sa, x: fx, z: fz, rot } = F, h = { id: C.hazards.length, zone, ...o, ca, sa };
    if (o.kind === 'ball') { h.pos = (t, q) => { o.pos(t, q); const x = q.x, z = q.z, v = q.vz; q.x = fx + x * ca - z * sa; q.z = fz + x * sa + z * ca; q.vx = -v * sa; q.vz = v * ca; q.v = v; }; }
    else { h.x = wx(o.x, o.z); h.z = wz(o.x, o.z); }
    if (o.kind === 'bar') h.ang = t => o.ang(t) + rot * Math.PI / 2;
    C.hazards.push(h);
  };
  // where a sensible runner goes; bots follow these
  const node = (x, y, z, o = {}) => { C.nodes.push({ x: wx(x, z), y, z: wz(x, z), r: 1.1, fx: F.sa, fz: -F.ca, ...o }); };
  const onto = (s, o = {}) => C.nodes.push({ x: s.x, y: s.y, z: s.z, fx: F.sa, fz: -F.ca, on: s.id, r: 1, ...o });
  const coin = (x, y, z) => C.coins.push({ id: C.coins.length, x: wx(x, z), y: y + 0.9, z: wz(x, z) });
  const coins = (x, y, z0, n, step = 1.5) => { for (let i = 0; i < n; i++) coin(x, y, z0 - i * step); };
  const items = (y, z, xs) => xs.forEach(x => C.items.push({ id: C.items.length, x: wx(x, z), y: y + 1, z: wz(x, z), until: 0 }));

  const osc = (axis, amp, w, ph) => (t, o) => { o[axis] += amp * Math.sin(t * w + ph); };

  // a landing with a checkpoint; c is left at its far edge
  function landing(name, hz = 3.2, hx = 6) {
    const z = c.z - hz;
    const s = box(c.x, c.y, z, hx, hz, { look: 'counter', h: 1.4, name });
    checkpoint(s, z);
    node(c.x, c.y, z, { spread: hx * 0.6, r: 1.6 });
    c.z -= hz * 2;
    return s;
  }
  function checkpoint(s, z) { C.checkpoints.push({ x: s.x, y: s.y, z: s.z, hx: s.hx, hz: s.hz, fx: F.sa, fz: -F.ca, node: C.nodes.length, zone, s: runS - z }); }
  let runS = 0;
  // the end of a run: a square corner, and the next run starts there
  function corner(rot) {
    if (c.y > 4) slide();
    const hz = 5.5, z = c.z - hz, s = box(c.x, c.y, z, 5.5, hz, { look: 'counter', h: 1.4, name: 'corner' });
    node(c.x, c.y, z, { r: 1.8, spread: 1 });
    const X = s.x, Z = s.z;
    runS += -z; F.x = X; F.z = Z; turnTo(rot); c.x = 0; c.z = -5.5;
    checkpoint(s, 0);
    C.checkpoints.at(-1).node = C.nodes.length - 1;
    C.nodes.at(-1).fx = F.sa; C.nodes.at(-1).fz = -F.ca;
  }

  // ---------------------------------------------------------- sections
  const S = {
    // Round chopping boards that turn under your feet.
    boards() {
      // a wide field: rows of three and two, everybody finds a way of their own
      const n = 5, W = 6.9;
      let lane = pick([-1, 1]);
      for (let i = 0; i < n; i++) {
        const z = c.z - 3.6 - i * 6.4, xs = i % 2 ? [-W / 2, W / 2] : [-W, 0, W];
        xs.forEach((dx, k) => {
          const small = level > 1 && i > 0 && R() < 0.3 && dx !== 0, r = small ? 2.2 : 3.1;
          const s = cyl(c.x + dx, c.y, z, r, { look: 'board', h: 0.7, spin: pick([1, -1]) * (0.35 + 0.6 * d) });
          if (i % 2 ? Math.sign(dx) === lane : dx === 0) onto(s);
          if (R() < 0.5) coin(c.x + dx, c.y, z);
          if (!small && i % 2 === 0 && dx !== 0) cyl(c.x + dx, c.y + 0.9, z, 0.7, { look: 'tofuround', h: 0.9, bounce: 13 });
        });
        if (i % 2) lane = -lane;
      }
      c.z -= 3.6 + (n - 1) * 6.4 + 4.2;
    },
    // Onions roll down the ramp; hide behind the pepper mills.
    onions() {
      const L = 30, up = 5.5, hx = 7.4;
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
        const z = c.z - 0.2 - len / 2 - i * (len + 1.9), v = 3 + 2.4 * d;
        box(c.x + side * 2.9, c.y, z, 2.8, len / 2, { look: 'belt', h: 0.8, conv: [0, -v] });
        box(c.x - side * 2.9, c.y, z, 2.8, len / 2, { look: 'beltback', h: 0.8, conv: [0, v * 0.9] });
        const jx = c.x + side * rand(1.8, 4);
        box(jx, c.y + 1.1, z, 0.7, 0.7, { look: 'tofu', h: 1.1 });
        node(c.x + side * 2.9 + (jx > c.x + side * 2.9 ? -1.5 : 1.5), c.y, z + 1, { spread: 0.3 });
        node(c.x + side * 2.6, c.y, z - len / 2 + 0.9, { spread: 0.8 });
        coins(c.x - side * 3, c.y, z + 2, 3);
        if (R() < 0.75) side = -side;
      }
      c.z -= 0.2 + n * len + (n - 1) * 1.9 + 1.7;
    },
    // Dumplings and tofu drifting in the sauce river.
    river() {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const z = c.z - 3 - i * 4.7, ph = rand(0, TAU), w = 0.55 + 0.45 * d, main = i % 2;
        const s = main
          ? cyl(c.x + rand(-1, 1), c.y + 0.1, z, 1.55, { look: 'dumpling', h: 1.1, bounce: 11 })
          : box(c.x, c.y, z, 1.8, 1.4, { look: 'tofuraft', h: 0.8, move: osc('x', 1.4 + d, w, ph) });
        onto(s);
        const qx = c.x + pick([-1, 1]) * rand(4.6, 5.4); if (i % 2) coin(qx, c.y + 2, z - 1);
        cyl(qx, c.y + 0.1, z - 1, 1.2, { look: 'dumpling', h: 1, bounce: 13 });
        
      }
      c.z -= 3 + (n - 1) * 4.7 + 3.2;
    },
    // A giant wok: jump the low spatula, slide under the high one.
    wok() {
      const r = 9.5, x = c.x, y = c.y, z = c.z - r - 0.3, w = 0.95 + 0.75 * d, dir = pick([1, -1]), ph = rand(0, TAU);
      cyl(x, y, z, r, { look: 'wok', h: 1 });
      cyl(x, y + 1.7, z, 1.5, { look: 'hub', h: 1.7 });
      haz({ kind: 'bar', look: 'spatula', x, y: y + 0.4, z, r0: 1.4, len: r - 0.4, rad: 0.26, force: 8, arms: level > 1 ? 2 : 1, ang: t => ph + t * w * dir });
      haz({ kind: 'bar', look: 'chopstick', x, y: y + 1.38, z, r0: 1.4, len: r - 0.4, rad: 0.2, force: 8, arms: 1, ang: t => ph + 2 - t * w * 0.7 * dir });
      const s = pick([1, -1]);
      node(x + s * 4.5, y, z + 4.5); node(x + s * 5.4, y, z); node(x + s * 3.5, y, z - 5.5);
      node(x, y, z - r + 0.9);
      for (let i = 0; i < 6; i++) coin(x + Math.cos(i / 6 * TAU) * 6.6, y, z + Math.sin(i / 6 * TAU) * 6.6);
      items(y + 1.7, z, [x]);
      c.z -= r * 2 + 1.6;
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
          o.y += up * 4.2 + (s > 0.36 && s < 0.45 ? Math.sin(s * 400) * 0.06 : 0);
        } });
        if (k === 0) { const lane = c.x + pick([-1, 1]) * 1.85; node(lane, y, z + 2.4, { spread: 0.2 }); node(lane, y, z - 2.2, { spread: 0.2 }); }
        else if (R() < 0.5) coin(c.x + k * 3.7, y, z);
      }
      c.z -= L;
    },
    // Rolling-pin bridges with swinging ladles.
    ladles() {
      const L = 28, y = c.y, z0 = c.z;
      box(c.x, y, z0 - L / 2, 1.15 - 0.3 * d, L / 2, { look: 'pin', h: 0.9 });
      box(c.x + 4.2, y + 0.6, z0 - L / 2, 0.45, L / 2 - 1.5, { look: 'chop', h: 0.4 });
      coins(c.x + 4.2, y + 0.6, z0 - 4, 12, 1.8);
      for (let i = 0; i < 4; i++) {
        const z = z0 - 5 - i * 6, w = 1.25 + 0.7 * d, ph = rand(0, TAU), Lr = 7;
        haz({ kind: 'swing', look: 'ladle', x: c.x, y: y + 7.9, z, L: Lr, r: 0.95, force: 9, ang: t => 0.95 * Math.sin(t * w + ph) });
        node(c.x, y, z + 2.4, { r: 0.8, hold: C.hazards.length - 1 }); node(c.x, y, z - 1.9, { r: 0.8 });
      }
      node(c.x, y, z0 - L + 0.6, { r: 0.8 });
      c.z -= L + 0.2;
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
      box(c.x + s1 * 2.4, y, z0 - 19.5, 1.5, 4, { look: 'ice', surf: 'ice', h: 1 });
      node(c.x + s1 * 2.4, y, z0 - 16.6); node(c.x + s1 * 2.4, y, z0 - 22.4);
      box(c.x - s1 * 1.2, y, z0 - 28.4, 3.6, 3.4, { look: 'ice', surf: 'ice', h: 1 });
      box(c.x - s1 * 2.4, y + 1.5, z0 - 28.4, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5, push: true, move: osc('x', 2.4, w * 1.1, 1) });
      box(c.x - s1 * 4.6, y + 1, z0 - 17.5, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5 }); coin(c.x - s1 * 4.6, y + 1, z0 - 17.5);
      box(c.x - s1 * 4.6, y + 1, z0 - 21.6, 1, 1, { look: 'icecube', surf: 'ice', h: 1.5 }); coin(c.x - s1 * 4.6, y + 1, z0 - 21.6);
      node(c.x + s1 * 1, y, z0 - 27); node(c.x, y, z0 - 31);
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
        { const q = c.x + rand(-2, 2); C.clouds.push({ x: wx(q, z - 1.5), y: y + 1.6, z: wz(q, z - 1.5), r: 5 }); }
      }
      c.z -= L;
    },
    // Serving trays going back and forth.
    trays() {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const z = c.z - 3.4 - i * 5.6, along = i % 3 === 2, w = 0.7 + 0.5 * d, ph = rand(0, TAU);
        const s = box(c.x, c.y, z, 2.1, 1.7, { look: 'tray', h: 0.35, move: along ? osc('y', 0.9, w * 1.2, ph) : osc('x', 2.6 + d, w, ph) });
        onto(s);
        if (i % 2) coin(c.x, c.y, z);
      }
      c.z -= 3.4 + (n - 1) * 5.6 + 3.2;
    },
  };

  // A long wet slide back down when the course has climbed high.
  function slide() {
    const L = 15 + c.y * 1.2, y1 = 0.2;
    ramp(c.x, c.z - L / 2, 4, L / 2, c.y, y1, { look: 'slide', surf: 'slide', h: 0.8 });
    coins(c.x + pick([-2, 0, 2]), y1 + 0.2, c.z - L + 7, 4);
    for (let i = 0; i < 4; i++) { const u = L * (0.25 + i * 0.18); coin(c.x + Math.sin(i * 1.4) * 2.2, c.y + (y1 - c.y) * u / L, c.z - u); }
    node(c.x, y1, c.z - L + 0.5, { spread: 2, r: 2 });
    c.z -= L; c.y = y1;
  }

  // ---------------------------------------------------------- the course
  const ZONES = ['pantry', 'conveyor', 'steamers', 'river', 'freezer', 'gate'];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const section = k => {
    if (c.y > 4) slide();
    landing(k);
    if (C.sections.length % 2 === 1 || R() < 0.35) items(c.y, c.z + 2.4, [c.x - 3.5, c.x, c.x + 3.5]);
    C.sections.push({ key: k, zone });
    S[k]();
    c.x = Math.max(-5, Math.min(5, c.x + rand(-2, 2)));
  };
  turnTo(1);
  { // the start: a wide worktop in the pantry
    const s = box(0, 0, 4, 8, 8, { look: 'start', h: 1.6, name: 'start' });
    checkpoint(s, 4); Object.assign(C.checkpoints[0], { node: 0 });
    c.z = -4;
  }
  if (only) [].concat(only).forEach(section);
  else {
    const extra = mix(['trays', 'popcorn', 'noodles']);
    mix([pick(['boards', 'flour']), 'onions', ...(level === 3 ? [pick(['trays'])] : [])]).forEach(section);
    zone = 1;
    section('belts');
    if (level > 1) section(extra[0] === 'noodles' ? extra[1] : extra[0]);
    corner(0);
    zone = 2;
    section('steamers');
    if (level === 3) section('noodles');
    corner(3);
    section('wok');
    zone = 3;
    mix(['river', 'ladles']).forEach(section);
    if (level > 1) section('boards');
    corner(0);
    zone = 4;
    section('ice');
    corner(1);
    zone = 5;
    section(level === 1 ? 'trays' : extra[2] === 'trays' ? 'popcorn' : extra[2]);
  }

  // The end: a stair of plates up to the big gong.
  if (c.y > 4) slide();
  landing('finale');
  C.sections.push({ key: 'finale', zone });
  items(c.y, c.z + 2.4, [c.x - 3, c.x + 3]);
  for (let i = 0; i < 6; i++) {
    const s = cyl(c.x + Math.sin(i * 1.3) * 2.6, c.y + 0.9 * (i + 1), c.z - 2.6 - i * 4.4, 2.1, { look: 'plate', h: 0.5, spin: i % 2 ? 0.5 : -0.5 });
    onto(s); coin(c.x + Math.sin(i * 1.3) * 2.6, s.y, c.z - 2.6 - i * 4.4);
  }
  c.y += 5.6; c.z -= 2.6 + 5 * 4.4 + 2.4;
  haz({ kind: 'bar', look: 'spatula', x: c.x, y: c.y + 0.42, z: c.z - 7, r0: 0.6, len: 6.4, rad: 0.26, force: 8, arms: 2, ang: t => t * (0.8 + 0.6 * d) });
  cyl(c.x, c.y + 1.2, c.z - 7, 0.7, { look: 'mill', h: 1.2 });
  const end = box(c.x, c.y, c.z - 13, 8, 13, { look: 'finish', h: 1.6 });
  node(c.x + 4, c.y, c.z - 3, { spread: 1 }); node(c.x + 4, c.y, c.z - 11, { spread: 1 });
  C.finish = { x: wx(c.x, c.z - 16), y: c.y, z: wz(c.x, c.z - 16), fx: F.sa, fz: -F.ca, s: runS - c.z + 16, id: end.id };
  C.length = C.finish.s;
  node(c.x, c.y, c.z - 19, { spread: 4 }); node(c.x, c.y, c.z - 23, { spread: 4 });

  // ---------------------------------------------------------- the shortcut
  // From the pantry straight across the worktop to the sauce river: tiny
  // stepping stones, for whoever dares. Falling costs you the way back.
  if (!only) {
    let best = null;
    for (const a of C.checkpoints) if (a.zone === 0) for (const b of C.checkpoints) if (b.zone === 3) {
      const l = Math.hypot(a.x - b.x, a.z - b.z); if (!best || l < best.l) best = { a, b, l };
    }
    if (best) {
      turnTo(0); F.x = F.z = 0; zone = 0;
      const { a, b } = best, ax = a.x + Math.sign(b.x - a.x) * Math.min(a.hx, Math.abs(b.x - a.x)) * 0.8, az = a.z - a.hz, bz = b.z + b.hz, bx = b.x, l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 4.5);
      for (let i = 1; i < n; i++) {
        const u = i / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, y = a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 3.2, k = i % 4;
        if (k === 2) box(x, y, z, 0.95, 0.95, { look: 'tofu', h: 1.1, zone: 0, move: osc('x', 1.3 + d, 1 + 0.4 * d, i) });
        else if (k === 0) cyl(x, y - 0.4, z, 0.95, { look: 'dumpling', h: 0.7, bounce: 11 });
        else cyl(x, y, z, 0.75, { look: 'mill', h: 3 });
        if (i % 2) coin(x, y, z);
        C.shortcut.push({ x, y, z });
      }
      C.shortcutFrom = { x: ax, y: a.y, z: az }; C.shortcutTo = { x: bx, y: b.y, z: bz };
    }
  }

  // ---------------------------------------------------------- the zones
  // Every zone is a basin in the worktop, as big as what stands in it.
  for (let k = 0; k < 6; k++) {
    let r = null;
    for (const s of C.solids) if (s.zone === k && !C.shortcut.some(q => q.x === s.x && q.z === s.z)) {
      const ex = (s.kind === 'cyl' ? s.r : s.hx) + 4.5, ez = (s.kind === 'cyl' ? s.r : s.hz) + 4.5;
      r = r ? { x0: Math.min(r.x0, s.x - ex), x1: Math.max(r.x1, s.x + ex), z0: Math.min(r.z0, s.z - ez), z1: Math.max(r.z1, s.z + ez) } : { x0: s.x - ex, x1: s.x + ex, z0: s.z - ez, z1: s.z + ez };
    }
    if (r) C.zones.push({ k, key: ZONES[k], ...r });
  }
  C.inBasin = (x, z) => C.zones.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  C.zoneAt = (x, z) => { let b = 0, bd = 1e9; for (const r of C.zones) { const l = Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1); if (l < bd) { bd = l; b = r.k; } } return b; };

  // How far along the route someone is, from the last checkpoint they touched.
  C.progress = p => {
    const a = C.checkpoints[p.cp], b = C.checkpoints[p.cp + 1], len = (b ? b.s : C.finish.s + 6) - a.s;
    return a.s + Math.max(-6, Math.min(len, (p.x - a.x) * a.fx + (p.z - a.z) * a.fz));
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
