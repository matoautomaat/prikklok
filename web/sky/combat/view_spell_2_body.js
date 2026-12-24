// Two that stay on a body. 40 Tijgermoed: you grow, dark red breath like fur, amber light at your feet.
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
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), up = V(); let roar = null, was = null; const waves = [], lifted = [], path = Array.from({ length: 13 }, V);
  const GROW = { chest: 1.06, forearm_l: 1.09, forearm_r: 1.09 }, KEEP = { neck: 1 / 1.06, hand_l: 1 / 1.09, hand_r: 1 / 1.09 };
  function grow(k) { // your own bones, a little thicker; head and hands keep their size
    const B = kit.you.bones; if (!B) return; if (k <= 0 && !was) return;
    if (!was) { was = {}; for (const n of Object.keys({ ...GROW, ...KEEP })) if (B[n]) was[n] = B[n].scale.clone(); }
    for (const [n, s] of Object.entries({ ...GROW, ...KEEP })) if (was[n]) B[n].scale.copy(was[n]).multiplyScalar(mix(1, s, k)); if (k <= 0) was = null;
  }
  // one tuft: grows from a place on the body, leans back with the wind of your walk
  function tuft(i, at, out, size, T, power, pale) {
    const u = (T * (1.15 + noise(i) * .5) + noise(i * 3)) % 1, s = size * (.72 + .5 * u), f = sin(min(1, u * 1.25) * PI * .8 + .25) * power; up.copy(out).multiplyScalar(s); up.y += s * .5; b.copy(at).add(up).add(c.set(sin(T * 5 + i) * .03, 0, cos(T * 4 + i) * .03));
    kit.style(pale ? 0xb04a08 : 0x5c0509, pale ? 0xffc860 : 0xe2321c, .95 * f, pale ? .3 : .1, u * .5).beam('b_fur', at, b, s * .5, s * .62);
  }
  function rage(F, dt) {
    const h = F.hero, r = h.rage, T = kit.age, act = h.action, wind = act?.skill === 40 && act.t < act.contact ? smooth(act.t / act.contact) : 0;
    if (wind && !r) grow(wind); if (!wind && !r) return grow(0);
    const rank = r ? F.stats.ranks?.[40] || roar?.rank || 1 : act.rank || 1, left = r ? r.until - F.t : 9, low = left < 1 ? (noise(floor10(T)) > .35 ? .85 : .25) * mix(.45, 1, left) : 1, k = r ? low * smooth((roar?.t ?? 1) / .25 + .2) : wind * .6; if (r) grow(min(1, left * 3));
    const p = kit.p, gy = kit.ground(p.x, p.z, p.y); if (kit.hidden > 0) return;
    // the ground: amber light, and torn teeth that stay close round your feet
    kit.style(0x3a0806, 0x3a0806, .4 * k, 0).flat('glow', p.x, gy, p.z, .95 + rank * .1); kit.style(0xc8340a, 0xff9a3c, .6 * k, .5).flat('glow', p.x, gy, p.z, 1.05 + rank * .14);
    kit.style(0x7a0806, 0xff8a2c, .9 * k, .3, .1 + .14 * sin(T * 4)); claws(p, gy, .5 + rank * .13, 1); claws(p, gy, .5 + rank * .13, -1); { const n = (kit.low ? 5 : 7) + rank * 2; for (let j = 0; j < n; j++) { const u = (T * (1.2 + noise(j) * .5) + noise(j * 7)) % 1, q = j * 2.399, r = .42 + noise(j + 3) * (.22 + rank * .06), h = .32 + rank * .07; kit.style(0x7a0806, 0xff7a26, .9 * k * sin(min(1, u * 1.3) * PI * .85 + .15), .25, u * .6).stand('flame' + (j % 3 ? j % 3 + 1 : ''), a.set(p.x + sin(q) * r, gy - .03, p.z + cos(q) * r), .2 + rank * .03, h * (.5 + u)); } }
    kit.light(0xff3a14, .95 * k, a.set(p.x + kit.back.x * .6, gy + .1, p.z + kit.back.z * .6), .12 * k);
    // the fur of light: forearms, then upper arms and shoulders, then the back, then a striped mane
    const e = V0, w = V1, s = V2; let i = 0;
    for (const side of ['l', 'r']) {
      kit.bone(w, 'hand_' + side); kit.bone(e, 'forearm_' + side); kit.bone(s, 'upperarm_' + side); kit.bone(d, 'chest'); up2.copy(e).sub(d).setY(0).normalize(); const n = kit.low ? 2 : 3;
      for (let j = 0; j < n; j++) tuft(i++, a.copy(w).lerp(e, .15 + j / n), up2, .54 + rank * .02, T, k, j === 1);
      if (rank > 1) for (let j = 0; j < n; j++) tuft(i++, a.copy(e).lerp(s, .15 + j / n), up2, .44 + rank * .02, T, k, false);
      if (rank > 1) tuft(i++, a.copy(s).add(c.set(0, .05, 0)), up2, .56, T, k, rank > 3);
    }
    const yaw = p.yaw || 0; up2.set(-sin(yaw), .1, -cos(yaw));
    if (rank > 2) for (let j = 0; j < (kit.low ? 4 : 7); j++) { kit.bone(a, 'hips').lerp(kit.bone(d, 'neck'), .2 + j * .12); a.addScaledVector(up2, .12); a.x += cos(yaw) * (j % 2 ? .11 : -.11); a.z -= sin(yaw) * (j % 2 ? .11 : -.11); tuft(i++, a, up2, .56, T, k, j % 3 === 1 && rank > 3); }
    if (rank > 3) { kit.bone(d, 'head'); for (let j = 0; j < 9; j++) { const q = (j / 8 - .5) * 2.9; a.set(d.x + cos(yaw) * sin(q) * .15 - sin(yaw) * .07, d.y + .02 + cos(q) * .2, d.z - sin(yaw) * sin(q) * .15 - cos(yaw) * .07); up3.set(cos(yaw) * sin(q) * .75 - sin(yaw) * .55, cos(q) * .5, -sin(yaw) * sin(q) * .75 - cos(yaw) * .55); tuft(i++, a, up3, .62, T, k, j % 2 === 0); } }
    if (!kit.low && noise(T * 41) > .72) kit.fly({ cell: 'dot', at: a.set(p.x + (noise(T * 7) - .5) * .9, gy + .1, p.z + (noise(T * 9) - .5) * .9), v: b.set(0, 1 + noise(T) * .8, 0), life: .7, size: .045, edge: 0xc83a0c, core: 0xffd070, add: .7, alpha: k });
  }
  // Four burning tears on both sides of your feet: where the tiger stands.
  function claws(p, gy, r, side) {
    const yaw = p.yaw || 0, s = sin(yaw), q = cos(yaw), at = (x, z, out) => { const X = p.x + (x * side + .34 * side) * q + z * s, Z = p.z - (x * side + .34 * side) * s + z * q; return out.set(X, kit.ground(X, Z, gy) + .05, Z); };
    kit.quad('b_claw', at(-r * .2, -r * 1.15, V0), at(r * .95, -r * .95, V1), at(r * 1.35, r * 1.05, V2), at(0, r * 1.2, up3));
  }
  const floor10 = x => Math.floor(x * 12), V0 = V(), V1 = V(), V2 = V(), up2 = V(), up3 = V();
  function roars(dt) {
    if (!roar) return; roar.t += dt; const u = roar.t / .42, p = kit.p; if (u >= 1) return; const R = kit.reduced ? 1.6 : .5 + smooth(u) * (1.3 + roar.rank * .3), gy = kit.ground(p.x, p.z, p.y);
    kit.style(0x86100a, 0xff8a30, 1 - u * .6, .3, u * .8).hoop('b_teeth', p.x, gy, p.z, R * .5, R * 1.1, { times: 8, h1: .12 + .4 * (1 - u) });
    kit.style(0x5a3a2a, 0xc09070, .5 * (1 - u), 0, u * .5).hoop('wave', p.x, gy, p.z, R * .7, R * 1.25, { h1: .25 });
  }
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
    if (ev.skill === 40) {
      if (ev.stage === 'start') {
        roar = { t: 0, rank: ev.rank }; const p = kit.p; kit.bone(a, 'head'); const yaw = p.yaw || 0;
        for (let i = 0; i < 7; i++) kit.fly({ cell: 'puff', at: a, v: b.set(sin(yaw + (noise(i) - .5) * .9) * 2.2, -.2 + noise(i + 3) * .7, cos(yaw + (noise(i) - .5) * .9) * 2.2), life: .55, size: .12, to: .5, edge: 0x8a1410, core: 0xffb070, add: .15, alpha: .6, cut: .6, drag: 3, wait: i * .015 });
        for (let i = 0; i < 10; i++) { const q = i * TAU / 10; kit.fly({ cell: 'b_rock', at: c.set(p.x + sin(q) * .5, p.y + .08, p.z + cos(q) * .5), v: b.set(sin(q) * 1.6, 2 + noise(i), cos(q) * 1.6), life: .5, size: .07, to: .05, edge: 0x4a3024, core: 0xb08a68, add: 0, g: 10, spin: 8 }); }
      }
      if (ev.stage === 'pulse' && roar) roar.t = max(0, min(roar.t, .16)); // every blow that lengthens it wakes the teeth again
    }
    if (ev.skill === 25 && ev.stage === 'peak') {
      const p = F.player; waves.push({ x: p.x, y: p.y, z: p.z, t: 0, reach: ev.reach, rank: ev.rank }); lifted.push({ e: null, t: 0, rank: ev.rank });
      for (const id of ev.targets) { const e = kit.byId(id); if (e && Number.isFinite(e.x)) lifted.push({ e, t: -.08 * Math.hypot(e.x - p.x, e.z - p.z), rank: min(2, ev.rank) }); }
      const n = kit.low ? 7 + ev.rank * 2 : 10 + ev.rank * 7; for (let i = 0; i < n; i++) { const q = i * 2.399, r = ev.reach * Math.sqrt(noise(i + 2)) * .85, leaf = i % 3 === 0; kit.fly({ cell: leaf ? 'b_leaf' : 'dot', at: a.set(p.x + sin(q) * r, p.y + .15, p.z + cos(q) * r), v: b.set(cos(q) * .7, .9 + noise(i) * 1.1, -sin(q) * .7), life: .8 + noise(i + 6) * .6, size: leaf ? .16 : .075, to: leaf ? .1 : 0, edge: leaf ? LEAVES[i % 9 / 3] : 0xe89a10, core: 0xfff0a8, add: leaf ? .1 : .6, spin: leaf ? 4 : 0, swirl: 1.2, wait: .04 + r * .05 }); }
    }
  }
  return { event, step(F, dt) { rage(F, dt); roars(dt); heals(F, dt); }, clear() { grow(0); roar = null; waves.length = lifted.length = 0; }, dispose() { grow(0); } };
}
