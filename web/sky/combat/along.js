// TOGETHER: fighting along with a friend in the open world (echo/mates_along.js says how that stays honest). No question and no wait: you strike what he is
// fighting, or touch the small sign, and your own part of it begins, on the spot where you see it. The rest is a fight like any other (integration.js: engage).
//   const L = createAlongside({ p, wilds, friends, tickets, now, floor })
//   L.hit(reach) -> the friend's fight within your blow, or null     L.near() -> { d } the one close by, for the weapon button     L.ask()   ten times a second: your ticket for it, before you need it
//   L.ready(hit) -> { list, spots, echo } what engage() needs, with your own animals standing where his stand, or null     L.put(list)   it could not begin: they wait again
//   L.beside() -> a friend stands near enough to join, so your own fight is one of your own level from the first blow
import { PACK_MOST } from '../echo/rules/wilds.js'; // PACKS
export const NEAR = 16, BESIDE = 12, HOME = 15.5, FIRST = 13; // metres: a ticket is asked; a friend is beside you; as far from its home, and from the first one, as a fight may begin (profile_open.js: REACH)
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createAlongside({ p, wilds, friends, tickets, now, floor }) {
  const foes = () => friends()?.foes, all = h => h.S.L.filter(q => q.f.id !== 'echo' && q.seen && !q.dead && !q.over);
  const mine = q => { const o = wilds()?.list.get(q.id); return o && !o.inCombat && !o.bye && !o.gift && o.here !== false ? o : null; };
  const hit = reach => { const h = foes()?.hit?.(p, reach); return h && (h.q.f.id === 'echo' ? all(h).some(mine) : mine(h.q)) ? h : null; };
  // the animals of it, the one you struck first: at most a whole pack (a yard of the demon castle: all eight), all of one home
  function group(h) { const l = all(h), a = l.includes(h.q) ? h.q : l[0], first = a && mine(a); return first ? [a, ...l.filter(q => q !== a && mine(q)?.home === first.home)].slice(0, first.wild.demon ? 8 : PACK_MOST).map(q => ({ q, o: mine(q) })) : []; }
  function spot({ q, o }, first) { // where his stands, or on the way home from there when he drew it out too far
    const E = q.E, h = o.home, far = o.wild.demon ? o.wild.yard.half + 1.5 : HOME; let x = E.x, z = E.z; const d = flat(E, h); if (d > far) { x = h.x + (x - h.x) * far / d; z = h.z + (z - h.z) * far / d; } if (first && !o.wild.demon && Math.hypot(x - first.x, z - first.z) > FIRST) return null;
    const y = floor(x, z, E.y); return Number.isFinite(y) && Math.abs(y - E.y) < 1.5 ? { id: o.wild.id, x, y, z, yaw: E.yaw, species: o.wild.species } : null;
  }
  return {
    hit, near: () => foes()?.hit?.(p, 8) || null, // also when your own part of it is done: near a living enemy the weapon is there
    done: (reach, gone) => { const h = foes()?.hit?.(p, reach); return h && gone.includes(h.q.id) ? h : null; }, // you had beaten this one already: his name, for a line
    beside: () => (friends()?.beside ?? 99) < BESIDE,
    ask() { const h = hit(NEAR), l = h && group(h); if (l?.length) tickets.want(l[0].o.home.id, l.map(e => e.o.wild.id), now()); return !!l?.length; },
    ids: h => group(h).map(e => e.o.wild.id), home: h => group(h)[0]?.o.home.id,
    ready(h) {
      const W = wilds(), list = [], spots = [];
      for (const e of group(h)) { const s = spot(e, spots[0]); if (!s) { if (!spots.length) return null; continue; } if (!e.o.B && !W.bring?.(s.id)) { if (!spots.length) return null; continue; } list.push(e.o); spots.push(s); }
      if (!list.length) return null;
      list.forEach((o, i) => { const s = spots[i]; W.lend(s.id, false); o.anger = o.alarm = null; W.nav.put(o.b, s.x, s.y, s.z, s.yaw); o.B.place(s.x, s.y, s.z, s.yaw); o.fade = 1; o.want = 1; o.B.fade(1); });
      for (const q of h.S.L) if (list.some(o => o.wild.id === q.id)) q.lent = false;
      const E = list.length === 1 ? h.S.L.find(q => q.f.id === 'echo' && q.seen && !q.dead)?.E : null; let echo = null; // his Echo of it, when it still stands
      if (E) { const f = spots[0], d = Math.max(.01, flat(E, f)), k = Math.min(1, 3 / d), x = f.x + (E.x - f.x) * k, z = f.z + (E.z - f.z) * k, y = floor(x, z, f.y); if (Number.isFinite(y) && Math.abs(y - f.y) < .7) echo = { x, y, z, yaw: E.yaw, id: 'echo', species: f.species }; }
      return { list, spots, echo };
    },
  };
}
