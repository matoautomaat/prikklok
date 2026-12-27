// One small line for a fight in the open that ended by itself because you went too far, or because nobody saw you for a while (away() in rt_brain.js).
// Not when you left it yourself (the pause, a fall), not when its time was up, and not when it is the other one who got away.
//   gotAway({ F, own }) -> true: say GOT_AWAY      F: the fight as it ended      own: you left this one yourself
import { stepsOf } from './rules.js';
export const GOT_AWAY = ['You got away. It went back to rest', '你脱身了，它回去休息了'];
export const THEY_REST = ['You got away. They went back to rest', '你脱身了，它们回去休息了'], awayLine = F => (F.enemies.filter(e => e.hp > 0 && !e.gone).length > 1 ? THEY_REST : GOT_AWAY); // several were still up: a pack
export const gotAway = ({ F, own = false }) => F?.result === 'escape' && !own && !F.practice && !F.horde && F.frame < stepsOf(F) && F.enemies.some(e => e.hp > 0 && !e.gone && !e.called);
