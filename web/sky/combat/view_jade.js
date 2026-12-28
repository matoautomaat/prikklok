// 51 Whirl: green wind that grows with every turn, and with the last one a glimpse of a phantom dragon in it; in your own fight, in the book's little show and round the reflections of 55. Its body and its way (spell_jade.js, jade_whirl.js) are only fetched
// by who carries the spell, and lie ready, unseen, before the first cast; the wind needs neither. What it stirs up goes in the one batch of all spells.
import { noise } from './spell_kit.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, atan2, hypot, min, max } = Math, TAU = PI * 2, W = SPELLS[51], K = 60, LAST = W.turns * W.every, OVER = W.busy - W.wind; // ticks after the first turn began
const COPIES = new Set(); // which reflections of 55 have one in the air: one on a small phone, so that four of you are still four people
const DEEP = 0x149a52, JADE = 0x34c878, PALE = 0xe6ffd0, GOLD = 0xdcec9a;

export function createJadePicture(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), hand = V(), line = Array.from({ length: 12 }, V), way = { narrow: false, x: 0, y: 0, z: 0, ground: (x, z, y) => kit.ground(x, z, y), ramp: null }; let J = null, asked = null, gone = false, cast = null;
  // the wind of the first turns: bands of green light round you, more, higher and brighter with every turn, with leaves in them. The dragon grows out of it, and then it lies down
  function wind(n, there) {
    if (n < 0) return; const g = .3 + .7 * min(1, n / LAST), k = g * min(1, n / 6) * (1 - .6 * there) * min(1, max(0, (OVER - n) / 12)); if (k <= 0) return; const m = kit.low ? 3 : 5, r = kit.reach51 || 2.6, q = n / W.every * TAU, narrow = kit.camera.aspect < 1 ? .8 : 1, foot = kit.ground(kit.p.x, kit.p.z, kit.p.y);
    for (let j = 0; j < m; j++) { const u = j / m, turn = q * (1 - .12 * j) + u * TAU * 1.6, far = r * narrow * (.62 + .3 * ((j * 2) % m) / m), y = foot + .3 + (.3 + 1.35 * g) * u; for (let i = 0; i < 12; i++) { const s = turn - i * .19; line[i].set(kit.p.x + sin(s) * far, y + .16 * sin(s * 2 + j) - i * .012, kit.p.z + cos(s) * far); } kit.style(j % 2 ? DEEP : JADE, PALE, (j % 2 ? .6 : .85) * k, .45).ribbon(j % 2 ? 'silk' : 'line', line, 12, v => (j % 2 ? .5 : .15) * (.5 + .5 * g) * (1 - v * .8), v => sin(PI * min(1, v * 2.4 + .12)) * (1 - v)); }
    if (!kit.reduced && noise(kit.age * 47) < .2 + .5 * g) { const s = kit.age * 23, x = sin(s), z = cos(s); kit.fly({ cell: 'grass', at: a.set(kit.p.x + x * r * .7, foot + .2, kit.p.z + z * r * .7), v: b.set(z * 5 * g, 1.2 + 2.2 * g, -x * 5 * g), life: .55, size: .13 + .09 * g, to: .05, edge: DEEP, core: GOLD, add: .1, spin: 9, g: 1, drag: .8 }); }
  }
  const load = () => asked ||= import('./jade_whirl.js').then(m => { if (!gone) J = m.createWhirl(kit.scene); }).catch(e => { asked = null; if (!gone) console.warn('sky: without the jade dragon', e?.message); });
  const nearest = F => { let q = null, l = 1e9; for (const e of F.enemies || []) if (e.hp > 0) { const v = hypot(e.x - kit.p.x, e.z - kit.p.z); if (v < l) { l = v; q = e; } } return q ? atan2(q.x - kit.p.x, q.z - kit.p.z) : kit.p.yaw || 0; };
  // leaves and streaks of air, the way it flies
  function stir(n, r, y, v, up) { for (let i = 0; i < n; i++) { const q = (i + noise(i + kit.age * 7)) / n * TAU, s = sin(q), k = cos(q); kit.fly({ cell: i % 3 ? 'streak' : 'grass', at: a.set(kit.p.x + s * r, y + .25 + noise(i * 3) * .9, kit.p.z + k * r), v: b.set(k * v + s * v * .35, up * (.5 + noise(i)), -s * v + k * v * .35), life: .32 + .2 * noise(i + 4), size: i % 3 ? .10 : .22, to: .03, edge: i % 3 ? JADE : DEEP, core: i % 3 ? PALE : GOLD, add: i % 3 ? .5 : .08, g: 3, drag: 1.5, spin: i % 3 ? 0 : 9, long: i % 3 ? .09 : 0 }); } }
  return {
    get dragon() { return J; }, get ready() { return !!J; }, load,
    event(ev, F) {
      const s = ev.stage; if (s === 'break') { J?.off(); return; }
      if (s !== 'pulse' && s !== 'peak') return; const low = s === 'peak', r = (ev.reach || kit.reach51 || 2.6) * .92, y = kit.ground(ev.at.x, ev.at.z, ev.at.y); if (J?.on) J.hit();
      stir(low ? (kit.low ? 12 : 20) : kit.low ? 5 : 9, r, low ? y - .1 : y + .45, low ? 7 : 5, low ? 3 : 1.4);
      for (const id of ev.targets || []) { const e = kit.byId(id); if (!e) continue; kit.chest(d, e); const q = atan2(d.x - kit.p.x, d.z - kit.p.z), l = low ? 1.5 : 1; for (let i = 0; i < 3; i++) { const h = (i - 1) * .26; kit.fly({ cell: 'streak', at: a.set(d.x + cos(q) * .5 * l, d.y + h, d.z - sin(q) * .5 * l), v: b.set(cos(q) * 6, h * 2, -sin(q) * 6), life: .2, size: .26, to: .05, edge: JADE, core: 0xffffff, add: .55, long: .13 * l }); } }
    },
    // -> true: the dragon is here, so the wind may be thinner
    step(F, dt, act, t) {
      const mine = act?.skill === 51; if (F.stats.skills?.includes(51) || mine) load(); if (mine) wind(t * K - W.wind, J?.seen ? J.here : 0); if (!J) return false;
      if (kit.copy && !J.on) COPIES.delete(J);
      if (mine && act !== cast) { cast = act; if (kit.copy && !J.on && COPIES.size >= (kit.low ? 1 : 3)) return false; if (kit.copy) COPIES.add(J); const s = W.reach, rank = act.rank || F.stats.ranks?.[51] || 1; J.begin({ reach: act.reach || s[min(s.length, rank) - 1], rank, face: nearest(F) }); }
      if (!mine) { if (cast && J.on) J.off(); cast = null; } if (!J.on) return false;
      way.x = kit.p.x; way.y = kit.p.y; way.z = kit.p.z; way.ramp = kit.ramp; way.narrow = kit.camera.aspect < 1; J.step(dt, mine ? t : null, way); if (!J.seen) return false;
      // air that is torn along behind it: two thin lines beside its body
      const l = J.way, k = (1 - J.gone) * J.here; if (!kit.reduced) for (let j = 0; j < 2; j++) { for (let i = 0; i < 12; i++) line[i].copy(l[min(l.length - 1, 2 + i * 2 + j * 7)]).add(a.set(0, j ? -.34 : .42, 0)); kit.style(JADE, PALE, .55 * k, .45).ribbon('line', line, 12, u => .11 * (1 - u), u => sin(PI * min(1, u * 1.6 + .1)) * (1 - u)); }
      // a spirit's head: eyes that glow, and light streaming off its mane, as with the dragon of 48
      { const h = l[0], n = l[min(3, l.length - 1)], s = J.size, e = d.subVectors(h, n).normalize(), q = b.set(e.z, 0, -e.x).normalize(); kit.style(JADE, PALE, .28 * k, .5).board('glow', a.copy(h).addScaledVector(e, s * 1.2), 7 * s);
        for (let i = 0, m = kit.low ? 4 : 7; i < m; i++) { const z = i / (m - 1) * 2 - 1, w = .5 + .5 * sin(kit.age * 11 + i * 2.1); hand.copy(h).addScaledVector(q, z * s * 1.1); hand.y += s * (1.5 - z * z); c.copy(hand).addScaledVector(e, -s * (5 + w * 1.6)).addScaledVector(q, z * s * 1.7); c.y += s * (1.1 + w); kit.style(DEEP, 0xb8ffa8, .75 * k, .5).beam('streak', hand, c, 1.5 * s, .1 * s); } }
      if (J.n > 88 && noise(kit.age * 61) > .25) { const p = l[(noise(kit.age * 17) * l.length) | 0]; kit.fly({ cell: 'grass', at: p, v: b.set(noise(kit.age * 3) - .5, 1.6, noise(kit.age * 5) - .5), life: .6, size: .2, to: .05, edge: DEEP, core: GOLD, add: .1, spin: 7, g: -.5 }); }
      return J.here > .6;
    },
    clear() { cast = null; COPIES.delete(J); J?.clear(); }, dispose() { gone = true; COPIES.delete(J); J?.dispose(); J = null; },
  };
}
