// What a player chose for the fights: help with aiming, particles, and the buttons of a controller. On this device only.
import { PAD } from './controller.js';

const KEY = 'sky.combat.preferences';
// The buttons as they were until 24-12-2026. Whoever still has these never chose any: then the new diamond counts.
const OLD = { attack: 2, dodge: 1, jump: 0, skill0: 4, skill1: 5, skill2: 6, skill3: 7, lock: 10, cycle: 11, mate: 3 };
const whole = (o, k) => Number.isInteger(o?.[k]) && o[k] >= 0 && o[k] < 24;

// v: what was saved. The old `pad` stays as it was, `pad4` is the one with four buttons.
export function padOf(v) {
  const pad = { ...PAD }, was = v?.pad4 || v?.pad;
  if (!was || !v.pad4 && Object.keys(OLD).every(k => !whole(was, k) || was[k] === OLD[k])) return pad;
  for (const k in PAD) if (whole(was, k)) pad[k] = was[k];
  if (v.pad4) return pad;
  // An own choice of before: it stays. A new action that would sit on a chosen button takes a free one.
  const taken = Object.keys(PAD).filter(k => whole(was, k)).map(k => pad[k]);
  for (const k of Object.keys(PAD).filter(k => !whole(was, k))) {
    if (taken.includes(pad[k])) pad[k] = [7, 5, 6, 4, 12, 13, 14, 15, 11, 10, 3, 2, 1, 0].find(b => !taken.includes(b)) ?? pad[k];
    taken.push(pad[k]);
  }
  return pad;
}
export function loadPrefs(store = globalThis.localStorage) {
  const settings = { assist: 1, reduced: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, particles: 'auto', shake: true, signs: 'calm' }; // MARKS: signs 'strong' = the big coloured shapes; never on by itself
  let v = null; try { v = JSON.parse(store.getItem(KEY)); } catch { /* private window */ }
  if (v && typeof v === 'object') for (const k in settings) if (typeof v[k] === typeof settings[k]) settings[k] = v[k];
  settings.pad = padOf(v);
  return settings;
}
export function savePrefs(settings, store = globalThis.localStorage) {
  try {
    const { pad, ...rest } = settings, was = JSON.parse(store.getItem(KEY))?.pad;
    store.setItem(KEY, JSON.stringify({ ...rest, ...(was && { pad: was }), pad4: pad }));
  } catch { /* temporary */ }
}
