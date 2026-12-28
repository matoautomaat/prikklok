// HIS HERD (the owner, 27-12-2026: "I need you to add a phase where he summons like 3 cows to help him"). Once in a fight, at half his life, Warlord Ashyoke throws back his
// head, roars and strikes the anvil, and three Mooguards climb out of the slag, one after another. They are Mooguards as you know them (rt_kits.js), with less life than the
// guards at his gate; they count for nothing on the hunt list and leave nothing behind. If he falls first they fall apart again.
//   While one of them lives he keeps to the edge, goes on walking and strikes less often. Of all four never more than two strike at a time, and never two red ones.
// Part of what the service plays again: no clock, no chance but F.rand.
import { Math } from './rt_exact.js';
import { DT, disc, dist, emit, spot, turn, yawTo } from './rt_space.js';

export const HERD3 = {
  at: .5, n: 3, every: .8, rise: .9, calm: 1.5, // at this share of his life · how many · seconds between two · seconds in which one climbs out · and stands before its first blow
  shell: .1, // so much of a blow comes through his hide while one of them lives: first the herd, then he
  life: 1.1, full: .55, blow: .3, slower: 8, breath: .17, far: 8.6, clear: 4.5, deep: 1.9, // of the life of a guard at the gate; so much of that outside the story form, where a guard is far stronger; of its blows, outside the story form (which has its own measure) · seconds he waits longer after every string · of your life you get back for each that falls, as with every pack · metres from the middle · never so close to you · how deep it begins
};
const alive = F => F.enemies.filter(q => q.slag && q.hp > 0), red = q => !!q.string || !!q.cue && !q.cue.plain;
export const herdOf = alive;
// He never falls past that moment before he has called: one great spell carried him over it, and they came in the middle of his last act.
export const uncalled = e => (e.boss === 'ashyoke' && e.phase === 2 && !e.summoned && e.life === undefined ? HERD3.at - .001 : 0);
// The call is a part of the fight of its own: until the last of them has fallen his hide is hard slag.
export const shelled = (F, e) => !!e.summoned && e.life === undefined && (e.summoned.left > 0 || alive(F).length > 0);
// The next thing he does is the call.
export function call(F, e) { return e.summoned || !(e.phase > 1) || e.hp > HERD3.at * e.max ? null : { from: 0, to: 30, tag: 'S', open: 0, steps: [{ id: 'herdcall', heavy: true, ticks: 0, gap: 0 }] }; }
export const signs = (e, q) => [{ ...disc(e, .1), at: q.duration, tagged: -1 }];
export function called(F, e) { e.summoned = { left: HERD3.n, t: 0, base: yawTo(F.player, e.home) }; emit(F, 'anvilcall', e, { from: e, n: HERD3.n }); }
// make: enemy() of rt_threats.js, or the two files would ask for each other in a circle.
export function climb(F, e, make) {
  const S = e.summoned; if (!S) return;
  const herd = alive(F); e.job = herd.length || S.left ? 'far' : undefined;
  if (!S.left || (S.t -= DT) > 0) return;
  const i = HERD3.n - S.left--; S.t = HERD3.every;
  let at = null; for (let k = 0; k < 9 && !at; k++) { const q = spot(e.home, turn(S.base + (i - 1) * 1.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .5), HERD3.far - (k > 4 ? 2 : 0)), y = F.floor(q.x, q.z, e.home.y); if (Number.isFinite(y) && Math.abs(y - e.home.y) < .8 && dist(q, F.player) > HERD3.clear && dist(q, e) > 2.6) at = { x: q.x, y, z: q.z }; }
  if (!at) at = { x: e.home.x, y: e.home.y, z: e.home.z };
  const q = make({ ...at, id: 'slag-' + i, species: 'mooguard', stage: 1, family: 'stone', level: e.level, yaw: yawTo(at, F.player), herd: 3, pack: 3, ...(e.story && { story: true }) }, F.enemies.length);
  q.max = q.hp = Math.max(20, Math.round(q.max * HERD3.life * (e.story ? 1 : HERD3.full))); Object.assign(q, { slag: true, called: true, born: HERD3.rise, lift: -HERD3.deep, rest: HERD3.calm, sees: true, cools: [F.t + 4 + 2 * i, F.t + 7 + 2 * i] });
  F.enemies.push(q); emit(F, 'climb', q, { from: e, time: HERD3.rise });
}
// It comes up out of the slag: nobody can hit it and it hits nobody. -> true: not there yet
export function rising(e) { if (!e.slag || !(e.born > 0)) return false; e.born = Math.max(0, e.born - DT); const u = 1 - e.born / HERD3.rise; e.lift = -HERD3.deep * (1 - u) * (1 - u); if (!(e.born > 0)) e.lift = 0; return true; }
// May he begin something now?
export function waits(F) { let n = 0; for (const q of F.enemies) if (q.slag && q.hp > 0) { if (red(q)) return true; if (q.cue) n++; } return n > 0; } // his red ones leave something on the floor: that is the second danger
// What burns or stands on the floor counts as a danger of its own: never more than two of all these at a time, as in every fight in three acts.
const lying = F => { let n = 0; const seen = []; for (const s of F.warnings) if (s.lies && !seen.includes(s.group || s)) { seen.push(s.group || s); n++; } return n; };
export function crowded(F, e) { if (!e.slag) return false; let n = lying(F); for (const q of F.enemies) if (q !== e && q.hp > 0 && (q.cue || q.string)) n += q.boss && red(q) ? 2 : 1; return n >= 2; }
export const slower = F => (alive(F).length ? HERD3.slower : 0);
// One of them fell: a breath for you.
export function lost(F, dead) { const h = F.hero, n = Math.min(h.max - h.hp, Math.round(h.max * HERD3.breath)); if (dead.slag && n > 0 && h.hp > 0) { h.hp += n; emit(F, 'heal', F.player, { amount: n, element: 'water', gift: dead }); } }
// He fell: what he made is slag again.
export function crumble(F, dead) { for (const q of F.enemies) if (q.slag && q.hp > 0) { q.hp = 0; q.cue = q.string = null; emit(F, 'death', q, { from: q, element: 'fire', slag: true, yaw: yawTo(dead, q), force: .2 }); } }
