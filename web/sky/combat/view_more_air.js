// The four that carry only yourself: 9 Phoenix Dive · 20 Skyflight · 28 Magnet Float · 33 Short Leap. When and where: rt_magic.js.
// The rules tell little about them, so the picture looks at the flight itself: H.flight, and where you stood a picture ago.
// 9: you fall as one flame and a bird of fire stands up out of the ground. 20: you ride a small whirlwind, silk behind your hands.
// 28: lines of force from your head to your feet, stones that float along. 33: one dark door closes, another opens.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createFire, HEAT, TONGUES } from './view_fire.js';
import { POSE, LASTING } from './spell_pose.js';
const { sin, cos, PI, min, max, hypot, random } = Math, TAU = PI * 2;
const JADE = 0x1fb89a, FOAM = 0xe9fff7, FORCE = 0x4a35d8, PULL = 0xb9a8ff, NIGHT = 0x1c1147, DOOR = 0x8fd8ff;
const set = (row, l, k) => { for (let i = 0; i < 14; i++) if (l[i] !== null) row[i + 1] = mix(row[i + 1], l[i], k); };

//          blade         right arm      chest           weight          left arm
const UP = [null, null, -.9, .75, .9, 0, -.1, 0, 0, null, null, .9, .75, .9], OPEN = [null, null, -1.35, .12, .95, 0, .16, 0, 0, null, null, 1.35, .12, .95];
const CALM = [null, null, -.75, -.5, .8, 0, -.06, 0, 0, null, null, .75, -.5, .8], TUCK = [null, null, -.25, .3, .3, .35, .3, 0, 0, null, null, .2, .35, .3];
POSE[9] = POSE[20] = (row, a, t) => set(row, UP, smooth(t / .1)); // both arms go up like wings
POSE[28] = (row, a, t) => set(row, CALM, smooth(t / .12)); // open hands, low
POSE[33] = (row, a, t) => set(row, TUCK, smooth(t / .04) * (1 - smooth((t - .1) / .08))); // small, and out again
LASTING.push((F, row) => { const H = F?.hero; if (!H?.flight || H.action?.kind === 'swing') return; set(row, H.flight === 'hover' ? CALM : H.slam || H.flight === 'dive' && H.hover < .3 ? UP : OPEN, .85); });

export default { ids: [9, 20, 28, 33], make(kit) {
  const { V, style } = kit, fire = createFire(kit), a = V(), b = V(), c = V(), was = V(), way = V(), side = V(), line = Array.from({ length: 14 }, V);
  const silk = { l: Array.from({ length: 12 }, V), r: Array.from({ length: 12 }, V), k: 0 };
  let flight = null, slam = false, age = 0, near = false, birds = [], gusts = [], doors = [];
  // A big bird of tongues of fire that stands up out of (x, y, z), its wings open to the lens. u: 0..1 of its life.
  function bird(o) {
    const u = o.t / .85, up = smooth(min(1, u * 2.6)), open = smooth(min(1, u * 3.4)) * (1 + .25 * sin(u * 9)), gone = max(0, u - .4) / .6, n = kit.low ? 6 : 9, k = 1 - gone * gone;
    c.set(o.x, o.y + .35 + 1.5 * up + .7 * gone, o.z); side.set(kit.right.x, 0, kit.right.z).normalize();
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { // feathers: long at the tip of the wing, short at the body
      const q = (i + 1) / n, h = (1.25 - 1.5 * q) * open, l = (.45 + .75 * sin(q * 2.2)) * (.4 + .6 * open), x = .1 + .55 * q * open;
      a.copy(c).addScaledVector(side, s * x); a.y += .42 * sin(q * 2.4) * open; b.copy(a).addScaledVector(side, s * l * cos(h)); b.y += l * sin(h) * .95;
      const w = .3; style(HEAT.red, i % 2 ? HEAT.orange : HEAT.yellow, k, .2, gone * .85).beam(TONGUES[i % 3], a, b, w, w);
    }
    for (let i = -1; i < 2; i++) { a.copy(c); a.y -= .1; b.copy(a).addScaledVector(side, i * .5); b.y -= .95 * up; style(HEAT.red, HEAT.orange, k, .2, gone * .8).beam(TONGUES[i + 1], a, b, .3, .3); } // tail
    a.copy(c); a.y -= .25; b.copy(c); b.y += .8; style(HEAT.red, HEAT.yellow, k, .3, gone * .7).beam(TONGUES[0], a, b, .55, .5); b.y -= .2; style(HEAT.orange, HEAT.white, k, .4).board('dot', b, .26); // body, head
    style(HEAT.red, HEAT.orange, .3 * k, .5).board('glow', c, 3);
  }
  function land(p, kind) {
    const y = kit.ground(p.x, p.z, p.y);
    if (kind === 'fire') { birds.push({ t: 0, x: p.x, y, z: p.z }); a.set(p.x, y + .2, p.z); fire.embers(a, kit.low ? 10 : 20, 3, 4, .5); fire.smoke(a, kit.low ? 2 : 4, 1.4); }
    else { gusts.push({ t: 0, x: p.x, y, z: p.z }); for (let i = 0, n = kit.low ? 8 : 16; i < n; i++) { const h = i / n * TAU; kit.fly({ cell: i % 2 ? 'grass' : 'puff', at: a.set(p.x + sin(h) * .5, y + .12, p.z + cos(h) * .5), v: b.set(sin(h) * 5, 1.2 + random() * 1.8, cos(h) * 5), life: .6, size: .2, to: i % 2 ? .1 : .7, g: i % 2 ? 7 : 0, drag: 2.5, spin: 6, edge: i % 2 ? 0x4f8f3a : 0xcfe9df, core: i % 2 ? 0xb9e07a : 0xffffff, add: 0, alpha: .7 }); } }
  }
  const door = (p, open) => { doors.push({ t: 0, x: p.x, y: p.y, z: p.z, open }); for (let i = 0; i < (kit.low ? 5 : 10); i++) { const h = random() * TAU; kit.fly({ cell: 'shard', at: a.set(p.x + sin(h) * (open ? .2 : .8), p.y + .4 + random() * 1.2, p.z + cos(h) * (open ? .2 : .8)), v: b.set(sin(h) * (open ? 2.4 : -2.4), .4, cos(h) * (open ? 2.4 : -2.4)), life: .32, size: .16, to: .02, edge: NIGHT, core: DOOR, add: .5, spin: 8 }); } };
  function force(p, H, dt) { // 28
    const k = smooth(age / .3) * min(1, H.hover / .5), y = p.y + .95, n = kit.low ? 5 : 8, g = kit.ground(p.x, p.z, p.y - 1);
    for (let i = 0; i < n; i++) { // from above your head, wide round you, and back in under your feet
      const h = i / n * TAU + kit.age * .7, s = sin(h), d = cos(h), beat = .5 + .5 * sin(kit.age * 7 - i * 1.3), R = .95 + .12 * beat;
      for (let j = 0; j < 14; j++) { const v = j / 13 * PI, r = R * sin(v) ** 1.6; line[j].set(p.x + s * r, y + cos(v) * 1.25, p.z + d * r); }
      style(FORCE, PULL, (.4 + .5 * beat) * k, .45).ribbon('line', line, 14, x => .05 + .07 * sin(x * PI), x => .35 + .65 * sin(x * PI));
      const v = (kit.age * .9 + i * .37) % 1 * PI, r = R * sin(v) ** 1.6; style(FORCE, 0xffffff, k, .7).board('dot', a.set(p.x + s * r, y + cos(v) * 1.25, p.z + d * r), .17); // what runs along it
    }
    for (let i = 0; i < (kit.low ? 5 : 8); i++) { const h = i * 2.4 - kit.age * 1.1, r = .75 + .5 * noise(i), q = .16 + .12 * noise(i + 5); style(0x3b3552, 0xb7aecb, k, 0).board('b_rock', a.set(p.x + sin(h) * r, mix(g + .1, p.y - .1 + .35 * noise(i + 9) + .08 * sin(kit.age * 3 + i), smooth(age / .6)), p.z + cos(h) * r), q, q, h); }
    for (let i = 0; i < 2; i++) { const u = (kit.age * .8 + i / 2) % 1; style(FORCE, PULL, .75 * k * sin(u * PI), .4).flat('ring', p.x, g, p.z, .35 + .75 * (1 - u), 0, .05); } // rings that run inwards: it pulls you up from the ground
  }
  function whirl(p, H, dt) { // 20
    const k = smooth(age / .25) * (H.slam ? 1 : min(1, H.hover / .3)), g = kit.ground(p.x, p.z, p.y - 1), tall = max(.3, p.y - g), rows = kit.low ? 4 : 6;
    for (let i = 0; i < rows; i++) { const u = (i + kit.age * 2.2 % 1) / rows, r = .2 + .62 * u * u + .1, y = g + tall * u; for (const s of [0, PI]) { const h = kit.age * 9 + i * 1.3 + s; for (let j = 0; j < 9; j++) { const q = h + j / 8 * 2.5; line[j].set(p.x + sin(q) * r, y + j * .012, p.z + cos(q) * r); } style(JADE, FOAM, .85 * k * min(1, (1 - u) * 5 + .5) * min(1, u * 5), .3).ribbon('streak', line, 9, x => .05 + .15 * u * sin(x * PI) + .03); } }
    style(JADE, FOAM, .5 * k, .3).flat('glow', p.x, g, p.z, .8);
    silk.k = k;
  }
  function trails(dt) { // the silk behind your hands remembers where they were
    for (const w of ['l', 'r']) { const s = silk[w]; kit.palm(a, w); if (age < .05) for (const q of s) q.copy(a); s[0].copy(a); for (let i = 1; i < 12; i++) { s[i].lerp(s[i - 1], 1 - Math.exp(-dt * 26)); s[i].y += sin(kit.age * 8 + i * .8) * dt * .25; way.copy(s[i]).sub(s[i - 1]); const l = way.length(), m = .13; if (l > m) s[i].copy(s[i - 1]).addScaledVector(way, m / l); else if (l < .1) { s[i].x -= sin(kit.p.yaw || 0) * dt * 1.6; s[i].z -= cos(kit.p.yaw || 0) * dt * 1.6; } }
      style(JADE, FOAM, .95 * silk.k, .12).ribbon('silk', s, 12, x => .2 * (1 - x * .5) * min(1, x * 6 + .3), x => 1 - x * .6); }
  }
  return {
    event(ev) { if (ev.skill === 33 && ev.stage === 'wind') near = true; if (ev.skill === 28 && ev.stage === 'wind') gusts.push({ t: 0, x: ev.to?.x ?? kit.p.x, y: kit.p.y, z: ev.to?.z ?? kit.p.z, pull: true }); },
    step(F, dt, H) {
      const p = kit.p, now = H.flight || null;
      kit.as(33); if (near) { const d = hypot(p.x - was.x, p.z - was.z); if (d > .5) { door(was, false); door(p, true); near = false; } else if (H.action?.skill !== 33) near = false; }
      was.set(p.x, p.y, p.z);
      kit.as(flight === 'dive' ? 9 : 20); if (now !== flight) { if (!now && flight !== 'hover' && (flight === 'dive' || slam)) land(p, flight === 'dive' ? 'fire' : 'wind'); if (now) age = 0; flight = now; slam = false; } else if (now) age += dt; if (H.slam) slam = true;
      kit.as(28); if (now === 'hover') force(p, H, dt);
      kit.as(20); if (now === 'glide') { if (H.slam) { a.set(p.x, p.y + 2.4, p.z); b.set(p.x, p.y, p.z); style(JADE, FOAM, .9, .3).beam('streak', a, b, .3, 1.3, 0, 1, 1, 0); } whirl(p, H, dt); trails(dt); }
      kit.as(9); if (now === 'dive') { // first a spring of sparks, then one falling flame with you in its heart
        const down = H.hover < .34, n = kit.low ? 7 : 12; way.set(-sin(p.yaw || 0) * .35, down ? .9 : -.7, -cos(p.yaw || 0) * .35);
        for (let i = 0; i < n; i++) { const q = kit.age * 3.4 + i / n, u = q % 1, h = noise(i + Math.floor(q) * 3) * TAU, r = .34 * (1 - .5 * u); a.set(p.x + sin(h) * r, p.y + (down ? .1 + 1.5 * u : .8 - 1.1 * u), p.z + cos(h) * r); fire.tongue(i, a, down ? .75 : .5, u, 1, way); }
        kit.bone(c, 'chest'); style(HEAT.orange, HEAT.yellow, .55, .8).board('glow', c, 2.4); kit.light(HEAT.orange, 1.2, b.set(p.x, p.y - .4, p.z)); if (random() < dt * 50) fire.embers(c, 1, .7, .8);
      }
      for (const o of birds) { o.t += dt; const u = o.t / .85; bird(o);
        const r = 2.8 * (1 - (1 - min(1, o.t / .2)) ** 2), off = clamp((o.t - .16) / .5), n = kit.low ? 14 : 24; if (off < 1) for (let i = 0; i < n; i++) { const s = noise(i * 3.7), h = (i + s * .6) / n * TAU, d = r - s * .3; a.set(o.x + sin(h) * d, 0, o.z + cos(h) * d); a.y = kit.ground(a.x, a.z, o.y) - .05; fire.tongue(i, a, .5 + .3 * s, clamp(.1 + off * .85), 1, null); }
        style(HEAT.red, HEAT.orange, .55 * max(0, 1 - u), .4).flat('glow', o.x, o.y, o.z, 3.1); }
      birds = birds.filter(o => o.t < .85);
      for (const o of gusts) { o.t += dt; const u = o.t / .4; kit.as(o.pull ? 28 : 20); if (o.pull) { style(FORCE, PULL, 1 - u, .5).flat('ring', o.x, o.y, o.z, .3 + 1.6 * (1 - u), 0, .06); continue; }
        const r = 2.8 * (1 - (1 - min(1, u)) ** 2.4); for (let i = 0; i < 2; i++) style(JADE, FOAM, 1 - u, .3).hoop('air', o.x, o.y, o.z, max(.05, r * (1 - i * .35) - .7), r * (1 - i * .35), { times: 3, from: kit.age * (i ? -5 : 5), h0: .06, h1: .3 }); }
      gusts = gusts.filter(o => o.t < .4);
      kit.as(33); for (const o of doors) { o.t += dt; const u = o.t / .34, wide = o.open ? (u < .3 ? smooth(u / .3) : 1 - smooth((u - .3) / .7)) : 1 - smooth(u), h = 2.15; a.set(o.x, o.y + 1, o.z);
        style(NIGHT, 0x3a2a86, .95, 0).board('dot', a, 1.25 * wide + .05, h); style(DOOR, 0xffffff, 1, .4).board('ring', a, 1.35 * wide + .07, h * 1.08); if (!o.open) style(DOOR, 0xffffff, u, .7).board('dot', a, .07, h * 1.2 * (1 - max(0, u - .6) * 2.4)); }
      doors = doors.filter(o => o.t < .34);
    },
    clear() { birds = []; gusts = []; doors = []; flight = null; slam = near = false; silk.k = 0; },
  };
} };
