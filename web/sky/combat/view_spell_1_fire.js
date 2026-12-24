// 38 Vuurbloem: a lemon heart in a loose red shell that swells at the hip, flies with a thin tail and opens as a flower.
// 39 Zonnekroon: from your feet a crown of flames runs out; you stand dark in the middle. No fire stays behind.
import { noise, smooth, clamp, mix } from './spell_kit.js';
const { sin, cos, min, max, PI, random, atan2 } = Math, TAU = PI * 2, RED = 0xd8260c, ORANGE = 0xff7a12, YELLOW = 0xffd23a, LEMON = 0xfff7a8, SMOKE = 0x4a3530;
export default kit => {
  const { V } = kit, a = V(), b = V(), c = V(), d = V(), e1 = V(), q = [V(), V(), V(), V(), V()], tail = Array.from({ length: 14 }, V);
  const hot = new Map(), balls = new Map(), blooms = [], crowns = []; let charged = 0;
  // The flower: petals round a heart, in the plane of the picture; open 0 = a bud, 1 = wide.
  function flower(p, r, petals, open, turn, k, eat = 0) {
    kit.style(RED, ORANGE, .5 * k, .55).board('glow', p, r * 4.6);
    for (let ring = 1; ring >= 0; ring--) for (let i = 0; i < petals; i++) {
      const h = turn * (ring ? 1 : -1.3) + (i + ring * .5) / petals * TAU, l = r * (ring ? 1.75 + open * .75 : 1.3 + open * .35) * (.88 + .24 * noise(i + ring * 9)) * (1 + .08 * sin(kit.age * 23 + i * 2)), w = r * (ring ? 1.5 : 1.25) * (1.15 - petals * .055);
      d.copy(kit.right).multiplyScalar(sin(h)).addScaledVector(kit.up, cos(h)); c.copy(kit.right).multiplyScalar(cos(h)).addScaledVector(kit.up, -sin(h)).multiplyScalar(w / 2);
      a.copy(p).addScaledVector(d, r * .12); b.copy(p).addScaledVector(d, l);
      kit.style(ring ? RED : ORANGE, ring ? ORANGE : LEMON, .95 * k, ring ? .15 : .3, eat).quad('petal', q[0].copy(a).sub(c), q[1].copy(a).add(c), q[2].copy(b).add(c), q[3].copy(b).sub(c));
    }
    kit.style(YELLOW, LEMON, k, .45, eat).board('dot', p, r * 1.75); kit.style(LEMON, 0xffffff, k, .3, eat).board('dot', p, r * 1.05);
  }
  function lick(p, r, n, k) { for (let i = 0; i < n; i++) { const t = (kit.age * 2.6 + noise(i)) % 1, h = noise(i + Math.floor(kit.age * 2.6 + noise(i)) * 7) * TAU; b.set(p.x + sin(h) * r * (1 - t * .4), p.y - r * .5 + t * r * .5, p.z + cos(h) * r * (1 - t * .4)); kit.style(RED, YELLOW, (1 - t) * .9 * k, .3, t * .6).stand(i % 2 ? 'flame' : 'flame2', b, r * 1.05, r * (1.5 + t), 0, 0); } }
  const spray = (p, n, force, up, size, life) => { for (let i = 0; i < n; i++) { const h = random() * TAU, v = force * (.35 + random() * .8); kit.fly({ at: p, v: b.set(sin(h) * v, up * (.4 + random()), cos(h) * v), life: life * (.6 + random() * .7), size: size * (.6 + random() * .8), edge: i % 3 ? ORANGE : RED, core: LEMON, add: .35, g: 7, drag: .8, long: i % 2 ? .05 : 0, floor: p.y - .1 }); } };
  return {
    ids: [38, 39],
    event(ev, F) {
      if (ev.skill === 38) {
        if (ev.stage === 'pulse') { charged = .16; kit.palm(e1); for (let i = 0; i < 12; i++) { const h = i / 12 * TAU; kit.fly({ at: e1, v: b.copy(kit.right).multiplyScalar(sin(h) * 2.4).addScaledVector(kit.up, cos(h) * 2.4), life: .2, size: .07, edge: ORANGE, core: LEMON, add: .4, long: .06 }); } }
        if (ev.stage === 'start') { kit.palm(e1); spray(e1, kit.low ? 5 : 10, 2, 1, .06, .3); for (let i = 0; i < 3; i++) kit.fly({ cell: 'puff', at: e1, v: b.set(sin(ev.yaw) * (.6 + i * .5), .4, cos(ev.yaw) * (.6 + i * .5)), life: .3, size: .2, to: .5, edge: ORANGE, core: LEMON, alpha: .7, add: .3, cut: .6 }); }
        if (ev.stage === 'peak') { const y = kit.ground(ev.at.x, ev.at.z, ev.at.y - .5); blooms.push({ t: 0, x: ev.at.x, y: min(y, ev.at.y), z: ev.at.z, h: max(.4, ev.at.y - y), r: ev.radius, rank: ev.rank, k: ev.charge, yaw: ev.yaw || 0 }); a.set(ev.at.x, ev.at.y, ev.at.z); spray(a, (kit.low ? 14 : 30) + ev.rank * 5, 2.4 + ev.radius * 1.1, 4.4, .085, .7);
          for (let i = 0; i < 5 + ev.rank * 2; i++) { const h = random() * TAU; kit.fly({ cell: 'puff', at: c.copy(a).setY(a.y + ev.radius * .3 + .25), v: b.set(sin(h) * ev.radius * 1.3, 2.2 + random() * 1.6, cos(h) * ev.radius * 1.3), wait: .14, life: .7, size: ev.radius * .22, to: ev.radius * .5, drag: 3, edge: SMOKE, core: 0x9a6a4a, alpha: .3, add: 0, cut: .7 }); } }
      } else if (ev.stage === 'start') { crowns.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank, seed: F.frame % 97, broke: false }); if (crowns.length > 2) crowns.shift(); }
      else if (ev.stage === 'pulse') for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); spray(a, kit.low ? 6 : 12, 1.8, 3, .075, .5); hot.set(e, .34); }
    },
    step(F, dt, H) {
      const A = H.action; charged = max(0, charged - dt);
      if (A?.skill === 38 && A.thrown === undefined) {
        kit.palm(e1); const k = clamp(A.charge || 0), r = .05 + .2 * smooth(k) * (1 + (A.rank - 1) * .1), on = smooth(A.t / .12), full = k >= 1; e1.addScaledVector(kit.back, .05); e1.y += r * .5;
        flower(e1, r * (1 + 1.6 * charged), 2 + A.rank + (k > .5 ? 1 : 0), k * (.25 + A.rank * .19) + charged * 3, kit.age * (1.4 + k), on); lick(e1, r * 1.35, kit.low ? 3 : 6, on * (.4 + .6 * k));
        if (charged > 0) { const f = charged / .16; kit.style(YELLOW, 0xffffff, f, .35).board('star', e1, r * (5 + 5 * (1 - f)), undefined, 1.1); }
        kit.light(0xff9a3a, (.5 + 1.1 * k) * on, e1); kit.style(ORANGE, YELLOW, (.22 + .3 * k) * on * (.9 + .1 * sin(kit.age * 31)), .5).flat('glow', kit.p.x, kit.p.y, kit.p.z, .9 + k);
        if (random() < dt * (12 + 30 * k)) { const h = random() * TAU; kit.fly({ at: a.copy(e1).addScaledVector(kit.right, sin(h) * r * 2.6).addScaledVector(kit.up, cos(h) * r * 2.6), v: b.copy(e1).sub(a).multiplyScalar(3.5), life: .24, size: .04, edge: ORANGE, core: LEMON, add: .4, long: .05 }); } // small ones drawn in
      }
      const seen = new Set();
      for (const f of F.fields) if (f.kind2 === 'ball') {
        seen.add(f); let o = balls.get(f); if (!o) { o = { n: 0, last: V() }; balls.set(f, o); kit.palm(o.last); } const r = (.13 + .16 * (f.charge ?? 1)) * (1 + ((f.rank || 1) - 1) * .12); a.set(f.x, f.y, f.z);
        e1.copy(a); for (let i = 0; i < 14; i++) { const u = i / 13, l = min(1.5 + (f.rank || 1) * .25, e1.distanceTo(o.last)); tail[i].copy(o.last).sub(e1); if (tail[i].lengthSq() > 1e-6) tail[i].setLength(l * u); tail[i].add(e1); tail[i].x += sin(kit.age * 30 + i) * .05 * u; tail[i].y += .06 * u + cos(kit.age * 26 + i * 1.3) * .05 * u; }
        kit.style(RED, ORANGE, .85, .3, .1).ribbon('streak', tail, 14, u => r * 3 * (1 - u * .8)); kit.style(ORANGE, LEMON, .95, .4).ribbon('streak', tail, 14, u => r * 1.6 * (1 - u * .85));
        flower(e1, r, 2 + (f.rank || 1), .25, kit.age * 9, 1); const g = kit.ground(f.x, f.z, f.y - 1); kit.style(ORANGE, YELLOW, .5, .5).flat('glow', f.x, g, f.z, 1.1 + r);
        if (random() < dt * 60) kit.fly({ at: tail[4 + Math.floor(random() * 8)], v: b.set(random() - .5, .4, random() - .5), life: .5, size: .055, edge: ORANGE, core: LEMON, add: .35, g: 1.5 });
      }
      for (const f of balls.keys()) if (!seen.has(f)) balls.delete(f);
      for (let i = blooms.length - 1; i >= 0; i--) { // six bright ticks, then it breaks up
        const o = blooms[i]; o.t += dt; const u = o.t / .52; if (u >= 1) { blooms.splice(i, 1); continue; }
        const open = 1 - (1 - min(1, o.t / .13)) ** 3, eat = smooth((o.t - .09) / .36), n = 3 + o.rank * 2, R = o.r * (.8 + .2 * o.k), high = max(.35, R * .3);
        e1.set(o.x, o.y + high, o.z).addScaledVector(kit.back, .15); if (o.t < .12) { const f = 1 - o.t / .12; kit.style(YELLOW, 0xffffff, 1, .3).board('star', e1, R * (1.3 + o.t * 9), undefined, o.yaw); kit.style(ORANGE, LEMON, f * .6, .45).board('glow', a.copy(e1).setY(o.y + R * 1.1), R * 2.1); }
        kit.style(ORANGE, YELLOW, .85 * (1 - u), .4).flat('glow', o.x, o.y, o.z, R * 1.7);
        // a flower of fire that opens towards you: its upper petals stand, its lower ones lie down on the ground
        const petal = (name, h, r0, r1, w, up) => { const s = sin(h), q0 = cos(h); d.copy(kit.right).multiplyScalar(s); c.copy(kit.right).multiplyScalar(q0); if (q0 > 0) { d.y += q0 * up; c.y -= s; } else { d.addScaledVector(b.set(kit.back.x, 0, kit.back.z).normalize(), -q0 * .9); d.y -= -q0 * high / R * .8; c.addScaledVector(b, s); } c.multiplyScalar(w / 2);
          a.copy(e1).addScaledVector(d, r0); b.copy(e1).addScaledVector(d, r1); if (q0 <= 0) { a.y = max(a.y, o.y + .07); b.y = max(o.y + .07, b.y); } kit.quad(name, q[0].copy(a).sub(c), q[1].copy(a).add(c), q[2].copy(b).add(c), q[3].copy(b).sub(c)); };
        const rows = o.rank > 2 ? 3 : 2, wide = 2.9 / n; for (let ring = rows - 1; ring >= 0; ring--) for (let j = 0; j < n; j++) { const h = (j + ring * .5) / n * TAU + o.yaw * .3 + (1 - open) * .8 * (ring % 2 ? 1 : -1), l = R * open * (.5 + .22 * ring) * (.82 + .36 * noise(j + ring * 9)) * (1 + .3 * u); kit.style([ORANGE, RED, RED][ring], [LEMON, YELLOW, YELLOW][ring], 1, [.3, .15, .1][ring], clamp(eat * 1.1 - ring * .06 + .12 * noise(j * 3 + ring))); petal(ring ? ['flame', 'flame2', 'flame3'][j % 3] : 'petal', h, R * .02, l, l * wide * (ring ? 1.7 : 1.1), .95); }
        for (let j = 0, m = kit.low ? 6 : 12; j < m; j++) { const h = (j + .5 * noise(j)) / m * TAU, r = R * (.45 + .5 * noise(j + 11)) * open; b.set(o.x + sin(h) * r, kit.ground(o.x + sin(h) * r, o.z + cos(h) * r, o.y) - .04, o.z + cos(h) * r); kit.style(RED, YELLOW, 1, .12, clamp(eat * 1.15 - .2 * noise(j))).stand(['flame', 'flame2', 'flame3'][j % 3], b, R * .17 + .16, (R * .34 + .4) * (.7 + .7 * noise(j + 5)) * open * (1 - u * .4), sin(h) * .15, cos(h) * .15); }
        kit.style(YELLOW, LEMON, 1 - eat, .3, eat).board('dot', e1, min(R * (.5 + .35 * open), high * 2.2)); kit.style(LEMON, 0xffffff, 1 - eat, .3, eat).board('dot', e1, min(R * .34 * open, high * 1.4));
        kit.light(0xff9a3a, .9 * (1 - u), e1);
      }
      crown(F, dt);
      for (const [e, t] of hot) { kit.tint(e, 0xff7a1c, .5 * t / .34); if (t - dt <= 0) hot.delete(e); else hot.set(e, t - dt); }
    },
    clear() { balls.clear(); blooms.length = crowns.length = 0; hot.clear(); charged = 0; },
  };
  function crown(F, dt) {
    for (let i = crowns.length - 1; i >= 0; i--) {
      const o = crowns[i]; o.t += dt; const run = 8 / 60, u = min(1, o.t / run), r = o.r * (1 - (1 - u) ** 1.6) + .25, off = smooth((o.t - run) / .46); if (off >= 1) { crowns.splice(i, 1); continue; }
      if (!o.broke && u >= 1) { o.broke = true; for (let j = 0, m = kit.low ? 26 : 60; j < m; j++) { const h = random() * TAU; a.set(o.x + sin(h) * o.r, 0, o.z + cos(h) * o.r); a.y = kit.ground(a.x, a.z, o.y) + .15 + random() * .5; kit.fly({ at: a, v: b.set(sin(h) * (1 + random()), 1.2 + random() * 1.8, cos(h) * (1 + random())), life: .45 + random() * .5, size: .05 + random() * .06, edge: ORANGE, core: LEMON, add: .35, g: 4, drag: 1.5 }); } }
      // the floor inside lights up, brightest just behind the edge; you are dark against it
      kit.style(ORANGE, YELLOW, .62 * (1 - off) * (1 - .35 * u), .45).flat('glow', o.x, o.y, o.z, r * 1.18);
      kit.style(RED, YELLOW, .95, .3, off).hoop('wave', o.x, o.y, o.z, max(.05, r - .75 - o.rank * .12), r + .22, { h0: .05, h1: .1, times: max(3, Math.round(r * 1.1)), from: o.seed, fine: kit.low ? .6 : 1 });
      const rows = o.rank > 2 ? 3 : 2, n = Math.round(r * (kit.low ? 5 : 8.5)) + 7;
      for (let row = 0; row < rows; row++) for (let j = 0; j < n; j++) {
        const s = noise(j * 3.7 + row * 17 + o.seed), h = (j + row * .5 + (s - .5) * .5) / n * TAU, back = row * .34, q0 = r - back, flick = .82 + .22 * sin(kit.age * (17 + s * 9) + j * 2.2), point = j % 5 === 0 ? 1.55 : 1; // uneven: ankle to knee, now and then a long one
        const tall = (.42 + .46 * s) * point * flick * (1 + (o.rank - 1) * .17) * (row ? .72 : 1) * (.55 + .45 * u) * (1 - off * .35); a.set(o.x + sin(h) * q0, 0, o.z + cos(h) * q0); a.y = kit.ground(a.x, a.z, o.y) - .03;
        const lean = .22 * (1 - u * .6); kit.style(row ? ORANGE : RED, row ? LEMON : YELLOW, 1, row ? .3 : .15, clamp(off * 1.2 - s * .25)).stand(['flame', 'flame2', 'flame3'][(j + row) % 3], a, .5 + .3 * s, tall * 1.25, sin(h) * lean, cos(h) * lean);
      }
      a.set(kit.p.x + sin(kit.age * 9) * .3, kit.p.y - .1, kit.p.z + cos(kit.age * 9) * .3); kit.light(0xff8a2a, 1.5 * (1 - off), a, .62 * (1 - off));
    }
  }
};

