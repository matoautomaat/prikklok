// THE HERD: the other ranks of the Horned Kingdom 牛角王国. They have the bones of the Mooguard (art/sky/forge/herd.py), so they walk, rest, guard and fall as it does (mooguard.js); what each does with its own weapon stands
// here. The same words as there: 0 the sign begins, 1 it lands, `stay` so long nothing else takes its body over, clx cly clz the pole in its right hand.
import mooguard from './mooguard.js';
const M = mooguard.grown, none = p => Object.fromEntries(Object.keys(p).map(k => [k, 0]));
// Spear: the whole body winds back over the right leg, the point looks at you and stands still; then it goes out like a beam, and hangs there.
const BACK = { y: -.1, yaw: -18, twist: -34, bend: 4, hy: 46, ny: 6, arp: -34, ars: 10, are: 62, alp: 46, als: 6, ale: 20, clx: 88, clz: 0, hrz: -.16, hlz: .12, z: -.08, pitch: 2 };
const OUT = { y: -.12, yaw: 10, twist: 30, bend: 10, hy: -34, ny: -6, arp: 70, ars: -6, are: 2, alp: -24, als: 24, ale: 10, clx: 84, clz: 0, hrz: -.2, hlz: .2, z: .16, pitch: 9 };
const pike = { dur: 2.15, at: 1, stay: 1.7, mood: 'keen', keys: [
  [.18, { y: -.05, twist: -12, arp: 30, are: 50, clx: 50, glow: .3 }, 'out'], [.5, { ...BACK, glow: .8 }, 'out'], [.88, { ...BACK, twist: -38, z: -.11, glow: 1.2 }, 'io'],
  [1, { ...OUT, open: .5, glow: .9 }, 'in'], [1.1, { ...OUT, z: .19, open: .2, glow: .2 }, 'out'], [1.34, { ...OUT, clx: 92, y: -.14 }, 'io'], [1.5, { ...OUT, clx: 86, hr: 6 }, 'io'], [1.66, { ...OUT, clx: 95, y: -.15, bend: 15, hr: -6 }, 'io'], [2.15, {}, 'io'] ] };
// Hammer: both fists up behind the horns, the whole weight hangs there; then straight down between its own hooves. It pulls three times before the iron lets go.
const UP = { y: .05, pitch: -16, bend: -18, twist: -5, arp: 156, ars: -10, are: 18, alp: 138, als: -24, ale: 34, clx: -24, cly: 90, np: 16, hp: 8, hrz: -.14, hlz: .1 };
const DOWN = { y: -.17, pitch: 27, bend: 22, twist: 4, arp: 50, ars: 0, are: 6, alp: 40, als: -18, ale: 38, clx: 84, cly: 90, np: -22, hp: -12, z: .03, hrz: -.14, hlz: .1, hr: 0, open: 0, glow: 0, sq: 0 };
const pull = (t, d) => [[t, { ...DOWN, pitch: 13, bend: 9, arp: 66, clx: 94, y: -.1, hr: 7 * d }, 'out'], [t + .13, DOWN, 'in']];
const maul = { dur: 3.05, at: 1, stay: 2.55, mood: 'keen', keys: [
  [.16, { y: -.08, pitch: 12, bend: 10, arp: 16, are: 46, cly: 60, clx: 14, glow: .3 }, 'out'], [.5, { ...UP, glow: .8 }, 'out'], [.72, { ...UP, y: .02, arp: 150, glow: 1 }, 'io'], [.88, { ...UP, y: .07, bend: -22, pitch: -18, arp: 162, clx: -34, glow: 1.3 }, 'io'],
  [1, { ...DOWN, pitch: 30, bend: 25, y: -.2, open: .7, sq: -.05, glow: 1 }, 'in'], [1.1, { ...DOWN, open: .3, glow: .3 }, 'out'], [1.42, DOWN], ...pull(1.55, 1), ...pull(1.83, -1), ...pull(2.11, 1), [2.5, { ...none(DOWN), pitch: -8, bend: -8, arp: 64, are: 36, clx: 20, cly: 40, np: 4, open: .4 }, 'back'], [3.05, {}, 'io'] ] };
// Glaive: the blade hangs low behind its right side and shines; it turns on its heel, and the cloak comes after it.
const LOW = { y: -.15, yaw: -48, twist: -46, bend: 12, lean: -9, hy: 62, ny: 14, arp: 2, ars: 30, are: 8, alp: 20, als: 34, ale: 20, clx: 106, clz: 24, cly: 180, hrz: -.12, hlz: .12 };
const SWUNG = { ...LOW, yaw: 62, twist: 50, lean: 10, hy: -52, ny: -10, arp: 40, ars: -10, are: 0, alp: -20, als: 40, clx: 96, clz: -8 };
const moonfall = { dur: 2.45, at: 1, stay: 2, mood: 'keen', keys: [
  [.2, { y: .02, twist: 14, arp: 90, ars: 20, are: 20, clx: 10, glow: .4, np: -8 }, 'out'], [.5, { ...LOW, glow: .8 }, 'out'], [.88, { ...LOW, yaw: -56, twist: -52, glow: 1.3 }, 'io'],
  [1, { ...LOW, yaw: 12, twist: 14, lean: 0, hy: -6, ny: 0, arp: 30, ars: 14, clx: 98, clz: 8, open: .6, glow: 1 }, 'lin'], [1.13, { ...SWUNG, open: .2, glow: .3 }, 'out'], [1.62, { ...SWUNG, yaw: 56, twist: 44, bend: 16 }], [2.45, {}, 'io'] ] };
export const BLOWS = { pike, maul, moonfall };
const rank = (id, grown) => ({ ...mooguard, grown: { ...M, ...grown, loose: { ...M.loose, ...grown.loose }, do: { ...M.do, ['blow_' + id]: BLOWS[id] } } });
export const hornlance = rank('pike', { gait: { ...M.gait, stride: .84, arms: .4, bob: 1.1 }, breath: .4 });
export const ironyoke = rank('maul', { gait: { ...M.gait, stride: .6, lean: .8, bob: 1.7 }, breath: .28, stance: { ...M.stance, y: -.045, alp: 8, als: 20, ars: 12 } });
export const horncaptain = rank('moonfall', { gait: { ...M.gait, stride: .78, bob: 1.15 }, loose: { x_cape: { stiff: .55, drag: .2, weight: .5, wind: .5, max: 34 } }, stance: { ...M.stance, bend: 1, np: -5 } });
