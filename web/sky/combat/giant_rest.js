// A giant you beat stays away for ten minutes (AGAIN in lair.js), also after opening the page again or sailing off and back (the owner: "bosses should not instantly respawn").
// Only a win that the service counted is written down here (integration.js), in the browser, by the clock of the service. Every land reads it once, when it makes its giant.
//   wonAt(id, now)     restOf(id, now) -> seconds it still stays away, 0: it is there
import { AGAIN } from './lair.js'; import { mine, whose } from '../echo/mine.js';
const NAME = 'echo.giants'; let all = null, of = null;
const box = () => { try { return mine(globalThis.window?.localStorage ?? null); } catch { return null; /* closed */ } };
function read() {
  if (all && of === whose()) return all; all = new Map(); of = whose();
  try { for (const [id, at] of JSON.parse(box()?.getItem(NAME) || '[]')) if (Number.isFinite(at)) all.set(id, at); } catch { /* nothing kept */ }
  return all;
}
export const restOf = (id, now) => { const at = read().get(id), s = at === undefined ? 0 : AGAIN - (now - at) / 1000; return s > 0 && s <= AGAIN + 5 /* more: another clock */ ? s : 0; };
export function wonAt(id, now) {
  const l = read(); l.set(id, now); for (const k of [...l.keys()]) if (!restOf(k, now)) l.delete(k);
  try { box()?.setItem(NAME, JSON.stringify([...l])); } catch { /* full or closed */ }
}
export const forgetRests = () => { all = null; }; // for a test: the page is opened again
