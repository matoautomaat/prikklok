// The four that carry only yourself: 9 Phoenix Dive · 20 Skyflight · 28 Magnet Float · 33 Short Leap. When and where: rt_magic.js.
// The rules tell little about them, so the picture looks at the flight itself: H.flight, and where you stood a picture ago.
// 9: your body turns into a bird of fire (spirit_phoenix.js), rises, folds its wings and dives; out of the flames you stand up again, first on one knee. 20: you ride a small whirlwind, silk behind your hands.
// 28: lines of force from your head to your feet, stones that float along. 33: one dark door closes, another opens.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createFire, HEAT } from './view_fire.js';
import { POSE, LASTING, KNEEL } from './spell_pose.js';
import { createPhoenix } from './spirit_phoenix.js';
import { createBurst } from './spell_burst.js';
import { petals } from './view_spell_1_fire.js';
const { sin, cos, PI, min, max, hypot, random } = Math, TAU = PI * 2;
const JADE = 0x1fb89a, FOAM = 0xe9fff7, FORCE = 0x4a35d8, PULL = 0xb9a8ff, NIGHT = 0x1c1147, DOOR = 0xb48cff;
const set = (row, l, k) => { for (let i = 0; i < 14; i++) if (l[i] !== null) row[i + 1] = mix(row[i + 1], l[i], k); };

//          blade         right arm      chest           weight          left arm
const UP = [null, null, -.9, .75, .9, 0, -.1, 0, 0, null, null, .9, .75, .9], OPEN = [null, null, -1.35, .12, .95, 0, .16, 0, 0, null, null, 1.35, .12, .95];
const CALM = [null, null, -.75, -.5, .8, 0, -.06, 0, 0, null, null, .75, -.5, .8], TUCK = [null, null, -.25, .3, .3, .35, .3, 0, 0, null, null, .2, .35, .3];
POSE[9] = POSE[20] = (row, a, t) => set(row, UP, smooth(t / .1)); // both arms go up like wings
POSE[28] = (row, a, t) => set(row, CALM, smooth(t / .12)); // open hands, low
POSE[33] = (row, a, t) => set(row, TUCK, smooth(t / .04) * (1 - smooth((t - .1) / .08))); // small, and out again
const KNEE = [-.9, -.75, -.7, -.35, .85, .05, .5, 0, 0, .43, .04, .35, -.95, .9], STAND = .55; export const rose = new WeakMap(); // 9: down on one knee, one hand on the ground; F -> seconds since the strike
LASTING.push((F, row) => { const t = F && rose.has(F) ? rose.get(F) : 9; const k = t < STAND && !F.hero.action && !F.hero.flight ? 1 - smooth((t - .24) / (STAND - .24)) : 0; if (k) { set(row, KNEE, k); KNEEL.set(F, k); } else if (t < 9 && KNEEL.has(F)) KNEEL.delete(F); });
LASTING.push((F, row) => { const H = F?.hero; if (!H?.flight || H.action?.kind === 'swing') return; set(row, H.flight === 'hover' ? CALM : H.slam || H.flight === 'dive' && H.hover < .3 ? UP : OPEN, .85); });

export default { ids: [9, 20, 28, 33], make(kit) {
  const { V, style } = kit, fire = createFire(kit), a = V(), b = V(), c = V(), was = V(), way = V(), side = V(), line = Array.from({ length: 14 }, V);
  const silk = { l: Array.from({ length: 12 }, V), r: Array.from({ length: 12 }, V), k: 0 };
  const show = createBurst(kit); let flight = null, slam = false, age = 0, near = false, birds = [], gusts = [], doors = [], phoenix = null;
  function land(p, kind, F) {
    const y = kit.ground(p.x, p.z, p.y);
    if (kind === 'fire') { if (kit.you.root) kit.you.root.visible = true; birds.push({ t: 0, x: p.x, y, z: p.z, yaw: p.yaw || 0 }); a.set(p.x, y, p.z); show.open(9, a, 2.8, { h: 1.5, inner: .9, flash: .22, life: 1.8, bits: 8 }); if (kit.art) petals(kit.art, a, 2.8, 'fire', { low: kit.low, h: .85, ground: kit.ground, right: kit.right, inner: false }); for (const e of F.enemies || []) if (e.hp > 0 && hypot(e.x - p.x, e.z - p.z) < 3) show.mark(9, e, .9); a.y = y + .2; fire.embers(a, kit.low ? 10 : 20, 3, 4, .5); fire.smoke(a, kit.low ? 2 : 4, 1.4); }
    else { gusts.push({ t: 0, x: p.x, y, z: p.z }); show.open(20, a.set(p.x, y, p.z), 2.7, { h: 1.7, inner: .6, life: 1.7, bits: 8 }); for (const e of F.enemies || []) if (e.hp > 0 && hypot(e.x - p.x, e.z - p.z) < 3 + kit.broad(e)) show.mark(20, e, .8); for (let i = 0, n = kit.low ? 8 : 16; i < n; i++) { const h = i / n * TAU; kit.fly({ cell: i % 2 ? 'grass' : 'puff', at: a.set(p.x + sin(h) * .5, y + .12, p.z + cos(h) * .5), v: b.set(sin(h) * 5, 1.2 + random() * 1.8, cos(h) * 5), life: .6, size: .2, to: i % 2 ? .1 : .7, g: i % 2 ? 7 : 0, drag: 2.5, spin: 6, edge: i % 2 ? 0x4f8f3a : 0xcfe9df, core: i % 2 ? 0xb9e07a : 0xffffff, add: 0, alpha: .7 }); } }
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
      const p = kit.p, now = H.flight || null; if (rose.has(F)) rose.set(F, rose.get(F) + dt);
      kit.as(33); if (near) { const d = hypot(p.x - was.x, p.z - was.z); if (d > .5) { door(was, false); door(p, true); near = false; } else if (H.action?.skill !== 33) near = false; }
      was.set(p.x, p.y, p.z);
      kit.as(flight === 'dive' ? 9 : 20); if (now !== flight) { if (!now && flight !== 'hover' && (flight === 'dive' || slam)) { if (flight === 'dive') rose.set(F, 0); land(p, flight === 'dive' ? 'fire' : 'wind', F); } if (now) age = 0; flight = now; slam = false; } else if (now) age += dt; if (H.slam) slam = true;
      kit.as(28); if (now === 'hover') force(p, H, dt);
      kit.as(20); if (now === 'glide') { if (H.slam) { a.set(p.x, p.y + 2.4, p.z); b.set(p.x, p.y, p.z); style(JADE, FOAM, .9, .3).beam('streak', a, b, .3, 1.3, 0, 1, 1, 0); } whirl(p, H, dt); trails(dt); }
      kit.as(9); const A = H.action; if (A?.skill === 9 && !A.paid && !now) { const u = clamp(A.t / max(.01, A.contact)), n = kit.low ? 5 : 9; for (let i = 0; i < n; i++) { const h = i / n * TAU + kit.age * 5, q = (kit.age * 4 + i * .37) % 1; a.set(p.x + sin(h) * .4, p.y + 1.1 * q * u, p.z + cos(h) * .4); fire.tongue(i, a, .75 * u, q * .8, u, null); } } // flames close round you
      if (F.stats?.skills?.includes(9) || now === 'dive') phoenix ||= createPhoenix(kit.scene);
      if (now === 'dive' && phoenix) { // you are the bird: nobody else is to be seen
        phoenix.step(dt, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }, { age, left: H.hover, fore: F.primary?.boss ? 2.6 : 0 }); if (kit.you.root && !kit.w?.look?.isWaiting?.(phoenix.mesh)) kit.you.root.visible = false;
        const down = H.hover < .25, n = kit.low ? 2 : 4; way.set(-sin(p.yaw || 0) * .3, down ? .9 : -.5, -cos(p.yaw || 0) * .3);
        for (const w of [-1, 1]) { phoenix.tip(b, w); for (let i = 0; i < n; i++) { const u = (kit.age * 4 + i / n + (w > 0 ? .2 : 0)) % 1; a.copy(b).addScaledVector(way, u * .5); fire.tongue(i + (w > 0 ? 3 : 0), a, .34, u, .9, way); } }
        phoenix.tail(b); for (let i = 0; i < n + 1; i++) { const u = (kit.age * 3.6 + i / (n + 1)) % 1; a.copy(b).addScaledVector(way, u * .6); fire.tongue(i, a, .42, u, .9, way); }
        if (age < .16) { a.set(p.x, p.y + .9, p.z); style(HEAT.orange, HEAT.white, 1 - age / .16, .8).board('glow', a, 2.3); } // the change itself
        if (down) { a.set(p.x, p.y + 2.4, p.z); b.set(p.x, p.y + .3, p.z); style(HEAT.red, HEAT.yellow, .7, .6).beam('streak', a, b, .15, 1.1, 0, 1, 1, 0); }
        a.set(p.x, p.y + 1, p.z); style(HEAT.red, HEAT.orange, .28, .7).board('glow', a, 3.6); kit.light(HEAT.orange, 1.2, b.set(p.x, p.y + .4, p.z)); if (random() < dt * 45) { phoenix.tail(c); fire.embers(c, 1, .7, .4); }
      } else if (phoenix && !birds.length) phoenix.clear();
      for (const o of birds) { o.t += dt; const u = o.t / .85; if (phoenix) phoenix.step(dt, o, { age: 1, left: 0, gone: min(1, o.t / .26) }); // its fire opens over you and is gone
        style(HEAT.red, HEAT.orange, .55 * max(0, 1 - u), .4).flat('glow', o.x, o.y, o.z, 3.1); }
      birds = birds.filter(o => o.t < .85); show.step(dt); kit.as(20);
      for (const o of gusts) { o.t += dt; const u = o.t / .4; kit.as(o.pull ? 28 : 20); if (o.pull) { style(FORCE, PULL, 1 - u, .5).flat('ring', o.x, o.y, o.z, .3 + 1.6 * (1 - u), 0, .06); continue; }
        const r = 2.8 * (1 - (1 - min(1, u)) ** 2.4); for (let i = 0; i < 2; i++) style(JADE, FOAM, 1 - u, .3).hoop('air', o.x, o.y, o.z, max(.05, r * (1 - i * .35) - .7), r * (1 - i * .35), { times: 3, from: kit.age * (i ? -5 : 5), h0: .06, h1: .3 }); }
      gusts = gusts.filter(o => o.t < .4);
      kit.as(33); for (const o of doors) { o.t += dt; const u = o.t / .34, wide = o.open ? (u < .3 ? smooth(u / .3) : 1 - smooth((u - .3) / .7)) : 1 - smooth(u), h = 2.15; a.set(o.x, o.y + 1, o.z);
        style(NIGHT, 0x3a2a86, .95, 0).board('dot', a, 1.25 * wide + .05, h); style(DOOR, 0xffffff, 1, .4).board('ring', a, 1.35 * wide + .07, h * 1.08); if (!o.open) style(DOOR, 0xffffff, u, .7).board('dot', a, .07, h * 1.2 * (1 - max(0, u - .6) * 2.4)); }
      doors = doors.filter(o => o.t < .34);
    },
    clear() { show.clear(); birds = []; gusts = []; doors = []; flight = null; slam = near = false; silk.k = 0; phoenix?.clear(); },
    dispose() { phoenix?.dispose(); phoenix = null; },
  };
} };
