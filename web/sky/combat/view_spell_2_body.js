// How your body moves with 40 Bear heart (its picture: view_bear_heart.js), and all of 25.
// 25 Heilbron: hand on the heart, one swell of gold with leaf points; whoever is in it is lifted by leaves.
import { clamp, mix, noise, smooth } from './spell_kit.js';
import { POSE, LASTING } from './spell_pose.js';
import './view_spell_2_marks.js';
const { sin, cos, min, max, PI } = Math, TAU = PI * 2;

// 40: breath in, chest up and arms back, then the feet wide and both fists low: a roar.
POSE[40] = (row, a, t, { smooth, mix }) => {
  const c = max(.1, a.contact), take = smooth(t / (c * .8)), let_ = smooth((t - c * .8) / (c * .5)), back = 1 - smooth((t - c * 1.7) / max(.1, a.duration - c * 1.7)), k = take * back;
  const to = (i, v) => row[i] = mix(row[i], v, k);
  to(1, mix(-1.1, -1.35, let_)); to(2, mix(.7, -.25, let_)); to(3, mix(-1.25, -1.05, let_)); to(4, mix(-.2, -.72, let_)); to(5, mix(.5, .82, let_)); to(6, 0); to(7, mix(-.3, .42, let_)); to(8, 0); to(9, 0); to(10, mix(.02, .17, let_)); to(11, mix(-.05, .06, let_)); to(12, mix(1.25, 1.05, let_)); to(13, mix(-.2, -.72, let_)); to(14, mix(.5, .82, let_));
};
LASTING.push((F, row, t) => { if (!F?.hero?.rage) return; row[10] += .025; row[7] += .05 + .018 * sin(t * 4.2); });
// 25: the free hand comes to the chest, the head sinks, then the arm opens a little.
POSE[25] = (row, a, t, { smooth, mix }) => {
  const c = max(.08, a.contact), to_ = smooth(t / (c * .5)), open = smooth((t - c) / .16), k = to_ * (1 - smooth((t - c - .2) / .2));
  const to = (i, v) => row[i] = mix(row[i], v, k);
  to(1, -.9); to(2, -.4); to(3, -.8); to(4, -.8); to(5, .3); to(6, .1); to(7, mix(.17, -.1, open)); to(10, mix(.09, .03, open)); to(12, mix(-.62, .35, open)); to(13, mix(-.02, .12, open)); to(14, mix(.04, .5, open));
};

export function body(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), up = V(); const waves = [], lifted = [], path = Array.from({ length: 13 }, V);
  // ---- 25
  const room = v => v <= 0 || v >= 1 ? 0 : min(1, v * 8, (1 - v) * 5);
  const LEAVES = [0x3f8f1e, 0xe8a012, 0x5aa828];
  function heals(F, dt) {
    const act = F.hero.action, p = kit.p; let g = act?.skill === 25 ? smooth(act.t / (act.contact * .6)) * (1 - smooth((act.t - act.contact) / .25)) : 0;
    if (g > .01) { kit.palm(a, 'l'); kit.bone(b, 'chest'); a.lerp(b, .35).addScaledVector(kit.back, .12); kit.style(0xf09a18, 0xffeaa0, .9 * g, .5).board('glow', a, .55 + .25 * g); kit.style(0xffb52c, 0xfff6d0, g, .6).board('b_star', a, .34 * g, undefined, kit.age); for (let i = 0; i < 5; i++) { const q = i * TAU / 5 + kit.age * 4, r = .5 * (1 - g) + .17; kit.style(LEAVES[i % 3], 0xfff0a8, g, .15).board('b_leaf', c.copy(a).addScaledVector(kit.right, sin(q) * r).addScaledVector(kit.up, cos(q) * r), .11, .15, -q); } kit.light(0xffb845, .8 * g, a); }
    for (let i = waves.length; i--;) {
      const w = waves[i]; w.t += dt; const u = w.t / (.42 + w.rank * .03); if (u >= 1.5) { waves.splice(i, 1); continue; } const k = smooth(u), R = kit.reduced ? w.reach : mix(.35, w.reach, 1 - (1 - min(1, u)) ** 2.2), f = u < .75 ? 1 : 1 - (u - .75) / .75, gy = w.y;
      kit.style(0xe9a21c, 0xffe48a, .42 * f * (1 - k * .5), .5).flat('glow', w.x, gy, w.z, R * 1.15);
      kit.style(0xc97a08, 0xffe27a, f, .3, u > 1 ? (u - 1) * .9 : 0).hoop('b_wreath', w.x, gy, w.z, max(.05, R - .34), R + .1, { times: max(5, Math.round(R * 3.4)), h1: .34 });
      kit.style(0x3f8f1e, 0xc8e86a, f * .95, .1, u > 1 ? (u - 1) * .9 : 0).hoop('b_wreath', w.x, gy, w.z, max(.05, R - .6), R - .18, { times: max(4, Math.round(R * 2.7)), from: .3, h1: .2 });
      if (w.rank > 2) kit.style(0xd89416, 0xfff0a0, f * .8, .3, .1).hoop('b_wreath', w.x, gy, w.z, max(.05, R * .55 - .2), R * .55 + .1, { times: max(4, Math.round(R * 1.8)), from: .7, h1: .16 });
    }
    for (let i = lifted.length; i--;) { // the same lift on everybody it reached: leaves winding upward round the body
      const l = lifted[i]; l.t += dt; if (l.t < 0) continue; const u = l.t / .8; if (u >= 1) { lifted.splice(i, 1); continue; } const o = l.e || kit.p, tall = l.e ? max(.7, kit.tall(l.e) * 1.15) : 1.85, wide = l.e ? kit.broad(l.e) + .2 : .52, f = min(1, u * 6) * (1 - smooth((u - .6) / .4)), n = l.rank;
      for (let s = 0; s < n; s++) {
        for (let j = 0; j < 13; j++) { const v = u * 1.75 - j * .055, q = v * 5.2 + s * TAU / n + 1; path[j].set(o.x + sin(q) * wide * (1 - v * .25), (o.y || 0) + .1 + v * tall, o.z + cos(q) * wide * (1 - v * .25)); }
        kit.style(0xe8960e, 0xfff0b0, f, .4).ribbon('line', path, 13, v => .2 * (1 - v * .6), v => (1 - v) * room(u * 1.75 - v * .66));
        for (let j = 0; j < 12; j += kit.low ? 4 : 2) kit.style(LEAVES[(j + s) % 3], 0xf8f0a0, f * (1 - j * .05) * room(u * 1.75 - j * .055), .12).board('b_leaf', path[j], .19, .26, j * 1.3 + u * 7 + s);
      }
      { const m = kit.low ? 4 : 5 + n; for (let j = 0; j < m; j++) { const q = j * 2.399 + 1, v = clamp(u * 1.7 - noise(j) * .5), r = wide * (.55 + noise(j + 4) * .6); if (v <= 0 || v >= 1) continue; a.set(o.x + sin(q) * r, (o.y || 0) + v * tall * .8, o.z + cos(q) * r); b.copy(a); b.y += tall * .55; kit.style(0xf0a01c, 0xfff2b4, sin(v * PI) * .8, .5).beam('line', a, b, .11, .03, 0, 1, 0, 1); } kit.style(0xf0a01c, 0xffeaa0, .5 * f, .5).flat('glow', o.x, kit.ground(o.x, o.z, o.y || 0), o.z, wide * 1.7); }
      if (l.e) kit.tint(l.e, 0xffc84a, .38 * f); else kit.light(0xffc452, .85 * f, a.set(o.x + kit.back.x, o.y + tall * u, o.z + kit.back.z));
    }
  }
  function event(ev, F) {
    if (ev.skill === 25 && ev.stage === 'peak') {
      const p = ev.at; waves.push({ x: p.x, y: p.y, z: p.z, t: 0, reach: ev.reach, rank: ev.rank }); if (ev.by === 'you') lifted.push({ e: null, t: 0, rank: ev.rank });
      for (const id of ev.targets) { const e = kit.byId(id); if (e && Number.isFinite(e.x)) lifted.push({ e, t: -.08 * Math.hypot(e.x - p.x, e.z - p.z), rank: min(2, ev.rank) }); }
      const n = kit.low ? 7 + ev.rank * 2 : 10 + ev.rank * 7; for (let i = 0; i < n; i++) { const q = i * 2.399, r = ev.reach * Math.sqrt(noise(i + 2)) * .85, leaf = i % 3 === 0; kit.fly({ cell: leaf ? 'b_leaf' : 'dot', at: a.set(p.x + sin(q) * r, p.y + .15, p.z + cos(q) * r), v: b.set(cos(q) * .7, .9 + noise(i) * 1.1, -sin(q) * .7), life: .8 + noise(i + 6) * .6, size: leaf ? .16 : .075, to: leaf ? .1 : 0, edge: leaf ? LEAVES[i % 9 / 3] : 0xe89a10, core: 0xfff0a8, add: leaf ? .1 : .6, spin: leaf ? 4 : 0, swirl: 1.2, wait: .04 + r * .05 }); }
    }
  }
  return { event, step(F, dt) { heals(F, dt); }, clear() { waves.length = lifted.length = 0; } };
}
