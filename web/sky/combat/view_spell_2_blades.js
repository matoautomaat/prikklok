// Three of steel and feather. 16 Dubbelgangers: a star on your weapon, then the same cut again, and again, each a little turned.
// 41 Bladendans: glass blades with a gold guard circle you. 42 Zwaluwpijlen: small birds on your wrist, arrows that go out and come back.
import { clamp, mix, noise, smooth } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import './view_spell_2_marks.js';
const { sin, cos, min, max, PI, hypot } = Math, TAU = PI * 2;

// 16: the free hand slides along the weapon, from grip to point.
POSE[16] = (row, a, t, { smooth, mix }) => {
  const c = max(.08, a.contact), on = smooth(t / (c * .35)), go = smooth((t - c * .2) / (c * .8)), k = on * (1 - smooth((t - c * 1.2) / max(.08, a.duration - c * 1.2))), to = (i, v) => row[i] = mix(row[i], v, k);
  to(1, .62); to(2, .34); to(3, -.32); to(4, -.12); to(5, .42); to(6, -.12); to(7, .08); to(12, mix(-.42, .22, go)); to(13, mix(-.05, .16, go)); to(14, mix(.2, .92, go));
};
// 41: the free hand opens and lifts, palm up; the blades follow it.
POSE[41] = (row, a, t, { smooth, mix }) => {
  const c = max(.1, a.contact), low = smooth(t / (c * .4)), lift = smooth((t - c * .35) / (c * .65)), k = low * (1 - smooth((t - c * 1.35) / max(.1, a.duration - c * 1.35))), to = (i, v) => row[i] = mix(row[i], v, k);
  to(1, -1.2); to(2, -.35); to(3, -.95); to(4, -.7); to(5, .45); to(6, .2); to(7, mix(.16, -.14, lift)); to(10, mix(.12, .02, lift)); to(12, .3); to(13, mix(-.75, .86, lift)); to(14, mix(.45, .86, lift));
};
// 42: two fingers along the string or the blade, then the wrist up for the birds.
POSE[42] = (row, a, t, { smooth, mix }) => {
  const c = max(.1, a.contact), on = smooth(t / (c * .4)), up = smooth((t - c * .55) / (c * .45)), k = on * (1 - smooth((t - c * 1.5) / max(.1, a.duration - c * 1.5))), to = (i, v) => row[i] = mix(row[i], v, k);
  to(1, .1); to(2, 1.05); to(3, -.45); to(4, -.2); to(5, .4); to(6, -.1); to(7, .02); to(12, mix(-.3, .5, up)); to(13, mix(.1, .42, up)); to(14, mix(.35, .62, up));
};

import { isBo, knives } from './view_own_bo.js';
import { createCircle } from './view_long.js'; // LONG: what circles you is what you hold
export function blades(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), e1 = V(), grip = V(), tip = V(), path = Array.from({ length: 25 }, V), cuts = [], hits = [], swords = new Map(), arrows = new Map(), pool = [], birds = [];
  const held = () => { if (kit.blade(grip, tip)) return true; kit.palm(grip, 'r'); tip.copy(grip); tip.y += .12; return false; };
  const star = (at, size, col, spin = 0, k = 1) => { kit.style(col, col, k * .22, .5).board('glow', at, size * .8); kit.style(col, 0xffffff, k, .3).board('b_star', at, size * 1.25, undefined, spin); };

  // ---- 16
  function twins(F, dt) {
    const h = F.hero, act = h.action, on = h.prime[16], T = kit.age, steel = 0xc08a3c;
    if (act?.skill === 16 && act.t < act.contact) { held(); const u = smooth(act.t / act.contact); a.copy(grip).lerp(tip, u); kit.style(steel, 0xffffff, .95, .4).beam('streak', a, grip, .13, .03); star(a, .3 + .4 * sin(u * PI), 0xe0a850, T * 2); kit.light(0xffdc9c, .5 * u, a); }
    if (on && kit.hidden <= 0) { held(); const n = on.left, left = on.until - F.t, k = left < 1 ? .4 + .6 * Math.abs(sin(T * 14)) : 1;
      kit.style(steel, 0xffffff, .5 * k, .4).beam('line', grip, tip, .07, .05);
      for (let i = 0; i < n; i++) { const q = 1 - i * .19, w = .8 + .2 * sin(T * 6 + i * 2); a.copy(grip).lerp(tip, q); star(a, (i ? .27 : .36) * w, 0xe0a850, i * .4 + .1 * sin(T * 3), k); } }
    for (let i = cuts.length; i--;) { // a pale copy of the cut: it runs along its arc, then thins out from behind
      const q = cuts[i]; q.t += dt; const u = q.t / .36; if (u >= 1) { cuts.splice(i, 1); continue; }
      const run = min(1, .4 + u * 4), n = kit.low ? 13 : 21, wide = 2.1, from = -wide / 2; for (let j = 0; j < n; j++) { const s = j / (n - 1) * run, an = from + wide * s, r = q.r * (1 + .05 * sin(an * 2)); const x = sin(an * q.way) * r, z = cos(an) * r, tilt = x * q.tilt + x * x * .1; path[j].set(q.x + x * cos(q.yaw) + z * sin(q.yaw), q.y + tilt, q.z - x * sin(q.yaw) + z * cos(q.yaw)); }
      const f = 1 - smooth((u - .3) / .7); kit.style(0x8a6a3c, 0xe0c890, .6 * f, 0, u * .5).ribbon('b_cut', path, n, s => (.6 + q.n * .05) * sin(min(1, s * 1.08) * PI) ** .5);
      kit.style(0xf6dca4, 0xffffff, f, .4, u * .55).ribbon('b_cut', path, n, s => (.44 + q.n * .04) * sin(min(1, s * 1.08) * PI) ** .5);
    }
    for (let i = hits.length; i--;) { const q = hits[i]; kit.as(q.id); q.t += dt; const u = q.t / q.life; if (u >= 1) { hits.splice(i, 1); continue; } if (q.e) kit.chest(a, q.e); else { if (q.tip) { held(); q.at.copy(tip); } a.copy(q.at); } const s = q.size * (.7 + .5 * smooth(u * 3)), f = 1 - smooth((u - .25) / .75); b.copy(kit.right).multiplyScalar(cos(q.turn) * s).addScaledVector(kit.up, sin(q.turn) * s); a.addScaledVector(kit.back, .3); c.copy(a).sub(b); d.copy(a).add(b); kit.style(q.edge, 0xffffff, f, .45, u * .4).beam('line', c, a, .02, .2 * f + .03); kit.beam('line', a, d, .2 * f + .03, .02); if (q.star) star(a, q.star * f, q.edge, q.turn); if (q.e) kit.tint(q.e, q.edge, .13 * (1 - u)); }
  }

  // ---- 41
  function sword(at, dir, size, k, grown = 1, bright = 0) { // guard at `at`, point along dir
    const L = size * grown; b.copy(at).addScaledVector(dir, L); if (k <= 0) return;
    kit.style(0x58b4e0, 0xd8f4ff, .5 * k, .5).beam('line', at, b, size * .34, size * .12);
    kit.style(bright ? 0x5cb4e4 : 0x3f86b4, 0xffffff, .96 * k, .12 + bright * .15).beam('b_blade', at, b, size * .23, size * .23, 0, 1);
    c.copy(at).addScaledVector(dir, -size * .3); d.copy(at).addScaledVector(dir, size * .05); kit.style(0x9a5a06, 0xffdc70, k, .08).beam('b_hilt', c, d, size * .36, size * .36);
  }
  let kitchen = null; // Bo's
  let circle = null, own = false; // LONG: everybody else with something that is not a sword
  function dance(F, dt) {
    kitchen?.start(); own = !isBo(F) && F.stats?.family !== 'sword' && F.aids.some(q => q.kind === 'blade') && !!kit.weapon && (circle ??= createCircle(kit.scene)).start(kit.weapon, kit.ramp, kit.age);
    const T = kit.age, act = F.hero.action;
    if (act?.skill === 41) { const u = smooth(act.t / act.contact) * (1 - smooth((act.t - act.contact) / .3)); kit.palm(a, 'l'); a.y += .1; star(a, .4 * u, 0x7cc8f0, T, u); { const n = [1, 2, 3, 4][(act.rank || 1) - 1]; for (let j = 0; j < n; j++) { const q = j * TAU / n; kit.style(0xd89414, 0xfff4c0, u, .4).flat('b_star', kit.p.x + sin(q) * 1.6, kit.p.y, kit.p.z + cos(q) * 1.6, .5 * u, T); } } kit.light(0xa8e0ff, .5 * u, a); }
    for (const q of F.aids) {
      if (q.kind !== 'blade') continue; let s = swords.get(q.id); if (!s) swords.set(q.id, s = { x: q.x, y: q.y, z: q.z, at: V(), dir: V().set(0, 1, 0), tail: [], hit: 9, side: q.slot % 2 ? 1 : -1 }); s.seen = kit.age; s.x = q.x; s.y = q.y; s.z = q.z;
      const age = F.t - q.born - (q.slot || 0) * 5 / 60; if (age < 0) continue; const up = smooth(age / .25), size = .82 + q.rank * .05, gy = kit.ground(q.x, q.z, q.y); s.hit += dt; s.size = size;
      const p = kit.p, ox = q.x - p.x, oz = q.z - p.z, ol = max(.2, hypot(ox, oz)), near = q.prey && !(q.prey.hp <= 0), wait = q.next - F.t;
      // where it wants to point: up and a little outward; drawn back before a cut; right through the prey in the cut
      e1.set(ox / ol * .3 + oz / ol * .22, 1, oz / ol * .3 - ox / ol * .22); let h = .72 + .07 * sin(T * 2.6 + q.slot * 1.7);
      if (near && wait < .3 && s.hit > .3) { const k = 1 - wait / .3, yaw = q.yaw; e1.lerp(c.set(-sin(yaw) * .7 + cos(yaw) * s.side * .8, .8, -cos(yaw) * .7 - sin(yaw) * s.side * .8), k); h += .25 * k; }
      if (s.hit < .24) { const k = smooth(s.hit / .16), yaw = q.yaw, w = mix(1.5, -1.7, k) * s.side; e1.set(sin(yaw + w), mix(.9, -.35, k), cos(yaw + w)); h = 1; }
      e1.normalize(); s.dir.lerp(e1, 1 - Math.exp(-dt * (s.hit < .24 ? 60 : 13))).normalize(); s.at.set(q.x, gy + h * mix(.3, 1, up), q.z);
      const g = act?.skill === 41 && age < .3 ? 1 - age / .3 : 0, left = q.until - F.t, k = left < .8 ? .5 + .5 * Math.abs(sin(T * 15)) : 1;
      if (age < .4) { const r = 1 - age / .4; kit.style(0xf0b028, 0xfff4c0, r, .55).beam('streak', a.set(q.x, gy + .02, q.z), b.set(q.x, gy + 1.9 * up, q.z), .3, .05); kit.style(0xf0b028, 0xffffff, r, .5).flat('b_star', q.x, gy, q.z, .55); }
      a.copy(s.at).addScaledVector(s.dir, size * .95); s.tail.unshift(pool.pop() || V()); s.tail[0].copy(a); while (s.tail.length > 14) pool.push(s.tail.pop());
      if (s.hit < .34 && s.tail.length > 2) { const f = 1 - smooth((s.hit - .16) / .18); kit.style(0x3f8cc0, 0xf4fdff, .95 * f, .3, .3 * (1 - f)).ribbon('b_cut', s.tail, s.tail.length, u => .42 * sin(min(1, u * .92 + .08) * PI) ** .6, u => 1 - u * .8); }
      kit.style(0x5cc0ec, 0xc8f0ff, .4 * k, .45).flat('glow', q.x, gy, q.z, .42); if (isBo(F)) { if (k > .6 || left >= .8) (kitchen ??= knives(kit.scene)).put(s.at, s.dir, size * 1.15 * up, kit.back); } else if (own) { if (k > .6 || left >= .8) circle.put(s.at, s.dir, size * 1.3 * up, kit.back); } else sword(s.at, s.dir, size, k, up, s.hit < .2 || g ? 1 : 0);
      if (q.rank > 2 && !kit.low) { const n = q.rank - 2; for (let j = 0; j < n; j++) { const v = (T * .55 + j / n + q.slot * .3) % 1; a.copy(s.at).addScaledVector(s.dir, v * size); kit.style(0xe8a820, 0xfff2b8, sin(v * PI) * k, .4).board('b_star', a, .15, undefined, v * 3); } }
    }
    for (const [id, s] of swords) if (s.seen !== kit.age && kit.age - s.seen > .5) { for (const v of s.tail) pool.push(v); swords.delete(id); }
  }

  // ---- 42
  const swallow = (at, size, beat, k = 1, spin = 0) => { const n = sin(beat) > 0 ? 'b_bird1' : 'b_bird2'; kit.style(0x3f7fb4, 0x3f7fb4, .8 * k, 0).board(n, at, size * 1.14, undefined, spin); kit.style(0x9fd0f0, 0xffffff, k, .08).board(n, a.copy(at).addScaledVector(kit.back, .015), size, undefined, spin); };
  function flock(F, dt) {
    const act = F.hero.action, T = kit.age, sky = 0x4aa0dc;
    if (act?.skill === 42 && act.t < act.contact) { held(); const u = smooth(act.t / act.contact); a.copy(grip).lerp(tip, u); kit.style(sky, 0xffffff, .9, .4).beam('line', grip, a, .05, .08); star(a, .2, 0x8cd0f4, T); kit.light(0xb8e4ff, .4 * u, a); }
    for (let i = birds.length; i--;) { const q = birds[i]; q.t += dt; if (q.t > .7) { birds.splice(i, 1); continue; } q.at.addScaledVector(q.v, dt); q.v.y += dt * 5; b.copy(q.at); swallow(b, .44, q.t * 46, 1 - smooth((q.t - .4) / .3), .35); }
    for (const f of F.fields) {
      if (f.kind2 !== 'arrow') continue; let s = arrows.get(f); if (!s) arrows.set(f, s = { tail: [], y: 1.05, t: 0, i: arrows.size }); s.seen = T; s.t += dt; const goal = f.prey && !(f.prey.hp <= 0) ? kit.chest(c, f.prey).y - f.y : 1.05; s.y += (goal - s.y) * (1 - Math.exp(-dt * 7));
      const lift = sin(min(1, s.t / .5) * PI) * .35; a.set(f.x, f.y + s.y + lift, f.z); const prev = s.tail[0]; s.tail.unshift(pool.pop() || V()); s.tail[0].copy(a); while (s.tail.length > 15) pool.push(s.tail.pop());
      if (prev) d.copy(a).sub(s.tail[min(2, s.tail.length - 1)]); if (!prev || d.lengthSq() < 1e-6) d.set(sin(f.yaw), .1, cos(f.yaw)); d.normalize();
      kit.style(0x2f86c8, 0xe8f8ff, .85, .3).ribbon('line', s.tail, s.tail.length, u => .26 * (1 - u * .7), u => (1 - u) ** 1.3);
      b.copy(a).addScaledVector(d, -.85); kit.style(0x2c74ac, 0x2c74ac, .8, 0).beam('b_arrow', b, c.copy(a).addScaledVector(d, .2), .46); kit.style(0x9cd8f8, 0xffffff, 1, .15).beam('b_arrow', b, c, .36);
    }
    for (const [f, s] of arrows) if (s.seen !== T) { for (const v of s.tail) pool.push(v); arrows.delete(f); }
  }
  const feathers = (at, n, col) => { for (let i = 0; i < n; i++) { const q = i * 2.4 + n; kit.fly({ cell: 'b_leaf', at, v: c.set(sin(q) * 1.1, .5 + noise(i) * .7, cos(q) * 1.1), life: .35 + noise(i) * .25, size: .1, to: .03, edge: col, core: 0xffffff, add: .1, g: 3.5, drag: 2, spin: 6 }); } };
  function event(ev, F) {
    const p = F.player;
    if (ev.skill === 16) {
      if (ev.stage === 'start') { held(); hits.push({ id: kit.now, e: null, at: tip.clone(), tip: true, t: 0, life: .22, turn: .8, size: .5, edge: 0xe0a850, star: .8 }); }
      if (ev.stage === 'pulse') { const e = kit.byId(ev.targets[0]) || ev.at, far = hypot(e.x - p.x, e.z - p.z), r = clamp(far, 1.25, 2.1), yaw = Math.atan2(e.x - p.x, e.z - p.z), back = max(0, far - r), n = ev.n, way = n % 2 ? 1 : -1;
        cuts.push({ x: p.x + sin(yaw) * back, y: (e.id ? kit.chest(a, e).y : p.y + .7) + .1 + .05 * n, z: p.z + cos(yaw) * back, r: r + .12 + n * .05, yaw: yaw + ev.turn, tilt: [.22, -.3, .48, -.52][(n - 1) % 4], way, t: 0, n });
        hits.push({ id: kit.now, e, t: 0, life: .26, turn: [.12, -.42, .52, -.78][(n - 1) % 4] * 1.2, size: .6 + n * .06, edge: 0xe8b860, star: .55 }); if (!e.id) { hits.at(-1).e = null; hits.at(-1).at = V().set(e.x, e.y + .8, e.z); } }
    }
    if (ev.skill === 41) {
      const s = swords.get(ev.aid); if (ev.stage === 'pulse') { const e = kit.byId(ev.targets[0]); if (s) { s.hit = 0; s.side = -s.side; for (const v of s.tail) pool.push(v); s.tail.length = 0; } // the bright trail belongs to this cut alone
        if (e) hits.push({ id: kit.now, e, t: 0, life: .24, turn: noise(kit.age * 9) * 2.4 - 1.2, size: .52, edge: 0x5cbcec, star: .36 }); }
      if (ev.stage === 'land') { kit.bone(a, 'chest').addScaledVector(kit.back, .5); hits.push({ id: kit.now, e: null, at: a.clone(), t: 0, life: .35, turn: .8, size: .8, edge: 0xf0b030, star: 1 }); feathers(a, 5, 0x5cbcec); }
      if (ev.stage === 'end' && s) { a.copy(s.at).addScaledVector(s.dir, .4); for (let i = 0; i < 3; i++) kit.fly({ cell: 'b_blade', at: a, v: c.set(sin(i * 2.1) * 1.2, 1.7 - i * .3, cos(i * 2.1) * 1.2), life: .75, size: .26, to: .12, edge: 0x3f86b4, core: 0xffffff, add: .15, g: 4, drag: 1.2, spin: 5 + i }); hits.push({ id: kit.now, e: null, at: a.clone(), t: 0, life: .25, turn: 1.4, size: .4, edge: 0xf0b030, star: .5 }); }
    }
    if (ev.skill === 42) {
      if (ev.stage === 'start') { kit.hand(a, 'l'); a.y += .15; hits.push({ id: kit.now, e: null, at: a.clone(), t: 0, life: .25, turn: 0, size: .2, edge: 0x4aa0dc, star: .3 }); feathers(a, 4, 0x9fd0f0); }
      if (ev.stage === 'pulse') { kit.hand(a, 'l'); a.y += .2; birds.push({ at: a.clone(), v: V().set(sin(ev.yaw + .5) * 3.4, 2.2, cos(ev.yaw + .5) * 3.4), t: 0 }); feathers(a, 3, 0x9fd0f0); kit.bone(a, 'chest'); a.x += sin(ev.yaw) * .5; a.z += cos(ev.yaw) * .5; hits.push({ id: kit.now, e: null, at: a.clone(), t: 0, life: .2, turn: 0, size: .34, edge: 0x4aa0dc, star: .4 }); }
      if (ev.stage === 'land') { const e = kit.byId(ev.targets[0]); if (e) { hits.push({ id: kit.now, e, t: 0, life: .22, turn: -ev.yaw, size: .42, edge: 0x4aa0dc, star: .34 }); feathers(kit.chest(a, e), 3, 0x9fd0f0); } else feathers(a.set(ev.at.x, ev.at.y + 1, ev.at.z), 3, 0x9fd0f0); }
    }
  }
  return { event, step(F, dt) { kit.as(41); dance(F, dt); kitchen?.done(); if (!own) circle?.clear(); circle?.done(); kit.as(42); flock(F, dt); kit.as(16); twins(F, dt); }, clear() { cuts.length = hits.length = birds.length = 0; swords.clear(); arrows.clear(); kitchen?.start(); kitchen?.done(); circle?.clear(); circle?.done(); }, dispose() { kitchen?.dispose(); circle?.dispose(); kitchen = circle = null; } };
}
