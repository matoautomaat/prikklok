// 40 Bear heart: you stay who you are; a great bear of light rises behind you and strikes with every blow of yours: left claw, right claw, both.
// The bear itself: spirit_bear.js. Here: how it begins and ends, three cuts in the air, torn earth, warm light on you.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createSpirit } from './spirit_bear.js';
const { sin, cos, PI, min, max, hypot } = Math, TAU = PI * 2, EMBER = 0xb8500c, GOLD = 0xffb63c, PALE = 0xfff3c8, EARTH = 0x2c1608;
export const ROAR = .75, TORN = 1.7; // seconds: the roar at the start; how long torn earth stays

export default { ids: [40], make(kit) {
  const { V, style } = kit, a = V(), b = V(), c = V(), d = V(), line = Array.from({ length: 12 }, V); let bear = null, roar = 0, ring = 9, gone = 9, done = null, cuts = [], torn = [], was = false; const shown = { x: 0, y: 0, z: 0, tall: 1, broad: 1 };
  const flatQuad = (cell, x, y, z, yaw, wide, long) => { const s = sin(yaw), k = cos(yaw), at = (u, v, out) => { const X = x + u * k + v * s, Z = z - u * s + v * k; return out.set(X, kit.ground(X, Z, y) + .055, Z); }; kit.quad(cell, at(-wide, -long, a), at(wide, -long, b), at(wide, long, c), at(-wide, long, d)); };
  function strike(F, act) { // three cuts along the way of the paw, and the earth under them
    const p = kit.p, yaw = act.yaw ?? p.yaw ?? 0, e = F.target, far = e ? clamp(hypot(e.x - p.x, e.z - p.z) - .1, 1.3, 2.5) : 1.8, third = act.combo >= 3;
    for (const s of third ? [1, -1] : [act.combo % 2 ? 1 : -1]) { cuts.push({ t: 0, x: p.x, y: p.y, z: p.z, yaw, s, r: far, third }); torn.push({ t: 0, x: p.x + sin(yaw) * (far + .25) + cos(yaw) * s * .25, y: p.y, z: p.z + cos(yaw) * (far + .25) - sin(yaw) * s * .25, yaw: yaw - s * .55, k: third ? 1.25 : 1 }); }
    while (torn.length > 6) torn.shift(); const x = p.x + sin(yaw) * far, z = p.z + cos(yaw) * far;
    for (let i = 0; i < (kit.reduced ? 2 : kit.low ? 5 : 9); i++) { const h = yaw + (noise(i + kit.age) - .5) * 2.6; kit.fly({ cell: i % 2 ? 'b_rock' : 'puff', at: a.set(x, kit.ground(x, z, p.y) + .08, z), v: b.set(sin(h) * 1.8, 1.4 + noise(i) * 1.4, cos(h) * 1.8), life: .5, size: i % 2 ? .07 : .2, to: i % 2 ? .05 : .5, edge: 0x5a3c22, core: 0xc8a070, add: .05, alpha: i % 2 ? 1 : .5, g: i % 2 ? 9 : 1, drag: 1.5, spin: 6, cut: .4 }); }
  }
  return {
    event(ev) {
      if (ev.skill !== 40) return;
      if (ev.stage === 'start') { roar = ROAR; ring = 0; const p = kit.p; for (let i = 0; i < (kit.reduced ? 5 : kit.low ? 10 : 16); i++) { const h = i * 2.399, v = 2.6 + noise(i) * 1.4; kit.fly({ cell: 'puff', at: a.set(p.x + sin(h) * .5, p.y + .15, p.z + cos(h) * .5), v: b.set(sin(h) * v, .35, cos(h) * v), life: .65, size: .28, to: .85, edge: 0xb08a58, core: 0xffe9c0, add: .1, alpha: .5, drag: 2.2, cut: .5 }); } }
      if (ev.stage === 'end') gone = 0;
    },
    step(F, dt, H) {
      if (!bear && !F.stats?.skills?.includes(40)) return; bear ||= createSpirit(kit.scene, { low: kit.low }); // look.js makes its paint ready while the fight begins
      const p = kit.p, r = H.rage, act = H.action, wind = act?.skill === 40 && act.t < act.contact ? smooth(act.t / act.contact) : 0, T = kit.age, seen = !!r && kit.hidden <= 0; roar = r ? max(0, roar - dt) : 0; ring += dt; gone += dt; if (was && !r && gone > 1) gone = 0; was = !!r;
      bear.colour(kit.ramp); bear.step(dt, p, { on: seen, act, big: F.primary?.boss ? .92 : 1, roar: smooth(roar / .3) * smooth((ROAR - roar) / .12) });
      const e = F.target; if (e && e.hp > 0) { shown.x = e.x; shown.y = (e.y || 0) + (e.lift || 0); shown.z = e.z; shown.tall = kit.tall(e); shown.broad = kit.broad(e); } bear.look(kit.camera, e ? shown : null, r && r.until - F.t < 1.2 ? .62 + .38 * sin(T * 13) : 1); // it flickers when it is nearly over
      if (wind) { kit.bone(a, 'chest'); style(GOLD, PALE, .9 * wind, .6).board('glow', a, .5 + .7 * wind); for (let i = 0; i < 6; i++) { const h = i / 6 * TAU + T * 3, l = 1.5 * (1 - wind) + .25; b.copy(a).addScaledVector(kit.right, sin(h) * l).addScaledVector(kit.up, cos(h) * l); style(EMBER, PALE, wind, .5).beam('streak', a, b, .12, .02); } kit.light(GOLD, .8 * wind, a); }
      if (r && kit.hidden <= 0) { const k = min(1, (r.until - F.t) * 2), y = kit.ground(p.x, p.z, p.y); style(EMBER, GOLD, .42 * k, .45).flat('glow', p.x, y, p.z, 1.15); kit.light(0xffa040, .55 * k, a.set(p.x + kit.back.x, p.y + 2.4, p.z + kit.back.z)); }
      if (r && act?.kind === 'swing' && act.pulses && act.t >= act.contact && done !== act) { done = act; strike(F, act); }
      if (ring < .55) { const u = ring / .55, R = .6 + (kit.reduced ? 1.6 : 3.4) * (1 - (1 - u) ** 2), y = p.y; style(0x9a7648, 0xffe6b4, .8 * (1 - u), .1, u * .35).hoop('wave', p.x, y, p.z, max(.1, R - .7), R, { times: 5, h0: .05, h1: .1 + .5 * (1 - u) }); style(EMBER, PALE, 1 - u, .5).hoop('line', p.x, y, p.z, max(.1, R - .1), R + .06, { times: 1 }); }
      for (const o of cuts) { o.t += dt; const u = o.t / .3, run = min(1, o.t / .085), f = 1 - smooth((u - .35) / .65); // three claws, one hand's width apart
        for (let i = 0; i < 3; i++) { const lane = (i - 1) * .27; for (let j = 0; j < 12; j++) { const v = j / 11 * run, h = o.yaw + o.s * mix(.95, -.72, v), R = o.r + .12 * sin(v * PI) + lane * .35; line[j].set(o.x + sin(h) * R, o.y + mix(2.05, .5, v ** 1.2) + lane, o.z + cos(h) * R); }
          const wide = v => sin(min(1, v * .94 + .06) * PI) ** .7; style(EMBER, GOLD, .8 * f, .3, u * .3).ribbon('line', line, 12, v => .34 * wide(v)); style(GOLD, 0xffffff, f, .45, u * .3).ribbon('line', line, 12, v => .15 * wide(v)); } }
      cuts = cuts.filter(o => o.t < .3);
      for (const o of torn) { o.t += dt; const f = 1 - smooth((o.t - TORN * .55) / (TORN * .45)), hot = 1 - smooth(o.t / .7), g = smooth(o.t / .06); for (let i = 0; i < 3; i++) { const l = (i - 1) * .24, x = o.x + cos(o.yaw) * l, z = o.z - sin(o.yaw) * l, long = (.62 - .12 * (i !== 1)) * o.k * g; style(EARTH, EARTH, .85 * f, 0); flatQuad('line', x, o.y, z, o.yaw, .13, long); if (hot > .02) { style(EMBER, PALE, hot, .5); flatQuad('line', x, o.y, z, o.yaw, .06, long * .9); } } }
      torn = torn.filter(o => o.t < TORN);
      if (gone < .7) { const u = gone / .7, k = sin(min(1, u * 1.15) * PI); kit.bone(a, 'chest'); style(GOLD, PALE, k, .6).board('glow', a, .35 + 1.1 * (1 - u)); style(GOLD, 0xffffff, k, .6).board('star', a, .7 * (1 - u) + .12, undefined, u); kit.light(GOLD, .9 * k, a); }
    },
    clear() { bear?.clear(); roar = 0; ring = gone = 9; cuts = []; torn = []; was = false; }, dispose() { bear?.dispose(); bear = null; },
  };
} };
