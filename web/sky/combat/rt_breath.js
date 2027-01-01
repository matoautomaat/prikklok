// A SLOW BREATH (the owner, 29-12-2026: "i want a slow hp regen during combat like 1 tick slowly"): while you fight, every EVERY steps (LONG in the long fights: a giant, the demon castle, a pack of four or five) a little of your life comes back.
// One tick is a hundredth of your whole life, so a fight with a giant gives you about a sixth back over its whole length: he takes far more from whoever only stands there.
// Outside a fight you are whole at once, as always. Not in Lantern Deep and the Hundred Wicks: there your life goes with you from room to room, and waiting would fill it.
// Counted in steps of the fight, no clock and no chance: the service plays the same fight again.
import { emit } from './rt_space.js';
import { Math } from './rt_exact.js';
export const BREATH = { every: 5 * 60, long: 10 * 60, share: .01 };
export const everyOf = F => F.horde?.keep || F.primary?.boss || F.enemies.length > 3 ? BREATH.long : BREATH.every;
export const breathes = F => !(F.horde && !F.horde.keep) && F.primary?.life === undefined;
export function breathe(F) {
  const h = F.hero; if (F.result || F.frame % everyOf(F) || !(h.hp > 0) || h.hp >= h.max || !breathes(F)) return;
  const amount = Math.min(h.max - h.hp, Math.max(1, Math.round(h.max * BREATH.share))); h.hp += amount; emit(F, 'heal', F.player, { amount, element: 'water', tick: true }); // tick: only the small number, no light and no sound
}
