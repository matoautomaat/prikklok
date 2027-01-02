// WHAT STANDS ON THE GLASS IN THE DUEL: your life, a thin bar for it, your buttons. No names of acts, no tips that you had before, small numbers: the two of you are the picture.
// scene: from the last blow on there is nothing at all, until the reward.
const CSS = `
.rt-duel .rt-enemy small,.rt-duel .rt-info small,.rt-duel .rt-enemy .rt-life span,.rt-duel .rt-enemy .rt-life::after{display:none!important}
.rt-duel .rt-enemy strong{background:none;font-size:12px;opacity:.85;letter-spacing:.08em;padding:0;text-shadow:0 1px 3px #0b1c2c}
.rt-duel .rt-enemy .rt-life{height:7px;border-radius:4px}.rt-duel .rt-enemy .rt-stun{height:3px;margin-top:3px;opacity:.85}
.rt-duel .rt-enemy .rt-life u{background:#ff9a3d}
.rt-duel .rt-number{scale:.72;opacity:.9}
.rt-duel .rt-hint:is([data-at^=spell],[data-at=dodge]),.rt-duel .rt-hint[data-tip=charge]{opacity:0!important}
.rt-duel-end :is(.rt-field,.rt-hint,.pl,.sky-hud,.rt-note,.rt-label,.rt-number),.sky.rt-duel-end>:is(.rt,.sky-hud,.sky-hint,.sky-top,.sky-act){opacity:0!important;pointer-events:none!important;transition:opacity .3s}.rt-duel-after :is(.rt-diamond,.pl,.rt-player,.rt-field,.rt-hint,.rt-number){opacity:0!important;pointer-events:none!important}`;
let style = null, el = null;
export function quiet(mode, page = globalThis.document) { // '' | 'fight' | 'scene' | 'after': the reward
  if (!page?.head) return; if (mode && !style) { style = page.createElement('style'); style.textContent = CSS; page.head.append(style); } if (mode) el = page.querySelector('.sky') || page.body; el?.classList.toggle('rt-duel', !!mode); el?.classList.toggle('rt-duel-end', mode === 'scene'); el?.classList.toggle('rt-duel-after', mode === 'after'); if (!mode) el = null;
}
