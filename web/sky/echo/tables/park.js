// THE SMALL PARK of a land: its benches, and the stone tables where you play a board game. The tables themselves (tables.js) come when you walk towards them.
//   LIFE.park in discover/life.js; where it stands and what is in your way: PARK and lay() in kit.js; the picture: art/sky/parks.py
import { PARK } from '../../places/discover.js';
import { say as words } from './words.js';
export function park(o, H) {
  const say = words(H.kit.t.lang), seat = ([x, z, a]) => ({ x: x - .1 * Math.sin(a), y: .485, z: z + .02, yaw: a, view: { dist: 6, up: .9 } }); let T = null, coming = null, door = null, night = 0;
  const need = () => (coming ||= import('./tables.js').then(m => { if (!o.gone) { T = m.createTables(o, H, say); T.join(door); } }).catch(e => { console.warn('sky: no tables', e?.message); setTimeout(() => { coming = null; }, 8000); }));
  H.boards({ join(d) { door = d; T?.join(d); }, get on() { return T?.on || null; }, get tables() { return T; } });
  return {
    update(dt, d, n) { if (d < 34) need(); if (Math.abs(n - night) > .02) { night = n; H.glow(o, 'glow', .5 + n * 1.3); } T?.update(dt, d); },
    offer() {
      const q = T?.offer(); if (q) return q; let b = null; for (const s of PARK.benches) { const e = H.spot(o, s[0], .5, s[1], 1.9, { id: 'bench' + s[0], icon: 'sit', label: 'sit', use: () => H.sit(o, seat(s)) }); if (e && (!b || e.d < b.d)) b = { ...e, name: say('bench') }; } return b;
    },
    stop() { T?.close(); }, dispose() { o.gone = true; T?.dispose(); },
  };
}
