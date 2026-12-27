// A fight with a giant has its own longest time: stepsOf in rules.js, five minutes, four with a lord of the castle. When one minute is left a calm line says so, and when time is up a line says that it walks off and that you lose nothing.
// Page only, no rule. The last twenty seconds are announced for every fight in integration.js, as before.
//   minuteLeft(F) -> the line, only at that moment     timeUp({ F, own, name }) -> the line, when the clock ended this fight     both [English, Chinese] or null
import { SHORT, stepsOf } from './rules.js';
export const MINUTE = 60 * 60, LEFT = ['One minute left', '还剩一分钟'], TIRED = { ashyoke: ['牛肉面 grows tired of you: one minute left', '牛肉面有点烦你了：还剩一分钟'] };
export const minuteLeft = F => (F && !F.result && !F.practice && stepsOf(F) > SHORT && F.frame === stepsOf(F) - MINUTE ? TIRED[F.primary?.boss] || LEFT : null);
const up = F => F.enemies.filter(e => e.hp > 0 && !e.gone && !e.called);
export function timeUp({ F, own = false, name }) {
  if (F?.result !== 'escape' || own || F.practice || F.horde || F.frame < stepsOf(F)) return null; const l = up(F); if (!l.length) return null;
  return l.length > 1 ? ['Time is up. They walk away, you lose nothing', '时间到，它们走了，你没有损失'] : [`Time is up. ${name(l[0])} walks away, you lose nothing`, `时间到，${name(l[0])}走了，你没有损失`];
}
