// WOK WARS: the courses. A course is built from a seed, so the same seed gives
// the same kitchen everywhere (a ghost, a daily challenge, later other phones).
// Everything that moves is a pure function of the race time.
//
// Forward is -z. A solid's y is the height of its TOP; h is its thickness.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SAUCE_Y = -4;
const TAU = Math.PI * 2;

export function makeCourse({ seed = 1, level = 1, only = null } = {}) {
  const R = rng(seed * 7919 + level);
  const d = [0, 0.15, 0.5, 0.95][level];
  const rand = (a, b) => a + (b - a) * R();
  const pick = a => a[Math.floor(R() * a.length)];
  const C = { seed, level, solids: [], hazards: [], items: [], coins: [], clouds: [], checkpoints: [], nodes: [], sections: [], decor: [], finish: null, length: 0 };
  const c = { x: 0, y: 0, z: 0 };

  // ---------------------------------------------------------- building
  const add = o => {
    const s = { id: C.solids.length, kind: 'box', yaw: 0, h: 1, surf: 'normal', look: 'wood', ...o };
    s.cx = s.px = s.x; s.cy = s.py = s.y; s.cz = s.pz = s.z; s.cyaw = s.pyaw = s.yaw;
    C.solids.push(s);
    return s;
  };
  const box = (x, y, z, hx, hz, o = {}) => add({ kind: 'box', x, y, z, hx, hz, ...o });
  const cyl = (x, y, z, r, o = {}) => add({ kind: 'cyl', x, y, z, r, ...o });
  // from height y0 at the near end to y1 at the far end
  const ramp = (x, z, hx, hz, y0, y1, o = {}) => add({ kind: 'ramp', x, y: Math.max(y0, y1), z, hx, hz, y0, y1, ...o });
  const haz = o => { C.hazards.push({ id: C.hazards.length, ...o }); };
  // where a sensible runner goes; bots follow these
  const node = (x, y, z, o = {}) => { C.nodes.push({ x, y, z, r: 1.1, ...o }); };
  const onto = (s, o = {}) => node(s.x, s.y, s.z, { on: s.id, r: 1, ...o });
  const coin = (x, y, z) => C.coins.push({ id: C.coins.length, x, y: y + 0.9, z });
  const coins = (x, y, z0, n, step = 1.5) => { for (let i = 0; i < n; i++) coin(x, y, z0 - i * step); };
  const items = (y, z, xs) => xs.forEach(x => C.items.push({ id: C.items.length, x, y: y + 1, z, until: 0 }));

  const osc = (axis, amp, w, ph) => (t, o) => { o[axis] += amp * Math.sin(t * w + ph); };

  // a landing with a checkpoint; c is left at its far edge
  function landing(name, hz = 3.2, hx = 6) {
    const z = c.z - hz;
    box(c.x, c.y, z, hx, hz, { look: 'counter', h: 1.4, name });
    C.checkpoints.push({ x: c.x, y: c.y, z, node: C.nodes.length, name });
    node(c.x, c.y, z, { spread: hx * 0.6, r: 1.6 });
    c.z -= hz * 2;
  }

  // ---------------------------------------------------------- sections
  const S = {
    // Round chopping boards that turn under your feet.
    boards() {
      const n = 5, side = pick([1, -1]);
      for (let i = 0; i < n; i++) {
        const x = c.x + (i % 2 ? 1 : -1) * side * 2, z = c.z - 4 - i * 7.2;
        const dir = pick([1, -1]);
        const s = cyl(x, c.y, z, 3.3, { look: 'board', h: 0.7, spin: dir * (0.45 + 0.6 * d) });
        onto(s);
        if (i % 2 === 0) coin(x, c.y, z);
        // the quick way: small boards on the other side
        if (i > 0 && i < n - 1) { cyl(c.x - (i % 2 ? 1 : -1) * side * 3.8, c.y + 0.5, z, 1.25, { look: 'board', h: 0.5, spin: -dir }); coin(c.x - (i % 2 ? 1 : -1) * side * 3.8, c.y + 0.5, z); }
      }
      c.z -= 4 + (n - 1) * 7.2 + 4.4;
    },
    // Onions roll down the ramp; hide behind the pepper mills.
    onions() {
      const L = 30, up = 5.5, hx = 6;
      ramp(c.x, c.z - L / 2, hx, L / 2, c.y, c.y + up, { look: 'cloth', h: 1.2 });
      const y0 = c.y, z0 = c.z, x0 = c.x, at = u => y0 + up * Math.max(0, Math.min(1, u / L));
      const lanes = [-4.4, -1.5, 1.5, 4.4], v = 6.5 + 3 * d, P = (L + 6) / v;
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
        const u = 6 + i * 6, px = [-3, 3, 0, -3][(i + (seed % 3)) % 4];
        cyl(c.x + px, at(u) + 2.4, c.z - u, 0.75, { look: 'mill', h: 3 });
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
        const s2 = cyl(c.x + pick([-1, 1]) * rand(4.6, 5.4), c.y + 0.1, z - 1, 1.2, { look: 'dumpling', h: 1, bounce: 13 });
        if (i % 2) coin(s2.x, s2.y + 2, s2.z);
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
        if (k === 0) { node(c.x + pick([-1, 1]) * 1.85, y, z + 2.4, { spread: 0.2 }); node(C.nodes.at(-1).x, y, z - 2.2, { spread: 0.2 }); }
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
        C.clouds.push({ x: c.x + rand(-2, 2), y: y + 1.6, z: z - 1.5, r: 5 });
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
  box(0, 0, 4, 8, 8, { look: 'start', h: 1.6, name: 'start' });
  C.checkpoints.push({ x: 0, y: 0, z: 5, node: 0, name: 'start' });
  c.z = -4;
  const easy = ['boards', 'trays', 'belts', 'onions'], rest = ['river', 'wok', 'steamers', 'ladles', 'popcorn', 'ice', 'noodles', 'flour'];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  let plan;
  if (only) plan = [].concat(only);
  else {
    const e = mix(easy), r = mix(rest), n = [0, 8, 10, 12][level];
    plan = [e[0], ...mix([...e.slice(1), ...r]).slice(0, n - 1)];
  }
  plan.forEach((k, i) => {
    if (c.y > 4) slide();
    if (i > 0 || only) { c.z -= 0; landing(k); if (i % 2 === 1 || R() < 0.35) items(c.y, c.z + 2.4, [c.x - 3.5, c.x, c.x + 3.5]); }
    C.sections.push({ key: k, z: c.z, y: c.y });
    S[k]();
    c.x = Math.max(-8, Math.min(8, c.x + rand(-2.5, 2.5)));
  });

  // The end: a stair of plates up to the big gong.
  if (c.y > 4) slide();
  landing('finale');
  C.sections.push({ key: 'finale', z: c.z, y: c.y });
  items(c.y, c.z + 2.4, [c.x - 3, c.x + 3]);
  for (let i = 0; i < 6; i++) {
    const s = cyl(c.x + Math.sin(i * 1.3) * 2.6, c.y + 0.9 * (i + 1), c.z - 2.6 - i * 4.4, 2.1, { look: 'plate', h: 0.5, spin: i % 2 ? 0.5 : -0.5 });
    onto(s); coin(s.x, s.y, s.z);
  }
  c.y += 5.6; c.z -= 2.6 + 5 * 4.4 + 2.4;
  haz({ kind: 'bar', look: 'spatula', x: c.x, y: c.y + 0.42, z: c.z - 7, r0: 0.6, len: 6.4, rad: 0.26, force: 8, arms: 2, ang: t => t * (0.8 + 0.6 * d) });
  cyl(c.x, c.y + 1.2, c.z - 7, 0.7, { look: 'mill', h: 1.2 });
  box(c.x, c.y, c.z - 13, 8, 13, { look: 'finish', h: 1.6 });
  node(c.x + 4, c.y, c.z - 3, { spread: 1 }); node(c.x + 4, c.y, c.z - 11, { spread: 1 });
  C.finish = { x: c.x, y: c.y, z: c.z - 16 };
  node(c.x, c.y, c.z - 19, { spread: 4 }); node(c.x, c.y, c.z - 23, { spread: 4 });
  C.length = -C.finish.z;

  // Index by z, so a runner only looks at what is near.
  const B = 6, buckets = new Map();
  for (const s of C.solids) {
    const ext = (s.kind === 'cyl' ? s.r : s.hz) + 2.5;
    for (let b = Math.floor((s.z - ext) / B); b <= Math.floor((s.z + ext) / B); b++) (buckets.get(b) || buckets.set(b, []).get(b)).push(s);
  }
  const none = [];
  C.near = z => buckets.get(Math.floor(z / B)) || none;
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
