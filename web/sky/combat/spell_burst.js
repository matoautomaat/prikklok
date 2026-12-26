// WOLKENTUIN: how a spell opens, the same order for every element, with the shapes of view_look.js (kit.art). Picture only.
//   floor -> ring -> column -> glitter: mist at the feet and a drawing that spreads over the ground, a front that runs out, one flash of tall light
//   (shorter than .2 s bright, so whoever stands in it is hidden for a moment only), and then nothing but the drawing, the mark on the ground and slow lights.
//   const B = createBurst(kit); B.open(id, at, r, { h, mark, life, bits, flash }); B.step(dt) every picture; B.el(id): in which colour: a character's own, or that of the element
//   B.mark(id, enemy, seconds): the enemy wears the element that long: painted in it, and small shapes of it come off
import { PALETTE, elementOf } from './view_look.js';
import { SKILLS } from './rt_skills.js';
import { isOwn } from './own_colour.js';

const MARK = { fire: 'scorch', ice: 'frost', water: 'ripple', lightning: 'scorch', physical: 'crack', gravity: 'crack' }, MOST = 4;
const PICTURE = { 37: 'light', 53: 'water' }; // the rule says gravity and light, but what you see is a golden judge and a blue river
const PEARL = new Set([25, 48, 52]); // in the colour of pearl a tall column is only a white wall: lower and shorter
export function createBurst(kit) {
  const list = [], worn = new Map(), p = kit.V(), chest = kit.V();
  const plain = id => PICTURE[id] || elementOf(SKILLS[id]?.element), el = id => (isOwn((kit.F?.stats || kit.stats)?.who, id) ? 'own' : plain(id));
  function open(id, at, r, { h = 2.2, mark = MARK[plain(id)], life = 2.6, bits = 6, flash = .26, inner = .8 } = {}) {
    const art = kit.art; if (!art) return; if (list.length >= MOST) list.shift(); const e = el(id); if (e === 'own' && PEARL.has(id)) { h *= .4; inner *= .75; flash = Math.min(flash, .16); } const o = { t: 0, at: kit.V().set(at.x, kit.ground(at.x, at.z, at.y), at.z), r, h, e, bits, flash, inner, life, shone: false, rest: false };
    list.push(o); art.floor(o.at, r, e, life); if (mark) art.ground(mark, o.at, r * .82, e, life + .6); art.ground('shock', o.at, r, e, .34); art.fog(o.at, r * .8, e, .5);
  }
  return {
    el, open,
    mark(id, enemy, seconds = .9) { const was = worn.get(enemy); if (!was || was.left < seconds) worn.set(enemy, { left: seconds, all: seconds, e: el(id), color: PALETTE[plain(id)][2], next: 0, id }); },
    step(dt) {
      const art = kit.art; if (!art) return;
      for (const o of list) { o.t += dt;
        if (!o.shone && o.t >= .03) { o.shone = true; if (o.h) art.column(o.at, o.r * o.inner, o.h, o.e, o.flash); if (o.bits) art.burst(o.e, p.copy(o.at).setY(o.at.y + .4), { n: o.bits, r: o.r * .5, size: 1.25 }); }
        if (!o.rest && o.t >= .3) { o.rest = true; art.glitter(o.at, o.r * .9, o.e, { n: 9, life: Math.min(1.6, o.life * .6) }); }
      }
      while (list.length && list[0].rest) list.shift();
      for (const [e, o] of worn) {
        o.left -= dt; o.next -= dt; if (o.left <= 0 || e.hp <= 0) { worn.delete(e); continue; } const k = Math.min(1, o.left / (o.all * .6)); kit.as(o.id).tint(e, o.color, .5 * k);
        if (o.next <= 0) { o.next = kit.low ? .13 : .08; kit.chest(chest, e); const wide = kit.broad(e) * .7; art.burst(o.e, p.set(chest.x + (Math.random() - .5) * wide, chest.y + (Math.random() - .6) * kit.tall(e) * .5, chest.z + (Math.random() - .5) * wide), { n: 2, r: .15, size: .55 + .4 * k }); }
      }
    },
    clear() { list.length = 0; worn.clear(); },
  };
}
