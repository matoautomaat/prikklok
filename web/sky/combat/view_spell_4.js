// What came new to spells that already had a picture, and one that is new: 29 the air bubble itself · 25 the red globe on the ground. Tools and marks: spell_kit.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { blob, cell, clamp, smooth } from './spell_kit.js';
import { createBurst } from './spell_burst.js'; // LOOK
import { SPELLS } from '../echo/rules/spells.js';
import { broad } from './rt_broad.js';
const { sin, cos, PI, min, max, random, hypot } = Math, TAU = PI * 2, AIR = 0x59d8c4, PALE = 0xf2fffb, CLOUD = 0xb9d3ea;

cell('bubble', 192, 192, (g, w) => { // a ball of air as you see it: nearly nothing in the middle, bright at its edge, two windows of light
  const c = w / 2, r = w * .47, q = g.createRadialGradient(c, c, r * .55, c, c, r); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(.55, 'rgba(255,255,255,.17)'); q.addColorStop(.86, 'rgba(255,255,255,.5)'); q.addColorStop(.95, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
  g.lineWidth = w * .035; g.globalAlpha = .85; g.beginPath(); g.arc(c, c, r * .78, -2.5, -1.85); g.stroke(); g.lineWidth = w * .02; g.beginPath(); g.arc(c, c, r * .8, .5, .95); g.stroke(); g.globalAlpha = .3; g.lineWidth = w * .012;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(c, c, r * (.9 - i * .04), r * (.2 + i * .17), i * .5 - .6, 0, PI); g.stroke(); }
});
cell('orb', 96, 96, (g, w) => { const c = w / 2; blob(g, c, c, c, .5); const q = g.createRadialGradient(c * .8, c * .72, 1, c, c, c * .62); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.72)'); q.addColorStop(.92, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(c, c, c * .62, 0, TAU); g.fill(); });


export default { ids: [25, 29], make(kit) {
  const { V, style } = kit, a = V(), b = V(), show = createBurst(kit); const dome = [V(), V(), V(), V()]; let bubbles = [], drops = [];
  const puff = (at, n, force, size, up = .6) => { for (let i = 0; i < n; i++) { const h = i / n * TAU + random(), v = force * (.6 + random() * .7); kit.fly({ cell: 'puff', at: a.set(at.x + sin(h) * .2, at.y + .15 + random() * .35, at.z + cos(h) * .2), v: b.set(sin(h) * v, up * random(), cos(h) * v), drag: 3.2, life: .5 + random() * .35, size, to: size * 2.3, edge: CLOUD, core: 0xffffff, add: .1, alpha: .5, cut: .6 }); } };
  return {
    event(ev, F) {
      const s = ev.stage;
      if (ev.skill === 29 && s === 'start') { bubbles.push({ t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank }); puff(ev.at, kit.low ? 6 : 12, ev.reach * 2.4, .4); }
      if (ev.skill === 25) {
        if (s === 'start') { kit.palm(a); drops.push({ id: ev.globe, t: 0, from: a.clone(), down: false }); }
        if (s === 'peak' && ev.by === 'you' && SPELLS[25].splash) splash(F.player, SPELLS[25].splash, F); else if (s === 'peak') show.open(25, ev.at, 1.15, { h: 1.5, life: 1.5, bits: 5, mark: null });
        if (s === 'peak') { a.set(ev.at.x, ev.at.y + .2, ev.at.z); if (kit.art) for (let i = 0; i < 9; i++) { const h = i * 2.4, r = .35 + .4 * random(); kit.art.throw('drop', { x: a.x + sin(h) * r, y: a.y, z: a.z + cos(h) * r }, { x: -sin(h) * .5, y: 1.5 + random() * 1.4, z: -cos(h) * .5 }, show.el(25), .07, .2, .7 + random() * .3, { drag: .8, wait: i * .02 }); } } // drunk: it bursts, and the water goes up round you
        if (s === 'peak') for (let i = 0; i < (kit.low ? 9 : 16); i++) { const h = i * 2.4; kit.fly({ at: a.set(ev.at.x + sin(h) * .2, ev.at.y + .5, ev.at.z + cos(h) * .2), v: b.set(sin(h) * 1.6, 1.6 + random() * 1.6, cos(h) * 1.6), life: .6, size: .09, edge: 0xe01f3c, core: 0xffe3e0, add: .6, g: -1.2, drag: 2 }); }
      }
    },
    step(F, dt, H) {
      const p = kit.p, act = H.action; kit.as(25); show.step(dt);
      kit.as(29); // it swells round you with your hands, stands for a moment as one clear ball, and bursts into rings
      if (act?.skill === 29 && act.t < act.contact) { const u = clamp(act.t / act.contact), r = .5 + .75 * smooth(u), w = 1 + .05 * sin(kit.age * 24); style(AIR, PALE, .75 * u, .5).board('bubble', a.set(p.x, p.y + .95, p.z), r * 2 * w, r * 2 / w, sin(kit.age * 5) * .3); }
      for (const o of bubbles) { o.t += dt; const u = o.t / .55, r = o.r * (1 - (1 - min(1, o.t / .22)) ** 2.4) + .8, f = 1 - smooth((u - .35) / .65), k = 1 - smooth(o.t / .3), w = min(2.6, r); // a dome that stands on the ground and fades into it: a whole ball was cut off there in one hard line
        a.set(kit.right.x, 0, kit.right.z).normalize().multiplyScalar(w); b.set(o.x, o.y + .05, o.z); style(AIR, PALE, k, .5, u * .6); kit.quad('bubble', dome[0].copy(b).sub(a), dome[1].copy(b).add(a), dome[2].copy(b).add(a).setY(b.y + w), dome[3].copy(b).sub(a).setY(b.y + w), .5, 1, 0, 1); style(0x2aa892, PALE, f * .8, .3).flat('ring', o.x, o.y, o.z, r, o.t, .08); }
      bubbles = bubbles.filter(o => o.t < .55);
      kit.as(25); // a red globe that breathes above the grass, with a small cross of light in it
      for (const q of F.fields) if (q.kind2 === 'globe') {
        const o = drops.find(d => d.id === q.globe) || { t: 9 }; o.t += dt; const u = smooth(o.t / .3), left = q.remaining, k = left < 3 ? .55 + .45 * sin(kit.age * 11) : 1, beat = 1 + .07 * sin(kit.age * 4.2);
        a.set(q.x, q.y + .58 + .07 * sin(kit.age * 2.1), q.z); if (u < 1 && o.from) { a.lerpVectors(o.from, a, u); a.y += sin(u * PI) * .7; }
        if (o.from && !o.down && u >= 1) { o.down = true; show.open(25, q, 1.05, { h: 1.1, life: 1.3, bits: 4 }); }
        if (u >= 1) lotus(q, k, o.t);
        style(0xc4102e, 0xff6a6a, .75 * k, .8).board('glow', a, 1.7 * beat); style(0xd3122f, 0xffd9d2, k, .3).board('orb', a, .78 * beat); style(0xffffff, 0xffffff, .9 * k, .5); kit.quad('dot', ...plus(a, .05, .17)); kit.quad('dot', ...plus(a, .17, .05));
        style(0xc4102e, 0xff7a72, .6 * k, .5).flat('ring', q.x, q.y, q.z, .5 + .1 * sin(kit.age * 4.2), 0, .05); if (random() < dt * 5) kit.fly({ at: b.set(q.x + random() * .6 - .3, q.y + .2, q.z + random() * .6 - .3), v: a.set(0, .7, 0), life: .8, size: .06, edge: 0xe01f3c, core: 0xffe3e0, add: .7 });
      }
      if (drops.length > 6) drops.shift();
    },
    clear() { bubbles = []; drops = []; show.clear(); },
  };
  function splash(p, r, F) { // whoever drinks it throws the water off: a low wave that ends exactly where the rule ends
    const art = kit.art; if (!art) return; const el = show.el(25), n = kit.low ? 14 : 20; b.set(p.x, kit.ground(p.x, p.z, p.y), p.z); art.ground('shock', b, r, el, .42); art.floor(b, r, el, 1.1);
    for (let i = 0; i < n; i++) { const h = i / n * TAU, v = r * 2.6; art.throw('drop', { x: b.x + sin(h) * .5, y: b.y + .15, z: b.z + cos(h) * .5 }, { x: sin(h) * v, y: 1.5 + random(), z: cos(h) * v }, el, .08, .26, .55, { drag: 2.1, g: 6 }); }
    for (const e of F.enemies || []) if (e.hp > 0 && hypot(e.x - p.x, e.z - p.z) <= r + broad(e)) show.mark(25, e, .8);
  }
  function lotus(q, k, t) { // the water it floats on: leaves of it stand round the globe and open and close with its breath, two drops go round
    const art = kit.art; if (!art) return; const el = show.el(25), wake = smooth((t - .3) / .4), open = .5 + .5 * sin(kit.age * 2.1), n = kit.low ? 7 : 9;
    for (let i = 0; i < n; i++) { const h = i / n * TAU + kit.age * .25, r = .34 + .1 * open, x = sin(h), z = cos(h), side = x * kit.right.x + z * kit.right.z, y = (.5 + .06 * sin(kit.age * 3 + i * 2)) * wake; art.put('drop', b.set(q.x + x * r, q.y + y * .5, q.z + z * r), { el, w: .11, h: y, turn: -side * (.45 + .25 * open), u: .12, a: .8 * k, seed: i }); }
    for (let i = 0; i < 2; i++) { const h = kit.age * 2.6 + i * PI; art.put('drop', b.set(q.x + sin(h) * .56, q.y + .62 + .12 * sin(kit.age * 3 + i * 2), q.z + cos(h) * .56), { el, w: .06, h: .13, turn: 0, u: .1, a: k * wake, seed: i + 4 }); }
  }
  function plus(at, w, h) { const c = [[-w, -h], [w, -h], [w, h], [-w, h]]; return c.map(([x, y], i) => corners[i].copy(at).addScaledVector(kit.right, x).addScaledVector(kit.up, y).addScaledVector(kit.back, .05)); }
} };
const corners = [0, 1, 2, 3].map(() => new T.Vector3());
