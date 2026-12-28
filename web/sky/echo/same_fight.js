// WOLKENTUIN, playing together: an animal that a friend is still fighting stays, also for who arrives after its visit was over (every 90 seconds, or six
// minutes on the isles, the next ones come: rules/wilds.js). Without this the one who came later only had the next animal in the same place: no weapon
// button, no "Fight along", while his friend stood there fighting. As long as the fight goes on it takes the place of that next one; then the next one comes.
// Only which animals your page shows. Whether you may fight it is said by the service, from the ticket of your friend (rules/hunt.js, stillFought).
//   fought(all) -> ids of the animals that friends are fighting now      all: friends.foes.all
//   stillThere(list, ids, now, homes) -> the list with those in it, each in the place of its next life. The same list when there is nothing to keep
import { wildThen, STILL } from './rules/wilds.js';

export const AHEAD = 15000; // the clock of your friend may be ahead: the animal he strikes has come for him and for the service, and for you only some seconds later. It stands there for you too then

export const placeOf = w => w.home + '.' + w.slot;
export function fought(all) {
  const ids = []; for (const S of all?.values() || []) if (S.kind === 'wild' && !S.over) for (const q of S.L) if (q.seen && !q.dead && !q.over && !q.f?.echo && q.id !== 'echo' && !ids.includes(q.id)) ids.push(q.id);
  return ids;
}
// This animal lives with one that a friend is fighting now: it wants no pat before that fight is over, near or far (main.js).
export function busyWith(all, w) {
  for (const S of all?.values() || []) if (S.kind === 'wild' && !S.over) for (const q of S.L) if (!q.giant && String(q.id).startsWith(w.home + '.')) return true;
  return false;
}
export function stillThere(list, ids, now, homes) {
  let out = list; for (const id of ids) {
    if (out.some(q => q.id === id)) continue; const w = wildThen(id, now, homes) ?? wildThen(id, now + AHEAD, homes); if (!w || now >= w.until + STILL) continue;
    const place = placeOf(w); out = out.filter(q => q.place || placeOf(q) !== place); out.push(w);
  }
  return out;
}
