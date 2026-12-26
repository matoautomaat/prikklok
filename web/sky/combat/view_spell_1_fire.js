// 38 Fire Blossom: it grows in the palm, flies with a torn tail and opens as a flower of flames. 39 Sun Crown: from your feet a crown of
// tall flames runs out over a drawn sun; you stand free in the middle. How a spell opens: spell_burst.js. The shapes: view_look.js. The ball: view_fire.js.
import { noise, smooth, clamp } from './spell_kit.js';
import { createFire, HEAT } from './view_fire.js';
import { createBurst } from './spell_burst.js';
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, ORANGE = HEAT.orange, YELLOW = HEAT.yellow;

// A flower of fire on the ground: outer petals that lean out and lie down, inner ones that stand. `art` is the look kit, right: the way the lens calls right.
export function petals(art, at, r, el, { low = false, h = 1, ground = (x, z, y) => y, right, inner = true } = {}) {
  const ring = (n, far, w, tall, lean, life, wait) => { for (let i = 0; i < n; i++) {
    const g = (i + random() * .35) / n * TAU, x = sin(g), z = cos(g), s = .8 + random() * .4, px = at.x + x * far, pz = at.z + z * far, side = x * right.x + z * right.z;
    art.throw('flame', { x: px, y: ground(px, pz, at.y) + tall * s * .82, z: pz }, { x: x * r * 1.5, y: .5 * tall, z: z * r * 1.5 }, el, w * s, tall * s, life * (.85 + random() * .3), { turn: -lean * side, drag: 4.5, grow: .35, wait });
  } };
  ring((low ? 8 : 12) + (inner ? 0 : 7), r * (inner ? .5 : .66), r * (inner ? .3 : .115), .62 * h, .75, .5, .02); if (inner) ring(low ? 5 : 8, r * .2, r * .3, 1.02 * h, .3, .42, 0);
}
export default kit => {
  const { V } = kit, fire = createFire(kit), show = createBurst(kit), a = V(), b = V(), e1 = V(), wind = V(), balls = new Map(), crowns = []; let charged = 0;
  return {
    ids: [38, 39],
    event(ev, F) {
      const art = kit.art, el = show.el(ev.skill);
      if (ev.skill === 38) {
        if (ev.stage === 'pulse') charged = .16;
        if (ev.stage === 'start') { kit.palm(e1); fire.embers(e1, kit.low ? 5 : 10, 2.4, 1.4); art?.release(e1, a.set(sin(ev.yaw || 0), .1, cos(ev.yaw || 0)), el, .8); }
        if (ev.stage === 'peak') {
          a.set(ev.at.x, min(kit.ground(ev.at.x, ev.at.z, ev.at.y - .5), ev.at.y), ev.at.z); const big = 1 + (ev.rank - 1) * .08; show.open(38, a, ev.radius * 1.15, { h: 2.1 * big, bits: 8 });
          if (art) petals(art, a, ev.radius, el, { low: kit.low, h: big, ground: kit.ground, right: kit.right }); a.y = ev.at.y; fire.embers(a, (kit.low ? 10 : 24) + ev.rank * 3, 2.4 + ev.radius * 1.4, 5); fire.smoke(a, kit.low ? 3 : 6, ev.radius * .7);
          for (const e of F.enemies) if (e.hp > 0 && Math.hypot(e.x - ev.at.x, e.z - ev.at.z) < ev.radius + .3) show.mark(38, e, .9);
        }
      } else if (ev.stage === 'start') { show.open(39, ev.at, ev.reach, { h: 0, bits: 0, life: 1.7, mark: null }); crowns.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank || 1, el, seed: F.frame % 97, broke: false }); if (crowns.length > 2) crowns.shift(); }
      else if (ev.stage === 'pulse') for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); art?.burst(el, a, { n: 6, r: .3, size: 1.2 }); show.mark(39, e, 1); }
    },
    step(F, dt, H) {
      const A = H.action, art = kit.art; charged = max(0, charged - dt); kit.as(38);
      if (A?.skill === 38 && A.thrown === undefined) {
        kit.palm(e1); const k = clamp(A.charge || 0), r = .06 + .17 * smooth(k), on = smooth(A.t / .08); e1.y += r * .6; art?.gather(e1, show.el(38), .35 + .65 * k);
        fire.ball(e1, r * (1 + charged * 2), on); kit.light(ORANGE, (.6 + 1.1 * k) * on, e1); kit.style(ORANGE, YELLOW, (.2 + .3 * k) * on, .6).flat('glow', kit.p.x, kit.p.y, kit.p.z, .9 + k);
      }
      const seen = new Set();
      for (const f of F.fields) if (f.kind2 === 'ball') {
        seen.add(f); let o = balls.get(f); if (!o) { o = { last: V() }; balls.set(f, o); kit.palm(o.last); } const r = .24 * (1 + ((f.rank || 1) - 1) * .14); a.set(f.x, f.y, f.z);
        wind.copy(o.last).sub(a); const far = wind.length(); if (far > .01) wind.multiplyScalar(1 / far); const tail = min(1.7, far);
        for (let i = 0, n = kit.low ? 6 : 11; i < n; i++) { const u = (kit.age * 3.2 + i / n) % 1; b.copy(a).addScaledVector(wind, u * tail); b.x += sin(i * 9 + kit.age * 11) * .1 * u; b.y += cos(i * 7 + kit.age * 9) * .1 * u; fire.tongue(i, b, r * (1.7 - u * .8), .1 + u * .75, 1, wind); }
        if (art && tail > .1) for (let i = 0; i < 3; i++) { const g = kit.age * 21 + i * 2.1; b.copy(a).addScaledVector(wind, tail).addScaledVector(kit.right, cos(g) * r * .7).addScaledVector(kit.up, sin(g) * r * .7); art.put('streak', b, { el: show.el(38), w: tail, h: r * .32, a: .9, along: e1.copy(wind).negate(), seed: i }); }
        fire.ball(a, r, 1, wind); const g = kit.ground(f.x, f.z, f.y - 1); kit.style(ORANGE, YELLOW, .5, .6).flat('glow', f.x, g, f.z, 1.3 + r); if (random() < dt * 45) fire.embers(b, 1, .5, .6);
      }
      for (const f of balls.keys()) if (!seen.has(f)) balls.delete(f);
      show.step(dt); kit.as(39); crown(dt);
    },
    clear() { balls.clear(); crowns.length = 0; charged = 0; show.clear(); },
  };
  // The crown: high points with low ones between them, all round, running out from your feet; at the edge they stand for a breath and burn away from below.
  function crown(dt) {
    const art = kit.art;
    for (let i = crowns.length - 1; i >= 0; i--) {
      const o = crowns[i], run = 9 / 60; o.t += dt; const u = min(1, o.t / run), r = o.r * (1 - (1 - u) ** 1.7) + .2, off = clamp((o.t - run - .06) / .42); if (off >= 1 || !art) { crowns.splice(i, 1); continue; }
      const n = kit.low ? 44 : 64, points = 11, big = 1 + (o.rank - 1) * .1; a.set(o.x, o.y, o.z);
      if (!o.broke && u >= 1) { o.broke = true; for (let j = 0, m = kit.low ? 6 : 10; j < m; j++) { const h = j / m * TAU; b.set(o.x + sin(h) * o.r, o.y + .4, o.z + cos(h) * o.r); fire.embers(b, 3, 1.4, 2.6, .3); if (j % 2) fire.smoke(b, 1, .6, 1.1); } }
      kit.style(ORANGE, YELLOW, .5 * (1 - off), .6).flat('glow', o.x, o.y, o.z, r * 1.15);
      for (let j = 0; j < 14; j++) { const h = (j + .5) / 14 * TAU, x = o.x + sin(h) * r, z = o.z + cos(h) * r, t = .34 * big * (1 - off); art.put('sheet', b.set(x, kit.ground(x, z, o.y) + t, z), { el: o.el, w: r * .27, h: t, stand: -h, u: .1 + .6 * off, a: .75, seed: j }); } // the glow that closes the wall
      for (let j = 0; j < n; j++) { // every tongue is born low, licks up and is eaten; where a point of the crown is they grow twice as high
        const s = noise(j * 3.7 + o.seed), h = (j + (s - .5) * .8) / n * TAU, point = Math.abs(cos(h * points / 2)) ** 5, live = kit.age * (2.3 + s * 1.3) + s * 7, q = live % 1, d = r - .2 * noise(j + 31), x = o.x + sin(h) * d, z = o.z + cos(h) * d;
        const t = (.3 + .52 * point) * (.75 + .5 * noise(j + 11)) * (.5 + .5 * u) * (.7 + .45 * q) * big * (1 - .38 * clamp(sin(h) * kit.back.x + cos(h) * kit.back.z)); /* lower on your side of the lens */ if (off > .2 + .8 * s) continue;
        b.set(x, kit.ground(x, z, o.y) + t * (.8 + .5 * q), z); art.put('flame', b, { el: o.el, w: (.2 + .1 * s) * big, h: t, turn: (s - .5) * .3 - .1 * (sin(h) * kit.right.x + cos(h) * kit.right.z), u: clamp(.04 + q * .62 + off * .5, 0, .98), seed: j * 1.7 + Math.floor(live) * 3.1 });
      }
      a.set(kit.p.x + sin(kit.age * 9) * .3, kit.p.y - .1, kit.p.z + cos(kit.age * 9) * .3); kit.light(0xff8a2a, 1.5 * (1 - off), a, .62 * (1 - off));
    }
  }
};
