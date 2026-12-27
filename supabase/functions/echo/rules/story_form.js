// THE STORY FORM of Warlord Ashyoke and of his five guards (the camp of two, the three before the Horned Gate). As long as you do not hold the key of the
// snow story of this round, they stand a little above your own level, so that the story is open to everybody. With the key in hand he is himself again.
// The same patterns, bells and films; the reward is that of the level he had. Pure, and the same on the phone and in the service. The SERVICE decides:
// it writes the level on the ticket (hunt.js readyHunt) and plays the fight again with it. The phone only shows what it would say.
//
// THE SWITCH: STORY.on. false: everybody meets them at their own level again. After switching: node tests/echo/copy.mjs
//   needsKey(tales.snow, now)     levelFor(full, me, others) -> the level of this fight      others: [level, ...] of who stands there too and still needs the key
//   storyOf(animal, me, others, now) -> the animal for a ticket: { ...animal, level, full: its own level, need: { level, at } of who still needs the key }
//   othersOf(animals, id, now) -> the levels to give to levelFor, from the tickets of others      standsAt(id or home, full, state, now) -> what a page shows
import { fresh, isStanding } from './snow.js';

export const STORY = {
  on: true,
  up: 2, low: 18,    // so far above your own level; never lower than this, and never above their own
  help: 8,           // who helps a friend: his own part comes no lower than so far below his own level
  stay: 8 * 60000,   // so long somebody's ticket says that he stands there: three minutes to begin, five to fight
  // Ashyoke's own numbers, one for each act: his blows times `blow`, and no blow of his takes a greater share of your life than `most`; his life times `life`
  blow: [1, .3, 1.2], most: [.34, .1, .4], life: .87,
  guards: { blow: .75, life: .9 }, // the five guards: the same two for each of them
};
const WHO = ['ashyoke', 'pk_horncamp', 'pk_horngate'];
export const inStory = q => STORY.on && WHO.includes(q?.boss || q?.home || q);
export function needsKey(snow, now) { const s = fresh(snow, now); return !s.key && !s.e && !isStanding(s, now); }
export function levelFor(full, { level, needs }, others = []) {
  const all = needs ? [level, ...others] : others; if (!all.length) return full;
  return Math.min(full, Math.max(Math.min(...all) + STORY.up, STORY.low, level - STORY.help));
}
export function othersOf(list, id, now) {
  return list.filter(w => w?.id === id && w.need && Number.isSafeInteger(w.need.level) && w.need.level > 0 && now - w.need.at < STORY.stay).map(w => w.need.level);
}
export function storyOf(w, me, others, now) {
  const { full: was, need: _, story: __, ...q } = w, full = was ?? w.level; if (!inStory(w)) return { ...q, level: full };
  const level = levelFor(full, me, others); return { ...q, level, full, ...(level < full && { story: true }), ...(me.needs && { need: { level: me.level, at: now } }) };
}
export const standsAt = (who, full, s, now) => (inStory(who) ? levelFor(full, { level: s?.hero?.level || 1, needs: needsKey(s?.tales?.snow, now) }) : full);
