// 38 Fireball: it grows in the palm, flies with a torn tail and bursts. 39 Ring of fire: from your feet a wall of flames runs out;
// you stand dark in the middle. The flames themselves: view_fire.js. No fire stays behind.
import { noise, smooth, clamp } from './spell_kit.js';
import { createFire, HEAT, TONGUES } from './view_fire.js';
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, ORANGE = HEAT.orange, YELLOW = HEAT.yellow, RED = HEAT.red, LEMON = HEAT.white;
export default kit => {
  const { V } = kit, fire = createFire(kit), a = V(), b = V(), c = V(), e1 = V(), wind = V();
  const hot = new Map(), balls = new Map(), blooms = [], crowns = []; let charged = 0;
  return {
    ids: [38, 39],
    event(ev, F) {
      if (ev.skill === 38) {
        if (ev.stage === 'pulse') charged = .16;
        if (ev.stage === 'start') { kit.palm(e1); fire.embers(e1, kit.low ? 5 : 10, 2.4, 1.4); }
        if (ev.stage === 'peak') { const y = kit.ground(ev.at.x, ev.at.z, ev.at.y - .5); blooms.push({ t: 0, x: ev.at.x, y: min(y, ev.at.y), z: ev.at.z, r: ev.radius, rank: ev.rank, yaw: ev.yaw || 0 }); a.set(ev.at.x, ev.at.y, ev.at.z); fire.embers(a, (kit.low ? 14 : 30) + ev.rank * 5, 2.4 + ev.radius * 1.4, 5); fire.smoke(a, kit.low ? 4 : 7, ev.radius * .8); }
      } else if (ev.stage === 'start') { crowns.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank, seed: F.frame % 97, broke: false }); if (crowns.length > 2) crowns.shift(); }
      else if (ev.stage === 'pulse') for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); fire.embers(a, kit.low ? 5 : 10, 1.8, 3); hot.set(e, .34); }
    },
    step(F, dt, H) {
      const A = H.action; charged = max(0, charged - dt);
      if (A?.skill === 38 && A.thrown === undefined) {
        kit.palm(e1); const k = clamp(A.charge || 0), r = .06 + .17 * smooth(k), on = smooth(A.t / .08); e1.y += r * .6;
        fire.ball(e1, r * (1 + charged * 2), on); kit.light(ORANGE, (.6 + 1.1 * k) * on, e1); kit.style(ORANGE, YELLOW, (.2 + .3 * k) * on, .6).flat('glow', kit.p.x, kit.p.y, kit.p.z, .9 + k);
      }
      const seen = new Set();
      for (const f of F.fields) if (f.kind2 === 'ball') {
        seen.add(f); let o = balls.get(f); if (!o) { o = { last: V() }; balls.set(f, o); kit.palm(o.last); } const r = .24 * (1 + ((f.rank || 1) - 1) * .14); a.set(f.x, f.y, f.z);
        wind.copy(o.last).sub(a); const far = wind.length(); if (far > .01) wind.multiplyScalar(1 / far); const tail = min(1.7, far);
        for (let i = 0, n = kit.low ? 6 : 11; i < n; i++) { const u = (kit.age * 3.2 + i / n) % 1; b.copy(a).addScaledVector(wind, u * tail); b.x += sin(i * 9 + kit.age * 11) * .1 * u; b.y += cos(i * 7 + kit.age * 9) * .1 * u; fire.tongue(i, b, r * (1.7 - u * .8), .1 + u * .75, 1, wind); }
        fire.ball(a, r, 1, wind); const g = kit.ground(f.x, f.z, f.y - 1); kit.style(ORANGE, YELLOW, .5, .6).flat('glow', f.x, g, f.z, 1.3 + r); if (random() < dt * 45) fire.embers(b, 1, .5, .6);
      }
      for (const f of balls.keys()) if (!seen.has(f)) balls.delete(f);
      for (let i = blooms.length - 1; i >= 0; i--) { // a flash, a rolling ball of flames, then it is eaten from the inside
        const o = blooms[i]; o.t += dt; const u = o.t / .62; if (u >= 1) { blooms.splice(i, 1); continue; }
        const open = 1 - (1 - min(1, o.t / .16)) ** 3, R = o.r * open, n = (kit.low ? 12 : 22) + o.rank * 3; e1.set(o.x, o.y + .25, o.z);
        kit.style(ORANGE, YELLOW, .85 * (1 - u), .6).flat('glow', o.x, o.y, o.z, o.r * 1.8);
        for (let j = 0; j < n; j++) { const h = j * 2.399 + o.yaw, d = R * Math.sqrt((j + .5) / n) * .92, own = clamp(u * 1.15 + (noise(j) - .5) * .3 - .05, 0, .98), x = o.x + sin(h) * d, z = o.z + cos(h) * d; a.set(x, kit.ground(x, z, o.y) - .05 + o.r * .3 * u * noise(j + 5), z); b.set(sin(h) * .3, 0, cos(h) * .3); fire.tongue(j, a, (.42 + o.r * .3) * (1.15 - .5 * d / max(.1, o.r)) * (.5 + .5 * open), own, 1, b); }
        if (o.t < .1) { const f = 1 - o.t / .1; kit.style(YELLOW, 0xffffff, f, .8).board('dot', e1, o.r * 1.6); kit.style(ORANGE, LEMON, f * .7, .8).board('glow', e1, o.r * 3.4); }
        kit.light(ORANGE, 1 * (1 - u), e1);
      }
      crown(F, dt);
      for (const [e, t] of hot) { kit.tint(e, 0xff7a1c, .5 * t / .34); if (t - dt <= 0) hot.delete(e); else hot.set(e, t - dt); }
    },
    clear() { balls.clear(); blooms.length = crowns.length = 0; hot.clear(); charged = 0; },
  };
  function crown(F, dt) {
    for (let i = crowns.length - 1; i >= 0; i--) {
      const o = crowns[i]; o.t += dt; const run = 9 / 60, u = min(1, o.t / run), r = o.r * (1 - (1 - u) ** 1.6) + .25, off = clamp((o.t - run) / .5); if (off >= 1) { crowns.splice(i, 1); continue; }
      if (!o.broke && u >= 1) { o.broke = true; for (let j = 0, m = kit.low ? 5 : 9; j < m; j++) { const h = j / m * TAU; a.set(o.x + sin(h) * o.r, o.y + .3, o.z + cos(h) * o.r); fire.embers(a, 4, 1.4, 2.6, .3); fire.smoke(a, 1, .7, 1.1); } }
      kit.style(ORANGE, YELLOW, .62 * (1 - off) * (1 - .35 * u), .6).flat('glow', o.x, o.y, o.z, r * 1.2); // the floor inside lights up; you are dark against it
      const n = Math.round(r * (kit.low ? 6.5 : 10)) + 8;
      for (let row = 0; row < 2; row++) for (let j = 0; j < n; j++) {
        const s = noise(j * 3.7 + row * 17 + o.seed), h = (j + row * .5 + (s - .5) * .7) / n * TAU, d = r - row * .38 - s * .2; a.set(o.x + sin(h) * d, 0, o.z + cos(h) * d); a.y = kit.ground(a.x, a.z, o.y) - .05 + off * .5 * s; b.set(sin(h) * .35, 0, cos(h) * .35);
        const beat = (kit.age * (2.2 + s) + s) % 1; fire.tongue(j + row * 5, a, (.48 + .34 * s) * (row ? .8 : 1) * (.7 + .3 * u) * (1 + (o.rank - 1) * .12), clamp(.08 + beat * .4 * (1 - off) + off * (.75 + s * .3), 0, .98), 1, b);
      }
      a.set(kit.p.x + sin(kit.age * 9) * .3, kit.p.y - .1, kit.p.z + cos(kit.age * 9) * .3); kit.light(0xff8a2a, 1.5 * (1 - off), a, .62 * (1 - off));
    }
  }
};
