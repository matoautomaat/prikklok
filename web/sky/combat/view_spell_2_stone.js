// 8 Meteorenregen: you kneel, a seal burns behind you, the ground tears open towards them and fire and stone come from BELOW.
import { clamp, mix, noise, smooth } from './spell_kit.js';
import { BONES, POSE } from './spell_pose.js';
import './view_spell_2_marks.js';
import './view_fire.js';
const { sin, cos, min, max, PI, hypot, atan2, floor } = Math, TAU = PI * 2, RED = 0x9c1206, FIRE = 0xe8420c, PALE = 0xffe2a4;

// Down on one knee, left fist into the ground, the weapon held wide behind you; then up again.
POSE[8] = (row, a, t, { smooth, mix }) => {
  const c = max(.1, a.contact), down = smooth(t / (c * .42)) * (1 - smooth((t - c * .86) / (c * .34))), hit = smooth((t - c * .3) / (c * .14)) * down;
  const to = (i, v, k = down) => row[i] = mix(row[i], v, k);
  to(1, -1.5); to(2, .1); to(3, -1.35); to(4, -.5); to(5, .75); to(6, -.42); to(7, .92); to(8, -.05); to(9, .02); to(10, .43); to(11, .08); to(12, .12); to(13, mix(.5, -1.32, hit)); to(14, 1);
};

export function stone(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), list = [], marks = []; let seal = null;
  const path = Array.from({ length: 14 }, V);
  // A flame that comes out of the ground: its round foot stays below it.
  const foot = (name, p, w, h, sx = 0, sz = 0) => { side.set(kit.right.x, 0, kit.right.z).normalize().multiplyScalar(w / 2); kit.quad(name, F0.copy(p).sub(side), F1.copy(p).add(side), F2.set(p.x + side.x + sx, p.y + h, p.z + side.z + sz), F3.set(p.x - side.x + sx, p.y + h, p.z - side.z + sz), .06, 1); };
  function event(ev, F) {
    const p = F.player;
    if (ev.stage === 'wind') { const yaw = ev.yaw; seal = { x: p.x - sin(yaw) * .75, y: p.y, z: p.z - cos(yaw) * .75, yaw, t: 0, out: 0, rank: ev.rank }; }
    if (ev.stage === 'break' && seal) seal.out = max(seal.out, .001);
    if (ev.stage === 'start') { const f = F.fields.findLast?.(q => q.kind2 === 'crack') || [...F.fields].reverse().find(q => q.kind2 === 'crack'); marks.push({ f, x0: p.x, z0: p.z, y: p.y, x: ev.at.x, z: ev.at.z, r: ev.radius, rank: ev.rank, t: 0, up: -1, seed: F.frame % 97 }); }
    if (ev.stage === 'peak') {
      const m = marks.findLast?.(m => m.up < 0) || marks.find(m => m.up < 0); if (!m) return; m.up = 0; m.x = ev.at.x; m.z = ev.at.z; m.y = ev.at.y; m.f = null; list.length = 0;
      const n = kit.low ? 5 + ev.rank * 3 : 8 + ev.rank * 6;
      for (let i = 0; i < n; i++) { // stones go up, turn over and rain back; glowing at first
        const an = i * 2.399 + m.seed, r = m.r * Math.sqrt(noise(i + m.seed)) * .85, y = kit.ground(m.x + sin(an) * r, m.z + cos(an) * r, m.y), s = mix(.13, .29 + ev.rank * .02, noise(i * 3 + 2) ** 2), v = 6.2 + noise(i * 5) * (3.2 + ev.rank * .7);
        kit.fly({ cell: 'b_rock', at: a.set(m.x + sin(an) * r, y + .1, m.z + cos(an) * r), v: b.set(sin(an) * (.6 + noise(i) * 1.3), v, cos(an) * (.6 + noise(i) * 1.3)), life: 1.25 + noise(i + 4) * .35, size: s, to: s * .8, edge: 0x3a1d14, core: 0xc98a5e, add: 0, g: 21, spin: (noise(i) - .5) * 13, floor: y + s * .4, wait: (i % ev.rank) * .035 });
      }
      const k = kit.low ? 8 : 18; for (let i = 0; i < k; i++) { const an = i / k * TAU + noise(i); kit.fly({ cell: 'dot', at: a.set(m.x + sin(an) * m.r * .5, m.y + .3, m.z + cos(an) * m.r * .5), v: b.set(sin(an) * 2.4, 5 + noise(i) * 5, cos(an) * 2.4), life: .5 + noise(i) * .5, size: .07, edge: FIRE, core: PALE, add: .8, g: 9, long: .05 }); }
      for (let i = 0; i < (kit.low ? 4 : 8); i++) { const an = i * 2.4; kit.fly({ cell: 'puff', at: a.set(m.x + sin(an) * m.r * .6, m.y + .5, m.z + cos(an) * m.r * .6), v: b.set(sin(an) * .7, .9 + noise(i) * .6, cos(an) * .7), life: .95 + noise(i) * .4, size: .8, to: 2, edge: 0x4a342c, core: 0x8c6a58, add: 0, alpha: .34, cut: .7, drag: 1.4, wait: .16 }); }
      for (const id of ev.targets) { const e = kit.byId(id); if (e) list.push({ e, t: 0 }); }
    }
  }
  function step(F, dt) {
    if (seal) {
      const s = seal, act = F.hero.action, busy = act?.skill === 8; s.t += dt; if (!busy && !marks.some(m => m.up < 0) || s.out) s.out += dt;
      const on = smooth(s.t / .45), k = 1 - smooth(s.out / .5); if (k <= 0) seal = null; else {
        const r = .8 + s.rank * .17, pulse = .88 + .12 * sin(s.t * 17), cut = mix(.95, 0, on) + (1 - k) * .8;
        kit.style(0x2a0e08, 0x2a0e08, .6 * on * k, 0).flat('glow', s.x, s.y, s.z, r * 1.25);
        kit.style(FIRE, FIRE, .55 * on * k * pulse, .55).flat('glow', s.x, s.y, s.z, r * 1.7);
        kit.style(0xd22a08, PALE, k, .4, cut).flat('b_seal', s.x, s.y, s.z, r * 1.38, s.yaw, .06);
        if (s.rank > 2) kit.style(0xb01c06, 0xffb04c, k * .6, .3, cut + .1).flat('b_web', s.x, s.y, s.z, r * 1.38 * (s.rank > 3 ? 1.6 : 1.35), .5, .055);
        const n = kit.low ? 2 : 3 + s.rank; // small tongues along the ring, stones that lift off the ground
        for (let i = 0; i < n; i++) { const an = i / n * TAU + s.yaw + .4, u = (s.t * 1.7 + noise(i)) % 1; a.set(s.x + sin(an) * r * .92, kit.ground(s.x, s.z, s.y) + .02, s.z + cos(an) * r * .92); kit.style(0xc42206, 0xffc060, on * k * .85, .4, u * .6).stand('fire' + (i % 3 + 1), a, .3 + s.rank * .035, (.35 + s.rank * .09) * (.6 + u * .6)); }
        for (let i = 0; i < s.rank * 2; i++) { const an = i * 2.4 + s.t * .5, h = on * (.3 + noise(i) * .9) + sin(s.t * 5 + i) * .04; kit.style(0x3a1d14, 0xe09a60, k * on, 0).board('b_rock', a.set(s.x + sin(an) * r * (.5 + noise(i + 5) * .6), s.y + h, s.z + cos(an) * r * (.5 + noise(i + 5) * .6)), .09 + noise(i) * .08, undefined, s.t * 2 + i); }
        kit.light(0xff5a1c, .75 * on * k * pulse, a.set(s.x, s.y + .15, s.z), .2 * on * k);
        if (busy && act.t < act.contact) { kit.palm(a, 'l'); if (a.y < s.y + .5) { const u = smooth((act.t - act.contact * .32) / .2); a.y = s.y + .07; kit.style(FIRE, PALE, .7 * u, .5).flat('b_web', a.x, a.y - .02, a.z, .3 + .3 * u); kit.style(0xff7a28, PALE, .6 * u, .6).board('glow', a, .5); } }
      }
    }
    for (let i = marks.length; i--;) {
      const m = marks[i]; m.t += dt; if (m.up >= 0) m.up += dt; if (m.up > 1.5 || m.t > 3) { marks.splice(i, 1); continue; }
      if (m.f) { m.x = m.f.x; m.z = m.f.z; m.y = m.f.y; }
      const dx = m.x - m.x0, dz = m.z - m.z0, far = hypot(dx, dz), run = clamp(m.t / .42), cool = m.up < 0 ? 0 : clamp((m.up - .1) / 1.3), seen = 1 - smooth((cool - .6) / .4), hot = m.up < 0 ? 0xf0560e : cool > .35 ? 0x7c1a0a : 0xd8380a;
      // the tears that run along the ground: one to four, side by side
      const lanes = min(3, m.rank), pts = 13;
      for (let l = 0; l < lanes; l++) {
        const reach = run * (1 - l * .07), side = (l - (lanes - 1) / 2) * .42;
        for (let j = 0; j < pts; j++) { const u = j / (pts - 1) * reach, w = sin(u * PI) * side + (noise(j * 3 + l * 7 + m.seed) - .5) * .34 * sin(min(1, u * 4) * PI / 2) * (j === pts - 1 ? 0 : 1), x = m.x0 + dx * u + dz / max(.1, far) * w, z = m.z0 + dz * u - dx / max(.1, far) * w; path[j].set(x, kit.ground(x, z, m.y) + .05, z); }
        const wide = l === lanes >> 1 ? 1.15 : .85;
        const f = 1 - cool * 1.4; if (f <= 0 || reach < .02) continue;
        for (let j = 0; j < pts; j++) { const p0 = path[max(0, j - 1)], p1 = path[min(pts - 1, j + 1)], nx = p1.z - p0.z, nz = p0.x - p1.x, q = 1 / max(.01, hypot(nx, nz)); across[j].set(nx * q, 0, nz * q); }
        const band = (name, w, u0, u1, v) => { for (let j = 1; j < pts; j++) kit.quad(name, a.copy(path[j - 1]).addScaledVector(across[j - 1], -w), b.copy(path[j - 1]).addScaledVector(across[j - 1], w), V2.copy(path[j]).addScaledVector(across[j], w), V3.copy(path[j]).addScaledVector(across[j], -w), v ? (j - 1) % 3 / 3 : 0, v ? ((j - 1) % 3 + 1) / 3 : 1, 1, 1, u0, u1); };
        kit.style(hot, hot, .6 * f, .45); band('line', wide * .62, 0, 1); kit.style(0x3a0f06, 0x3a0f06, .5 * f, 0); band('line', wide * .22, 0, 1); kit.style(hot, PALE, f, .4, .04); band('b_crack', wide * .55, 0, 1, true); kit.style(hot, PALE, f, .45); band('line', wide * .1, 0, 1);
        if (run < 1) { const e = path[pts - 1]; kit.style(FIRE, PALE, .9, .5).stand('fire' + (l % 3 + 1), e, .42, .75 + .2 * sin(m.t * 60)); if (!kit.low || l === 0) kit.fly({ cell: 'b_rock', at: e, v: b.set((noise(m.t * 90) - .5) * 2, 2.4, (noise(m.t * 70) - .5) * 2), life: .4, size: .09, edge: 0x3a1d14, core: 0xb07850, add: 0, g: 11, spin: 9 }); }
      }
      // round them: the ground tears and glows until it bursts; the edge says exactly how far it goes
      const web = smooth((m.t - .3) / .42), beat = m.up < 0 ? .75 + .25 * sin(m.t * (14 + web * 16)) : 1; if (web <= 0) continue;
      kit.style(0x3c0d05, 0x3c0d05, .5 * web * seen, 0).flat('glow', m.x, m.y, m.z, m.r * 1.3);
      kit.style(hot, 0xff8a30, .6 * web * beat * (1 - cool), .55).flat('glow', m.x, m.y, m.z, m.r * 1.35);
      kit.style(hot, cool > .4 ? 0xe06a2c : PALE, seen, cool > .4 ? .2 : .4, (1 - web) * .9 + cool * .5).flat('b_web', m.x, m.y, m.z, m.r * 1.06, m.seed, .06);
      if (m.up < 0) kit.style(0xb81c06, 0xffbc60, web * beat, .35, (1 - web) * .6).hoop('b_teeth', m.x, m.y, m.z, m.r * 1.1, m.r * .86, { times: 7 });
      if (m.up < 0 || m.up > .62) continue;
      // the burst: rows of fire, from the middle outward, each its own height and moment
      for (let ring = 0; ring <= m.rank; ring++) {
        const R = ring / max(1, m.rank) * m.r * .84, n = ring ? (kit.low ? 4 + ring : 6 + ring * 2) : 1;
        for (let j = 0; j < n; j++) {
          const id = ring * 17 + j, t = m.up - ring * .03 - noise(id) * .03, life = .42 + noise(id + 3) * .12, u = t / life; if (u <= 0 || u >= 1) continue;
          const an = j / n * TAU + ring + m.seed, x = m.x + sin(an) * R, z = m.z + cos(an) * R, near = clamp((sin(an) * kit.back.x + cos(an) * kit.back.z) * R / m.r + .15), h = (ring ? 1.9 : 3) * (1 - near * .62) * (.7 + noise(id + 8) * .6) * (1 + m.rank * .13) * (kit.reduced ? .8 : min(1, .35 + u * 4)), w = (ring ? .8 : 1.35) * (1 - near * .35) * (1 + u * .35);
          a.set(x, kit.ground(x, z, m.y) - .03, z); const name = 'fire1' + (id % 3 ? id % 3 + 1 : ''), eat = max(0, u - .2) * .95; kit.style(0xff5a14, 0xffc060, .8 * (1 - eat), .5).flat('glow', x, a.y, z, w * .95);
          kit.style(RED, FIRE, .95, .12, eat); foot(name, a, w * 1.35, h * 1.12, sin(an) * .3 * u, cos(an) * .3 * u);
          kit.style(0xf4650f, PALE, 1, .42, eat + .06); foot(name, a, w * .85, h * .9, sin(an) * .3 * u, cos(an) * .3 * u);
        }
      }
      const f = 1 - smooth(m.up / .45); kit.light(0xff6a24, 1.1 * f, a.set(m.x, m.y + .8, m.z), .25 * f);
      kit.style(0xff6a1c, PALE, .75 * f, .55).flat('glow', m.x, m.y, m.z, m.r * 1.15, 0, .09);
    }
    for (let i = list.length; i--;) { const o = list[i]; o.t += dt; if (o.t > .55) { list.splice(i, 1); continue; } const k = 1 - o.t / .55; kit.tint(o.e, 0xff5a18, .62 * k * k); }
  }
  const side = V(), F0 = V(), F1 = V(), F2 = V(), F3 = V(), V2 = V(), V3 = V(), across = Array.from({ length: 14 }, V);
  return { event, step, clear() { seal = null; marks.length = list.length = 0; } };
}
