// What came new to spells that already had a picture, and one that is new: 29 the air bubble itself · 25 the red globe on the ground ·
// 19 Cloud walk · 44 the moment the pond gives everything back · 40 the bear. Tools and marks: spell_kit.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { blob, cell, clamp, noise, smooth, mix } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { createBear } from './view_bear.js';
const { sin, cos, PI, min, max, random, hypot } = Math, TAU = PI * 2, AIR = 0x59d8c4, PALE = 0xf2fffb, CLOUD = 0xb9d3ea;

cell('bubble', 192, 192, (g, w) => { // a ball of air as you see it: nearly nothing in the middle, bright at its edge, two windows of light
  const c = w / 2, r = w * .47, q = g.createRadialGradient(c, c, r * .55, c, c, r); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(.55, 'rgba(255,255,255,.17)'); q.addColorStop(.86, 'rgba(255,255,255,.5)'); q.addColorStop(.95, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
  g.lineWidth = w * .035; g.globalAlpha = .85; g.beginPath(); g.arc(c, c, r * .78, -2.5, -1.85); g.stroke(); g.lineWidth = w * .02; g.beginPath(); g.arc(c, c, r * .8, .5, .95); g.stroke(); g.globalAlpha = .3; g.lineWidth = w * .012;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(c, c, r * (.9 - i * .04), r * (.2 + i * .17), i * .5 - .6, 0, PI); g.stroke(); }
});
cell('orb', 96, 96, (g, w) => { const c = w / 2; blob(g, c, c, c, .5); const q = g.createRadialGradient(c * .8, c * .72, 1, c, c, c * .62); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.72)'); q.addColorStop(.92, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(c, c, c * .62, 0, TAU); g.fill(); });

POSE[19] = (row, a, t, { smooth }) => { const k = smooth(t / .06) * (1 - smooth((t - .1) / .08)); const to = (i, v) => row[i] = mix(row[i], v, k); to(3, -1.4); to(4, -.75); to(5, .9); to(7, -.1); to(10, .22); to(12, 1.4); to(13, -.75); to(14, .9); };

export default { ids: [19, 25, 29, 40, 44], make(kit) {
  const { V, style } = kit, a = V(), b = V(); const dome = [V(), V(), V(), V()]; let bear = null, roar = 0, bubbles = [], bursts = [], drops = [], cuts = [], gives = [], done = 0;
  const puff = (at, n, force, size, up = .6) => { for (let i = 0; i < n; i++) { const h = i / n * TAU + random(), v = force * (.6 + random() * .7); kit.fly({ cell: 'puff', at: a.set(at.x + sin(h) * .2, at.y + .15 + random() * .35, at.z + cos(h) * .2), v: b.set(sin(h) * v, up * random(), cos(h) * v), drag: 3.2, life: .5 + random() * .35, size, to: size * 2.3, edge: CLOUD, core: 0xffffff, add: .1, alpha: .5, cut: .6 }); } };
  return {
    event(ev, F) {
      const s = ev.stage;
      if (ev.skill === 29 && s === 'start') { bubbles.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank }); puff(ev.at, kit.low ? 6 : 12, ev.reach * 2.4, .4); }
      if (ev.skill === 19) { if (s === 'start') puff(kit.p, 7, 1.6, .3); if (s === 'pulse') puff(ev.at, 6, .7, .45); if (s === 'land') { bursts.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.radius }); puff(ev.at, kit.low ? 7 : 13, ev.radius * 2.6, .45, 1.6); } }
      if (ev.skill === 25) {
        if (s === 'start') { kit.palm(a); drops.push({ id: ev.globe, t: 0, from: a.clone() }); }
        if (s === 'peak') for (let i = 0; i < (kit.low ? 9 : 16); i++) { const h = i * 2.4; kit.fly({ at: a.set(ev.at.x + sin(h) * .2, ev.at.y + .5, ev.at.z + cos(h) * .2), v: b.set(sin(h) * 1.6, 1.6 + random() * 1.6, cos(h) * 1.6), life: .6, size: .09, edge: 0xe01f3c, core: 0xffe3e0, add: .6, g: -1.2, drag: 2 }); }
      }
      if (ev.skill === 40 && s === 'start') { roar = .7; puff(kit.p, 8, 2.2, .35); }
      if (ev.skill === 44 && s === 'peak') { gives.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, on: ev.targets.map(kit.byId).filter(Boolean) }); }
    },
    step(F, dt, H) {
      const p = kit.p, act = H.action;
      // 29: it swells round you with your hands, stands for a moment as one clear ball, and bursts into rings
      if (act?.skill === 29 && act.t < act.contact) { const u = clamp(act.t / act.contact), r = .5 + .75 * smooth(u), w = 1 + .05 * sin(kit.age * 24); style(AIR, PALE, .75 * u, .5).board('bubble', a.set(p.x, p.y + .95, p.z), r * 2 * w, r * 2 / w, sin(kit.age * 5) * .3); }
      for (const o of bubbles) { o.t += dt; const u = o.t / .55, r = o.r * (1 - (1 - min(1, o.t / .22)) ** 2.4) + .8, f = 1 - smooth((u - .35) / .65), k = 1 - smooth(o.t / .3), w = min(2.6, r); // a dome that stands on the ground and fades into it: a whole ball was cut off there in one hard line
        a.set(kit.right.x, 0, kit.right.z).normalize().multiplyScalar(w); b.set(o.x, o.y + .05, o.z); style(AIR, PALE, k, .5, u * .6); kit.quad('bubble', dome[0].copy(b).sub(a), dome[1].copy(b).add(a), dome[2].copy(b).add(a).setY(b.y + w), dome[3].copy(b).sub(a).setY(b.y + w), .5, 1, 0, 1); style(0x2aa892, PALE, f * .8, .3).flat('ring', o.x, o.y, o.z, r, o.t, .08); }
      bubbles = bubbles.filter(o => o.t < .55);
      // 19: small clouds under your feet as long as it lasts, a grey one that waits and then bursts
      if (H.cloud) { for (let i = 0; i < 2; i++) { const h = kit.age * 3 + i * PI; style(CLOUD, 0xffffff, .75, .1).board('puff', a.set(p.x + sin(h) * .28, p.y + .1, p.z + cos(h) * .28), .55, .34, h); } style(CLOUD, 0xffffff, .5, .3).flat('glow', p.x, p.y, p.z, .8); if (hypot(p.vx || 0, p.vz || 0) > 2 && random() < dt * 14) kit.fly({ cell: 'puff', at: a.set(p.x, p.y + .12, p.z), v: b.set(0, .2, 0), life: .45, size: .3, to: .6, edge: CLOUD, core: 0xffffff, add: .1, alpha: .45, cut: .6 }); }
      for (const q of F.fields) if (q.kind2 === 'cloud') { const u = clamp(1 - q.remaining / .4), r = .55 + .35 * u; for (let i = 0; i < 5; i++) { const h = i * 1.257; style(CLOUD, 0xffffff, .85, .05 + .4 * u).board('puff', a.set(q.x + sin(h) * r * .5, q.y + .4 + .2 * sin(i * 3), q.z + cos(h) * r * .5), r * 1.2, r, h + kit.age); } }
      for (const o of bursts) { o.t += dt; const u = o.t / .3, r = o.r * (1 - (1 - min(1, u)) ** 2); style(CLOUD, 0xffffff, 1 - u, .3).hoop('water', o.x, o.y, o.z, max(.05, r - .5), r, { times: 1, h0: .08, h1: .2 }); style(CLOUD, 0xffffff, (1 - u) * .8, .4).board('star', a.set(o.x, o.y + .6, o.z), r * 2); }
      bursts = bursts.filter(o => o.t < .3);
      // 25: a red globe that breathes above the grass, with a small cross of light in it
      for (const q of F.fields) if (q.kind2 === 'globe') {
        const o = drops.find(d => d.id === q.globe) || { t: 9 }; o.t += dt; const u = smooth(o.t / .3), left = q.remaining, k = left < 3 ? .55 + .45 * sin(kit.age * 11) : 1, beat = 1 + .07 * sin(kit.age * 4.2);
        a.set(q.x, q.y + .58 + .07 * sin(kit.age * 2.1), q.z); if (u < 1 && o.from) { a.lerpVectors(o.from, a, u); a.y += sin(u * PI) * .7; }
        style(0xc4102e, 0xff6a6a, .75 * k, .8).board('glow', a, 1.7 * beat); style(0xd3122f, 0xffd9d2, k, .3).board('orb', a, .78 * beat); style(0xffffff, 0xffffff, .9 * k, .5); kit.quad('dot', ...plus(a, .05, .17)); kit.quad('dot', ...plus(a, .17, .05));
        style(0xc4102e, 0xff7a72, .6 * k, .5).flat('ring', q.x, q.y, q.z, .5 + .1 * sin(kit.age * 4.2), 0, .05); if (random() < dt * 5) kit.fly({ at: b.set(q.x + random() * .6 - .3, q.y + .2, q.z + random() * .6 - .3), v: a.set(0, .7, 0), life: .8, size: .06, edge: 0xe01f3c, core: 0xffe3e0, add: .7 });
      }
      if (drops.length > 6) drops.shift();
      // 44: the water stands up round everybody at once
      for (const o of gives) { o.t += dt; const u = o.t / .6, r = o.r * smooth(u * 1.5); style(0x8fd0ee, 0xffffff, 1 - u, .5).hoop('water', o.x, o.y, o.z, max(.1, r - 1.3), r, { times: 1, h0: .05, h1: .5 * (1 - u) }); for (const e of o.on) { const y = e.y || 0, w = kit.broad(e) * 2.4, h = kit.tall(e) * 1.9; for (let i = 0; i < 3; i++) { const q = i * 2.1; b.set(e.x + sin(q) * w * .2, kit.ground(e.x, e.z, y) - .05, e.z + cos(q) * w * .2); style(0x4aa4d6, 0xffffff, 1 - u, .45, max(0, u - .3)).stand('shaft', b, w * (.5 + .25 * i), h * smooth(u * 4) * (1 - .25 * i)); } kit.tint(e, 0xbfeaff, .45 * (1 - u)); } }
      gives = gives.filter(o => o.t < .6);
      // 40
      const mine = F.stats.skills.includes(40); if (mine && !bear) { bear = createBear(kit.scene, kit.low, kit.look); bear.root.visible = true; bear.root.scale.setScalar(.001); bear.root.position.set(p.x, p.y, p.z); return; } // one picture very small: its paint is ready before you need it
      if (!bear) return; roar = max(0, roar - dt); const left = H.rage ? H.rage.until - F.t : 0, y = p.y; bear.pose(p, y, act, dt, H.rage && kit.hidden <= 0 ? smooth(left / .25) : 0, H.rage ? smooth(roar / .3) : 0);
      if (H.rage && act?.kind === 'swing' && act.pulses && act.t >= act.contact && done !== act) { done = act; cuts.push({ t: 0, yaw: p.yaw || 0, side: act.combo % 2 ? 1 : -1, third: act.combo === 3 }); }
      for (const o of cuts) { o.t += dt; const u = o.t / .2, r = 1.5 + .5 * u; a.set(p.x + sin(o.yaw) * r, p.y + 1, p.z + cos(o.yaw) * r); for (const s of o.third ? [1, -1] : [o.side]) style(0xc8340a, 0xfff0c8, 1 - u * u, .45, u * .7).board('claw', a, 2.5, 1.25, s * (.75 - .3 * u)); }
      cuts = cuts.filter(o => o.t < .2);
    },
    clear() { bubbles = []; bursts = []; drops = []; cuts = []; gives = []; roar = 0; bear?.clear(); },
    dispose() { bear?.dispose(); bear = null; },
  };
  function plus(at, w, h) { const c = [[-w, -h], [w, -h], [w, h], [-w, h]]; return c.map(([x, y], i) => corners[i].copy(at).addScaledVector(kit.right, x).addScaledVector(kit.up, y).addScaledVector(kit.back, .05)); }
} };
const corners = [0, 1, 2, 3].map(() => new T.Vector3());
