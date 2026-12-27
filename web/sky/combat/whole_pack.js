// WHOLE (a play test, 27-12-2026: 8 of 14 fights began with a part of the pack, the rest stood by and was still there after the win): a pack fights as a whole.
// Who is still fading in, has no body yet, or stands behind a rock or too far off, belongs to it from the first blow: it comes in softly a few steps from the one you struck,
// on ground where the service lets a fight begin too (profile_open.js: REACH), so no win is refused for it.
//   const W = createWhole({ p, wilds, floor, visible })
//   W.mates(first)            the others of its pack that live now, with or without a body
//   W.ready(first, may)       -> [first, …]   all of them on good ground; may(o): the ticket knows it. Changes nothing for who already stands well
//   W.veil(id, k, dt)         -> k   how much you see of one that came in just now
import { REACH } from './profile_open.js';

const FIRST = REACH.first - 1, HOME = REACH.home - .5, HIGH = 1.5, SOFT = 1.8, YOU = 2.4; // metres; how fast they come in; never on top of you
export function createWhole({ p, wilds, floor, visible }) {
  const coming = new Map(), foot = o => o.b.base ?? o.b.y, at = o => ({ x: o.b.x, y: foot(o), z: o.b.z }), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const mates = first => { const l = []; if (first.wild.herd > 1) for (const o of wilds().list.values()) if (o !== first && o.home === first.home && o.wild.herd > 1 && o.here && !o.bye && !o.gift && !o.inCombat && !o.lent && !o.won && !(o.slow && !o.B && o.rest > 0) /* RESPAWN: it fell a moment ago */) l.push(o); return l.sort((a, b) => a.wild.slot - b.wild.slot); };
  const good = (first, q) => { const a = at(first), y = floor(q.x, q.z, q.y); return Number.isFinite(y) && Math.abs(y - q.y) < .9 && Math.abs(y - a.y) <= HIGH && flat(a, q) <= FIRST && Math.hypot(q.x - first.home.x, y - first.home.y, q.z - first.home.z) <= HOME && visible(a, { x: q.x, y, z: q.z }); };
  function spot(first, o, l) { // the nearest side to where it was, beside the others
    const a = at(first), nav = wilds().nav, to = o.b ? Math.atan2(o.b.x - a.x, o.b.z - a.z) : o.wild.slot * 2.4, r = o.b?.r || .4;
    for (const d of [3, 4.2, 2.1, 5.4]) for (let i = 0; i < 12; i++) { const v = to + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, x = a.x + Math.sin(v) * d, z = a.z + Math.cos(v) * d; if (!nav.free(x, a.y + .5, z, r, o.b)) continue; const q = { x, y: nav.F, z }; if (flat(q, p) > YOU && l.every(m => flat(m.b, q) > r + (m.b.r || .4)) && good(first, q)) return q; }
    return null;
  }
  // A small room, and you in the middle of it: then close beside the one you struck, and if there is no floor at all on its own spot. Never a fight without it
  function tight(first, o) {
    const a = at(first), nav = wilds().nav, r = Math.min(.3, o.b.r); for (const d of [1.6, 1.2, .8, .5]) for (let i = 0; i < 12; i++) { const v = i * Math.PI / 6, x = a.x + Math.sin(v) * d, z = a.z + Math.cos(v) * d; if (!nav.free(x, a.y + .5, z, r, o.b)) continue; const q = { x, y: nav.F, z }; if (flat(q, p) > .8 && good(first, q)) return q; }
    return a;
  }
  return {
    mates,
    ready(first, may = () => true) {
      const l = [first]; coming.clear();
      for (const o of mates(first)) {
        if (!may(o)) continue; const fresh = !o.B; if (fresh && !wilds().bring(o.wild.id, at(first))) continue; let soft = fresh || o.out || o.fade < 1 ? fresh ? 0 : o.fade : 1;
        if (!good(first, at(o)) || fresh && flat(at(o), at(first)) < .5 /* it found no place of its own */) { const q = spot(first, o, l) || tight(first, o); wilds().nav.put(o.b, q.x, q.y, q.z, Math.atan2(p.x - q.x, p.z - q.z)); soft = 0; }
        if (soft < 1) coming.set(o.wild.id, soft); o.out = false; o.want = 1; l.push(o);
      }
      return l;
    },
    veil(id, k, dt) { const v = coming.get(id); if (v === undefined) return k; const n = v + dt * SOFT; if (n >= 1) coming.delete(id); else coming.set(id, n); return Math.min(k, n); },
  };
}
