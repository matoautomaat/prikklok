// A WEAPON GIVES ONLY A SMALL STUN (the owner, 28-12-2026: "I dont like stun weapons its too powerful you can have small stun"). Everything you hold, wear or found in a
// run comes through here: the full bar, a heavy cut that breaks off a blow, lightning and ice of a blade, the great bolt of the wand, the gifts of the castle.
//   a short flinch (TIME), and not again on the same one for AGAIN seconds, however many hits, friends or pieces of gear
//   of a group at most one in SHARE at the same moment, and always at least one
//   never a giant, a lord or another boss: not for a moment, also not by its weak place. And never a Mooguard: it stands like one (STOUT). Their guard can break
// What it gave more than that is a harder blow now. Whose guard breaks is bared for some seconds (e.bared): a blow of your weapon counts for MORE, a spell for SPELL (rt_hits.js), but it moves and strikes on,
// only not so hard (MILD, a giant SOFT: weightOf in rt_beat.js). The weak place of a giant lies open meanwhile (rt_joints.js).
// Spells keep their own measure: hold() in rt_hits.js. No clock and no chance.
export const FLINCH = { time: .35, again: 4, share: 3, bare: 2, soft: .2, mild: .1, more: 1.35, spell: 1.15 };
const STOUT = new Set(['mooguard', 'hornlance', 'ironyoke', 'horncaptain']);
export const stout = e => !!e.boss || STOUT.has(e.species);
// May it flinch now?
export function shaky(F, e) {
  if (stout(e) || !(e.hp > 0) || e.peaceful || e.steady > 0) return false;
  let all = 0, now = 0; for (const q of F.enemies) if (q.hp > 0 && !(q.born > 0)) { all++; if (q.steady > FLINCH.again) now++; }
  return now < Math.max(1, Math.floor(all / FLINCH.share));
}
// -> whether it did
export function flinch(F, e, seconds = FLINCH.time) {
  if (!(seconds > 0) || !shaky(F, e)) return false;
  const time = Math.min(seconds, FLINCH.time); e.stun = Math.max(e.stun || 0, time); e.steady = time + FLINCH.again;
  return true;
}
export const bared = (e, seconds) => { e.bared = Math.max(e.bared || 0, seconds); };
