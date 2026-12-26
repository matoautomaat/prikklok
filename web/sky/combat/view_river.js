// 53 Blue River in the picture, as it was at first and larger (the owner: "how it was before and make it bigger"): you gather a ball of light at
// your hip, then push it out with both hands, and it stands in the air as one broad blue beam. When and where: rt_does_two.js (it is thrown at `open`
// and stops at `shut`); the lens: spell_scene.js; the sound: sound_river.js; marks: spell_kit.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[53];
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t / K - a) / (b - a));
//            blade        right arm      chest          weight          left arm
const HOME = [0, .5,  .3, -.5, .25,  -.19, .14, .02,  .012, .06, 0,  .4, -.4, .26];

POSE[53] = (row, a, t) => {
  set(row, [-1, 1.2, -.75, -.95, .2, -.72, .22, 0, .06, .2, -.1, -.62, -.72, .42], span(t, 0, 14)); row[6] += .025 * sin(t * 38) * span(t, 16, R.open); // round the ball at your hip
  const k = span(t, R.open - 4, R.open + 4); set(row, [-.3, 1.35, .03, .04, 1, .04, .34, 0, -.02, .24, .12, -.03, .02, 1], k); if (k > .9) { row[7] += .012 * sin(t * 70); row[11] -= .02 * sin(t * 27); } // and out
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
  function river(act, dt) {
    beam.t += dt; const out = min(1, beam.t / .1), fade = clamp((beam.t - beam.time) / .28); if (fade >= 1) { beam = null; return; }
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
      if (s === 'break') beam = null;
    },
    step(F, dt, H) { const act = H.action?.skill === 53 ? H.action : null; if (act && !beam && act.t / K < R.open + 2) ball(act.t / K); if (beam) river(act, dt); hoops(dt); },
    clear() { beam = null; rings = []; },
    dispose() {},
  };
} };
