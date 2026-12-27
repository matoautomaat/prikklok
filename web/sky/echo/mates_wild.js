// WOLKENTUIN, playing together: what a giant that lives in the open has besides its body, on the screen of a friend who stands beside the fight.
// Its own loose parts (rings, bells, a throat, bristles), the small ones it calls, all the marks of a set of blows, and that it holds somebody.
// Only a picture: nothing here is part of anybody's fight. mates_say.js tells and hears it, mates_foes.js draws it.
//   small ones   packSmall(F, told, t) -> rows for a message, cleanSmall(v) -> one row or null; a row: [t, which one, x, y, z, yaw, life in 100]
//   sets         tellSet(e, q) -> what the others need to lay the same marks; marksOf(id, o) -> [{ kind, x, z, ..., at (s), wait }] (combat/rt_empress.js and rt_autumn.js lay them, for both)
//   drawing      dress(B, id, w): the loose parts, fetched when they are needed; undress(B)      createBrood(w): .see(list) .draw(dt, show) .dispose()
import { SMALL, marksOf as hers } from '../combat/rt_empress.js';
import { marksOf as theirs } from '../combat/rt_autumn.js'; // AUTUMN: Bellhart and Maple Plough
import { marksOf as high } from '../combat/rt_mountain.js'; // MOUNTAIN
import { marksOf as his } from '../combat/rt_ashyoke.js';
import { marksOf as wet } from '../combat/rt_waters.js'; // WATERS: Skerrok and Pearl Croaker
import { marksOf as loose } from '../combat/rt_uninvited.js';
export const marksOf = (id, o) => loose(id, o) || hers(id, o) || theirs(id, o) || high(id, o) || his(id, o) || wet(id, o);
const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null), r = (v, k) => Math.round((Number.isFinite(v) ? v : 0) * k) / k || 0;
const { sin, cos, atan2 } = Math, wrap = a => atan2(sin(a), cos(a));
export const BROODS = 4; // small ones of one friend at once, at most

export function packSmall(F, told, t, all = false) { // told: Map which one -> its last row
  const l = []; F.enemies.forEach((e, i) => {
    if (e.species !== SMALL) return; const q = [t, i % 100, r(e.x, 100), r(e.y, 100), r(e.z, 100), r(wrap(e.yaw || 0), 100), e.hp > 0 ? Math.max(1, Math.round(100 * e.hp / (e.max || 1))) : 0], b = told.get(i);
    if (!e.hp && (!b || b[6] === 0)) return; if (!all && b && Math.hypot(q[2] - b[2], q[4] - b[4]) < .05 && Math.abs(wrap(q[5] - b[5])) < .15 && q[6] === b[6]) return; told.set(i, q); l.push(q);
  }); return l;
}
export function cleanSmall(v) {
  if (!Array.isArray(v) || v.length !== 7) return null; const l = [[0, 1e10], [0, 99], [-2000, 2000], [-500, 1500], [-2000, 2000], [-4, 4], [0, 100]].map(([a, b], i) => num(v[i], a, b));
  return l.includes(null) || !Number.isInteger(l[1]) ? null : { t: l[0], i: l[1], x: l[2], y: l[3], z: l[4], yaw: l[5], life: l[6] / 100 };
}
// Where they are at `when`: rows: Map which one -> its rows, oldest first. A fallen one is left out a second later.
export function smallAt(rows, when, out = []) {
  out.length = 0; for (const [i, l] of rows) {
    while (l.length > 1 && l[1].t <= when) l.shift(); const a = l[0], b = l[1]; if (a.t > when) continue; if (!a.life && when - a.t > 1000) { rows.delete(i); continue; }
    const step = b ? Math.max(1, Math.min(300, b.t - a.t)) : 1, u = b ? Math.max(0, 1 - (b.t - when) / step) : 0; /* it stood still until it was told again */ out.push({ i, x: a.x + (b ? (b.x - a.x) * u : 0), y: a.y + (b ? (b.y - a.y) * u : 0), z: a.z + (b ? (b.z - a.z) * u : 0), yaw: b ? a.yaw + wrap(b.yaw - a.yaw) * u : a.yaw, life: a.life });
  } return out;
}

// ------------------------------------------------------------ sets of blows
export const tellSet = (e, q) => ({ x: q.ring ? q.ring.x : e.x, y: q.ring ? q.ring.y : e.y, z: q.ring ? q.ring.z : e.z, yaw: wrap(q.ring ? q.ring.gap : q.yaw), first: q.first < 0 ? -1 : 1, phase: q.tell || e.phase || 1 }); // tell: a number of its own (rt_autumn.js)

// ------------------------------------------------------------ drawing
const PARTS = {
  empress: ['links', () => import('./beasts/empress_links.js').then(m => (B, w) => m.createLinks(B, w.look, w.scene))],
  bellhart: ['bells', () => import('./beasts/bellhart_bells.js').then(m => (B, w) => m.createBells(B, w.look))],
  croaker: ['throat', () => import('./beasts/croaker_throat.js').then(m => (B, w) => m.createThroat(B, w.look))],
  plough: ['bristles', () => import('./beasts/plough_bristles.js').then(m => (B, w) => m.createBristles(B, w.look))],
};
export function dress(B, id, w) { const P = PARTS[id]; if (!P || B.worn) return; const [key, make] = P; B.worn = key; make().then(f => { if (B.worn === key && !B[key]) B[key] = f(B, w); }).catch(() => {}); }
export function undress(B) { const k = B?.worn; if (!k) return; B.worn = null; B[k]?.dispose(); B[k] = null; }

export function createBrood(w) {
  const all = new Map(); let make = null, asked = false, now = [];
  const drop = (i, o) => { o.B.put(); all.delete(i); };
  return {
    get count() { return all.size; }, all, see(list) { now = list || []; },
    draw(dt, show = true) {
      if (now.length && !make) { if (!asked) { asked = true; import('./beasts/empress_links.js').then(m => { make = m.createSmall; }).catch(() => { asked = false; }); } return; }
      for (const o of all.values()) o.on = false;
      for (const q of now) { let o = all.get(q.i); if (!o) { if (!q.life || all.size >= BROODS) continue; all.set(q.i, o = { B: make(w.look, w.scene), veil: 0, life: q.life }); o.B.fade(0); } o.on = q.life > 0; if (q.life < o.life) o.B.do('hit'); o.life = q.life; if (o.on) o.B.place(q.x, q.y, q.z, q.yaw); }
      for (const [i, o] of all) { o.veil = Math.min(1, Math.max(0, o.veil + (o.on ? 4 : -3) * dt)); if (!o.on && !o.veil) { drop(i, o); continue; } o.B.fade(o.veil); o.B.root.visible = show; }
    },
    dispose() { now = []; for (const [i, o] of all) drop(i, o); },
  };
}
