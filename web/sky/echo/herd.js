// PACKS: what a pack does as long as nobody disturbs it. The sign over the leader that says how many they are: combat/pack_signs.js. Which animals are a pack, and who leads it, stands
// in rules/wilds.js (herd, chief). Everything here comes from the shared clock and the number of the pack, so every phone shows the same without a message.
//   const herds = createHerds({ nav, off, sky })
//   herds.plan(w, home, now) -> { turn, act, x, y, z, left }   what they do in this turn of 16 seconds and where: graze, roam, rest, watch, sleep
//   and the habit of its kind (tussle, guard, row): herd_life.js
//   herds.spot(o, now) -> { x, y, z, act, left } or null       the place of one of them: the leader in the middle, the others round it
import { hash } from './rules/rand.js';
import { diceFor, turnOf, napOf, TURN, LONG } from './same_wild.js';
import { bodyOf } from './wild.js';
import { clear } from '../camera.js';
import { habitOf } from './herd_life.js'; // LIFE

const NIGHT = new Set(['lampio', 'oeli', 'lumi', 'inkra']); // awake when it is dark, so these sleep by day
export const numberOf = w => hash('herd', w.home, w.id.slice(w.id.lastIndexOf('.') + 1));
const chance = (s, w) => { const own = NIGHT.has(w.species); return s.weather === 'rain' || s.weather === 'storm' ? 0 : s.phase === 'night' ? (own ? .05 : .6) : s.phase === 'noon' ? (own ? .5 : .2) : own ? .3 : .1; };

export function createHerds({ nav, off, sky }) {
  const kept = new Map();
  function plan(w, h, now) {
    const seed = numberOf(w), turn = turnOf(seed, now), was = kept.get(w.home); if (was && was.seed === seed && was.turn === turn) return was;
    const nap = napOf(seed, turn, chance(sky(), w)), block = Math.floor(turn / LONG), R = diceFor(seed, block), body = bodyOf(w.species, 1), first = turn % LONG === 0, one = diceFor(seed ^ 0x51ab, turn)();
    // a new place every four turns: they go there together, and then graze, rest or look round. In a small room they stay at its middle
    const P = h.r < 2 ? null : off(h.x, h.y, h.z, body.r, 0, h.r * .9, R, null, 24), o = { seed, turn, herd: w.herd, act: nap ? 'sleep' : habitOf(w.species, seed, turn, sky()) || (first ? 'roam' : one < .5 ? 'graze' : one < .8 ? 'rest' : 'watch'), x: P ? P.x : h.x, y: P ? P.y : h.y, z: P ? P.z : h.z, face: R() * Math.PI * 2, spots: [], left: 0 };
    if (kept.size > 40) kept.clear(); kept.set(w.home, o); return o;
  }
  function spot(o, now) {
    const w = o.wild, G = plan(w, o.home, now), left = ((G.turn + (G.act === 'sleep' ? LONG - G.turn % LONG : 1)) * TURN - now - G.seed % TURN) / 1000, lead = bodyOf(w.species, 1), R = diceFor(G.seed ^ w.slot * 977, Math.floor(G.turn / LONG)); let at = G.spots[w.slot];
    // the place of the leader first, whoever asks: the others stand round it, and nothing is between them
    if (!G.lead) { const D = diceFor(G.seed, Math.floor(G.turn / LONG)), h = o.home, P = nav.find(G.x, G.y, G.z, lead.r, 0, .8, D, null, 20) || nav.find(h.x, h.y, h.z, lead.r, 0, h.r * 1.2, D, null, 40) || { x: h.x, y: h.y, z: h.z }; G.lead = { x: P.x, y: P.y, z: P.z }; }
    const c = G.lead;
    if (at === undefined) {
      const me = bodyOf(w.species, w.stage), n = Math.max(1, w.herd - 1); let P = w.chief ? c : null;
      for (let i = 0; i < 18 && !P; i++) {
        const a = G.face + (w.slot - 1 + (i % 2 ? .5 : 0) + (i > 8 ? i * .37 : 0)) * Math.PI * 2 / n + (R() - .5) * .5, d = lead.r + me.r + .55 + R() * .55 + (i % 9) * .12, Q = nav.find(c.x + Math.sin(a) * d, c.y, c.z + Math.cos(a) * d, me.r, 0, .35 + (i % 9) * .2, R, null, 6);
        if (Q && Math.abs(Q.y - c.y) < 1.2 && clear(nav.C, c.x, c.y + .9, c.z, Q.x, Q.y + .9, Q.z) === 1) P = { x: Q.x, y: Q.y, z: Q.z };
      }
      at = G.spots[w.slot] = P ? { x: P.x, y: P.y, z: P.z, yaw: G.face + (R() - .5) * 2.4 } : null;
    }
    return at && { ...at, act: G.act, left: Math.max(1, left), cx: c.x, cy: c.y, cz: c.z };
  }
  return { plan, spot };
}
