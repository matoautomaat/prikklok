// How much a wild animal asks of you (the owner, 26-12-2026: ordinary and red ones "way too easy"). First how it fights, then how hard it hits. Its life stays as it was.
//   pace    it waits less between two strings. The opening after a string keeps its whole length: your turn stays your turn
//   heavy   more often a string with its clear, heavy blow in it
//   force   what a blow does to you
//   mild    a fight lasts longer since spells must be earned (FORCE in echo/rules/spells.js), so each blow costs you less: a whole fight costs a careful player a third of his life at most. In a group of three hardly: that is meant to be dangerous (SWARM), and a little less for one above your own level
// k: grows from level FROM to FULL, the very first animals notice nothing. up: 0 at your own level, 1 when it is five levels above you (the red number on its name); it counts in full from your own level NEW + 1.
// Not for giants, helpers, practice, the examples of the skill page and Lantern Deep: they have their own measure. No clock, no chance of its own.
import { airIn, highIn } from './rt_herd.js'; // PACKS
import { Math } from './rt_exact.js';
// plain: the normal attack nobody can dodge: five levels above you it still hits harder than at your own level, but only a little, for you eat all of them.
export const KEEN = { from: 2, full: 12, red: 5, new: 6, most: 1.6, group: .5, three: .75,
  pace: [.1, .3], heavy: [.6, 6], quick: [3.2, .3], plain: [3.2, 0], great: [6.4, 1], less: .6, till: [14, 36], mild: (e, mine = e.level) => 1 - (e.pack > 2 ? .2 : e.pack > 1 ? .3 : .5) * clamp((e.level - 4) / 5, 0, 1) * clamp(1 - (e.level - mine) / 60, 0, 1), blow: [.376, .124] }; // each: at your own level, and so much more when it is red
// EASE: whoever is losing gets air. When you have lost more of your life than the animals of theirs (FROM to FULL, as a share), they wait longer
// between two strings (REST) and strike softer: LESS of what this file adds, and SOFT of the whole blow. With little life left (LOW) it comes NEAR sooner,
// or two at half life would end in one blow. Who is ahead with a good part of his life never meets it: the fight of somebody who plays well stays as it was.
// PLAIN: a normal attack keeps the most of its strength against who is losing: the first number against one or two, the second against three.
// Red stays red: against an animal five levels above you it fades out, slowly at first, between your own levels LAST[0] and LAST[1]; after that a red number means it.
export const EASE = { from: .04, full: .24, rest: 1, less: .93, plain: [.1, .8], soft: .6, firm: [5, 12, .05], low: [.7, .4], near: [.25, -.02], last: [10, 16] }; // near: at your own level, and so much more (less) when it is red
// Some kinds are easy to walk away from, some are always at your heels.
export const TEMPER = {
  theepo: 1.7, geodor: 1.6, kwaki: 1.2, lumi: 1.5, dakko: 1.5, tingel: 1.25, zijdra: 1.2, trommo: 1.3, mosso: 1.25, zegella: 1.15, porsela: 1, bambas: 1.05,
  oeli: .85, lotil: .9, vonkel: .9, snippo: .9, inkra: .95,
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const keen = (F, e) => {
  if (F.stage || e.boss || e.helper || e.dummy || e.drill || e.demon || e.life !== undefined) return null;
  const k = clamp((e.level - KEEN.from) / (KEEN.full - KEEN.from), 0, 1) * (e.pack > 2 ? KEEN.three : e.pack > 1 || e.index ? KEEN.group : 1);
  return { k, up: k * clamp((e.level - F.stats.level) / KEEN.red, 0, KEEN.most) * clamp((F.stats.level - 1) / KEEN.new, 0, 1) };
};
export const behind = (F, e) => {
  if (!keen(F, e)) return 0; let has = 0, had = 0; for (const x of F.enemies) if (x.max && !x.peaceful) { has += Math.max(0, x.hp); had += x.max; }
  const life = F.hero.hp / F.hero.max, [a, b] = EASE.low, [m, n] = EASE.last, red = clamp((e.level - F.stats.level) / KEEN.red, 0, 1), gone = clamp((F.stats.level - m) / (n - m), 0, 1), air = 1 - red * gone * gone;
  return clamp((has / had - life + (EASE.near[0] + EASE.near[1] * red) * clamp((a - life) / (a - b), 0, 1) - EASE.from) / (EASE.full - EASE.from), 0, 1) * air * airIn(e) /* PACKS */;
};
// firm: from your own level 5 to 12 the softness for who is losing goes down to so much: whoever only presses a button can lose there.
const softFor = F => { const [a, b, to] = EASE.firm; return EASE.soft + (to - EASE.soft) * clamp(((F.stats.level || 1) - a) / (b - a), 0, 1); };
const of = (F, e, [a, b]) => { const q = keen(F, e); return q ? a * q.k + b * q.up : 0; };
export const paceOf = (F, e) => (1 + EASE.rest * softFor(F) / EASE.soft * behind(F, e)) / (1 + of(F, e, KEEN.pace)) * (1 - SWARM.rest * swarm(F, e));
export const heavyOf = (F, e) => 1 + of(F, e, KEEN.heavy);
export const forceOn = (F, e) => {
  const q = keen(F, e); if (!q) return 1; const u = behind(F, e), [a, b] = e.cue?.plain ? KEEN.plain : e.cue && !e.cue.light ? KEEN.great : KEEN.quick, [x, y] = KEEN.till;
  return (1 + (a * q.k + b * q.up) * (1 - KEEN.less * clamp((e.level - x) / (y - x), 0, 1)) * (TEMPER[e.species] || 1) * (1 - (e.cue?.plain ? EASE.plain[e.pack > 2 ? 1 : 0] : EASE.less) * u)) * (1 - softFor(F) * u) * ((F.leaving || 0) > 1 ? .5 : 1) * highIn(e, F.stats.level) /* PACKS */;
};
// One blow never takes more of your life than this, and in the first START seconds never the last of it: nobody is down before he saw what he met.
export const START = 5, FIRST = .7;
export const mostOn = (F, e) => { const q = keen(F, e); return q ? Math.min((KEEN.blow[0] + KEEN.blow[1] * Math.min(1, q.up)) * F.hero.max, F.t < START ? FIRST * F.hero.hp : Infinity) : Infinity; };
// SWARM: three or more real neighbours really come at you together. 0..1 from your first levels up: a third one may strike too, two of them close by,
// and their blows follow each other faster (SHUT: this part of the usual room goes). They rest shorter (REST). Never two heavy ones, and every blow keeps its own sign.
export const SWARM = { from: 2, full: 9, shut: .8, at: .4, calm: .9, rest: .6 };
export const swarm = (F, e) => e.pack > 2 && keen(F, e) ? clamp((e.level - SWARM.from) / (SWARM.full - SWARM.from), 0, 1) : 0;
// aside: whoever of them you are not aiming at is hurt as much by your sweep, but it hardly staggers and keeps its blow (CALM): one sword does not hold three of them.
export const aside = (F, e) => F.target?.hp > 0 && F.target !== e ? SWARM.calm * swarm(F, e) : 0;
// The big blow of a red one and one of its Echo or its friends: so many seconds more between them than usual.
export const roomFor = (F, e) => { const q = keen(F, e); return q ? .8 * Math.min(1, q.up) : 0; };
// Walking away works in a room too, where no animal is ever sixteen metres behind you: push the stick away from the nearest one for LEAVE seconds
// without a blow or a spell and it lets you go; after the first second its blows are half. Along a wall the count waits, past the animal to the door it goes back slowly; one blow and you are fighting again.
export const LEAVE = 4;
export function turned(F, input = {}) {
  if (!keen(F, F.primary)) return false; if (input.attack || input.press || input.skill) { F.leaving = 0; return false; } /* press: the button kept down is fighting too */
  const x = input.x || 0, z = input.z || 0, m = Math.hypot(x, z), p = F.player; if (m < .4) return false;
  let e = null, near = 1e9; for (const q of F.enemies) if (q.hp > 0 && !q.helper && q.side !== 'friend') { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < near) { near = d; e = q; } } if (!e) return false;
  const off = ((p.x - e.x) * x + (p.z - e.z) * z) / (m * Math.max(.01, near)); if (off < -.5) F.leaving = Math.max(0, (F.leaving || 0) - .5 / 60); else if (off > .1) F.leaving = (F.leaving || 0) + 1 / 60; return F.leaving >= LEAVE;
}
