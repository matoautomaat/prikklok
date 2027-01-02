// THE PEACEFUL ONES of the Horned Kingdom 牛角王国: smith, cook, trader, farmer. They have the bones of the herd (art/sky/forge/herd_folk.py), so they walk as the Mooguard does, only lighter;
// what their hands do all day stands here. No blow among them, and no stern face. hammer and stir are one round each: echo/bull/people.js starts the next.
import mooguard from './mooguard.js';
const M = mooguard.grown;
const UP = { arp: 128, ars: -4, are: 34, clx: -18, cly: 80, bend: -7, twist: -8, np: 4, alp: 20, ale: 40 }, DOWN = { arp: 26, ars: 0, are: -38, clx: 78, cly: 86, bend: 15, twist: 6, np: 10, hp: 6, y: -.03, alp: 30, ale: 46 };
const OVER = { arp: 18, are: -40, clx: 112, cly: 10, bend: 8, np: 10, hp: 8 };
export const DOES = {
  hammer: { dur: 1.3, at: .66, keys: [[.4, UP, 'out'], [.52, UP], [.66, DOWN, 'in'], [.76, { ...DOWN, arp: 36, clx: 66, bend: 9 }, 'out'], [1.3, { ...DOWN, arp: 52, clx: 44, bend: 6 }, 'io']] },
  stir: { dur: 2.4, at: 1.2, keys: [[.3, { ...OVER, ars: -12, twist: -5 }, 'io'], [.9, { ...OVER, ars: 2, arp: 30, twist: 0 }, 'io'], [1.5, { ...OVER, ars: 14, twist: 6 }, 'io'], [2.1, { ...OVER, ars: 2, arp: 15, twist: 0 }, 'io'], [2.4, { ...OVER, ars: -8, twist: -4 }, 'io']] },
  chat: { dur: 2.6, at: .6, mood: 'happy', keys: [[.3, { alp: 16, als: 14, ale: 0, np: -5, hr: 5, open: .35 }, 'out'], [.6, { alp: 26, als: 26, ale: -18, np: 4, hr: 4, open: .1 }, 'io'], [1, { alp: 14, als: 12, ale: 6, np: -3, hr: -4, open: .4, twist: 5 }, 'io'], [1.4, { alp: 28, als: 30, ale: -22, np: 5, hr: -5, open: .1, twist: -3 }, 'io'], [1.9, { alp: 14, als: 14, ale: 0, np: -2, hr: 2, open: .3 }, 'io'], [2.6, {}, 'io']] },
  nod: { dur: 1.5, at: .5, mood: 'happy', keys: [[.25, { np: 9, hp: 8 }, 'io'], [.5, { np: -3, hp: -3 }, 'io'], [.8, { np: 8, hp: 7 }, 'io'], [1.1, { np: -2, hp: 0 }, 'io'], [1.5, {}, 'io']] },
  wave: { dur: 2.2, at: .5, mood: 'happy', keys: [[.35, { alp: 142, als: 26, ale: 30, np: -6, hr: 6, open: .3 }, 'out'], [.65, { alp: 142, als: 44, ale: 16 }, 'io'], [.95, { alp: 142, als: 20, ale: 36 }, 'io'], [1.25, { alp: 142, als: 44, ale: 16, open: .1 }, 'io'], [1.55, { alp: 138, als: 24, ale: 32 }, 'io'], [2.2, {}, 'io']] },
  laugh: { dur: 1.9, at: .4, mood: 'happy', keys: [[.25, { bend: -9, np: -8, hp: -8, open: .7, y: .02 }, 'out'], [.5, { y: -.02, bend: -6 }, 'io'], [.75, { y: .02, bend: -9 }, 'io'], [1, { y: -.02, bend: -6, open: .5 }, 'io'], [1.25, { y: .01, bend: -8 }, 'io'], [1.9, {}, 'io']] },
};
const one = grown => ({ both: true, pole: true, many: true, grown: { gait: { ...M.gait, bob: 1, lean: .3, ...grown.gait }, breath: .3, puff: 0, loose: { ...M.loose, ...grown.loose }, stance: { ...M.stance, y: 0, bend: 2, np: 0, arp: 8, are: 14, ...grown.stance }, do: DOES } });
export const hornsmith = one({ gait: { stride: .62, arms: .35 } });
export const horncook = one({ gait: { stride: .5, arms: .25 } });
