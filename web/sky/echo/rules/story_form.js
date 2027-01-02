// THE STORY FORM of Warlord Ashyoke and of his five guards (the camp of two, the three before the Horned Gate). As long as you do not hold the key of the
// snow story of this round, they stand a little above your own level, so that the story is open to everybody. With the key in hand he is himself again.
// His guards stay as they are until the palace of ice stands: you still walk past them, first with the key and then with her. When the ice is gone it begins anew.
// The same patterns, bells and films; the reward is that of the level he had. Pure, and the same on the phone and in the service. The SERVICE decides:
// it writes the level on the ticket (hunt.js readyHunt) and plays the fight again with it. The phone only shows what it would say.
//
// THE SWITCH: STORY.on. false: everybody meets them at their own level again. After switching: node tests/echo/copy.mjs
//   How he and they fight then: SOFTER in combat/rt_beat.js.
//   needsKey(tales.snow, now)     needsHere(id or animal, tales.snow, now): the same for one of them, the guards longer than he     letsPass(animal, tales.snow, now): a guard leaves you alone, you have the key or walk with her
// THE UNINVITED (Elowen's story) has one too: until you beat her once she stands a little above your own level, and never above her own; after that she is herself.
//   needsNow(id or animal, player or state, now): does this one still meet you in the story form
//   levelFor(full, me, others) -> the level of this fight      others: [level, ...] of who stands there too and still needs the key
//   storyOf(animal, me, others, now) -> the animal for a ticket: { ...animal, level, full: its own level, need: { level, at } of who still needs the key }
//   othersOf(animals, id, now) -> the levels to give to levelFor, from the tickets of others      standsAt(id or home, full, state, now) -> what a page shows
import { fresh, isStanding } from './snow.js';

export const STORY = {
  on: true,
  up: 2,             // so far above your own level, never above their own; also for who is only at level 5 (with a floor of 18 nobody of level 5 won once in a hundred)
  help: 8,           // who helps a friend: his own part comes no lower than so far below his own level
  stay: 8 * 60000,   // so long somebody's ticket says that he stands there: three minutes to begin, five to fight
};
const HER = 'uninvited', her = q => (q?.boss || q?.id || q) === HER;
const WHO = ['ashyoke', 'pk_horncamp', 'pk_horngate', 'pk_hornroad', 'pk_hornstreet', 'pk_hornfields', 'pk_horncourt', 'pk_hornparade', 'pk_hornsmiths', 'pk_hornquarters', HER]; // and the knights of his town (places/bull_guard.js)
export const inStory = q => STORY.on && WHO.includes(q?.boss || q?.home || q);
export function needsKey(snow, now) { const s = fresh(snow, now); return !s.key && !s.e && !isStanding(s, now); }
const guard = q => q !== 'ashyoke' && q?.boss !== 'ashyoke' && !her(q) && inStory(q);
export const needsHere = (who, snow, now) => (guard(who) ? !isStanding(fresh(snow, now), now) : needsKey(snow, now));
export const needsNow = (who, s, now) => (her(who) ? !(s?.giants?.[HER]?.n > 0) : needsHere(who, s?.tales?.snow, now));
export function letsPass(who, snow, now) { if (!guard(who)) return false; const s = fresh(snow, now); return s.key === 1 || s.e === 1; }
export function levelFor(full, { level, needs }, others = []) {
  const all = needs ? [level, ...others] : others; if (!all.length) return full;
  return Math.min(full, Math.max(Math.min(...all) + STORY.up, level - STORY.help));
}
export function othersOf(list, id, now) {
  return list.filter(w => w?.id === id && w.need && Number.isSafeInteger(w.need.level) && w.need.level > 0 && now - w.need.at < STORY.stay).map(w => w.need.level);
}
export function storyOf(w, me, others, now) {
  const { full: was, need: _, story: __, ...q } = w, full = was ?? w.level; if (!inStory(w)) return { ...q, level: full };
  const level = levelFor(full, me, others); return { ...q, level, full, ...(level < full && { story: true }), ...(me.needs && { need: { level: me.level, at: now } }) };
}
export const standsAt = (who, full, s, now) => (inStory(who) ? levelFor(full, { level: s?.hero?.level || 1, needs: needsNow(who, s, now) }) : full);
