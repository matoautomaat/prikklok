// 19 Cloud walk: you ride a small bright cloud. Where a dodge began a dark one waits, with a ring under it, and strikes what comes near; at the end the
// cloud under you bursts into one last wave. Rules: rt_spells.js (clouded, clouds). How you stand on it: view_pose.js (cloud) and the two poses here.
import { blob, cell, clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, LASTING } from './spell_pose.js';
const { sin, cos, PI, min, max, hypot, random } = Math, TAU = PI * 2, SHADE = 0x8fb4de, WHITE = 0xffffff, STORM = 0x34406e, BELLY = 0x8c9cd0, SPARK = 0x5ad0ff, SEAM = 0x2f7fd8;

cell('cumulus', 192, 128, (g, w, h) => { // one cloud as a child draws it: round heads, a flat foot, bright above and darker below
  const heads = [[.2, .66, .17], [.36, .47, .22], [.56, .36, .26], [.76, .52, .2], [.86, .7, .12], [.5, .66, .26]];
  g.save(); g.beginPath(); for (const [x, y, r] of heads) { g.moveTo(w * x + h * r * 1.2, h * y); g.arc(w * x, h * y, h * r * 1.2, 0, TAU); } g.clip();
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(.1, '#fff'); q.addColorStop(.52, 'rgba(255,255,255,.86)'); q.addColorStop(.8, 'rgba(255,255,255,.5)'); q.addColorStop(.95, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.restore();
  for (const [x, y, r] of heads) blob(g, w * x, h * (y - .04), h * r * 1.1, .3);
});

const to = (row, i, v, k) => { row[i] = mix(row[i], v, k); };
POSE[19] = (row, a, t, { smooth }) => { const k = smooth(t / .06) * (1 - smooth((t - .1) / .08)); to(row, 3, -1.4, k); to(row, 4, -.75, k); to(row, 5, .9, k); to(row, 7, -.1, k); to(row, 10, .22, k); to(row, 12, 1.4, k); to(row, 13, -.75, k); to(row, 14, .9, k); };
LASTING.push((F, row, t) => { // on the cloud: knees soft, into the wind, the free arm out like a wing
  const H = F?.hero; if (!H?.cloud) return; const p = F.player, v = min(1, hypot(p.vx || 0, p.vz || 0) / 5); row[10] += .09 + .02 * sin(t * 3.1); row[7] += .13 * v; row[8] += .03 * sin(t * 2.3);
  if (!H.action) { to(row, 12, 1.25, .8); to(row, 13, .02 + .08 * sin(t * 2.6), .8); to(row, 14, .92, .8); }
});

export default { ids: [19], make(kit) {
  const { V, style } = kit, a = V(), b = V(), c = V(), line = Array.from({ length: 7 }, V); let up = 0, bursts = [], last = null;
  const puffs = (at, n, force, size, rise = .6, dark = false) => { for (let i = 0; i < n; i++) { const h = i / n * TAU + random(), v = force * (.7 + random() * .5); kit.fly({ cell: 'puff', at: a.set(at.x + sin(h) * .25, at.y + .2 + random() * .3, at.z + cos(h) * .25), v: b.set(sin(h) * v, rise * random(), cos(h) * v), drag: 3.2, life: .45 + random() * .3, size, to: size * 2.1, edge: dark ? STORM : SHADE, core: dark ? BELLY : WHITE, add: .05, alpha: .6, cut: .6 }); } };
  function bolt(A, B, seed, wide, k) { // a crack of light with six bends, another one every few pictures
    const n = floor6(seed); for (let i = 0; i < 7; i++) { const u = i / 6, w = i && i < 6 ? .34 : 0; line[i].lerpVectors(A, B, u).addScaledVector(kit.right, (noise(n + i) - .5) * w).addScaledVector(kit.up, (noise(n + i + 40) - .5) * w * .5); }
    style(SEAM, SPARK, .85 * k, .4).ribbon('line', line, 7, () => wide * 2.6); style(SPARK, WHITE, k, .7).ribbon('line', line, 7, () => wide);
  }
  const floor6 = v => Math.floor(v * 20) * 7;
  function cloud(x, y, z, size, edge, core, k, turn) { // three behind, two before: it has a front and a back, and your feet stand in it
    for (let i = 0; i < 5; i++) { const h = turn + i * 1.257, d = i < 3 ? -.16 : .2, s = size * (.72 + .2 * noise(i + 3)); a.set(x, y + size * (.1 + .1 * noise(i)), z).addScaledVector(kit.right, sin(h) * size * .42).addScaledVector(kit.back, d * size); style(edge, core, k, .04).board('cumulus', a, s * 1.25, s * .78); }
  }
  return {
    event(ev, F) {
      if (ev.skill !== 19) return; const s = ev.stage;
      if (s === 'start') { up = 0; puffs(kit.p, kit.low ? 7 : 12, 2.6, .34); }
      if (s === 'pulse') puffs(ev.at, kit.low ? 3 : 6, .9, .34, .9, true);
      if (s === 'land') { bursts.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.radius, on: ev.targets.map(kit.byId).filter(Boolean) }); puffs(ev.at, kit.low ? 4 : 8, ev.radius * 2, .36, 1.2, true); }
      if (s === 'peak') { last = { t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.radius, on: ev.targets.map(kit.byId).filter(Boolean) }; puffs(ev.at, kit.reduced ? 5 : kit.low ? 10 : 18, ev.radius * 2.8, .5, 1.1); }
    },
    step(F, dt, H) {
      const p = kit.p, T = kit.age, y = kit.ground(p.x, p.z, p.y);
      if (H.cloud && kit.hidden <= 0) { // the cloud under your feet; nearly over: it trembles
        up += dt; const left = H.cloud.until - F.t, k = smooth(up / .18), shake = left < 1.2 ? .05 * sin(T * 34) : 0, v = hypot(p.vx || 0, p.vz || 0), size = (1.15 + .05 * sin(T * 3.1) + shake) * k;
        style(0x3a5a86, 0x3a5a86, .34 * k, 0).flat('glow', p.x, y, p.z, .75); cloud(p.x, p.y + .12, p.z, size, SHADE, WHITE, 1, sin(T * .9) * .5);
        if ((v > 1.5 || H.dodge > 0) && random() < dt * (kit.low ? 16 : 30)) kit.fly({ cell: 'puff', at: a.set(p.x + (random() - .5) * .5, p.y + .12 + random() * .15, p.z + (random() - .5) * .5), v: b.set(-(p.vx || 0) * .12, .15, -(p.vz || 0) * .12), life: .5, size: .34, to: .62, edge: SHADE, core: WHITE, add: .05, alpha: .55, cut: .6 });
        if (v > 3.4) for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, x = p.vx / v, z = p.vz / v; a.set(p.x + z * s * .52 - x * .2, p.y + .3, p.z - x * s * .52 - z * .2); b.copy(a); b.x -= x * 1.1; b.z -= z * 1.1; style(SHADE, WHITE, .6, .3).beam('streak', a, b, .1, .02); } // wind along both sides
      }
      for (const q of F.fields) if (q.kind2 === 'cloud') { // a storm cloud waits, breast high, over its ring
        const t = q.duration - q.remaining, k = smooth(t / .2), g = kit.ground(q.x, q.z, q.y), end = q.remaining < .5 ? .6 + .4 * sin(T * 30) : 1, h = g + .95 + .05 * sin(T * 2.4 + q.x), size = 1.05 * k;
        style(SEAM, SPARK, .9 * k * end, .5).hoop('line', q.x, g, q.z, q.range * k - .13, q.range * k + .05, { times: 1, h0: .07, h1: .07 }); style(SEAM, SPARK, .22 * k, .5).flat('glow', q.x, g, q.z, q.range * .8);
        cloud(q.x, h, q.z, size, STORM, BELLY, .96, q.x * 3 + T * .4);
        const n = floor6(T * .55 + q.x); if (noise(n) > .35) { a.set(q.x, h, q.z).addScaledVector(kit.right, (noise(n + 1) - .5) * .6); c.copy(a); a.y -= .1; c.y = g + .1; c.addScaledVector(kit.right, (noise(n + 2) - .5) * .5); bolt(a, c, T, .045, .9 * k); }
      }
      for (const o of bursts) { o.t += dt; const u = o.t / .34, f = 1 - smooth((u - .25) / .75), R = o.r * (1 - (1 - min(1, u * 1.5)) ** 2), g = kit.ground(o.x, o.z, o.y); a.set(o.x, g + 1.05, o.z);
        style(SPARK, WHITE, f, .7).board('star', a, 2.2 * (1 - .5 * u), undefined, o.x); style(SEAM, SPARK, f, .5).hoop('line', o.x, g, o.z, max(.05, R - .16), R + .05, { times: 1 }); style(SPARK, WHITE, .4 * f, .5).flat('glow', o.x, g, o.z, o.r * .8);
        if (u < .8) { for (const e of o.on.slice(0, kit.low ? 3 : 6)) { kit.chest(b, e); bolt(c.copy(a), b, o.t + o.x, .1, f); kit.tint(e, SPARK, .6 * f); } if (!o.on.length) for (let i = 0; i < 3; i++) { const h = i * 2.1 + o.x; b.set(o.x + sin(h) * o.r * .7, g + .05, o.z + cos(h) * o.r * .7); bolt(c.copy(a), b, o.t + i, .07, f); } }
        kit.light(SPARK, .9 * f, a); }
      bursts = bursts.filter(o => o.t < .34);
      if (last) { const o = last; o.t += dt; const u = o.t / .5, f = 1 - smooth((u - .3) / .7), R = .5 + (o.r - .5) * (1 - (1 - min(1, u * 1.25)) ** 2), g = kit.ground(o.x, o.z, o.y); // your own cloud, all round
        style(SHADE, WHITE, f, .1, u * .3).hoop('wave', o.x, g, o.z, max(.1, R - .9), R, { times: 5, h0: .05, h1: .15 + .75 * (1 - u) }); style(SPARK, WHITE, f, .6).hoop('line', o.x, g, o.z, max(.05, R - .1), R + .08, { times: 1 });
        a.set(o.x, g + .5, o.z); style(SPARK, WHITE, f * .9, .6).board('star', a, 2.6 * (1 - .4 * u)); if (u < .6) for (const e of o.on.slice(0, kit.low ? 3 : 6)) { kit.chest(b, e); bolt(c.copy(a), b, o.t + e.x, .09, f); kit.tint(e, SPARK, .5 * f); } kit.light(SPARK, .8 * f, a); if (o.t >= .5) last = null; }
    },
    clear() { up = 0; bursts = []; last = null; },
  };
} };
