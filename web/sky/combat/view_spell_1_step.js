// 15 Schimslag: you fall apart into violet dust, a thin low curve runs on, and you stand together again behind it.
// 21 Windstoot: shoulder first; white and jade bend round the front edge only, grass and dust go to both sides.
import { noise, smooth, clamp, mix } from './spell_kit.js';
const { sin, cos, min, max, PI, hypot } = Math, PLUM = 0x5a24b8, VIOLET = 0xa468ff, PALE = 0xf3e8ff, SEA = 0x0d7f80, JADE = 0x2fd4bd, FOAM = 0xe8fff8, DUST = 0xcbb48a, GRASS = 0x4f8f3a;
const LIMBS = [['hips', 'spine'], ['spine', 'chest'], ['chest', 'head'], ['chest', 'upperarm_l'], ['upperarm_l', 'forearm_l'], ['forearm_l', 'hand_l'], ['chest', 'upperarm_r'], ['upperarm_r', 'forearm_r'], ['forearm_r', 'hand_r'], ['hips', 'thigh_l'], ['thigh_l', 'shin_l'], ['shin_l', 'foot_l'], ['hips', 'thigh_r'], ['thigh_r', 'shin_r'], ['shin_r', 'foot_r'], ['chest', 'chest'], ['head', 'head'], ['head', 'head'], ['hips', 'chest']];
const THICK = { head: .15, chest: .15, spine: .13, hips: .13, thigh_l: .08, thigh_r: .08 };
export default kit => {
  const { V } = kit, a = V(), b = V(), c = V(), d = V(), way = V(), across = V(), line = Array.from({ length: 28 }, V);
  const ghosts = [0, 1].map(() => ({ t: 9, dots: Array.from({ length: 304 }, () => ({ p: V(), r: 0, w: 0, h: 0 })), n: 0, dir: V(), back: false }));
  const trail = { t: 9, from: V(), to: V(), yaw: 0, rank: 1, bend: 1 }, rush = { t: 9, from: V(), at: V(), yaw: 0, rank: 1, on: false, over: 0, row: 0 }, bumps = []; let next = 0;
  // Dust in the shape you had: every flake sits on one of your limbs.
  function figure(yaw, back, wind = false) {
    const g = ghosts[next++ % 2]; g.t = 0; g.back = back; g.wind = wind; g.dir.set(sin(yaw), 0, cos(yaw)); g.n = 0; const each = kit.low ? 8 : 16;
    for (const [m, n] of LIMBS) { kit.bone(a, m); kit.bone(b, n); if (m === n) { b.y += m === 'head' ? .2 : .1; } for (let i = 0; i < each; i++) { const q = g.dots[g.n++], r = THICK[m] || .055, h = Math.random() * 6.283, v = Math.random(); q.p.copy(a).lerp(b, v); q.p.x += sin(h) * r * Math.random(); q.p.z += cos(h) * r * Math.random(); q.p.y += (Math.random() - .5) * r; q.r = .03 + Math.random() ** 3 * .05; q.w = Math.random(); q.h = h; } }
  }
  function dust(g, dt) {
    const L = g.back ? .2 : .55; if (g.t > L) return; g.t += dt; const u = g.t / L;
    for (let i = 0; i < g.n; i++) { const q = g.dots[i], late = clamp((u - q.w * .45) / .55), go = g.back ? late * .25 : late * late * (1.1 + q.w); a.copy(q.p).addScaledVector(g.dir, go); a.y += late * (.12 + .25 * q.w) * (g.back ? 1.6 : 1); a.x += sin(q.h + u * 5) * late * .12; a.z += cos(q.h + u * 5) * late * .12; kit.style(q.w > .7 ? (g.wind ? JADE : VIOLET) : (g.wind ? SEA : PLUM), q.w > .4 ? (g.wind ? FOAM : PALE) : (g.wind ? JADE : VIOLET), 1 - late * .7, .12, late * .5).board('leafy', a, q.r * (1.5 + q.w), q.r * (2.8 + 2.4 * late), q.h + u * (3 + 5 * q.w)); if (i % 9 === 0) kit.style((g.wind ? SEA : PLUM), (g.wind ? JADE : VIOLET), .3 * (1 - u), .3).board('glow', a, .34); }
  }
  return {
    ids: [15, 21],
    event(ev, F) {
      if (ev.skill === 15) {
        if (ev.stage === 'start') {
          figure(ev.yaw, false); Object.assign(trail, { t: 0, rank: ev.rank, yaw: ev.yaw, bend: noise(F.frame) > .5 ? 1 : -1 }); trail.from.set(ev.from.x, ev.from.y, ev.from.z); trail.to.set(ev.at.x, ev.at.y, ev.at.z);
          for (let i = 0; i < (kit.low ? 3 : 6); i++) kit.fly({ cell: 'puff', at: a.set(ev.from.x + (Math.random() - .5) * .5, ev.from.y + .1, ev.from.z + (Math.random() - .5) * .5), v: b.set((Math.random() - .5) * 1.2, .5, (Math.random() - .5) * 1.2), life: .4, size: .25, to: .55, edge: 0xd9b26a, core: PALE, alpha: .4, add: .1, cut: .5 });
        }
        if (ev.stage === 'land') { figure(F.player.yaw, true); trail.done = true; }
      } else {
        if (ev.stage === 'start') { rush.t = 0; rush.on = true; rush.over = 0; rush.row = 0; rush.rank = ev.rank; rush.yaw = ev.yaw; rush.from.set(ev.at.x, ev.at.y, ev.at.z); }
        if (ev.stage === 'pulse' && ev.back) figure(F.player.yaw, true, true); /* and back */ else if (ev.stage === 'pulse') { const e = kit.byId(ev.targets[0]); if (e) { kit.chest(a, e); bumps.push({ t: 0, at: a.clone().addScaledVector(way.set(sin(ev.yaw), 0, cos(ev.yaw)), -.25), big: ev.middle ? 1 : .6, e }); kit.fly({ at: a, cell: 'puff', size: .5, to: 1.1, life: .3, edge: DUST, core: PALE, alpha: .5, add: 0, cut: .5 }); for (let i = 0; i < (kit.low ? 5 : 11); i++) { const h = ev.yaw + (Math.random() - .5) * 2.6, v = 3 + Math.random() * 3; kit.fly({ at: a, v: b.set(sin(h) * v, 1 + Math.random() * 2, cos(h) * v), life: .3, size: .05, edge: VIOLET, core: PALE, add: .4, long: .05, g: 8 }); } } }
        if (ev.stage === 'land' || ev.stage === 'break') { rush.on = false; if (ev.stage === 'land') for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; kit.fly({ cell: 'puff', at: a.set(F.player.x + sin(ev.yaw) * .4, F.player.y + .08, F.player.z + cos(ev.yaw) * .4), v: b.set(sin(ev.yaw) * (1.4 + i * .12) + cos(ev.yaw) * s * .9, .5 + Math.random() * .5, cos(ev.yaw) * (1.4 + i * .12) - sin(ev.yaw) * s * .9), life: .45, size: .2, to: .6, drag: 3, edge: DUST, core: 0xf0e2c4, alpha: .6, add: 0, cut: .55 }); } }
      }
    },
    step(F, dt, H) {
      const A = H.action;
      if (A?.skill === 15 && A.t < .05) { kit.bone(a, 'chest'); kit.light(VIOLET, 1.1 * smooth(A.t / .05), a); }
      for (const g of ghosts) { kit.as(g.wind ? 21 : 15); dust(g, dt); } kit.as(15);
      if (trail.t < .5) { // the head of the curve is where you are; it eats itself up from behind
        trail.t += dt; const head = clamp(trail.t / .084), tail = clamp((trail.t - .1) / .36), l = trail.from.distanceTo(trail.to); way.copy(trail.to).sub(trail.from); across.set(way.z, 0, -way.x).normalize();
        for (let s = 0; s < trail.rank; s++) {
          const n = 24, off = (s - (trail.rank - 1) / 2), w = .13 - s * .015, wind = trail.bend * (min(1.1, l * .14) + s * .14 * (s % 2 ? -1 : 1));
          for (let i = 0; i < n; i++) { const k = mix(tail, head, i / (n - 1)); line[i].copy(trail.from).addScaledVector(way, k).addScaledVector(across, sin(k * PI) * wind + sin(k * 9 + s * 2) * .06 + off * .1); line[i].y += .34 + sin(k * PI) * .24 + off * .16 + .1 * sin(k * 7 + s); }
          const fade = 1 - tail; kit.style(PLUM, VIOLET, .6 * fade, .15).ribbon('line', line, n, x => w * 1.9 * x * min(1, (1 - x) * 7) + .01); kit.style(VIOLET, PALE, fade, .2, tail * .3).ribbon('line', line, n, x => w * (.1 + .75 * x) * min(1, (1 - x) * 7) + .006);
        }
        if (trail.t < .12) { a.copy(trail.from).lerp(trail.to, head); for (let i = 0; i < (kit.low ? 3 : 7); i++) kit.fly({ at: b.copy(a).addScaledVector(way, -Math.random() * .16).addScaledVector(across, sin(head * PI) * trail.bend * min(1.1, l * .14) + (Math.random() - .5) * .3).setY(a.y + .3 + Math.random() * .4), v: c.set((Math.random() - .5) * .7, .2 + Math.random() * .6, (Math.random() - .5) * .7), life: .35 + Math.random() * .4, size: .055, edge: PLUM, core: PALE, add: .35, g: .6, drag: 2 }); }
      }
      if (trail.t < .32 && trail.t > .08) { kit.bone(a, 'chest'); kit.light(VIOLET, 1.2 * (1 - trail.t / .32), a); }
      kit.as(21); // ---- 21
      if (rush.t < 1) {
        rush.t += dt; if (rush.on) rush.at.set(F.player.x, F.player.y, F.player.z); else rush.over += dt; const gone = rush.over / .3; if (gone >= 1) rush.t = 9;
        way.set(sin(rush.yaw), 0, cos(rush.yaw)); across.set(way.z, 0, -way.x); const l = hypot(rush.at.x - rush.from.x, rush.at.z - rush.from.z), k = 1 - gone, on = rush.on ? smooth(rush.t / .04) : k;
        c.copy(rush.at).addScaledVector(way, .62); c.y += .92; // before the shoulder
        // threads that start at the front edge and bend back round you: over the shoulder, past the hips, low over the grass
        const m = (kit.low ? 6 : 8) + rush.rank * 2;
        for (let i = 0; i < m; i++) {
          const h = i / m * PI * 2 + .3, open = .34 + .2 * noise(i), long = min(l + .5, 1.6 + rush.rank * .5 + 1.3 * noise(i + 4)), sx = sin(h), sy = cos(h), n = 12;
          for (let j = 0; j < n; j++) { const x = j / (n - 1), r = open * min(1, x * 5) ** .5 * (1 + x * .55 + gone * .5); line[j].copy(c).addScaledVector(way, -x * long - gone * .3).addScaledVector(across, sx * r * 1.15); line[j].y = max(rush.at.y + .06, c.y + sy * r * 1.25 - x * x * .35 * long * .4); }
          const w = (.07 + .07 * noise(i + 8)) * (i % 3 ? 1 : 1.7); kit.style(i % 3 ? JADE : 0x7fe8d2, i % 3 ? 0xd6fff2 : 0xffffff, (.55 + .4 * noise(i + 2)) * on, .28, gone * .6).ribbon('streak', line, n, () => w);
        }
        if (rush.on) { // the edge itself: a bow of light, flat against the air
          d.copy(way).cross(kit.back); if (d.lengthSq() < .06) d.copy(kit.up); d.normalize(); for (let s = 0; s < 2; s++) { // two sickles, one behind the other, always their open side to you
            const big = (.74 + rush.rank * .06) * (1 - s * .24); for (let i = 0; i < 15; i++) { const h = (i / 14 - .5) * 2.7; line[i].copy(rush.at).addScaledVector(way, .16 + big * cos(h)).addScaledVector(d, sin(h) * big); line[i].y += .95; }
            kit.style(SEA, JADE, .9, .2).ribbon('line', line, 15, x => (.5 - s * .2) * sin(x * PI) ** 1.5 + .01); kit.style(JADE, 0xffffff, 1, .3).ribbon('line', line, 15, x => (.3 - s * .1) * sin(x * PI) ** 1.5 + .005); }
          a.copy(c).addScaledVector(way, .16); kit.style(JADE, 0xffffff, .95, .35).board('star', a, .62 + rush.rank * .08, undefined, rush.t * 40); kit.light(0xc8fff0, 1.3, a, 0);
          for (let i = Math.floor(l / (kit.low ? .55 : .32)); rush.row < i; rush.row++) for (const s of [-1, 1]) for (let q = 0; q < (rush.rank > 2 ? 2 : 1); q++) {
            a.copy(rush.at).addScaledVector(across, s * (.3 + q * .4)); a.y = kit.ground(a.x, a.z, rush.at.y) + .08; const v = 1.7 + Math.random() * 1.4 + q;
            kit.fly({ cell: 'puff', at: a, v: b.copy(across).multiplyScalar(s * v).addScaledVector(way, .7).setY(.6 + Math.random() * .7), life: .5, size: .2, to: .6 + q * .2, drag: 3.5, edge: DUST, core: 0xf3e7cc, alpha: .55, add: 0, cut: .55 });
            for (let g = 0; g < 2; g++) kit.fly({ cell: 'grass', at: a, v: b.copy(across).multiplyScalar(s * (v + Math.random() * 1.6)).addScaledVector(way, .6 + Math.random()).setY(1.8 + Math.random() * 2), life: .55, size: .15, to: .11, g: 8, drag: 1, spin: 9 * s, edge: GRASS, core: 0xb6dc6a, add: 0 });
          }
        }
        kit.style(JADE, FOAM, .3 * on, .4); a.copy(rush.from).setY(rush.from.y + .06); b.copy(rush.at).setY(rush.at.y + .06); d.copy(across).multiplyScalar(.75); if (l > .2) kit.quad('line', c.copy(a).sub(d), line[0].copy(a).add(d), line[1].copy(b).add(d), line[2].copy(b).sub(d), 0, 1, 0, 1);
      }
      for (let i = bumps.length - 1; i >= 0; i--) { const q = bumps[i]; q.t += dt; const u = q.t / .16; if (u >= 1) { bumps.splice(i, 1); continue; } kit.style(JADE, 0xffffff, 1 - u * u, .4).board('star', q.at, q.big * (1.1 + u * .9), undefined, i + 1); kit.tint(q.e, 0xfff0c8, .7 * (1 - u)); }
    },
    clear() { for (const g of ghosts) g.t = 9; trail.t = rush.t = 9; bumps.length = 0; },
  };
};
