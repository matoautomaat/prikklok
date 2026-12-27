// 53 Blue River in a fight, the short film (the long one, for the last blow: finale_53.js). A piece of night opens above you, five worlds each draw their line round a
// white sun and come to stand in one row, straight above you; their light falls through you as one beam, you can hardly hold it in your two hands, and out it goes. When it is
// over the last of it flies on into the sky. All of it inside the beats of the rules, only that last piece is longer (picture alone). When and where: rt_does_two.js (it is thrown at `open`
// and stops at `shut`); the lens: spell_scene.js; the sound: sound_river.js; marks: spell_kit.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[53];
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t / K - a) / (b - a));
//            blade        right arm      chest          weight          left arm
const ROW = 30, FALL = 33, GONE = 56; // ticks: they stand in one row, it has reached you; and so long the last of it is seen after `shut`
//             how far from the sun, size, where it begins, its colour, the colour of its line
const WORLDS = [[.55, .16, 2.6, 0xe09a5a, 0xffc86a], [.95, .22, -2.2, 0xf4dfae, 0xffd98a], [1.42, .3, 1.7, 0x3fb4e8, 0x4fe0d0], [1.9, .42, -1.5, 0xe0b8a0, 0x3aa4ff], [2.4, .32, 2.9, 0x7a8cf8, 0x4a78ff]];
const HOME = [0, .5,  .3, -.5, .25,  -.19, .14, .02,  .012, .06, 0,  .4, -.4, .26];

POSE[53] = (row, a, t) => {
  set(row, [-1, 1.2, -.75, -.95, .2, -.72, .22, 0, .06, .2, -.1, -.62, -.72, .42], span(t, 0, 14)); row[6] += .025 * sin(t * 38) * span(t, 16, R.open); // round the ball at your hip
  const k = span(t, R.open - 4, R.open + 4), q = span(t, FALL, R.open - 6) * (1 - k); row[4] += .05 * q * sin(t * 61); row[13] += .06 * q * sin(t * 67 + 1); row[7] += .025 * q * sin(t * 57); row[10] += .12 * q; // it is almost too much for your arms
  set(row, [-.3, 1.35, .03, .04, 1, .04, .34, 0, -.02, .24, .12, -.03, .02, 1], k); if (k > .9) { row[7] += .012 * sin(t * 70); row[11] -= .02 * sin(t * 27); } // and out
  set(row, HOME, span(t, R.shut + 2, R.busy));
};

export default { ids: [53], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), path = Array.from({ length: 18 }, V), BLUE = 0x1c7cf0, SKY = 0x3aa4ff, MID = 0x2c94ff, PALE = 0xe8fbff;
  let beam = null, rings = [], big = 1; // big: before a giant it goes higher, or it is a thread before its feet
  const mark = (x, y, z, r, life = .7) => rings.push({ x, y, z, r, life, t: 0 });
  const between = out => { kit.palm(a, 'l'); kit.palm(b, 'r'); return out.copy(a).add(b).multiplyScalar(.5); };
  function ball(n) { // two hands round a ball of light at the hip
    const k = smooth((n - 6) / (R.open - 10)), s = (.45 + 1.15 * k) * (1 + .08 * sin(kit.age * 40)); between(d);
    kit.style(BLUE, 0xffffff, k, .75).board('glow', d, s * 1.5); kit.style(SKY, 0xffffff, k, .7).board('star', d, s, undefined, kit.age * 5); kit.style(SKY, 0xffffff, k, .8).board('dot', d, s * .4);
    for (let i = 0; i < (kit.low ? 5 : 9); i++) { const u = (kit.age * 1.6 + i / 7) % 1, q = i * 2.399 + kit.age * 3, r = (1 - u) * 2; a.set(d.x + sin(q) * r, d.y + sin(i * 4) * r * .6, d.z + cos(q) * r); b.copy(a).lerp(d, .3); kit.style(SKY, PALE, k * u, .6).beam('streak', b, a, .13, .02); }
    if (n > 8) { const y = kit.ground(kit.p.x, kit.p.z, kit.p.y), u = (kit.age * 2) % 1; kit.style(SKY, PALE, .6 * k, .5).hoop('wave', kit.p.x, y, kit.p.z, mix(2.6, 1, u), mix(3.2, 1.25, u), { times: 5 }); } kit.light(0x6ac0ff, .7 * k, d);
  }
  let rise = null; const pts = Array.from({ length: 26 }, V), sun = V(), side = V();
  const arc = (p, q, n, wide, k) => { for (let i = 0; i < 6; i++) { const u = i / 5, j = Math.floor(kit.age * 22) * 7 + n * 13 + i, r = sin(PI * u) * p.distanceTo(q) * .3; pts[i].lerpVectors(p, q, u); pts[i].x += (noise(j) - .5) * r * 2; pts[i].y += (noise(j + 31) - .5) * r * 2; pts[i].z += (noise(j + 67) - .5) * r * 2; } kit.style(SKY, 0xffffff, k, .7).ribbon('line', pts, 6, () => wide, () => 1); };
  function over(act, n) { // the row of worlds above you, n ticks after the first; and what will not stay in your hands
    const p = kit.p, g = big > 1 ? .8 : .68, y0 = kit.ground(p.x, p.z, p.y), k = smooth(n / 9) * (1 - smooth((n - R.open - 4) / 16)), turn = 1 - smooth((n - 2) / (ROW - 3)), fall = clamp((n - ROW) / (FALL - ROW)); if (k <= 0) return;
    sun.set(p.x, y0 + (big > 1 ? 3.95 : 3.5), p.z); side.set(1, 0, 0).applyQuaternion(kit.camera.quaternion).setY(0).normalize(); /* always whole before the lens */ const at = (r, w, out) => out.set(sun.x + side.x * sin(w) * r * g, sun.y - cos(w) * r * g, sun.z + side.z * sin(w) * r * g);
    kit.style(0x060b28, 0x0a1440, .92 * k, 0).board('glow', sun, 11 * g); kit.style(0x060b28, 0x0a1440, .85 * k, 0).board('glow', sun, 8.5 * g);
    for (let i = 0; i < (kit.low ? 10 : 22); i++) { const w = i * 2.399, r = 3 * Math.sqrt((i + 1) / 22); at(r, w, a); kit.style(PALE, 0xffffff, k * (.5 + .5 * noise(i)), .9).board('dot', a, .07 * g); }
    WORLDS.forEach(([r, size, w0, col, line], i) => { const w = w0 * turn, m = kit.low ? 16 : 26, long = 5.6 * smooth((n - 1 - i) / 14); // each draws its own line
      if (long > .05) { for (let j = 0; j < m; j++) at(r, w + Math.sign(w0) * long * j / (m - 1), pts[j]); kit.style(line, 0xffffff, k * .95, .75).ribbon('line', pts, m, () => .11 * g, u => 1 - .85 * u); }
      const lit = clamp((n - ROW - i * .7) / 1.5) * Math.exp(-max(0, n - ROW - i * .7) * .09); at(r, w, a); kit.style(line, col, k * .45, .8).board('glow', a, size * 3.4 * g); kit.style(col, col, k, 0).board('dot', a, size * 2.7 * g); kit.style(col, 0xfff4e0, k * .6, .1).board('dot', b.copy(a).lerp(sun, .05), size * 1.1 * g); if (lit > 0) kit.style(SKY, 0xffffff, lit * k, .9).board('star', a, size * 6 * g); });
    kit.style(0xffc46a, 0xfff6e0, k * .8, .8).board('glow', sun, 2.4 * g); kit.style(0xffffff, 0xffffff, k, .9).board('dot', sun, .75 * g);
    if (n > ROW) { const w = (n < R.open ? .75 : 1.05) * (1 + .12 * sin(kit.age * 60)) * k * big, mid = kit.p.y + 1.15; c.set(p.x, mix(sun.y, mid, fall), p.z); kit.style(0x0a50d8, 0x68c8ff, .8 * k, .5).beam('line', c, sun, w, w * .8); kit.style(MID, 0xffffff, .95 * k, .7).beam('line', c, sun, w * .5, w * .4); kit.style(0xe8fbff, 0xffffff, k, .85).beam('line', c, sun, w * .2, w * .18); }
    if (n >= FALL && n < R.shut) { between(d); b.set(p.x, p.y + 1.25, p.z); const m = kit.low ? 4 : 7, f = Math.floor(kit.age * 22); for (let i = 0; i < m; i++) { const q = noise(f + i * 9) * TAU, r = .5 + .8 * noise(f + i * 5); c.set(p.x + sin(q) * r, i % 3 ? p.y + .7 + noise(f * 3 + i) * 1.3 : y0 + .05, p.z + cos(q) * r); arc(i % 2 ? d : b, c, i, .07, .95); }
      const u = (kit.age * 2.6) % 1; kit.style(SKY, PALE, .8 * (1 - u) * k, .6).hoop('line', p.x, y0 + .05, p.z, .5 + u * 2.4, .7 + u * 2.7, { times: 1 }); }
  }
  function last(dt) { // what is left of it leaves this world
    rise.t += dt; const u = rise.t * 60 / GONE, k = 1 - smooth((u - .5) / .5); if (u >= 1) { rise = null; return; } const far = 46 * u * u + 7 * u, low = far * .55; a.copy(rise.from).addScaledVector(rise.way, low); b.copy(rise.from).addScaledVector(rise.way, far + 2); const w = rise.wide * (1 - .5 * u);
    kit.style(0x0a50d8, 0x68c8ff, .8 * k, .5).beam('line', a, b, w * .3, w); kit.style(0xc8f0ff, 0xffffff, k, .8).beam('line', a, b, w * .1, w * .35); kit.style(MID, 0xffffff, k, .8).board('star', b, w * 2.4, undefined, kit.age * 5);
    for (let j = 0; j < 2; j++) { for (let i = 0; i < 14; i++) { const v = i / 13, q = v * 8 - kit.age * 20 + j * PI, r = w * .7; pts[i].lerpVectors(a, b, v); pts[i].x += sin(q) * r; pts[i].z += cos(q) * r; } kit.style(j ? 0xffd98a : 0x4fe0d0, 0xffffff, .8 * k, .6).ribbon('line', pts, 14, () => .14, v => .2 + .8 * v); }
  }
  function river(act, dt) {
    beam.t += dt; const out = min(1, beam.t / .1), fade = clamp((beam.t - beam.time) / .28); if (fade > 0 && !beam.left) { beam.left = true; rise = { t: 0, wide: beam.width, from: V().set(beam.from.x + sin(beam.yaw) * beam.far, beam.y + 1 + (big > 1 ? 1.3 : 0), beam.from.z + cos(beam.yaw) * beam.far), way: V().set(sin(beam.yaw) * .55, 1, cos(beam.yaw) * .55).normalize() }; } if (fade >= 1) { beam = null; return; }
    if (act) { beam.yaw = act.yaw; between(d); beam.from.copy(d); } else d.copy(beam.from);
    const x = sin(beam.yaw), z = cos(beam.yaw), far = beam.far * out * (1 - fade), w = beam.width * (.9 + .1 * sin(kit.age * 55)) * (1 - fade * .5), end = beam.y + 1 + (big > 1 ? 1.3 : .15 * w); c.set(d.x + x * far, mix(d.y, end, .6), d.z + z * far);
    kit.style(0x0a50d8, 0x68c8ff, .85, .45).beam('line', d, c, w * .6, w * 1.35); kit.style(MID, 0xffffff, .95, .65).beam('line', d, c, w * .36, w * .8); kit.style(0xc8f0ff, 0xffffff, 1, .8).beam('line', d, c, w * .16, w * .34);
    for (let j = 0; j < (kit.low ? 2 : 3); j++) { for (let i = 0; i < 18; i++) { const u = i / 17, q = u * 9 - kit.age * 22 + j * TAU / (kit.low ? 2 : 3), r = w * (.26 + .38 * u); path[i].lerpVectors(d, c, u); path[i].x += z * sin(q) * r; path[i].z -= x * sin(q) * r; path[i].y += cos(q) * r; } kit.style(MID, 0xf0fcff, .8 * (1 - fade), .5).ribbon('line', path, 18, () => .19, u => .3 + .7 * u); }
    kit.style(MID, 0xffffff, .95, .7).board('star', d, 1.1 * w, undefined, kit.age * 9); kit.style(MID, 0xffffff, .9, .6).board('star', c, 1.7 * w, undefined, -kit.age * 7); kit.style(MID, 0xffffff, .7, .8).board('glow', c, 2.3 * w); kit.light(0x6ac0ff, 1 - fade, d);
    for (let i = 1; i < 4; i++) { const f = far * i / 3, X = d.x + x * f, Z = d.z + z * f; kit.style(MID, PALE, .5 * (1 - fade), .5).flat('glow', X, kit.ground(X, Z, beam.y), Z, w * (i === 3 ? 1.4 : .9)); }
    if (dt && (!kit.low || noise(kit.age * 91) > .5)) kit.fly({ cell: 'dot', at: c, v: a.set((noise(kit.age * 13) - .5) * 8, 2 + noise(kit.age * 5) * 4, (noise(kit.age * 17) - .5) * 8), life: .45, size: .26, to: .03, edge: MID, core: 0xffffff, add: .7, g: 8, long: .05 });
  }
  function hoops(dt) { for (let i = rings.length; i--;) { const m = rings[i]; m.t += dt; if (m.t > m.life) { rings.splice(i, 1); continue; } const u = m.t / m.life, r = m.r * (1 - Math.exp(-m.t * 11)); kit.style(MID, PALE, .9 * (1 - u * u), .5, .4 * u).hoop('wave', m.x, m.y, m.z, r * .72, r, { times: 4 }); } }
  return {
    event(ev, F) {
      if (ev.skill !== 53) return; const s = ev.stage, p = F.player;
      if (s === 'start') big = F.enemies.some(e => e.boss && e.hp > 0) ? 1.6 : 1;
      if (s === 'peak') {
        const q = { x: p.x, y: p.y, z: p.z }; let far = 1; for (; far < ev.reach; far += .5) { q.x = p.x + sin(ev.yaw) * far; q.z = p.z + cos(ev.yaw) * far; if (!F.visible(p, q)) break; }
        beam = { t: 0, time: ev.time, far: min(far, ev.reach), width: ev.width, yaw: ev.yaw, y: p.y, from: V() }; between(beam.from); mark(p.x, kit.ground(p.x, p.z, p.y), p.z, 3.4, .7); if (!kit.reduced) kit.cam?.kick?.(18);
      }
      if (s === 'pulse') for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(d, e); kit.fly({ cell: 'star', at: d, life: .18, size: 1.5, to: 2.2, edge: SKY, core: 0xffffff, add: .7 }); for (let i = 0; i < (kit.low ? 3 : 6); i++) { const w = i * 2.4 + ev.n; kit.fly({ cell: 'dot', at: d, v: b.set(sin(w) * 3.6, 2.2 + noise(i + ev.n) * 2, cos(w) * 3.6), life: .5, size: .2, to: .03, edge: SKY, core: 0xffffff, add: .7, g: 7, long: .05 }); } }
      if (s === 'land') mark(ev.at.x, kit.ground(ev.at.x, ev.at.z, ev.at.y), ev.at.z, 1.8, .5);
      if (s === 'break') beam = rise = null;
    },
    step(F, dt, H) { const act = H.action?.skill === 53 ? H.action : null; if (act && !beam && act.t / K < R.open + 2) ball(act.t / K); if (act) over(act, act.t / K); if (beam) river(act, dt); if (rise) last(dt); hoops(dt); },
    clear() { beam = rise = null; rings = []; },
    dispose() {},
  };
} };
