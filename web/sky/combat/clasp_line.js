// The Hollow Emperor's shield takes almost half of every ordinary blow, and one blow on the bare clasp of his cloak breaks half of it off (rt_joints.js). Nothing said so. The second time
// his shield stops you, one short line does; once in a fight, and not when you have found it already. Only words: the fight itself knows nothing of this.
export const CLASP_LINE = ['His cloak clasp holds the shield. Dodge a full combo, then hit it!', '护盾全靠斗篷上的扣子。躲过整套连招，马上打它！'];
// -> claspLine(F, event): the line [English, Chinese] at the right moment, or null
export function createClaspLine(at = 2) {
  let fight = null, n = 0, tick = -1;
  return (F, event) => {
    if (F !== fight) { fight = F; n = 0; tick = -1; }
    if (n >= at) return null;
    if (event.type === 'clasp') { n = at; return null; }
    if (event.type !== 'shield' || event.to?.boss !== 'holle' || event.from && event.from !== F.player || F.frame === tick) return null; // one blow is one time, however many parts it has
    tick = F.frame; return ++n === at ? CLASP_LINE : null;
  };
}
