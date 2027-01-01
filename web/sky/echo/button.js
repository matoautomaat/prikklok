// WOLKENTUIN: the one quiet button. Its whole order stands here and nowhere else; main.js (look) offers, resto.js asks the same table for what the restaurant has.
//   rank(key, kind) -> 0 goes first; within one rank the nearest goes first (the d of put in main.js)
//   friendly(key)   -> it waits while one that wants to fight you is near: then the big button is your weapon (combat/armed.js)
//   createButton({ now }) -> B    B.pick(best, stand, quick) what the button says now    B.press(on) a finger on it    B.used() it has done its work
// Beside this order stand, before anything else: what you are in the middle of (you sit, you cook, somebody in your arms) and its way out.
export const ORDER = [
  ['help', /^(pack|along)\.|^(sovereign|raijin)$/], // a friend's fight you can join, and the great fight of the isles
  ['give', /^resto\.act\.(give|pass)$/], // your hands are full: the guest who gets it, or the hatch
  ['cook', /^resto\.act\./], // a place to cook
  ['sit', /^resto\..*:sit$/], // a free chair
  ['pair', /^resto\.cow\.pair$/], // the two rocks of the ember road: your animal at the second one. Who walks with you comes and stands nearer, and without it the last gate stays shut
  ['song', /^snow\.(song|hear)$/], // the singing stones: before Carry of who walks with you
  ['place', /^(camp|chest|stone|trials|temple|discover|wonder|finds|craft|travel)\.|^mirror$|^village\.(sit|tag|up)|^resto\.(?!hello$|hall\.)|^habitat\..*\.join$/], // what you walked up to in the land (also the animal you helped that asks to come along: a wild one running past put Pet on the button): she who walks with you always stands within reach, so Carry would lie over all of it (the owner wants her always beside you)
];
export const REST = ORDER.length; // everything else: Carry, Talk, Pet, Wave, a chest ... the nearest
export const rank = (key, kind = '') => { const k = kind === 'sit' ? key + ':sit' : key, i = ORDER.findIndex(q => q[1].test(k)); return i < 0 ? REST : i; };
const PLACE = ORDER.findIndex(q => q[0] === 'place'), inside = o => Math.min(rank('resto.' + o.id, o.kind), PLACE); // of the restaurant's own other things simply the nearest
export const nearer = (a, b) => { const p = inside(a), q = inside(b); return p !== q ? p < q : (a.d ?? 1.4) < (b.d ?? 1.4); }; // two offers of the restaurant
// The small button of a companion. Set down stays, and so does what you can do in the place itself.
export const friendly = key => /^(carry\.(?!down$)|small\.|tales\.|guest\.|snow\.talk_|pet\.)|^(wild|home)\..*(pet|feed)$/.test(key);

export const HOLD = 0.5, GAP = 0.3, FINGER = 1.5, AFTER = 0.6; // seconds: what stood there stays while something else already goes first; the place is empty between two things when the first is gone; a finger may rest on it; after your own press the next thing comes at once
// So the button never changes under a finger that is on its way: what it says when the finger comes down is what happens.
export function createButton({ now }) {
  let was = null, since = -9, gone = -9, down = -9, done = -9; // was: what it says; since: from when something else goes first
  return {
    get key() { return was?.key ?? null; }, get held() { return now() - down < FINGER; },
    press(on) { down = on && was ? now() : -9; },
    used() { done = now(); down = -9; },
    // best: what goes first now · stand: what the button says already, when that is still possible · quick: you are in the middle of something
    pick(best, stand = null, quick = false) {
      const t = now(); if (!best) { if (was) gone = t; was = null; since = -9; return null; }
      if (was?.key === best.key || quick || t - done < AFTER) { since = -9; return (was = best); }
      if (was && stand) { if (since < 0) since = t; if (t - since < HOLD) return (was = stand); since = -9; return (was = best); }
      if (was) { was = null; gone = t; since = -9; } return t - gone < GAP ? null : (was = best);
    },
  };
}
