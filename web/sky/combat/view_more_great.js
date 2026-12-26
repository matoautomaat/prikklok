// The three greatest spells in the picture: 47 Sky Hand · 48 Tide Dragon · 49 Cold Lines. When and where: rt_does_two.js; tools and marks: spell_kit.js;
// the lens: spell_scene.js; the dragon: spell_dragon.js; see-through doubles: spell_doubles.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
import { createDragon } from './spell_dragon.js';
import { createDoubles } from './spell_doubles.js';
const { sin, cos, PI, min, max, exp, abs } = Math, TAU = PI * 2, K = 1 / 60;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t / K - a) / (b - a)), bump = (t, a, b) => { const u = clamp((t / K - a) / (b - a)); return sin(u * PI); };
//            blade        right arm      chest          weight          left arm
const HOME = [0, .5,  .3, -.5, .25,  -.19, .14, .02,  .012, .06, 0,  .4, -.4, .26];

// ------------------------------------------------------------ the body
const L = SPELLS[47], up47 = t => { const n = t / K; return n < 14 ? -.12 * smooth(n / 12) : n < L.slam ? mix(-.12, 3.1, smooth((n - 14) / 38)) + .07 * sin(t * 3.1) * smooth((n - 40) / 10) : 3.1 * max(0, 1 - ((n - L.slam) / 24) ** 2); };
POSE[47] = (row, a, t) => {
  set(row, [-.6, -.5, -.7, -.9, .6, 0, .42, 0, 0, .3, 0, .7, -.9, .6], span(t, 0, 11)); // gather
  set(row, [-1.5, -.55, -1.35, -.55, .9, 0, -.12, 0, 0, 0, 0, 1.35, -.5, .9], span(t, 13, 28)); // rise, arms wide and low
  set(row, [-1.7, -.5, -1.5, -.4, .8, .28, -.16, .04, 0, 0, 0, .25, -.15, .85], span(t, 44, 58)); // the open hand below them
  const lift = span(t, 58, 80); set(row, [-1.8, -.45, -1.55, -.35, .8, .1, -.26, .05, 0, 0, 0, .18, 1.32, 1], lift); row[13] += .03 * sin(t * 23) * lift;
  set(row, [-1.2, .2, -1.1, .1, .7, .45, -.3, .1, 0, 0, 0, .5, 1.5, .8], span(t, 101, 110)); // draws back
  set(row, [-2.2, -.4, -1.7, -.5, .85, -.55, .62, -.08, 0, .1, .08, -.1, -.85, 1], span(t, 111, 117)); // and throws them down
  set(row, [-1.9, -.7, -1.35, -.75, .8, -.25, .5, 0, 0, .34, .06, .3, -1.1, .9], span(t, 126, 136)); set(row, HOME, span(t, 146, 166));
};
BONES[47] = (B, a, t, w, q) => { // the whole figure goes up; the legs hang, one knee drawn up
  const h = up47(t), air = w * smooth(h / .6), n = t / K; B.hips.position.y += h * w; if (h <= 0) return; const down = smooth((n - L.slam) / 8);
  q.turn(B.thigh_l, q.X, -.62 * air); q.turn(B.shin_l, q.X, 1.05 * air); q.turn(B.thigh_r, q.X, mix(.12, -.35, down) * air); q.turn(B.shin_r, q.X, mix(.35, .8, down) * air); q.turn(B.foot_l, q.X, .55 * air); q.turn(B.foot_r, q.X, .65 * air); q.turn(B.head, q.X, .22 * air * smooth((n - 36) / 14));
};
const D = SPELLS[48];
POSE[48] = (row, a, t) => {
  set(row, [-1.2, -.7, -1, -.8, .6, -.35, .24, 0, .02, .16, -.04, .5, -.4, .4], span(t, 0, 10));
  set(row, [-.35, 1.42, -.4, 1.05, .92, -.12, -.16, .04, .01, .06, -.03, -.15, .75, .5], span(t, 12, 30)); row[2] += .03 * sin(t * 31) * span(t, 30, 50); // blade to the sky, light runs up it
  set(row, [-2.5, .9, -1.9, .6, .8, -.95, -.05, .14, .045, .14, -.12, .35, -.1, .4], span(t, 44, 54)); // far back
  set(row, [1.5, -.35, 1.05, -.2, .98, .7, .36, -.12, -.04, .22, .16, 1.9, -.2, .7], span(t, 55, 62)); // the slash
  set(row, [.2, .1, .1, .05, 1, -.1, .2, 0, -.01, .12, .1, 1.5, -.3, .6], span(t, D.slash + 26, D.slash + 36)); set(row, HOME, span(t, 94, 104)); // the point follows it
};
const Z = SPELLS[49], OVER = Z.rush + Z.strokes * Z.each, BURST = OVER + Z.still;
POSE[49] = (row, a, t) => {
  const n = t / K;
  set(row, [2.5, -.35, 1.15, -.62, .5, .62, .72, 0, 0, .4, -.02, 1.05, -.8, .35], span(t, 0, 16)); row[7] += .02 * sin(t * 43) * span(t, 22, 48); // deep down, the blade at the hip
  if (n >= Z.rush && n < OVER) { const i = ((n - Z.rush) / Z.each) | 0, u = (n - Z.rush) % Z.each / 5, s = i % 2 ? 1 : -1; set(row, [mix(-1.9, 1.6, u) * s, .1, mix(-1.35, 1.1, u) * s, -.15, .98, mix(-.6, .65, u) * s, .6, .12 * s, 0, .3, .16, 1.2, -.5, .6]); }
  if (n >= OVER) { set(row, [1.75, -.12, 1.35, -.1, 1, .72, .5, -.1, -.03, .3, .16, 1.9, -.35, .7]); // quite still
    set(row, [1.5, -.75, 1.1, -.7, .7, .3, .42, 0, 0, .36, .04, .7, -.6, .4], span(t, BURST + 2, BURST + 20)); // on one knee
    set(row, [2.7, -.55, 1.2, -.55, .32, .42, .3, 0, 0, .34, .02, .95, -.75, .32], span(t, BURST + 24, BURST + 46)); set(row, HOME, span(t, 206, 232)); } // the blade goes home
};
BONES[49] = (B, a, t, w, q) => {
  const n = t / K, run = w * (n >= Z.rush && n < BURST ? 1 : 0), knee = w * span(t, BURST, BURST + 16) * (1 - span(t, 204, 226));
  if (run) { q.turn(B.thigh_l, q.X, -.75 * run); q.turn(B.shin_l, q.X, .75 * run); q.turn(B.thigh_r, q.X, .75 * run); q.turn(B.shin_r, q.X, .3 * run); q.turn(B.head, q.X, -.25 * run); }
  if (knee > .01) { B.hips.position.y -= .1 * knee; q.turn(B.thigh_l, q.X, -.75 * knee); q.turn(B.shin_l, q.X, .72 * knee); q.turn(B.thigh_r, q.X, .3 * knee); q.turn(B.shin_r, q.X, 1.25 * knee); q.turn(B.foot_r, q.X, .5 * knee); q.turn(B.head, q.X, .22 * knee); }
};

export default { ids: [47, 48, 49], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), grip = V(), tip = V(), dragon = createDragon(kit), doubles = createDoubles(kit, 8);
  let rings = [], lines = [], field = null, held = null, flash = 0, burst = 0, cold = 0, was = 0;
  const wind = [], path = Array.from({ length: 15 }, V);
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(13 + k); };
  const mark = (x, y, z, r, edge, core, life = 1.5) => rings.push({ id: kit.now, x, y, z, r, edge, core, life, t: 0 });
  // A ring that runs out fast and then stays on the ground until it has cooled.
  function ground(dt) {
    for (let i = rings.length; i--;) { const m = rings[i]; m.t += dt; if (m.t > m.life) { rings.splice(i, 1); continue; } kit.as(m.id);
      const out = 1 - exp(-m.t * 9), k = 1 - smooth((m.t - m.life * .45) / (m.life * .55)), r = m.r * out;
      kit.style(m.edge, m.core, .95 * k, .45, .25 * (1 - k)).hoop('wave', m.x, m.y, m.z, r * .74, r, { times: 5, h0: .04, h1: .06 + .35 * max(0, 1 - m.t * 5) });
      kit.style(m.edge, m.core, .5 * k, .5).hoop('line', m.x, m.y, m.z, r * .4, r * .46, { times: 3 }); if (m.t < .5) kit.style(m.edge, m.core, .6 * (1 - m.t / .5), .5).flat('glow', m.x, m.y, m.z, m.r * .8); }
  }
  const dust = (x, y, z, n, v, edge = 0xb8a88a, core = 0xf4ecd8) => { for (let i = 0; i < n; i++) { const q = i / n * TAU + noise(i); kit.fly({ cell: 'puff', at: a.set(x + sin(q) * .4, y + .15, z + cos(q) * .4), v: b.set(sin(q) * v, .5 + noise(i + 3), cos(q) * v), life: .6 + noise(i) * .4, size: .5, to: 1.2, edge, core, add: .1, alpha: .5, drag: 3 }); } };

  // ---- 47
  function sky(F, act, t, dt) {
    const p = kit.p, n = t / K, y = kit.ground(p.x, p.z, p.y), gold = 0xffc24a, pale = 0xfff6d8, rise = smooth((n - 12) / 20) * (1 - smooth((n - 122) / 14));
    if (n < 24) { const u = n / 24; kit.style(gold, pale, .8 * sin(u * PI), .5).hoop('wave', p.x, y, p.z, mix(2.6, .5, u), mix(3.2, .8, u), { times: 5 }); }
    kit.palm(d, 'l'); const lift = smooth((n - 50) / 10) * (1 - smooth((n - L.land) / 6));
    if (rise > .01) { // a pillar of air under you
      kit.bone(b, 'hips'); a.set(p.x, y + .05, p.z); c.set(b.x, max(y + .2, b.y - .5), b.z); kit.style(gold, pale, .5 * rise, .6).beam('shaft', a, c, 1.7, .9); kit.style(gold, pale, .5 * rise, .5).flat('glow', p.x, y, p.z, 1.9);
      for (let i = 0; i < (kit.low ? 2 : 3); i++) { const u = (kit.age * 1.1 + i / 3) % 1, h = u * max(.2, c.y - y); kit.style(gold, pale, .75 * rise * sin(u * PI), .5).hoop('line', p.x, y + h, p.z, .55 + .3 * u, .68 + .3 * u, { times: 2, from: kit.age * 6 + i, arc: 4.4 }); }
      if (noise(kit.age * 61) > .5) kit.fly({ cell: 'leafy', at: a.set(p.x + (noise(kit.age * 7) - .5) * 2, y + .1, p.z + (noise(kit.age * 9) - .5) * 2), v: b.set(0, 3.2, 0), life: .9, size: .13, to: .04, edge: gold, core: pale, add: .5, spin: 5 });
      kit.light(gold, .5 * rise, a.set(p.x, y + 1, p.z));
    }
    if (lift > .01) { const s = 1 + .1 * sin(kit.age * 24); kit.style(gold, 0xffffff, lift, .6).board('star', d, 1.25 * s, undefined, kit.age * .7); kit.style(gold, pale, .7 * lift, .7).board('glow', d, 2.1); }
    if (n >= L.grab && n < L.land && act.list) for (const e of act.list) { if (!e.hp) continue;
      kit.chest(a, e); const gy = kit.ground(e.x, e.z, e.y), r = max(.6, kit.broad(e) * 1.5), up = clamp((e.lift || 0) / 2.7), fall = n >= L.slam;
      kit.style(gold, pale, .85 * lift, .5).flat('ring', e.x, gy, e.z, r * (1.15 - .2 * up), kit.age * 2); kit.style(0x201408, 0x201408, .32 * up, 0).flat('glow', e.x, gy, e.z, r);
      for (let i = 0; i < 2; i++) { const h = (e.lift || 0) + kit.tall(e) * (.1 + .5 * i); kit.style(gold, pale, .85 * lift, .5).hoop('line', e.x, gy + h, e.z, r * .95, r * 1.12, { times: 1, from: kit.age * (i ? -7 : 8), arc: 4.2 }); }
      kit.style(gold, pale, .35 * lift, .6).beam('line', d, a, .05, .16); kit.tint(e, 0xffe2a0, .2 * lift);
      if (fall) { b.copy(a); b.y += 2.4; kit.style(gold, 0xffffff, .9, .5).beam('streak', a, b, r * 1.5, r * .5); }
    }
  }
  // ---- 48
  function tide(act, t) {
    const n = t / K, k = span(t, 14, 40) * (1 - span(t, 60, 72)), p = kit.p, y = kit.ground(p.x, p.z, p.y); if (k < .01) return;
    const some = kit.blade(grip, tip); if (!some) { kit.palm(grip, 'r'); tip.copy(grip); tip.y += .8; }
    kit.style(0x0b7fc0, 0xe8ffff, k, .6).beam('line', grip, tip, .16, .3); kit.style(0x12a0dc, 0xffffff, .8 * k, .6).board('star', tip, .9 + .2 * sin(kit.age * 21), undefined, kit.age); kit.light(0x4ad4ff, .9 * k, tip);
    for (let j = 0; j < (kit.low ? 2 : 3); j++) { for (let i = 0; i < 15; i++) { const u = i / 14, q = j * TAU / 3 + u * 4.2 - kit.age * 5, r = mix(1.7, .12, u); c.copy(tip); path[i].set(mix(p.x, c.x, u) + sin(q) * r, mix(y + .15, c.y, u ** 1.4), mix(p.z, c.z, u) + cos(q) * r); } kit.style(0x0b7fc0, 0xc8faff, .85 * k, .45).ribbon('silk', path, 15, u => .5 * sin(min(1, u * 1.1 + .06) * PI) + .05, u => sin(u * PI) ** .5); } // water climbs to the point
    kit.style(0x0b7fc0, 0xb8f6ff, .7 * k, .45).hoop('scallop', p.x, y, p.z, 1.2, 1.9, { times: 7, from: kit.age });
    if (n > 55 && n < 66) wind.push(tip.clone());
  }
  // ---- 49
  function frost(F, act, t, dt) {
    const p = kit.p, n = t / K, y = kit.ground(p.x, p.z, p.y), ice = 0x58b8ff, pale = 0xf4fdff, k = span(t, 10, 34) * (1 - span(t, Z.rush, Z.rush + 8));
    if (k > .01) {
      kit.bone(d, 'hips'); for (let i = 0; i < (kit.low ? 7 : 12); i++) { const q = i * 2.399, f = .5 + .5 * noise(i + Math.floor(kit.age * 14)), r = (1.1 + 1.5 * f) * k; a.set(p.x + sin(q) * .35, y + .05, p.z + cos(q) * .35); b.set(p.x + sin(q) * r, y + .3 + 1.9 * f * k, p.z + cos(q) * r); kit.style(ice, pale, .8 * f * k, .6).beam('streak', a, b, .34, .06); }
      kit.style(ice, pale, .8 * k, .5).flat('star', p.x, y, p.z, 2.4 * k, kit.age * .3); kit.style(ice, pale, .7 * k, .6).board('glow', d, 3.2 * k); kit.light(0x9fe0ff, k, a.set(p.x, y + .2, p.z), .25 * k);
      if (kit.blade(grip, tip)) { kit.style(ice, 0xffffff, k, .6).beam('line', grip, tip, .12, .16); kit.style(ice, 0xffffff, k, .6).board('b_star', grip, .7 + .2 * sin(kit.age * 30)); }
      if (noise(kit.age * 47) > .35) kit.fly({ cell: 'shard', at: a.set(p.x + (noise(kit.age * 7) - .5) * 3, y + .05, p.z + (noise(kit.age * 11) - .5) * 3), v: b.set(0, 1.6 + noise(kit.age), 0), life: .7, size: .12, to: .03, edge: ice, core: pale, add: .4, spin: 3 });
    }
    if (n > BURST + 40 && was <= BURST + 40 && kit.blade(grip, tip)) { flash = .25; } was = n;
    if (flash > 0) { kit.hand(a, 'r'); kit.style(ice, 0xffffff, flash * 4, .6).board('b_star', a, 1.1 * (1 - flash)); flash -= dt; }
  }
  function strokes(dt) {
    for (let i = lines.length; i--;) { const l = lines[i]; l.t += dt; if (l.open) l.o += dt; if (l.o > .55 || l.t > 2.5) { lines.splice(i, 1); continue; }
      const grow = min(1, l.t / .07), o = l.open ? l.o / .55 : 0, wide = l.open ? .75 * sin(min(1, o * 1.6 + .25) * PI * .75) + .05 : mix(.42, .1, min(1, l.t / .2)), k = l.open ? 1 - o * o : .92;
      a.copy(l.a); b.copy(l.a).lerp(l.b, grow); kit.style(0x2c8cf0, 0xffffff, k, .55, .4 * o).beam('b_cut', a, b, wide * 1.5); kit.style(0x9fe0ff, 0xffffff, k, .6).beam('line', a, b, wide * .35); }
  }
  return {
    event(ev, F) {
      const p = F.player, s = ev.stage, y = kit.ground(ev.at.x, ev.at.z, ev.at.y);
      if (ev.skill === 47) {
        if (s === 'start') dust(p.x, y, p.z, 7, 2.6);
        if (s === 'pulse') { mark(p.x, y, p.z, ev.reach * .8, 0xffb030, 0xfff4cc, .9); shake(1.4); }
        if (s === 'peak') { mark(p.x, y, p.z, ev.reach, 0xf08a18, 0xfff0c0, 2.4); shake(9); }
        if (s === 'land') { mark(ev.at.x, y, ev.at.z, 2.1, 0xff9a20, 0xffffff, 2.6); dust(ev.at.x, y, ev.at.z, kit.low ? 5 : 9, 3.2); kit.style(0xffb030, 0xffffff); for (let i = 0; i < (kit.low ? 3 : 6); i++) { const q = i * 2.399; kit.fly({ cell: 'b_rock', at: a.set(ev.at.x, y + .1, ev.at.z), v: b.set(sin(q) * 2.4, 4 + noise(i) * 2, cos(q) * 2.4), life: .8, size: .2, to: .12, edge: 0x6a5a48, core: 0xd8c8a8, add: 0, g: 13, spin: 7, floor: y }); } }
      }
      if (ev.skill === 48) {
        if (s === 'pulse') { if (!kit.blade(grip, tip)) kit.palm(tip, 'r'); dragon.begin(tip, ev.rank); held = F.fields.find(f => f.kind2 === 'dragon') || null; mark(p.x, y, p.z, 3.4, 0x1090d0, 0xe0ffff, 1.2); shake(3); }
        if (s === 'land') { mark(ev.at.x, y, ev.at.z, 2, 0x1090d0, 0xe8ffff, 1.6); shake(3.4); const e = kit.byId(ev.targets[0]); if (e) kit.chest(d, e); else d.set(ev.at.x, y + .8, ev.at.z); kit.fly({ cell: 'star', at: d, life: .24, size: 2, to: 2.8, edge: 0x28b8f0, core: 0xffffff, add: .7 }); for (let i = 0; i < (kit.low ? 7 : 14); i++) { const q = i * 2.399; kit.fly({ cell: 'drop', at: d, v: b.set(sin(q) * 3.2, 2.5 + noise(i) * 3, cos(q) * 3.2), life: .7, size: .17, to: .06, edge: 0x1c9ad8, core: 0xe8ffff, add: .5, g: 11, floor: y }); } }
        if (s === 'end') { held = null; dragon.leave(); }
      }
      if (ev.skill === 49) {
        if (s === 'pulse') { const f = ev.from, h = .95 + .32 * (noise(ev.n * 5) - .5); a.set(ev.at.x - f.x, 0, ev.at.z - f.z); const l = a.length() || 1; a.multiplyScalar(1.1 / l); doubles.leave({ life: 1.5, color: 0x4aa8ff, k: .95 }); lines.push({ a: V().set(f.x - a.x, f.y + h, f.z - a.z), b: V().set(ev.at.x + a.x, ev.at.y + h + .25 * (ev.n % 2 ? 1 : -1), ev.at.z + a.z), t: 0, o: 0, open: false }); }
        if (s === 'peak') { for (const l of lines) l.open = true; shake(8); mark(p.x, y, p.z, 4.2, 0x3a9cf0, 0xffffff, 1.7);
          for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(d, e); kit.fly({ cell: 'star', at: d, life: .3, size: 2.2, to: 3.2, edge: 0x50b0ff, core: 0xffffff, add: .7 }); mark(e.x, kit.ground(e.x, e.z, e.y), e.z, 1.7, 0x3a9cf0, 0xf4fdff, 1.8); for (let i = 0; i < (kit.low ? 5 : 10); i++) { const q = i * 2.399; kit.fly({ cell: 'shard', at: d, v: b.set(sin(q) * 3.4, 1.5 + noise(i) * 3, cos(q) * 3.4), life: .7, size: .24, to: .08, edge: 0x5cb8f8, core: 0xffffff, add: .3, g: 8, spin: 6 }); } } }
        if (s === 'break') lines.length = 0;
      }
    },
    step(F, dt, H) {
      if (F.stats.skills?.includes(49)) doubles.warm();
      const act = H.action, t = act ? act.t : 0;
      kit.as(act?.skill || 0); if (act?.skill === 47) sky(F, act, t, dt); if (act?.skill === 48) tide(act, t); if (act?.skill === 49) frost(F, act, t, dt);
      kit.as(48); if (wind.length > 1) { kit.style(0x0b7fc0, 0xf0ffff, .95, .5).ribbon('b_cut', wind, wind.length, u => 1.1 * sin(u * PI) + .1); } if (act?.skill !== 48 || t > 72 * K) wind.length = 0;
      if (held && !F.fields.includes(held)) { held = null; dragon.leave(); } dragon.step(dt, held, kit.low);
      if (dragon.on && H.action?.skill === 48) kit.light(0x4ad4ff, .7, dragon.at);
      kit.as(49); strokes(dt); ground(dt); kit.as(49); doubles.step(dt);
    },
    clear() { rings = []; lines = []; wind.length = 0; held = null; flash = 0; dragon.clear(); doubles.clear(); },
    dispose() { dragon.dispose(); doubles.dispose(); },
  };
} };
