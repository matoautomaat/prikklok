// WOLKENTUIN: the layers round the basic and medium spells of wind, light, shadow, gravity and physical, and round the great 8, 37, 40, 47, 48, 49 and 53. What makes each spell itself (the whirl, the panes, the moon vein,
// the fox, the shield) is drawn in its own file; here is what goes round it, in the order of spell_burst.js (floor -> ring -> column -> glitter), the few large pieces that
// fly in the shape of the element, what gathers in the hand first, and the enemy that wears the element for a moment. Picture only: where and when say the events of the rules.
import { createBurst } from './spell_burst.js';
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2;
const PIECE = { wind: 'leaf', light: 'star', shadow: 'ink', gravity: 'stone', physical: 'shard', water: 'drop', ice: 'shard', fire: 'flame' }; // the large pieces
const OF = { 15: 'shadow', 16: 'physical', 21: 'wind', 23: 'light', 28: 'gravity', 29: 'wind', 33: 'shadow', 41: 'physical', 42: 'wind', 43: 'shadow', 45: 'shadow', 46: 'light', 50: 'physical', 51: 'wind', 54: 'light', 47: 'gravity', 48: 'water', 49: 'ice', 8: 'fire', 37: 'light', 40: 'physical', 53: 'water' };
const HANDS = new Set([23, 28, 29, 41, 42, 43, 45, 49, 50, 54]); // it gathers in the hand first
export const LAYERED = Object.keys(OF).map(Number);

export default { ids: LAYERED, make(kit) {
  const show = createBurst(kit), a = kit.V(), b = kit.V(), was = kit.V(); let leap = false, turned = 0;
  // Large pieces: out of a ring, away from the middle and a little round it. swirl: how much round · up: how much up · back: towards the middle
  function pieces(id, at, r, n, { v = 3, swirl = .5, up = 1.6, w = .11, h = .3, life = .55, g = 3, wait = .03, from = .35, y = .3 } = {}) {
    const art = kit.art; if (!art) return; if (kit.low) n = Math.ceil(n * .7);
    for (let i = 0; i < n; i++) { const q = i / n * TAU + random() * .4, x = sin(q), z = cos(q), k = .75 + random() * .5; art.throw(PIECE[OF[id]], { x: at.x + x * r * from, y: at.y + y + random() * .4, z: at.z + z * r * from }, { x: (x + z * swirl) * v * k, y: up * k, z: (z - x * swirl) * v * k }, show.el(id), w * k, h * k, life * (.8 + random() * .4), { turn: q, spin: 5, drag: 2.2, g, wait: wait * random() }); }
  }
  const foe = ev => (ev.targets || []).map(kit.byId).filter(Boolean), wear = (id, list, s) => { for (const e of list) show.mark(id, e, s); };
  const under = e => b.set(e.x, kit.ground(e.x, e.z, e.y || 0), e.z), wide = e => min(2, .75 + kit.broad(e));
  function struck(id, e, { h = 0, r = wide(e), n = 5, s = .7, life = 1.1 } = {}) { // one enemy is touched: a small drawing under it, a hit in the shape of the element, and it wears the element
    const at = under(e); if (h) show.open(id, at, r, { h, life, bits: 4 }); else { kit.art?.ground('shock', at, r, show.el(id), .26); kit.chest(a, e); kit.art?.burst(show.el(id), a, { n, r: .25, size: 1.1 }); } show.mark(id, e, s);
  }
  const DO = {
    // ---- wind
    21(ev, s) { if (s === 'start') { show.open(21, ev.at, 1.3, { h: 1.3, life: 1.1, bits: 4, flash: .2 }); pieces(21, ev.at, 1.2, 8, { swirl: 1.2 }); } else if (s === 'pulse') for (const e of foe(ev)) { struck(21, e, { h: 1.2 }); pieces(21, under(e), 1, 6, { v: 3.6 }); } else if (s === 'land') kit.art?.ground('shock', ev.at, 1.1, show.el(21), .3); },
    29(ev, s, F) { if (s !== 'start') return; show.open(29, ev.at, ev.reach * .72, { h: 1.5, inner: .5, life: 1.9, bits: 9 }); pieces(29, ev.at, ev.reach, 16, { v: ev.reach * 2.1, swirl: .7, up: 2, w: .14, h: .38, life: .8, from: .2 }); for (const e of F.enemies || []) if (e.hp > 0 && Math.hypot(e.x - ev.at.x, e.z - ev.at.z) < ev.reach + kit.broad(e)) show.mark(29, e, .9); },
    42(ev, s) { if (s === 'pulse') { kit.palm(a, 'r'); kit.art?.release?.(a, { x: sin(ev.yaw), y: .1, z: cos(ev.yaw) }, show.el(42), .9); pieces(42, ev.at, .9, 5, { v: 2.4, up: 1.2, y: .9 }); } else if (s === 'land') { const e = foe(ev)[0]; if (e) struck(42, e, { h: 1, s: .6 }); else kit.art?.burst(show.el(42), a.copy(ev.at).setY(ev.at.y + .8), { n: 4, r: .2 }); } },
    51(ev, s) { const r = kit.reach51 || ev.reach || 2.8; if (s === 'start') { show.open(51, ev.at, r, { h: 0, bits: 0, life: 1.9 }); turned = 0; } else if (s === 'pulse') { wear(51, foe(ev), .5); pieces(51, ev.at, r, 6, { from: .8, swirl: 2.2, v: 2.2, up: 1.4 + .3 * turned++, w: .1, h: .28 }); } else if (s === 'peak') { show.open(51, ev.at, r, { h: 1.5, inner: .75, life: 1.6, bits: 8 }); pieces(51, ev.at, r, 14, { from: .6, swirl: 1.4, v: 4.4, up: 2.6, w: .13, h: .36, life: .8 }); for (const e of foe(ev)) struck(51, e); } },
    // ---- light
    23(ev, s) { if (s === 'start') { show.open(23, ev.at, 1.6, { h: 2.4, life: 2.2, bits: 6 }); pieces(23, ev.at, 1.5, 8, { v: 1.2, up: 1.7, g: -.4, life: .9, w: .13, h: .13 }); } else if (s === 'pulse' || s === 'break') { const y = ev.yaw || 0; a.set(ev.at.x + sin(y) * .8, ev.at.y + 1, ev.at.z + cos(y) * .8); kit.art?.hit?.(a, { x: sin(y), y: 0, z: cos(y) }, show.el(23), s === 'break' ? 1 : 0); if (s === 'break') pieces(23, ev.at, 1.4, 14, { v: 4.4, up: 2.4, g: 7, w: .13, h: .13, from: .55, y: .6 }); } },
    46(ev, s) { if (s === 'peak' && ev.time) { const e = foe(ev)[0] || ev.at; show.open(46, under(e), 1.5, { h: 1.9, life: 2.2, bits: 6 }); pieces(46, b, 1.2, 9, { v: 1.1, up: 1.9, g: -.5, life: 1, w: .14, h: .14 }); show.mark(46, e, 1.3); } else if (s === 'land') for (const e of foe(ev)) struck(46, e); },
    54(ev, s) { if (s === 'peak') { const r = ev.radius || 2.6; show.open(54, ev.at, r, { h: 2.6, inner: .62, life: 2.4, bits: 10 }); pieces(54, ev.at, r, 16, { v: 5.4, up: 3, g: 7, w: .19, h: .19, life: .8 }); wear(54, foe(ev), 1.1); } },
    // ---- shadow
    15(ev, s) { if (s === 'start') { if (ev.from) { kit.art?.fog(ev.from, 1.1, show.el(15), .5); pieces(15, ev.from, .9, 6, { v: 1.3, up: 1, g: 0, w: .1, h: .24 }); } } else if (s === 'land') { const e = foe(ev)[0]; show.open(15, ev.at, 1.25, { h: 1.7, life: 1.5, bits: 5, flash: .2 }); pieces(15, ev.at, 1.1, 9, { v: 2.6, swirl: 1.4, up: 1.7, w: .1, h: .27 }); if (e) struck(15, e, { s: .9 }); } },
    33(ev, s) { if (s === 'wind') { leap = true; was.set(kit.p.x, kit.p.y, kit.p.z); } },
    43(ev, s) { if (s === 'start') { const e = foe(ev)[0]; if (e) show.open(43, under(e), wide(e) * 1.1, { h: 1.5, life: 2.4, bits: 5, flash: .2 }); show.mark(43, e || ev.at, .8); } else if (s === 'pulse') for (const e of foe(ev)) { show.mark(43, e, .5); kit.chest(a, e); kit.palm(b, 'l'); const l = max(.5, a.distanceTo(b)), t = min(.5, .16 + l * .05); for (let i = 0; i < 3; i++) kit.art?.throw('ink', a, { x: (b.x - a.x) / t, y: (b.y - a.y) / t, z: (b.z - a.z) / t }, show.el(43), .13, .24, t, { turn: i * 2, spin: 6, wait: i * .05 }); } }, // what it loses flies to your hand
    45(ev, s) { if (s === 'start') { show.open(45, ev.at, 1.4, { h: 1.7, life: 1.8, bits: 6 }); pieces(45, ev.at, 1.2, 9, { v: 1.7, swirl: 1.6, up: 2.1, g: 0, w: .18, h: .36, life: .8 }); } else if (s === 'peak') for (const e of foe(ev)) struck(45, e, { h: 1.2 }); },
    // ---- gravity
    28(ev, s) { if (s === 'wind') { show.open(28, ev.to || ev.at, 1.6, { h: 1.9, life: 2.4, bits: 5 }); pieces(28, ev.to || ev.at, 1.5, 10, { v: .5, swirl: 1.5, up: 2.7, g: 2.4, w: .13, h: .13, life: .95, from: .9, y: .05 }); } },
    // ---- the great ones: the same order, larger, and most of it at the last beat
    47(ev, s) { if (s === 'start') { show.open(47, ev.at, 2, { h: 0, bits: 0, mark: null, life: 1.4 }); pieces(47, ev.at, 1.8, 10, { v: .4, swirl: 2, up: 3, g: 2.2, w: .14, h: .14, life: 1.1, from: .9, y: .05 }); } else if (s === 'pulse') { for (const e of foe(ev)) { pieces(47, under(e), 1.2, 5, { v: .5, swirl: 1.2, up: 3.2, g: 2, w: .15, h: .15, life: 1, y: .05 }); show.mark(47, e, 1.4); } } else if (s === 'land') { const e = foe(ev)[0], r = e ? wide(e) * 1.5 : 2; show.open(47, ev.at, r, { h: 2.8, life: 2.8, bits: 7 }); pieces(47, ev.at, r, 11, { v: 3.6, up: 4.2, g: 11, w: .19, h: .19, life: .9 }); if (e) show.mark(47, e, 1.3); } },
    48(ev, s) { if (s === 'pulse') { show.open(48, ev.at, 3.3, { h: 1.3, inner: .5, flash: .17, life: 2.4, bits: 8 }); pieces(48, ev.at, 3, 16, { v: 3.6, up: 4.4, g: 9, w: .08, h: .3, life: .9 }); } else if (s === 'land') { const e = foe(ev)[0]; show.open(48, ev.at, e ? wide(e) * 1.35 : 1.8, { h: 2.6, life: 2.4, bits: 6 }); pieces(48, ev.at, 1.6, 12, { v: 3.4, up: 5, g: 10, w: .08, h: .3, life: .9 }); if (e) show.mark(48, e, 1.3); } },
    49(ev, s) { if (s === 'start') show.open(49, ev.at, 2.4, { h: 0, bits: 0, life: 1.6 }); else if (s === 'pulse') wear(49, foe(ev), 1); else if (s === 'peak') { show.open(49, ev.at, 4.2, { h: 0, bits: 0, mark: null, life: 2.6 }); let n = 0; for (const e of foe(ev)) { if (n++ < 3) show.open(49, under(e), wide(e) * 1.3, { h: 3, life: 3, bits: 7 }); pieces(49, under(e), 1.4, n < 4 ? 8 : 3, { v: 4.4, up: 3.6, g: 9, w: .11, h: .34, life: .9, y: .6 }); show.mark(49, e, 1.8); } } },
    8(ev, s) { const r = ev.radius || 3; if (s === 'start') show.open(8, ev.at, r * .7, { h: 0, bits: 0, mark: null, life: 1.5 }); else if (s === 'peak') { show.open(8, ev.at, r, { h: 3, inner: .6, life: 3, bits: 10 }); pieces(8, ev.at, r, 18, { v: 4.6, up: 5, g: 7, w: .17, h: .44, life: .95 }); wear(8, foe(ev), 1.7); } },
    37(ev, s) { if (s === 'pulse') for (const e of foe(ev)) { kit.art?.floor(under(e), wide(e), show.el(37), 1); show.mark(37, e, .9); } else if (s === 'peak') { show.open(37, ev.at, 2.6, { h: 0, bits: 0, mark: null, life: 2.4 }); let n = 0; for (const e of foe(ev)) { if (n++ < 3) show.open(37, under(e), wide(e) * 1.3, { h: 3.2, life: 2.8, bits: 6 }); pieces(37, under(e), 1.4, n < 4 ? 7 : 3, { v: 3.2, up: 4, g: 10, w: .16, h: .16, life: .9 }); show.mark(37, e, 1.5); } } },
    40(ev, s) { if (s === 'start') { show.open(40, ev.at, 2.4, { h: 2.3, inner: .6, life: 2.4, bits: 9 }); pieces(40, ev.at, 2, 15, { v: 3.8, up: 3.4, g: 9, w: .11, h: .32, life: .85 }); } else if (s === 'end') { kit.art?.fog(ev.at, 1.3, show.el(40), .5); pieces(40, ev.at, 1.2, 7, { v: 1.8, up: 1.6, w: .08, h: .22 }); } },
    53(ev, s) { const y = ev.yaw || 0; if (s === 'peak') { a.set(ev.at.x + sin(y) * 1.4, ev.at.y, ev.at.z + cos(y) * 1.4); show.open(53, a, 2.3, { h: 0, bits: 0, life: 2.2 }); pieces(53, a, 1.6, 12, { v: 3, up: 3.8, g: 9, w: .07, h: .25, life: .8 }); } else if (s === 'pulse') for (const e of foe(ev)) { show.mark(53, e, .8); if (kit.low && ev.n % 2) continue; kit.art?.ground('shock', under(e), wide(e), show.el(53), .3); pieces(53, b, 1, 4, { v: 2.4, up: 3, g: 9, w: .07, h: .22, y: .5 }); } else if (s === 'land') for (const e of foe(ev)) { show.open(53, under(e), wide(e) * 1.3, { h: 2, life: 2.2, bits: 5 }); pieces(53, b, 1.3, 9, { v: 3, up: 3.8, g: 9, w: .07, h: .25, life: .8 }); show.mark(53, e, 1.3); } },
    // ---- physical
    16(ev, s) { if (s === 'pulse') for (const e of foe(ev)) { kit.chest(a, e); const y = ev.yaw || 0; kit.art?.hit?.(a, { x: sin(y), y: 0, z: cos(y) }, show.el(16), 1); struck(16, e, { n: 4, s: .45 }); } },
    41(ev, s) { if (s === 'start') { show.open(41, ev.at, 1.9, { h: 2, inner: .6, life: 1.9, bits: 6 }); pieces(41, ev.at, 1.6, 10, { swirl: 2, v: 2.4, up: 1.8, w: .1, h: .34 }); } },
    50(ev, s) { if (s === 'start') { show.open(50, ev.at, 1.4, { h: 0, bits: 0, mark: null, life: .8 }); kit.palm(a, 'l'); kit.art?.release?.(a, { x: sin(ev.yaw), y: .1, z: cos(ev.yaw) }, show.el(50), 1.1); } else if (s === 'pulse') for (const e of foe(ev)) { struck(50, e, { h: 1.1, s: .6 }); pieces(50, under(e), 1, 7, { v: 4, up: 2, g: 8, w: .09, h: .26, y: .7 }); } else if (s === 'land') { kit.palm(a, 'l'); kit.art?.burst(show.el(50), a, { n: 5, r: .2 }); } },
  };
  return {
    event(ev, F) { kit.as(ev.skill); DO[ev.skill]?.(ev, ev.stage, F); },
    step(F, dt, H) {
      show.step(dt); const A = H.action, id = A?.skill;
      if (HANDS.has(id) && A.contact > .05 && A.t < A.contact && kit.art) { kit.as(id); kit.palm(a, id === 42 ? 'r' : 'l'); kit.art.gather(a, show.el(id), min(1, A.t / A.contact)); }
      if (leap) { const p = kit.p; if (Math.hypot(p.x - was.x, p.z - was.z) > .5) { leap = false; kit.as(33); kit.art?.fog(was, 1, show.el(33), .45); pieces(33, was, .9, 6, { v: 1.4, up: 1.2, g: 0, w: .1, h: .24 }); show.open(33, p, 1.25, { h: 1.6, life: 1.2, bits: 5, flash: .18 }); } else if (id !== 33) leap = false; }
    },
    clear() { show.clear(); leap = false; },
  };
} };
