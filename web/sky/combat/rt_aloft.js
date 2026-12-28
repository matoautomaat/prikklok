// Who hangs in the air by Skyhold (56), for how long, and what your blows do to it there. No picture, no clock: the service plays it again.
//   e.aloft { t, up, stay, fall, high, more, bump, did }   seconds; more: how much harder everything of yours hits it; did: which spells already did their extra
//   e.hung                                                 until then it cannot be held up again, only shaken: nobody is kept from ever acting
import { Math } from './rt_exact.js';
import { DT, disc, dist, emit } from './rt_space.js';
import { field, FIRM, hit, strikeArea } from './rt_hits.js';
import { BY_ID } from '../echo/rules/species.js';

export const ALOFT = {
  up: .35, fall: .25, lies: .5, again: 6, // seconds. SHORT (the owner, 28-12): on the wind, up, down and lying together about two seconds, whatever you do to it
  heavy: 1.3, // from this size on (species.js) it does not float; nor does a giant or an old one
  short: .45, hop: .3, bar: 14, // the others: lifted so long and so high, and so much on their bar
  keeps: .05, most: .1, // every blow keeps it up a little longer, together at most this, ice too
  fire: 14, wide: 2.4, spark: 16, far: 6, frozen: .1, // the extras: fire bursts round it, lightning jumps on, ice holds it longer
};
const even = v => (Math.round(v * 65536) || 0) / 65536;
const sizeOf = e => BY_ID[e.species]?.stages[e.stage ? 1 : 0]?.size || .6;
export const floats = (F, e) => !e.boss && !e.elder && (!e.stationary || F.practice) && (e.dummy || sizeOf(e) < ALOFT.heavy) && !(e.hung > F.t);

// -> true: it hangs. false: only lifted for a moment
export function hang(F, e, seconds, more) {
  if (e.aloft) return false;
  if (!floats(F, e)) {
    if (!e.boss /* UNBOWED */ && !(e.lift > 0) && !(e.cue && e.cue.t >= e.cue.duration * e.cue.lock) && !e.habit && !e.fly) e.aloft = { brief: true, t: 0, up: 0, stay: ALOFT.short, fall: 0, high: ALOFT.hop, more: 1, bump: 0, longer: 0, did: '' };
    if (!e.boss && !e.stationary && !(e.firm > 0)) { e.stun = Math.max(e.stun, ALOFT.short); e.firm = ALOFT.short + FIRM; }
    return false;
  }
  e.aloft = { brief: false, t: 0, up: ALOFT.up, stay: seconds, fall: ALOFT.fall, from: e.lift || 0, high: even(Math.max(.95, Math.min(1.5, .7 + sizeOf(e) * .7))), more, bump: 0, longer: 0, did: '' };
  e.fly = null; e.shove = null; e.down = 0; e.stun = Math.max(e.stun, ALOFT.up + seconds + ALOFT.fall + ALOFT.lies);
  return true;
}
// Once a step for every animal that hangs. told(e): it lies on the ground again.
export function hanging(F, told) {
  let n = 0;
  for (const e of F.enemies) {
    const q = e.aloft; if (!q) continue;
    if (!(e.hp > 0)) { e.aloft = null; continue; } // it falls where it is: the picture lets it down
    if (e.fly?.high || F.hero.action?.up?.some?.(o => o.e === e)) { e.aloft = null; continue; } // a greater spell has it now
    q.t += DT; n++;
    if (q.brief) { const u = q.t / q.stay; e.lift = u >= 1 ? 0 : even(q.high * 4 * u * (1 - u)); if (u >= 1) { e.aloft = null; e.hung = Math.max(e.hung || 0, F.t + 1); } continue; }
    const end = q.up + q.stay + q.longer, left = end - q.t;
    q.bump = Math.max(0, q.bump - DT * 1.6);
    if (left > 0) { const u = Math.min(1, q.t / q.up), k = 1 - (1 - u) * (1 - u) * (1 - u); e.lift = even(q.from + (q.high - q.from) * k + .06 * Math.sin(q.t * 2.6) * k + q.bump); e.stun = Math.max(e.stun, left + q.fall + ALOFT.lies); q.last = e.lift; continue; }
    const u = Math.min(1, -left / q.fall); e.lift = even(q.last * (1 - u * u));
    if (u < 1) continue;
    e.lift = 0; e.aloft = null; e.hung = F.t + ALOFT.again; e.down = ALOFT.lies; e.stun = ALOFT.lies; if (!e.helper) e.firm = Math.max(e.firm || 0, ALOFT.lies + FIRM); told(e);
  }
  return n;
}
// Asked by hit() in rt_hits.js: before the blow, how much harder, and after it, what else.
export const lighter = (e, secondary) => (e.aloft && !secondary ? e.aloft.more : 1);
export function juggled(F, e, element, skill, { secondary, heavy, combo } = {}) {
  const q = e.aloft; if (!q || q.brief || secondary || skill === 56) return;
  const add = Math.min(ALOFT.keeps, ALOFT.most - q.longer); if (q.t < q.up + q.stay + q.longer && add > 0) q.longer += add;
  q.bump = Math.min(.55, q.bump + (heavy || combo === 3 ? .4 : .16));
  if (!skill || !['fire', 'ice', 'lightning'].includes(element) || q.did.includes(element)) return;
  q.did += element + ' '; emit(F, 'spell', e, { skill: 56, rank: F.stats.ranks?.[56] || 1, stage: 'peak', element, mix: element, yaw: F.aim, targets: [e.id], at: { x: e.x, y: e.y, z: e.z } });
  if (element === 'ice') q.longer = Math.min(ALOFT.most, q.longer + ALOFT.frozen);
  else if (element === 'fire') field(F, disc(e, ALOFT.wide), 'fire', skill, .08, s => strikeArea(F, s, ALOFT.fire, 'fire', skill, { secondary: true, from: { x: s.x, y: s.y, z: s.z } }));
  else {
    let to = null, best = ALOFT.far;
    for (const o of F.enemies) { if (o === e || !(o.hp > 0) || o.peaceful) continue; const d = dist(e, o) - (o.aloft ? 3 : 0); if (d < best && F.visible(e, o)) { to = o; best = d; } } // one that hangs too goes first
    if (to) emit(F, 'arc', to, { from: e, skill, element: 'lightning' });
    hit(F, to || e, ALOFT.spark, 'lightning', skill, { secondary: true, from: to ? e : F.player });
  }
}
