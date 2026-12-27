// The simple pictures of 64 Starless Hour and 65 Altar of Still Water in a fight; the long films are finale_64.js and finale_65.js. When and where: rt_does_starless.js, rt_does_altar.js.
// 64: a dark violet ring runs out, the day goes, dust stands still in the air and a thin dial hangs round everybody who is caught; at the blow one white cut goes through the whole field and all of it falls.
// 65: a mirror of water spreads round you, thin cuts flash through it from side to side, each a little later than the ear expects; then the rim takes fire and violet flames stand on the water.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, min, max, PI } = Math, TAU = PI * 2, K = 1 / 60, S = SPELLS[64], W = SPELLS[65];
const VOID = 0x2a0a5e, VIOLET = 0x6a2ad8, PALE = 0xe6d4ff, DEEP = 0x0c5a86, WATER = 0x2aa6d6, FOAM = 0xe4fbff, FIRE = 0x7a1fe0, HOT = 0xf0c8ff;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a));
//            blade       right arm      chest          weight         left arm
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26];
POSE[64] = (row, a, t) => {
  const n = t / K; set(row, [.5, -.5, .4, -.7, .5, .1, .1, 0, 0, .12, 0, .1, 1.35, 1], span(n, 0, 14)); // the open hand up to the sky
  set(row, [.4, -.6, .35, -.8, .5, -.1, .02, 0, 0, .06, 0, .7, .3, .55], span(n, S.stop - 8, S.stop)); // it closes, and nothing moves
  set(row, [-2, 1.1, -1.5, .8, .85, -.7, -.08, .08, .03, .16, -.08, .4, -.2, .5], span(n, S.strike - 34, S.strike - 10)); // far back, slowly
  set(row, [1.6, -.5, 1.1, -.4, 1, .7, .42, -.1, -.03, .28, .16, 1.6, -.3, .7], span(n, S.strike - 5, S.strike + 2)); set(row, HOME, span(n, S.busy - 20, S.busy));
};
POSE[65] = (row, a, t) => {
  const n = t / K; set(row, [.3, -1.25, .3, -.75, .75, 0, .24, 0, 0, .2, 0, -.2, -.6, .6], span(n, 0, 16)); // the point touches the ground before you
  set(row, [2.3, -.2, 1.1, -.35, .6, .5, .2, 0, 0, .16, 0, 1, -.6, .4], span(n, W.open - 6, W.first)); // the hand at the hip: what cuts is not to be seen
  if (n > W.first && n < W.fire - 14) { const q = (n - W.first) % W.every / W.every; row[7] += .03 * (1 - q); row[6] -= .1 * (1 - q); }
  set(row, [-1.6, .5, -1.2, .4, .95, -.6, 0, .06, .02, .06, .05, .9, .3, .8], span(n, W.fire - 6, W.fire + 2)); set(row, HOME, span(n, W.busy - 18, W.busy)); // one arm wide, and it burns
};

export default { ids: [64, 65], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), dust = Array.from({ length: 26 }, V);
  let on = null; // { id, n, reach, x, y, z, hit: [ids], blow }
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(13 + k); };
  const foes = f => { for (const id of on.hit) { const e = kit.byId(id); if (e?.hp > 0) f(e, kit.ground(e.x, e.z, e.y)); } };

  function starless() {
    const o = on, n = o.n, fell = max(0, (n - S.strike) * K), dark = span(n, 10, S.stop) * (1 - smooth(fell / .5)), R = o.reach; if (dark > .01) kit.look?.eclipse?.(.86 * dark, 0);
    const go = span(n, S.wind, S.stop + 6), held = span(n, S.stop - 4, S.stop + 8) * (1 - smooth(fell / .3));
    kit.style(VOID, VIOLET, .85 * go * (1 - smooth(fell / .8)), .35).hoop('wave', o.x, o.y, o.z, R * go * .86, R * go, { times: 6, from: held < 1 ? kit.age * .8 : o.id }); // it turns, and then it stops too
    kit.style(VIOLET, PALE, .7 * go * (1 - smooth(fell / .6)), .7).hoop('line', o.x, o.y, o.z, R * go * .97, R * go, { times: 3 });
    kit.light(VIOLET, .7 * dark, a.set(o.x, o.y + 2.6, o.z), .4 * dark);
    if (held > .01) {
      const many = kit.low ? 13 : dust.length; for (let i = 0; i < many; i++) { const q = i * 2.399, r = R * (.25 + .7 * noise(i * 3)); dust[i].set(o.x + sin(q) * r, o.y + .4 + 2.6 * noise(i * 7 + 1), o.z + cos(q) * r); kit.style(VIOLET, PALE, .85 * held, .8).board('b_star', dust[i], .2 + .2 * noise(i * 5)); }
      foes((e, y) => { const r = max(.7, kit.broad(e) * 1.6), h = kit.tall(e) * .55; kit.tint(e, 0x8a58ff, .42 * held);
        kit.style(VIOLET, PALE, .9 * held, .6).hoop('line', e.x, y + h, e.z, r, r * 1.1, { h0: h, h1: h, times: 1 }); kit.chest(a, e); b.copy(a).addScaledVector(kit.up, r * .8); kit.style(PALE, 0xffffff, .9 * held, .7).beam('line', a, b, .05, .03); b.copy(a).addScaledVector(kit.right, r * .5); kit.beam('line', a, b, .06, .03); }); // the hands of a clock that no longer turn
    }
    const near = span(n, S.strike - 26, S.strike); if (near > 0 && !fell) { kit.palm(a, 'r'); kit.style(VIOLET, 0xffffff, near, .8).board('star', a, 1.3 * near, undefined, .4); }
    if (o.blow && fell < .5) { const u = fell / .5, f = 1 - u * u, yaw = o.yaw, w = 1.5 * f + .05; a.set(o.x - cos(yaw) * R + sin(yaw) * 1.6, o.y + 1.9, o.z + sin(yaw) * R + cos(yaw) * 1.6); b.set(o.x + cos(yaw) * R + sin(yaw) * 1.6, o.y + .7, o.z - sin(yaw) * R + cos(yaw) * 1.6);
      kit.style(VIOLET, 0xffffff, f, .75, .4 * u).beam('b_cut', a, b, w); kit.style(PALE, 0xffffff, f, .9).beam('line', a, b, w * .3); }
  }

  function altar() {
    const o = on, n = o.n, burn = max(0, (n - W.fire) * K), wet = span(n, W.wind, W.open + 4) * (1 - smooth(burn / .9)), R = o.reach * span(n, W.wind, W.open + 4); if (wet > .01) kit.look?.eclipse?.(.45 * wet, 0);
    kit.style(DEEP, WATER, .5 * wet, .25).flat('orb', o.x, o.y, o.z, R, 0, .04); kit.style(DEEP, FOAM, .8 * wet, .35).hoop('scallop', o.x, o.y, o.z, R * .86, R, { times: 12, from: kit.age * .12 });
    for (let i = 0; i < 3; i++) { const u = (kit.age * .45 + i / 3) % 1; kit.style(WATER, FOAM, .5 * wet * sin(u * PI), .5).hoop('line', o.x, o.y, o.z, R * u * .9, R * u * .9 + .07, { times: 2 }); } // rings, as if a drop fell on it
    kit.light(WATER, .5 * wet, a.set(o.x, o.y + .2, o.z), .2 * wet);
    const at = (n - W.first) / W.every, last = min(W.beats - 1, Math.floor(at)); // the cuts: every one hangs for two beats
    for (let i = max(0, last - 2); i <= last; i++) { const u = (at - i) / 2.4; if (u < 0 || u > 1) continue;
      for (let j = 0; j < (kit.low ? 2 : 3); j++) { const q = noise(i * 7 + j * 3) * TAU, e = kit.byId(o.hit[(i + j) % max(1, o.hit.length)]), long = R * (.45 + .4 * noise(i + j * 11)), f = (1 - u) ** 1.5; if (e?.hp > 0) kit.chest(c, e); else c.set(o.x + sin(q * 3) * R * .5, o.y + .9, o.z + cos(q * 3) * R * .5);
        const lift = (noise(i * 5 + j) - .5) * 1.7; a.set(c.x + sin(q) * long, max(o.y + .15, c.y + lift), c.z + cos(q) * long); b.set(c.x - sin(q) * long, max(o.y + .15, c.y - lift), c.z - cos(q) * long); b.lerpVectors(a, b, min(1, u * 9)); kit.style(WATER, 0xffffff, f, .7).beam('b_cut', a, b, .34 * f + .03); } }
    if (o.blow) { const k = smooth(burn / .12) * (1 - smooth((burn - .55) / .75)), m = kit.low ? 16 : 28; if (k > .01) {
      kit.style(FIRE, HOT, .9 * k, .6).hoop('wave', o.x, o.y, o.z, R * .72, R, { times: 6, h1: .5 }); kit.style(FIRE, VIOLET, .6 * k, .6).flat('glow', o.x, o.y, o.z, R);
      for (let i = 0; i < m; i++) { const q = i * 2.399, r = R * Math.sqrt((i + .5) / m), h = (1.2 + 1.7 * noise(i * 3)) * k * (.85 + .15 * sin(kit.age * 23 + i * 2)); a.set(o.x + sin(q) * r, 0, o.z + cos(q) * r); a.y = kit.ground(a.x, a.z, o.y); kit.style(FIRE, HOT, .9 * k, .55, .2 * clamp(burn)).stand(i % 3 ? 'flame2' : 'flame3', a, h * .55, h, .1 * sin(kit.age * 9 + i), 0); }
      foes(e => kit.tint(e, 0xa050ff, .4 * k)); } }
  }
  return {
    event(ev, F) {
      const s = ev.stage, p = F.player; if (s === 'break') { on = null; return; }
      if (s === 'start') on = { id: ev.skill, n: ev.skill === 64 ? S.wind : W.wind, reach: ev.reach || 9, x: p.x, y: kit.ground(p.x, p.z, p.y), z: p.z, yaw: F.hero.action?.yaw ?? p.yaw ?? 0, hit: [], blow: false };
      if (!on || on.id !== ev.skill) return; if (s === 'pulse') { on.hit = ev.targets; if (ev.n && ev.n % 3 === 0) shake(.8); if (!ev.n) shake(1.6); }
      if (s === 'peak') { on.hit = ev.targets; on.blow = true; shake(9); kit.as(ev.skill); const water = ev.skill === 65;
        for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); kit.fly({ cell: 'star', at: a, life: .3, size: 2, to: 3.2, edge: water ? FIRE : VIOLET, core: 0xffffff, add: .75 }); for (let i = 0; i < (kit.low ? 3 : 7); i++) { const q = i * 2.399; kit.fly({ cell: water ? 'drop' : 'shard', at: a, v: b.set(sin(q) * 3.2, 2 + noise(i) * 3, cos(q) * 3.2), life: .75, size: .2, to: .05, edge: water ? WATER : VIOLET, core: 0xffffff, add: .5, g: 9, spin: 5 }); } }
        if (!water) for (let i = 0; i < (kit.low ? 8 : dust.length); i++) kit.fly({ cell: 'b_star', at: dust[i], v: b.set(0, 0, 0), life: .8, size: .2, to: .04, edge: VIOLET, core: PALE, add: .8, g: 6 }); } // the stars fall down
    },
    step(F, dt, H) {
      if (!on) return; const act = H.action?.skill === on.id ? H.action : null; on.n = act ? act.t / K : on.n + dt / K; if (on.n > (on.id === 64 ? S.strike + 60 : W.fire + 84)) { on = null; return; }
      kit.as(on.id); on.id === 64 ? starless() : altar();
    },
    get on() { return on; }, clear() { on = null; }, dispose() {},
  };
} };
