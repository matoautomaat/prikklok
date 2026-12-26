// 56 Skyhold in the picture: the swish of the wrist, violet light round who goes up, wisps under its feet, a soft column of mist down to the ground.
// When and how long: rt_does_sky.js, rt_aloft.js. How the animal itself hangs: view_death.js, adrift(). Tools: spell_kit.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { createQuakes } from './view_quake.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, K = 1 / 60, S = SPELLS[56], EDGE = 0x6d5cff, CORE = 0xe6dcff, DEEP = 0x9a62ff;
const span = (t, a, b) => smooth((t / K - a) / (b - a)), set = (row, l, k) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); };
const COMBO = { fire: [0xff5a18, 0xfff0b8], ice: [0x7fdcff, 0xffffff], lightning: [0x3f8cff, 0xf2faff] };
POSE[56] = (row, a, t) => { // low by the hip, then up from the wrist; the free hand lifts along
  set(row, [-.55, -.55, -.7, -.85, .5, -.3, .16, .05, .03, .11, 0, .45, -.7, .5], span(t, 0, 9));
  set(row, [.05, 1.15, .05, .62, .95, .2, -.04, 0, 0, -.02, .06, -.05, .75, .95], span(t, 10, S.wind + 1));
  set(row, [-.1, .7, -.25, -.1, .6, -.1, .06, 0, 0, .05, 0, .3, -.2, .5], span(t, S.busy - 5, S.busy));
};
export default { ids: [56], make(kit) {
  const { V, style } = kit, a = V(), b = V(), c = V(), line = Array.from({ length: 15 }, V); let bursts = []; const quakes = createQuakes(kit), lit = new Map(), free = all => { for (const [B, e] of lit) if (all || !e.aloft || e.aloft.brief || !(e.hp > 0)) { if (!B.dark) { B.white = 0; B.ink?.(); } lit.delete(B); } };
  const ring = (x, y, z, r, edge, core, life) => { bursts.push({ x, y, z, r, edge, core, life, t: 0 }); if (bursts.length > 8) bursts.shift(); };
  function wrap(e, dt) { // one that hangs
    const q = e.aloft, h = kit.tall(e), r = kit.broad(e) * 1.15 + .12, g = kit.ground(e.x, e.z, e.y), foot = e.y + (e.lift || 0), up = q.up ? smooth(q.t / q.up) : 1, end = q.up + q.stay + (q.longer || 0) - q.t, k = up * clamp(end / .3), age = kit.age, warn = end < .8 ? .7 + .3 * sin(age * 26) : 1; // it flickers before it lets go
    const glow = (q.t < .3 ? .5 : .18 + .03 * sin(age * 4)) * k * warn, B = kit.beast(e); kit.tint(e, DEEP, glow); if (B?.body && !B.dark) { B.white = glow; lit.set(B, e); } // held by the body itself: one that moves only every second picture would flicker
    a.set(e.x, g + .03, e.z); b.set(e.x, foot + h * .35, e.z); style(EDGE, CORE, .3 * k * warn, .35).beam('glow', a, b, r * 1.9, r * 2.3); // the mist
    style(EDGE, CORE, .55 * k, .4).flat('glow', e.x, g, e.z, r * 1.5);
    for (let i = 0; i < (kit.low ? 3 : 5); i++) { // wisps that climb and turn under its feet
      const u = (age * .55 + i / (kit.low ? 3 : 5)) % 1, w = age * 2.6 + i * 2.4, R = r * (.35 + .5 * u); for (let j = 0; j < 7; j++) { const v = max(0, u - j * .035); line[j].set(e.x + sin(w - j * .22) * R, mix(g + .05, foot + .05, v), e.z + cos(w - j * .22) * R); }
      style(DEEP, CORE, sin(u * PI) * .9 * k * warn, .5).ribbon('streak', line, 7, x => .1 * (1 - x * .6), x => 1 - x);
    }
    const n = kit.low ? 11 : 15, w = age * 3.1; for (const s of kit.low ? [0] : [0, PI]) { for (let i = 0; i < n; i++) { const u = i / (n - 1), o = w + s + u * 3.6; line[i].set(e.x + sin(o) * r * (.8 + .3 * sin(u * PI)), foot + h * (.05 + .85 * u), e.z + cos(o) * r * (.8 + .3 * sin(u * PI))); } style(EDGE, 0xffffff, .8 * k * warn, .5).ribbon('line', line, n, x => .05 + .05 * sin(x * PI), x => .2 + .8 * sin(x * PI)); } // light wound round it
  }
  return {
    event(ev, F) {
      const at = ev.at, y = kit.ground(at.x, at.z, at.y);
      if (ev.stage === 'start') {
        ring(at.x, y, at.z, 1.3, EDGE, CORE, .4);
        for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; if (!ev.up.includes(id)) quakes.add(e); const g = kit.ground(e.x, e.z, e.y); ring(e.x, g, e.z, 1.2, DEEP, 0xffffff, .45); kit.chest(a, e); kit.fly({ cell: 'star', at: a, life: .22, size: .7, to: 1.3, edge: DEEP, core: 0xffffff, add: .7 }); for (let i = 0; i < (kit.low ? 5 : 9); i++) { const h = i * 2.4; kit.fly({ cell: 'dot', at: b.set(e.x + sin(h) * .5, g + .1, e.z + cos(h) * .5), v: c.set(-sin(h) * .4, 2.4 + noise(i) * 1.6, -cos(h) * .4), life: .5, size: .13, to: .03, edge: DEEP, core: CORE, add: .6, long: .05 }); } }
      }
      if (ev.stage === 'land') { ring(at.x, y, at.z, 1.1, 0x8a7a9c, 0xf2ecff, .4); for (let i = 0; i < (kit.low ? 4 : 7); i++) { const h = i * 2.4; kit.fly({ cell: 'puff', at: a.set(at.x + sin(h) * .2, y + .1, at.z + cos(h) * .2), v: b.set(sin(h) * 1.5, .5, cos(h) * 1.5), life: .5, size: .25, to: .6, edge: 0xb8a8c8, core: 0xf0eaf6, add: 0, alpha: .5, drag: 3 }); } }
      if (ev.stage === 'peak') { // fire, ice or lightning on one that hangs
        const e = kit.byId(ev.targets[0]), [edge, core] = COMBO[ev.element] || [DEEP, CORE]; if (e) kit.chest(a, e); else a.set(at.x, at.y + 1.3, at.z); const n = kit.low ? 7 : 13;
        kit.fly({ cell: 'star', at: a, life: .26, size: 1, to: 2.4, edge, core, add: .7 }); kit.fly({ cell: 'glow', at: a, life: .32, size: 1.4, to: 2.8, edge, core, add: .6 }); if (ev.element === 'fire') ring(at.x, y, at.z, 2.4, edge, core, .4);
        for (let i = 0; i < n; i++) { const h = i / n * TAU, z = noise(i + 3) - .3; kit.fly({ cell: ev.element === 'ice' ? 'shard' : ev.element === 'fire' ? 'flame' : 'streak', at: a, v: b.set(sin(h) * 4.2, z * 3.5, cos(h) * 4.2), life: .36, size: .24, to: .05, edge, core, add: .5, g: ev.element === 'ice' ? 7 : 1, drag: 2, long: ev.element === 'lightning' ? .09 : 0 }); }
      }
    },
    step(F, dt, H) {
      free(); const act = H.action; if (act?.skill === 56) { // light gathers in the wrist and follows it up
        const n = act.t / K, k = span(act.t, 1, 10) * (1 - span(act.t, S.wind, S.busy)); kit.hand(a, 'r'); if (kit.weapon?.userData.length < .8 && kit.blade(b, c)) a.copy(c); style(DEEP, 0xffffff, k, .6).board('star', a, .55 + .25 * smooth(n / S.wind), undefined, kit.age * 6); style(EDGE, CORE, .7 * k, .6).board('glow', a, 1); kit.light(0xa98cff, .5 * k, a);
        if (n > 9 && n < S.wind + 2) kit.fly({ cell: 'dot', at: a, v: b.set(noise(n) - .5, .8, noise(n + 5) - .5), life: .35, size: .14, to: .02, edge: DEEP, core: 0xffffff, add: .6 });
      }
      for (const e of F.enemies) if (e.aloft && !e.aloft.brief && e.hp > 0) wrap(e, dt); else if (e.aloft && e.hp > 0) kit.tint(e, DEEP, .3);
      quakes.step(dt); bursts = bursts.filter(o => (o.t += dt) < o.life); for (const o of bursts) { const u = o.t / o.life, r = o.r * (1 - (1 - u) ** 2); style(o.edge, o.core, 1 - u, .4).hoop('line', o.x, o.y, o.z, r * .82, r + .05, { times: 1 }); }
    },
    clear() { quakes.clear(); bursts = []; free(true); }, dispose() { free(true); },
  };
} };
